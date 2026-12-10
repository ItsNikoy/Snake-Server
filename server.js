const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, { cors: { origin: "*" } });

app.set('trust proxy', true);
app.get('/', (req, res) => res.status(200).send('Neon Snake Arena Server Online!'));

const WORLD_W = 2400, WORLD_H = 1600, MAX_PLAYERS = 30, ROUND_MS = 300000, NEXT_ROUND_MS = 12000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const rooms = {};
let globalLB = [{ name: '[BOT] Viper', score: 620, wins: 3, kills: 12 }];

const MAPS = [
    {
        id: 'neon-grid', name: 'Neon Grid',
        barriers: [
            { x: 550, y: 380, w: 320, h: 28 }, { x: 1530, y: 380, w: 320, h: 28 },
            { x: 550, y: 1190, w: 320, h: 28 }, { x: 1530, y: 1190, w: 320, h: 28 },
            { x: 1185, y: 580, w: 30, h: 440 }
        ]
    },
    {
        id: 'twin-rings', name: 'Twin Rings',
        barriers: [
            { x: 420, y: 320, w: 420, h: 28 }, { x: 420, y: 1250, w: 420, h: 28 },
            { x: 420, y: 320, w: 28, h: 360 }, { x: 420, y: 920, w: 28, h: 360 },
            { x: 1560, y: 320, w: 420, h: 28 }, { x: 1560, y: 1250, w: 420, h: 28 },
            { x: 1952, y: 320, w: 28, h: 360 }, { x: 1952, y: 920, w: 28, h: 360 }
        ]
    },
    {
        id: 'crossfire', name: 'Crossfire',
        barriers: [
            { x: 1185, y: 240, w: 30, h: 420 }, { x: 1185, y: 940, w: 30, h: 420 },
            { x: 520, y: 785, w: 480, h: 30 }, { x: 1400, y: 785, w: 480, h: 30 }
        ]
    },
    {
        id: 'fortress', name: 'Fortress',
        barriers: [
            { x: 750, y: 450, w: 900, h: 28 }, { x: 750, y: 1122, w: 900, h: 28 },
            { x: 750, y: 450, w: 28, h: 240 }, { x: 750, y: 910, w: 28, h: 240 },
            { x: 1622, y: 450, w: 28, h: 240 }, { x: 1622, y: 910, w: 28, h: 240 }
        ]
    },
    {
        id: 'hourglass', name: 'Hourglass',
        barriers: [
            { x: 480, y: 300, w: 540, h: 28 }, { x: 1380, y: 300, w: 540, h: 28 },
            { x: 760, y: 786, w: 880, h: 28 },
            { x: 480, y: 1272, w: 540, h: 28 }, { x: 1380, y: 1272, w: 540, h: 28 }
        ]
    }
];

function isBlocked(x, y, barriers, pad = 55) {
    if (x < pad || x > WORLD_W - pad || y < pad || y > WORLD_H - pad) return true;
    for (const b of barriers) {
        if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad) return true;
    }
    return false;
}

function safePoint(barriers, pad = 65) {
    for (let i = 0; i < 90; i++) {
        const x = Math.floor(Math.random() * (WORLD_W - pad * 2)) + pad;
        const y = Math.floor(Math.random() * (WORLD_H - pad * 2)) + pad;
        if (!isBlocked(x, y, barriers, pad)) return { x, y };
    }
    return { x: 1200, y: 800 };
}

function makeFood(barriers, n = 180) {
    return Array.from({ length: n }, (_, id) => {
        const pt = safePoint(barriers, 58);
        return {
            id, x: pt.x, y: pt.y,
            color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 60%)`,
            value: Math.random() < 0.15 ? 25 : 10
        };
    });
}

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

function createRoom(id, isPrivate = false, title = 'Main Public Lobby', country = 'Canada', mapIdx = 0) {
    const mapObj = MAPS[mapIdx % MAPS.length];
    const room = {
        id, isPrivate: !!isPrivate, title, country,
        mapId: mapObj.id, mapName: mapObj.name, barriers: mapObj.barriers,
        players: {}, food: makeFood(mapObj.barriers, 180),
        roundEndsAt: Date.now() + ROUND_MS, nextRoundAt: 0, roundOver: false,
        votes: {}, createdAt: Date.now(),
        keepAliveBot: { id: `keeper_${id}`, name: '[SYS] KeepAlive', active: true }
    };
    const botNames = ['[BOT] Nova', '[BOT] Blitz', '[BOT] Echo', '[BOT] Pulse', '[BOT] Drift'];
    botNames.forEach((name, i) => {
        const pt = safePoint(room.barriers, 80);
        room.players[`bot_${id}_${i}`] = {
            id: `bot_${id}_${i}`, name, isBot: true, x: pt.x, y: pt.y, angle: Math.random() * 6.28,
            length: 18, body: [], color: `hsl(${i * 65}, 90%, 60%)`, score: 0, kills: 0, alive: true
        };
    });
    rooms[id] = room;
    return room;
}
createRoom('PUBLIC-1', false, 'Main Public Lobby', 'Canada', 0);

const publicList = () => Object.values(rooms).filter(r => !r.isPrivate).map(r => ({
    id: r.id, title: r.title, country: r.country, mapId: r.mapId, mapName: r.mapName,
    humans: Object.values(r.players).filter(p => !p.isBot).length, max: MAX_PLAYERS
}));

const roomLB = (r) => Object.values(r.players).sort((a, b) => b.score - a.score).slice(0, 10)
    .map(p => ({ id: p.id, name: p.name, score: p.score, kills: p.kills || 0, color: p.color }));
async function detectCountry(socket) {
    try {
        const hdr = socket.handshake.headers['cf-ipcountry'] || socket.handshake.headers['x-country-code'];
        if (hdr && hdr !== 'XX') return String(hdr).toUpperCase();
        const rawIp = (socket.handshake.headers['x-forwarded-for'] || socket.handshake.address || '').split(',')[0].trim();
        if (!rawIp || rawIp === '::1' || rawIp.startsWith('127.')) return 'Canada';
        const res = await fetch(`https://ipapi.co{rawIp}/country_name/`);
        if (res.ok) {
            const txt = (await res.text()).trim();
            if (txt && txt.length < 40 && !txt.includes('Undefined')) return txt;
        }
    } catch (e) {}
    return 'Canada';
}

setInterval(() => {
    const now = Date.now();
    Object.values(rooms).forEach(r => {
        if (now - r.createdAt >= TWO_HOURS_MS) {
            const oldId = r.id, oldTitle = r.title, oldCountry = r.country, isPriv = r.isPrivate;
            io.to(oldId).emit('serverRotating', { msg: 'Scheduled 2-hour server refresh!' });
            delete rooms[oldId];
            if (!isPriv) createRoom(oldId, false, oldTitle, oldCountry, Math.floor(Math.random() * MAPS.length));
            io.emit('roomsUpdate', publicList());
            return;
        }

        const humans = Object.values(r.players).filter(p => !p.isBot);
        if (r.id !== 'PUBLIC-1' && humans.length === 0 && now - r.createdAt > 60000) {
            delete rooms[r.id];
            io.emit('roomsUpdate', publicList());
            return;
        }

        if (!r.roundOver && now >= r.roundEndsAt) {
            r.roundOver = true;
            r.nextRoundAt = now + NEXT_ROUND_MS;
            r.votes = {};
            Object.values(r.players).forEach(p => {
                if (p.isBot) r.votes[p.id] = MAPS[Math.floor(Math.random() * MAPS.length)].id;
            });
            const board = roomLB(r);
            if (board[0] && r.players[board[0].id]) saveGlobal({ ...r.players[board[0].id], won: true });
            io.to(r.id).emit('roundEnded', {
                leaderboard: board, nextRoundAt: r.nextRoundAt, maps: MAPS, votes: r.votes
            });
            io.emit('globalUpdate', globalLB);
            return;
        }

        if (r.roundOver) {
            if (now >= r.nextRoundAt) {
                const counts = {};
                MAPS.forEach(m => counts[m.id] = 0);
                Object.values(r.votes).forEach(mId => { if (counts[mId] !== undefined) counts[mId]++; });
                let bestMapIdx = 0, maxV = -1;
                MAPS.forEach((m, idx) => { if (counts[m.id] > maxV) { maxV = counts[m.id]; bestMapIdx = idx; } });

                const nextMap = MAPS[bestMapIdx];
                r.mapId = nextMap.id;
                r.mapName = nextMap.name;
                r.barriers = nextMap.barriers;
                r.roundOver = false;
                r.roundEndsAt = now + ROUND_MS;
                r.food = makeFood(r.barriers, 180);
                Object.values(r.players).forEach(p => {
                    const pt = safePoint(r.barriers, 75);
                    p.score = 0; p.kills = 0; p.length = 18; p.alive = true; p.body = [];
                    p.x = pt.x; p.y = pt.y;
                });
                io.to(r.id).emit('roundStarted', {
                    mapId: r.mapId, mapName: r.mapName, barriers: r.barriers,
                    food: r.food, players: r.players, roundEndsAt: r.roundEndsAt
                });
                io.emit('roomsUpdate', publicList());
            } else {
                io.to(r.id).emit('intermissionTick', {
                    nextRoundInMs: Math.max(0, r.nextRoundAt - now), votes: r.votes
                });
            }
            return;
        }

        Object.values(r.players).forEach(b => {
            if (!b.isBot || !b.alive) return;
            const lookX = b.x + Math.cos(b.angle) * 58;
            const lookY = b.y + Math.sin(b.angle) * 58;
            if (isBlocked(lookX, lookY, r.barriers, 36)) {
                for (let t = 0; t < 12; t++) {
                    const tryAng = b.angle + (t % 2 === 0 ? 1 : -1) * (0.5 + t * 0.25);
                    if (!isBlocked(b.x + Math.cos(tryAng) * 58, b.y + Math.sin(tryAng) * 58, r.barriers, 36)) {
                        b.angle = tryAng; break;
                    }
                }
            } else if (Math.random() < 0.07) {
                b.angle += (Math.random() - 0.5) * 1.1;
            }

            const nx = b.x + Math.cos(b.angle) * 3.0;
            const ny = b.y + Math.sin(b.angle) * 3.0;
            if (!isBlocked(nx, ny, r.barriers, 16)) {
                b.x = nx; b.y = ny;
                b.body.unshift({ x: b.x, y: b.y });
                while (b.body.length > b.length) b.body.pop();
            } else {
                b.angle += Math.PI * 0.75;
            }

            for (const f of r.food) {
                if (Math.hypot(b.x - f.x, b.y - f.y) < 18) {
                    b.score += f.value;
                    b.length = Math.min(180, b.length + 2);
                    const pt = safePoint(r.barriers, 58);
                    f.x = pt.x; f.y = pt.y;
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
io.on('connection', async (socket) => {
    let curRoom = null;
    const clientCountry = await detectCountry(socket);

    socket.on('pingCheck', cb => { if (typeof cb === 'function') cb(); });
    socket.emit('homeData', { publicRooms: publicList(), globalLB, maps: MAPS, clientCountry });

    socket.on('highPingAutoServer', (_, cb) => {
        const existing = Object.values(rooms).find(r =>
            !r.isPrivate && r.country === clientCountry &&
            Object.values(r.players).filter(p => !p.isBot).length < MAX_PLAYERS
        );
        if (existing) return cb?.({ ok: true, roomId: existing.id, country: existing.country, created: false });
        const id = `PUB-${clientCountry.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
        createRoom(id, false, `${clientCountry} Low-Ping Arena`, clientCountry, Math.floor(Math.random() * MAPS.length));
        io.emit('roomsUpdate', publicList());
        cb?.({ ok: true, roomId: id, country: clientCountry, created: true });
    });

    socket.on('createRoom', ({ name, isPrivate, title, mapId }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        const id = isPrivate
            ? Math.random().toString(36).substring(2, 7).toUpperCase()
            : `PUB-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        const mIdx = Math.max(0, MAPS.findIndex(m => m.id === mapId));
        createRoom(id, isPrivate, String(title || `${clean}'s Room`).slice(0, 22), clientCountry, mIdx);
        io.emit('roomsUpdate', publicList());
        cb({ ok: true, roomId: id });
    });

    socket.on('joinRoom', ({ roomId, name }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a unique nickname first!' });
        let r = null;
        if (roomId === 'RANDOM') {
            const avail = Object.values(rooms).filter(x => !x.isPrivate && Object.values(x.players).filter(p => !p.isBot).length < MAX_PLAYERS);
            r = avail[Math.floor(Math.random() * avail.length)] || rooms['PUBLIC-1'] || createRoom('PUBLIC-1');
        } else {
            const id = String(roomId || 'PUBLIC-1').trim().toUpperCase();
            r = rooms[id] || (id === 'PUBLIC-1' ? createRoom('PUBLIC-1') : null);
        }
        if (!r) return cb({ ok: false, error: 'Room code not found!' });
        if (Object.values(r.players).filter(p => !p.isBot).length >= MAX_PLAYERS)
            return cb({ ok: false, error: 'Lobby is full (30/30)!' });
        if (Object.values(r.players).some(p => p.id !== socket.id && p.name.toLowerCase() === clean.toLowerCase()))
            return cb({ ok: false, error: 'Nickname already taken in this server!' });

        if (curRoom) socket.leave(curRoom);
        curRoom = r.id;
        socket.join(r.id);

        const pt = safePoint(r.barriers, 75);
        r.players[socket.id] = {
            id: socket.id, name: clean, isBot: false, x: pt.x, y: pt.y, angle: 0,
            length: 18, body: [], color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 58%)`,
            score: 0, kills: 0, alive: true, canRespawnAt: 0
        };
        io.emit('roomsUpdate', publicList());
        cb({
            ok: true, roomId: r.id, isPrivate: r.isPrivate, country: r.country,
            mapId: r.mapId, mapName: r.mapName, maps: MAPS,
            world: { w: WORLD_W, h: WORLD_H }, barriers: r.barriers,
            food: r.food, player: r.players[socket.id], roundOver: r.roundOver
        });
    });

    socket.on('voteMap', mapId => {
        const r = curRoom && rooms[curRoom];
        if (!r || !r.roundOver) return;
        if (MAPS.some(m => m.id === mapId)) r.votes[socket.id] = mapId;
    });

    socket.on('playerMove', d => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        if (!p || !p.alive || r.roundOver || !d) return;
        if (Number.isFinite(d.x)) p.x = d.x;
        if (Number.isFinite(d.y)) p.y = d.y;
        if (Number.isFinite(d.angle)) p.angle = d.angle;
        if (Array.isArray(d.body)) p.body = d.body.slice(0, 260);
    });

    socket.on('eatFood', foodId => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        const f = r?.food.find(x => x.id === foodId);
        if (!p || !p.alive || r.roundOver || !f) return;
        p.score += f.value;
        p.length = Math.min(260, p.length + 2);
        saveGlobal(p);
        const pt = safePoint(r.barriers, 58);
        f.x = pt.x; f.y = pt.y;
        io.to(r.id).emit('foodUpdated', f);
    });

    socket.on('playerDied', ({ killerId }) => {
        const r = curRoom && rooms[curRoom], v = r?.players[socket.id];
        if (!v || !v.alive) return;
        v.alive = false; v.body = [];
        v.canRespawnAt = Date.now() + 5000;
        const k = killerId && r.players[killerId];
        if (k && killerId !== socket.id) {
            k.kills = (k.kills || 0) + 1; k.score += 50;
            saveGlobal({ ...k, addKills: 1 });
            io.to(r.id).emit('killFeed', { killer: k.name });
        }
        const aliveSnakes = Object.values(r.players).filter(p => p.alive && p.id !== socket.id);
        const randomTarget = aliveSnakes.length
            ? aliveSnakes[Math.floor(Math.random() * aliveSnakes.length)].id
            : null;
        socket.emit('startSpectate', { targetId: randomTarget, respawnInMs: 5000 });
    });

    socket.on('respawn', () => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        if (!p || r.roundOver) return;
        if (p.canRespawnAt && Date.now() < p.canRespawnAt) return;
        const pt = safePoint(r.barriers, 75);
        p.x = pt.x; p.y = pt.y;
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
