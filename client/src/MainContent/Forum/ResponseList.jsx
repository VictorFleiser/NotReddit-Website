import React, { useState, useEffect } from 'react';
import { APIGetForumResponses } from './api_forums.jsx';
import Response from './Response.jsx';
import NewResponse from './NewResponse.jsx';

function ResponseList({ numberOfMessagesStart = 0, noResponse = false, postPath, searchContent, token, setMainContentTypeAndID }) {

	const [responses, setResponses] = useState([]);
	const [lastResponseId, setLastResponseId] = useState(0);
	const [loadedAllResponses, setLoadedAllResponses] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	const calculateBackgroundColor = () => {
		const maxColorValue = 200;
		const changeSpeed = 3;
		const rgb = Math.min(Math.floor(30 + (postPath.length * changeSpeed)), maxColorValue);

		return `rgb(${rgb}, ${rgb}, ${rgb})`;
	};

	const backgroundColor = calculateBackgroundColor();

	// Function to add responses to the state
	const addResponses = (newResponses) => {
		setResponses((prevResponses) => [...prevResponses, ...newResponses]);
	}

	const fetchResponses = async (numberOfResponses) => {
		// Fetch responses
		if (numberOfResponses === 0) {
			return;
		}

		setIsLoading(true);
		const { responses: newResponsesData, lastResponseId: lastResId, loadedAllResponses: loadedAllResponses } = await APIGetForumResponses(postPath, numberOfResponses, lastResponseId, searchContent, token);
		setIsLoading(false);
		
		setLastResponseId(lastResId);
		setLoadedAllResponses(loadedAllResponses);
		for (let i = 0; i < newResponsesData.length; i++) {
			// Convert the response data to the format of the database
			const responseData = {
				id: newResponsesData[i].id,
				posterId: newResponsesData[i].author_id,
				posterUsername: newResponsesData[i].author_username,
				posterRole: newResponsesData[i].author_role,
				date: newResponsesData[i].date,
				responseContent: newResponsesData[i].content,
				responseCount: newResponsesData[i].replies_count
			};
			addResponses([<Response className="Response" responseData={responseData} postPath={postPath} searchContent={searchContent} token={token} setMainContentTypeAndID={setMainContentTypeAndID} />]);
		}
		// We reached the end of the responses, or replies_count is equal to 0
		if (lastResId === 1 || noResponse) { 
			setLoadedAllResponses(true);
			return;
		}
	}

	useEffect(() => {
		// Add numberOfMessagesStart responses at the beginning
		fetchResponses(numberOfMessagesStart);
	}, []);

	return (
		<div style={{ backgroundColor }} className='ResponseList'>
			<NewResponse postPath={postPath} backgroundColor={backgroundColor} token={token} />
			<ul style={{ backgroundColor }} className='messageList'>
				{responses.map((response, index) => (
					<li style={{ backgroundColor }} className='Response' key={index}>{response}</li>
				))}
			</ul>
			{loadedAllResponses ? (
				<></>
			) : (
				<>
					{isLoading ? (
						<></>
					) : (
						<button id="voirplus" onClick={() => fetchResponses(2)}>▾ Show more</button>
					)}
				</>
			)}
		</div>
	);
}

export default ResponseList;
