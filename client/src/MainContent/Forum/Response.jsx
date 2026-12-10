import React, { useState } from 'react';
import { parseMessageContent, sanitizeInput, getProfileColor, timeAgo } from '../../utils.jsx';
import ResponsesList from './ResponseList.jsx';
import { APIEditMessage, APIDeleteMessage } from './api_forums.jsx';

function Response({ responseData, postPath, searchContent, token, setMainContentTypeAndID }) {
	
	const { id, posterId, posterUsername, posterRole, date, responseContent, responseCount } = responseData;
	const newPostPath = [...postPath, id];

	const [showOptions, setShowOptions] = useState(false);
	const [isEditing, setIsEditing] = useState(false);
	const [editedContent, setEditedContent] = useState(responseContent);

	const handleProfileClick = (userId) => {
		setMainContentTypeAndID(["profile", userId]);
	};

	const toggleOptions = () => {
		setShowOptions(!showOptions);
		if (isEditing) {
			setIsEditing(false);
		}
	};

	const toggleEditing = () => {
		setIsEditing(!isEditing);
	};

	const handleContentChange = (event) => {
		setEditedContent(event.target.value);
	};

	const handleSave = async () => {
		toggleEditing(); // Exit editing mode
		try {   
			const response = await APIEditMessage(newPostPath, token, null, editedContent);
			// console.log("Message edited:", response);
			alert("Message modifié avec succès");
		} catch (error) {
			console.error("Error editing message:", error);
			alert("Erreur: " + error.response.data.error);
		}
	};

	const handleDelete = async () => {
		if (window.confirm("Are you sure you want to delete this response?")) {
			try {
				const response = await APIDeleteMessage(newPostPath, token);
				// console.log("Response deleted:", response);
				alert("Response deleted successfully");
			} catch (error) {
				console.error("Error deleting response:", error);
				alert("Error: " + error.response.data.error);
			}
		}
	};

	return (
		<>
			<div className='ResponseHeader'>
				<p>
					<a href="#" onClick={() => handleProfileClick(posterId)} className="profile-link" style={{ color: getProfileColor(posterRole) }}>
						{posterUsername}
					</a>
				</p>
				<p>&nbsp;&nbsp;•&nbsp;&nbsp;</p>
				<div className="date-container">
					<p>{timeAgo(date)}</p>
					<div className="info-box">
						<p>{date} (responseId:{id})</p>
					</div>
				</div>
				<div className="ResponseOptionsButton" onClick={toggleOptions}>...</div>
			</div>
			<div>
				{showOptions && (
					<div className="ResponseOptions">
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
				<div className='ResponseContent'>
					{isEditing ? (
						<textarea className="ResponseModifying" value={editedContent} onChange={handleContentChange} placeholder="Modifier la réponse..." />
					) : (
						parseMessageContent(sanitizeInput(editedContent))
					)}
				</div>
				<div className='ResponseResponses'>
					{/* Liste des réponses */}
					<ResponsesList numberOfMessagesStart={1} noResponse={responseCount === 0} postPath={newPostPath} searchContent={searchContent} connectedUserId={posterId} token={token} setMainContentTypeAndID={setMainContentTypeAndID} />
				</div>
			</div>
		</>
	);
}

export default Response;