import React, { useState, useEffect } from 'react';
import { parseMessageContent, sanitizeInput, getProfileColor, timeAgo } from '../../utils.jsx';
import ResponseList from './ResponseList.jsx';
import { APIEditMessage, APIDeleteMessage } from './api_forums.jsx';

function Message({ messageData, forumId, searchContent, token, showResponses = true, setMainContentTypeAndID }) {
	
	const [responseList, setResponseList] = useState([]);
	const [showOptions, setShowOptions] = useState(false);
	const [isEditing, setIsEditing] = useState(false);
	const [editedTitle, setEditedTitle] = useState(messageData.title);
	const [editedContent, setEditedContent] = useState(messageData.content);
	const [showPopup, setShowPopup] = useState(false);
	const [popupMessage, setPopupMessage] = useState('');
	const [message, setMessage] = useState(messageData); // to modify the message data

	const handleProfileClick = (userId) => {
		setMainContentTypeAndID(["profile", userId]);
	};

	const handleForumClick = (forumId) => {
		setMainContentTypeAndID(["forum", forumId]);
	};

	useEffect(() => {
		if (showResponses) {
			setResponseList(<ResponseList numberOfMessagesStart={2} postPath={[forumId, messageData.id]} searchContent={searchContent} token={token} setMainContentTypeAndID={setMainContentTypeAndID} />);
		}
	}, []);

	const toggleOptions = () => {
		setShowOptions(!showOptions);
		if (isEditing) {
			setIsEditing(false);
		}
	};

	const toggleEditing = () => {
		setIsEditing(!isEditing);
	};

	const handleTitleChange = (event) => {
		setEditedTitle(event.target.value);
	};

	const handleContentChange = (event) => {
		setEditedContent(event.target.value);
	};

	const handleSave = async () => {
		toggleEditing(); // Exit editing mode
		try {
			const response = await APIEditMessage([forumId, message.id], token, editedTitle, editedContent);
			setMessage({ ...message, title: editedTitle, content: editedContent }); // Update the message data
			setPopupMessage('Message edited successfully');
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		} catch (error) {
			console.error("Error editing message:", error);
			setPopupMessage('Error: ' + error.response.data.error);
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		}
	};

	const handleDelete = async () => {
		if (window.confirm("Do you really want to delete this message?")) {
			try {
				const response = await APIDeleteMessage([forumId, messageData.id], token);
				setPopupMessage('Message deleted successfully');
				setShowPopup(true);
				setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
			} catch (error) {
				console.error("Error editing message:", error);
				setPopupMessage('Error: ' + error.response.data.error);
				setShowPopup(true);
				setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
			}
		}
	}
	
	return (
		<>
			<div className='MessageHeader'>
				<p>
					<a href="#" onClick={() => handleProfileClick(messageData.author_id)} className="profile-link" style={{ color: getProfileColor(messageData.author_role) }}>
						{messageData.author_username}
					</a>
				</p>
				<p>&nbsp;&nbsp;•&nbsp;&nbsp;</p>
				<div className="date-container">
					<p>{timeAgo(messageData.date)}</p>
					<div className="info-box">
						<p>{messageData.date} (messageId:{messageData.id})</p>
					</div>
				</div>
				<p></p>
				<div className="MessageOptionsButton" onClick={toggleOptions}>...</div>
			</div>
			<div>
				{showOptions && (
					<div className="MessageOptions">
						{isEditing ? (
							<>
								<button onClick={handleSave}>Save changes</button>
								<button onClick={toggleEditing}>Cancel</button>
							</>
						) : (
							<>
								<button onClick={toggleEditing}>Edit &#9998;</button>
								<button onClick={handleDelete}>Delete &#128465;</button>
							</>
						)}
					</div>
				)}
				<div className='MessageTitle'>
					{isEditing ? (
						<input className="MessageModifying" value={editedTitle} onChange={handleTitleChange} placeholder="Modify title..." />
					) : (
						message.title
					)}
				</div>
				<div className='MessageContent'>
					{isEditing ? (
						<textarea className="MessageModifying" value={editedContent} onChange={handleContentChange} placeholder="Modify content..." />
					) : (
						parseMessageContent(sanitizeInput(message.content))
					)}
				</div>
				{showResponses ? (
					<div className='MessageResponses'>
						{responseList}
					</div>
				) : (
					<div className='ForumTitle'>
						<br />
						<a href="#" onClick={() => handleForumClick(messageData.forumId)} className="forum-link">{messageData.forumTitle}</a>
					</div>
				)}
				{showPopup && (
					<div id="popup">
					<p>{popupMessage}</p>
					<button id="close-popup" onClick={() => setShowPopup(false)}>x</button>
					</div>
				)}
			</div>
		</>
	);
	
}

export default Message;