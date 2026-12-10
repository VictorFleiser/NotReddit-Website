import { useRef } from 'react';
import logoImg from'./images/notreddit-logo-larger.png';
import textImg from './images/notreddit_text_logo.png';

function Header ({ isUserConnected , handleConnectButton , handleProfileClick, setSearchContent}) {

	return (
		<header>
			<div id="logo">
				<img id="logoimg" src={logoImg} width={60} alt="🙃"/>
				<img id="logotext" src={textImg} width={200} alt="NotReddit"/>
			</div>
			<Searchbar setSearchContent={setSearchContent}/>
			<Account isUserConnected={isUserConnected} handleConnectButton={handleConnectButton} handleProfileClick={handleProfileClick}/>
		</header>
	);
}

function Searchbar ({setSearchContent}) {
	const searchTermRef = useRef();
	const dateDebutRef = useRef();
	const dateFinRef = useRef();

	const handleSubmit = (event) => {
		event.preventDefault();
		const searchTerm = searchTermRef.current.value;
		const dateDebut = dateDebutRef.current.value;
		const dateFin = dateFinRef.current.value;
		const byUser = null;	// There is no search by user, but it is used by the profile to retrieve the messages of a user
		setSearchContent([searchTerm, dateDebut, dateFin, byUser]);
	};

	return (
		<form id="search" onSubmit={handleSubmit}>
			<input ref={searchTermRef} id="searchbar" type="text" placeholder="🔎 Search"/>
			<input type="submit" id="search_button" value="Search"/>
			<input type="submit" id="small_search_button" value="🔎"/>
			<div id="filter_div">
				<div id="date_start">
					<label htmlFor="date_strt">Start Date</label><input ref={dateDebutRef} type="date" id="date_strt"/>
				</div>
				<div id="date_end2">
					<label htmlFor="date_end">End Date</label><input ref={dateFinRef} type="date" id="date_end"/>
				</div>          
			</div>
		</form>
	);
}

function Account ({ isUserConnected, handleConnectButton, handleProfileClick}) {
	return (
		<div>
			{isUserConnected ? 
				<button id="button_header_profile" onClick={handleProfileClick}>
					Profile
				</button> :
				<button id="button_header_connect" onClick={handleConnectButton}>
					Connect
				</button>
			}
		</div>
	);
}
export default Header;