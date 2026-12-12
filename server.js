const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingInterval: 5000,
  pingTimeout: 10000
});

app.use(express.static(__dirname));
app.get('/health', (req, res) => res.status(200).json({ status: 'ok', time: Date.now() }));

const ARENA_SIZE = 3200;
const TICK_RATE = 30;
const DT = 1 / TICK_RATE;
const BROADCAST_RATE = 20;
const ROUND_DURATION = 300;
const VOTING_DURATION = 15;
const RESPAWN_COOLDOWN = 5;
const MAX_PUBLIC_HUMANS = 100;
const DEFAULT_PUBLIC_BOTS = 5;
const FOOD_TARGET = 280;
const DATA_FILE = path.join(__dirname, 'snake_accounts.json');
const RAINBOW = ['#ff0000', '#ff7f00', '#ffe66d', '#00ff9d', '#00e5ff', '#4d79ff', '#b829ff'];

const MAPS = [
  {
    id: 'cyber_laser',
    name: 'Cyber Laser Core',
    barrierColor: '#ff2a75',
    barriers: [
      { x: 850, y: 700, w: 420, h: 36 },
      { x: 1930, y: 700, w: 420, h: 36 },
      { x: 850, y: 2464, w: 420, h: 36 },
      { x: 1930, y: 2464, w: 420, h: 36 }
    ]
  },
  {
    id: 'plasma_reactor',
    name: 'Plasma Reactor',
    barrierColor: '#ffe66d',
    barriers: [
      { x: 1100, y: 1100, w: 320, h: 36 },
      { x: 1780, y: 1100, w: 320, h: 36 },
      { x: 1100, y: 2064, w: 320, h: 36 },
      { x: 1780, y: 2064, w: 320, h: 36 }
    ]
  },
  {
    id: 'emerald_temple',
    name: 'Emerald Temple',
    barrierColor: '#00ff9d',
    barriers: [
      { x: 900, y: 900, w: 36, h: 550 },
      { x: 2264, y: 900, w: 36, h: 550 },
      { x: 1350, y: 1582, w: 500, h: 36 }
    ]
  },
  {
    id: 'nebula_void',
    name: 'Nebula Void',
    barrierColor: '#00e5ff',
    barriers: [
      { x: 1200, y: 800, w: 800, h: 36 },
      { x: 1200, y: 2364, w: 800, h: 36 }
    ]
  },
  {
    id: 'solar_foundry',
    name: 'Solar Foundry',
    barrierColor: '#ff7b00',
    barriers: [
      { x: 700, y: 1050, w: 550, h: 36 },
      { x: 1950, y: 1050, w: 550, h: 36 }
    ]
  }
];

const INITIAL_SERVERS = [
  { id: 'PUBLIC-1', region: 'Canada', location: 'Toronto, Canada', isPrivate: false },
  { id: 'US-VA-1', region: 'United States', location: 'Virginia, United States', isPrivate: false },
  { id: 'EU-DE-1', region: 'Europe', location: 'Germany', isPrivate: false },
  { id: 'JP-TYO-1', region: 'Asia', location: 'Japan', isPrivate: false }
];

const accountProfiles = new Map();
const transferCodeIndex = new Map();
const nameRegistry = new Map();
const retiredNamesSet = new Set();
const socketByName = new Map();
const bannedSet = new Set();
const parties = new Map();
const pendingPartyInvites = new Map();
const rooms = new Map();

function generate12CharServerCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function registerTransferCode(code, profileId) {
  const clean = String(code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length === 12 && profileId) {
    transferCodeIndex.set(clean, profileId);
  }
}

function bindSocketNickname(socket, nextNick) {
  const clean = String(nextNick || '').trim().slice(0, 16);
  if (!clean) return;
  const prevNick = socket.data && socket.data.nickname;
  if (prevNick && prevNick.toLowerCase() !== clean.toLowerCase()) {
    if (socketByName.get(prevNick.toLowerCase()) === socket.id) {
      socketByName.delete(prevNick.toLowerCase());
    }
  }
  socket.data.nickname = clean;
  socketByName.set(clean.toLowerCase(), socket.id);
}

function saveData() {
  try {
    const profilesObj = {};
    for (const [k, v] of accountProfiles.entries()) profilesObj[k] = v;
    const namesObj = {};
    for (const [k, v] of nameRegistry.entries()) {
      namesObj[k] = { ...v, friends: Array.from(v.friends || []) };
    }
    fs.writeFileSync(
      DATA_FILE,
      JSON.stringify(
        {
          profiles: profilesObj,
          names: namesObj,
          bans: Array.from(bannedSet),
          retiredNames: Array.from(retiredNamesSet)
        },
        null,
        2
      )
    );
  } catch (_) {}
}

let saveTimer = null;
function scheduleSaveData() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveData();
  }, 3000);
}

function flushSaveData() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  saveData();
}

function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (raw.profiles) {
      Object.entries(raw.profiles).forEach(([k, v]) => {
        accountProfiles.set(k, v);
        if (v && v.transferCode) registerTransferCode(v.transferCode, k);
      });
    }
    if (raw.names) {
      Object.entries(raw.names).forEach(([k, v]) => {
        nameRegistry.set(k, { ...v, friends: new Set(v.friends || []) });
      });
    }
    if (Array.isArray(raw.bans)) {
      raw.bans.forEach((b) => bannedSet.add(String(b).toLowerCase()));
    }
    if (Array.isArray(raw.retiredNames)) {
      raw.retiredNames.forEach((n) => retiredNamesSet.add(String(n).toLowerCase()));
    }
  } catch (_) {}
}
loadData();

function isStrictNikoy(actorName) {
  return String(actorName || '').trim() === 'Nikoy';
}

function isBotName(name) {
  return String(name || '').trim().toLowerCase() === 'bot';
}

function isBannedTarget(name, profileId) {
  if (name && bannedSet.has(String(name).trim().toLowerCase())) return true;
  if (profileId && bannedSet.has(String(profileId).trim().toLowerCase())) return true;
  return false;
}

function getOrCreateAccount(pid, deviceType = 'Desktop', requestedCode = '') {
  const cleanId = (pid || '').trim().toUpperCase();
  if (cleanId && accountProfiles.has(cleanId)) {
    const acc = accountProfiles.get(cleanId);
    if (deviceType) acc.deviceType = deviceType;
    if (!acc.transferCode || String(acc.transferCode).length !== 12) {
      const cleanReq = String(requestedCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      acc.transferCode = cleanReq.length === 12 ? cleanReq : generate12CharServerCode();
    }
    registerTransferCode(acc.transferCode, acc.profileId);
    return acc;
  }
  const newId = `ACC-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const cleanReq = String(requestedCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  const code12 = cleanReq.length === 12 ? cleanReq : generate12CharServerCode();
  const acc = {
    profileId: newId,
    transferCode: code12,
    mainDeviceType: deviceType || 'Desktop',
    nickname: '',
    deviceType: deviceType || 'Desktop',
    skinEffect: 'rainbow',
    bestScore: 0,
    totalKills: 0,
    foodCollected: 0,
    roundWins: 0,
    friends: []
  };
  accountProfiles.set(newId, acc);
  registerTransferCode(code12, newId);
  scheduleSaveData();
  return acc;
}

function recordProgress(
  name,
  killsDelta = 0,
  foodDelta = 0,
  scoreSample = 0,
  profileId = null,
  winsDelta = 0,
  deviceType = 'Desktop'
) {
  if (!name || isBotName(name)) return;
  const key = name.toLowerCase();
  let entry = nameRegistry.get(key);
  if (!entry) {
    entry = {
      name,
      deviceType: deviceType || 'Desktop',
      ownerProfileId: profileId || null,
      bestScore: 0,
      allTimeKills: 0,
      allTimeFood: 0,
      wins: 0,
      friends: new Set()
    };
    nameRegistry.set(key, entry);
  }
  if (deviceType) entry.deviceType = deviceType;
  entry.allTimeKills += Math.max(0, killsDelta);
  entry.allTimeFood += Math.max(0, foodDelta);
  entry.wins += Math.max(0, winsDelta);
  if (scoreSample > (entry.bestScore || 0)) entry.bestScore = Math.floor(scoreSample);

  const accId = profileId || entry.ownerProfileId;
  if (accId && accountProfiles.has(accId)) {
    const acc = accountProfiles.get(accId);
    if (deviceType) acc.deviceType = deviceType;
    acc.totalKills = (acc.totalKills || 0) + Math.max(0, killsDelta);
    acc.foodCollected = (acc.foodCollected || 0) + Math.max(0, foodDelta);
    acc.roundWins = (acc.roundWins || 0) + Math.max(0, winsDelta);
    if (scoreSample > (acc.bestScore || 0)) acc.bestScore = Math.floor(scoreSample);
  }
  scheduleSaveData();
}

function getAllTimeLeaderboard() {
  const list = [];
  for (const e of nameRegistry.values()) {
    if (isBotName(e.name)) continue;
    list.push({
      name: e.name,
      deviceType: e.deviceType || 'Desktop',
      bestScore: e.bestScore || 0,
      allTimeKills: e.allTimeKills || 0,
      allTimeFood: e.allTimeFood || 0,
      wins: e.wins || 0
    });
  }
  list.sort((a, b) => b.bestScore - a.bestScore || b.wins - a.wins || b.allTimeKills - a.allTimeKills);
  return list.slice(0, 100);
}

function randRange(min, max) {
  return Math.random() * (max - min) + min;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function circleRectCollision(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function spawnFood(room, x = null, y = null, val = 10, color = null) {
  room.foods.push({
    id: room.foodIdCounter++,
    x: x !== null ? Math.round(x) : Math.round(randRange(120, ARENA_SIZE - 120)),
    y: y !== null ? Math.round(y) : Math.round(randRange(120, ARENA_SIZE - 120)),
    value: val,
    radius: val > 15 ? 9 : 6,
    color: color || RAINBOW[Math.floor(Math.random() * RAINBOW.length)]
  });
}

function createSnake(room, id, name, isBot = false, skin = null, profileId = null, deviceType = 'Desktop') {
  const angle = randRange(-Math.PI, Math.PI);
  const sx = randRange(300, ARENA_SIZE - 300);
  const sy = randRange(300, ARENA_SIZE - 300);
  const segments = [];
  for (let i = 0; i < 18; i++) {
    segments.push({ x: sx - Math.cos(angle) * i * 7, y: sy - Math.sin(angle) * i * 7 });
  }
  return {
    id,
    profileId,
    name: isBot ? 'Bot' : ((name || '').trim().slice(0, 16) || 'Player'),
    deviceType: isBot ? 'Bot' : (deviceType || 'Desktop'),
    isBot,
    alive: true,
    respawnTimer: 0,
    spectateTargetId: null,
    x: sx,
    y: sy,
    angle,
    steer: 0,
    boosting: false,
    score: 0,
    kills: 0,
    foodEaten: 0,
    targetLength: 18,
    radius: 13,
    skin: isBot ? { colors: [...RAINBOW], effect: 'rainbow' } : (skin || { colors: [...RAINBOW], effect: 'rainbow' }),
    segments,
    botTurnTimer: 0
  };
}

function createRoom(cfg = {}) {
  const room = {
    id: cfg.id || `ROOM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    isPrivate: Boolean(cfg.isPrivate),
    region: cfg.region || 'Canada',
    location: cfg.location || 'Toronto, Canada',
    maxHumans: MAX_PUBLIC_HUMANS,
    botCount: DEFAULT_PUBLIC_BOTS,
    mapIndex: 0,
    map: MAPS[0],
    phase: 'PLAYING',
    timer: ROUND_DURATION,
    votes: [0, 0, 0, 0, 0],
    voterIds: new Set(),
    snakes: new Map(),
    foods: [],
    foodIdCounter: 1,
    vcPeers: new Set(),
    mods: {
      allowTaunts: true,
      noKillSnakes: false
    }
  };
  for (let i = 0; i < FOOD_TARGET; i++) spawnFood(room);
  for (let i = 0; i < room.botCount; i++) {
    const bid = `bot_${room.id}_${i}`;
    room.snakes.set(bid, createSnake(room, bid, 'Bot', true));
  }
  rooms.set(room.id, room);
  return room;
}

INITIAL_SERVERS.forEach((s) => createRoom(s));

function eliminateSnake(room, snake, killer = null) {
  if (!snake.alive) return;
  if (killer && room.mods && room.mods.noKillSnakes) return;
  snake.alive = false;
  snake.respawnTimer = RESPAWN_COOLDOWN;
  snake.boosting = false;
  snake.steer = 0;

  for (let i = 0; i < snake.segments.length; i += 2) {
    const seg = snake.segments[i];
    spawnFood(room, seg.x + randRange(-12, 12), seg.y + randRange(-12, 12), 18, RAINBOW[i % RAINBOW.length]);
  }

  if (killer && killer.id !== snake.id) {
    killer.kills += 1;
    killer.score += 100;
    killer.targetLength += 4;
    if (!killer.isBot) {
      recordProgress(killer.name, 1, 0, killer.score, killer.profileId, 0, killer.deviceType);
    }
  }

  const live = Array.from(room.snakes.values()).filter((s) => s.alive && s.id !== snake.id);
  snake.spectateTargetId = live.length ? live[0].id : null;
}

function respawnSnake(room, snake) {
  const angle = randRange(-Math.PI, Math.PI);
  const sx = randRange(300, ARENA_SIZE - 300);
  const sy = randRange(300, ARENA_SIZE - 300);
  snake.alive = true;
  snake.respawnTimer = 0;
  snake.spectateTargetId = null;
  snake.x = sx;
  snake.y = sy;
  snake.angle = angle;
  snake.steer = 0;
  snake.boosting = false;
  snake.score = 0;
  snake.foodEaten = 0;
  snake.targetLength = 18;
  snake.segments = Array.from({ length: 18 }, (_, i) => ({
    x: sx - Math.cos(angle) * i * 7,
    y: sy - Math.sin(angle) * i * 7
  }));
}

function stepRoom(room) {
  if (room.phase !== 'PLAYING') return;

  for (const snake of room.snakes.values()) {
    if (!snake.alive) {
      if (snake.respawnTimer > 0) {
        snake.respawnTimer = Math.max(0, +(snake.respawnTimer - DT).toFixed(2));
        if (snake.respawnTimer <= 0) {
          respawnSnake(room, snake);
        }
      }
      continue;
    }

    if (snake.isBot) {
      snake.botTurnTimer -= DT;
      if (snake.botTurnTimer <= 0) {
        snake.botTurnTimer = randRange(0.5, 1.3);
        snake.steer = [-1, 0, 1][Math.floor(Math.random() * 3)];
      }
      if (snake.x < 180 || snake.x > ARENA_SIZE - 180 || snake.y < 180 || snake.y > ARENA_SIZE - 180) {
        snake.steer = 1;
      }
    }

    const canBoost = Boolean(snake.boosting) && snake.score >= 5;
    const speed = canBoost ? 340 : 215;
    snake.angle = normalizeAngle(snake.angle + snake.steer * 4.2 * DT);
    snake.x += Math.cos(snake.angle) * speed * DT;
    snake.y += Math.sin(snake.angle) * speed * DT;

    if (canBoost) {
      snake.score = Math.max(0, snake.score - 0.12);
    }

    if (snake.x < 14 || snake.x > ARENA_SIZE - 14 || snake.y < 14 || snake.y > ARENA_SIZE - 14) {
      eliminateSnake(room, snake, null);
      continue;
    }

    let hitBarrier = false;
    for (const b of room.map.barriers || []) {
      if (circleRectCollision(snake.x, snake.y, snake.radius, b)) {
        hitBarrier = true;
        break;
      }
    }
    if (hitBarrier) {
      eliminateSnake(room, snake, null);
      continue;
    }

    const head = snake.segments[0] || { x: snake.x, y: snake.y };
    if (Math.hypot(snake.x - head.x, snake.y - head.y) >= 7) {
      snake.segments.unshift({ x: snake.x, y: snake.y });
      while (snake.segments.length > Math.max(12, Math.floor(snake.targetLength))) {
        snake.segments.pop();
      }
    } else if (snake.segments.length > 0) {
      snake.segments[0].x = snake.x;
      snake.segments[0].y = snake.y;
    }

    for (let i = room.foods.length - 1; i >= 0; i--) {
      const f = room.foods[i];
      if (Math.hypot(snake.x - f.x, snake.y - f.y) <= snake.radius + (f.radius || 6) + 4) {
        snake.score += f.value || 10;
        snake.foodEaten += 1;
        snake.targetLength += 0.6;
        if (!snake.isBot) {
          recordProgress(snake.name, 0, 1, snake.score, snake.profileId, 0, snake.deviceType);
        }
        room.foods.splice(i, 1);
      }
    }
  }

  for (const snake of room.snakes.values()) {
    if (!snake.alive) continue;
    for (const other of room.snakes.values()) {
      if (!other.alive || other.id === snake.id) continue;
      for (let i = 1; i < other.segments.length; i++) {
        if (Math.hypot(snake.x - other.segments[i].x, snake.y - other.segments[i].y) < snake.radius + 9) {
          eliminateSnake(room, snake, other);
          break;
        }
      }
      if (!snake.alive) break;
    }
  }

  while (room.foods.length < FOOD_TARGET) spawnFood(room);
}

setInterval(() => {
  for (const room of rooms.values()) stepRoom(room);
}, 1000 / TICK_RATE);

setInterval(() => {
  for (const room of rooms.values()) {
    room.timer -= 1;
    if (room.timer <= 0) {
      if (room.phase === 'PLAYING') {
        room.phase = 'VOTING';
        room.timer = VOTING_DURATION;
        room.votes = [0, 0, 0, 0, 0];
        room.voterIds.clear();
      } else {
        let bestIdx = 0;
        for (let i = 1; i < room.votes.length; i++) {
          if (room.votes[i] > room.votes[bestIdx]) bestIdx = i;
        }
        room.mapIndex = bestIdx;
        room.map = MAPS[bestIdx] || MAPS[0];
        room.phase = 'PLAYING';
        room.timer = ROUND_DURATION;

        const humans = Array.from(room.snakes.values()).filter((s) => !s.isBot);
        humans.sort((a, b) => b.score - a.score);
        if (humans[0] && humans[0].score > 0) {
          recordProgress(humans[0].name, 0, 0, humans[0].score, humans[0].profileId, 1, humans[0].deviceType);
        }
        for (const s of room.snakes.values()) respawnSnake(room, s);
        io.to(room.id).emit('round_started', { map: room.map });
      }
    }
  }
}, 1000);

setInterval(() => {
  for (const room of rooms.values()) {
    const snakesList = Array.from(room.snakes.values()).map((s) => ({
      id: s.id,
      name: s.isBot ? 'Bot' : s.name,
      deviceType: s.isBot ? 'Bot' : s.deviceType,
      isBot: s.isBot,
      alive: s.alive,
      respawnTimer: Math.ceil(s.respawnTimer),
      spectateTargetId: s.spectateTargetId,
      x: Math.round(s.x),
      y: Math.round(s.y),
      angle: s.angle,
      score: Math.floor(s.score),
      kills: s.kills,
      foodEaten: s.foodEaten,
      skin: s.skin,
      segments: s.segments
    }));

    io.to(room.id).emit('game_state', {
      roomId: room.id,
      arenaSize: ARENA_SIZE,
      phase: room.phase,
      timer: room.timer,
      votes: room.votes,
      map: room.map,
      snakes: snakesList,
      foods: room.foods
    });
  }
}, 1000 / BROADCAST_RATE);

function getServersSummary() {
  return Array.from(rooms.values())
    .filter((r) => !r.isPrivate)
    .map((r) => ({
      id: r.id,
      region: r.region,
      location: r.location,
      mapName: r.map.name,
      humans: Array.from(r.snakes.values()).filter((s) => !s.isBot).length,
      maxHumans: r.maxHumans
    }));
}

function serializeParty(party) {
  if (!party) return null;
  const members = [];
  for (const mId of party.members) {
    const mSock = io.sockets.sockets.get(mId);
    if (mSock) {
      members.push({
        id: mId,
        name: (mSock.data && mSock.data.nickname) || 'Player'
      });
    }
  }
  return {
    partyId: party.id,
    hostId: party.hostId,
    hostName: party.hostName,
    members
  };
}

function emitPartyToMembers(party) {
  if (!party) return;
  const payload = serializeParty(party);
  for (const mId of party.members) {
    io.to(mId).emit('party_updated', payload);
  }
}

function removeSocketFromCurrentParty(sock) {
  const oldPid = sock.data && sock.data.partyId;
  if (!oldPid || !parties.has(oldPid)) {
    if (sock.data) sock.data.partyId = null;
    return;
  }
  let oldParty = parties.get(oldPid);
  oldParty.members.delete(sock.id);
  if (oldParty.hostId === sock.id) {
    const nextHostId = oldParty.members.values().next().value;
    if (nextHostId) {
      oldParty.hostId = nextHostId;
      const nextSock = io.sockets.sockets.get(nextHostId);
      oldParty.hostName = (nextSock && nextSock.data && nextSock.data.nickname) || 'Player';
    } else {
      parties.delete(oldPid);
      oldParty = null;
    }
  }
  if (oldParty) emitPartyToMembers(oldParty);
  if (sock.data) sock.data.partyId = null;
}

function broadcastFriendsStatuses() {
  for (const [, sock] of io.sockets.sockets) {
    const friends = Array.isArray(sock.data.friends) ? sock.data.friends : [];
    if (!friends.length) continue;
    const statusMap = {};
    for (const fname of friends) {
      const fSid = socketByName.get(String(fname).toLowerCase());
      const fSock = fSid ? io.sockets.sockets.get(fSid) : null;
      const rid = fSock && fSock.data ? fSock.data.roomId : null;
      const rObj = rid && rooms.has(rid) ? rooms.get(rid) : null;
      statusMap[String(fname).toLowerCase()] = {
        roomId: rid || null,
        isPrivate: Boolean(rObj && rObj.isPrivate)
      };
    }
    sock.emit('friends_status_update', statusMap);
  }
}

function joinSocketToRoom(socket, room, payload = {}) {
  const rawNick = (payload.nickname || socket.data.nickname || `Guest-${Math.floor(1000 + Math.random() * 9000)}`)
    .trim()
    .slice(0, 16);
  const nick = isBotName(rawNick) ? 'Player' : rawNick;

  if (isBannedTarget(nick, socket.data.profileId)) {
    return socket.emit('kicked_from_server', { message: 'You are banned by Nikoy.' });
  }
  if (socket.data.roomId && rooms.has(socket.data.roomId)) {
    const prev = rooms.get(socket.data.roomId);
    prev.snakes.delete(socket.id);
    prev.vcPeers.delete(socket.id);
    socket.leave(prev.id);
    socket.to(prev.id).emit('room_vc_peer_left', { peerId: socket.id });
  }

  const dev = payload.deviceType || socket.data.deviceType || 'Desktop';
  bindSocketNickname(socket, nick);
  socket.data.deviceType = dev;
  socket.data.roomId = room.id;

  const snake = createSnake(room, socket.id, nick, false, payload.skin, socket.data.profileId, dev);
  room.snakes.set(socket.id, snake);
  socket.join(room.id);

  socket.emit('joined_room', {
    playerId: socket.id,
    roomId: room.id,
    region: room.region,
    location: room.location,
    arenaSize: ARENA_SIZE,
    maps: MAPS,
    map: room.map
  });

  if (!payload.fromPartyHost && socket.data.partyId && parties.has(socket.data.partyId)) {
    const party = parties.get(socket.data.partyId);
    if (party.hostId === socket.id) {
      for (const mId of party.members) {
        if (mId !== socket.id) {
          io.to(mId).emit('party_force_join_room', { roomId: room.id });
        }
      }
    }
  }

  broadcastFriendsStatuses();
}

io.on('connection', (socket) => {
  socket.data.deviceType = 'Desktop';
  socket.data.friends = [];

  socket.on('init_server_profile', (payload = {}) => {
    if (Array.isArray(payload.retiredNames)) {
      payload.retiredNames.forEach((n) => retiredNamesSet.add(String(n).toLowerCase()));
      scheduleSaveData();
    }
    const dev = payload.deviceLabel || 'Desktop';
    socket.data.deviceType = dev;
    const acc = getOrCreateAccount(payload.profileId, dev, payload.transferCode);
    if (payload.isMainDevice) {
      acc.mainDeviceType = dev;
    }
    socket.data.profileId = acc.profileId;
    if (acc.nickname) {
      bindSocketNickname(socket, acc.nickname);
    }
    if (Array.isArray(acc.friends)) {
      socket.data.friends = acc.friends.filter((f) => !isBotName(f));
    }
    socket.emit('server_profile_loaded', acc);
    socket.emit('nikoy_ban_list', Array.from(bannedSet));
    socket.emit('welcome_info', {
      region: 'Canada',
      maps: MAPS,
      servers: getServersSummary(),
      leaderboard: getAllTimeLeaderboard()
    });
    broadcastFriendsStatuses();
  });

  socket.on('claim_device_code', ({ transferCode, deviceType } = {}) => {
    const clean = String(transferCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (clean.length !== 12) {
      return socket.emit('action_notice', { message: 'Invalid 12-character code.' });
    }
    const targetPid = transferCodeIndex.get(clean);
    if (!targetPid || !accountProfiles.has(targetPid)) {
      return socket.emit('action_notice', { message: '12-character code not found on server.' });
    }
    const acc = accountProfiles.get(targetPid);
    if (deviceType) acc.deviceType = deviceType;
    socket.data.profileId = acc.profileId;
    if (acc.nickname) {
      bindSocketNickname(socket, acc.nickname);
    }
    if (Array.isArray(acc.friends)) {
      socket.data.friends = acc.friends.filter((f) => !isBotName(f));
    }
    socket.emit('server_profile_loaded', acc);
    socket.emit('action_notice', { message: `Loaded profile from 12-char code ${clean}!` });
    broadcastFriendsStatuses();
  });

  socket.on('retire_previous_name', ({ retiredName, nextName } = {}) => {
    const cleanOld = String(retiredName || '').trim().toLowerCase();
    const cleanNext = String(nextName || '').trim().toLowerCase();
    if (cleanOld && cleanOld !== cleanNext) {
      retiredNamesSet.add(cleanOld);
      if (socketByName.get(cleanOld) === socket.id) {
        socketByName.delete(cleanOld);
      }
    }
    if (cleanNext) {
      retiredNamesSet.delete(cleanNext);
    }
    scheduleSaveData();
  });

  socket.on('sync_profile', (payload = {}) => {
    const dev = payload.deviceType || socket.data.deviceType || 'Desktop';
    socket.data.deviceType = dev;
    const acc = getOrCreateAccount(payload.profileId || socket.data.profileId, dev, payload.transferCode);
    socket.data.profileId = acc.profileId;

    if (payload.transferCode && String(payload.transferCode).length === 12) {
      acc.transferCode = String(payload.transferCode).toUpperCase();
      registerTransferCode(acc.transferCode, acc.profileId);
    }
    if (payload.isMainDevice) {
      acc.mainDeviceType = dev;
    }

    if (Array.isArray(payload.retiredNames)) {
      payload.retiredNames.forEach((n) => retiredNamesSet.add(String(n).toLowerCase()));
    }

    if (payload.nickname) {
      const clean = String(payload.nickname).trim().slice(0, 16);
      if (!isBotName(clean)) {
        if (acc.nickname && acc.nickname.toLowerCase() !== clean.toLowerCase()) {
          retiredNamesSet.add(acc.nickname.toLowerCase());
        }
        retiredNamesSet.delete(clean.toLowerCase());
        acc.nickname = clean;
        bindSocketNickname(socket, clean);
      }
    }
    if (payload.skinEffect) acc.skinEffect = payload.skinEffect;
    if (Array.isArray(payload.friends)) {
      socket.data.friends = payload.friends.filter((f) => !isBotName(f));
      acc.friends = socket.data.friends;
    }
    scheduleSaveData();
    socket.emit('server_profile_loaded', acc);
    broadcastFriendsStatuses();
  });

  socket.on('get_servers', () => {
    socket.emit('welcome_info', {
      region: 'Canada',
      maps: MAPS,
      servers: getServersSummary(),
      leaderboard: getAllTimeLeaderboard()
    });
    broadcastFriendsStatuses();
  });

  socket.on('search_user_stats', ({ username } = {}) => {
    const query = String(username || '').trim();
    if (!query) return;
    const lower = query.toLowerCase();
    const exact = nameRegistry.get(lower);
    let found = null;
    if (exact && !isBotName(exact.name)) {
      found = {
        name: exact.name,
        bestScore: exact.bestScore || 0,
        allTimeKills: exact.allTimeKills || 0,
        wins: exact.wins || 0,
        allTimeFood: exact.allTimeFood || 0
      };
    } else {
      for (const e of nameRegistry.values()) {
        if (!isBotName(e.name) && e.name.toLowerCase().includes(lower)) {
          found = {
            name: e.name,
            bestScore: e.bestScore || 0,
            allTimeKills: e.allTimeKills || 0,
            wins: e.wins || 0,
            allTimeFood: e.allTimeFood || 0
          };
          break;
        }
      }
    }
    socket.emit('user_stats_search_result', { query, found });
  });

  socket.on('quick_play_closest', (payload = {}) => {
    const firstRoom = rooms.values().next().value || createRoom();
    joinSocketToRoom(socket, firstRoom, payload);
  });

  socket.on('join_specific_room', (payload = {}) => {
    const target = rooms.get(payload.roomId);
    if (!target) return socket.emit('action_notice', { message: 'Server not found' });
    joinSocketToRoom(socket, target, payload);
  });

  socket.on('join_private_by_code', (payload = {}) => {
    const code = String(payload.code || '').trim();
    if (!code) return socket.emit('action_notice', { message: 'Enter a code' });
    const roomId = `PRIV-${code.toUpperCase()}`;
    let room = rooms.get(roomId);
    if (!room) {
      room = createRoom({ id: roomId, isPrivate: true, region: 'Private', location: `Code ${code}` });
    }
    joinSocketToRoom(socket, room, payload);
  });

  socket.on('leave_room', () => {
    const rid = socket.data.roomId;
    if (rid && rooms.has(rid)) {
      const r = rooms.get(rid);
      r.snakes.delete(socket.id);
      r.vcPeers.delete(socket.id);
      socket.leave(rid);
      socket.to(rid).emit('room_vc_peer_left', { peerId: socket.id });
    }
    socket.data.roomId = null;
    broadcastFriendsStatuses();
  });

  socket.on('player_input', (input = {}) => {
    const rid = socket.data.roomId;
    if (!rid || !rooms.has(rid)) return;
    const room = rooms.get(rid);
    if (room.phase !== 'PLAYING') return;
    const snake = room.snakes.get(socket.id);
    if (!snake || !snake.alive) return;
    snake.steer = Math.max(-1, Math.min(1, Number(input.steer) || 0));
    snake.boosting = Boolean(input.boosting);
  });

  socket.on('cast_vote', ({ mapIndex } = {}) => {
    const rid = socket.data.roomId;
    if (!rid || !rooms.has(rid)) return;
    const room = rooms.get(rid);
    if (room.phase !== 'VOTING') return;
    const idx = Number(mapIndex);
    if (idx >= 0 && idx < room.votes.length && !room.voterIds.has(socket.id)) {
      room.voterIds.add(socket.id);
      room.votes[idx] += 1;
      socket.emit('vote_confirmed');
    }
  });

  socket.on('nikoy_ban_player', ({ target, actorName } = {}) => {
    if (!isStrictNikoy(actorName) || !isStrictNikoy(socket.data.nickname)) return;
    const clean = String(target || '').trim().toLowerCase();
    if (!clean) return;
    bannedSet.add(clean);
    flushSaveData();
    io.emit('nikoy_ban_list', Array.from(bannedSet));
    const targetSid = socketByName.get(clean);
    if (targetSid) {
      io.to(targetSid).emit('kicked_from_server', { message: 'Banned by Nikoy.' });
    }
  });

  socket.on('nikoy_unban_player', ({ target, actorName } = {}) => {
    if (!isStrictNikoy(actorName) || !isStrictNikoy(socket.data.nickname)) return;
    const clean = String(target || '').trim().toLowerCase();
    bannedSet.delete(clean);
    flushSaveData();
    io.emit('nikoy_ban_list', Array.from(bannedSet));
  });

  socket.on('nikoy_set_mod', ({ actorName, roomId, mod, value } = {}) => {
    if (!isStrictNikoy(actorName) || !isStrictNikoy(socket.data.nickname)) return;
    const targetRoom = (roomId && rooms.get(roomId)) || rooms.values().next().value;
    if (!targetRoom || !targetRoom.mods) return;
    if (mod === 'allowTaunts') targetRoom.mods.allowTaunts = Boolean(value);
    if (mod === 'noKillSnakes') targetRoom.mods.noKillSnakes = Boolean(value);
  });

  socket.on('add_friend_by_name', ({ targetName } = {}) => {
    if (!targetName || isBotName(targetName)) return;
    const list = Array.isArray(socket.data.friends) ? socket.data.friends : [];
    if (!list.some((f) => f.toLowerCase() === String(targetName).toLowerCase())) {
      list.push(String(targetName).trim());
      socket.data.friends = list;
    }
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    if (acc) acc.friends = list;
    scheduleSaveData();
    broadcastFriendsStatuses();
  });

  socket.on('remove_friend_by_name', ({ targetName } = {}) => {
    const clean = String(targetName || '').trim().toLowerCase();
    const list = Array.isArray(socket.data.friends)
      ? socket.data.friends.filter((f) => String(f).toLowerCase() !== clean)
      : [];
    socket.data.friends = list;
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    if (acc) acc.friends = list;
    scheduleSaveData();
    broadcastFriendsStatuses();
  });

  socket.on('create_voice_party', ({ hostName } = {}) => {
    if (socket.data.partyId && parties.has(socket.data.partyId)) {
      emitPartyToMembers(parties.get(socket.data.partyId));
      return socket.emit('action_notice', { message: 'You already have 1 active party.' });
    }
    const partyId = `PARTY-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const party = {
      id: partyId,
      hostId: socket.id,
      hostName: String(hostName || socket.data.nickname || 'Player').trim().slice(0, 16) || 'Player',
      members: new Set([socket.id])
    };
    parties.set(partyId, party);
    socket.data.partyId = partyId;
    emitPartyToMembers(party);
  });

  socket.on('invite_friend_to_party', ({ targetName, roomId } = {}) => {
    const clean = String(targetName || '').trim().toLowerCase();
    const targetSid = socketByName.get(clean);
    if (!targetSid || !io.sockets.sockets.get(targetSid)) {
      return socket.emit('action_notice', { message: `${targetName} is not online right now.` });
    }

    let partyId = socket.data.partyId;
    let party = partyId && parties.has(partyId) ? parties.get(partyId) : null;
    if (!party) {
      partyId = `PARTY-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      party = {
        id: partyId,
        hostId: socket.id,
        hostName: socket.data.nickname || 'Player',
        members: new Set([socket.id])
      };
      parties.set(partyId, party);
      socket.data.partyId = partyId;
      emitPartyToMembers(party);
    }

    pendingPartyInvites.set(targetSid, {
      fromId: socket.id,
      fromName: socket.data.nickname || 'Player',
      partyId,
      roomId: roomId || socket.data.roomId || null
    });

    io.to(targetSid).emit('party_invite_received', {
      fromId: socket.id,
      fromName: socket.data.nickname || 'Player',
      partyId,
      roomId: roomId || socket.data.roomId || null
    });
  });

  socket.on('accept_party_invite', (payload = {}) => {
    const inv = pendingPartyInvites.get(socket.id);
    if (!inv) return;
    pendingPartyInvites.delete(socket.id);

    const party = parties.get(inv.partyId);
    if (!party) {
      return socket.emit('action_notice', { message: 'That party is no longer active.' });
    }

    if (socket.data.partyId && socket.data.partyId !== party.id) {
      removeSocketFromCurrentParty(socket);
    }

    party.members.add(socket.id);
    socket.data.partyId = party.id;
    emitPartyToMembers(party);

    const hostSock = io.sockets.sockets.get(party.hostId);
    const hostRoomId = (hostSock && hostSock.data && hostSock.data.roomId) || inv.roomId;
    if (hostRoomId && rooms.has(hostRoomId)) {
      joinSocketToRoom(socket, rooms.get(hostRoomId), { ...payload, fromPartyHost: true });
    }
  });

  socket.on('leave_voice_party', () => {
    removeSocketFromCurrentParty(socket);
    socket.emit('party_updated', null);
  });

  socket.on('view_player_profile', ({ targetName } = {}) => {
    const clean = String(targetName || '').trim();
    if (!clean) return;
    if (isBotName(clean)) {
      return socket.emit('player_profile_data', {
        name: 'Bot',
        deviceType: 'Bot',
        isBot: true,
        bestScore: 0,
        allTimeKills: 0,
        allTimeFood: 0,
        wins: 0
      });
    }
    const entry = nameRegistry.get(clean.toLowerCase());
    if (entry) {
      socket.emit('player_profile_data', {
        name: entry.name,
        deviceType: entry.deviceType || 'Desktop',
        isBot: false,
        bestScore: entry.bestScore || 0,
        allTimeKills: entry.allTimeKills || 0,
        allTimeFood: entry.allTimeFood || 0,
        wins: entry.wins || 0
      });
    }
  });

  socket.on('room_vc_join', ({ roomId } = {}) => {
    const rid = roomId || socket.data.roomId;
    if (!rid || !rooms.has(rid)) return;
    const room = rooms.get(rid);
    room.vcPeers.add(socket.id);
    for (const peerId of room.vcPeers) {
      if (peerId !== socket.id) {
        socket.emit('room_vc_peer_joined', { peerId });
        io.to(peerId).emit('room_vc_peer_joined', { peerId: socket.id });
      }
    }
  });

  socket.on('room_vc_leave', ({ roomId } = {}) => {
    const rid = roomId || socket.data.roomId;
    if (!rid || !rooms.has(rid)) return;
    const room = rooms.get(rid);
    room.vcPeers.delete(socket.id);
    socket.to(rid).emit('room_vc_peer_left', { peerId: socket.id });
  });

  socket.on('room_vc_signal', ({ to, signal } = {}) => {
    if (!to || !signal) return;
    io.to(to).emit('room_vc_signal', { from: socket.id, signal });
  });

  socket.on('send_chat', (msg = {}) => {
    const text = String(msg.text || '').trim().slice(0, 220);
    const rid = socket.data.roomId;
    if (!text || !rid) return;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    io.to(rid).emit('chat_message', { from: socket.data.nickname || 'Player', text, time: timeStr });
  });

  socket.on('ping_check', (clientTime) => {
    socket.emit('pong_check', { clientTime });
  });

  socket.on('disconnect', () => {
    pendingPartyInvites.delete(socket.id);
    if (socket.data.nickname && socketByName.get(socket.data.nickname.toLowerCase()) === socket.id) {
      socketByName.delete(socket.data.nickname.toLowerCase());
    }

    const rid = socket.data.roomId;
    if (rid && rooms.has(rid)) {
      const r = rooms.get(rid);
      r.snakes.delete(socket.id);
      r.vcPeers.delete(socket.id);
      socket.to(rid).emit('room_vc_peer_left', { peerId: socket.id });
    }

    removeSocketFromCurrentParty(socket);
    broadcastFriendsStatuses();
  });
});

process.on('SIGTERM', () => {
  flushSaveData();
  process.exit(0);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`SNAKE server listening on port ${PORT}`));
