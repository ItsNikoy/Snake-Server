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
const ROUND_DURATION = 600; // 10-minute round
const VOTING_DURATION = 15;
const RESPAWN_COOLDOWN = 4;
const MAX_HUMANS_PER_ROOM = 100;
const DEFAULT_BOTS = 5;
const FOOD_TARGET = 300;
const DATA_FILE = path.join(__dirname, 'snake_accounts.json');
const RAINBOW = ['#ff0000', '#ff7f00', '#ffe66d', '#00ff9d', '#00e5ff', '#4d79ff', '#b829ff'];
const BOT_NAMES = ['ViperBot', 'CoilBot', 'FangBot', 'PulseBot', 'NovaBot'];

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
  { id: 'CA-TOR-1', region: 'Canada', location: 'Toronto, Canada', lat: 43.65, lon: -79.38 },
  { id: 'CA-TOR-2', region: 'Canada', location: 'Toronto, Canada', lat: 43.7, lon: -79.42 },
  { id: 'CA-VAN-1', region: 'Canada', location: 'Vancouver, Canada', lat: 49.28, lon: -123.12 },
  { id: 'CA-MTL-1', region: 'Canada', location: 'Montreal, Canada', lat: 45.5, lon: -73.57 },
  { id: 'US-VA-1', region: 'United States', location: 'Virginia, United States', lat: 37.43, lon: -78.65 },
  { id: 'US-VA-2', region: 'United States', location: 'Virginia, United States', lat: 38.0, lon: -78.4 },
  { id: 'US-TX-1', region: 'United States', location: 'Texas, United States', lat: 31.0, lon: -99.0 },
  { id: 'US-TX-2', region: 'United States', location: 'Dallas, United States', lat: 32.78, lon: -96.8 },
  { id: 'US-CA-1', region: 'United States', location: 'California, United States', lat: 36.77, lon: -119.41 },
  { id: 'US-NY-1', region: 'United States', location: 'New York, United States', lat: 40.71, lon: -74.0 },
  { id: 'US-IL-1', region: 'United States', location: 'Chicago, United States', lat: 41.87, lon: -87.62 },
  { id: 'US-WA-1', region: 'United States', location: 'Seattle, United States', lat: 47.6, lon: -122.33 },
  { id: 'ASIA-TYO-1', region: 'Asia', location: 'Tokyo, Japan', lat: 35.67, lon: 139.65 },
  { id: 'ASIA-TYO-2', region: 'Asia', location: 'Tokyo, Japan', lat: 35.69, lon: 139.75 },
  { id: 'ASIA-OSA-1', region: 'Asia', location: 'Osaka, Japan', lat: 34.69, lon: 135.5 },
  { id: 'ASIA-SGP-1', region: 'Asia', location: 'Singapore', lat: 1.35, lon: 103.82 },
  { id: 'ASIA-SGP-2', region: 'Asia', location: 'Singapore', lat: 1.29, lon: 103.85 },
  { id: 'ASIA-SEL-1', region: 'Asia', location: 'Seoul, South Korea', lat: 37.57, lon: 126.98 },
  { id: 'ASIA-HKG-1', region: 'Asia', location: 'Hong Kong', lat: 22.32, lon: 114.17 },
  { id: 'ASIA-MNL-1', region: 'Asia', location: 'Manila, Philippines', lat: 14.6, lon: 120.98 },
  { id: 'EU-DE-1', region: 'Europe', location: 'Frankfurt, Germany', lat: 50.11, lon: 8.68 },
  { id: 'EU-DE-2', region: 'Europe', location: 'Berlin, Germany', lat: 52.52, lon: 13.4 },
  { id: 'EU-UK-1', region: 'Europe', location: 'London, United Kingdom', lat: 51.51, lon: -0.13 },
  { id: 'EU-FR-1', region: 'Europe', location: 'Paris, France', lat: 48.86, lon: 2.35 },
  { id: 'EU-NL-1', region: 'Europe', location: 'Amsterdam, Netherlands', lat: 52.37, lon: 4.9 },
  { id: 'SA-BR-1', region: 'South America', location: 'Sao Paulo, Brazil', lat: -23.55, lon: -46.63 },
  { id: 'SA-CL-1', region: 'South America', location: 'Santiago, Chile', lat: -33.45, lon: -70.67 },
  { id: 'OC-AU-1', region: 'Oceania', location: 'Sydney, Australia', lat: -33.86, lon: 151.2 },
  { id: 'OC-AU-2', region: 'Oceania', location: 'Melbourne, Australia', lat: -37.81, lon: 144.96 }
];

const accountProfiles = new Map();
const transferCodeIndex = new Map();
const nameRegistry = new Map();
const savedLockedNamesSet = new Set();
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
          savedLockedNames: Array.from(savedLockedNamesSet)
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
  }, 2500);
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
    if (Array.isArray(raw.savedLockedNames)) {
      raw.savedLockedNames.forEach((n) => savedLockedNamesSet.add(String(n).toLowerCase()));
    }
  } catch (_) {}
}
loadData();

function isNikoyTempOrActor(socket, actorName = '') {
  const a = String(actorName || '').trim().toLowerCase();
  const s = String((socket && socket.data && socket.data.nickname) || '').trim().toLowerCase();
  return a === 'nikoy' || s === 'nikoy';
}

function isBotName(name) {
  return String(name || '').trim().toLowerCase().endsWith('bot') || String(name || '').trim().toLowerCase() === 'bot';
}

function isBannedTarget(name, profileId) {
  if (name && bannedSet.has(String(name).trim().toLowerCase())) return true;
  if (profileId && bannedSet.has(String(profileId).trim().toLowerCase())) return true;
  return false;
}

function getOrCreateAccount(pid, deviceType = 'Windows', requestedCode = '') {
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
    mainDeviceType: deviceType || 'Windows',
    nickname: '',
    deviceType: deviceType || 'Windows',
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
  deviceType = 'Windows'
) {
  if (!name || isBotName(name)) return;
  const key = name.toLowerCase();
  let entry = nameRegistry.get(key);
  if (!entry) {
    entry = {
      name,
      deviceType: deviceType || 'Windows',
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
      deviceType: e.deviceType || 'Windows',
      bestScore: e.bestScore || 0,
      allTimeKills: e.allTimeKills || 0,
      allTimeFood: e.allTimeFood || 0,
      wins: e.wins || 0
    });
  }
  list.sort((a, b) => b.bestScore - a.bestScore || b.wins - a.wins || b.allTimeKills - a.allTimeKills);
  return list.slice(0, 200);
}

function getTotalOnlinePlayersCount() {
  let humans = 0;
  for (const room of rooms.values()) {
    for (const s of room.snakes.values()) {
      if (!s.isBot) humans++;
    }
  }
  return Math.max(humans, io.engine ? io.engine.clientsCount : 0);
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

function isNearAnyBarrierOrWall(x, y, barriers, margin = 130) {
  if (x < margin || x > ARENA_SIZE - margin || y < margin || y > ARENA_SIZE - margin) {
    return true;
  }
  for (const b of barriers || []) {
    const cx = Math.max(b.x, Math.min(x, b.x + b.w));
    const cy = Math.max(b.y, Math.min(y, b.y + b.h));
    if (Math.hypot(x - cx, y - cy) < margin) {
      return true;
    }
  }
  return false;
}

function getSafeSpawnPosition(room, angle) {
  const barriers = (room.map && room.map.barriers) || [];
  for (let attempt = 0; attempt < 80; attempt++) {
    const sx = randRange(320, ARENA_SIZE - 320);
    const sy = randRange(320, ARENA_SIZE - 320);
    if (isNearAnyBarrierOrWall(sx, sy, barriers, 165)) continue;

    // Also check body trail behind spawn
    let trailClear = true;
    for (let i = 1; i <= 16; i++) {
      const bx = sx - Math.cos(angle) * i * 6;
      const by = sy - Math.sin(angle) * i * 6;
      if (isNearAnyBarrierOrWall(bx, by, barriers, 120)) {
        trailClear = false;
        break;
      }
    }
    if (!trailClear) continue;

    // Keep away from live snakes and recent spawns
    let clearOfSnakes = true;
    for (const s of room.snakes.values()) {
      if (!s.alive) continue;
      if (Math.hypot(s.x - sx, s.y - sy) < 280) {
        clearOfSnakes = false;
        break;
      }
    }
    if (!clearOfSnakes) continue;

    let clearOfSpawnZone = true;
    for (const sp of room.recentSpawns || []) {
      if (Math.hypot(sp.x - sx, sp.y - sy) < 260) {
        clearOfSpawnZone = false;
        break;
      }
    }
    if (!clearOfSpawnZone) continue;

    return { x: sx, y: sy };
  }
  return { x: ARENA_SIZE * 0.5, y: ARENA_SIZE * 0.5 };
}

function spawnFood(room, x = null, y = null, val = 10, color = null) {
  const barriers = (room.map && room.map.barriers) || [];
  let fx = x;
  let fy = y;

  if (fx === null || fy === null) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const tx = Math.round(randRange(180, ARENA_SIZE - 180));
      const ty = Math.round(randRange(180, ARENA_SIZE - 180));
      if (isNearAnyBarrierOrWall(tx, ty, barriers, 125)) continue;
      let nearSpawn = false;
      for (const sp of room.recentSpawns || []) {
        if (Math.hypot(tx - sp.x, ty - sp.y) < 180) {
          nearSpawn = true;
          break;
        }
      }
      if (!nearSpawn) {
        fx = tx;
        fy = ty;
        break;
      }
    }
    if (fx === null || fy === null) return;
  } else {
    fx = Math.round(fx);
    fy = Math.round(fy);
    if (isNearAnyBarrierOrWall(fx, fy, barriers, 42)) return;
  }

  room.foods.push({
    id: room.foodIdCounter++,
    x: fx,
    y: fy,
    value: val,
    radius: val > 15 ? 7 : 5,
    color: color || RAINBOW[Math.floor(Math.random() * RAINBOW.length)]
  });
}

function createSnake(room, id, name, isBot = false, skin = null, profileId = null, deviceType = 'Windows', botIndex = 0) {
  const angle = randRange(-Math.PI, Math.PI);
  const pos = getSafeSpawnPosition(room, angle);
  room.recentSpawns = room.recentSpawns || [];
  room.recentSpawns.push({ x: pos.x, y: pos.y, t: Date.now() });
  if (room.recentSpawns.length > 30) room.recentSpawns.shift();

  const segments = [];
  const initLen = 14;
  for (let i = 0; i < initLen; i++) {
    segments.push({ x: pos.x - Math.cos(angle) * i * 5.5, y: pos.y - Math.sin(angle) * i * 5.5 });
  }

  const botLabel = BOT_NAMES[botIndex % BOT_NAMES.length];
  return {
    id,
    profileId,
    name: isBot ? botLabel : ((name || '').trim().slice(0, 16) || 'Player'),
    deviceType: isBot ? 'Bot' : (deviceType || 'Windows'),
    isBot,
    alive: true,
    respawnTimer: 0,
    spectateTargetId: null,
    killedBy: null,
    x: pos.x,
    y: pos.y,
    angle,
    steer: 0,
    boosting: false,
    score: isBot ? 45 + (botIndex % 4) * 15 : 0,
    kills: 0,
    foodEaten: 0,
    targetLength: initLen,
    radius: 9,
    skin: isBot ? { colors: [...RAINBOW], effect: 'rainbow' } : (skin || { colors: [...RAINBOW], effect: 'rainbow' }),
    segments,
    botTurnTimer: 0
  };
}

function createRoom(cfg = {}) {
  const mapIdx = typeof cfg.mapIndex === 'number' ? cfg.mapIndex % MAPS.length : 0;
  const room = {
    id: cfg.id || `ROOM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    isPrivate: Boolean(cfg.isPrivate),
    region: cfg.region || 'Canada',
    location: cfg.location || 'Toronto, Canada',
    lat: typeof cfg.lat === 'number' ? cfg.lat : 43.65,
    lon: typeof cfg.lon === 'number' ? cfg.lon : -79.38,
    maxHumans: MAX_HUMANS_PER_ROOM,
    botCount: DEFAULT_BOTS,
    mapIndex: mapIdx,
    map: MAPS[mapIdx],
    phase: 'PLAYING',
    timer: ROUND_DURATION,
    votes: [0, 0, 0, 0, 0],
    voterIds: new Set(),
    snakes: new Map(),
    foods: [],
    recentSpawns: [],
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
    room.snakes.set(bid, createSnake(room, bid, BOT_NAMES[i % BOT_NAMES.length], true, null, null, 'Bot', i));
  }
  rooms.set(room.id, room);
  return room;
}

INITIAL_SERVERS.forEach((s, i) => createRoom({ ...s, mapIndex: i % MAPS.length }));

function eliminateSnake(room, snake, killer = null, reasonLabel = null) {
  if (!snake.alive) return;
  if (killer && room.mods && room.mods.noKillSnakes) return;
  snake.alive = false;
  snake.respawnTimer = RESPAWN_COOLDOWN;
  snake.boosting = false;
  snake.steer = 0;
  snake.killedBy = killer ? killer.name : (reasonLabel || 'Arena Hazard');

  for (let i = 0; i < snake.segments.length; i += 2) {
    const seg = snake.segments[i];
    spawnFood(room, seg.x + randRange(-14, 14), seg.y + randRange(-14, 14), 16, RAINBOW[i % RAINBOW.length]);
  }

  if (killer && killer.id !== snake.id) {
    killer.kills += 1;
    killer.score += 100;
    killer.targetLength += 3;
    if (!killer.isBot) {
      recordProgress(killer.name, 1, 0, killer.score, killer.profileId, 0, killer.deviceType);
    }
  }

  if (!snake.isBot) {
    io.to(snake.id).emit('eliminated_by', {
      killedBy: snake.killedBy,
      respawnTimer: RESPAWN_COOLDOWN
    });
  }

  const live = Array.from(room.snakes.values()).filter((s) => s.alive && s.id !== snake.id);
  snake.spectateTargetId = live.length ? live[0].id : null;
}

function respawnSnake(room, snake, botIndex = 0) {
  const angle = randRange(-Math.PI, Math.PI);
  const pos = getSafeSpawnPosition(room, angle);
  room.recentSpawns = room.recentSpawns || [];
  room.recentSpawns.push({ x: pos.x, y: pos.y, t: Date.now() });
  if (room.recentSpawns.length > 30) room.recentSpawns.shift();

  snake.alive = true;
  snake.respawnTimer = 0;
  snake.spectateTargetId = null;
  snake.killedBy = null;
  snake.x = pos.x;
  snake.y = pos.y;
  snake.angle = angle;
  snake.steer = 0;
  snake.boosting = false;
  snake.score = snake.isBot ? 40 + (botIndex % 4) * 15 : 0;
  snake.foodEaten = 0;
  snake.targetLength = 14;
  snake.radius = 9;
  snake.segments = Array.from({ length: 14 }, (_, i) => ({
    x: pos.x - Math.cos(angle) * i * 5.5,
    y: pos.y - Math.sin(angle) * i * 5.5
  }));
}

function stepRoom(room) {
  if (room.phase !== 'PLAYING') return;
  const now = Date.now();
  room.recentSpawns = (room.recentSpawns || []).filter((sp) => now - sp.t < 4000);

  let botIdx = 0;
  for (const snake of room.snakes.values()) {
    const curBotIndex = snake.isBot ? botIdx++ : 0;
    if (!snake.alive) {
      if (snake.respawnTimer > 0) {
        snake.respawnTimer = Math.max(0, +(snake.respawnTimer - DT).toFixed(2));
        if (snake.respawnTimer <= 0) {
          respawnSnake(room, snake, curBotIndex);
        }
      }
      continue;
    }

    if (snake.isBot) {
      snake.botTurnTimer -= DT;
      // Seek nearest food within range so bots actively eat & score points
      let bestFood = null;
      let bestDist = 420;
      for (let i = 0; i < room.foods.length; i += 2) {
        const f = room.foods[i];
        const d = Math.hypot(f.x - snake.x, f.y - snake.y);
        if (d < bestDist && !isNearAnyBarrierOrWall(f.x, f.y, room.map.barriers, 90)) {
          bestDist = d;
          bestFood = f;
        }
      }
      if (bestFood) {
        const desired = Math.atan2(bestFood.y - snake.y, bestFood.x - snake.x);
        const diff = normalizeAngle(desired - snake.angle);
        snake.steer = Math.max(-1, Math.min(1, diff * 2.2));
      } else if (snake.botTurnTimer <= 0) {
        snake.botTurnTimer = randRange(0.4, 1.1);
        snake.steer = [-0.7, 0, 0.7][Math.floor(Math.random() * 3)];
      }

      if (snake.x < 220 || snake.x > ARENA_SIZE - 220 || snake.y < 220 || snake.y > ARENA_SIZE - 220) {
        const toCenter = Math.atan2(ARENA_SIZE / 2 - snake.y, ARENA_SIZE / 2 - snake.x);
        snake.steer = Math.max(-1, Math.min(1, normalizeAngle(toCenter - snake.angle) * 2.5));
      }
    }

    const canBoost = Boolean(snake.boosting) && snake.score >= 5;
    const speed = canBoost ? 330 : 210;
    // Responsive snake.io-like turning
    snake.angle = normalizeAngle(snake.angle + snake.steer * 5.6 * DT);
    snake.x += Math.cos(snake.angle) * speed * DT;
    snake.y += Math.sin(snake.angle) * speed * DT;

    if (canBoost) {
      snake.score = Math.max(0, snake.score - 0.12);
    }

    if (snake.x < 12 || snake.x > ARENA_SIZE - 12 || snake.y < 12 || snake.y > ARENA_SIZE - 12) {
      eliminateSnake(room, snake, null, 'Arena Wall');
      continue;
    }

    let hitBarrier = false;
    for (const b of room.map.barriers || []) {
      if (circleRectCollision(snake.x, snake.y, snake.radius - 1, b)) {
        hitBarrier = true;
        break;
      }
    }
    if (hitBarrier) {
      eliminateSnake(room, snake, null, `${room.map.name} Barrier`);
      continue;
    }

    const head = snake.segments[0] || { x: snake.x, y: snake.y };
    if (Math.hypot(snake.x - head.x, snake.y - head.y) >= 5.5) {
      snake.segments.unshift({ x: snake.x, y: snake.y });
      while (snake.segments.length > Math.max(10, Math.floor(snake.targetLength))) {
        snake.segments.pop();
      }
    } else if (snake.segments.length > 0) {
      snake.segments[0].x = snake.x;
      snake.segments[0].y = snake.y;
    }

    for (let i = room.foods.length - 1; i >= 0; i--) {
      const f = room.foods[i];
      if (Math.hypot(snake.x - f.x, snake.y - f.y) <= snake.radius + (f.radius || 5) + 6) {
        snake.score += f.value || 10;
        snake.foodEaten += 1;
        snake.targetLength += 0.5;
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
        if (Math.hypot(snake.x - other.segments[i].x, snake.y - other.segments[i].y) < snake.radius + 7) {
          eliminateSnake(room, snake, other, other.name);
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
        room.foods = [];
        for (let i = 0; i < FOOD_TARGET; i++) spawnFood(room);

        const humans = Array.from(room.snakes.values()).filter((s) => !s.isBot);
        humans.sort((a, b) => b.score - a.score);
        if (humans[0] && humans[0].score > 0) {
          recordProgress(humans[0].name, 0, 0, humans[0].score, humans[0].profileId, 1, humans[0].deviceType);
        }
        let bIdx = 0;
        for (const s of room.snakes.values()) respawnSnake(room, s, s.isBot ? bIdx++ : 0);
        io.to(room.id).emit('round_started', { map: room.map });
      }
    }
  }
}, 1000);

setInterval(() => {
  for (const room of rooms.values()) {
    const snakesList = Array.from(room.snakes.values()).map((s) => ({
      id: s.id,
      name: s.name,
      deviceType: s.isBot ? 'Bot' : s.deviceType,
      isBot: s.isBot,
      alive: s.alive,
      respawnTimer: Math.ceil(s.respawnTimer),
      spectateTargetId: s.spectateTargetId,
      killedBy: s.killedBy,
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
      lat: r.lat,
      lon: r.lon,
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

  const dev = payload.deviceType || socket.data.deviceType || 'Windows';
  // Allow typing any name temporarily without locking it until Save is pressed
  socket.data.nickname = nick;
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
    lat: room.lat,
    lon: room.lon,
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
  socket.data.deviceType = 'Windows';
  socket.data.friends = [];

  socket.on('init_server_profile', (payload = {}) => {
    const dev = payload.deviceLabel || 'Windows';
    socket.data.deviceType = dev;
    const acc = getOrCreateAccount(payload.profileId, dev, payload.transferCode);
    if (payload.isMainDevice) {
      acc.mainDeviceType = dev;
    }
    socket.data.profileId = acc.profileId;
    if (acc.nickname && savedLockedNamesSet.has(acc.nickname.toLowerCase())) {
      bindSocketNickname(socket, acc.nickname);
    }
    if (Array.isArray(acc.friends)) {
      socket.data.friends = acc.friends.filter((f) => !isBotName(f));
    }
    socket.emit('server_profile_loaded', acc);
    socket.emit('nikoy_ban_list', Array.from(bannedSet));
    socket.emit('welcome_info', {
      region: 'Canada',
      onlineCount: getTotalOnlinePlayersCount(),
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

  socket.on('commit_saved_name', ({ nickname } = {}) => {
    const clean = String(nickname || '').trim().slice(0, 16);
    if (!clean || isBotName(clean)) return;
    const lower = clean.toLowerCase();
    // Prevent taking a name already saved & locked by another account
    const existing = nameRegistry.get(lower);
    if (savedLockedNamesSet.has(lower) && existing && existing.ownerProfileId && existing.ownerProfileId !== socket.data.profileId) {
      return socket.emit('action_notice', { message: `"${clean}" is already saved and locked by another account.` });
    }
    savedLockedNamesSet.add(lower);
    bindSocketNickname(socket, clean);
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    if (acc) acc.nickname = clean;
    if (!nameRegistry.has(lower)) {
      nameRegistry.set(lower, {
        name: clean,
        deviceType: socket.data.deviceType || 'Windows',
        ownerProfileId: socket.data.profileId || null,
        bestScore: 0,
        allTimeKills: 0,
        allTimeFood: 0,
        wins: 0,
        friends: new Set()
      });
    } else {
      nameRegistry.get(lower).ownerProfileId = socket.data.profileId || nameRegistry.get(lower).ownerProfileId;
    }
    scheduleSaveData();
    socket.emit('action_notice', { message: `Saved & locked name: ${clean}` });
  });

  socket.on('delete_account_profile', ({ profileId } = {}) => {
    const targetPid = profileId || socket.data.profileId;
    if (targetPid && accountProfiles.has(targetPid)) {
      const acc = accountProfiles.get(targetPid);
      if (acc && acc.transferCode) transferCodeIndex.delete(String(acc.transferCode).toUpperCase());
      accountProfiles.delete(targetPid);
    }
    socket.data.profileId = null;
    socket.data.friends = [];
    scheduleSaveData();
    socket.emit('account_deleted_ok');
  });

  socket.on('sync_profile', (payload = {}) => {
    const dev = payload.deviceType || socket.data.deviceType || 'Windows';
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

    if (payload.nickname) {
      const clean = String(payload.nickname).trim().slice(0, 16);
      socket.data.nickname = clean;
      if (!isBotName(clean) && savedLockedNamesSet.has(clean.toLowerCase())) {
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
      onlineCount: getTotalOnlinePlayersCount(),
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
    const humans = Array.from(target.snakes.values()).filter((s) => !s.isBot).length;
    if (!target.isPrivate && humans >= target.maxHumans) {
      const dupRoom = createRoom({
        id: `${target.id}-DUP-${Math.floor(10 + Math.random() * 89)}`,
        region: target.region,
        location: target.location,
        lat: target.lat,
        lon: target.lon
      });
      return joinSocketToRoom(socket, dupRoom, payload);
    }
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
    if (!isNikoyTempOrActor(socket, actorName)) return;
    const clean = String(target || '').trim().toLowerCase();
    if (!clean || clean === 'nikoy') return;
    bannedSet.add(clean);
    flushSaveData();
    io.emit('nikoy_ban_list', Array.from(bannedSet));
    const targetSid = socketByName.get(clean);
    if (targetSid) {
      io.to(targetSid).emit('kicked_from_server', { message: 'Banned by Nikoy.' });
    }
    socket.emit('action_notice', { message: `Banned ${target}` });
  });

  socket.on('nikoy_unban_player', ({ target, actorName } = {}) => {
    if (!isNikoyTempOrActor(socket, actorName)) return;
    const clean = String(target || '').trim().toLowerCase();
    bannedSet.delete(clean);
    flushSaveData();
    io.emit('nikoy_ban_list', Array.from(bannedSet));
    socket.emit('action_notice', { message: `Unbanned ${target}` });
  });

  socket.on('nikoy_set_mod', ({ actorName, roomId, mod, value } = {}) => {
    if (!isNikoyTempOrActor(socket, actorName)) return;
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
        name: clean,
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
        deviceType: entry.deviceType || 'Windows',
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
    const rid = socket.data.roomId;
    const room = rid && rooms.has(rid) ? rooms.get(rid) : null;
    socket.emit('pong_check', {
      clientTime,
      roomLat: room ? room.lat : 43.65,
      roomLon: room ? room.lon : -79.38
    });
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
