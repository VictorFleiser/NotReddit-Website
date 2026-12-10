// TestInfo est un composant de debug qui affiche les informations de test sur les différents states du site

function TestInfo({userId, token, searchContent, mainContentTypeAndID, isUserConnected}) {
	return (
		<div>
			<p>TestInfo :</p>
			<p>isUserConnected: {isUserConnected ? "true" : "false"}</p>
			<p>userId: {userId}</p>
			<p>token: {token}</p>
			<p>searchContent: term = {searchContent[0]}, date_debut = {searchContent[1]}, date_fin = {searchContent[2]}, byUser = {searchContent[3]}</p>
			<p>mainContentTypeAndID: type = {mainContentTypeAndID[0]}, ID = {mainContentTypeAndID[1]}</p>
		</div>
	);
}

export default TestInfo;