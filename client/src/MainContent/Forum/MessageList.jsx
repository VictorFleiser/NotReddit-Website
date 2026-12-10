import React, { useState, useEffect } from 'react';
import { APIGetForumMessages } from './api_forums.jsx';
import Message from './Message.jsx';

function MessageList({ forumId, searchContent, token, setMainContentTypeAndID }) {
	
	const [messages, setMessages] = useState([]);
	const [lastMessageId, setLastMessageId] = useState(0);
	const [loadedAllMessages, setLoadedAllMessages] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	const addMessages = (newMessages) => {
		setMessages((prevMessages) => [...prevMessages, ...newMessages]);
	};

	const fetchMessages = async (numberOfMessages, reloadWithFilters) => {
		setIsLoading(true);
		const lastMId = reloadWithFilters ? 0 : lastMessageId
		const { messages: newMessagesData, lastMessageId: lastMesId, loadedAllMessages: loadedAllMessages } = await APIGetForumMessages(forumId, numberOfMessages, lastMId, searchContent, token);
		setIsLoading(false);
		if (lastMesId === null) {
			setLoadedAllMessages(true);
			return;
		}
		setLastMessageId(lastMesId);
		setLoadedAllMessages(loadedAllMessages);
		for (let i = 0; i < newMessagesData.length; i++) {
			addMessages([<Message key={newMessagesData[i].id} messageData={newMessagesData[i]} forumId={forumId} searchContent={searchContent} token={token} showResponses={true} setMainContentTypeAndID={setMainContentTypeAndID} />]);
		}
	};
	
	useEffect(() => {
		setMessages([]);
		let reloadWithFilters = lastMessageId === 0 ? false : true;
		setLastMessageId(0);
		setLoadedAllMessages(false);
		setIsLoading(false);
		fetchMessages(10, reloadWithFilters);
	}, [searchContent]);

	return (
		<div>
			{messages.length === 0 ? (
				<div>Il n'y a pas de messages</div>
			) : (
				<>
					<ul className='messageList'>
						{messages.map((message, index) => (
							<li className='Message' key={index}>{message}</li>
						))}
					</ul>
					{loadedAllMessages ? (
						<></>
					) : (
						<>
							{isLoading ? (
								<></>
							) : (
								<button id="voirplus" onClick={() => fetchMessages(5)}>▾ Show more</button>
							)}
						</>
					)}
				</>
			)}
		</div>
	);
}

export default MessageList;