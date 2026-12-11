const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  pingInterval: 5000,
  pingTimeout: 10000
});

app.use(express.static(__dirname));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'snake_accounts.json');

const BASE_ARENA_SIZE = 3200;
const EXPANDED_ARENA_SIZE = 4400;
const TICK_RATE = 30;
const DT = 1 / TICK_RATE;
const ROUND_DURATION = 300;
const INTERMISSION_DURATION = 15;
const RESPAWN_COOLDOWN = 5;
const MAX_PUBLIC_HUMANS = 50;
const MAX_PRIVATE_HUMANS = 50;
const PUBLIC_VISIBLE_BOTS = 5;
const MAX_PRIVATE_BOTS = 10;
const FOOD_TARGET = 280;
const BARRIER_SAFE_MARGIN = 95;
const SPAWN_BARRIER_CLEARANCE = 230;
const PLAYER_TAUNT_COOLDOWN_MS = 60 * 1000;
const FREEZE_DURATION_SEC = 8;
const MAX_VOICE_PARTY_SIZE = 30;
const MIN_VOICE_PARTY_SIZE = 2;
const RAINBOW_SPECTRUM = ['#ff0000', '#ff7f00', '#ffff00', '#00ff00', '#00e5ff', '#0066ff', '#9400d3'];

const REGION_PREFIX_MAP = {
  Canada: 'ca',
  'United States': 'us',
  Asia: 'jp',
  Europe: 'de',
  'South America': 'br',
  Oceania: 'au'
};

const MAPS = [
  {
    id: 'cyber_laser',
    name: 'Cyber Laser Core',
    bg: '#070b14',
    grid: '#10203a',
    border: '#00f3ff',
    barrierColor: '#ff0055',
    barriers: [
      { x: 850, y: 700, w: 420, h: 36 },
      { x: 1930, y: 700, w: 420, h: 36 },
      { x: 850, y: 2464, w: 420, h: 36 },
      { x: 1930, y: 2464, w: 420, h: 36 },
      { x: 1582, y: 1150, w: 36, h: 900 }
    ]
  },
  {
    id: 'plasma_reactor',
    name: 'Plasma Reactor',
    bg: '#0d0618',
    grid: '#23113d',
    border: '#b829ff',
    barrierColor: '#ff9900',
    barriers: [
      { x: 1100, y: 1100, w: 320, h: 36 },
      { x: 1780, y: 1100, w: 320, h: 36 },
      { x: 1100, y: 2064, w: 320, h: 36 },
      { x: 1780, y: 2064, w: 320, h: 36 },
      { x: 750, y: 1400, w: 36, h: 400 },
      { x: 2414, y: 1400, w: 36, h: 400 }
    ]
  },
  {
    id: 'emerald_temple',
    name: 'Emerald Temple',
    bg: '#04120c',
    grid: '#0c2b1e',
    border: '#00ff88',
    barrierColor: '#ff3b30',
    barriers: [
      { x: 900, y: 900, w: 36, h: 550 },
      { x: 2264, y: 900, w: 36, h: 550 },
      { x: 900, y: 1750, w: 36, h: 550 },
      { x: 2264, y: 1750, w: 36, h: 550 },
      { x: 1350, y: 1582, w: 500, h: 36 }
    ]
  },
  {
    id: 'nebula_void',
    name: 'Nebula Void',
    bg: '#090919',
    grid: '#181838',
    border: '#5e72eb',
    barrierColor: '#ff1e8a',
    barriers: [
      { x: 1200, y: 800, w: 800, h: 36 },
      { x: 1200, y: 2364, w: 800, h: 36 },
      { x: 800, y: 1200, w: 36, h: 800 },
      { x: 2364, y: 1200, w: 36, h: 800 }
    ]
  },
  {
    id: 'solar_foundry',
    name: 'Solar Foundry',
    bg: '#140904',
    grid: '#2e160a',
    border: '#ff7b00',
    barrierColor: '#00e5ff',
    barriers: [
      { x: 700, y: 1050, w: 550, h: 36 },
      { x: 1950, y: 1050, w: 550, h: 36 },
      { x: 700, y: 2114, w: 550, h: 36 },
      { x: 1950, y: 2114, w: 550, h: 36 },
      { x: 1450, y: 1450, w: 300, h: 36 },
      { x: 1450, y: 1714, w: 300, h: 36 }
    ]
  }
];

const INITIAL_SERVERS = [
  { id: 'PUBLIC-1', region: 'Canada', countryCode: 'CA', location: 'Toronto, Canada', lat: 43.65, lon: -79.38 },
  { id: 'US-VA-1', region: 'United States', countryCode: 'US', location: 'Virginia, United States', lat: 37.43, lon: -78.65 },
  { id: 'US-TX-1', region: 'United States', countryCode: 'US', location: 'Texas, United States', lat: 31.0, lon: -99.0 },
  { id: 'US-CA-1', region: 'United States', countryCode: 'US', location: 'California, United States', lat: 36.77, lon: -119.41 },
  { id: 'JP-TYO-1', region: 'Asia', countryCode: 'JP', location: 'Japan', lat: 35.67, lon: 139.65 },
  { id: 'EU-DE-1', region: 'Europe', countryCode: 'DE', location: 'Germany', lat: 50.11, lon: 8.68 },
  { id: 'BR-SAO-1', region: 'South America', countryCode: 'BR', location: 'Brazil', lat: -23.55, lon: -46.63 },
  { id: 'AU-SYD-1', region: 'Oceania', countryCode: 'AU', location: 'Australia', lat: -33.86, lon: 151.2 }
];

const BOT_NAMES = ['Viper-X', 'NeonFang', 'CyberCoil', 'PulseByte', 'ZeroDrift', 'FluxScale', 'NovaVenom'];

const accountProfiles = new Map(); // profileId -> account
const nameRegistry = new Map();    // lowerUniqueName -> record
const ipBannedSet = new Set();
const publicBannedNames = new Set();
const socketByName = new Map();    // lowerUniqueName -> socketId
const nikoyIpAddresses = new Set();
const playerTauntCooldowns = new Map();
const voiceParties = new Map();
const rooms = new Map();

let saveQueued = false;
function scheduleSaveData() {
  if (saveQueued) return;
  saveQueued = true;
  setTimeout(() => {
    saveQueued = false;
    try {
      const profilesObj = {};
      for (const [pid, acc] of accountProfiles.entries()) {
        profilesObj[pid] = acc;
      }
      const namesObj = {};
      for (const [key, entry] of nameRegistry.entries()) {
        namesObj[key] = {
          ...entry,
          friends: Array.from(entry.friends || []),
          invitedRooms: Array.from(entry.invitedRooms || [])
        };
      }
      fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(
          {
            profiles: profilesObj,
            names: namesObj,
            publicBannedNames: Array.from(publicBannedNames),
            ipBannedSet: Array.from(ipBannedSet)
          },
          null,
          2
        ),
        'utf8'
      );
    } catch (err) {
      console.error('Failed saving account data:', err.message);
    }
  }, 400);
}

function loadPersistedData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (raw.profiles) {
      for (const [pid, acc] of Object.entries(raw.profiles)) {
        accountProfiles.set(pid, acc);
      }
    }
    if (raw.names) {
      for (const [key, entry] of Object.entries(raw.names)) {
        nameRegistry.set(key, {
          ...entry,
          friends: new Set(entry.friends || []),
          invitedRooms: new Set(entry.invitedRooms || [])
        });
      }
    }
    if (Array.isArray(raw.publicBannedNames)) {
      raw.publicBannedNames.forEach((n) => publicBannedNames.add(String(n).toLowerCase()));
    }
    if (Array.isArray(raw.ipBannedSet)) {
      raw.ipBannedSet.forEach((ip) => ipBannedSet.add(ip));
    }
  } catch (err) {
    console.error('Failed loading account data:', err.message);
  }
}

loadPersistedData();

function sanitizeName(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 16)
    .trim();
}

function sanitizeEffect(eff) {
  return ['none', 'fire', 'frost', 'rainbow'].includes(eff) ? eff : 'rainbow';
}

function sanitizeColors(colors) {
  if (!Array.isArray(colors)) return [...RAINBOW_SPECTRUM];
  const cleaned = colors.filter((c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)).slice(0, 7);
  return cleaned.length ? cleaned : [...RAINBOW_SPECTRUM];
}

function generateServerProfileId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 100; i++) {
    let id = 'ACC-';
    for (let j = 0; j < 8; j++) id += chars[Math.floor(Math.random() * chars.length)];
    if (!accountProfiles.has(id)) return id;
  }
  return `ACC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function serializeAccountProfile(acc) {
  return {
    profileId: acc.profileId,
    savedName: acc.savedName || '',
    skinEffect: sanitizeEffect(acc.skinEffect),
    colors: sanitizeColors(acc.colors),
    bestScore: acc.bestScore || 0,
    totalKills: acc.totalKills || 0,
    foodCollected: acc.foodCollected || 0,
    roundWins: acc.roundWins || 0,
    friends: Array.isArray(acc.friends) ? acc.friends : []
  };
}

function getOrCreateAccountProfile(requestedId) {
  const cleanId = String(requestedId || '').trim().toUpperCase();
  if (cleanId && accountProfiles.has(cleanId)) {
    const existing = accountProfiles.get(cleanId);
    existing.updatedAt = Date.now();
    return existing;
  }
  const newId = generateServerProfileId();
  const created = {
    profileId: newId,
    savedName: '',
    skinEffect: 'rainbow',
    colors: [...RAINBOW_SPECTRUM],
    bestScore: 0,
    totalKills: 0,
    foodCollected: 0,
    roundWins: 0,
    friends: [],
    updatedAt: Date.now()
  };
  accountProfiles.set(newId, created);
  scheduleSaveData();
  return created;
}

function getClientIp(socket) {
  const fwd = socket.handshake.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return socket.handshake.address || 'unknown-ip';
}

function detectRegionFromSocket(socket) {
  const headers = socket.handshake.headers || {};
  const raw = String(
    headers['cf-ipcountry'] ||
      headers['x-vercel-ip-country'] ||
      headers['x-country'] ||
      headers['x-geo-country'] ||
      ''
  )
    .toUpperCase()
    .trim();

  if (raw === 'JP') return { region: 'Asia', countryCode: 'JP', location: 'Japan', lat: 35.67, lon: 139.65 };
  if (raw === 'US') return { region: 'United States', countryCode: 'US', location: 'Virginia, United States', lat: 37.43, lon: -78.65 };
  if (raw === 'DE') return { region: 'Europe', countryCode: 'DE', location: 'Germany', lat: 50.11, lon: 8.68 };
  if (raw === 'BR') return { region: 'South America', countryCode: 'BR', location: 'Brazil', lat: -23.55, lon: -46.63 };
  if (raw === 'AU') return { region: 'Oceania', countryCode: 'AU', location: 'Australia', lat: -33.86, lon: 151.2 };
  return { region: 'Canada', countryCode: 'CA', location: 'Toronto, Canada', lat: 43.65, lon: -79.38 };
}

function emitSystemLog(roomId, text) {
  const payload = {
    privateMsg: false,
    friendMsg: false,
    systemLog: true,
    from: 'SYSTEM',
    text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
  if (roomId) io.to(roomId).emit('chat_message', payload);
  else io.emit('chat_message', payload);
}

function isNikoyActor(socket) {
  const saved = String((socket && socket.data && socket.data.savedName) || '').trim().toLowerCase();
  const active = String((socket && socket.data && socket.data.nickname) || '').trim().toLowerCase();
  return saved === 'nikoy' || active === 'nikoy';
}

function randRange(min, max) {
  return Math.random() * (max - min) + min;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function circleRectCollision(cx, cy, radius, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

function distanceToRect(px, py, rect) {
  const dx = Math.max(rect.x - px, 0, px - (rect.x + rect.w));
  const dy = Math.max(rect.y - py, 0, py - (rect.y + rect.h));
  return Math.hypot(dx, dy);
}

function getRoomArenaSize(room) {
  return room.mods && room.mods.expandBoundaries ? EXPANDED_ARENA_SIZE : BASE_ARENA_SIZE;
}

function getActiveBarriers(room) {
  if (room.mods && room.mods.expandBoundaries) return [];
  return room.map.barriers;
}

function isPointSafeFromBarriers(x, y, room, margin = BARRIER_SAFE_MARGIN) {
  const arenaSize = getRoomArenaSize(room);
  const barriers = getActiveBarriers(room);
  if (x < margin || x > arenaSize - margin || y < margin || y > arenaSize - margin) {
    return false;
  }
  for (const b of barriers) {
    if (distanceToRect(x, y, b) < margin) return false;
  }
  return true;
}

function getSafeSpawnPoint(room, snakesMap, angle = 0) {
  const arenaSize = getRoomArenaSize(room);
  for (let attempt = 0; attempt < 120; attempt++) {
    const x = randRange(260, arenaSize - 260);
    const y = randRange(260, arenaSize - 260);
    if (!isPointSafeFromBarriers(x, y, room, SPAWN_BARRIER_CLEARANCE)) continue;

    let trailSafe = true;
    for (let step = 1; step <= 18; step++) {
      const bx = x - Math.cos(angle) * step * 7;
      const by = y - Math.sin(angle) * step * 7;
      if (!isPointSafeFromBarriers(bx, by, room, SPAWN_BARRIER_CLEARANCE * 0.75)) {
        trailSafe = false;
        break;
      }
    }
    if (!trailSafe) continue;

    let tooClose = false;
    for (const s of snakesMap.values()) {
      if (s.alive && !s.hiddenKeepAlive && Math.hypot(s.x - x, s.y - y) < 300) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) return { x, y };
  }
  return { x: arenaSize * 0.5, y: arenaSize * 0.2 };
}

function isCodeInUse(code) {
  for (const r of rooms.values()) {
    if (r.isPrivate && r.privateCode === code) return true;
  }
  return false;
}

function generateUniqueServerCode(region) {
  const prefix = REGION_PREFIX_MAP[region] || 'ca';
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (let i = 0; i < 200; i++) {
    let suffix = '';
    for (let j = 0; j < 6; j++) suffix += chars[Math.floor(Math.random() * chars.length)];
    const candidate = `${prefix}${suffix}`;
    if (!isCodeInUse(candidate)) return candidate;
  }
  return `${prefix}${Date.now().toString(36).slice(-6)}`;
}

function spawnFood(room, x = null, y = null, value = 10, color = null, radiusOverride = null) {
  const arenaSize = getRoomArenaSize(room);
  let fx = x;
  let fy = y;
  if (fx === null || fy === null) {
    for (let i = 0; i < 40; i++) {
      const tx = randRange(BARRIER_SAFE_MARGIN, arenaSize - BARRIER_SAFE_MARGIN);
      const ty = randRange(BARRIER_SAFE_MARGIN, arenaSize - BARRIER_SAFE_MARGIN);
      if (isPointSafeFromBarriers(tx, ty, room, BARRIER_SAFE_MARGIN)) {
        fx = tx;
        fy = ty;
        break;
      }
    }
    if (fx === null) {
      fx = 250;
      fy = 250;
    }
  } else if (!isPointSafeFromBarriers(fx, fy, room, 24)) {
    return;
  }

  room.foods.push({
    id: room.foodIdCounter++,
    x: Math.round(fx),
    y: Math.round(fy),
    value,
    radius: radiusOverride || (value > 15 ? 9 : 6),
    color: color || RAINBOW_SPECTRUM[Math.floor(Math.random() * RAINBOW_SPECTRUM.length)]
  });
}

function buildSkin(skinInput) {
  return {
    id: 'custom_rainbow',
    name: 'Custom Skin',
    colors: sanitizeColors(skinInput && skinInput.colors),
    effect: sanitizeEffect(skinInput && skinInput.effect)
  };
}

function createSnakeEntity(room, id, name, isBot = false, skinPayload = null, profileId = null, hiddenKeepAlive = false) {
  const angle = randRange(-Math.PI, Math.PI);
  const spawn = getSafeSpawnPoint(room, room.snakes, angle);
  const effectsList = ['rainbow', 'fire', 'frost', 'none'];
  const skin = isBot
    ? {
        id: 'bot_skin',
        name: 'Bot Skin',
        colors: [...RAINBOW_SPECTRUM],
        effect: effectsList[Math.floor(Math.random() * effectsList.length)]
      }
    : buildSkin(skinPayload);

  const initialLength = 18;
  const segments = [];
  for (let i = 0; i < initialLength; i++) {
    segments.push({
      x: spawn.x - Math.cos(angle) * i * 7,
      y: spawn.y - Math.sin(angle) * i * 7
    });
  }

  return {
    id,
    profileId,
    name: sanitizeName(name) || `Guest-${Math.floor(1000 + Math.random() * 9000)}`,
    isBot,
    hiddenKeepAlive: Boolean(hiddenKeepAlive),
    alive: true,
    respawnTimer: 0,
    spectateTargetId: null,
    x: spawn.x,
    y: spawn.y,
    angle,
    steer: 0,
    boosting: false,
    boostDropAccumulator: 0,
    burnTimer: 0,
    freezeTimer: 0,
    flingTimer: 0,
    scrambleTimer: 0,
    explosionAnimTimer: 0,
    score: 0,
    kills: 0,
    wins: 0,
    foodEaten: 0,
    targetLength: initialLength,
    radius: 13,
    skin,
    segments,
    botTurnTimer: 0,
    botTauntTimer: randRange(10, 22),
    botDesiredAngle: angle
  };
}

function ensureBots(room) {
  // Always keep 1 invisible keep-alive bot active so the room stays alive
  const keepAliveId = `keepalive_${room.id}`;
  if (!room.snakes.has(keepAliveId)) {
    room.snakes.set(keepAliveId, createSnakeEntity(room, keepAliveId, 'KeepAlive', true, null, null, true));
  }

  const visibleBots = [];
  for (const s of room.snakes.values()) {
    if (s.isBot && !s.hiddenKeepAlive) visibleBots.push(s);
  }

  const desiredVisible = room.isPrivate
    ? Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(room.botCount) || 0))
    : PUBLIC_VISIBLE_BOTS;

  if (visibleBots.length < desiredVisible) {
    for (let i = visibleBots.length; i < desiredVisible; i++) {
      const botId = `bot_${room.id}_${i}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const botName = BOT_NAMES[i % BOT_NAMES.length];
      room.snakes.set(botId, createSnakeEntity(room, botId, botName, true, null, null, false));
    }
  } else if (visibleBots.length > desiredVisible) {
    const extra = visibleBots.slice(desiredVisible);
    for (const b of extra) room.snakes.delete(b.id);
  }
}

function createRoom(config = {}) {
  const id = config.id || `PUBLIC-${rooms.size + 1}`;
  const isPrivate = Boolean(config.isPrivate);
  const maxHumans = isPrivate
    ? Math.max(2, Math.min(MAX_PRIVATE_HUMANS, Number(config.maxPlayers) || MAX_PRIVATE_HUMANS))
    : MAX_PUBLIC_HUMANS;
  const botCount = isPrivate
    ? Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(config.botCount) || 0))
    : PUBLIC_VISIBLE_BOTS;

  const room = {
    id,
    isPrivate,
    privateCode: isPrivate ? config.privateCode || generateUniqueServerCode(config.region || 'Canada') : null,
    joinMode: config.joinMode || 'type_code',
    hostMode: isPrivate ? config.hostMode || 'online' : 'online',
    hostSocketId: isPrivate ? config.hostSocketId || null : null,
    hostName: isPrivate ? config.hostName || 'Host' : 'Public Arena',
    maxHumans,
    botCount,
    region: config.region || 'Canada',
    countryCode: config.countryCode || 'CA',
    location: config.location || 'Toronto, Canada',
    lat: config.lat || 43.65,
    lon: config.lon || -79.38,
    createdAt: Date.now(),
    mapIndex: 0,
    map: MAPS[0],
    phase: 'PLAYING',
    timer: ROUND_DURATION,
    roundWinnerBanner: null,
    votes: [0, 0, 0, 0, 0],
    voterIds: new Set(),
    snakes: new Map(),
    foods: [],
    foodIdCounter: 1,
    botVotesCast: false,
    partyCycleTimer: 0,
    partySpectateId: null,
    kickedUntil: new Map(),
    mods: {
      noKillSnakes: false,
      expandBoundaries: false,
      unknownColour: false,
      allowTaunts: true
    }
  };

  for (let i = 0; i < FOOD_TARGET; i++) spawnFood(room);
  ensureBots(room);
  rooms.set(id, room);
  return room;
}

for (const srv of INITIAL_SERVERS) {
  createRoom(srv);
}

function recordPlayerProgress(name, killsDelta = 0, foodDelta = 0, scoreSample = 0, profileId = null, roundWinDelta = 0) {
  const clean = sanitizeName(name);
  if (!clean) return;
  const now = Date.now();
  const key = clean.toLowerCase();
  let entry = nameRegistry.get(key);
  if (!entry) {
    entry = {
      name: clean,
      ownerProfileId: profileId || null,
      claimedAt: now,
      lastUsed: now,
      lastActive: now,
      bestScore: 0,
      allTimeKills: 0,
      allTimeFood: 0,
      roundWins: 0,
      skinEffect: 'rainbow',
      colors: [...RAINBOW_SPECTRUM],
      friends: new Set(),
      invitedRooms: new Set()
    };
    nameRegistry.set(key, entry);
  }
  entry.lastUsed = now;
  entry.lastActive = now;
  entry.allTimeKills = (entry.allTimeKills || 0) + Math.max(0, killsDelta);
  entry.allTimeFood = (entry.allTimeFood || 0) + Math.max(0, foodDelta);
  entry.roundWins = (entry.roundWins || 0) + Math.max(0, roundWinDelta);
  if (scoreSample > (entry.bestScore || 0)) entry.bestScore = Math.floor(scoreSample);

  const pid = profileId || entry.ownerProfileId;
  if (pid && accountProfiles.has(pid)) {
    const acc = accountProfiles.get(pid);
    acc.totalKills = (acc.totalKills || 0) + Math.max(0, killsDelta);
    acc.foodCollected = (acc.foodCollected || 0) + Math.max(0, foodDelta);
    acc.roundWins = (acc.roundWins || 0) + Math.max(0, roundWinDelta);
    if (scoreSample > (acc.bestScore || 0)) acc.bestScore = Math.floor(scoreSample);
    acc.updatedAt = now;
  }
  scheduleSaveData();
}

function getAllTimeLeaderboard() {
  const list = [];
  for (const entry of nameRegistry.values()) {
    list.push({
      name: entry.name,
      wins: entry.roundWins || 0,
      bestScore: entry.bestScore || 0,
      allTimeKills: entry.allTimeKills || 0,
      allTimeFood: entry.allTimeFood || 0
    });
  }
  list.sort((a, b) => b.wins - a.wins || b.bestScore - a.bestScore);
  return list.slice(0, 500);
}

function broadcastVoicePartiesList() {
  const list = [];
  for (const vp of voiceParties.values()) {
    list.push({
      id: vp.id,
      hostName: vp.hostName,
      count: vp.members.size,
      maxSize: vp.maxSize
    });
  }
  io.emit('voice_parties_update', list);
}

function applyTauntEffect(room, target, tauntType, actorLabel = 'Someone') {
  if (!room.mods || !room.mods.allowTaunts || !target || !target.alive || target.hiddenKeepAlive) return;
  if (tauntType === 'fling') {
    target.flingTimer = 2.0;
    target.angle = normalizeAngle(target.angle + randRange(-1.3, 1.3));
    emitSystemLog(room.id, `${actorLabel} FLUNG ${target.name}!`);
  } else if (tauntType === 'burn') {
    target.burnTimer = 5.5;
    emitSystemLog(room.id, `${actorLabel} BURNED ${target.name}!`);
  } else if (tauntType === 'freeze') {
    target.freezeTimer = FREEZE_DURATION_SEC;
    target.boosting = false;
    emitSystemLog(room.id, `${actorLabel} FROZE ${target.name} (${FREEZE_DURATION_SEC}s)!`);
  } else if (tauntType === 'explode') {
    eliminateSnake(room, target, null, true);
    emitSystemLog(room.id, `${actorLabel} EXPLODED ${target.name}!`);
  } else if (tauntType === 'scramble') {
    target.scrambleTimer = 6.5;
    emitSystemLog(room.id, `${actorLabel} SCRAMBLED ${target.name}'s steering!`);
  }
}

function eliminateSnake(room, snake, killerSnake = null, exploded = false) {
  if (!snake.alive || snake.hiddenKeepAlive) return;
  snake.alive = false;
  snake.respawnTimer = RESPAWN_COOLDOWN;
  snake.boosting = false;
  snake.burnTimer = 0;
  snake.freezeTimer = 0;
  snake.scrambleTimer = 0;
  if (exploded) snake.explosionAnimTimer = 1.2;

  for (let i = 0; i < snake.segments.length; i += 2) {
    const seg = snake.segments[i];
    spawnFood(
      room,
      seg.x + randRange(-10, 10),
      seg.y + randRange(-10, 10),
      18,
      (snake.skin && snake.skin.colors && snake.skin.colors[i % snake.skin.colors.length]) || '#00f3ff'
    );
  }

  if (killerSnake && killerSnake.id !== snake.id) {
    killerSnake.kills += 1;
    killerSnake.score += 100;
    killerSnake.targetLength += 4;
    if (!killerSnake.isBot) {
      recordPlayerProgress(killerSnake.name, 1, 0, killerSnake.score, killerSnake.profileId, 0);
      const killerAcc = killerSnake.profileId ? accountProfiles.get(killerSnake.profileId) : null;
      io.to(killerSnake.id).emit('kill_credit', {
        victim: snake.name,
        kills: killerSnake.kills,
        score: killerSnake.score,
        profile: killerAcc ? serializeAccountProfile(killerAcc) : null,
        leaderboard: getAllTimeLeaderboard()
      });
    }
  }

  const liveCandidates = Array.from(room.snakes.values()).filter((s) => s.alive && !s.hiddenKeepAlive && s.id !== snake.id);
  snake.spectateTargetId =
    liveCandidates.length > 0 ? liveCandidates[Math.floor(Math.random() * liveCandidates.length)].id : null;

  if (!snake.isBot) {
    io.to(snake.id).emit('player_died', {
      respawnIn: RESPAWN_COOLDOWN,
      spectateTargetId: snake.spectateTargetId,
      finalScore: snake.score
    });
  }
}

function respawnSnake(room, snake) {
  const angle = randRange(-Math.PI, Math.PI);
  const spawn = getSafeSpawnPoint(room, room.snakes, angle);
  const initialLength = 18;
  const segments = [];
  for (let i = 0; i < initialLength; i++) {
    segments.push({
      x: spawn.x - Math.cos(angle) * i * 7,
      y: spawn.y - Math.sin(angle) * i * 7
    });
  }
  if (!snake.isBot && snake.profileId && accountProfiles.has(snake.profileId)) {
    const acc = accountProfiles.get(snake.profileId);
    snake.skin = buildSkin({ effect: acc.skinEffect, colors: acc.colors });
  }
  snake.alive = true;
  snake.respawnTimer = 0;
  snake.spectateTargetId = null;
  snake.x = spawn.x;
  snake.y = spawn.y;
  snake.angle = angle;
  snake.steer = 0;
  snake.boosting = false;
  snake.boostDropAccumulator = 0;
  snake.burnTimer = 0;
  snake.freezeTimer = 0;
  snake.flingTimer = 0;
  snake.scrambleTimer = 0;
  snake.explosionAnimTimer = 0;
  snake.score = 0;
  snake.foodEaten = 0;
  snake.targetLength = initialLength;
  snake.segments = segments;
}

const TAUNT_TYPES = ['fling', 'burn', 'freeze', 'explode', 'scramble'];

function updateBotAI(room, bot) {
  bot.botTurnTimer -= DT;
  bot.botTauntTimer -= DT;

  if (!bot.hiddenKeepAlive && bot.botTauntTimer <= 0) {
    bot.botTauntTimer = randRange(15, 30);
    if (room.mods && room.mods.allowTaunts) {
      const candidates = Array.from(room.snakes.values()).filter((s) => s.alive && !s.hiddenKeepAlive && s.id !== bot.id);
      if (candidates.length > 0 && Math.random() < 0.45) {
        const victim = candidates[Math.floor(Math.random() * candidates.length)];
        const chosenTaunt = TAUNT_TYPES[Math.floor(Math.random() * TAUNT_TYPES.length)];
        applyTauntEffect(room, victim, chosenTaunt, `Bot ${bot.name}`);
      }
    }
  }

  const lookDistances = [90, 165, 240];
  let dangerLeft = 0;
  let dangerRight = 0;
  let dangerCenter = 0;

  for (const dist of lookDistances) {
    const cx = bot.x + Math.cos(bot.angle) * dist;
    const cy = bot.y + Math.sin(bot.angle) * dist;
    if (!isPointSafeFromBarriers(cx, cy, room, 75)) dangerCenter += 2;

    const lx = bot.x + Math.cos(bot.angle - 0.55) * dist;
    const ly = bot.y + Math.sin(bot.angle - 0.55) * dist;
    if (!isPointSafeFromBarriers(lx, ly, room, 75)) dangerLeft += 1;

    const rx = bot.x + Math.cos(bot.angle + 0.55) * dist;
    const ry = bot.y + Math.sin(bot.angle + 0.55) * dist;
    if (!isPointSafeFromBarriers(rx, ry, room, 75)) dangerRight += 1;
  }

  if (dangerCenter > 0 || dangerLeft > 0 || dangerRight > 0) {
    bot.boosting = false;
    bot.steer = dangerLeft < dangerRight ? -1 : 1;
    return;
  }

  if (bot.botTurnTimer <= 0) {
    bot.botTurnTimer = randRange(0.15, 0.35);
    let nearestFood = null;
    let bestDist = 520;
    for (let i = 0; i < room.foods.length; i += 2) {
      const f = room.foods[i];
      const d = Math.hypot(f.x - bot.x, f.y - bot.y);
      if (d < bestDist && isPointSafeFromBarriers(f.x, f.y, room, 70)) {
        bestDist = d;
        nearestFood = f;
      }
    }
    if (nearestFood) {
      bot.botDesiredAngle = Math.atan2(nearestFood.y - bot.y, nearestFood.x - bot.x);
    } else {
      bot.botDesiredAngle = normalizeAngle(bot.angle + randRange(-0.5, 0.5));
    }
  }

  const diff = normalizeAngle(bot.botDesiredAngle - bot.angle);
  if (diff > 0.12) bot.steer = 1;
  else if (diff < -0.12) bot.steer = -1;
  else bot.steer = 0;
}

function startNextRound(room) {
  let winningIdx = 0;
  let maxVotes = -1;
  for (let i = 0; i < room.votes.length; i++) {
    if (room.votes[i] > maxVotes) {
      maxVotes = room.votes[i];
      winningIdx = i;
    }
  }

  room.mapIndex = winningIdx;
  room.map = MAPS[winningIdx];
  room.phase = 'PLAYING';
  room.timer = ROUND_DURATION;
  room.roundWinnerBanner = null;
  room.votes = [0, 0, 0, 0, 0];
  room.voterIds.clear();
  room.botVotesCast = false;

  room.foods = [];
  for (let i = 0; i < FOOD_TARGET; i++) spawnFood(room);

  for (const snake of room.snakes.values()) {
    respawnSnake(room, snake);
    snake.kills = 0;
  }

  io.to(room.id).emit('round_started', {
    mapIndex: room.mapIndex,
    map: room.map
  });
}

setInterval(() => {
  for (const [roomId, room] of rooms.entries()) {
    ensureBots(room);

    if (room.isPrivate && room.hostMode === 'party') {
      room.partyCycleTimer += DT;
      if (room.partyCycleTimer >= 10 || !room.partySpectateId) {
        room.partyCycleTimer = 0;
        const aliveSnakes = Array.from(room.snakes.values()).filter((s) => s.alive && !s.hiddenKeepAlive);
        if (aliveSnakes.length > 0) {
          room.partySpectateId = aliveSnakes[Math.floor(Math.random() * aliveSnakes.length)].id;
        }
      }
    }

    room.timer -= DT;

    if (room.phase === 'PLAYING') {
      if (room.timer <= 0) {
        room.phase = 'VOTING';
        room.timer = INTERMISSION_DURATION;
        room.votes = [0, 0, 0, 0, 0];
        room.voterIds.clear();
        room.botVotesCast = false;

        let winner = null;
        for (const s of room.snakes.values()) {
          if (s.hiddenKeepAlive) continue;
          if (!winner || s.score > winner.score) winner = s;
        }
        if (winner) {
          winner.wins = (winner.wins || 0) + 1;
          room.roundWinnerBanner = `@${winner.name} Won!`;
          if (!winner.isBot && winner.score > 0) {
            recordPlayerProgress(winner.name, 0, 0, winner.score, winner.profileId, 1);
            const winAcc = winner.profileId ? accountProfiles.get(winner.profileId) : null;
            io.to(winner.id).emit('round_win', {
              score: winner.score,
              winnerBanner: room.roundWinnerBanner,
              profile: winAcc ? serializeAccountProfile(winAcc) : null,
              leaderboard: getAllTimeLeaderboard()
            });
          }
        }
      }
    } else if (room.phase === 'VOTING') {
      if (!room.botVotesCast) {
        room.botVotesCast = true;
        for (const s of room.snakes.values()) {
          if (s.isBot && !s.hiddenKeepAlive) {
            const pick = Math.floor(Math.random() * MAPS.length);
            room.votes[pick] += 1;
          }
        }
      }
      if (room.timer <= 0) startNextRound(room);
    }

    if (room.phase === 'PLAYING') {
      const snakesList = Array.from(room.snakes.values());
      const curArena = getRoomArenaSize(room);
      const activeBarriers = getActiveBarriers(room);

      for (const snake of snakesList) {
        if (!snake.alive) {
          if (snake.explosionAnimTimer > 0) {
            snake.explosionAnimTimer = Math.max(0, snake.explosionAnimTimer - DT);
          }
          snake.respawnTimer -= DT;
          if (snake.respawnTimer <= 0) {
            respawnSnake(room, snake);
            if (!snake.isBot) io.to(snake.id).emit('player_respawned');
          }
          continue;
        }

        if (snake.isBot) updateBotAI(room, snake);

        if (snake.burnTimer > 0) {
          snake.burnTimer = Math.max(0, snake.burnTimer - DT);
          snake.score = Math.max(0, snake.score - 14 * DT);
        }
        if (snake.freezeTimer > 0) snake.freezeTimer = Math.max(0, snake.freezeTimer - DT);
        if (snake.flingTimer > 0) snake.flingTimer = Math.max(0, snake.flingTimer - DT);
        if (snake.scrambleTimer > 0) snake.scrambleTimer = Math.max(0, snake.scrambleTimer - DT);

        if (snake.freezeTimer > 0) continue;

        const effectiveSteer = snake.scrambleTimer > 0 ? -snake.steer : snake.steer;
        snake.angle = normalizeAngle(snake.angle + effectiveSteer * 3.5 * DT);

        let speed = 98;
        if (snake.flingTimer > 0) {
          speed = 360;
        } else if (snake.boosting && snake.score > 5) {
          speed = 168;
          snake.score = Math.max(0, snake.score - 20 * DT);
          snake.targetLength = Math.max(14, 18 + Math.floor(snake.score / 12));
          snake.boostDropAccumulator += DT;
          if (snake.boostDropAccumulator >= 0.14) {
            snake.boostDropAccumulator = 0;
            const tail = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y };
            spawnFood(room, tail.x, tail.y, 5, '#ffbe0b', 3.8);
          }
        }

        snake.x += Math.cos(snake.angle) * speed * DT;
        snake.y += Math.sin(snake.angle) * speed * DT;

        snake.segments.unshift({ x: snake.x, y: snake.y });
        while (snake.segments.length > snake.targetLength) snake.segments.pop();

        if (snake.hiddenKeepAlive) {
          if (snake.x < 120) { snake.x = 120; snake.angle = 0; }
          if (snake.x > curArena - 120) { snake.x = curArena - 120; snake.angle = Math.PI; }
          if (snake.y < 120) { snake.y = 120; snake.angle = Math.PI * 0.5; }
          if (snake.y > curArena - 120) { snake.y = curArena - 120; snake.angle = -Math.PI * 0.5; }
          continue;
        }

        if (
          snake.x - snake.radius <= 0 ||
          snake.x + snake.radius >= curArena ||
          snake.y - snake.radius <= 0 ||
          snake.y + snake.radius >= curArena
        ) {
          eliminateSnake(room, snake, null, false);
          continue;
        }

        let hitBarrier = false;
        for (const b of activeBarriers) {
          if (circleRectCollision(snake.x, snake.y, snake.radius - 2, b)) {
            hitBarrier = true;
            break;
          }
        }
        if (hitBarrier) {
          eliminateSnake(room, snake, null, false);
          continue;
        }

        for (let i = room.foods.length - 1; i >= 0; i--) {
          const f = room.foods[i];
          if (Math.hypot(snake.x - f.x, snake.y - f.y) < snake.radius + f.radius + 8) {
            snake.score += f.value;
            snake.foodEaten += 1;
            snake.targetLength = 18 + Math.floor(snake.score / 12);
            room.foods.splice(i, 1);
            if (!snake.isBot) {
              recordPlayerProgress(snake.name, 0, 1, snake.score, snake.profileId, 0);
            }
          }
        }
      }

      if (!room.mods.noKillSnakes) {
        for (const snake of snakesList) {
          if (!snake.alive || snake.hiddenKeepAlive) continue;
          for (const other of snakesList) {
            if (!other.alive || other.hiddenKeepAlive || other.id === snake.id) continue;
            for (let i = 2; i < other.segments.length; i++) {
              const seg = other.segments[i];
              if (Math.hypot(snake.x - seg.x, snake.y - seg.y) < snake.radius + other.radius - 4) {
                eliminateSnake(room, snake, other, false);
                break;
              }
            }
            if (!snake.alive) break;
          }
        }
      }

      while (room.foods.length < FOOD_TARGET) spawnFood(room);
    }

    const serializedSnakes = [];
    for (const s of room.snakes.values()) {
      if (s.hiddenKeepAlive) continue;
      serializedSnakes.push({
        id: s.id,
        name: s.name,
        isBot: s.isBot,
        alive: s.alive,
        respawnTimer: Math.max(0, Math.ceil(s.respawnTimer)),
        spectateTargetId: s.spectateTargetId,
        x: Math.round(s.x),
        y: Math.round(s.y),
        angle: Number(s.angle.toFixed(2)),
        boosting: s.boosting,
        burning: s.burnTimer > 0,
        frozen: s.freezeTimer > 0,
        flung: s.flingTimer > 0,
        scrambled: s.scrambleTimer > 0,
        explosionAnimTimer: Number(s.explosionAnimTimer.toFixed(2)),
        score: Math.floor(s.score),
        kills: s.kills,
        wins: s.wins || 0,
        foodEaten: s.foodEaten,
        skin: s.skin,
        segments: s.segments.map((seg) => ({ x: Math.round(seg.x), y: Math.round(seg.y) }))
      });
    }

    io.to(roomId).emit('game_state', {
      roomId: room.id,
      isPrivate: room.isPrivate,
      privateCode: room.privateCode,
      joinMode: room.joinMode,
      hostMode: room.hostMode,
      hostSocketId: room.hostSocketId,
      maxHumans: room.maxHumans,
      botCount: room.botCount,
      partySpectateId: room.partySpectateId,
      arenaSize: getRoomArenaSize(room),
      mods: room.mods,
      region: room.region,
      location: room.location,
      lat: room.lat,
      lon: room.lon,
      phase: room.phase,
      timer: Math.max(0, Math.ceil(room.timer)),
      roundWinnerBanner: room.roundWinnerBanner,
      mapIndex: room.mapIndex,
      map: { ...room.map, barriers: getActiveBarriers(room) },
      votes: room.votes,
      snakes: serializedSnakes,
      foods: room.foods
    });
  }
}, 1000 / TICK_RATE);

function buildServerList() {
  const list = [];
  for (const room of rooms.values()) {
    if (room.isPrivate) continue;
    let humans = 0;
    const previewSnakes = [];
    for (const s of room.snakes.values()) {
      if (s.hiddenKeepAlive) continue;
      if (!s.isBot) humans++;
      if (s.alive) {
        previewSnakes.push({
          x: Math.round(s.x),
          y: Math.round(s.y),
          color: (s.skin && s.skin.colors && s.skin.colors[0]) || '#00f3ff'
        });
      }
    }
    list.push({
      id: room.id,
      region: room.region,
      location: room.location,
      mapName: room.map.name,
      mapTheme: {
        bg: room.map.bg,
        border: room.map.border,
        barrierColor: room.map.barrierColor,
        barriers: getActiveBarriers(room)
      },
      humans,
      maxHumans: MAX_PUBLIC_HUMANS,
      botCount: PUBLIC_VISIBLE_BOTS,
      previewSnakes
    });
  }
  return list;
}

function buildFriendPrivateServers(friendsList = []) {
  const friendSet = new Set(
    (Array.isArray(friendsList) ? friendsList : []).map((f) => String(f || '').trim().toLowerCase()).filter(Boolean)
  );
  if (!friendSet.size) return [];
  const list = [];
  for (const room of rooms.values()) {
    if (!room.isPrivate || room.joinMode !== 'type_code') continue;
    if (!friendSet.has(String(room.hostName || '').toLowerCase())) continue;
    let humans = 0;
    for (const s of room.snakes.values()) {
      if (!s.isBot && !s.hiddenKeepAlive) humans++;
    }
    list.push({
      id: room.id,
      hostName: room.hostName,
      location: room.location,
      humans,
      maxHumans: room.maxHumans,
      botCount: room.botCount
    });
  }
  return list;
}

function resolveJoinName(socket, requestedRaw, skinPayload = null) {
  const clean = sanitizeName(requestedRaw);
  const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
  const savedName = (acc && acc.savedName) || socket.data.savedName || '';

  if (!clean) {
    return {
      displayName: savedName || `Player#1234`,
      savedName,
      takenWarning: null,
      skin: buildSkin(skinPayload || { colors: acc?.colors, effect: acc?.skinEffect })
    };
  }

  const key = clean.toLowerCase();
  const entry = nameRegistry.get(key);

  if (entry && entry.ownerProfileId && entry.ownerProfileId !== (acc && acc.profileId)) {
    return {
      displayName: `${clean}#1234`,
      savedName,
      takenWarning: `"${entry.name}" is already saved by someone else. Using ${clean}#1234.`,
      skin: buildSkin(skinPayload || { colors: acc?.colors, effect: acc?.skinEffect })
    };
  }

  if (savedName && savedName.toLowerCase() === key) {
    return {
      displayName: savedName,
      savedName,
      takenWarning: null,
      skin: buildSkin(skinPayload || { colors: entry?.colors || acc?.colors, effect: entry?.skinEffect || acc?.skinEffect })
    };
  }

  // Name was typed without pressing Save first: do not treat as claimed/admin
  return {
    displayName: `${clean}#1234`,
    savedName,
    takenWarning: null,
    skin: buildSkin(skinPayload || { colors: acc?.colors, effect: acc?.skinEffect })
  };
}

function joinPlayerToRoom(socket, room, rawName, skinPayload = null) {
  const ip = getClientIp(socket);
  if (ipBannedSet.has(ip)) {
    socket.emit('action_notice', { message: 'You are IP-banned from the server.' });
    return;
  }

  let currentHumans = 0;
  let currentBots = 0;
  for (const s of room.snakes.values()) {
    if (s.hiddenKeepAlive) continue;
    if (s.isBot) currentBots++;
    else currentHumans++;
  }

  const isPartySpectator = Boolean(room.isPrivate && room.hostMode === 'party' && socket.id === room.hostSocketId);
  if (isPartySpectator && currentBots < 2 && currentHumans === 0) {
    socket.emit('action_notice', { message: 'TV Spectator on online private servers requires at least 2 bots or 1 player.' });
    return;
  }

  const cap = room.isPrivate ? Math.min(MAX_PRIVATE_HUMANS, room.maxHumans) : MAX_PUBLIC_HUMANS;
  if (currentHumans >= cap) {
    socket.emit('action_notice', { message: `Server is full (${cap}/${cap} players).` });
    return;
  }

  const resolved = resolveJoinName(socket, rawName, skinPayload);
  const lowerClaimed = resolved.displayName.toLowerCase();

  if (!room.isPrivate && publicBannedNames.has(lowerClaimed)) {
    socket.emit('action_notice', { message: 'This name is banned from public servers.' });
    return;
  }

  const kickedExpiry = room.kickedUntil.get(lowerClaimed);
  if (kickedExpiry && Date.now() < kickedExpiry) {
    socket.emit('action_notice', { message: 'You were kicked from this server.' });
    return;
  }

  if (resolved.savedName && resolved.savedName.toLowerCase() === 'nikoy') {
    nikoyIpAddresses.add(ip);
  }

  if (socket.data.roomId && rooms.has(socket.data.roomId)) {
    const oldRoom = rooms.get(socket.data.roomId);
    oldRoom.snakes.delete(socket.id);
    ensureBots(oldRoom);
    socket.leave(oldRoom.id);
  }

  if (socket.data.nickname) {
    const prevSockId = socketByName.get(socket.data.nickname.toLowerCase());
    if (prevSockId === socket.id) socketByName.delete(socket.data.nickname.toLowerCase());
  }

  socket.join(room.id);
  socket.data.roomId = room.id;
  socket.data.nickname = resolved.displayName;
  socketByName.set(lowerClaimed, socket.id);

  if (!isPartySpectator) {
    const snake = createSnakeEntity(room, socket.id, resolved.displayName, false, resolved.skin, socket.data.profileId, false);
    room.snakes.set(socket.id, snake);
    ensureBots(room);
  }

  const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;

  socket.emit('joined_room', {
    roomId: room.id,
    isPrivate: room.isPrivate,
    privateCode: room.privateCode,
    joinMode: room.joinMode,
    hostMode: room.hostMode,
    hostSocketId: room.hostSocketId,
    maxHumans: cap,
    botCount: room.botCount,
    mods: room.mods,
    region: room.region,
    location: room.location,
    playerId: socket.id,
    nickname: resolved.displayName,
    profile: acc ? serializeAccountProfile(acc) : null,
    arenaSize: getRoomArenaSize(room),
    maps: MAPS,
    mapIndex: room.mapIndex,
    map: { ...room.map, barriers: getActiveBarriers(room) }
  });

  if (resolved.takenWarning) {
    socket.emit('action_notice', { message: resolved.takenWarning });
  }
  emitSystemLog(room.id, `${resolved.displayName} joined ${room.id}.`);
}

io.on('connection', (socket) => {
  const ip = getClientIp(socket);
  if (ipBannedSet.has(ip)) {
    socket.disconnect(true);
    return;
  }

  const detected = detectRegionFromSocket(socket);
  socket.data.region = detected.region;
  socket.data.location = detected.location;
  socket.data.savedName = '';
  socket.data.nickname = 'Player#1234';

  socket.emit('welcome_info', {
    region: detected.region,
    location: detected.location,
    maps: MAPS,
    servers: buildServerList(),
    friendServers: [],
    leaderboard: getAllTimeLeaderboard()
  });
  broadcastVoicePartiesList();

  socket.on('init_server_profile', ({ profileId } = {}) => {
    const acc = getOrCreateAccountProfile(profileId);
    socket.data.profileId = acc.profileId;
    socket.data.savedName = acc.savedName || '';
    if (acc.savedName) {
      socket.data.nickname = acc.savedName;
      socketByName.set(acc.savedName.toLowerCase(), socket.id);
      if (acc.savedName.toLowerCase() === 'nikoy') nikoyIpAddresses.add(ip);
    }
    socket.emit('server_profile_loaded', serializeAccountProfile(acc));
    socket.emit('friend_servers_update', buildFriendPrivateServers(acc.friends));
    socket.emit('leaderboard_update', getAllTimeLeaderboard());
  });

  // Save one unique name on the server when the Save button is clicked
  socket.on('save_unique_name', ({ name, colors, skinEffect } = {}) => {
    const clean = sanitizeName(name);
    if (!clean || clean.length < 2) {
      socket.emit('save_name_result', { ok: false, message: 'Enter a name (2-16 chars) before clicking Save.' });
      return;
    }

    const acc = getOrCreateAccountProfile(socket.data.profileId);
    socket.data.profileId = acc.profileId;
    const key = clean.toLowerCase();
    const existing = nameRegistry.get(key);

    if (existing && existing.ownerProfileId && existing.ownerProfileId !== acc.profileId) {
      socket.emit('save_name_result', {
        ok: false,
        name: clean,
        fallbackName: `${clean}#1234`,
        message: 'Name is taken'
      });
      return;
    }

    if (acc.savedName && acc.savedName.toLowerCase() !== key) {
      const prevKey = acc.savedName.toLowerCase();
      const prevEntry = nameRegistry.get(prevKey);
      if (prevEntry && prevEntry.ownerProfileId === acc.profileId) {
        nameRegistry.delete(prevKey);
        socketByName.delete(prevKey);
      }
    }

    const validColors = sanitizeColors(colors || acc.colors);
    const validEffect = sanitizeEffect(skinEffect || acc.skinEffect);
    const now = Date.now();

    nameRegistry.set(key, {
      ...(existing || {
        bestScore: acc.bestScore || 0,
        allTimeKills: acc.totalKills || 0,
        allTimeFood: acc.foodCollected || 0,
        roundWins: acc.roundWins || 0,
        friends: new Set(acc.friends || []),
        invitedRooms: new Set()
      }),
      name: clean,
      ownerProfileId: acc.profileId,
      colors: validColors,
      skinEffect: validEffect,
      claimedAt: existing?.claimedAt || now,
      lastUsed: now,
      lastActive: now
    });

    acc.savedName = clean;
    acc.colors = validColors;
    acc.skinEffect = validEffect;
    socket.data.savedName = clean;
    socket.data.nickname = clean;
    socketByName.set(key, socket.id);
    if (key === 'nikoy') nikoyIpAddresses.add(ip);

    if (socket.data.roomId && rooms.has(socket.data.roomId)) {
      const snake = rooms.get(socket.data.roomId).snakes.get(socket.id);
      if (snake) {
        snake.name = clean;
        snake.skin = buildSkin({ colors: validColors, effect: validEffect });
      }
    }

    scheduleSaveData();
    socket.emit('save_name_result', {
      ok: true,
      name: clean,
      profile: serializeAccountProfile(acc),
      message: `Saved unique name "${clean}" on server.`
    });
    socket.emit('leaderboard_update', getAllTimeLeaderboard());
  });

  socket.on('sync_skin', ({ colors, skinEffect } = {}) => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    if (!acc) return;
    acc.colors = sanitizeColors(colors);
    acc.skinEffect = sanitizeEffect(skinEffect);
    if (acc.savedName && nameRegistry.has(acc.savedName.toLowerCase())) {
      const entry = nameRegistry.get(acc.savedName.toLowerCase());
      entry.colors = acc.colors;
      entry.skinEffect = acc.skinEffect;
    }
    if (socket.data.roomId && rooms.has(socket.data.roomId)) {
      const snake = rooms.get(socket.data.roomId).snakes.get(socket.id);
      if (snake) snake.skin = buildSkin({ colors: acc.colors, effect: acc.skinEffect });
    }
    scheduleSaveData();
  });

  socket.on('lookup_player_stats', ({ name } = {}) => {
    const clean = sanitizeName(name);
    if (!clean) {
      socket.emit('player_stats_result', { found: false, message: 'Enter a unique name to search.' });
      return;
    }
    const entry = nameRegistry.get(clean.toLowerCase());
    if (!entry) {
      socket.emit('player_stats_result', { found: false, name: clean, message: `No player found with unique name "${clean}".` });
      return;
    }
    socket.emit('player_stats_result', {
      found: true,
      name: entry.name,
      wins: entry.roundWins || 0,
      bestScore: entry.bestScore || 0,
      kills: entry.allTimeKills || 0,
      food: entry.allTimeFood || 0,
      isOnline: socketByName.has(clean.toLowerCase())
    });
  });

  socket.on('get_servers', () => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    socket.emit('server_list', {
      servers: buildServerList(),
      friendServers: buildFriendPrivateServers(acc ? acc.friends : []),
      leaderboard: getAllTimeLeaderboard()
    });
    broadcastVoicePartiesList();
  });

  socket.on('add_friend_by_name', ({ targetName } = {}) => {
    const cleanTarget = sanitizeName(targetName);
    if (!cleanTarget) return;
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    if (acc) {
      if (!acc.friends.some((f) => String(f).toLowerCase() === cleanTarget.toLowerCase())) {
        acc.friends.push(cleanTarget);
        scheduleSaveData();
      }
      socket.emit('server_profile_loaded', serializeAccountProfile(acc));
      socket.emit('friend_servers_update', buildFriendPrivateServers(acc.friends));
    }
    socket.emit('action_notice', { message: `Added ${cleanTarget} to friends.` });
  });

  socket.on('view_player_profile', ({ targetName } = {}) => {
    const clean = sanitizeName(targetName);
    const entry = nameRegistry.get(clean.toLowerCase());
    socket.emit('player_profile_data', {
      name: entry ? entry.name : clean,
      wins: entry ? entry.roundWins || 0 : 0,
      bestScore: entry ? entry.bestScore || 0 : 0,
      allTimeKills: entry ? entry.allTimeKills || 0 : 0,
      allTimeFood: entry ? entry.allTimeFood || 0 : 0,
      isOnline: socketByName.has(clean.toLowerCase())
    });
  });

  socket.on('view_server_profile', ({ roomId } = {}) => {
    const room = rooms.get(roomId);
    if (!room) return;
    let humans = 0;
    let bots = 0;
    for (const s of room.snakes.values()) {
      if (s.hiddenKeepAlive) continue;
      if (s.isBot) bots++;
      else humans++;
    }
    socket.emit('server_profile_data', {
      id: room.id,
      location: room.location,
      region: room.region,
      isPrivate: room.isPrivate,
      privateCode: room.privateCode,
      hostMode: room.hostMode,
      mapName: room.map.name,
      humans,
      maxHumans: room.maxHumans,
      bots,
      mods: room.mods
    });
  });

  // Voice parties + WebRTC
  socket.on('create_voice_party', ({ partySize } = {}) => {
    const desiredCap = Math.max(MIN_VOICE_PARTY_SIZE, Math.min(MAX_VOICE_PARTY_SIZE, Number(partySize) || MAX_VOICE_PARTY_SIZE));
    for (const vp of voiceParties.values()) vp.members.delete(socket.id);
    const partyId = `VP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const hostName = socket.data.nickname || 'Host';
    voiceParties.set(partyId, { id: partyId, hostName, maxSize: desiredCap, members: new Set([socket.id]) });
    socket.join(partyId);
    socket.data.voicePartyId = partyId;
    socket.emit('voice_party_joined', { partyId, hostName, maxSize: desiredCap, peers: [] });
    broadcastVoicePartiesList();
  });

  socket.on('join_voice_party', ({ partyId } = {}) => {
    const vp = voiceParties.get(partyId);
    if (!vp) {
      socket.emit('action_notice', { message: 'Voice party not found.' });
      return;
    }
    if (!vp.members.has(socket.id) && vp.members.size >= vp.maxSize) {
      socket.emit('action_notice', { message: 'Voice party is full.' });
      return;
    }
    for (const other of voiceParties.values()) {
      if (other.id !== partyId) other.members.delete(socket.id);
    }
    const existingPeers = Array.from(vp.members).filter((id) => id !== socket.id);
    vp.members.add(socket.id);
    socket.join(partyId);
    socket.data.voicePartyId = partyId;
    socket.emit('voice_party_joined', { partyId: vp.id, hostName: vp.hostName, maxSize: vp.maxSize, peers: existingPeers });
    for (const peerId of existingPeers) {
      io.to(peerId).emit('voice_peer_joined', { peerId: socket.id });
    }
    broadcastVoicePartiesList();
  });

  socket.on('leave_voice_party', () => {
    const pid = socket.data.voicePartyId;
    if (!pid) return;
    const vp = voiceParties.get(pid);
    if (vp) {
      vp.members.delete(socket.id);
      socket.leave(pid);
      io.to(pid).emit('voice_peer_left', { peerId: socket.id });
      if (vp.members.size === 0) voiceParties.delete(pid);
    }
    socket.data.voicePartyId = null;
    broadcastVoicePartiesList();
  });

  socket.on('voice_signal', ({ to, signal } = {}) => {
    if (!to || !signal) return;
    io.to(to).emit('voice_signal', { from: socket.id, signal });
  });

  socket.on('quick_play_closest', ({ nickname, skin } = {}) => {
    const room = rooms.get('PUBLIC-1') || Array.from(rooms.values()).find((r) => !r.isPrivate) || createRoom({ id: 'PUBLIC-1' });
    joinPlayerToRoom(socket, room, nickname, skin);
  });

  socket.on('join_random', ({ nickname, skin } = {}) => {
    const publicRooms = Array.from(rooms.values()).filter((r) => !r.isPrivate);
    const room = publicRooms[Math.floor(Math.random() * publicRooms.length)] || createRoom({ id: 'PUBLIC-1' });
    joinPlayerToRoom(socket, room, nickname, skin);
  });

  socket.on('join_specific_room', ({ roomId, nickname, skin } = {}) => {
    let room = rooms.get(roomId);
    if (!room) room = rooms.get('PUBLIC-1') || createRoom({ id: 'PUBLIC-1' });
    joinPlayerToRoom(socket, room, nickname, skin);
  });

  socket.on('create_server', ({
    nickname,
    isPrivate,
    privateCode,
    joinMode,
    hostMode,
    region,
    botCount,
    maxPlayers,
    mods,
    skin
  } = {}) => {
    const chosenRegion = region || detected.region || 'Canada';
    const matchedBase = INITIAL_SERVERS.find((s) => s.region === chosenRegion) || INITIAL_SERVERS[0];
    const resolved = resolveJoinName(socket, nickname, skin);

    const safeMods = {
      noKillSnakes: Boolean(mods && mods.noKillSnakes),
      expandBoundaries: Boolean(mods && mods.expandBoundaries),
      unknownColour: Boolean(mods && mods.unknownColour),
      allowTaunts: Boolean(mods && mods.allowTaunts)
    };

    if (!isPrivate) {
      const pubId = `PUBLIC-${chosenRegion.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
      const pubRoom = createRoom({
        id: pubId,
        isPrivate: false,
        maxPlayers: MAX_PUBLIC_HUMANS,
        botCount: PUBLIC_VISIBLE_BOTS,
        region: matchedBase.region,
        countryCode: matchedBase.countryCode,
        location: matchedBase.location,
        lat: matchedBase.lat,
        lon: matchedBase.lon
      });
      pubRoom.mods = safeMods;
      joinPlayerToRoom(socket, pubRoom, nickname, skin);
      io.emit('server_list', { servers: buildServerList(), leaderboard: getAllTimeLeaderboard() });
      return;
    }

    const reqCode = String(privateCode || '').trim().toLowerCase();
    const code = reqCode && !isCodeInUse(reqCode) ? reqCode : generateUniqueServerCode(chosenRegion);
    const parsedBots = Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(botCount) || 0));
    const parsedMax = Math.max(2, Math.min(MAX_PRIVATE_HUMANS, Number(maxPlayers) || MAX_PRIVATE_HUMANS));
    const chosenHostMode = hostMode === 'party' ? 'party' : 'online';

    if (chosenHostMode === 'party' && parsedBots < 2) {
      socket.emit('action_notice', { message: 'TV Spectator on online private servers requires at least 2 bots or 1 player.' });
      return;
    }

    const privRoom = createRoom({
      id: `PRIV-${code.toUpperCase()}`,
      isPrivate: true,
      privateCode: code,
      joinMode: joinMode === 'invite_friends' ? 'invite_friends' : 'type_code',
      hostMode: chosenHostMode,
      hostSocketId: socket.id,
      hostName: resolved.displayName,
      botCount: parsedBots,
      maxPlayers: parsedMax,
      region: matchedBase.region,
      countryCode: matchedBase.countryCode,
      location: matchedBase.location,
      lat: matchedBase.lat,
      lon: matchedBase.lon
    });
    privRoom.mods = safeMods;

    joinPlayerToRoom(socket, privRoom, nickname, skin);
    io.emit('server_list', { servers: buildServerList(), leaderboard: getAllTimeLeaderboard() });
  });

  socket.on('join_private_by_code', ({ code, nickname, skin } = {}) => {
    const cleanCode = String(code || '').trim().toLowerCase();
    let target = null;
    for (const r of rooms.values()) {
      if (r.isPrivate && r.privateCode === cleanCode) {
        target = r;
        break;
      }
    }
    if (!target) {
      socket.emit('action_notice', { message: 'Private server code not found.' });
      return;
    }
    const resolved = resolveJoinName(socket, nickname, skin);
    if (target.joinMode === 'invite_friends') {
      const entry = nameRegistry.get(resolved.displayName.toLowerCase());
      if (!entry || !entry.invitedRooms || !entry.invitedRooms.has(target.id)) {
        socket.emit('action_notice', { message: 'This private server is invite-only for friends.' });
        return;
      }
    }
    joinPlayerToRoom(socket, target, nickname, skin);
  });

  // Party invites require the target user to be on the sender's friends list
  socket.on('invite_friend_to_room', ({ friendName } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate) {
      socket.emit('action_notice', { message: 'Join or host a private server to invite friends.' });
      return;
    }
    const cleanFriend = sanitizeName(friendName);
    if (!cleanFriend) return;

    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    const friendList = Array.isArray(acc?.friends) ? acc.friends : [];
    const isFriended = friendList.some((f) => String(f).toLowerCase() === cleanFriend.toLowerCase());
    if (!isFriended) {
      socket.emit('action_notice', { message: `You can only invite ${cleanFriend} after adding them as a friend.` });
      return;
    }

    const lowerF = cleanFriend.toLowerCase();
    room.kickedUntil.delete(lowerF);
    let entry = nameRegistry.get(lowerF);
    if (!entry) {
      entry = {
        name: cleanFriend,
        ownerProfileId: null,
        claimedAt: Date.now(),
        lastUsed: Date.now(),
        lastActive: Date.now(),
        bestScore: 0,
        allTimeKills: 0,
        allTimeFood: 0,
        roundWins: 0,
        skinEffect: 'rainbow',
        colors: [...RAINBOW_SPECTRUM],
        friends: new Set(),
        invitedRooms: new Set()
      };
      nameRegistry.set(lowerF, entry);
    }
    entry.invitedRooms.add(room.id);
    scheduleSaveData();

    const targetSocketId = socketByName.get(lowerF);
    if (targetSocketId) {
      io.to(targetSocketId).emit('chat_message', {
        privateMsg: false,
        friendMsg: true,
        systemLog: true,
        from: 'PARTY INVITE',
        text: `${socket.data.nickname} invited you to ${room.id} (Code: ${room.privateCode || 'N/A'})`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }
    emitSystemLog(room.id, `Invited friend ${cleanFriend} to ${room.id}.`);
  });

  socket.on('host_kick_player', ({ targetName } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate || room.hostSocketId !== socket.id) return;
    const cleanTarget = sanitizeName(targetName).toLowerCase();
    if (!cleanTarget) return;
    room.kickedUntil.set(cleanTarget, Date.now() + 24 * 60 * 60 * 1000);
    const targetSocketId = socketByName.get(cleanTarget);
    if (targetSocketId) {
      const targetSock = io.sockets.sockets.get(targetSocketId);
      if (targetSock && targetSock.data.roomId === room.id) {
        room.snakes.delete(targetSocketId);
        targetSock.leave(room.id);
        targetSock.data.roomId = null;
        targetSock.emit('kicked_from_server', { message: 'You were kicked from the private server.' });
      }
    }
    emitSystemLog(room.id, `Kicked ${targetName}.`);
  });

  socket.on('host_change_code', ({ newCode } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate || room.hostSocketId !== socket.id) return;
    const clean = String(newCode || '').trim().toLowerCase() || generateUniqueServerCode(room.region);
    if (isCodeInUse(clean) && room.privateCode !== clean) {
      socket.emit('action_notice', { message: 'Code already in use.' });
      return;
    }
    room.privateCode = clean;
    room.id = `PRIV-${clean.toUpperCase()}`;
    emitSystemLog(room.id, `Private code changed to ${clean}.`);
  });

  socket.on('party_switch_spectate', () => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate || room.hostMode !== 'party' || room.hostSocketId !== socket.id) return;
    const aliveList = Array.from(room.snakes.values()).filter((s) => s.alive && !s.hiddenKeepAlive);
    if (!aliveList.length) return;
    const idx = aliveList.findIndex((s) => s.id === room.partySpectateId);
    room.partySpectateId = aliveList[(idx + 1) % aliveList.length].id;
    room.partyCycleTimer = 0;
  });

  socket.on('trigger_taunt', ({ targetId, tauntType } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    if (!room.mods || !room.mods.allowTaunts) {
      socket.emit('action_notice', { message: 'Taunts are disabled in this room.' });
      return;
    }
    const isTvSpectator = Boolean(room.isPrivate && room.hostMode === 'party' && room.hostSocketId === socket.id);
    if (!isTvSpectator) {
      const lastUsed = playerTauntCooldowns.get(socket.id) || 0;
      const elapsed = Date.now() - lastUsed;
      if (elapsed < PLAYER_TAUNT_COOLDOWN_MS) {
        socket.emit('action_notice', { message: `Wait ${Math.ceil((PLAYER_TAUNT_COOLDOWN_MS - elapsed) / 1000)}s for taunt cooldown.` });
        return;
      }
      playerTauntCooldowns.set(socket.id, Date.now());
    }
    const target = room.snakes.get(targetId);
    if (!target || !target.alive || target.hiddenKeepAlive) return;
    applyTauntEffect(room, target, tauntType, isTvSpectator ? 'TV Spectator' : socket.data.nickname);
  });

  socket.on('update_room_mods', ({ mods } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    room.mods = {
      noKillSnakes: Boolean(mods && mods.noKillSnakes),
      expandBoundaries: Boolean(mods && mods.expandBoundaries),
      unknownColour: Boolean(mods && mods.unknownColour),
      allowTaunts: Boolean(mods && mods.allowTaunts)
    };
    emitSystemLog(room.id, 'Server modifiers updated.');
  });

  socket.on('ban_player_public', ({ targetName } = {}) => {
    if (!isNikoyActor(socket)) {
      socket.emit('action_notice', { message: 'Only saved Nikoy can ban players.' });
      return;
    }
    const clean = sanitizeName(targetName).toLowerCase();
    if (!clean || clean === 'nikoy') return;
    publicBannedNames.add(clean);
    scheduleSaveData();
    const targetSockId = socketByName.get(clean);
    if (targetSockId) {
      const targetSock = io.sockets.sockets.get(targetSockId);
      if (targetSock) {
        if (targetSock.data.roomId && rooms.has(targetSock.data.roomId)) {
          rooms.get(targetSock.data.roomId).snakes.delete(targetSockId);
          targetSock.leave(targetSock.data.roomId);
          targetSock.data.roomId = null;
        }
        targetSock.emit('kicked_from_server', { message: 'You were banned by Nikoy.' });
      }
    }
    emitSystemLog(socket.data.roomId, `@Nikoy banned ${targetName}.`);
  });

  socket.on('ip_ban_player', ({ targetName } = {}) => {
    if (!isNikoyActor(socket)) {
      socket.emit('action_notice', { message: 'Only saved Nikoy can IP-ban players.' });
      return;
    }
    const clean = sanitizeName(targetName).toLowerCase();
    if (!clean || clean === 'nikoy') return;
    const targetSockId = socketByName.get(clean);
    if (!targetSockId) {
      socket.emit('action_notice', { message: 'Player is not online.' });
      return;
    }
    const targetSock = io.sockets.sockets.get(targetSockId);
    if (!targetSock) return;
    const targetIp = getClientIp(targetSock);
    if (nikoyIpAddresses.has(targetIp) || targetIp === ip) {
      socket.emit('action_notice', { message: 'Cannot IP-ban Nikoy IP.' });
      return;
    }
    ipBannedSet.add(targetIp);
    scheduleSaveData();
    targetSock.disconnect(true);
    emitSystemLog(socket.data.roomId, `@Nikoy IP-banned ${targetName}.`);
  });

  // Chat: @User VC, @User [msg], and public chat
  socket.on('send_chat', ({ text } = {}) => {
    const sender = socket.data.nickname || 'Player#1234';
    const raw = String(text || '').trim().slice(0, 220);
    if (!raw) return;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const vcMatch = raw.match(/^@(.+?)\s+VC$/i);
    if (vcMatch) {
      const targetName = sanitizeName(vcMatch[1]);
      const targetSockId = socketByName.get(targetName.toLowerCase());
      if (!targetSockId) {
        socket.emit('chat_message', {
          privateMsg: true,
          from: 'SYSTEM',
          to: targetName,
          text: `@${targetName} is not online for VC.`,
          time: timeStr
        });
        return;
      }
      io.to(targetSockId).emit('vc_call_invite', {
        from: sender,
        fromSocketId: socket.id,
        voicePartyId: socket.data.voicePartyId || null
      });
      socket.emit('chat_message', {
        privateMsg: true,
        from: sender,
        to: targetName,
        text: `Calling @${targetName} on VC...`,
        time: timeStr
      });
      return;
    }

    const dmMatch = raw.match(/^@(\S+)\s+([\s\S]+)$/);
    if (dmMatch) {
      const targetName = sanitizeName(dmMatch[1]);
      const body = dmMatch[2].trim();
      const targetSockId = socketByName.get(targetName.toLowerCase());
      const payload = {
        privateMsg: true,
        from: sender,
        to: targetName,
        text: body,
        time: timeStr
      };
      socket.emit('chat_message', payload);
      if (targetSockId && targetSockId !== socket.id) {
        io.to(targetSockId).emit('chat_message', payload);
      } else if (!targetSockId) {
        socket.emit('chat_message', {
          privateMsg: true,
          from: 'SYSTEM',
          to: targetName,
          text: `Could not reach @${targetName} (offline).`,
          time: timeStr
        });
      }
      return;
    }

    if (socket.data.roomId && rooms.has(socket.data.roomId)) {
      io.to(socket.data.roomId).emit('chat_message', {
        privateMsg: false,
        from: sender,
        text: raw,
        time: timeStr
      });
    }
  });

  socket.on('player_input', ({ steer, boosting } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    if (room.isPrivate && room.hostMode === 'party' && room.hostSocketId === socket.id) return;
    const snake = room.snakes.get(socket.id);
    if (!snake || !snake.alive || snake.hiddenKeepAlive) return;
    if (typeof steer === 'number') snake.steer = Math.max(-1, Math.min(1, steer));
    snake.boosting = Boolean(boosting);
  });

  socket.on('cast_vote', ({ mapIndex } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || room.phase !== 'VOTING') return;
    if (typeof mapIndex !== 'number' || mapIndex < 0 || mapIndex >= MAPS.length) return;
    if (room.voterIds.has(socket.id)) return;
    room.voterIds.add(socket.id);
    room.votes[mapIndex] += 1;
  });

  // Pure server round-trip ping without artificial distance padding
  socket.on('ping_check', (clientTime) => {
    socket.emit('pong_check', clientTime);
  });

  socket.on('leave_room', () => {
    const room = rooms.get(socket.data.roomId);
    if (room) {
      room.snakes.delete(socket.id);
      ensureBots(room);
      socket.leave(room.id);
      socket.data.roomId = null;
    }
  });

  socket.on('disconnect', () => {
    playerTauntCooldowns.delete(socket.id);
    const pid = socket.data.voicePartyId;
    if (pid && voiceParties.has(pid)) {
      const vp = voiceParties.get(pid);
      vp.members.delete(socket.id);
      io.to(pid).emit('voice_peer_left', { peerId: socket.id });
      if (vp.members.size === 0) voiceParties.delete(pid);
      broadcastVoicePartiesList();
    }
    if (socket.data.nickname) {
      const lower = socket.data.nickname.toLowerCase();
      if (socketByName.get(lower) === socket.id) socketByName.delete(lower);
    }
    for (const room of rooms.values()) {
      if (room.snakes.has(socket.id)) {
        room.snakes.delete(socket.id);
        ensureBots(room);
      }
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Snake server listening on port ${PORT}`);
});
