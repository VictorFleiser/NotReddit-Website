import { useRef, useState } from "react";
import { loginUser, registerUser } from './api.jsx';

function ConnectionForm({ onConnect, onCancel }) {

	const usernameRef = useRef();
	const passwordRef = useRef();
	const confirmPasswordRef = useRef();
	const emailRef = useRef();
	const [isSigningUp, setIsSigningUp] = useState(false);

	const handleSubmit = async (event) => {
		event.preventDefault();
		const email = emailRef.current.value;
		const password = passwordRef.current.value;
	
		if (isSigningUp) {  // if signing up, register the new user before connecting
			const confirmPassword = confirmPasswordRef.current.value;
			const username = usernameRef.current.value;
			if (password !== confirmPassword) {
				alert("Passwords do not match");
				return;
			}
			// Register a new user
			const resultId = await registerUser({ username, email, password });
			if (resultId == -1) {
				alert("Registration failed, username or email already taken");
				return;
			}
		}   // else connect the user directly
		// Connect user
		const loginResult = await loginUser({ email, password });
		if (loginResult.token != null && loginResult.userId != -1) {
			onConnect(loginResult.userId, loginResult.token);
		} else {
			alert(loginResult);
		}
	};

	const handleToggleForm = () => {
		setIsSigningUp((prevIsSigningUp) => !prevIsSigningUp);
	};

	return (
		<div className="connection-form">
			<h2 id="connect_text">{isSigningUp ? 'Create a new account' : 'Connect'}</h2>
			<form name="connexion-form" onSubmit={handleSubmit}>
				{isSigningUp && <input id="input_username" ref={usernameRef} type="text" placeholder="Username" />}
				<input id="input_email" ref={emailRef} type="email" placeholder="Email" />
				<input id="input_pw" ref={passwordRef} type="password" placeholder="Password" />
				{isSigningUp && <input id="input_confirm_pw" ref={confirmPasswordRef} type="password" placeholder="Confirm Password" />}
				<br />
				<button id="button_connect" type="submit">{isSigningUp ? 'Continue' : 'Connect'}</button>
				<button id="button_cancel" onClick={onCancel}>Cancel</button>
				<button id="button_toggle_form" type="button" onClick={handleToggleForm}>{isSigningUp ? 'I already have an account' : 'New User'}</button>
			</form>
		</div>
	);
}

export default ConnectionForm;