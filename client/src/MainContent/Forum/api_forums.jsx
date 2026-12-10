import axios from 'axios';

export const AccessForumInfo = async (forumId, token) => {
	try {
		const response = await axios.get('http://localhost:3001/api/forum', {
			params: { forumId: forumId },
			headers: { Authorization: `Bearer ${token}` }
		});
		return response.data;
	} catch (error) {
		console.error("Error accessing forum info:", error.response.data.error);
		return "error";
	}
}

export const APICreateForum = async (name, description, access, token) => {
	try {
		const response = await axios.post('http://localhost:3001/api/forum', { name, description, access }, { headers: { Authorization: `Bearer ${token}` } });
		return response.data;
	} catch (error) {
		console.error('Error creating forum:', error.response.data.error);
		throw error;
	}
}

export const APIGetForumMessages = async (forumId, numberOfMessages, lastMessageId, filters, token) => {
	try {
		const response = await axios.get('http://localhost:3001/api/posts', {
			params: {
				postPath: JSON.stringify([forumId]), // [1] for forum 1, [1, 1] for forum 1 message 1 etc.
				filters: JSON.stringify(filters),
				numberOfPosts: numberOfMessages,
				lastPostId: lastMessageId
			},
			headers: { Authorization: `Bearer ${token}` }
		});

		// Extract the messages from the response
		const messages = response.data;
		
		// Determine the last message id
		const lastMessageIdFromResponse = messages.length > 0 ? messages[messages.length - 1].id : null;

		// Determine if all messages have been loaded
		const loadedAllMessages = response.data.length < numberOfMessages;

		return { messages, lastMessageId: lastMessageIdFromResponse, loadedAllMessages };
	} catch (error) {
		console.error('Error fetching messages:', error);
		return { messages: [], lastMessageId: null, loadedAllMessages: true };
	}
};


export const APIGetForumResponses = async (postPath, numberOfResponses, lastResponseId, filters, token) => {
	try {
		const response = await axios.get('http://localhost:3001/api/posts', {
			params: {
				postPath: JSON.stringify(postPath),
				filters: JSON.stringify({filters}),
				numberOfPosts: numberOfResponses,
				lastPostId: lastResponseId
			},
			headers: { Authorization: `Bearer ${token}` }
		});

		// Extract the responses from the response
		const responses = response.data;

		// Determine the last response id
		const lastResponseIdFromResponse = responses.length > 0 ? responses[responses.length - 1].id : null;

		// Determine if all responses have been loaded
		const loadedAllResponses = responses.length < numberOfResponses;

		return { responses, lastResponseId: lastResponseIdFromResponse, loadedAllResponses };
	} catch (error) {
		console.error('Error fetching responses:', error);
		return { responses: [], lastResponseId: null, loadedAllResponses: true };
	}
};

export const APIGetUserPosts = async (userId, numberOfPosts, filters, token) => {
	const lastPostPath = JSON.stringify(null);
	const selectedUser = userId;
	filters = JSON.stringify(filters);
	try {
		const response = await axios.get('http://localhost:3001/api/user/posts', {
			params: { userId: selectedUser, lastPostPath: lastPostPath, filters: filters, numberOfPosts: numberOfPosts },
			headers: { Authorization: `Bearer ${token}` }
		});
		return response.data;
	} catch (error) {
		console.error("Error accessing user posts:", error.response.data.error);
	}
}


export const APIAddMessage = async (forumId, title, content, token) => {
	try {
		const response = await axios.post(
		'http://localhost:3001/api/post',
			{ title, content },
			{
				params: { postPath: JSON.stringify([forumId]) },
				headers: { Authorization: `Bearer ${token}` }
			}
		);
		return response.data;
	} catch (error) {
		console.error('api forums: Error posting:', error.response.data.error);
		throw error;
	}
};

export const APIAddResponse = async (postPath, content, token) => {
	try {
		const response = await axios.post(
			'http://localhost:3001/api/post',
			{ content },
			{
				params: { postPath: JSON.stringify(postPath) },
				headers: { Authorization: `Bearer ${token}` }
			}
		);
		return response.data;
	} catch (error) {
		console.error('api forums: Error posting response:', error.response.data.error);
		throw error;
	}
}

export const APIEditMessage = async (postPath, token, title, content) => {
	try {
		const response = await axios.put(
			'http://localhost:3001/api/post',
			{ title, content },
			{
				params: { postPath: JSON.stringify(postPath) },
				headers: { Authorization: `Bearer ${token}` }
			}
		);
		return response.data;
	} catch (error) {
		console.error('api forums: Error editing:', error.response.data.error);
		throw error;
	}
}

export const APIDeleteMessage = async (postPath, token) => {
	try {
		const response = await axios.delete('http://localhost:3001/api/post', {
			params: { postPath: JSON.stringify(postPath) },
			headers: { Authorization: `Bearer ${token}` }
		});
		return response.data;
	} catch (error) {
		console.error('api forums: Error deleting:', error.response.data.error);
		throw error;
	}
}

export async function fetchMessages() {
	try {
		const response = await axios.get('http://localhost:3001/api/messages');
		return (response.data);
	} catch (error) {
		console.error('Error fetching messages:', error);
	}
}

export async function handleNewMessage(newMessage) {
	try {
		await axios.post('http://localhost:3001/api/messages', newMessage);
	} catch (error) {
		console.error('Error adding message:', error);
	}
}

export async function resetAndPopulateDatabase() {
	try {
		await axios.get('http://localhost:3001/api/reset');
		console.log('Database reset');

		await axios.post('http://localhost:3001/api/populateDataBase');
		console.log('Database populated');
		window.location.reload();
	} catch (error) {
		console.error('Error resetting and populating database:', error);
	}
}
