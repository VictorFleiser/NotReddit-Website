import React, { useState } from 'react';
import { APICreateForum } from './api_forums.jsx';

function NewForum({ token, resetSideBar}) {

	const [name, setName] = useState('');
	const [description, setDescription] = useState('');
	const [access, setAccess] = useState('public'); // Default value
	const [showPopup, setShowPopup] = useState(false);
	const [popupMessage, setPopupMessage] = useState('');

	const handleSubmit = async (event) => {
		event.preventDefault();
		try {
			await APICreateForum(name, description, access, token);
			resetSideBar();
			setPopupMessage('Forum created successfully');
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		} catch (error) {
			console.error('Error creating forum:', error);
			setPopupMessage('Error: ' + error.response.data.error);
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		}
	};

	return (
		<div id="newforum" className="new-forum-container">
			<h2>New Forum</h2>
			<form onSubmit={handleSubmit}>
				<label htmlFor="forum-name">
					Name:
					<input type="text" id="forum-name" value={name} onChange={(e) => setName(e.target.value)} required />
				</label>
				<br />
				<label htmlFor="forum-description">
					Description:
					<textarea id="forum-description" value={description} onChange={(e) => setDescription(e.target.value)} required />
				</label>
				<br />
				<label htmlFor="forum-access">
					Access:
					<select id="forum-access" value={access} onChange={(e) => setAccess(e.target.value)} required>
						<option value="public">🌐 Public</option>
						<option value="private">🔐 Private</option>
						<option value="admin">👑 Admin</option>
					</select>
				</label>
				<br />
				<button type="submit">Create Forum</button>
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

export default NewForum;
