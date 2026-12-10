const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, { cors: { origin: "*" } });

app.get('/', (req, res) => res.status(200).send('Neon Snake Arena Server Online!'));

const WORLD_W = 2400, WORLD_H = 1600, MAX_PLAYERS = 30, ROUND_MS = 300000;
const rooms = {};
let globalLB = [{ name: '[BOT] Viper', score: 420, wins: 3, kills: 12 }];

function saveGlobal(p) {
    if (!p || !p.name || p.isBot) return;
    let e = globalLB.find(x => x.name.toLowerCase() === p.name.toLowerCase());
    if (!e) { e = { name: p.name, score: 0, wins: 0, kills: 0 }; globalLB.push(e); }
    if (p.score > e.score) e.score = p.score;
    e.kills += (p.addKills || 0);
    if (p.won) e.wins += 1;
    globalLB.sort((a, b) => b.score - a.score);
    globalLB = globalLB.slice(0, 10);
}

function makeFood(n = 180) {
    return Array.from({ length: n }, (_, id) => ({
        id,
        x: Math.floor(Math.random() * (WORLD_W - 80)) + 40,
        y: Math.floor(Math.random() * (WORLD_H - 80)) + 40,
        color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 60%)`,
        value: Math.random() < 0.15 ? 25 : 10
    }));
}

function makeBarriers() {
    return [
        { x: 550, y: 380, w: 320, h: 28 },
        { x: 1530, y: 380, w: 320, h: 28 },
        { x: 550, y: 1190, w: 320, h: 28 },
        { x: 1530, y: 1190, w: 320, h: 28 },
        { x: 1185, y: 580, w: 30, h: 440 }
    ];
}

function createRoom(id, isPrivate = false, title = 'Main Public Lobby') {
    const room = {
        id, isPrivate: !!isPrivate, title,
        players: {}, food: makeFood(180), barriers: makeBarriers(),
        roundEndsAt: Date.now() + ROUND_MS, roundOver: false
    };
    const names = ['[BOT] Nova', '[BOT] Blitz', '[BOT] Echo', '[BOT] Pulse', '[BOT] Drift'];
    names.forEach((name, i) => {
        const bx = 300 + i * 380, by = 220 + (i % 2) * 1100, angle = Math.random() * 6.28;
        room.players[`bot_${id}_${i}`] = {
            id: `bot_${id}_${i}`, name, isBot: true, x: bx, y: by, angle,
            length: 18, body: [], color: `hsl(${i * 65}, 90%, 60%)`, score: 0, kills: 0, alive: true
        };
    });
    rooms[id] = room;
    return room;
}
createRoom('PUBLIC-1', false, 'Main Public Lobby');

const publicList = () => Object.values(rooms).filter(r => !r.isPrivate).map(r => ({
    id: r.id, title: r.title,
    humans: Object.values(r.players).filter(p => !p.isBot).length, max: MAX_PLAYERS
}));

const roomLB = (r) => Object.values(r.players).sort((a, b) => b.score - a.score).slice(0, 10)
    .map(p => ({ id: p.id, name: p.name, score: p.score, kills: p.kills || 0, color: p.color }));

setInterval(() => {
    const now = Date.now();
    Object.values(rooms).forEach(r => {
        const humans = Object.values(r.players).filter(p => !p.isBot);
        if (r.id !== 'PUBLIC-1' && humans.length === 0) {
            delete rooms[r.id];
            io.emit('roomsUpdate', publicList());
            return;
        }
        if (!r.roundOver && now >= r.roundEndsAt) {
            r.roundOver = true;
            const board = roomLB(r);
            if (board[0] && r.players[board[0].id]) saveGlobal({ ...r.players[board[0].id], won: true });
            io.to(r.id).emit('roundEnded', { leaderboard: board });
            io.emit('globalUpdate', globalLB);
            setTimeout(() => {
                if (!rooms[r.id]) return;
                r.roundOver = false;
                r.roundEndsAt = Date.now() + ROUND_MS;
                r.food = makeFood(180);
                Object.values(r.players).forEach(p => {
                    p.score = 0; p.kills = 0; p.length = 18; p.alive = true; p.body = [];
                    p.x = Math.floor(Math.random() * (WORLD_W - 300)) + 150;
                    p.y = Math.floor(Math.random() * (WORLD_H - 300)) + 150;
                });
                io.to(r.id).emit('roundStarted', { food: r.food, players: r.players });
            }, 12000);
            return;
        }
        if (r.roundOver) return;

        Object.values(r.players).forEach(b => {
            if (!b.isBot || !b.alive) return;
            if (b.x < 120) b.angle = 0;
            else if (b.x > WORLD_W - 120) b.angle = Math.PI;
            else if (b.y < 120) b.angle = Math.PI / 2;
            else if (b.y > WORLD_H - 120) b.angle = -Math.PI / 2;
            else if (Math.random() < 0.08) b.angle += (Math.random() - 0.5) * 1.2;

            b.x += Math.cos(b.angle) * 2.2;
            b.y += Math.sin(b.angle) * 2.2;
            b.body.unshift({ x: b.x, y: b.y });
            while (b.body.length > b.length) b.body.pop();

            for (const f of r.food) {
                if (Math.hypot(b.x - f.x, b.y - f.y) < 18) {
                    b.score += f.value;
                    b.length = Math.min(180, b.length + 2);
                    f.x = Math.floor(Math.random() * (WORLD_W - 80)) + 40;
                    f.y = Math.floor(Math.random() * (WORLD_H - 80)) + 40;
                    io.to(r.id).emit('foodUpdated', f);
                    break;
                }
            }
        });

        io.to(r.id).emit('stateTick', {
            players: r.players, leaderboard: roomLB(r), timeLeftMs: Math.max(0, r.roundEndsAt - now)
        });
    });
}, 50);

io.on('connection', (socket) => {
    let curRoom = null;
    socket.on('pingCheck', cb => { if (typeof cb === 'function') cb(); });
    socket.emit('homeData', { publicRooms: publicList(), globalLB });

    socket.on('createRoom', ({ name, isPrivate, title }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        const id = isPrivate
            ? Math.random().toString(36).substring(2, 7).toUpperCase()
            : `PUB-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        createRoom(id, isPrivate, String(title || `${clean}'s Room`).slice(0, 22));
        io.emit('roomsUpdate', publicList());
        cb({ ok: true, roomId: id });
    });

    socket.on('joinRoom', ({ roomId, name }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        const id = String(roomId || 'PUBLIC-1').trim().toUpperCase();
        const r = rooms[id] || (id === 'PUBLIC-1' ? createRoom('PUBLIC-1') : null);
        if (!r) return cb({ ok: false, error: 'Room code not found!' });
        if (Object.values(r.players).filter(p => !p.isBot).length >= MAX_PLAYERS)
            return cb({ ok: false, error: 'Lobby is full (30/30)!' });
        if (Object.values(r.players).some(p => p.id !== socket.id && p.name.toLowerCase() === clean.toLowerCase()))
            return cb({ ok: false, error: 'Nickname already taken in this server!' });

        if (curRoom) socket.leave(curRoom);
        curRoom = r.id;
        socket.join(r.id);

        const sx = Math.floor(Math.random() * (WORLD_W - 400)) + 200;
        const sy = Math.floor(Math.random() * (WORLD_H - 400)) + 200;
        r.players[socket.id] = {
            id: socket.id, name: clean, isBot: false, x: sx, y: sy, angle: 0,
            length: 18, body: [], color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 58%)`,
            score: 0, kills: 0, alive: true
        };
        io.emit('roomsUpdate', publicList());
        cb({
            ok: true, roomId: r.id, isPrivate: r.isPrivate,
            world: { w: WORLD_W, h: WORLD_H }, barriers: r.barriers,
            food: r.food, player: r.players[socket.id]
        });
    });

    socket.on('playerMove', d => {
        const p = curRoom && rooms[curRoom]?.players[socket.id];
        if (!p || !p.alive || !d) return;
        if (Number.isFinite(d.x)) p.x = d.x;
        if (Number.isFinite(d.y)) p.y = d.y;
        if (Number.isFinite(d.angle)) p.angle = d.angle;
        if (Array.isArray(d.body)) p.body = d.body.slice(0, 240);
    });

    socket.on('eatFood', foodId => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        const f = r?.food.find(x => x.id === foodId);
        if (!p || !p.alive || !f) return;
        p.score += f.value;
        p.length = Math.min(240, p.length + 2);
        saveGlobal(p);
        f.x = Math.floor(Math.random() * (WORLD_W - 80)) + 40;
        f.y = Math.floor(Math.random() * (WORLD_H - 80)) + 40;
        io.to(r.id).emit('foodUpdated', f);
    });

    socket.on('playerDied', ({ killerId }) => {
        const r = curRoom && rooms[curRoom], v = r?.players[socket.id];
        if (!v || !v.alive) return;
        v.alive = false; v.body = [];
        const k = killerId && r.players[killerId];
        if (k && killerId !== socket.id) {
            k.kills = (k.kills || 0) + 1; k.score += 50;
            saveGlobal({ ...k, addKills: 1 });
            io.to(r.id).emit('killFeed', { killer: k.name });
        }
    });

    socket.on('respawn', () => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        if (!p) return;
        p.x = Math.floor(Math.random() * (WORLD_W - 400)) + 200;
        p.y = Math.floor(Math.random() * (WORLD_H - 400)) + 200;
        p.score = 0; p.length = 18; p.alive = true; p.body = [];
    });

    socket.on('disconnect', () => {
        if (curRoom && rooms[curRoom]) {
            delete rooms[curRoom].players[socket.id];
            io.emit('roomsUpdate', publicList());
        }
    });
});

http.listen(process.env.PORT || 3000, () => console.log('Server ready'));
setInterval(() => {
    const now = Date.now();
    Object.values(rooms).forEach(r => {
        const humans = Object.values(r.players).filter(p => !p.isBot);
        if (r.id !== 'PUBLIC-1' && humans.length === 0) {
            delete rooms[r.id];
            io.emit('roomsUpdate', publicList());
            return;
        }
        if (!r.roundOver && now >= r.roundEndsAt) {
            r.roundOver = true;
            const board = roomLB(r);
            if (board[0] && r.players[board[0].id]) saveGlobal({ ...r.players[board[0].id], won: true });
            io.to(r.id).emit('roundEnded', { leaderboard: board });
            io.emit('globalUpdate', globalLB);
            setTimeout(() => {
                if (!rooms[r.id]) return;
                r.roundOver = false;
                r.roundEndsAt = Date.now() + ROUND_MS;
                r.food = makeFood(180);
                Object.values(r.players).forEach(p => {
                    p.score = 0; p.kills = 0; p.length = 18; p.alive = true; p.body = [];
                    p.x = Math.floor(Math.random() * (WORLD_W - 300)) + 150;
                    p.y = Math.floor(Math.random() * (WORLD_H - 300)) + 150;
                });
                io.to(r.id).emit('roundStarted', { food: r.food, players: r.players });
            }, 12000);
            return;
        }
        if (r.roundOver) return;

        Object.values(r.players).forEach(b => {
            if (!b.isBot || !b.alive) return;
            if (b.x < 120) b.angle = 0;
            else if (b.x > WORLD_W - 120) b.angle = Math.PI;
            else if (b.y < 120) b.angle = Math.PI / 2;
            else if (b.y > WORLD_H - 120) b.angle = -Math.PI / 2;
            else if (Math.random() < 0.08) b.angle += (Math.random() - 0.5) * 1.2;

            b.x += Math.cos(b.angle) * 2.2;
            b.y += Math.sin(b.angle) * 2.2;
            b.body.unshift({ x: b.x, y: b.y });
            while (b.body.length > b.length) b.body.pop();

            for (const f of r.food) {
                if (Math.hypot(b.x - f.x, b.y - f.y) < 18) {
                    b.score += f.value;
                    b.length = Math.min(180, b.length + 2);
                    f.x = Math.floor(Math.random() * (WORLD_W - 80)) + 40;
                    f.y = Math.floor(Math.random() * (WORLD_H - 80)) + 40;
                    io.to(r.id).emit('foodUpdated', f);
                    break;
                }
            }
        });

        io.to(r.id).emit('stateTick', {
            players: r.players, leaderboard: roomLB(r), timeLeftMs: Math.max(0, r.roundEndsAt - now)
        });
    });
}, 50);

io.on('connection', (socket) => {
    let curRoom = null;
    socket.on('pingCheck', cb => { if (typeof cb === 'function') cb(); });
    socket.emit('homeData', { publicRooms: publicList(), globalLB });

    socket.on('createRoom', ({ name, isPrivate, title }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        const id = isPrivate
            ? Math.random().toString(36).substring(2, 7).toUpperCase()
            : `PUB-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        createRoom(id, isPrivate, String(title || `${clean}'s Room`).slice(0, 22));
        io.emit('roomsUpdate', publicList());
        cb({ ok: true, roomId: id });
    });

    socket.on('joinRoom', ({ roomId, name }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        const id = String(roomId || 'PUBLIC-1').trim().toUpperCase();
        const r = rooms[id] || (id === 'PUBLIC-1' ? createRoom('PUBLIC-1') : null);
        if (!r) return cb({ ok: false, error: 'Room code not found!' });
        if (Object.values(r.players).filter(p => !p.isBot).length >= MAX_PLAYERS)
            return cb({ ok: false, error: 'Lobby is full (30/30)!' });
        if (Object.values(r.players).some(p => p.id !== socket.id && p.name.toLowerCase() === clean.toLowerCase()))
            return cb({ ok: false, error: 'Nickname already taken in this server!' });

        if (curRoom) socket.leave(curRoom);
        curRoom = r.id;
        socket.join(r.id);

        const sx = Math.floor(Math.random() * (WORLD_W - 400)) + 200;
        const sy = Math.floor(Math.random() * (WORLD_H - 400)) + 200;
        r.players[socket.id] = {
            id: socket.id, name: clean, isBot: false, x: sx, y: sy, angle: 0,
            length: 18, body: [], color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 58%)`,
            score: 0, kills: 0, alive: true
        };
        io.emit('roomsUpdate', publicList());
        cb({
            ok: true, roomId: r.id, isPrivate: r.isPrivate,
            world: { w: WORLD_W, h: WORLD_H }, barriers: r.barriers,
            food: r.food, player: r.players[socket.id]
        });
    });

    socket.on('playerMove', d => {
        const p = curRoom && rooms[curRoom]?.players[socket.id];
        if (!p || !p.alive || !d) return;
        if (Number.isFinite(d.x)) p.x = d.x;
        if (Number.isFinite(d.y)) p.y = d.y;
        if (Number.isFinite(d.angle)) p.angle = d.angle;
        if (Array.isArray(d.body)) p.body = d.body.slice(0, 240);
    });

    socket.on('eatFood', foodId => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        const f = r?.food.find(x => x.id === foodId);
        if (!p || !p.alive || !f) return;
        p.score += f.value;
        p.length = Math.min(240, p.length + 2);
        saveGlobal(p);
        f.x = Math.floor(Math.random() * (WORLD_W - 80)) + 40;
        f.y = Math.floor(Math.random() * (WORLD_H - 80)) + 40;
        io.to(r.id).emit('foodUpdated', f);
    });

    socket.on('playerDied', ({ killerId }) => {
        const r = curRoom && rooms[curRoom], v = r?.players[socket.id];
        if (!v || !v.alive) return;
        v.alive = false; v.body = [];
        const k = killerId && r.players[killerId];
        if (k && killerId !== socket.id) {
            k.kills = (k.kills || 0) + 1; k.score += 50;
            saveGlobal({ ...k, addKills: 1 });
            io.to(r.id).emit('killFeed', { killer: k.name });
        }
    });

    socket.on('respawn', () => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        if (!p) return;
        p.x = Math.floor(Math.random() * (WORLD_W - 400)) + 200;
        p.y = Math.floor(Math.random() * (WORLD_H - 400)) + 200;
        p.score = 0; p.length = 18; p.alive = true; p.body = [];
    });

    socket.on('disconnect', () => {
        if (curRoom && rooms[curRoom]) {
            delete rooms[curRoom].players[socket.id];
            io.emit('roomsUpdate', publicList());
        }
    });
});

http.listen(process.env.PORT || 3000, () => console.log('Server ready'));
setInterval(() => {
    const now = Date.now();
    Object.values(rooms).forEach(r => {
        const humans = Object.values(r.players).filter(p => !p.isBot);
        if (r.id !== 'PUBLIC-1' && humans.length === 0) {
            delete rooms[r.id];
            io.emit('roomsUpdate', publicList());
            return;
        }
        if (!r.roundOver && now >= r.roundEndsAt) {
            r.roundOver = true;
            const board = roomLB(r);
            if (board[0] && r.players[board[0].id]) saveGlobal({ ...r.players[board[0].id], won: true });
            io.to(r.id).emit('roundEnded', { leaderboard: board });
            io.emit('globalUpdate', globalLB);
            setTimeout(() => {
                if (!rooms[r.id]) return;
                r.roundOver = false;
                r.roundEndsAt = Date.now() + ROUND_MS;
                r.food = makeFood(180);
                Object.values(r.players).forEach(p => {
                    p.score = 0; p.kills = 0; p.length = 18; p.alive = true; p.body = [];
                    p.x = Math.floor(Math.random() * (WORLD_W - 300)) + 150;
                    p.y = Math.floor(Math.random() * (WORLD_H - 300)) + 150;
                });
                io.to(r.id).emit('roundStarted', { food: r.food, players: r.players });
            }, 12000);
            return;
        }
        if (r.roundOver) return;

        Object.values(r.players).forEach(b => {
            if (!b.isBot || !b.alive) return;
            if (b.x < 120) b.angle = 0;
            else if (b.x > WORLD_W - 120) b.angle = Math.PI;
            else if (b.y < 120) b.angle = Math.PI / 2;
            else if (b.y > WORLD_H - 120) b.angle = -Math.PI / 2;
            else if (Math.random() < 0.08) b.angle += (Math.random() - 0.5) * 1.2;

            b.x += Math.cos(b.angle) * 2.2;
            b.y += Math.sin(b.angle) * 2.2;
            b.body.unshift({ x: b.x, y: b.y });
            while (b.body.length > b.length) b.body.pop();

            for (const f of r.food) {
                if (Math.hypot(b.x - f.x, b.y - f.y) < 18) {
                    b.score += f.value;
                    b.length = Math.min(180, b.length + 2);
                    f.x = Math.floor(Math.random() * (WORLD_W - 80)) + 40;
                    f.y = Math.floor(Math.random() * (WORLD_H - 80)) + 40;
                    io.to(r.id).emit('foodUpdated', f);
                    break;
                }
            }
        });

        io.to(r.id).emit('stateTick', {
            players: r.players, leaderboard: roomLB(r), timeLeftMs: Math.max(0, r.roundEndsAt - now)
        });
    });
}, 50);

io.on('connection', (socket) => {
    let curRoom = null;
    socket.on('pingCheck', cb => { if (typeof cb === 'function') cb(); });
    socket.emit('homeData', { publicRooms: publicList(), globalLB });

    socket.on('createRoom', ({ name, isPrivate, title }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        const id = isPrivate
            ? Math.random().toString(36).substring(2, 7).toUpperCase()
            : `PUB-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        createRoom(id, isPrivate, String(title || `${clean}'s Room`).slice(0, 22));
        io.emit('roomsUpdate', publicList());
        cb({ ok: true, roomId: id });
    });

    socket.on('joinRoom', ({ roomId, name }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        const id = String(roomId || 'PUBLIC-1').trim().toUpperCase();
        const r = rooms[id] || (id === 'PUBLIC-1' ? createRoom('PUBLIC-1') : null);
        if (!r) return cb({ ok: false, error: 'Room code not found!' });
        if (Object.values(r.players).filter(p => !p.isBot).length >= MAX_PLAYERS)
            return cb({ ok: false, error: 'Lobby is full (30/30)!' });
        if (Object.values(r.players).some(p => p.id !== socket.id && p.name.toLowerCase() === clean.toLowerCase()))
            return cb({ ok: false, error: 'Nickname already taken in this server!' });

        if (curRoom) socket.leave(curRoom);
        curRoom = r.id;
        socket.join(r.id);

        const sx = Math.floor(Math.random() * (WORLD_W - 400)) + 200;
        const sy = Math.floor(Math.random() * (WORLD_H - 400)) + 200;
        r.players[socket.id] = {
            id: socket.id, name: clean, isBot: false, x: sx, y: sy, angle: 0,
            length: 18, body: [], color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 58%)`,
            score: 0, kills: 0, alive: true
        };
        io.emit('roomsUpdate', publicList());
        cb({
            ok: true, roomId: r.id, isPrivate: r.isPrivate,
            world: { w: WORLD_W, h: WORLD_H }, barriers: r.barriers,
            food: r.food, player: r.players[socket.id]
        });
    });

    socket.on('playerMove', d => {
        const p = curRoom && rooms[curRoom]?.players[socket.id];
        if (!p || !p.alive || !d) return;
        if (Number.isFinite(d.x)) p.x = d.x;
        if (Number.isFinite(d.y)) p.y = d.y;
        if (Number.isFinite(d.angle)) p.angle = d.angle;
        if (Array.isArray(d.body)) p.body = d.body.slice(0, 240);
    });

    socket.on('eatFood', foodId => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        const f = r?.food.find(x => x.id === foodId);
        if (!p || !p.alive || !f) return;
        p.score += f.value;
        p.length = Math.min(240, p.length + 2);
        saveGlobal(p);
        f.x = Math.floor(Math.random() * (WORLD_W - 80)) + 40;
        f.y = Math.floor(Math.random() * (WORLD_H - 80)) + 40;
        io.to(r.id).emit('foodUpdated', f);
    });

    socket.on('playerDied', ({ killerId }) => {
        const r = curRoom && rooms[curRoom], v = r?.players[socket.id];
        if (!v || !v.alive) return;
        v.alive = false; v.body = [];
        const k = killerId && r.players[killerId];
        if (k && killerId !== socket.id) {
            k.kills = (k.kills || 0) + 1; k.score += 50;
            saveGlobal({ ...k, addKills: 1 });
            io.to(r.id).emit('killFeed', { killer: k.name });
        }
    });

    socket.on('respawn', () => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        if (!p) return;
        p.x = Math.floor(Math.random() * (WORLD_W - 400)) + 200;
        p.y = Math.floor(Math.random() * (WORLD_H - 400)) + 200;
        p.score = 0; p.length = 18; p.alive = true; p.body = [];
    });

    socket.on('disconnect', () => {
        if (curRoom && rooms[curRoom]) {
            delete rooms[curRoom].players[socket.id];
            io.emit('roomsUpdate', publicList());
        }
    });
});

http.listen(process.env.PORT || 3000, () => console.log('Server ready'));
