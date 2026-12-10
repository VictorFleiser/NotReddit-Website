export const sanitizeInput = (input) => {
	const div = document.createElement('div');
	div.textContent = input;
	return div.innerHTML;
};

export const parseMessageContent = (content) => {
	const urlRegex = /(https?:\/\/[^\s]+)/g;
	const words = content.split(' ');
	return words.map((word, index) => {
		if (urlRegex.test(word)) {
			return <a href={word.startsWith('http') ? word : `http://${word}`} target="_blank" rel="noopener noreferrer" key={index}>{word}</a>;
		} else {
			return word;
		}
	}).reduce((prev, current, index) => {
		return index === 0 ? [current] : [...prev, ' ', current];
	}, []);
};

export const getProfileColor = (role) => {
	switch (role) {
		case "admin":
			return "#F55"; // Couleur pour les administrateurs
		case "member":
			return "#7fffff"; // Couleur pour les membres
			// return "#DFD"; // Couleur pour les membres
		case "guest":
			return "FFF"; // Couleur pour les invités
		case "unverified":
			return "#DFD"; // Couleur pour les utilisateurs non vérifiés
			// return "#AAA"; // Couleur pour les utilisateurs non vérifiés
		case "banned":
			return "#666"; // Couleur pour les utilisateurs bannis
			// return "black"; // Couleur pour les utilisateurs bannis
		case "deleted":
			return "#666"; // Couleur pour les utilisateurs supprimés
		default:
			return "white"; // Couleur par défaut
	}
};

export const timeAgo = (timestamp) => {
	const currentDate = new Date();
	const previousDate = new Date(timestamp);
	const elapsedMilliseconds = currentDate - previousDate;

	const seconds = Math.round(elapsedMilliseconds / 1000);
	const minutes = Math.round(seconds / 60);
	const hours = Math.round(minutes / 60);
	const days = Math.round(hours / 24);
	const weeks = Math.round(days / 7);
	const months = Math.round(days / 30);
	const years = Math.round(days / 365);

	// Logic to return the appropriate elapsed time string
	if (seconds < 60) {
		return 'less than a minute ago';
	} else if (minutes === 1) {
		return 'a minute ago';
	} else if (minutes < 60) {
		return `${minutes} minutes ago`;
	} else if (hours === 1) {
		return 'an hour ago';
	} else if (hours < 24) {
		return `${hours} hours ago`;
	} else if (days === 1) {
		return 'a day ago';
	} else if (days < 7) {
		return `${days} days ago`;
	} else if (weeks === 1) {
		return 'a week ago';
	} else if (weeks < 4) {
		return `${weeks} weeks ago`;
	} else if (months === 1) {
		return 'a month ago';
	} else if (months < 12) {
		return `${months} months ago`;
	} else if (years === 1) {
		return 'a year ago';
	} else {
		return `${years} years ago`;
	}
};
