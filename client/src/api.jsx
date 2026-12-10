import axios from "axios";

export const getConnectedUserInfo = async (token) => {
	try {
		const response = await axios.get('http://localhost:3001/api/connectedUser', { headers: { Authorization: `Bearer ${token}` } });
		return response.data;
	} catch (error) {
		console.error("Error getting connected user info:", error.response.data.error);
		return null;
	}
}

export const getForumInfo = async (forumId, token, ignoreErrorMessages) => {
	try {
		const response = await axios.get('http://localhost:3001/api/forum', {
			params: { forumId: forumId, ignoreErrorMessages: ignoreErrorMessages},
			headers: { Authorization: `Bearer ${token}` }
		});
		return response.data;
	} catch (error) {
		console.error("Error getting forum info:", error.response.data.error);
		return null;
	}
}

export const loginUser = async ({ email, password }) => {
	// login using /api/login, returns a jwt token and the connected user's id
	// console.log("Trying to login as user ", email, " with password ", password);
	try {
		const response = await axios.post('http://localhost:3001/api/login', { email: email, password: password });

		let token = response.data.token;
		let userId = response.data.userId;
		return { token, userId };

	} catch (error) {
		console.error("Error logging in:", error.response.data.error);
		return error.response.data.error;
	}
}

export const logoutUser = async () => {
	// logout using /api/logout         This function is basically useless, it's just useful if we ever add something server side like counting the number of connected users or something like that
	// console.log("Trying to logout, (doesn't do anything server side, just removes the token from the state client side)");
	try {
		const response = await axios.post('http://localhost:3001/api/logout', {});
		if (response.status === 200) {
			// console.log("Logout successful");
		} else {
			console.error("Error logging out:", response.data.error);
		}
	} catch (error) {
		console.error("Error logging out:", error.response.data.error);
	}
}

export const registerUser = async ({ username, email, password }) => {
	// register using /api/register
	// console.log("Trying to register as user ", username, " with password ", password, " and email ", email);
	try {
		const response = await axios.post('http://localhost:3001/api/register', { username: username, password: password, email: email });
		// console.log("Registration successful, user id: ", response.data.userId);
		return response.data.userId;
	} catch (error) {
		// console.log(error);
		console.error("Error registering:", error.response.data.error);
		return -1;
	}
}

export const accessProfileInfo = async (userId, token) => {
	
	if (userId === -1) {
		return null;
	}
	// console.log("Trying to access profile info for user ", userId, " as user corresponding to token");
	try {
		const response = await axios.get('http://localhost:3001/api/user', {
			params: { userId: userId },
			headers: { Authorization: `Bearer ${token}` }
		});
		// console.log("Profile info: ", response.data);
		return response.data;
	} catch (error) {
		console.error("Error accessing profile info:", error.response.data.error);
	}
}

export const APIDeleteUser = async (userId, token) => {
	// delete using /api/delete
	// parameters : connectedUserId, userId, token
	// console.log("Trying to delete user ", userId, " as user corresponding to token");
	try {
		const response = await axios.delete('http://localhost:3001/api/user', {
			params: { userId: userId },
			headers: { Authorization: `Bearer ${token}` }
		});
		// console.log("Deletion successful");
	} catch (error) {
		console.error("Error deleting:", error.response.data.error);
	}
}

export const APIEditUser = async (userId, newUsername, newEmail, newPassword, newForumId, removedForumId, newRole, token) => {
	try {
		const response = await axios.put('http://localhost:3001/api/user', {
			// userId: selectedUser,
			username: newUsername,
			email: newEmail,
			password: newPassword,
			role: newRole,
			addPrivateForumAccessStr: newForumId,
			removePrivateForumAccessStr: removedForumId
		}, {
			params: { userId: userId },
			headers: { Authorization: `Bearer ${token}` }
		});
		// console.log("Modification successful");
		return response.data;
	}
	catch (error) {
		console.error("Error modifying:", error.response.data.error);
	}
}

export const APIDeleteAllUserPosts = async (userId, token) => {
	try {
		const response = await axios.delete('http://localhost:3001/api/user/posts', {
			params: { userId: userId },
			headers: { Authorization: `Bearer ${token}` }
		});
		// console.log("Deletion successful");
	} catch (error) {
		console.error("Error deleting posts:", error.response.data.error);
	}
}

export const APICheckIfUserHasAccessToForum = async (userId, forumId, token) => {
	// console.log("userId: ", userId);
	// console.log("forumId: ", forumId);
	const forumInfo = await getForumInfo(forumId, token, true);
	// console.log("forumInfo: ", forumInfo);
	// console.log("forumInfo.access: ", forumInfo.access);
	if (forumInfo.access === 'public') {
		return true;
	}
	if (userId === -1) {
		return false;
	}
	const profileInfo = await accessProfileInfo(userId, token);
	// console.log("profileInfo: ", profileInfo);
	const InfoLoadedCorrectly = forumInfo !== null && profileInfo !== null;
	if (InfoLoadedCorrectly) {
		return profileInfo.privateForumAccess.includes(forumId) || profileInfo.role === 'admin' || forumInfo.access === 'public';
	} else {
		return false;
	}
}

export const APIAddPrivateForumRequest = async (forumId, token) => {
	try {
		const response = await axios.post('http://localhost:3001/api/privateForumRequest', {
		}, {
			params: { forumId: forumId},
			headers: { Authorization: `Bearer ${token}` }
		});
		// console.log("Request successful");
	} catch (error) {
		console.error("Error requesting access:", error.response.data.error);
	}
}

export const APIRemovePrivateForumRequest = async (userId, forumId, token) => {
	try {
		const response = await axios.delete('http://localhost:3001/api/privateForumRequest', {
			params: { forumId: forumId , userId: userId},
			headers: { Authorization: `Bearer ${token}` }
		});
		// console.log("Removal successful");
	} catch (error) {
		console.error("Error removing request:", error.response.data.error);
	}
}

export const APIFetchUserList = async (token) => {
	try {
		// console.log("Trying to fetch users list");
		// console.log("Token: ", token);
		const response = await axios.get('http://localhost:3001/api/users', {
			headers: { Authorization: `Bearer ${token}` }
		});
		return response.data;
	} catch (error) {
		console.error("Error fetching users list:", error.response.data.error);
	}
}

export const APIFetchForumList = async (token) => {
	try {
		const response = await axios.get('http://localhost:3001/api/forums', {
			headers: { Authorization: `Bearer ${token}` }
		});
		return response.data;
	} catch (error) {
		console.error("Error fetching forums list:", error.response.data.error);
	}
}