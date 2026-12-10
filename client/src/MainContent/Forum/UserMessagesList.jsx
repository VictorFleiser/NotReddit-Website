import React, { useState, useEffect } from 'react';
import { APIGetUserPosts } from './api_forums.jsx';
import Message from './Message.jsx';

function UserMessagesList({ userId, searchContent, token, setMainContentTypeAndID }) {
	const [messages, setMessages] = useState([]);

	const addMessages = (newMessages) => {
		setMessages((prevMessages) => [...prevMessages, ...newMessages]);
	};

	const fetchMessages = async (numberOfPosts) => {
		const newMessagesData = await APIGetUserPosts(userId, numberOfPosts, searchContent, token);
		
		addMessages(newMessagesData.map((message) => (
			<Message key={message.id} messageData={message} forumId={message.forumId} searchContent={searchContent} token={token} showResponses={false} setMainContentTypeAndID={setMainContentTypeAndID} />
		)));
	};

	useEffect(() => {
		fetchMessages(999);
	}, []);

	return (
		<div>
			{messages.length === 0 ? (
				<div>There are no messages</div>
			) : (
				<>
					<ul className='messageList'>
						{messages.map((message, index) => (
							<li className='Message' key={index}>{message}</li>
						))}
					</ul>
				</>
			)}
		</div>
	);
}

export default UserMessagesList;