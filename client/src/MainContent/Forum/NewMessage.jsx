import React, { useState } from 'react';
import { APIAddMessage } from './api_forums.jsx';

function NewMessage({ forumId, token }) {

	const [title, setTitle] = useState('');
	const [content, setContent] = useState('');
	const [showPopup, setShowPopup] = useState(false);
	const [popupMessage, setPopupMessage] = useState('');

	const handleSubmit = async (event) => {
		event.preventDefault();
		try {
			await APIAddMessage(forumId, title, content, token);
			setTitle('');
			setContent('');
			setPopupMessage('Message posted successfully');
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		} catch (error) {
			console.error('NewMessage: Error posting:', error.response.data.error);
			setPopupMessage('Error: ' + error.response.data.error);
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		}
	};

	return (
		<div id="new-message-container">
			<h3>New message</h3>
			<form onSubmit={handleSubmit}>
				<input
					type="text"
					id="title"
					value={title}
					onChange={(event) => setTitle(event.target.value)}
					placeholder="Title"
					required
				/>
				<br />
				<textarea
					id="content"
					value={content}
					onChange={(event) => setContent(event.target.value)}
					style={{ resize: 'none' }}
					rows="5"
					cols="40"
					placeholder="Text (required)"
					required
				></textarea>
				<br />
				{/* <input id="add_image_button" type="button" value="Add image" /> */}
				<input id="new_button" type="submit" value="Post" />
			</form>
			{showPopup && (
				<div id="popup">
					<p>{popupMessage}</p>
					<button id="close-popup" onClick={() => setShowPopup(false)}>x</button>
				</div>
			)}
		</div>
	);
}

export default NewMessage;