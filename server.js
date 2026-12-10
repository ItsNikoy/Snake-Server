const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
    cors: { origin: "*" }
});

// Root & Render health-check route
app.get('/', (req, res) => {
    res.status(200).send('Multiplayer Snake server is online!');
});

// Track all online snakes
let players = {};

// Helper function to calculate the top 5 players
function getLeaderboard() {
    return Object.values(players)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map(p => ({
            id: p.id,
            name: p.name || `Player_${p.id.slice(0, 4)}`,
            score: p.score,
            color: p.color
        }));
}

io.on('connection', (socket) => {
    console.log(`Player connected: ${socket.id}`);

    const startX = Math.floor(Math.random() * 25) + 5;
    const startY = Math.floor(Math.random() * 25) + 5;

    players[socket.id] = {
        id: socket.id,
        x: startX,
        y: startY,
        body: [{ x: startX, y: startY }], // Track full snake body
        color: `hsl(${Math.floor(Math.random() * 360)}, 100%, 50%)`,
        score: 0
    };

    // Send existing players & leaderboard to newcomer
    socket.emit('currentPlayers', players);
    io.emit('leaderboardUpdate', getLeaderboard());

    // Broadcast the new player to everyone else
    socket.broadcast.emit('newPlayer', players[socket.id]);

    // Listen for coordinate, body, or score updates
    socket.on('playerUpdate', (movementData) => {
        const player = players[socket.id];
        if (!player || !movementData || typeof movementData !== 'object') return;

        // Validate coordinates safely
        if (typeof movementData.x === 'number' && Number.isFinite(movementData.x)) {
            player.x = movementData.x;
        }
        if (typeof movementData.y === 'number' && Number.isFinite(movementData.y)) {
            player.y = movementData.y;
        }
        if (Array.isArray(movementData.body)) {
            player.body = movementData.body.slice(0, 500); // Cap max length for safety
        }

        // Validate score & update leaderboard if changed
        if (
            typeof movementData.score === 'number' &&
            Number.isFinite(movementData.score) &&
            movementData.score >= 0 &&
            player.score !== movementData.score
        ) {
            player.score = Math.floor(movementData.score);
            io.emit('leaderboardUpdate', getLeaderboard());
        }

        // Broadcast updated position & body
        socket.broadcast.emit('playerMoved', player);
    });

    // Handle players leaving
    socket.on('disconnect', () => {
        console.log(`Player disconnected: ${socket.id}`);
        delete players[socket.id];
        io.emit('playerDisconnected', socket.id);
        io.emit('leaderboardUpdate', getLeaderboard());
    });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Snake server running cleanly on port ${PORT}`);
});
