#!/usr/bin/env node

const http = require('http');
const socketIo = require('socket.io');

// Create HTTP server
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
        <h1>Micless Signaling Server</h1>
        <p>WebRTC signaling server is running on port 3000</p>
        <p>Connected clients: <span id="clients">0</span></p>
        <script src="/socket.io/socket.io.js"></script>
        <script>
            const socket = io();
            socket.on('clients-count', (count) => {
                document.getElementById('clients').textContent = count;
            });
        </script>
    `);
});

// Initialize Socket.IO
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Store active rooms and clients
const rooms = new Map();
const clients = new Map();

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    clients.set(socket.id, { socket, room: null });
    
    // Broadcast client count
    io.emit('clients-count', clients.size);

    // Handle joining a room
    socket.on('join-room', (roomId) => {
        console.log(`Client ${socket.id} joining room: ${roomId}`);
        
        // Leave previous room if any
        const client = clients.get(socket.id);
        if (client.room) {
            leaveRoom(socket.id, client.room);
        }
        
        // Join new room
        socket.join(roomId);
        client.room = roomId;
        
        // Initialize room if it doesn't exist
        if (!rooms.has(roomId)) {
            rooms.set(roomId, {
                clients: new Set(),
                broadcaster: null
            });
        }
        
        const room = rooms.get(roomId);
        room.clients.add(socket.id);
        
        // If this is the first client, make them the broadcaster
        if (!room.broadcaster) {
            room.broadcaster = socket.id;
            socket.emit('role-assigned', 'broadcaster');
            console.log(`Client ${socket.id} assigned as broadcaster for room ${roomId}`);
        } else {
            socket.emit('role-assigned', 'receiver');
            console.log(`Client ${socket.id} assigned as receiver for room ${roomId}`);
            
            // Notify broadcaster that a receiver joined
            if (room.broadcaster && clients.has(room.broadcaster)) {
                clients.get(room.broadcaster).socket.emit('receiver-joined', socket.id);
            }
        }
        
        socket.emit('joined-room', roomId);
        console.log(`Room ${roomId} now has ${room.clients.size} clients`);
    });

    // Handle WebRTC signaling
    socket.on('offer', (data) => {
        console.log(`Relaying offer from ${socket.id} to ${data.target}`);
        if (clients.has(data.target)) {
            clients.get(data.target).socket.emit('offer', {
                offer: data.offer,
                from: socket.id
            });
        }
    });

    socket.on('answer', (data) => {
        console.log(`Relaying answer from ${socket.id} to ${data.target}`);
        if (clients.has(data.target)) {
            clients.get(data.target).socket.emit('answer', {
                answer: data.answer,
                from: socket.id
            });
        }
    });

    socket.on('ice-candidate', (data) => {
        console.log(`Relaying ICE candidate from ${socket.id} to ${data.target}`);
        if (clients.has(data.target)) {
            clients.get(data.target).socket.emit('ice-candidate', {
                candidate: data.candidate,
                from: socket.id
            });
        }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        
        const client = clients.get(socket.id);
        if (client && client.room) {
            leaveRoom(socket.id, client.room);
        }
        
        clients.delete(socket.id);
        io.emit('clients-count', clients.size);
    });

    function leaveRoom(clientId, roomId) {
        const room = rooms.get(roomId);
        if (!room) return;
        
        room.clients.delete(clientId);
        
        // If the broadcaster left, assign a new one
        if (room.broadcaster === clientId) {
            const remainingClients = Array.from(room.clients);
            if (remainingClients.length > 0) {
                room.broadcaster = remainingClients[0];
                clients.get(room.broadcaster).socket.emit('role-assigned', 'broadcaster');
                console.log(`New broadcaster assigned: ${room.broadcaster}`);
            } else {
                room.broadcaster = null;
            }
        }
        
        // Clean up empty rooms
        if (room.clients.size === 0) {
            rooms.delete(roomId);
            console.log(`Room ${roomId} deleted (empty)`);
        } else {
            console.log(`Room ${roomId} now has ${room.clients.size} clients`);
        }
    }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Micless Signaling Server running on port ${PORT}`);
    console.log(`📡 WebRTC signaling ready for audio streaming`);
    console.log(`🌐 Open http://localhost:${PORT} to see server status`);
});

module.exports = server;