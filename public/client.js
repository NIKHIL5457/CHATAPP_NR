const socket = io();
let name;
let textarea = document.querySelector('#textarea');
let messageArea = document.querySelector('.message__area');
let userCountElement = document.querySelector('#userCount');
let onlineUsersElement = document.querySelector('#onlineUsers');

// Get username
do {
    name = prompt('Please enter your name: ');
} while(!name);

// Notify server that new user joined
socket.emit('new-user-joined', name);

// Message input handler
textarea.addEventListener('keyup', (e) => {
    if(e.key === 'Enter' && e.target.value.trim() !== '') {
        sendMessage(e.target.value);
    }
});

function sendMessage(message) {
    let msg = {
        user: name,
        message: message.trim(),
        time: new Date().toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
        }).toUpperCase()
    };
    
    // Append own message
    appendMessage(msg, 'outgoing');
    textarea.value = '';
    scrollToBottom();
    
    // Send to server
    socket.emit('message', msg);
}

function appendMessage(msg, type) {
    let mainDiv = document.createElement('div');
    mainDiv.classList.add(type, 'message');
    
    let time = msg.time || new Date().toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
    }).toUpperCase();
    
    let markup = `
        <div class="message-header">
            <h4>${msg.user}</h4>
            <span class="message-time">${time}</span>
        </div>
        <p class="message-content">${msg.message}</p>
    `;
    mainDiv.innerHTML = markup;
    messageArea.appendChild(mainDiv);
}

// Function to show join/leave notifications
function appendNotification(msg, type = 'notification') {
    let mainDiv = document.createElement('div');
    mainDiv.classList.add(type);
    
    let markup = `
        <p class="notification-text">${msg}</p>
    `;
    mainDiv.innerHTML = markup;
    messageArea.appendChild(mainDiv);
    scrollToBottom();
}

// Function to update online users list
function updateOnlineUsersList(users) {
    onlineUsersElement.innerHTML = '';
    
    // Add yourself first
    const currentUserDiv = document.createElement('div');
    currentUserDiv.classList.add('user-item', 'current-user');
    currentUserDiv.innerHTML = `
        <i class="fas fa-user-circle"></i>
        <span>${name} (You)</span>
        <i class="fas fa-circle online-indicator"></i>
    `;
    onlineUsersElement.appendChild(currentUserDiv);
    
    // Add other users
    users.forEach(user => {
        if (user.name !== name) {
            const userDiv = document.createElement('div');
            userDiv.classList.add('user-item');
            userDiv.innerHTML = `
                <i class="fas fa-user-circle"></i>
                <span>${user.name}</span>
                <i class="fas fa-circle online-indicator"></i>
            `;
            onlineUsersElement.appendChild(userDiv);
        }
    });
}

// Socket event listeners
socket.on('welcome', (data) => {
    appendNotification(data.message, 'welcome');
    userCountElement.textContent = data.users.length;
    updateOnlineUsersList(data.users);
});

socket.on('user-joined', (userData) => {
    appendNotification(`${userData.name} joined the chat`);
});

socket.on('user-left', (userData) => {
    appendNotification(`${userData.name} left the chat`);
});

socket.on('message', (msg) => {
    // Ensure incoming message has time
    if (!msg.time) {
        msg.time = new Date().toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
        }).toUpperCase();
    }
    appendMessage(msg, 'incoming');
    scrollToBottom();
});

socket.on('update-users', (data) => {
    userCountElement.textContent = data.count;
    updateOnlineUsersList(data.users);
});

function scrollToBottom() {
    messageArea.scrollTop = messageArea.scrollHeight;
}

// Auto-focus textarea on load
window.addEventListener('load', () => {
    textarea.focus();
});