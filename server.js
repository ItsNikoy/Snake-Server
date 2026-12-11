const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'snake_accounts.json');

const MAX_PUBLIC_HUMANS = 50;
const MAX_PRIVATE_HUMANS = 50;
const WORLD_RADIUS = 2400;
const INITIAL_SEGMENTS = 14;
const BOT_COUNT_PUBLIC = 16;
const BOT_COUNT_PRIVATE = 4;

app.use(express.static(__dirname));

// --- Persistent Registry (saved to disk; use an external DB on Render if resets wipe disk) ---
const nameRegistry = new Map(); // lowerName -> record
const rooms = new Map();        // roomId -> room
const parties = new Map();      // partyId -> { id, hostSocketId, name, members: Set<string> }
const socketByName = new Map(); // lowerName -> socketId

let saveTimer = null;
function scheduleSaveData() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const serialized = [];
      for (const [key, val] of nameRegistry.entries()) {
        serialized.push([
          key,
          {
            name: val.name,
            ownerSessionId: val.ownerSessionId,
            bestScore: val.bestScore || 0,
            allTimeKills: val.allTimeKills || 0,
            allTimeFood: val.allTimeFood || 0,
            roundWins: val.roundWins || 0,
            colors: Array.isArray(val.colors) ? val.colors : ['#00f3ff', '#0066ff'],
            claimedAt: val.claimedAt || Date.now(),
            lastActive: val.lastActive || Date.now()
          }
        ]);
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify({ players: serialized }, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed saving registry:', err.message);
    }
  }, 400);
}

function loadSavedData() {
  if (!fs.existsSync(DATA_FILE)) return;
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (Array.isArray(raw.players)) {
      for (const [key, rec] of raw.players) {
        if (key && rec && rec.name) {
          nameRegistry.set(key, {
            name: rec.name,
            ownerSessionId: rec.ownerSessionId || '',
            bestScore: rec.bestScore || 0,
            allTimeKills: rec.allTimeKills || 0,
            allTimeFood: rec.allTimeFood || 0,
            roundWins: rec.roundWins || 0,
            colors: Array.isArray(rec.colors) && rec.colors.length ? rec.colors : ['#00f3ff', '#0066ff'],
            claimedAt: rec.claimedAt || Date.now(),
            lastActive: rec.lastActive || Date.now()
          });
        }
      }
    }
  } catch (err) {
    console.error('Failed loading registry:', err.message);
  }
}

loadSavedData();

function sanitizeName(raw) {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\- ]/g, '')
    .slice(0, 16)
    .trim();
}

function createFoodItem(id, x, y, value = 10, color) {
  const palette = ['#00f3ff', '#ff007f', '#ffe600', '#00ff88', '#b967ff', '#ff7b00'];
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.sqrt(Math.random()) * (WORLD_RADIUS - 120);
  return {
    id,
    x: typeof x === 'number' ? x : Math.cos(angle) * dist,
    y: typeof y === 'number' ? y : Math.sin(angle) * dist,
    value,
    color: color || palette[id % palette.length]
  };
}

function createSnakeEntity(id, name, isBot, colors, isSpectator = false) {
  const angle = Math.random() * Math.PI * 2;
  const spawnR = Math.random() * (WORLD_RADIUS * 0.55);
  const startX = Math.cos(angle) * spawnR;
  const startY = Math.sin(angle) * spawnR;
  const dir = Math.random() * Math.PI * 2;
  const segments = [];
  for (let i = 0; i < INITIAL_SEGMENTS; i++) {
    segments.push({
      x: startX - Math.cos(dir) * i * 8,
      y: startY - Math.sin(dir) * i * 8
    });
  }
  return {
    id,
    name,
    isBot,
    isSpectator,
    alive: !isSpectator,
    x: startX,
    y: startY,
    angle: dir,
    targetAngle: dir,
    speed: 3.2,
    boosting: false,
    score: 0,
    kills: 0,
    wins: 0,
    foodEaten: 0,
    colors: Array.isArray(colors) && colors.length ? colors : ['#00f3ff', '#0066ff'],
    segments,
    botTurnTimer: 0
  };
}

function createRoom(id, name, mode = 'public', hostSocketId = null, hostName = 'Public Lobby') {
  const isPrivate = mode === 'private';
  const botTarget = isPrivate ? BOT_COUNT_PRIVATE : BOT_COUNT_PUBLIC;
  const food = [];
  for (let i = 1; i <= 260; i++) {
    food.push(createFoodItem(i));
  }
  const snakes = new Map();
  for (let b = 1; b <= botTarget; b++) {
    const botId = `bot_${id}_${b}`;
    snakes.set(botId, createSnakeEntity(botId, `Bot_${b}`, true, ['#7c8aa6', '#4a5568'], false));
  }
  const room = {
    id,
    name,
    mode: isPrivate ? 'private' : 'public',
    hostSocketId: isPrivate ? hostSocketId : null,
    hostName: isPrivate ? hostName : 'Public Server',
    maxHumans: isPrivate ? MAX_PRIVATE_HUMANS : MAX_PUBLIC_HUMANS,
    botTarget,
    nextFoodId: 261,
    food,
    snakes,
    createdAt: Date.now()
  };
  rooms.set(id, room);
  return room;
}

// Ensure default public lobby exists
createRoom('public-1', 'Public Arena #1', 'public', null, 'Public Server');

function getHumanCount(room) {
  let count = 0;
  for (const s of room.snakes.values()) {
    if (!s.isBot && !s.isSpectator) count++;
  }
  return count;
}

function getBotCount(room) {
  let count = 0;
  for (const s of room.snakes.values()) {
    if (s.isBot && s.alive) count++;
  }
  return count;
}

function listRoomsPayload() {
  const list = [];
  for (const r of rooms.values()) {
    list.push({
      id: r.id,
      name: r.name,
      mode: r.mode,
      hostName: r.hostName,
      humans: getHumanCount(r),
      maxHumans: r.maxHumans
    });
  }
  return list;
}

function listPartiesPayload() {
  const list = [];
  for (const p of parties.values()) {
    const hostSock = io.sockets.sockets.get(p.hostSocketId);
    list.push({
      id: p.id,
      name: p.name,
      hostName: hostSock?.data?.displayName || 'Host',
      memberCount: p.members.size
    });
  }
  return list;
}

function broadcastParties() {
  io.emit('parties_update', listPartiesPayload());
}

function leaveCurrentParty(socket) {
  const pid = socket.data.partyId;
  if (!pid) return;
  const party = parties.get(pid);
  socket.data.partyId = null;
  if (!party) return;

  party.members.delete(socket.id);
  socket.leave(`party:${pid}`);

  for (const memberId of party.members) {
    io.to(memberId).emit('vc_peer_left', { socketId: socket.id });
  }

  if (party.members.size === 0) {
    parties.delete(pid);
  } else if (party.hostSocketId === socket.id) {
    party.hostSocketId = [...party.members][0];
  }
  broadcastParties();
}

function resolveDisplayName(socket, requestedRaw) {
  const clean = sanitizeName(requestedRaw);
  const sessionId = socket.data.sessionId;

  if (!clean) {
    return {
      displayName: 'Player#1234',
      savedName: null,
      isSavedOwner: false,
      notice: null
    };
  }

  const key = clean.toLowerCase();
  const entry = nameRegistry.get(key);

  // If this name is already saved in the registry
  if (entry) {
    if (entry.ownerSessionId === sessionId) {
      socket.data.savedName = entry.name;
      socketByName.set(key, socket.id);
      return {
        displayName: entry.name,
        savedName: entry.name,
        isSavedOwner: true,
        notice: null
      };
    }
    // Unverified/unsaved user typed a saved name (e.g., "Nikoy"): do NOT treat them as that saved player; use #1234
    return {
      displayName: `${clean}#1234`,
      savedName: socket.data.savedName || null,
      isSavedOwner: false,
      notice: `"${entry.name}" is a saved name. Using ${clean}#1234 until you save an available name.`
    };
  }

  // Name is not saved yet: if user already has their own saved name, keep it; otherwise assign #1234 until they press Save
  if (socket.data.savedName && socket.data.savedName.toLowerCase() === key) {
    return {
      displayName: socket.data.savedName,
      savedName: socket.data.savedName,
      isSavedOwner: true,
      notice: null
    };
  }

  return {
    displayName: `${clean}#1234`,
    savedName: socket.data.savedName || null,
    isSavedOwner: false,
    notice: `Press Save to claim "${clean}" permanently; unsaved names use #1234.`
  };
}

io.on('connection', (socket) => {
  socket.data.sessionId = crypto.randomBytes(12).toString('hex');
  socket.data.savedName = null;
  socket.data.displayName = 'Player#1234';
  socket.data.roomId = null;
  socket.data.partyId = null;
  socket.data.colors = ['#00f3ff', '#0066ff'];

  socket.emit('init_session', {
    sessionId: socket.data.sessionId,
    rooms: listRoomsPayload(),
    parties: listPartiesPayload()
  });

  // 1. Save a unique name on the server (press Save first)
  socket.on('save_unique_name', ({ name, colors } = {}) => {
    const clean = sanitizeName(name);
    if (!clean || clean.length < 2) {
      socket.emit('save_name_result', {
        ok: false,
        message: 'Enter a valid name (2-16 characters) before pressing Save.'
      });
      return;
    }

    const key = clean.toLowerCase();
    const existing = nameRegistry.get(key);

    if (existing && existing.ownerSessionId && existing.ownerSessionId !== socket.data.sessionId) {
      socket.emit('save_name_result', {
        ok: false,
        name: clean,
        fallbackName: `${clean}#1234`,
        message: 'Name is taken'
      });
      return;
    }

    // Release previous saved name owned by this session if switching names
    if (socket.data.savedName && socket.data.savedName.toLowerCase() !== key) {
      const prevKey = socket.data.savedName.toLowerCase();
      const prevRec = nameRegistry.get(prevKey);
      if (prevRec && prevRec.ownerSessionId === socket.data.sessionId) {
        nameRegistry.delete(prevKey);
        socketByName.delete(prevKey);
      }
    }

    const now = Date.now();
    const validColors = Array.isArray(colors) && colors.length ? colors.slice(0, 7) : socket.data.colors;

    nameRegistry.set(key, {
      ...(existing || {
        bestScore: 0,
        allTimeKills: 0,
        allTimeFood: 0,
        roundWins: 0,
        claimedAt: now
      }),
      name: clean,
      ownerSessionId: socket.data.sessionId,
      colors: validColors,
      lastActive: now
    });

    socket.data.savedName = clean;
    socket.data.displayName = clean;
    socket.data.colors = validColors;
    socketByName.set(key, socket.id);

    // Update snake name if already in a room
    const room = rooms.get(socket.data.roomId);
    const snake = room?.snakes.get(socket.id);
    if (snake) {
      snake.name = clean;
      snake.colors = validColors;
    }

    scheduleSaveData();
    socket.emit('save_name_result', {
      ok: true,
      name: clean,
      message: `Saved "${clean}" to server.`
    });
  });

  // 2. Lookup player stats by exact unique name
  socket.on('lookup_player_stats', ({ name } = {}) => {
    const clean = sanitizeName(name);
    if (!clean) {
      socket.emit('player_stats_result', { found: false, message: 'Enter a unique name to look up.' });
      return;
    }
    const rec = nameRegistry.get(clean.toLowerCase());
    if (!rec) {
      socket.emit('player_stats_result', {
        found: false,
        name: clean,
        message: `No saved stats found for "${clean}".`
      });
      return;
    }
    socket.emit('player_stats_result', {
      found: true,
      name: rec.name,
      wins: rec.roundWins || 0,
      bestScore: rec.bestScore || 0,
      kills: rec.allTimeKills || 0,
      food: rec.allTimeFood || 0,
      online: socketByName.has(clean.toLowerCase())
    });
  });

  // 3. Join Public Server, Private Server, or TV Spectator
  socket.on('join_game', ({ nickname, roomId, mode = 'public', privateRoomName, spectate = false, colors } = {}) => {
    if (Array.isArray(colors) && colors.length) {
      socket.data.colors = colors.slice(0, 7);
    }

    const resolved = resolveDisplayName(socket, nickname);
    socket.data.displayName = resolved.displayName;
    if (resolved.notice) {
      socket.emit('system_notice', { text: resolved.notice });
    }

    let targetRoom = null;
    if (mode === 'private') {
      if (roomId && rooms.has(roomId)) {
        targetRoom = rooms.get(roomId);
      } else {
        const newId = `priv_${crypto.randomBytes(4).toString('hex')}`;
        const pName = sanitizeName(privateRoomName) || `${resolved.displayName}'s Private Server`;
        targetRoom = createRoom(newId, pName, 'private', socket.id, resolved.displayName);
      }
    } else {
      targetRoom = (roomId && rooms.get(roomId)) || rooms.get('public-1');
    }

    // TV Spectator rule on online private servers: requires at least 2 bots or 1 player
    if (spectate && targetRoom.mode === 'private') {
      if (getBotCount(targetRoom) < 2 && getHumanCount(targetRoom) < 1) {
        socket.emit('join_error', {
          message: 'TV Spectator on online private servers requires at least 2 bots or 1 player.'
        });
        return;
      }
    }

    if (!spectate && getHumanCount(targetRoom) >= targetRoom.maxHumans) {
      socket.emit('join_error', {
        message: `Server is full (${targetRoom.maxHumans}/${targetRoom.maxHumans} players).`
      });
      return;
    }

    // Leave previous room if any
    if (socket.data.roomId && rooms.has(socket.data.roomId)) {
      const prevRoom = rooms.get(socket.data.roomId);
      prevRoom.snakes.delete(socket.id);
      socket.leave(prevRoom.id);
    }

    socket.data.roomId = targetRoom.id;
    socket.join(targetRoom.id);

    const snake = createSnakeEntity(
      socket.id,
      socket.data.displayName,
      false,
      socket.data.colors,
      Boolean(spectate)
    );
    targetRoom.snakes.set(socket.id, snake);

    socket.emit('joined_room', {
      playerId: socket.id,
      displayName: socket.data.displayName,
      savedName: socket.data.savedName,
      room: {
        id: targetRoom.id,
        name: targetRoom.name,
        mode: targetRoom.mode,
        hostName: targetRoom.hostName,
        maxHumans: targetRoom.maxHumans,
        worldRadius: WORLD_RADIUS
      },
      spectate: Boolean(spectate)
    });

    io.emit('rooms_update', listRoomsPayload());
  });

  // 4. Steering & Boost
  socket.on('steer', ({ angle, boosting } = {}) => {
    const room = rooms.get(socket.data.roomId);
    const snake = room?.snakes.get(socket.id);
    if (!snake || !snake.alive || snake.isSpectator) return;
    if (typeof angle === 'number' && Number.isFinite(angle)) {
      snake.targetAngle = angle;
    }
    snake.boosting = Boolean(boosting) && snake.score >= 10;
  });

  // 5. Chat: Public room chat, @User [msg], and @User VC
  socket.on('send_chat', ({ text } = {}) => {
    const sender = socket.data.displayName || 'Player#1234';
    const raw = String(text || '').trim().slice(0, 220);
    if (!raw) return;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // @User VC -> trigger VC invite/call
    const vcMatch = raw.match(/^@(\S+)\s+VC$/i);
    if (vcMatch) {
      const targetKey = sanitizeName(vcMatch[1]).toLowerCase();
      const targetSocketId = socketByName.get(targetKey);
      if (!targetSocketId) {
        socket.emit('chat_message', {
          privateMsg: true,
          from: 'SYSTEM',
          text: `@${vcMatch[1]} is not currently online for VC.`,
          time
        });
        return;
      }
      io.to(targetSocketId).emit('vc_call_invite', {
        from: sender,
        fromSocketId: socket.id,
        partyId: socket.data.partyId || null
      });
      socket.emit('chat_message', {
        privateMsg: true,
        from: sender,
        to: vcMatch[1],
        text: `Sent VC call request to @${vcMatch[1]}.`,
        time
      });
      return;
    }

    // @User [message] -> direct message
    const dmMatch = raw.match(/^@(\S+)\s+([\s\S]+)$/);
    if (dmMatch) {
      const targetKey = sanitizeName(dmMatch[1]).toLowerCase();
      const body = dmMatch[2].trim();
      const targetSocketId = socketByName.get(targetKey);
      const payload = {
        privateMsg: true,
        from: sender,
        to: dmMatch[1],
        text: body,
        time
      };
      socket.emit('chat_message', payload);
      if (targetSocketId && targetSocketId !== socket.id) {
        io.to(targetSocketId).emit('chat_message', payload);
      } else if (!targetSocketId) {
        socket.emit('chat_message', {
          privateMsg: true,
          from: 'SYSTEM',
          text: `Could not reach @${dmMatch[1]} (offline).`,
          time
        });
      }
      return;
    }

    const room = rooms.get(socket.data.roomId);
    if (room) {
      io.to(room.id).emit('chat_message', {
        privateMsg: false,
        from: sender,
        text: raw,
        time
      });
    }
  });

  // 6. Party & WebRTC Voice Chat (VC) Signaling
  socket.on('create_party', ({ partyName } = {}) => {
    leaveCurrentParty(socket);
    const partyId = `party_${crypto.randomBytes(4).toString('hex')}`;
    const party = {
      id: partyId,
      name: sanitizeName(partyName) || `${socket.data.displayName}'s Party`,
      hostSocketId: socket.id,
      members: new Set([socket.id])
    };
    parties.set(partyId, party);
    socket.data.partyId = partyId;
    socket.join(`party:${partyId}`);
    socket.emit('party_joined', { partyId, name: party.name, peers: [] });
    broadcastParties();
  });

  socket.on('join_party', ({ partyId } = {}) => {
    const party = parties.get(partyId);
    if (!party) {
      socket.emit('system_notice', { text: 'Party no longer exists.' });
      return;
    }
    leaveCurrentParty(socket);
    const existingPeers = [...party.members];
    party.members.add(socket.id);
    socket.data.partyId = partyId;
    socket.join(`party:${partyId}`);
    socket.emit('party_joined', { partyId, name: party.name, peers: existingPeers });
    for (const peerId of existingPeers) {
      io.to(peerId).emit('vc_peer_joined', { socketId: socket.id, name: socket.data.displayName });
    }
    broadcastParties();
  });

  socket.on('leave_party', () => {
    leaveCurrentParty(socket);
    socket.emit('party_left');
  });

  socket.on('vc_signal', ({ to, signal } = {}) => {
    if (!to || !signal) return;
    io.to(to).emit('vc_signal', { from: socket.id, signal });
  });

  // 7. Disconnect cleanup
  socket.on('disconnect', () => {
    leaveCurrentParty(socket);
    if (socket.data.savedName) {
      const k = socket.data.savedName.toLowerCase();
      if (socketByName.get(k) === socket.id) {
        socketByName.delete(k);
      }
    }
    if (socket.data.roomId && rooms.has(socket.data.roomId)) {
      const room = rooms.get(socket.data.roomId);
      room.snakes.delete(socket.id);
      if (room.mode === 'private' && getHumanCount(room) === 0) {
        rooms.delete(room.id);
      }
      io.emit('rooms_update', listRoomsPayload());
    }
  });
});

// --- Game Simulation Loop (30 FPS) ---
function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function recordPlayerProgress(snake, ateFood = 0, killed = false, wonRound = false) {
  if (snake.isBot || snake.isSpectator) return;
  const baseKey = snake.name.replace(/#1234$/, '').toLowerCase();
  const rec = nameRegistry.get(baseKey);
  if (!rec) return;
  rec.foodEaten = (rec.foodEaten || 0) + ateFood;
  rec.allTimeFood = (rec.allTimeFood || 0) + ateFood;
  if (killed) rec.allTimeKills = (rec.allTimeKills || 0) + 1;
  if (wonRound) {
    rec.roundWins = (rec.roundWins || 0) + 1;
    snake.wins = rec.roundWins;
  }
  if (snake.score > (rec.bestScore || 0)) {
    rec.bestScore = snake.score;
  }
  rec.lastActive = Date.now();
  scheduleSaveData();
}

setInterval(() => {
  for (const room of rooms.values()) {
    // Maintain food
    while (room.food.length < 240) {
      room.food.push(createFoodItem(room.nextFoodId++));
    }

    // Maintain bots
    let currentBots = 0;
    for (const s of room.snakes.values()) {
      if (s.isBot && s.alive) currentBots++;
    }
    for (let i = currentBots; i < room.botTarget; i++) {
      const botId = `bot_${room.id}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
      room.snakes.set(botId, createSnakeEntity(botId, `Bot_${i + 1}`, true, ['#7c8aa6', '#4a5568'], false));
    }

    const activeSnakes = [...room.snakes.values()].filter((s) => s.alive && !s.isSpectator);

    for (const snake of activeSnakes) {
      if (snake.isBot) {
        snake.botTurnTimer--;
        if (snake.botTurnTimer <= 0) {
          snake.botTurnTimer = 20 + Math.floor(Math.random() * 40);
          snake.targetAngle += (Math.random() - 0.5) * 1.4;
        }
        const distFromCenter = Math.hypot(snake.x, snake.y);
        if (distFromCenter > WORLD_RADIUS - 220) {
          snake.targetAngle = Math.atan2(-snake.y, -snake.x);
        }
      }

      const diff = normalizeAngle(snake.targetAngle - snake.angle);
      snake.angle = normalizeAngle(snake.angle + Math.sign(diff) * Math.min(Math.abs(diff), 0.12));

      const moveSpeed = snake.boosting && snake.score >= 10 ? 5.4 : 3.2;
      if (snake.boosting && snake.score >= 10) {
        snake.score = Math.max(0, snake.score - 0.25);
      }

      snake.x += Math.cos(snake.angle) * moveSpeed;
      snake.y += Math.sin(snake.angle) * moveSpeed;

      // Arena boundary check
      if (Math.hypot(snake.x, snake.y) > WORLD_RADIUS) {
        snake.alive = false;
        for (let i = 0; i < snake.segments.length; i += 2) {
          room.food.push(createFoodItem(room.nextFoodId++, snake.segments[i].x, snake.segments[i].y, 8, snake.colors[0]));
        }
        continue;
      }

      // Move body segments
      snake.segments.unshift({ x: snake.x, y: snake.y });
      const desiredLen = INITIAL_SEGMENTS + Math.floor(snake.score / 12);
      while (snake.segments.length > desiredLen) {
        snake.segments.pop();
      }

      // Eat food
      for (let i = room.food.length - 1; i >= 0; i--) {
        const f = room.food[i];
        if (Math.hypot(snake.x - f.x, snake.y - f.y) < 22) {
          snake.score += f.value;
          snake.foodEaten++;
          room.food.splice(i, 1);
          recordPlayerProgress(snake, 1, false, false);
        }
      }

      // Award a round win milestone every 250 points
      const earnedWins = Math.floor(snake.score / 250);
      if (earnedWins > snake.wins) {
        snake.wins = earnedWins;
        recordPlayerProgress(snake, 0, false, true);
      }
    }

    // Head-to-body collisions
    for (const sA of activeSnakes) {
      if (!sA.alive) continue;
      for (const sB of activeSnakes) {
        if (sA.id === sB.id || !sB.alive) continue;
        for (let i = 3; i < sB.segments.length; i++) {
          const seg = sB.segments[i];
          if (Math.hypot(sA.x - seg.x, sA.y - seg.y) < 15) {
            sA.alive = false;
            sB.kills++;
            recordPlayerProgress(sB, 0, true, false);
            for (let k = 0; k < sA.segments.length; k += 2) {
              room.food.push(createFoodItem(room.nextFoodId++, sA.segments[k].x, sA.segments[k].y, 10, sA.colors[0]));
            }
            break;
          }
        }
        if (!sA.alive) break;
      }
    }

    // Build snapshot for room
    const leaderboard = [...room.snakes.values()]
      .filter((s) => !s.isSpectator)
      .sort((a, b) => (b.wins || 0) - (a.wins || 0) || b.score - a.score)
      .slice(0, 10)
      .map((s) => ({
        id: s.id,
        name: s.name,
        wins: s.wins || 0
      }));

    const snapshotSnakes = [...room.snakes.values()]
      .filter((s) => s.alive && !s.isSpectator)
      .map((s) => ({
        id: s.id,
        name: s.name,
        x: s.x,
        y: s.y,
        angle: s.angle,
        score: s.score,
        wins: s.wins || 0,
        colors: s.colors,
        segments: s.segments
      }));

    io.to(room.id).emit('game_tick', {
      snakes: snapshotSnakes,
      food: room.food,
      leaderboard
    });
  }
}, 1000 / 30);

server.listen(PORT, () => {
  console.log(`Snake server running on port ${PORT}`);
});
