import { useState, useEffect } from 'react';
import Header from './Header.jsx';
import MainContent from './MainContent/MainContent.jsx';
import Footer from './Footer.jsx';
import ConnectionForm from './ConnectionForm.jsx';
import './css.css';
import { logoutUser, getConnectedUserInfo } from './api.jsx';
// import TestInfo from './TestInfo.jsx';	// Debug component
import Cookies from 'js-cookie';

function Root (props) {
	
	const [isUserConnected, setIsUserConnected] = useState(false);
	const [showConnectionForm, setShowConnectionForm] = useState(false);
	const [userId, setUserId] = useState(-1);
	const [token, setToken] = useState(null);
	const [searchContent, setSearchContent] = useState([null, null, null, null]); // search term, start date, end date, by user
	const [mainContentTypeAndID, setMainContentTypeAndID] = useState(['forum', 1]); // type of content and ID

	useEffect(() => {
		// Check if token exists in cookie
		async function checkIfToken() {
			const cookieToken = Cookies.get('jwt');
			// console.log("Token found in cookie:", cookieToken);
			if (cookieToken) {
				const connectedUserInfo = await getConnectedUserInfo(cookieToken);
				// console.log("Connected user info:", connectedUserInfo);
				if (connectedUserInfo) {
					setUserId(connectedUserInfo.id);
					setIsUserConnected(true);
				}
			}
			setToken(cookieToken);
		}
		checkIfToken();
	}, []);


	useEffect(() => {
		// If the user is connected, load the forum by default
		if (isUserConnected) {
			setMainContentTypeAndID(["forum", 1]);
		}
	}, [isUserConnected]);

	const handleConnect = (userId, token) => {
		setUserId(userId); // Set user ID
		if (userId != -1) {
			// console.log("Connected as user ", userId);
			setIsUserConnected(true); // Set user connected
			updateToken(token);
		}
		else {
			// console.log("Connection failed, root.jsx handleConnect function");
		}
		setShowConnectionForm(false); // Hide connection form
	};

	// updates the token in the state and in the cookie
	const updateToken = (newToken) => {
		// console.log("Updating token to:", newToken);
		setToken(newToken);
		if (newToken === null) {
			Cookies.remove('jwt');
			// console.log("Token removed from cookie");
		}
		else {
			Cookies.set('jwt', newToken, { expires: 1 });	// expires in 1 day
			// console.log("Token saved in cookie");
		}
	};

	const handleConnectButton = () => {
		setShowConnectionForm(true);
	};

	const handleCancelButton = () => {
		setShowConnectionForm(false);
	};

    const handleDisconnect = async () => {
        setIsUserConnected(false);
        setUserId(-1); // Reset user ID
		updateToken(null);
		const logoutResult = await logoutUser({ token: token, setToken: updateToken });	// basically useless, but useful if we add some server-side functionality like counting the number of connected users or invalidating the token server-side
    };
	
	const handleProfileClick = () => {
		setMainContentTypeAndID(["profile", userId]);
	};

	return (
		<div id="root_">
			<div className={showConnectionForm ? "overlay visible" : "overlay"}>
				{/* Overlay content */}
				{showConnectionForm && <ConnectionForm onConnect={handleConnect} onCancel={handleCancelButton} />}
			</div>
			{/* Other components */}
			{/* <TestInfo userId={userId} token={token} searchContent={searchContent} mainContentTypeAndID={mainContentTypeAndID} isUserConnected={isUserConnected}/> */}
			<Header isUserConnected={isUserConnected} handleConnectButton={handleConnectButton} handleProfileClick={handleProfileClick} setSearchContent={setSearchContent}/>
			<MainContent mainContentTypeAndID={mainContentTypeAndID} setMainContentTypeAndID={setMainContentTypeAndID} searchContent={searchContent} setSearchContent={setSearchContent} connectedUserId={userId} token={token} onDisconnect={handleDisconnect}/>
			<Footer/>
		</div>
	);
	
}

export default Root;