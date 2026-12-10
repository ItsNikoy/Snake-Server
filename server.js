const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, { cors: { origin: '*' } });

app.use(express.static(__dirname));

const WORLD_W = 3200;
const WORLD_H = 3200;
const MAX_HUMANS = 30;
const BOTS_PER_SERVER = 5;
const ROUND_MS = 5 * 60 * 1000;
const NEXT_ROUND_MS = 15 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

// 5 Distinct Visual Arenas (Kill Barriers + Decor Themes)
const MAPS = [
    {
        id: 'cyber-grid',
        name: 'Cyber Laser Core',
        theme: 'cyber',
        bg: '#070a18',
        accent: '#00f3ff',
        hazard: '#ff2a85',
        barriers: [
            { x: 1420, y: 1420, w: 360, h: 360, style: 'core' },
            { x: 650, y: 650, w: 320, h: 48, style: 'laser' },
            { x: 2230, y: 650, w: 320, h: 48, style: 'laser' },
            { x: 650, y: 2500, w: 320, h: 48, style: 'laser' },
            { x: 2230, y: 2500, w: 320, h: 48, style: 'laser' }
        ]
    },
    {
        id: 'reactor-meltdown',
        name: 'Plasma Reactor',
        theme: 'reactor',
        bg: '#14080e',
        accent: '#ff9e00',
        hazard: '#ff3b30',
        barriers: [
            { x: 950, y: 950, w: 180, h: 180, style: 'pillar' },
            { x: 2070, y: 950, w: 180, h: 180, style: 'pillar' },
            { x: 950, y: 2070, w: 180, h: 180, style: 'pillar' },
            { x: 2070, y: 2070, w: 180, h: 180, style: 'pillar' },
            { x: 1520, y: 500, w: 160, h: 520, style: 'laser' },
            { x: 1520, y: 2180, w: 160, h: 520, style: 'laser' }
        ]
    },
    {
        id: 'emerald-ruins',
        name: 'Emerald Temple',
        theme: 'ruins',
        bg: '#061410',
        accent: '#06d6a0',
        hazard: '#ffd166',
        barriers: [
            { x: 750, y: 1100, w: 60, h: 1000, style: 'monolith' },
            { x: 2390, y: 1100, w: 60, h: 1000, style: 'monolith' },
            { x: 1200, y: 750, w: 800, h: 60, style: 'monolith' },
            { x: 1200, y: 2390, w: 800, h: 60, style: 'monolith' }
        ]
    },
    {
        id: 'void-abyss',
        name: 'Nebula Void',
        theme: 'void',
        bg: '#0c061a',
        accent: '#b5179e',
        hazard: '#4cc9f0',
        barriers: [
            { x: 550, y: 1520, w: 500, h: 160, style: 'crystal' },
            { x: 2150, y: 1520, w: 500, h: 160, style: 'crystal' },
            { x: 1520, y: 550, w: 160, h: 500, style: 'crystal' },
            { x: 1520, y: 2150, w: 160, h: 500, style: 'crystal' },
            { x: 1470, y: 1470, w: 260, h: 260, style: 'core' }
        ]
    },
    {
        id: 'solar-forge',
        name: 'Solar Foundry',
        theme: 'solar',
        bg: '#160d05',
        accent: '#ffd166',
        hazard: '#f72585',
        barriers: [
            { x: 600, y: 600, w: 420, h: 70, style: 'laser' },
            { x: 600, y: 600, w: 70, h: 420, style: 'laser' },
            { x: 2180, y: 600, w: 420, h: 70, style: 'laser' },
            { x: 2530, y: 600, w: 70, h: 420, style: 'laser' },
            { x: 600, y: 2530, w: 420, h: 70, style: 'laser' },
            { x: 600, y: 2180, w: 70, h: 420, style: 'laser' },
            { x: 2180, y: 2530, w: 420, h: 70, style: 'laser' },
            { x: 2530, y: 2180, w: 70, h: 420, style: 'laser' }
        ]
    }
];

const rooms = {};
const transferProfiles = {}; // 12-char code -> { name, bestScore, totalKills, wins }

function gen12Code() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
}

// Strict safe-zone check so food & spawns NEVER touch or sit near kill barriers
function isNearBarrier(x, y, barriers, margin = 95) {
    if (x < margin || y < margin || x > WORLD_W - margin || y > WORLD_H - margin) return true;
    return barriers.some(b =>
        x > b.x - margin && x < b.x + b.w + margin &&
        y > b.y - margin && y < b.y + b.h + margin
    );
}

function safeSpawnPoint(barriers, margin = 110) {
    for (let i = 0; i < 120; i++) {
        const x = margin + Math.random() * (WORLD_W - margin * 2);
        const y = margin + Math.random() * (WORLD_H - margin * 2);
        if (!isNearBarrier(x, y, barriers, margin)) return { x, y };
    }
    return { x: 250, y: 250 };
}

function generateFood(barriers, count = 200) {
    const colors = ['#00f3ff', '#ff2a85', '#ffd166', '#06d6a0', '#b5179e', '#4cc9f0'];
    const items = [];
    for (let i = 0; i < count; i++) {
        const pt = safeSpawnPoint(barriers, 95);
        items.push({
            id: i,
            x: pt.x,
            y: pt.y,
            value: Math.random() < 0.18 ? 25 : 10,
            color: colors[i % colors.length]
        });
    }
    return items;
}
const BOT_NAMES = ['ViperX', 'NeonByte', 'CobraZero', 'ApexPulse', 'ShadowCoil'];

function createRoom(id, isPrivate = false, title = 'Global Arena #1', country = 'Canada', mapIndex = 0) {
    const map = MAPS[mapIndex % MAPS.length];
    const r = {
        id,
        isPrivate,
        title,
        country,
        mapId: map.id,
        mapName: map.name,
        mapTheme: map.theme,
        mapBg: map.bg,
        mapAccent: map.accent,
        mapHazard: map.hazard,
        barriers: map.barriers,
        food: generateFood(map.barriers, 200),
        players: {},
        createdAt: Date.now(),
        roundEndsAt: Date.now() + ROUND_MS,
        nextRoundAt: 0,
        roundOver: false,
        votes: {}
    };

    for (let i = 0; i < BOTS_PER_SERVER; i++) {
        const botId = `BOT_${id}_${i}`;
        const pt = safeSpawnPoint(r.barriers, 110);
        r.players[botId] = {
            id: botId,
            name: BOT_NAMES[i % BOT_NAMES.length],
            isBot: true,
            x: pt.x,
            y: pt.y,
            angle: Math.random() * Math.PI * 2,
            length: 22,
            body: [],
            color: `hsl(${(i * 68 + 20) % 360}, 92%, 58%)`,
            score: 0,
            kills: 0,
            alive: true
        };
    }

    rooms[id] = r;
    return r;
}

createRoom('PUBLIC-1', false, 'Global Arena #1', 'Canada', 0);

function getPublicRooms() {
    return Object.values(rooms)
        .filter(r => !r.isPrivate)
        .map(r => ({
            id: r.id,
            title: r.title,
            country: r.country,
            mapId: r.mapId,
            mapName: r.mapName,
            mapTheme: r.mapTheme,
            mapBg: r.mapBg,
            mapAccent: r.mapAccent,
            mapHazard: r.mapHazard,
            barriers: r.barriers,
            humans: Object.values(r.players).filter(p => !p.isBot).length,
            bots: Object.values(r.players).filter(p => p.isBot).length,
            maxHumans: MAX_HUMANS
        }));
}

function getRoomLeaderboard(r) {
    return Object.values(r.players)
        .map(p => ({ id: p.id, name: p.name, score: p.score, kills: p.kills || 0, isBot: p.isBot }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
}

async function detectCountry(socket) {
    try {
        const hdr = socket.handshake.headers['cf-ipcountry'] || socket.handshake.headers['x-country-code'];
        if (hdr && hdr !== 'XX') return String(hdr).toUpperCase();
        const rawIp = (socket.handshake.headers['x-forwarded-for'] || socket.handshake.address || '').split(',')[0].trim();
        if (!rawIp || rawIp === '::1' || rawIp.startsWith('127.')) return 'Canada';
        const res = await fetch('https://ipapi.co/' + rawIp + '/country_name/');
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
        // Rotate servers every 2 hours to prevent memory/socket outages
        if (now - r.createdAt >= TWO_HOURS_MS) {
            const oldId = r.id, oldTitle = r.title, oldCountry = r.country, isPriv = r.isPrivate;
            io.to(oldId).emit('serverRotating', { msg: 'Scheduled 2-hour server refresh!' });
            delete rooms[oldId];
            if (!isPriv) createRoom(oldId, false, oldTitle, oldCountry, Math.floor(Math.random() * MAPS.length));
            io.emit('roomsUpdate', getPublicRooms());
            return;
        }

        // Clean up empty extra servers (1 bot stays active on PUBLIC-1)
        const humans = Object.values(r.players).filter(p => !p.isBot);
        if (r.id !== 'PUBLIC-1' && humans.length === 0 && now - r.createdAt > 90000) {
            delete rooms[r.id];
            io.emit('roomsUpdate', getPublicRooms());
            return;
        }

        // Round timer expired -> FREEZE everyone & start next-round countdown + random bot votes
        if (!r.roundOver && now >= r.roundEndsAt) {
            r.roundOver = true;
            r.nextRoundAt = now + NEXT_ROUND_MS;
            r.votes = {};
            Object.values(r.players).forEach(p => {
                if (p.isBot) r.votes[p.id] = MAPS[Math.floor(Math.random() * MAPS.length)].id;
            });
            io.to(r.id).emit('roundEnded', {
                leaderboard: getRoomLeaderboard(r),
                nextRoundAt: r.nextRoundAt,
                maps: MAPS,
                votes: r.votes
            });
            return;
        }

        // Intermission freeze & countdown
        if (r.roundOver) {
            if (now >= r.nextRoundAt) {
                const counts = {};
                MAPS.forEach(m => counts[m.id] = 0);
                Object.values(r.votes).forEach(mId => { if (counts[mId] !== undefined) counts[mId]++; });
                let bestIdx = 0, maxV = -1;
                MAPS.forEach((m, idx) => { if (counts[m.id] > maxV) { maxV = counts[m.id]; bestIdx = idx; } });

                const nextMap = MAPS[bestIdx];
                r.mapId = nextMap.id;
                r.mapName = nextMap.name;
                r.mapTheme = nextMap.theme;
                r.mapBg = nextMap.bg;
                r.mapAccent = nextMap.accent;
                r.mapHazard = nextMap.hazard;
                r.barriers = nextMap.barriers;
                r.roundOver = false;
                r.roundEndsAt = now + ROUND_MS;
                r.food = generateFood(r.barriers, 200);

                Object.values(r.players).forEach(p => {
                    const pt = safeSpawnPoint(r.barriers, 110);
                    p.score = 0; p.kills = 0; p.length = 22; p.alive = true; p.body = [];
                    p.x = pt.x; p.y = pt.y;
                });

                io.to(r.id).emit('roundStarted', {
                    mapId: r.mapId, mapName: r.mapName, mapTheme: r.mapTheme,
                    mapBg: r.mapBg, mapAccent: r.mapAccent, mapHazard: r.mapHazard,
                    barriers: r.barriers, food: r.food, players: r.players, roundEndsAt: r.roundEndsAt
                });
                io.emit('roomsUpdate', getPublicRooms());
            } else {
                io.to(r.id).emit('intermissionTick', {
                    nextRoundInMs: Math.max(0, r.nextRoundAt - now),
                    votes: r.votes
                });
            }
            return;
        }

        // Smart Bot Movement (Never enters kill barriers, respawns if killed)
        const activeBots = Object.values(r.players).filter(p => p.isBot);
        activeBots.forEach((b, idx) => {
            if (!b.alive) {
                const pt = safeSpawnPoint(r.barriers, 110);
                b.x = pt.x; b.y = pt.y; b.length = 22; b.body = []; b.alive = true;
            }
            // Keep 1 anchor bot always patrolling even when lobby is empty, and all 5 when active
            if (humans.length === 0 && idx > 0) return;

            const lookAhead = 72;
            const lx = b.x + Math.cos(b.angle) * lookAhead;
            const ly = b.y + Math.sin(b.angle) * lookAhead;
            if (isNearBarrier(lx, ly, r.barriers, 42)) {
                for (let t = 0; t < 16; t++) {
                    const tryAng = b.angle + (t % 2 === 0 ? 1 : -1) * (0.45 + t * 0.22);
                    if (!isNearBarrier(b.x + Math.cos(tryAng) * lookAhead, b.y + Math.sin(tryAng) * lookAhead, r.barriers, 42)) {
                        b.angle = tryAng;
                        break;
                    }
                }
            } else if (Math.random() < 0.08) {
                b.angle += (Math.random() - 0.5) * 0.95;
            }

            const speed = 4.1;
            const nx = b.x + Math.cos(b.angle) * speed;
            const ny = b.y + Math.sin(b.angle) * speed;
            if (!isNearBarrier(nx, ny, r.barriers, 22)) {
                b.x = nx; b.y = ny;
                b.body.unshift({ x: b.x, y: b.y });
                while (b.body.length > b.length) b.body.pop();
            } else {
                b.angle += Math.PI * 0.8;
            }

            for (const f of r.food) {
                if (Math.hypot(b.x - f.x, b.y - f.y) < 20) {
                    b.score += f.value;
                    b.length = Math.min(200, b.length + 2);
                    const pt = safeSpawnPoint(r.barriers, 95);
                    f.x = pt.x; f.y = pt.y;
                    io.to(r.id).emit('foodUpdated', f);
                    break;
                }
            }
        });

        io.to(r.id).emit('stateTick', {
            players: r.players,
            leaderboard: getRoomLeaderboard(r),
            timeLeftMs: Math.max(0, r.roundEndsAt - now),
            roundOver: r.roundOver
        });
    });
}, 50);
io.on('connection', async (socket) => {
    let curRoom = null;
    const clientCountry = await detectCountry(socket);

    socket.on('pingCheck', cb => { if (typeof cb === 'function') cb(); });
    socket.emit('homeData', { publicRooms: getPublicRooms(), maps: MAPS, clientCountry });

    // 12-Character Account Transfer Code Generation & Loading
    socket.on('generateTransferCode', ({ stats, currentCode }, cb) => {
        if (currentCode && transferProfiles[currentCode]) delete transferProfiles[currentCode];
        let code = gen12Code();
        while (transferProfiles[code]) code = gen12Code();
        transferProfiles[code] = {
            name: String(stats?.name || 'Player').slice(0, 16),
            bestScore: Number(stats?.bestScore || 0),
            totalKills: Number(stats?.totalKills || 0),
            wins: Number(stats?.wins || 0),
            updatedAt: Date.now()
        };
        cb?.({ ok: true, code });
    });

    socket.on('loadTransferCode', ({ code }, cb) => {
        const clean = String(code || '').trim().toUpperCase();
        if (clean.length !== 12 || !transferProfiles[clean]) {
            return cb?.({ ok: false, error: 'Invalid or expired 12-character code!' });
        }
        cb?.({ ok: true, stats: transferProfiles[clean], code: clean });
    });

    // High-ping auto-server in same IP country
    socket.on('highPingAutoServer', (_, cb) => {
        const existing = Object.values(rooms).find(r =>
            !r.isPrivate && r.country === clientCountry &&
            Object.values(r.players).filter(p => !p.isBot).length < MAX_HUMANS
        );
        if (existing) return cb?.({ ok: true, roomId: existing.id, country: existing.country, created: false });
        const id = `PUB-${clientCountry.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
        createRoom(id, false, `${clientCountry} Low-Ping Arena`, clientCountry, Math.floor(Math.random() * MAPS.length));
        io.emit('roomsUpdate', getPublicRooms());
        cb?.({ ok: true, roomId: id, country: clientCountry, created: true });
    });

    socket.on('createRoom', ({ name, isPrivate, title, mapId }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a nickname first!' });
        const id = isPrivate ? gen12Code() : `PUB-${gen12Code().slice(0, 6)}`;
        const mIdx = Math.max(0, MAPS.findIndex(m => m.id === mapId));
        createRoom(id, isPrivate, String(title || `${clean}'s Arena`).slice(0, 24), clientCountry, mIdx);
        io.emit('roomsUpdate', getPublicRooms());
        cb({ ok: true, roomId: id });
    });

    socket.on('joinRoom', ({ roomId, name }, cb) => {
        const clean = String(name || '').trim().slice(0, 16);
        if (!clean) return cb({ ok: false, error: 'Enter a nickname first!' });
        let r = null;
        if (roomId === 'RANDOM') {
            const avail = Object.values(rooms).filter(x =>
                !x.isPrivate && Object.values(x.players).filter(p => !p.isBot).length < MAX_HUMANS
            );
            r = avail[Math.floor(Math.random() * avail.length)] || rooms['PUBLIC-1'] || createRoom('PUBLIC-1');
        } else {
            const id = String(roomId || 'PUBLIC-1').trim().toUpperCase();
            r = rooms[id] || (id === 'PUBLIC-1' ? createRoom('PUBLIC-1') : null);
        }
        if (!r) return cb({ ok: false, error: 'Server / Room ID not found!' });
        if (Object.values(r.players).filter(p => !p.isBot).length >= MAX_HUMANS) {
            return cb({ ok: false, error: 'Server is full (30/30 players)!' });
        }
        if (Object.values(r.players).some(p => p.id !== socket.id && p.name.toLowerCase() === clean.toLowerCase())) {
            return cb({ ok: false, error: 'Nickname already in use on this server!' });
        }

        if (curRoom) socket.leave(curRoom);
        curRoom = r.id;
        socket.join(r.id);

        const pt = safeSpawnPoint(r.barriers, 110);
        r.players[socket.id] = {
            id: socket.id,
            name: clean,
            isBot: false,
            x: pt.x,
            y: pt.y,
            angle: 0,
            length: 22,
            body: [],
            color: `hsl(${Math.floor(Math.random() * 360)}, 95%, 58%)`,
            score: 0,
            kills: 0,
            alive: true,
            canRespawnAt: 0
        };
        io.emit('roomsUpdate', getPublicRooms());
        cb({
            ok: true,
            roomId: r.id,
            isPrivate: r.isPrivate,
            country: r.country,
            mapId: r.mapId,
            mapName: r.mapName,
            mapTheme: r.mapTheme,
            mapBg: r.mapBg,
            mapAccent: r.mapAccent,
            mapHazard: r.mapHazard,
            maps: MAPS,
            world: { w: WORLD_W, h: WORLD_H },
            barriers: r.barriers,
            food: r.food,
            player: r.players[socket.id],
            roundOver: r.roundOver
        });
    });

    socket.on('voteMap', mapId => {
        const r = curRoom && rooms[curRoom];
        if (!r || !r.roundOver) return;
        if (MAPS.some(m => m.id === mapId)) r.votes[socket.id] = mapId;
    });

    socket.on('playerMove', d => {
        const r = curRoom && rooms[curRoom], p = r?.players[socket.id];
        // Freeze movement completely when roundOver is true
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
        const pt = safeSpawnPoint(r.barriers, 95);
        f.x = pt.x; f.y = pt.y;
        io.to(r.id).emit('foodUpdated', f);
    });

    socket.on('playerDied', ({ killerId }) => {
        const r = curRoom && rooms[curRoom], v = r?.players[socket.id];
        if (!v || !v.alive) return;
        v.alive = false;
        v.body = [];
        v.canRespawnAt = Date.now() + 5000;
        const k = killerId && r.players[killerId];
        if (k && killerId !== socket.id) {
            k.kills = (k.kills || 0) + 1;
            k.score += 50;
            io.to(r.id).emit('killFeed', { killer: k.name });
        }
        // Server chooses a random live snake to spectate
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
        const pt = safeSpawnPoint(r.barriers, 110);
        p.x = pt.x; p.y = pt.y;
        p.score = 0; p.length = 22; p.alive = true; p.body = [];
    });

    socket.on('disconnect', () => {
        if (curRoom && rooms[curRoom]) {
            delete rooms[curRoom].players[socket.id];
            io.emit('roomsUpdate', getPublicRooms());
        }
    });
});

http.listen(process.env.PORT || 3000, () => console.log('Neon Serpent Server Live'));
