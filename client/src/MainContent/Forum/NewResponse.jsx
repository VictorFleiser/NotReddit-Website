import React, { useState } from 'react';
import { APIAddResponse } from './api_forums.jsx';

function NewResponse({ postPath, backgroundColor, token }) {

	const [replying, setReplying] = useState(false);
	const [response, setResponse] = useState('');
	const [showPopup, setShowPopup] = useState(false);
	const [popupMessage, setPopupMessage] = useState('');

	const handleEnvoyer = async () => {
		setResponse('');
		setReplying(false);
		try {
			await APIAddResponse(postPath, response, token);
			setPopupMessage('Reply posted successfully');
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		} catch (error) {
			console.error('NewResponse: Error posting:', error.response.data.error);
			setPopupMessage('Error: ' + error.response.data.error);
			setShowPopup(true);
			setTimeout(() => setShowPopup(false), 5000); // hide popup after 5s (css change needed)
		}
	};

	const handleAnnuler = () => {
		setResponse('');
		setReplying(false);
	};

	return (
		<div style={{ backgroundColor }} className='Reply'>
			{replying ? (
				<>
					<textarea
						className='new_comment_input'
						type='text'
						placeholder='Reply...'
						value={response}
						onChange={(event) => setResponse(event.target.value)}
					/>
					<button id="button-reply" className='new_comment_buttons2' onClick={handleEnvoyer}>Envoyer</button>
					<button id="button-reply" className='new_comment_buttons2' onClick={handleAnnuler}>Annuler</button>
				</>
			) : (
				<button id="button-reply" className='new_comment_buttons2' onClick={() => setReplying(!replying)}>Reply</button>
			)}
			{showPopup && (
				<div id="popup">
				<p>{popupMessage}</p>
				<button id="close-popup" onClick={() => setShowPopup(false)}>x</button>
				</div>
			)}
		</div>
	);
}

export default NewResponse;
