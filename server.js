const express = require('express');
const app = express();

const http = require('http').Server(app);
const port = process.env.PORT || 3000;

app.use(express.static('public'));

http.listen(port, () => {
    console.log(`Server listening on port ${port}`);
});

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// Socket.io
const io = require('socket.io')(http);
const users = new Map(); // Store connected users with socket.id as key

io.on('connection', (socket) => {
    console.log("User connected:", socket.id);
    
    // Listen for new user joining
    socket.on('new-user-joined', (name) => {
        users.set(socket.id, name);
        console.log(`${name} joined the chat`);
        
        // Broadcast to all other users that someone joined
        socket.broadcast.emit('user-joined', { 
            name: name, 
            id: socket.id 
        });
        
        // Prepare user list for welcome message
        const userList = Array.from(users.entries()).map(([id, userName]) => ({ 
            id: id, 
            name: userName 
        }));
        
        // Send welcome message and user list to the joining user
        socket.emit('welcome', {
            message: `Welcome to Meetapp, ${name}!`,
            users: userList
        });
        
        // Update online users list for everyone
        updateOnlineUsers();
    });
    
    // Handle messages
    socket.on('message', (msg) => {
        // Add timestamp to message
        msg.time = new Date().toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
        }).toUpperCase();
        
        // Broadcast to all other users
        socket.broadcast.emit('message', msg);
        console.log(`${msg.user}: ${msg.message}`);
    });
    
    // Handle user disconnect
    socket.on('disconnect', () => {
        const name = users.get(socket.id);
        if (name) {
            console.log(`${name} left the chat`);
            users.delete(socket.id);
            socket.broadcast.emit('user-left', { 
                name: name, 
                id: socket.id 
            });
            updateOnlineUsers();
        }
    });
    
    // Function to update online users for all clients
    function updateOnlineUsers() {
        const userList = Array.from(users.entries()).map(([id, userName]) => ({ 
            id: id, 
            name: userName 
        }));
        
        io.emit('update-users', {
            count: users.size,
            users: userList
        });
        
        console.log(`Online users: ${users.size}`);
    }
});