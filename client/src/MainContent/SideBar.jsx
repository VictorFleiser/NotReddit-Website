import React, { useState } from 'react';
import { getProfileColor } from "./../utils.jsx";

function SideBar({ setMainContentTypeAndID, forumsList, usersList, isAdmin }) {
	const [showUsers, setShowUsers] = useState(false);

	return (
		<aside id="sidebar">
			<div id="sidebar_buttons">
				<div id="sidebar_buttons_forums">
					{/* There's no critical information */ }
					{forumsList && forumsList.map((forum, index) => (
						<button key={index} onClick={() => {setMainContentTypeAndID(["forum", forum.id]);}}>
							{forum.id}. {forum.name}&nbsp;
							{forum.access === 'public' ? '🌐' :
							forum.access === 'admin' ? '👑' :
							forum.access === 'private' ? '🔐' : ''}
						</button>
					))}
					{isAdmin && <button onClick={() => setMainContentTypeAndID(["new_forum", null])}>+ New Forum</button>}
				</div>
				<hr/>
				<div id="sidebar_buttons_profiles">
					<button onClick={() => setShowUsers(!showUsers)}>
						{showUsers ? '▴ Hide Users' : '▾ Show Users'}
					</button>
					{showUsers &&usersList && usersList.map((user, index) => (
						<button 
							key={index} 
							onClick={() => {setMainContentTypeAndID(["profile", user.id]);}}
							style={{ wordBreak: 'break-word', color: getProfileColor(user.role)}} 
						>
						{user.id}. {user.username} {(isAdmin && ((user.privateForumAccessRequests && user.privateForumAccessRequests.length > 0) || user.role === 'unverified')) ? '❗' : ''}
					</button>
					))}
				</div>
				<br/>	
			</div>
		</aside>
	);
}

export default SideBar;