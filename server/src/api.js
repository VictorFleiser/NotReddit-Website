const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const app = express();

const port = 3001;
const mongoUrl = 'mongodb://localhost:27017';
const dbName = 'NotReddit';
const forumCollectionName = 'forum';
const usersCollectionName = 'users';
const generalDataName = 'general';
const secretKey = 'secret key';

app.use(express.json());
app.use(cors());

// Create MongoDB client instance
const client = new MongoClient(mongoUrl);

// Connect to MongoDB when api.js is started
client.connect()
    .then(() => {
        console.log('Connected to MongoDB');
    })
    .catch(err => {
        console.error('Error connecting to MongoDB:', err);
        process.exit(1); // Exit the process if unable to connect to MongoDB
    });

// Handle closing the MongoDB connection when the application is about to end
process.on('SIGINT', () => {
    client.close()
    .then(() => {
        console.log('MongoDB connection closed');
        process.exit(0);
    })
    .catch(err => {
        console.error('Error closing MongoDB connection:', err);
        process.exit(1);
    });
});

// :::::::::: :::    ::: ::::    :::  :::::::: ::::::::::: ::::::::::: ::::::::  ::::    :::  ::::::::       :::::::::: ::::::::  :::::::::           :::     ::::::::: ::::::::::: ::::::::  
// :+:        :+:    :+: :+:+:   :+: :+:    :+:    :+:         :+:    :+:    :+: :+:+:   :+: :+:    :+:      :+:       :+:    :+: :+:    :+:        :+: :+:   :+:    :+:    :+:    :+:    :+: 
// +:+        +:+    +:+ :+:+:+  +:+ +:+           +:+         +:+    +:+    +:+ :+:+:+  +:+ +:+             +:+       +:+    +:+ +:+    +:+       +:+   +:+  +:+    +:+    +:+    +:+        
// :#::+::#   +#+    +:+ +#+ +:+ +#+ +#+           +#+         +#+    +#+    +:+ +#+ +:+ +#+ +#++:++#++      :#::+::#  +#+    +:+ +#++:++#:       +#++:++#++: +#++:++#+     +#+    +#++:++#++ 
// +#+        +#+    +#+ +#+  +#+#+# +#+           +#+         +#+    +#+    +#+ +#+  +#+#+#        +#+      +#+       +#+    +#+ +#+    +#+      +#+     +#+ +#+           +#+           +#+ 
// #+#        #+#    #+# #+#   #+#+# #+#    #+#    #+#         #+#    #+#    #+# #+#   #+#+# #+#    #+#      #+#       #+#    #+# #+#    #+#      #+#     #+# #+#           #+#    #+#    #+# 
// ###         ########  ###    ####  ########     ###     ########### ########  ###    ####  ########       ###        ########  ###    ###      ###     ### ###       ########### ########  

const getUserInfo = async (userId) => {
    // get info about user : username, password, email, role, privateForumAccess, but not the list of posts
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        const result = await forumUsers.findOne({ id: userId }, { projection: {  username: 1, password: 1, email: 1, role: 1, privateForumAccess: 1, privateForumAccessRequests:1 } });

        if (!result) {
            return null;
        }

        // remove _id field :
        delete result._id;

        return result;
    } catch (error) {
        console.error('Error fetching user:', error);
        return null;
    }
};

const getUserPostsPaths = async (userId) => {
    // get the list of posts from a user
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        const result = await forumUsers.findOne({ id: userId }, { projection: { posts: 1 } });

        if (!result) {
            return null;
        }

        // remove _id field :
        delete result._id;

        return result.posts;
    } catch (error) {
        console.error('Error fetching user posts:', error);
        return null;
    }
};

const addUserPostPath = async (userId, postPath) => {
    // add a post path to the user's list of posts
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        const result = await forumUsers.updateOne({ id: userId }, { $push: { posts: postPath } });

        return result;
    } catch (error) {
        console.error('Error adding user post path:', error);
        return null;
    }
};

const getForumInfo = async (forumId) => {
    // get info about given forum : name, description, access, messages_count, but not the list of messages
    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);
        const result = await forumCollection.findOne({ id: forumId }, { projection: { name: 1, description: 1, access: 1, messages_count: 1 } });

        if (!result) {
            return null;
        }

        // remove _id field :
        delete result._id;

        return result;
    }
    catch (error) {
        console.error('Error fetching forum:', error);
        return null;
    }
};

const verifyUserAccessToForum = async (userId, forumId) => {
    // check if user has access to forum (uses the user's role, what private forums they have access to, and the forum's access level)
    try {
        // get user info, if provided (a guest has null userId)
        var userInfo = { role: 'guest', privateForumAccess: []};
        if (userId) {
            userInfo = await getUserInfo(userId);
            if (!userInfo) {
                return false;
            }
        }

        // get forum info
        const forumInfo = await getForumInfo(forumId);
        if (!forumInfo) {
            return false;
        }

        const userAcess = userInfo.role;
        const forumAcess = forumInfo.access;
        const userPrivateForumAccess = userInfo.privateForumAccess;

        switch (forumAcess) {
            case 'public':
                if (userAcess === 'banned') {
                    return false;
                }
                break;
            case 'private':
                switch (userAcess) {
                    case 'admin':
                        break;
                    case 'member':
                        if (!userPrivateForumAccess.includes(forumId)) {
                            return false;
                        }
                        break;
                    case 'banned':
                        return false;
                    case 'guest' || 'unverified':
                        return false;
                    default:
                        return false;
                }
                break;
            case 'admin':
                if (userAcess !== 'admin') {
                    return false;
                }
                break;
            default:
                return false;
        }
        return true;
    } catch (error) {
        console.error('Error verifying user access to forum:', error);
        return false;
    }
}

const isPostFiltered = (post, filters) => {
    // check if the post matches the filters
    // filters contain : ["search_term":str, "date_start":str, "date_end":str, byUser:int]
    // if a filter is not provided, it should be null
    // returns true if the post is filtered out, false otherwise

    // check if the filters are provided
    if (!filters) {
        return false;
    }

    // check if the post contains the search term, check also the title for messages
    if (filters[0]) {
        let content = post.content + " " + post.title;
        if (!content.includes(filters[0])) {
            return true;
        }
    }

    // check if the post date is within the date range, date is a string in the format "YYYY-MM-DD"
    if (filters[1] && post.date < filters[1]) {
        return true;
    }
    if (filters[2] && post.date > filters[2]) {
        return true;
    }

    // check if the post is by the user
    if (filters[3] && post.author_id !== filters[3]) {
        return true;
    }

    return false;
};

const getPosts = async (postPath, numberOfPosts, lastPostId, filters) => {
    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);

        // Construct the aggregation pipeline dynamically
        var pipeline = [];

        pipeline.push({ // Initial match to filter the forum
            $match: {
                "id": postPath[0]
            }
        });

        var pathCumul = "$messages";
        var matchCumul = null;
        var projectCumul = "$messages";
        var depth = 1;

        while (depth < postPath.length) {
            var id = postPath[depth];

            // Dynamically construct the unwind stage based on the current level of nesting :

            if (depth == 1) {   // to match the message id
                pathCumul = "$messages";
                matchCumul = "messages.";
                projectCumul = "$messages";
            } else {    // to match the reply id
                pathCumul = pathCumul + ".replies";
                matchCumul = matchCumul + "replies.";
                projectCumul = projectCumul + ".replies";
            }
            var match = matchCumul + "id";
            
            // unwind the replies array of the current level
            pipeline.push({
                $unwind: {
                    path: pathCumul,
                    preserveNullAndEmptyArrays: true
                }
            });
            // match the document at the current level with the current id
            pipeline.push({
                $match: {
                    [match]: id
                }
            });

            depth++;
        }

        // unwind the replies array of the last level
        if (postPath.length > 1) {
            pathCumul = pathCumul + ".replies";
            projectCumul = projectCumul + ".replies";
        }

        pipeline.push({
            $unwind: {
                path: pathCumul + ".replies",
                preserveNullAndEmptyArrays: true
            }
        });

        // Project to reshape the output document
        pipeline.push({
            $project: {
                "_id": 0,
                // "content": projectCumul + ".content",
                "posts": projectCumul
            }
        });

        // Remove the replies below the last level
        pipeline.push({
            $project: {
                "posts.replies": 0
            }
        });

        // Execute the aggregation pipeline
        const result = await forumCollection.aggregate(pipeline).toArray();

        // Extract the list of posts from the result
        var listPosts = result[0].posts;

        // Filter posts based on lastPostId
        var posts = [];
        for (var i = 0; i < listPosts.length; i++) {
            if (lastPostId && listPosts[i].id >= lastPostId) {
                break;  // stop when reaching the last post id below the lastPostId
            }
            // check if the post is not filtered
            if (!isPostFiltered(listPosts[i], filters)) {
                posts.push(listPosts[i]);
            }
        }

        // reverse the order of the posts and limit the number of posts returned
        posts = posts.reverse().slice(0, numberOfPosts);

        return posts;
    }
    catch (error) {
        console.error('Error fetching posts:', error);
        return null;
    }
};

const getPost = async (postPath) => {
    // get a message/reply at the end of the postPath
    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);

        if (postPath.length === 1) {
            // if the postPath corresponds to a forum instead of a post, return the forum info
            const result = await forumCollection.findOne({ id: postPath[0] }, { projection: { _id: 0, id: 1, name: 1, description: 1, access: 1, messages_count: 1 } });
            return result;
        }

        // Construct the aggregation pipeline dynamically
        var pipeline = [];

        pipeline.push({ // Initial match to filter the forum
            $match: {
                "id": postPath[0]
            }
        });

        var pathCumul = "$messages";
        var matchCumul = null;
        var projectCumul = "$messages";
        var depth = 1;
        
        while (depth < postPath.length) {
            var id = postPath[depth];
            
            // Dynamically construct the unwind stage based on the current level of nesting :

            if (depth == 1) {   // to match the message id
                pathCumul = "$messages";
                matchCumul = "messages.";
                projectCumul = "$messages";
            }
            else {    // to match the reply id
                pathCumul = pathCumul + ".replies";
                matchCumul = matchCumul + "replies.";
                projectCumul = projectCumul + ".replies";
            }
            var match = matchCumul + "id";

            // unwind the replies array of the current level
            pipeline.push({
                $unwind: {
                    path: pathCumul,
                    preserveNullAndEmptyArrays: true
                }
            });
            // match the document at the current level with the current id
            pipeline.push({
                $match: {
                    [match]: id
                }
            });

            depth++;
        }

        // Project to reshape the output document
        pipeline.push({
            $project: {
                "_id": 0,
                "post": projectCumul
            }
        });

        // Remove the replies below the last level
        pipeline.push({
            $project: {
                "post.replies": 0
            }
        });

        // Execute the aggregation pipeline
        const result = await forumCollection.aggregate(pipeline).toArray();

        
        return result[0].post;
    }
    catch (error) {
        console.error('Error fetching post:', error);
        return null;
    }
};

const modifyPost = async (postPath, modifications) => {
    // modify a post (message or reply) at the end of the postPath
    // modifiable fields : id*, author_id*, date*, title, content, replies_count*
    // * : can only be modified by admin : WARNING : VERY EASY TO BREAK THE DATABASE IF USED
    const { id, author_id, date, title, content, replies_count } = modifications;

    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);

        // create the string for $set and the arrayFilters for the updateOne :
        var setField = "messages.$[a0].";
        var arrayFilters = [];
        for (let i = 1; i < postPath.length; i++) {
            if (i < postPath.length - 1) {  // if not the last element of the path
                setField += `replies.$[a${i}].`;
            }
            arrayFilters.push({ [`a${i-1}.id`]: postPath[i] });
        }

        // set to null all the fields (null -> no modification), and then set the fields that are not null to the new values if they are provided and the connected user can modify them :
        var { id_field_str, author_id_field_str, date_field_str, title_field_str, content_field_str, replies_count_field_str } = { id_field_str: null, author_id_field_str: null, date_field_str: null, title_field_str: null, content_field_str: null, replies_count_field_str: null };
        let setFields = {};
        if (id) {
            id_field_str = setField + "id";
            setFields[id_field_str] = id;
        }
        if (author_id) {
            author_id_field_str = setField + "author_id";
            setFields[author_id_field_str] = author_id;
        }
        if (date) {
            const dateNow = new Date().toISOString();
            date_field_str = setField + "date";
            setFields[date_field_str] = dateNow;
        }
        if (title && postPath.length == 2) { // if we are modifying a message
            title_field_str = setField + "title";
            setFields[title_field_str] = title;
        }
        if (content) {
            content_field_str = setField + "content";
            setFields[content_field_str] = content;
        }
        if (replies_count) {
            replies_count_field_str = setField + "replies_count";
            setFields[replies_count_field_str] = replies_count;
        }

        // update the message/reply
        const result = await forumCollection.updateOne(
            { id: postPath[0] },
            { $set: setFields },
            { arrayFilters: arrayFilters }
        );


        return result;
    }
    catch (error) {
        console.error('Error modifying post:', error);
        return null;
    }
};

const postPost = async (postPath, newPostContent) => {
    // post a message/reply at the end of the postPath
    // newPostContent contains : author_id, title, content
    var { author_id, title, content } = newPostContent;

    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);

        // Create the string for $set and the arrayFilters for the updateOne :
        let setField = "messages";
        let arrayFilters = [];
        for (let i = 0; i < postPath.length - 1; i++) {
            if (i === 0) {  // if the first element of the path (because the first element of the path after the forum corresponds to a message and not a reply, therefore it's not in the replies array but in the messages array which is already inside the setField)
                setField += "";
            } else {    // if not the first element of the path, search in the replies array
                setField += `.$[a${i - 1}].replies`;
            }
            arrayFilters.push({ [`a${i}.id`]: postPath[i+1] });
        }
        if (postPath.length > 1) {  // if the postPath corresponds to a reply
            setField += `.$[a${postPath.length - 2}].replies`;
        }

        // Get the parent post
        const parent = await getPost(postPath);

        // Create the new post
        var newPost = {
            id: null,   //will be set below
            author_id: author_id,
            date: new Date().toISOString(),
            content: content,
            replies_count: 0,
            replies: []
        };
        // add the title if it's a message and add the id
        if (postPath.length == 1) {
            // add a message
            newPost.id = parent.messages_count + 1;
            newPost.title = title;
        } else {
            // add a reply
            newPost.id = parent.replies_count + 1;
        }

        // First operation: Push new post
        const pushResult = await forumCollection.updateOne(
            { id: postPath[0] },
            { $push: { [`${setField}`]: newPost } },
            { arrayFilters: arrayFilters }
        );

        // Second operation: Increment replies_count/messages_count of the parent
        var incResult = null;
        if (postPath.length == 1) {
            // increment messages_count
            incResult = await forumCollection.updateOne(
                { id: postPath[0] },
                { $inc: { messages_count: 1 } }
            );
        } else {
            // increment replies_count
            incResult = await modifyPost(postPath, { replies_count: parent.replies_count + 1 });
        }

        const newPostPath = postPath.concat(newPost.id);

        return { pushResult, incResult, newPostPath };
    }
    catch (error) {
        console.error('Error posting post:', error);
        return null;
    }
};

const getForumsList = async () => {
    // get info about all forums : id, names, description, access, messages_count. It does not verify access to the forums
    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);

        const forums = await forumCollection.find({}, { projection: { id: 1, name: 1, description: 1, access: 1, messages_count: 1 } }).toArray();

        return forums;
    } catch (error) {
        console.error('Error fetching forums:', error);
        return null;
    }
};

const getUsersList = async (fetchPrivateForumAccessRequests) => {
    // get info about all users : id, username, role, email, and privateForumAccessRequests if fetchPrivateForumAccessRequests is true. It does not verify access to the users
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);
        let users = [];
        if (fetchPrivateForumAccessRequests) {
            users = await forumUsers.find({}, { projection: { id: 1, username: 1, role: 1, privateForumAccessRequests: 1 } }).toArray();
        } else {
            users = await forumUsers.find({}, { projection: { id: 1, username: 1, role: 1 } }).toArray();
        }

        return users;
    } catch (error) {
        console.error('Error fetching users:', error);
        return null;
    }
};

const deleteUser = async (userId) => {
    // delete the user : change the role to 'deleted', username to '(deleted)', email/password to null, empty the privateForumAccess
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        await forumUsers.updateOne({ id: userId }, { $set: { role: 'deleted', username: '(deleted)', email: null, password: null, privateForumAccess: [] } });

    } catch (error) {
        console.error('Error deleting user:', error);
    }
}

const verifyUserAcessToDeleteUser = async (connectedUserId, userId) => {
    // check if the connected user has access to delete the user
    // the connected user can delete themselves, or if they are an admin, they can delete any user
    // returns true if the connected user has access to delete the user, false otherwise

    // check if the user is connected
    if (!connectedUserId) {
        return false;
    }
    
    // check if the connected user is the user to delete
    if (connectedUserId === userId) {
        return true;
    }

    // check if the connected user is an admin
    const userInfo = await getUserInfo(connectedUserId);
    if (!userInfo) {
        return false;
    }
    if (userInfo.role === 'admin') {
        return true;
    }

    // connected user is not the user to delete and is not an admin
    return false;
}

// use a middleware to check if the token is valid
const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization']
    const token = authHeader && authHeader.split(' ')[1]

    if (!token) {
        req.user = { userId: null };
        next();
    } else {

        jwt.verify(token, secretKey, (err, user) => {
            if (err) {
                // return res.status(403).json({ error: 'Forbidden' });
                req.user = { userId: null };
            }
            else {
                req.user = user;
            }
            next();
        });
    }
};



// :::    :::  ::::::::  :::::::::: :::::::::           :::     ::::::::: ::::::::::: ::::::::  
// :+:    :+: :+:    :+: :+:        :+:    :+:        :+: :+:   :+:    :+:    :+:    :+:    :+: 
// +:+    +:+ +:+        +:+        +:+    +:+       +:+   +:+  +:+    +:+    +:+    +:+        
// +#+    +:+ +#++:++#++ +#++:++#   +#++:++#:       +#++:++#++: +#++:++#+     +#+    +#++:++#++ 
// +#+    +#+        +#+ +#+        +#+    +#+      +#+     +#+ +#+           +#+           +#+ 
// #+#    #+# #+#    #+# #+#        #+#    #+#      #+#     #+# #+#           #+#    #+#    #+# 
//  ########   ########  ########## ###    ###      ###     ### ###       ########### ########

//getUserInfo
app.get('/api/user', verifyToken, async (req, res) => {
    // get info about user : username, role, email (if user is admin), privateForumAccess, privateForumAccessRequests (if user is admin)
    const userId = parseInt(req.query.userId);
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    try {
        // get user info
        const userInfo = await getUserInfo(userId);
        if (!userInfo) {
            return res.status(404).json({ error: 'User not found' });
        }

        var connectedUserInfo = null;
        // get connected user info, if provided
        if (connectedUserId) {
            connectedUserInfo = await getUserInfo(connectedUserId);
            if (!connectedUserInfo) {
                return res.status(404).json({ error: 'Connected user not found' });
            }
        }

        // check if connected user is the user requested
        if (connectedUserId === userId) {
            // return user info : username, email, password, role, privateForumAccess, privateForumAccessRequests
            res.json(userInfo);
        }
        // check if connected user is admin
        else if (connectedUserInfo && connectedUserInfo.role === 'admin') {
            // return user info : username, email, role, privateForumAccess, privateForumAccessRequests
            delete userInfo.password;
            res.json(userInfo);
        }
        else {
            // return user info : username, role, privateForumAccess
            delete userInfo.email;
            delete userInfo.password;
            delete userInfo.privateForumAccessRequests;
            res.json(userInfo);
        }
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).send('Error fetching user');
    }
});

//getUsersInfo
app.get('/api/users', verifyToken, async (req, res) => {
    // get info about all users : id, username, role, privateForumAccessRequests (if user is admin). It does not verify access to the users
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token

    try {
        let fetchPrivateForumAccessRequests = false;
        if (connectedUserId) {
            // check if connected user is admin
            const connectedUserInfo = await getUserInfo(connectedUserId);
            if (connectedUserId && connectedUserInfo.role === 'admin') {
                fetchPrivateForumAccessRequests = true;
            }
        }

        const users = await getUsersList(fetchPrivateForumAccessRequests);

        // Filter users whose username is not equal to "(deleted)"
        const filteredUsers = users.filter(user => user.username !== "(deleted)");
        res.json(filteredUsers);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).send('Error fetching users');
    }
});

//GetConnectedUserInfo
app.get('/api/connectedUser', verifyToken, async (req, res) => {
    // get info about the connected user
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    try {
        // get user info
        const userInfo = await getUserInfo(connectedUserId);
        if (!userInfo) {
            return res.status(404).json({ error: 'User not found' });
        }

        userInfo.id = connectedUserId;

        res.json(userInfo);

    } catch (error) {
        console.error('Error fetching connected user:', error);
        res.status(500).send('Error fetching connected user');
    }
});

//ModifyAccount
app.put('/api/user', verifyToken, async (req, res) => {
    // modify a user, only the user themselves or an admin can modify a user, unchanged fields should be null
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const userId = parseInt(req.query.userId);
    const { username, password, email, role, addPrivateForumAccessStr, removePrivateForumAccessStr } = req.body;
    const addPrivateForumAccess = parseInt(addPrivateForumAccessStr);
    const removePrivateForumAccess = parseInt(removePrivateForumAccessStr);
    
    // check if the connected user has access to modify the user (so only admins and themselves)
    const userHasAccess = await verifyUserAcessToDeleteUser(connectedUserId, userId);
    if (!userHasAccess) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        // check if the user exists
        const user = await forumUsers.findOne({ id: userId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        // get connected user info
        const connectedUserInfo = await getUserInfo(connectedUserId);

        // modify the user
        const update = {};
        if (username) { // both the user themselves and an admin can change the username
            update.username = username;
        }
        if (password && connectedUserId === userId) {   // only the user themselves can change their password
            update.password = password;
        }
        if (email && connectedUserId === userId) {   // only the user themselves can change their email
            update.email = email;
        }
        if (role && connectedUserInfo.role === 'admin') {   // only an admin can change the role
            update.role = role;
        }

        update.privateForumAccess = user.privateForumAccess;
        if (addPrivateForumAccess && connectedUserInfo.role === 'admin') {   // only an admin can add private forum access
            // add the forum addPrivateForumAccess to the privateForumAccess, if not already there
            if (!update.privateForumAccess.includes(addPrivateForumAccess)) {
                update.privateForumAccess = update.privateForumAccess.concat(addPrivateForumAccess);
            }
        }
        if (removePrivateForumAccess) {  // both the user themselves and an admin can remove private forum access
            // remove the forum from the privateForumAccess, if there
            if (update.privateForumAccess.includes(removePrivateForumAccess)) {
                update.privateForumAccess = update.privateForumAccess.filter(forumId => forumId !== removePrivateForumAccess);
            }
        }
        // update the user
        await forumUsers.updateOne({ id: userId }, { $set: update });

        
        res.status(200).send('User modified');

    } catch (error) {
        console.error('Error modifying user:', error);
        res.status(500).send('Error modifying user');
    }
});

//RequestPrivateForumAccess
app.post('/api/privateForumRequest', verifyToken, async (req, res) => {
    // add a request for connected user to access a private forum
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const forumId = parseInt(req.query.forumId);
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        // check if the user exists
        const user = await forumUsers.findOne({ id: connectedUserId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // check if user has privateForumAccessRequests field in database
        if (!user.privateForumAccessRequests) {
            await forumUsers.updateOne({ id: connectedUserId }, { $set: { privateForumAccessRequests: [] } });
            user.privateForumAccessRequests = [];
        }

        // add the forum to the user's requests
        if (!user.privateForumAccessRequests.includes(forumId)) {
            await forumUsers.updateOne({ id: connectedUserId }, { $push: { privateForumAccessRequests: forumId } });
        }

        res.status(200).send('Private forum access request added');

    } catch (error) {
        console.error('Error adding private forum access request:', error);
        res.status(500).send('Error adding private forum access request');
    }
});

//CancelRequestPrivateForumAccess
app.delete('/api/privateForumRequest', verifyToken, async (req, res) => {
    // delete a request for userId to access a private forum if the connected user is an admin or the user themselves
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const userId = parseInt(req.query.userId);
    const forumId = parseInt(req.query.forumId);
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        // check if the connected user is an admin or the user themselves
        const connectedUserInfo = await getUserInfo(connectedUserId);
        if (!connectedUserInfo) {
            return res.status(404).json({ error: 'Connected user not found' });
        }
        const userIsSelf = connectedUserId === userId;
        const userIsAdmin = connectedUserInfo.role === 'admin';
        const userHasAccess = userIsSelf || userIsAdmin;

        if (!userHasAccess) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // check if the user exists
        const user = await forumUsers.findOne({ id: userId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // delete the forum from the user's requests
        if (user.privateForumAccessRequests && user.privateForumAccessRequests.includes(forumId)) {
            await forumUsers.updateOne({ id: userId }, { $pull: { privateForumAccessRequests: forumId } });
        }

        res.status(200).send('Private forum access request deleted');

    } catch (error) {
        console.error('Error deleting private forum access request:', error);
        res.status(500).send('Error deleting private forum access request');
    }
});


//     :::     :::    ::: ::::::::::: :::    ::: :::::::::: ::::    ::: ::::::::::: ::::::::::: :::::::::: ::::::::::: ::::::::      ::: ::::::::::: ::::::::::: ::::::::  ::::    :::          :::     ::::::::: ::::::::::: ::::::::  
//   :+: :+:   :+:    :+:     :+:     :+:    :+: :+:        :+:+:   :+:     :+:         :+:     :+:            :+:    :+:    :+:   :+: :+:   :+:         :+:    :+:    :+: :+:+:   :+:        :+: :+:   :+:    :+:    :+:    :+:    :+: 
//  +:+   +:+  +:+    +:+     +:+     +:+    +:+ +:+        :+:+:+  +:+     +:+         +:+     +:+            +:+    +:+         +:+   +:+  +:+         +:+    +:+    +:+ :+:+:+  +:+       +:+   +:+  +:+    +:+    +:+    +:+        
// +#++:++#++: +#+    +:+     +#+     +#++:++#++ +#++:++#   +#+ +:+ +#+     +#+         +#+     :#::+::#       +#+    +#+        +#++:++#++: +#+         +#+    +#+    +:+ +#+ +:+ +#+      +#++:++#++: +#++:++#+     +#+    +#++:++#++ 
// +#+     +#+ +#+    +#+     +#+     +#+    +#+ +#+        +#+  +#+#+#     +#+         +#+     +#+            +#+    +#+        +#+     +#+ +#+         +#+    +#+    +#+ +#+  +#+#+#      +#+     +#+ +#+           +#+           +#+ 
// #+#     #+# #+#    #+#     #+#     #+#    #+# #+#        #+#   #+#+#     #+#         #+#     #+#            #+#    #+#    #+# #+#     #+# #+#         #+#    #+#    #+# #+#   #+#+#      #+#     #+# #+#           #+#    #+#    #+# 
// ###     ###  ########      ###     ###    ### ########## ###    ####     ###     ########### ###        ########### ########  ###     ### ###     ########### ########  ###    ####      ###     ### ###       ########### ########  

//login			
app.post('/api/login', async (req, res) => {
    // check if the user exists and the password is correct
    // uses JSON Web Tokens (JWT) to create a token to keep the user logged in
    const { email, password } = req.body;
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        const user = await forumUsers.findOne({ email: { $regex: new RegExp(email, 'i') }, password: password }); // case insensitive

        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // create a token
        const token = jwt.sign({ userId: user.id }, secretKey, { expiresIn : '3000s' }); // expires in 3000 seconds (50 minutes)

        res.json({ token: token , userId: user.id});

    } catch (error) {
        console.error('Error logging in:', error);
        res.status(500).send('Error logging in');
    }
});

//register
app.post('/api/register', async (req, res) => {
    // register a new user
    const { username, password, email } = req.body;
    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);
        const generalData = db.collection(generalDataName);

        // check if the username is already taken
        const user = await forumUsers.findOne({ username: username });
        if (user) {
            return res.status(400).json({ error: 'Username already taken' });
        }

        // check if the email is already taken
        const user2 = await forumUsers.findOne({ email: email });
        if (user2) {
            return res.status(400).json({ error: 'Email already taken' });
        }

        // get the next user id from the userCount in the 'general' document, and increment it
        const nextUserId = (await generalData.findOne()).usersCount;
        // increment the userCount in the 'general' document
        await generalData.updateOne({}, { $inc: { usersCount: 1 } });

        // create a new user
        const newUser = {
            id: nextUserId + 1,
            username: username,
            password: password,
            email: email,
            role: 'unverified',
            privateForumAccess: [],
            posts: []
        };

        // insert the new user in the users collection
        await forumUsers.insertOne(newUser);

        //return id of the new user
        res.json({ userId: newUser.id });

    } catch (error) {
        console.error('Error registering user:', error);
        res.status(500).send('Error registering user');
    }
});

//logout
app.post('/api/logout', (req, res) => {
    // destroy the token to log the user out
    res.status(200).send('User logged out');    // done client-side
});

//DeleteAccount
app.delete('/api/user', verifyToken, async (req, res) => {
    // delete the user
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const userId = parseInt(req.query.userId);

    // check if the connected user has access to delete the user
    const userHasAccess = await verifyUserAcessToDeleteUser(connectedUserId, userId);
    if (!userHasAccess) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    try {
        const db = client.db(dbName);
        const forumUsers = db.collection(usersCollectionName);

        // check if the user exists
        const user = await forumUsers.findOne({ id: userId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // delete the user
        await deleteUser(userId);


        res.status(200).send('User deleted');

    } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).send('Error deleting user');
    }
});

// ::::    ::::  :::::::::: ::::::::   ::::::::      :::      ::::::::  :::::::::: ::::::::           :::     ::::::::: ::::::::::: ::::::::  
// +:+:+: :+:+:+ :+:       :+:    :+: :+:    :+:   :+: :+:   :+:    :+: :+:       :+:    :+:        :+: :+:   :+:    :+:    :+:    :+:    :+: 
// +:+ +:+:+ +:+ +:+       +:+        +:+         +:+   +:+  +:+        +:+       +:+              +:+   +:+  +:+    +:+    +:+    +:+        
// +#+  +:+  +#+ +#++:++#  +#++:++#++ +#++:++#++ +#++:++#++: :#:        +#++:++#  +#++:++#++      +#++:++#++: +#++:++#+     +#+    +#++:++#++ 
// +#+       +#+ +#+              +#+        +#+ +#+     +#+ +#+   +#+# +#+              +#+      +#+     +#+ +#+           +#+           +#+ 
// #+#       #+# #+#       #+#    #+# #+#    #+# #+#     #+# #+#    #+# #+#       #+#    #+#      #+#     #+# #+#           #+#    #+#    #+# 
// ###       ### ########## ########   ########  ###     ###  ########  ########## ########       ###     ### ###       ########### ########  

//getPosts
app.get('/api/posts', verifyToken, async (req, res) => {
    // get numberOfPosts messages/replies with parent corresponding to postPath, with filters applied, and verify if user has access to the source, if provided
    // the messages/replies returned contain the id, author_id, date, title (for messages), content, and replies_count fields but not the replies themselves
    // the messages/replies are returned in anti-chronological order (from newest to oldest) starting from the last post id provided
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    // const connectedUserId = parseInt(req.query.userId);
    const postPath = JSON.parse(req.query.postPath);
    const filters = JSON.parse(req.query.filters);
    const numberOfPosts = parseInt(req.query.numberOfPosts);
    const lastPostId = parseInt(req.query.lastPostId);

    try {
        // verify if the connected user has access to the forum
        const forumId = postPath[0];
        const userHasAccess = await verifyUserAccessToForum(connectedUserId, forumId);

        if (!userHasAccess) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // get posts
        const posts = await getPosts(postPath, numberOfPosts, lastPostId, filters);

        if (!posts) {
            return res.status(404).json({ error: 'Posts not found' });
        }

        // add the author username and role to each post
        for (var i = 0; i < posts.length; i++) {
            const userInfo = await getUserInfo(posts[i].author_id);
            if (userInfo) {
                posts[i].author_username = userInfo.username;
                posts[i].author_role = userInfo.role;  // Add this line
            } else {
                console.error(`User info not found for author_id: ${posts[i].author_id}`);
                posts[i].author_username = "Unknown";
                posts[i].author_role = "Unknown";  // Add this line
            }
        }

        
        // return posts
        res.json(posts);

    } catch (error) {
        console.error('Error fetching posts:', error, "for user", connectedUserId, ", postPath", postPath);
        res.status(500).send({ message: 'Error fetching posts', error: error.toString(), userId: connectedUserId, postPath: postPath });
    }
});

//getPost
app.get('/api/post', verifyToken, async (req, res) => {
    // get the post with the corresponding to the postPath, and verify if user has access to the source
    // the post returned contains the id, author_id, date, title, content, and replies_count fields but not the replies themselves
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const postPath = JSON.parse(req.query.postPath);

    try {
        // verify if the connected user has access to the forum
        const forumId = postPath[0];
        const userHasAccess = await verifyUserAccessToForum(connectedUserId, forumId);

        if (!userHasAccess) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // get post
        const post = await getPost(postPath);

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // add the author username to the post
        if (postPath.length !== 1) {
            const userInfo = await getUserInfo(post.author_id);
            post.author_username = userInfo.username;
        }

        // return post
        res.json(post);

    } catch (error) {
        console.error('Error fetching post:', error);
        res.status(500).send('Error fetching post');
    }
});

//getPostsFromUser
app.get('/api/user/posts', verifyToken, async (req, res) => {
    // get the posts from a user, with filters, starting at lastPostPath, and verify if the connected user has access to the user's posts
    // the posts returned contain the id, author_id, date, title, content, and replies_count fields but not the replies themselves
    // the posts are returned in anti-chronological order (from newest to oldest) starting from the last lastPostPath provided
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const userId = parseInt(req.query.userId);
    const lastPostPath = JSON.parse(req.query.lastPostPath);
    const filters = JSON.parse(req.query.filters);
    const numberOfPosts = parseInt(req.query.numberOfPosts);
    

    try {
        // get the list of posts from the user
        const userPostsPath = await getUserPostsPaths(userId);

        if (!userPostsPath) {
            return res.status(404).json({ error: 'User not found' });
        }

        // get the user's posts if the connected user has access to the corresponding forum, and add the username, forumId and forum title to each post
        const userInfo = await getUserInfo(userId);
        var posts = [];
        for (var i = 0; i < userPostsPath.length; i++) {
            const postPath = userPostsPath[i];
            const userHasAccess = await verifyUserAccessToForum(connectedUserId, postPath[0]);
            if (userHasAccess) {
                const post = await getPost(postPath);
                // add the author username, and the forumId and forum title to each post
                post.author_username = userInfo.username;
                post.author_role = userInfo.role;
                post.forumId = postPath[0];
                post.forumTitle = (await getForumInfo(postPath[0])).name;
                posts.push(post);
            }
        }

        // filter the posts based on the filters and stop when reaching the lastPostPath
        var finalPosts = [];
        for (var i = 0; i < posts.length; i++) {
            if (lastPostPath && posts[i] === lastPostPath) {
                break;
            }
            if (!isPostFiltered(posts[i], filters)) {
                finalPosts.push(posts[i]);
            }
        }

        // reverse the order of the posts and limit the number of posts returned
        finalPosts = finalPosts.reverse().slice(0, numberOfPosts);

        // return posts
        res.json(finalPosts);
        
    } catch (error) {
        console.error('Error fetching user posts:', error);
        res.status(500).send('Error fetching user posts');
    }
});

//modifyPost
app.put('/api/post', verifyToken, async (req, res) => {
    // modify a message/reply at the end of the postPath, and verify if user has access to the source
    // modifiable fields : id, author_id, title, content, replies_count
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const postPath = JSON.parse(req.query.postPath);
    const { id, author_id, title, content, replies_count } = req.body;

    try {
        // verify if the connected user has access to the forum
        const userInfo = await getUserInfo(connectedUserId);
        const postInfo = await getPost(postPath);

        if (!userInfo) {
            return res.status(404).json({ error: 'You must be connected to modify a message' });
        } else if (!postInfo) {
            return res.status(404).json({ error: 'Message not found' });
        }

        const userIsAuthor = connectedUserId === postInfo.author_id;
        const userIsAdmin = userInfo.role === 'admin';
        const userHasAccess = userIsAuthor || userIsAdmin;

        if (!userHasAccess) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        var modification = { id, author_id, title, content, replies_count };
        if (!userIsAdmin) {
            modification.id = null;
            modification.author_id = null;
            modification.replies_count = null;
        }
        if (modification.id || modification.author_id || modification.replies_count) {
        }

        const result = await modifyPost(postPath, modification);

        if (result.modifiedCount === 1) {
            return res.status(200).send("Message/Reply updated successfully.");
        }
        else {
            console.error("Error updating message/reply.", result);
            return res.status(500).send("Error updating message/reply.");
        }
    } catch (error) {
        console.error('Error updating message/reply:', error);
        res.status(500).send('Error updating message/reply');
    }
});

//postPost
app.post('/api/post', verifyToken, async (req, res) => {
    // post a message/reply at the end of the postPath, and verify if user has access to the source
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const postPath = JSON.parse(req.query.postPath);
    const { title, content } = req.body;

    try {
        // verify if the connected user has access to the forum
        const forumId = postPath[0];
        const userHasAccess = await verifyUserAccessToForum(connectedUserId, forumId);

        if (!userHasAccess) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // verify if the user is not a guest
        if (!connectedUserId) {
            return res.status(401).json({ error: 'You are not connected' });
        }

        // verify if the forum exists
        const forumInfo = await getForumInfo(forumId);
        if (!forumInfo) {
            return res.status(404).json({ error: 'Forum not found' });
        }

        // create the new post
        const postContent = {author_id: connectedUserId, title:title, content: content};
        const result = await postPost(postPath, postContent);

        // add the post to the poster's list of posts :
        const userPostsPath = result.newPostPath;
        addUserPostPath(connectedUserId, userPostsPath);

        if (result.pushResult.modifiedCount === 1 && result.incResult.modifiedCount === 1) {
            return res.status(200).send("Post added successfully.");
        }
        else {
            return res.status(500).send("Error adding post.");
        }

    } catch (error) {
        res.status(500).send('Error posting message/reply');
    }
});

//deletePost
app.delete('/api/post', verifyToken, async (req, res) => {
    // delete a message/reply at the end of the postPath, and verify if user can delete the post
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const postPath = JSON.parse(req.query.postPath);

    try {
        // verify if the connected user is the author of the post or an admin
        const userInfo = await getUserInfo(connectedUserId);
        const postInfo = await getPost(postPath);

        if (!userInfo) {
            return res.status(404).json({ error: 'You must be connected to delete a message/reply' });
        } else if (!postInfo) {
            return res.status(404).json({ error: 'Message not found' });
        }
        const userIsAuthor = connectedUserId === postInfo.author_id;
        const userIsAdmin = userInfo.role === 'admin';
        const userHasAccess = userIsAuthor || userIsAdmin;

        if (!userHasAccess) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // delete the post
        const result = await modifyPost(postPath, { id: null, author_id: null, title: "(deleted)", content: "(deleted)", replies_count: null });

        if (result.modifiedCount === 1) {
            return res.status(200).send("Message/Reply deleted successfully.");
        }
        else {
            console.error("Error deleting message/reply.");
            return res.status(500).send("Error deleting message/reply.");
        }
    } catch (error) {
        console.error('Error deleting message/reply:', error);
        res.status(500).send('Error deleting message/reply');
    }
});

//deleteUserPosts
app.delete('/api/user/posts', verifyToken, async (req, res) => {
    // delete all posts from a user, and verify if user is self or an admin
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    const userId = parseInt(req.query.userId);

    try {
        // verify if the connected user is the user to delete or an admin
        const userInfo = await getUserInfo(connectedUserId);
        const userToDeleteInfo = await getUserInfo(userId);

        if (!userInfo) {
            return res.status(404).json({ error: 'You must be connected to delete posts' });
        } else if (!userToDeleteInfo) {
            return res.status(404).json({ error: 'User not found' });
        }
        const userIsSelf = connectedUserId === userId;
        const userIsAdmin = userInfo.role === 'admin';
        const userHasAccess = userIsSelf || userIsAdmin;

        if (!userHasAccess) {
            return res.status(403).json({ error: 'Forbidden' });
        }

        // delete all posts from the user
        const userPostsPath = await getUserPostsPaths(userId);
        for (var i = 0; i < userPostsPath.length; i++) {
            const result = await modifyPost(userPostsPath[i], { id: null, author_id: null, title: "(deleted)", content: "(deleted)", replies_count: null });
        }

        return res.status(200).send("Messages/Replies deleted successfully.");

    } catch (error) {
        console.error('Error deleting messages/replies:', error);
        res.status(500).send('Error deleting messages/replies');
    }
});

// :::::::::: ::::::::  :::::::::  :::    ::: ::::    ::::           :::     ::::::::: ::::::::::: ::::::::  
// :+:       :+:    :+: :+:    :+: :+:    :+: +:+:+: :+:+:+        :+: :+:   :+:    :+:    :+:    :+:    :+: 
// +:+       +:+    +:+ +:+    +:+ +:+    +:+ +:+ +:+:+ +:+       +:+   +:+  +:+    +:+    +:+    +:+        
// :#::+::#  +#+    +:+ +#++:++#:  +#+    +:+ +#+  +:+  +#+      +#++:++#++: +#++:++#+     +#+    +#++:++#++ 
// +#+       +#+    +#+ +#+    +#+ +#+    +#+ +#+       +#+      +#+     +#+ +#+           +#+           +#+ 
// #+#       #+#    #+# #+#    #+# #+#    #+# #+#       #+#      #+#     #+# #+#           #+#    #+#    #+# 
// ###        ########  ###    ###  ########  ###       ###      ###     ### ###       ########### ########  

//getForumInfo
app.get('/api/forum', async (req, res) => {
    // get info about given forum : name, description, access, messages_count. It verifies if user has access to the forum
    const forumId = parseInt(req.query.forumId);
    const ignoreErrorMessages = req.query.ignoreErrorMessages;  // if true don't return errors, it's impossible to prevent the browser from displaying the error message in the console, so this is the only way to prevent the (expected) errors from being displayed
    try {
        // check if user has access to forum
        const userHasAccess = true; // we remove the verification

        if (!userHasAccess) {
            if (ignoreErrorMessages) {
                res.json(null);
                return;
            }
            return res.status(403).json({ error: 'User does not have access to forum (user might not be logged in anymore)' });
        }

        // get forum info
        const forumInfo = await getForumInfo(forumId);
        if (!forumInfo) {
            if (ignoreErrorMessages) {
                res.json(null);
                return;
            }
            return res.status(404).json({ error: 'Forum not found' });
        }

        res.json(forumInfo);

    } catch (error) {
        console.error('Error fetching forum:', error);
        res.status(500).send('Error fetching forum');
    }
});

//createNewForum
app.get('/api/forums', verifyToken, async (req, res) => {
    // get info about all forums : id, names, description, access, messages_count.
    const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
    try {
        let userInfo = null;
        let forums = await getForumsList();
        if (connectedUserId) {
            userInfo = await getUserInfo(connectedUserId);
            if (!userInfo) {
                return res.status(404).json({ error: 'User not found' });
            }

            // Filter forums based on user's role and private forum access
            if (userInfo.role !== 'admin') {
                forums = forums.filter(forum => 
                    forum.access === 'public' || 
                    (forum.access === 'private' && userInfo.privateForumAccess.includes(forum.id))
                );
            }
        } else {
            // If user is not connected, only return public forums
            forums = forums.filter(forum => forum.access === 'public');
        }

        // res.json({ userInfo, forums });
        res.json(forums);
    } catch (error) {
        console.error('Error fetching forums:', error);
        res.status(500).send('Error fetching forums');
    }
});

//getForumsInfo
app.post('/api/forum', verifyToken, async (req, res) => {
    // create a new forum
    try {
        const connectedUserId = req.user.userId;    // get connected user id from the token, null (= guest) if not connected or invalid token
        const db = client.db(dbName);
        const generalData = db.collection(generalDataName);

        // check if the connected user is an admin
        const userInfo = await getUserInfo(connectedUserId);
        if (!userInfo) {
            return res.status(404).json({ error: 'User not found' });
        }
        if (userInfo.role !== 'admin') {
            return res.status(403).json({ error: 'User is not an admin' });
        }

        const { name, description, access } = req.body;

        // get the next forum id from the forumCount in the 'general' document, and increment it
        const nextForumId = (await generalData.findOne()).forumCount;
        // increment the forumCount in the 'general' document
        await generalData.updateOne({}, { $inc: { forumCount: 1 } });

        // create the new forum
        const newForum = {
            id: nextForumId + 1,
            name: name,
            description: description,
            access: access,
            messages_count: 0,
            messages: []
        };

        const forumCollection = db.collection(forumCollectionName);
        const result = await forumCollection.insertOne(newForum);

        res.json(result);
    } catch (error) {
        console.error('Error creating forum:', error);
        res.status(500).send('Error creating forum');
    }
});

// :::::::::      ::: ::::::::::: :::     :::::::::      :::      ::::::::  ::::::::::          :::     ::::::::: ::::::::::: ::::::::  
// :+:    :+:   :+: :+:   :+:   :+: :+:   :+:    :+:   :+: :+:   :+:    :+: :+:               :+: :+:   :+:    :+:    :+:    :+:    :+: 
// +:+    +:+  +:+   +:+  +:+  +:+   +:+  +:+    +:+  +:+   +:+  +:+        +:+              +:+   +:+  +:+    +:+    +:+    +:+        
// +#+    +:+ +#++:++#++: +#+ +#++:++#++: +#++:++#+  +#++:++#++: +#++:++#++ +#++:++#        +#++:++#++: +#++:++#+     +#+    +#++:++#++ 
// +#+    +#+ +#+     +#+ +#+ +#+     +#+ +#+    +#+ +#+     +#+        +#+ +#+             +#+     +#+ +#+           +#+           +#+ 
// #+#    #+# #+#     #+# #+# #+#     #+# #+#    #+# #+#     #+# #+#    #+# #+#             #+#     #+# #+#           #+#    #+#    #+# 
// #########  ###     ### ### ###     ### #########  ###     ###  ########  ##########      ###     ### ###       ########### ########  

//resetDataBase (reset)
app.get('/api/reset', async (req, res) => {
    // Reset the database
    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);
        const forumUsers = db.collection(usersCollectionName);
        const generalData = db.collection(generalDataName);

        // Delete all documents from forumCollection
        await forumCollection.deleteMany({});

        // Delete all documents from forumUsers
        await forumUsers.deleteMany({});

        // Delete all documents from generalData
        await generalData.deleteMany({});


        res.status(200).send('Database reset');
    } catch (error) {
        console.error('Error resetting database:', error);
        res.status(500).send('Error resetting database');
    }
});

//resetDataBase (populate)
app.post('/api/populateDataBase', async (req, res) => {
    // Populate the database with some test data
    try {
        const db = client.db(dbName);
        const forumCollection = db.collection(forumCollectionName);
        const forumUsers = db.collection(usersCollectionName);
        const generalData = db.collection(generalDataName);
        
        // Read JSON data from db.json file
        const rawData = fs.readFileSync('populatedDataBase.json');
        const data = JSON.parse(rawData);

        // Insert forums into forumCollection
        await forumCollection.insertMany(data.forums);
        // Insert users into forumUsers
        await forumUsers.insertMany(data.users);
        // Insert general data into generalData
        await generalData.insertOne(data.general);


        res.status(201).send('Database populated');
    } catch (error) {
        console.error('Error populating database:', error);
        res.status(500).send('Error populating database');
    }
});


// listen for requests
app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});
