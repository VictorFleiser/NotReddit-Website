import React, { useEffect, useState } from "react";
import UserMessagesList from "./Forum/UserMessagesList.jsx";
import { accessProfileInfo, APIDeleteUser, getForumInfo, APIEditUser, APIDeleteAllUserPosts, APIRemovePrivateForumRequest } from "./../api.jsx";
import { getProfileColor } from "./../utils.jsx";

function Profile({ userId, connectedUserId, onDisconnect, searchContent, token, setMainContentTypeAndID, resetSideBar }) {
	
	const [profileInfo, setProfileInfo] = useState(null);
	const [accessLevel, setAccessLevel] = useState("guest");	// access level of the user seeing the profile (guest, admin)
	const [isConnectedUser, setIsConnectedUser] = useState(false); // boolean to know if the user is the connected user
	const [confirmDisconnect, setConfirmDisconnect] = useState(false); // State to manage confirmation of disconnection
	const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false); // State to manage confirmation of account deletion
	const [confirmEditUsername, setConfirmEditUsername] = useState(false); // State to manage confirmation of username edition
	const [confirmEditMail, setConfirmEditMail] = useState(false); // State to manage confirmation of mail edition
	const [confirmEditPassword, setConfirmEditPassword] = useState(false); // State to manage confirmation of password edition
	const [confirmDeleteAllUserMessages, setConfirmDeleteAllUserMessages] = useState(false); // State to manage confirmation of deleting all user messages
	const [forumNames, setForumNames] = useState([]); // List of forum names the user has access to
	const [privateForumAccessRequestsNames, setPrivateForumAccessRequestsNames] = useState([]); // List of forum names the user has requested access to
	const [resetUserMessages, setResetUserMessages] = useState(0); 	// Key to reset the user messages list

	const fetchProfileInfo = async () => {
		try {
			const info = await accessProfileInfo(userId, token);
			setProfileInfo(info);
			const connectedAccessLevel = await accessProfileInfo(connectedUserId, token);
			if (connectedAccessLevel) {
				if (connectedAccessLevel.role === "admin") {
					// console.log("Access level: admin");
					setAccessLevel("admin");
				} else {
					// console.log("Access level: guest");
					setAccessLevel("guest");
				}
			}
			else {
				setAccessLevel("guest");
			}
		} catch (error) {
			console.error("Error accessing profile info:", error);
		}
	};

	useEffect(() => {
		fetchProfileInfo();
		if (userId === connectedUserId) {
			setIsConnectedUser(true);
		}
	}, [userId]);

	useEffect(() => {
		const fetchForumNames = async () => {
			try {
				if (!profileInfo) {
					return;
				}
				let forumsNames = [];
				let forumsIds = profileInfo.privateForumAccess;
				for (const forumId of profileInfo.privateForumAccess) {
					const forum = await getForumInfo(forumId, token, true); // ignore errors (happens when trying to access a forum the user doesn't have access to like a deleted forum)
					if (forum) {
						// add the forum name to the list
						forumsNames.push(forum.name);
					}
					else {
						// remove the forum from the list of forums the user has access to
						forumsIds = forumsIds.filter(id => id !== forumId);
					}
				}
				setForumNames(forumsNames);
				// update the profile info with the list of forums the user has access to
				if (forumsIds.length !== profileInfo.privateForumAccess.length) {
					setProfileInfo({ ...profileInfo, privateForumAccess: forumsIds });
				}
			} catch (error) {
				console.error("Error accessing forum info:", error);
			}
		};

		fetchForumNames();
		updatePrivateForumAccessRequestsNames();
	}, [profileInfo]);

	const handleDisconnect = () => {
		if (confirmDisconnect) {
			onDisconnect(); // Call the onDisconnect function passed as a prop
		} else {
			setConfirmDisconnect(true); // Show confirmation message
		}
	};

	const handleForumClick = (forumId) => {
		setMainContentTypeAndID(["forum", forumId]);
	};

	const onDeleteAccount = async () => {
		// call APIDeleteUser and await
		await APIDeleteUser(userId, token);
		// reset the sidebar
		resetSideBar();
		// disconnect if the user is deleting their own account
		if (isConnectedUser) {
			onDisconnect();
			return;
		}
		// update the profile info, just reset the entire profile info
		fetchProfileInfo();
		// reset the user messages list
		resetUserMessagesList();
	}

	function createForumList() {
		// create a list of links to the forums the user has access to, each forum is followed by a button to remove it, each forum is separated by ',' :
		let forumList = [];
		for (let i = 0; i < forumNames.length; i++) {
			forumList.push(
				<div key={i}>
					<span>{profileInfo.privateForumAccess[i]}</span>
					<span>. </span>
					<span onClick={() => handleForumClick(profileInfo.privateForumAccess[i])}>{forumNames[i]}</span>
					<span> </span>
					{(accessLevel === "admin" || isConnectedUser) && (<button className="button-remove-from-forum" onClick={() => handleRemoveFromForum(profileInfo.privateForumAccess[i])}>❌</button>)}
				</div>
			);
			// if (i < forumNames.length - 1) {
			//     forumList.push(<span key={i + 0.5}>, </span>);
			// }
		}
		return forumList;
	}

	const updatePrivateForumAccessRequestsNames = async () => {
		// console.log("Updating private forum access requests names");
		if (!profileInfo || !profileInfo.privateForumAccessRequests) {
			return;
		}
		let forumNames = [];
		for (const forumId of profileInfo.privateForumAccessRequests) {
			const forum = await getForumInfo(forumId, token, true); // ignore errors (happens when trying to access a forum the user doesn't have access to like a deleted forum)
			if (forum) {
				// add the forum name to the list
				forumNames.push(forum.name);
			}
		}
		setPrivateForumAccessRequestsNames(forumNames);
	}

	function handleAcceptRequest(forumId) {
		// accept the user's request to access a forum
		// remove the forum from the list of requested forums and add it to the list of forums the user has access to
		// console.log("Accepting request for forum: ", forumId);
		const privateForumAccessRequests = profileInfo.privateForumAccessRequests.filter(id => id !== forumId);
		const privateForumAccess = [...profileInfo.privateForumAccess, forumId];
		// update the user's requested forums in the database
		APIRemovePrivateForumRequest(userId, forumId, token)
			.catch(error => console.error("Error removing request:", error));
		// update the user's forums in the database
		APIEditUser(userId, null, null, null, forumId, null, null, token)
			.catch(error => console.error("Error editing user:", error));
		// update the profile info
		setProfileInfo({ ...profileInfo, privateForumAccessRequests, privateForumAccess });
	}

	function handleDenyRequest(forumId) {
		// deny the user's request to access a forum
		// remove the forum from the list of requested forums
		const privateForumAccessRequests = profileInfo.privateForumAccessRequests.filter(id => id !== forumId);
		// update the user's requested forums in the database
		APIRemovePrivateForumRequest(userId, forumId, token)
			.catch(error => console.error("Error removing request:", error));
		// update the profile info
		setProfileInfo({ ...profileInfo, privateForumAccessRequests });
	}

	function createRequestedForumList() {
		// create a list of the forums that the user has requested access to, each forum has its Id followed by the name and finally a button to accept/deny the request, each forum is separated by ',' :
		if (!profileInfo.privateForumAccessRequests || profileInfo.privateForumAccessRequests.length === 0 ) {
			return "None";
		}

		let requestedForumList = [];
		for (let i = 0; i < profileInfo.privateForumAccessRequests.length; i++) {
			requestedForumList.push(
				<div key={i}>
					<span>{profileInfo.privateForumAccessRequests[i]}</span>
					<span>. </span>
					<a onClick={() => handleForumClick(profileInfo.privateForumAccessRequests[i])}>{privateForumAccessRequestsNames[i]}</a>
					<span> </span>
					{accessLevel === "admin" && (<button id="profile-accept-request" onClick={() => handleAcceptRequest(profileInfo.privateForumAccessRequests[i])}>✓</button>)}
					<button id="profile-deny-request" onClick={() => handleDenyRequest(profileInfo.privateForumAccessRequests[i])}>{accessLevel === "admin" ? "❌" : "❌"}</button>
				</div>
			);
			// if (i < profileInfo.privateForumAccessRequests.length - 1) {
			//     requestedForumList.push(<span key={i + 0.5}>, </span>);
			// }
		}
		return requestedForumList;
	}

	useEffect(() => {
		// reset messages list when filters change :
		resetUserMessagesList();
	}, [searchContent]);

	async function handleRoleChange(event) {
		// update the user's role
		const newRole = event.target.value;
		// console.log("New role: ", newRole);
		// update the user's role in the database
		await APIEditUser(userId, null, null, null, null, null, newRole, token)
			.catch(error => console.error("Error editing user:", error));

		// reset the sidebar
		resetSideBar();

		// update the profile info
		setProfileInfo({ ...profileInfo, role: newRole });
		// reset the user messages list
		resetUserMessagesList();
	}

	function createRoleDropdown() {
		// If the user is deleted, just display "deleted"
		if (profileInfo.role === "deleted") {
			return <span style={{ color: getProfileColor(profileInfo.role) }}>{profileInfo.role}</span>;
		}

		// If the user is not an admin, just display the role
		if (accessLevel !== "admin") {
			return <span style={{ color: getProfileColor(profileInfo.role) }}>{profileInfo.role}</span>;
		}
	
		// Creates a dropdown with the different roles
		let roles = ["admin", "member", "unverified", "banned"];
		let roleDropdown = roles.map((role, index) => (
			<option key={index} value={role} style={{ color: getProfileColor(role) }} >{role}</option>
		));
	
		// Returns the dropdown
		return (
			<select id="profile-header-role-dropdown" value={profileInfo.role} onChange={handleRoleChange} style={{ color: getProfileColor(profileInfo.role) }}>
				{roleDropdown}
			</select>
		);
	}

	async function handleEditUsername() {
		// update the user's username
		if (confirmEditUsername) {
			// get the new username from the text field
			const newUsername = document.querySelector(".editUsernameField").value;
			// console.log("New username: ", newUsername);
			// update the user's username in the database
			await APIEditUser(userId, newUsername, null, null, null, null, null, token)
				.catch(error => console.error("Error editing user:", error));

			// reset the sidebar
			resetSideBar();

			// update the profile info
			setProfileInfo({ ...profileInfo, username: newUsername });
			// reset the user messages list
			resetUserMessagesList();
			// close the edit username field
			setConfirmEditUsername(false);
		} else {
			// open the edit username field
			setConfirmEditUsername(true);
		}
	}

	function handleEditMail() {
		// update the user's mail
		if (confirmEditMail) {
			// get the new mail from the text field
			const newMail = document.querySelector(".editMailField").value;
			// console.log("New mail: ", newMail);
			// update the user's mail in the database
			APIEditUser(userId, null, newMail, null, null, null, null, token)
				.catch(error => console.error("Error editing user:", error));
			// update the profile info
			setProfileInfo({ ...profileInfo, email: newMail });
			// close the edit mail field
			setConfirmEditMail(false);
		} else {
			// open the edit mail field
			setConfirmEditMail(true);
		}
	}

	function handleEditPassword() {
		// update the user's password
		if (confirmEditPassword) {
			// get the new password from the text field
			const newPassword = document.querySelector(".editPasswordField").value;
			// console.log("New password: ", newPassword);
			// update the user's password in the database
			APIEditUser(userId, null, null, newPassword, null, null, null, token)
				.catch(error => console.error("Error editing user:", error));
			// close the edit password field
			setConfirmEditPassword(false);
		} else {
			// open the edit password field
			setConfirmEditPassword(true);
		}
	}

	async function handleRemoveFromForum(forumIdParam) {
		// remove the user from a forum
		// console.log("Remove from forum: ", forumIdParam);
		await APIEditUser(userId, null, null, null, null, forumIdParam, null, token)
			.catch(error => console.error("Error editing user:", error));

		// update the profile info
		setProfileInfo({ ...profileInfo, privateForumAccess: profileInfo.privateForumAccess.filter(id => id !== forumIdParam) });

		// reset the sidebar
		resetSideBar();

		return;
	}

	const resetUserMessagesList = () => {
		// reset the user messages list
		setResetUserMessages(prevKey => prevKey + 1);
	};

	const handleDeleteAllUserMessages = () => {
		// delete all the user's messages
		APIDeleteAllUserPosts(userId, token);
		// reset the user messages list
		resetUserMessagesList();
		// close the confirmation message
		setConfirmDeleteAllUserMessages(false);
	}

	return (
		<div id="profile">
			{/* <div> tests: 
				<p>userId: {userId}</p>
				<p>connectedUserId: {connectedUserId}</p>
				<p>isConnectedUser: {isConnectedUser ? "true" : "false"}</p>
				<p>confirmDisconnect: {confirmDisconnect ? "true" : "false"}</p>
				<p>confirmDeleteAccount: {confirmDeleteAccount ? "true" : "false"}</p>
				<p>accessLevel: {accessLevel}</p>
				<p>profileInfo: {profileInfo ? JSON.stringify(profileInfo) : "Loading..."}</p>
			</div> */}
			<div id="profile-header">
				{/* <img src="https://via.placeholder.com/150" alt="Profile picture" /> */}
				<img className="profile-picture" src="https://static.vecteezy.com/system/resources/previews/013/331/127/original/account-avatar-dark-mode-glyph-ui-icon-personal-page-of-site-user-user-interface-design-white-silhouette-symbol-on-black-space-solid-pictogram-for-web-mobile-isolated-illustration-vector.jpg" alt="Profile picture" />
				<div id="profile-header-info">
				<div className="profile-name-container">
						<div className="info-box-profile">
							<p>(userId:{userId})</p>
						</div>
						<h2>{profileInfo ? profileInfo.username : "Loading..."}</h2>
					</div>
					<p>Role: {profileInfo ? createRoleDropdown() : "Loading..."} {(accessLevel === "admin" && profileInfo && profileInfo.role === "unverified") ? "❗" : ""}</p>
				</div>
				{/* button to disconnect if acess level is self, shows first a confirmation div */}
				{isConnectedUser ? (
					<div className="disconnection">
						{confirmDisconnect ? (
							<div>
								<p>Are you sure you want to disconnect?</p>
								<button onClick={handleDisconnect}>Confirm Disconnect</button>
								<button onClick={() => setConfirmDisconnect(false)}>Cancel</button>
							</div>
						) : (
							<div>
								<button onClick={handleDisconnect}>↪ Logout</button>
							</div>
						)}
					</div>
				) : null}
			</div>
			{/* list of forums the user is part of, must be links with ',' in between */}
			<p>Private Forum access: </p>
			{forumNames.length > 0 ? createForumList() : "None"}
			{isConnectedUser || (accessLevel === "admin") ? (
				<>
				<p>Requested Forums : {(accessLevel === "admin" && (createRequestedForumList() !== "None")) ? "❗" : ""} </p>
				{profileInfo ? createRequestedForumList() : "Loading..."}
				</>
			) : null }
			{isConnectedUser && <p>Mail : {profileInfo ? profileInfo.email : "Loading..."}</p>}
			{(isConnectedUser || (accessLevel === "admin")) ? (
				<>
					<h2>Settings :</h2>
					{(profileInfo && profileInfo.role === "deleted") ? (
						null
					) : (
						<div>
							{/* text field and confirm button for : edit username, edit mail, edit password, delete account, add to forum, remove from forum : */}
							{confirmEditUsername ? (
								<>
								<p>Edit username ?</p>
								<input className="editUsernameField" type="text" placeholder="New username" />
								<button className="button-profile-confirm" onClick={() => handleEditUsername()}>Confirm</button>
								<button className="button-profile-cancel" onClick={() => setConfirmEditUsername(false)}>Cancel</button>
								</>
							) : (
								<button className="button-profile-settings" onClick={() => handleEditUsername()}>Edit Username</button>
							)}
							{isConnectedUser ? (
								<>
								{confirmEditMail ? (
									<>
									<p>Edit mail ?</p>
									<input className="editMailField" type="text" placeholder="New mail" />
									<button className="button-profile-confirm" onClick={() => handleEditMail()}>Confirm</button>
									<button className="button-profile-cancel"onClick={() => setConfirmEditMail(false)}>Cancel</button>
									</>
								) : (
									<button className="button-profile-settings" onClick={() => handleEditMail()}>Edit Mail</button>
								)}
								</>
							) : null}
							{isConnectedUser ? (
								<>
								{confirmEditPassword ? (
									<>
									<p>Edit password ?</p>
									<input className="editPasswordField" type="text" placeholder="New password" />
									<button className="button-profile-confirm" onClick={() => handleEditPassword()}>Confirm</button>
									<button className="button-profile-cancel"onClick={() => setConfirmEditPassword(false)}>Cancel</button>
									</>
								) : (
									<button className="button-profile-settings" onClick={() => handleEditPassword()}>Edit Password</button>
								)}
								</>
							) : null}
							{confirmDeleteAccount ? (
								<>
								<p>Delete account ?</p>
								<button className="button-profile-confirm" onClick={onDeleteAccount}>Confirm</button>
								<button className="button-profile-cancel" onClick={() => setConfirmDeleteAccount(false)}>Cancel</button>
								</>
							) : (
								<button className="button-profile-settings" onClick={() => setConfirmDeleteAccount(true)}>Delete Account</button>
							)}
							{/* {accessLevel === "admin" ? (
								<>
								{confirmAddToForum ? (
									<>
									<p>Add to forum ?</p>
									<input className="addToForumField" type="text" placeholder="Forum id" />
									<button className="button-profile-confirm" onClick={() => handleAddToForum()}>Confirm</button>
									<button className="button-profile-cancel"onClick={() => setConfirmAddToForum(false)}>Cancel</button>
									</>
								) : (
									<button className="button-profile-settings" onClick={() => handleAddToForum()}>Add to Forum</button>
								)}
								{confirmRemoveFromForum ? (
									<>
									<p>Remove from forum ?</p>
									<input className="removeFromForumField" type="text" placeholder="Forum id" />
									<button className="button-profile-confirm" onClick={() => handleRemoveFromForum()}>Confirm</button>
									<button className="button-profile-cancel"onClick={() => setConfirmRemoveFromForum(false)}>Cancel</button>
									</>
								) : (
									<button className="button-profile-settings" onClick={() => handleRemoveFromForum()}>Remove from Forum</button>
								)}
								</>
							) : null} */}
						</div>
					)}
				</>
			) : null}
			<>
				<br/>
				<h2>User messages and responses</h2>
				<div>
					{isConnectedUser || accessLevel === "admin" ? (
						<>
						{confirmDeleteAllUserMessages ? (
							<>
							<p>Are you sure you want to delete all messages and responses?</p>
							<button className="button-profile-confirm" onClick={handleDeleteAllUserMessages}>Confirm</button>
							<button className="button-profile-cancel" onClick={() => setConfirmDeleteAllUserMessages(false)}>Cancel</button>
							</>
						) : (
							<button className="button-profile-settings" onClick={() => setConfirmDeleteAllUserMessages(true)}>Delete all messages and responses</button>
						)}
						</>
					) : null}
				</div>
				<UserMessagesList key={resetUserMessages} userId={userId} searchContent={searchContent} token={token} setMainContentTypeAndID={setMainContentTypeAndID} />
			</>
		</div>
	);
}

export default Profile;