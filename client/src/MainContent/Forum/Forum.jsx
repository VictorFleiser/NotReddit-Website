import React, { useState, useEffect } from 'react';
import MessageList from './MessageList.jsx';
import NewMessage from './NewMessage.jsx';
import { AccessForumInfo } from './api_forums.jsx';
import { APICheckIfUserHasAccessToForum, APIAddPrivateForumRequest } from '../../api.jsx';

function Forum({ forumId, searchContent, connectedUserId, token, setMainContentTypeAndID }) {
	
	const [forumInfo, setForumInfo] = useState(null);
	const [hasAccess, setHasAccess] = useState(false);
	const [requestSent, setRequestSent] = useState(false);

	useEffect( () => {
		async function fetchForumInfo () {
			try {
				const info = await AccessForumInfo(forumId, token);
				setForumInfo(info);
			} catch (error) {
				console.error("Error accessing forum info:", error);
				setForumInfo("error");
			}
			const hasAccesss = await APICheckIfUserHasAccessToForum(connectedUserId, forumId, token);
			// console.log("hasAccesss:", hasAccesss);
			setHasAccess(hasAccesss);
		};

		fetchForumInfo();
		// console.log("hasAccess:", hasAccess);
	}, [forumId, connectedUserId]);

	if (forumInfo === "error") {
		return <p>Error accessing forum info: it may not exist anymore</p>;
	} else if (!forumInfo) {
		return <p>Loading...</p>;
	}

	function handleAskForAccess() {
		// console.log("Asking for access to forum", forumId);
		APIAddPrivateForumRequest(forumId, token);
		setRequestSent(true);
	}

	return (
		<div id="forum">
			<h2>Forum: {forumInfo.name}</h2>
			<h4>{forumInfo.description}&nbsp;
			{forumInfo.access === 'public' ? '🌐' :
					forumInfo.access === 'admin' ? '👑' :
					forumInfo.access === 'private' ? '🔐' : ''}
			</h4>
			{hasAccess ? (
				<>
				<p>{forumInfo.messages_count} messages</p>
				{connectedUserId !== -1 ? 
					<NewMessage forumId={forumId} token={token} /> :
					<p className="forum-no-newmessage">Please login to add a post</p>
				}
				<MessageList forumId={forumId} searchContent={searchContent} connectedUserId={connectedUserId} token={token} setMainContentTypeAndID={setMainContentTypeAndID} />
				</>
			) : (
				<>
				<p>You do not have access to this forum</p>
				{connectedUserId === -1 ? (
					<>
					<p>Guest users can only access public forums</p>
					</>
				) : (
					<>
					{requestSent ? (
						<p>Request sent</p>
					) : (
						<button className="button-ask-forum-access" onClick={handleAskForAccess}>Ask for access</button>
					)}
					</>
				)}
				</>
			)}
		</div>
	);
}

export default Forum;