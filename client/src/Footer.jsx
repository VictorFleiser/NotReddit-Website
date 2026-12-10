import { resetAndPopulateDatabase } from './MainContent/Forum/api_forums.jsx';

function Footer(props) {
	return (
		<footer>
			<div id="tests" >
				<button onClick={resetAndPopulateDatabase} id="db-button">Reset and Populate DB</button>
			</div>
			<p>2024 - NotReddit - LU3IN017</p>
			<p>Victor Fleiser & Thomas Marchand - <a href="https://github.com/VictorFleiser/LU3-Technologie-du-Web-site">Github</a></p>
		</footer>
	);
}

export default Footer;