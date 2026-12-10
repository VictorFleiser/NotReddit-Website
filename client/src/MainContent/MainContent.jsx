import { useState, useEffect } from 'react';
import Forum from './Forum/Forum.jsx';
import SideBar from './SideBar.jsx';
import Profile from './Profile.jsx';
import { APIFetchUserList, APIFetchForumList } from '../api.jsx';
import NewForum from './Forum/NewForum.jsx';

function MainContent({ mainContentTypeAndID, setMainContentTypeAndID, searchContent, setSearchContent, connectedUserId, token, onDisconnect}) {
	
	const [isLoading, setIsLoading] = useState(false);
	const [forumsList, setForumsList] = useState(null);
	const [usersList, setUsersList] = useState(null);
	const [isAdmin, setIsAdmin] = useState(false); // true if the connected user is an admin
	
	const wait1 = new Promise(resolve => setTimeout(resolve, 100)); // promise to simulate delay
	
	const handleDisconnect = () => {
		setMainContentTypeAndID(['forum', 1]);
		onDisconnect(); 
	};

	useEffect(() => {
		// Update content, kinda useless but I do it so the code is forced to create a new Forum component when the forum changes instead of trying to update the existing one
		setIsLoading(true);
		wait1.then(() => {
			setIsLoading(false);
			switch (mainContentTypeAndID[0]) {
				case 'forum':
					setSearchContent([searchContent[0], searchContent[1], searchContent[2], null])	// reset searchContent to show messages from all users
					break;
				case 'profile':
					setSearchContent([searchContent[0], searchContent[1], searchContent[2], mainContentTypeAndID[1]])	// set searchContent to show messages from the user
					break;
				case 'new_forum':
				default:
					break;
			}
		});
	}, [mainContentTypeAndID]);
	
	const fetchForumsList = async () => {
		// fetch the list of forums
		try {
			const response = await APIFetchForumList(token);
			setForumsList(response);
		} catch (error) {
			console.error("Error fetching forums list:", error);
		}
	};
	
	useEffect(() => {
		fetchForumsList();
	}, [connectedUserId]); // fetch the list of forums when the connected user changes
	
	const fetchUsersList = async () => {
		// fetch the list of users
		try {
			const response = await APIFetchUserList(token);
			setUsersList(response);
		} catch (error) {
			console.error("Error fetching users list:", error);
		}
		// check if the connected user is an admin
		if (usersList !== null && connectedUserId !== -1) {
			const admin = usersList.find(user => user.id === connectedUserId);
			if (admin && admin.role === 'admin') {
				setIsAdmin(true);
				return;
			}
		}
		setIsAdmin(false);
	}
	
	useEffect(() => {
		// fetch the list of users
		fetchUsersList();
	}, [token]);
	
	const resetSideBar = () => {
		// reset the SideBar component
		fetchForumsList();
		fetchUsersList();
	}
	
	function returnMainContent( ) {
		// returns Forum or Profile component depending on the mainContentTypeAndID
		if (!isLoading && mainContentTypeAndID[0] === 'forum') {
			return <Forum forumId={mainContentTypeAndID[1]} searchContent={searchContent} connectedUserId={connectedUserId} token={token} setMainContentTypeAndID={setMainContentTypeAndID}/>;
		} else if (!isLoading && mainContentTypeAndID[0] === 'profile') {
			// if the profile is the connected user's profile, isConnectedUser is true, otherwise it is false
			return <Profile userId={mainContentTypeAndID[1]} connectedUserId={connectedUserId} onDisconnect={handleDisconnect} searchContent={searchContent} token={token} setMainContentTypeAndID={setMainContentTypeAndID} resetSideBar={resetSideBar}/>;
		} else if (!isLoading && mainContentTypeAndID[0] === 'new_forum') {
			// if the profile is the connected user's profile, isConnectedUser is true, otherwise it is false
			return <NewForum token={token} resetSideBar={resetSideBar}/>;
		} else if (isLoading) {
			// content not loaded yet
			return <p>Loading...</p>;
		} else {
			return <p>Error</p>;
		}
	}
	
	return (
		<main id="main" >
			<SideBar setMainContentTypeAndID={setMainContentTypeAndID} forumsList={forumsList} usersList={usersList} isAdmin={isAdmin}/>
			<div id="content-container">
				{returnMainContent()}
			</div>
		</main>
	);
}

export default MainContent;