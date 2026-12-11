const express = require('express');
const http = require('http');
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

// ==========================================
// GAME CONSTANTS & MAPS
// ==========================================
const BASE_ARENA_SIZE = 3200;
const EXPANDED_ARENA_SIZE = 4400;
const TICK_RATE = 30;
const DT = 1 / TICK_RATE;
const ROUND_DURATION = 300;
const INTERMISSION_DURATION = 15;
const RESPAWN_COOLDOWN = 5;
const MAX_PUBLIC_HUMANS = 100;
const MAX_PRIVATE_HUMANS = 50;
const DEFAULT_PUBLIC_BOTS = 5;
const MAX_PRIVATE_BOTS = 10;
const SERVER_ROTATION_MS = 2 * 60 * 60 * 1000;
const FOOD_TARGET = 280;
const BARRIER_SAFE_MARGIN = 75;
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const PLAYER_TAUNT_COOLDOWN_MS = 60 * 1000;
const FREEZE_DURATION_SEC = 8;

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
    barrierGlow: '#ff2a75',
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
    barrierGlow: '#ffcc00',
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
    barrierGlow: '#ff6b6b',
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
    barrierGlow: '#ff66b2',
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
    barrierGlow: '#80f3ff',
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
  { id: 'CA-TOR-2', region: 'Canada', countryCode: 'CA', location: 'Toronto, Canada', lat: 43.7, lon: -79.42 },
  { id: 'US-VA-1', region: 'United States', countryCode: 'US', location: 'Virginia, United States', lat: 37.43, lon: -78.65 },
  { id: 'US-VA-2', region: 'United States', countryCode: 'US', location: 'Virginia, United States', lat: 38.0, lon: -78.4 },
  { id: 'US-TX-1', region: 'United States', countryCode: 'US', location: 'Texas, United States', lat: 31.0, lon: -99.0 },
  { id: 'US-CA-1', region: 'United States', countryCode: 'US', location: 'California, United States', lat: 36.77, lon: -119.41 },
  { id: 'US-NY-1', region: 'United States', countryCode: 'US', location: 'New York, United States', lat: 40.71, lon: -74.0 },
  { id: 'US-IL-1', region: 'United States', countryCode: 'US', location: 'Illinois, United States', lat: 41.87, lon: -87.62 },
  { id: 'US-WA-1', region: 'United States', countryCode: 'US', location: 'Washington, United States', lat: 47.6, lon: -122.33 },
  { id: 'JP-TYO-1', region: 'Asia', countryCode: 'JP', location: 'Japan', lat: 35.67, lon: 139.65 },
  { id: 'JP-OSA-2', region: 'Asia', countryCode: 'JP', location: 'Japan', lat: 34.69, lon: 135.5 },
  { id: 'EU-DE-1', region: 'Europe', countryCode: 'DE', location: 'Germany', lat: 50.11, lon: 8.68 },
  { id: 'BR-SAO-1', region: 'South America', countryCode: 'BR', location: 'Brazil', lat: -23.55, lon: -46.63 },
  { id: 'AU-SYD-1', region: 'Oceania', countryCode: 'AU', location: 'Australia', lat: -33.86, lon: 151.2 }
];

const BOT_NAMES = [
  'Viper-X', 'NeonFang', 'CyberCoil', 'PulseByte', 'ZeroDrift',
  'FluxScale', 'NovaVenom', 'GridRunner', 'ArcPython', 'SynthBoa'
];

// ==========================================
// NAME REGISTRY (1-MONTH HOLD), SOCIAL & MODERATION
// ==========================================
const nameRegistry = new Map();
const ipBannedSet = new Set();
const publicBannedNames = new Set();
const socketByName = new Map();
const nikoyIpAddresses = new Set();
const playerTauntCooldowns = new Map();

function isNikoyActor(socket, claimedNick = '') {
  const nick = ((socket && socket.data && socket.data.nickname) || claimedNick || '').trim().toLowerCase();
  return nick === 'nikoy';
}

function getClientIp(socket) {
  const fwd = socket.handshake.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return socket.handshake.address || 'unknown-ip';
}

function pruneExpiredNames(now = Date.now()) {
  for (const [key, entry] of nameRegistry.entries()) {
    const lastUsed = entry.lastUsed || entry.lastActive || 0;
    if (now - lastUsed >= ONE_MONTH_MS) {
      nameRegistry.delete(key);
    }
  }
}

function claimOrTouchUniqueName(rawName, stats = {}, friends = [], clientIp = '') {
  const now = Date.now();
  pruneExpiredNames(now);

  let candidate = (rawName || '').trim().slice(0, 16);
  if (!candidate) {
    candidate = `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const key = candidate.toLowerCase();
  const existing = nameRegistry.get(key);
  const activeSockId = socketByName.get(key);
  const activeSock = activeSockId ? io.sockets.sockets.get(activeSockId) : null;

  if (!existing || !activeSock || (key === 'nikoy' && nikoyIpAddresses.has(clientIp)) || existing.ownerIp === clientIp) {
    nameRegistry.set(key, {
      name: existing ? existing.name : candidate,
      ownerIp: existing && existing.ownerIp ? existing.ownerIp : clientIp,
      claimedAt: existing && existing.claimedAt ? existing.claimedAt : now,
      lastUsed: now,
      lastActive: now,
      allTimeKills: Math.max(existing ? existing.allTimeKills : 0, stats.totalKills || 0),
      allTimeFood: Math.max(existing ? existing.allTimeFood : 0, stats.foodCollected || 0),
      friends: new Set([
        ...(existing ? Array.from(existing.friends) : []),
        ...(Array.isArray(friends) ? friends : [])
      ])
    });
    return existing ? existing.name : candidate;
  }

  const disambiguated = `${candidate.slice(0, 12)}#${Math.floor(100 + Math.random() * 900)}`;
  nameRegistry.set(disambiguated.toLowerCase(), {
    name: disambiguated,
    ownerIp: clientIp,
    claimedAt: now,
    lastUsed: now,
    lastActive: now,
    allTimeKills: stats.totalKills || 0,
    allTimeFood: stats.foodCollected || 0,
    friends: new Set(Array.isArray(friends) ? friends : [])
  });
  return disambiguated;
}

function recordPlayerProgress(name, killsDelta = 0, foodDelta = 0) {
  if (!name) return;
  const now = Date.now();
  const key = name.toLowerCase();
  let entry = nameRegistry.get(key);
  if (!entry) {
    entry = {
      name,
      claimedAt: now,
      lastUsed: now,
      lastActive: now,
      allTimeKills: 0,
      allTimeFood: 0,
      friends: new Set()
    };
    nameRegistry.set(key, entry);
  }
  entry.lastUsed = now;
  entry.lastActive = now;
  entry.allTimeKills += Math.max(0, killsDelta);
  entry.allTimeFood += Math.max(0, foodDelta);
}

function getAllTimeLeaderboard() {
  const now = Date.now();
  pruneExpiredNames(now);
  const list = [];
  for (const entry of nameRegistry.values()) {
    list.push({
      name: entry.name,
      allTimeKills: entry.allTimeKills,
      allTimeFood: entry.allTimeFood
    });
  }
  list.sort((a, b) => b.allTimeKills - a.allTimeKills || b.allTimeFood - a.allTimeFood);
  return list.slice(0, 500);
}

// ==========================================
// UTILITY & GEOMETRY HELPERS
// ==========================================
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
  return (dx * dx + dy * dy) < (radius * radius);
}

function getRoomArenaSize(room) {
  return room.mods && room.mods.expandBoundaries ? EXPANDED_ARENA_SIZE : BASE_ARENA_SIZE;
}

function getActiveBarriers(room) {
  if (room.mods && room.mods.expandBoundaries) {
    return [];
  }
  return room.map.barriers;
}

function isPointSafeFromBarriers(x, y, room, margin = BARRIER_SAFE_MARGIN) {
  const arenaSize = getRoomArenaSize(room);
  const barriers = getActiveBarriers(room);
  if (x < margin || x > arenaSize - margin || y < margin || y > arenaSize - margin) {
    return false;
  }
  for (const b of barriers) {
    if (
      x >= b.x - margin &&
      x <= b.x + b.w + margin &&
      y >= b.y - margin &&
      y <= b.y + b.h + margin
    ) {
      return false;
    }
  }
  return true;
}

function getSafeSpawnPoint(room, snakesMap) {
  const arenaSize = getRoomArenaSize(room);
  for (let attempt = 0; attempt < 80; attempt++) {
    const x = randRange(180, arenaSize - 180);
    const y = randRange(180, arenaSize - 180);
    if (!isPointSafeFromBarriers(x, y, room, 130)) continue;

    let tooCloseToSnake = false;
    for (const s of snakesMap.values()) {
      if (!s.alive) continue;
      if (Math.hypot(s.x - x, s.y - y) < 260) {
        tooCloseToSnake = true;
        break;
      }
    }
    if (!tooCloseToSnake) return { x, y };
  }
  return { x: arenaSize / 2, y: 300 };
}

function detectRegionFromSocket(socket) {
  const headers = socket.handshake.headers || {};
  const raw = (
    headers['cf-ipcountry'] ||
    headers['x-vercel-ip-country'] ||
    headers['x-country'] ||
    headers['x-geo-country'] ||
    ''
  ).toUpperCase().trim();

  if (raw === 'JP') return { region: 'Asia', countryCode: 'JP', location: 'Japan', lat: 35.67, lon: 139.65 };
  if (raw === 'US') return { region: 'United States', countryCode: 'US', location: 'Virginia, United States', lat: 37.43, lon: -78.65 };
  if (raw === 'DE') return { region: 'Europe', countryCode: 'DE', location: 'Germany', lat: 50.11, lon: 8.68 };
  if (raw === 'BR') return { region: 'South America', countryCode: 'BR', location: 'Brazil', lat: -23.55, lon: -46.63 };
  if (raw === 'AU') return { region: 'Oceania', countryCode: 'AU', location: 'Australia', lat: -33.86, lon: 151.2 };
  return { region: 'Canada', countryCode: 'CA', location: 'Toronto, Canada', lat: 43.65, lon: -79.38 };
}

// ==========================================
// RANDOM CONFLICT-FREE SERVER CODE GENERATOR
// ==========================================
const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

function isCodeInUse(code) {
  for (const r of rooms.values()) {
    if (r.isPrivate && r.privateCode === code) return true;
  }
  return false;
}

function generateUniqueServerCode(region) {
  const prefix = REGION_PREFIX_MAP[region] || 'ca';
  for (let i = 0; i < 200; i++) {
    let suffix = '';
    for (let j = 0; j < 6; j++) {
      suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    const candidate = `${prefix}${suffix}`;
    if (!isCodeInUse(candidate)) return candidate;
  }
  return `${prefix}${Date.now().toString(36).slice(-6)}`;
}

// ==========================================
// ROOMS & DUPLICATE SERVERS
// ==========================================
const rooms = new Map();
let dupCounter = 1;

function createRoom(config = {}) {
  const id = config.id || `DUP-${dupCounter++}`;
  const isPrivate = Boolean(config.isPrivate);
  const initialMap = MAPS[0];

  const hostSocketId = isPrivate ? (config.hostSocketId || null) : null;
  const hostName = isPrivate ? (config.hostName || 'Host') : 'Public Server';
  const maxHumans = isPrivate
    ? Math.max(2, Math.min(MAX_PRIVATE_HUMANS, Number(config.maxPlayers) || MAX_PRIVATE_HUMANS))
    : MAX_PUBLIC_HUMANS;
  const botCount = isPrivate
    ? Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(config.botCount) ?? DEFAULT_PUBLIC_BOTS))
    : DEFAULT_PUBLIC_BOTS;

  const room = {
    id,
    isPrivate,
    privateCode: isPrivate ? (config.privateCode || generateUniqueServerCode(config.region || 'Canada')) : null,
    joinMode: config.joinMode || 'type_code',
    hostMode: isPrivate ? (config.hostMode || 'online') : 'online',
    hostSocketId,
    hostName,
    maxHumans,
    botCount,
    region: config.region || 'Canada',
    countryCode: config.countryCode || 'CA',
    location: config.location || 'Toronto, Canada',
    lat: config.lat || 43.65,
    lon: config.lon || -79.38,
    createdAt: Date.now(),
    mapIndex: 0,
    map: initialMap,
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

  for (let i = 0; i < FOOD_TARGET; i++) {
    spawnFood(room);
  }

  ensureBots(room);
  rooms.set(id, room);
  return room;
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
  } else if (!isPointSafeFromBarriers(fx, fy, room, 20)) {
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

function normalizeRainbowSkin(skinInput) {
  const effect = skinInput && ['none', 'fire', 'frost', 'rainbow'].includes(skinInput.effect)
    ? skinInput.effect
    : 'rainbow';
  return {
    id: 'rainbow_full',
    name: 'Full Rainbow Spectrum',
    colors: [...RAINBOW_SPECTRUM],
    effect
  };
}

function createSnakeEntity(room, id, name, isBot = false, skinPayload = null) {
  const spawn = getSafeSpawnPoint(room, room.snakes);
  const angle = randRange(-Math.PI, Math.PI);
  const effectsList = ['rainbow', 'fire', 'frost', 'none'];
  const skin = isBot
    ? { id: 'bot_rainbow', name: 'Rainbow Bot', colors: [...RAINBOW_SPECTRUM], effect: effectsList[Math.floor(Math.random() * effectsList.length)] }
    : normalizeRainbowSkin(skinPayload);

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
    name: (name || '').trim().slice(0, 16) || `Guest-${Math.floor(1000 + Math.random() * 9000)}`,
    isBot,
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
    foodEaten: 0,
    targetLength: initialLength,
    radius: 13,
    skin,
    segments,
    botTurnTimer: 0,
    botTauntTimer: randRange(8, 18),
    botDesiredAngle: angle
  };
}

function ensureBots(room) {
  let humanCount = 0;
  const existingBots = [];
  for (const s of room.snakes.values()) {
    if (s.isBot) existingBots.push(s);
    else humanCount++;
  }

  const configuredBots = typeof room.botCount === 'number' ? room.botCount : DEFAULT_PUBLIC_BOTS;
  const desiredBots = humanCount > 0 ? configuredBots : Math.min(1, configuredBots);

  if (existingBots.length < desiredBots) {
    for (let i = existingBots.length; i < desiredBots; i++) {
      const botId = `bot_${room.id}_${i}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      const botName = BOT_NAMES[i % BOT_NAMES.length];
      room.snakes.set(botId, createSnakeEntity(room, botId, botName, true));
    }
  } else if (existingBots.length > desiredBots) {
    const toRemove = existingBots.slice(desiredBots);
    for (const b of toRemove) {
      room.snakes.delete(b.id);
    }
  }
}

function applyTauntEffect(room, target, tauntType, actorLabel = 'Someone') {
  if (!room.mods || !room.mods.allowTaunts) return;
  if (!target || !target.alive) return;
  if (tauntType === 'fling') {
    target.flingTimer = 2.0;
    target.angle = normalizeAngle(target.angle + randRange(-1.3, 1.3));
    io.to(room.id).emit('action_notice', { message: `${actorLabel} FLUNG ${target.name}!` });
  } else if (tauntType === 'burn') {
    target.burnTimer = 5.5;
    io.to(room.id).emit('action_notice', { message: `${actorLabel} BURNED ${target.name}!` });
  } else if (tauntType === 'freeze') {
    target.freezeTimer = FREEZE_DURATION_SEC;
    target.boosting = false;
    io.to(room.id).emit('action_notice', { message: `${actorLabel} FROZE ${target.name} (${FREEZE_DURATION_SEC}s)!` });
  } else if (tauntType === 'explode') {
    eliminateSnake(room, target, null, true);
    io.to(room.id).emit('action_notice', { message: `${actorLabel} EXPLODED ${target.name}!` });
  } else if (tauntType === 'scramble') {
    target.scrambleTimer = 6.5;
    io.to(room.id).emit('action_notice', { message: `${actorLabel} SCRAMBLED ${target.name}'s steering!` });
  }
}

function eliminateSnake(room, snake, killerSnake = null, exploded = false) {
  if (!snake.alive) return;
  snake.alive = false;
  snake.respawnTimer = RESPAWN_COOLDOWN;
  snake.boosting = false;
  snake.burnTimer = 0;
  snake.freezeTimer = 0;
  snake.scrambleTimer = 0;
  if (exploded) {
    snake.explosionAnimTimer = 1.2;
  }

  for (let i = 0; i < snake.segments.length; i += 2) {
    const seg = snake.segments[i];
    spawnFood(
      room,
      seg.x + randRange(-10, 10),
      seg.y + randRange(-10, 10),
      18,
      snake.skin.colors[i % snake.skin.colors.length] || '#00f3ff'
    );
  }

  if (killerSnake && killerSnake.id !== snake.id) {
    killerSnake.kills += 1;
    killerSnake.score += 100;
    killerSnake.targetLength += 4;
    if (!killerSnake.isBot) {
      recordPlayerProgress(killerSnake.name, 1, 0);
      io.to(killerSnake.id).emit('kill_credit', {
        victim: snake.name,
        kills: killerSnake.kills,
        score: killerSnake.score,
        leaderboard: getAllTimeLeaderboard()
      });
    }
  }

  const liveCandidates = Array.from(room.snakes.values()).filter(
    (s) => s.alive && s.id !== snake.id
  );
  snake.spectateTargetId =
    liveCandidates.length > 0
      ? liveCandidates[Math.floor(Math.random() * liveCandidates.length)].id
      : null;

  if (!snake.isBot) {
    io.to(snake.id).emit('player_died', {
      respawnIn: RESPAWN_COOLDOWN,
      spectateTargetId: snake.spectateTargetId,
      finalScore: snake.score
    });
  }
}

function respawnSnake(room, snake) {
  const spawn = getSafeSpawnPoint(room, room.snakes);
  const angle = randRange(-Math.PI, Math.PI);
  const initialLength = 18;
  const segments = [];
  for (let i = 0; i < initialLength; i++) {
    segments.push({
      x: spawn.x - Math.cos(angle) * i * 7,
      y: spawn.y - Math.sin(angle) * i * 7
    });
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

for (const srv of INITIAL_SERVERS) {
  createRoom(srv);
}
createRoom({ id: 'PUBLIC-1-DUP-1', region: 'Canada', countryCode: 'CA', location: 'Toronto, Canada', lat: 43.65, lon: -79.38 });
createRoom({ id: 'US-VA-1-DUP-1', region: 'United States', countryCode: 'US', location: 'Virginia, United States', lat: 37.43, lon: -78.65 });
createRoom({ id: 'JP-TYO-1-DUP-1', region: 'Asia', countryCode: 'JP', location: 'Japan', lat: 35.67, lon: 139.65 });

// ==========================================
// BOT AI (RESPECTS room.mods.allowTaunts)
// ==========================================
const TAUNT_TYPES = ['fling', 'burn', 'freeze', 'explode', 'scramble'];

function updateBotAI(room, bot) {
  bot.botTurnTimer -= DT;
  bot.botTauntTimer -= DT;

  if (bot.botTauntTimer <= 0) {
    bot.botTauntTimer = randRange(14, 28);
    if (room.mods && room.mods.allowTaunts) {
      const candidates = Array.from(room.snakes.values()).filter((s) => s.alive && s.id !== bot.id);
      if (candidates.length > 0 && Math.random() < 0.55) {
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
    if (!isPointSafeFromBarriers(cx, cy, room, 65)) dangerCenter += 2;

    const lx = bot.x + Math.cos(bot.angle - 0.55) * dist;
    const ly = bot.y + Math.sin(bot.angle - 0.55) * dist;
    if (!isPointSafeFromBarriers(lx, ly, room, 65)) dangerLeft += 1;

    const rx = bot.x + Math.cos(bot.angle + 0.55) * dist;
    const ry = bot.y + Math.sin(bot.angle + 0.55) * dist;
    if (!isPointSafeFromBarriers(rx, ry, room, 65)) dangerRight += 1;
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
      if (d < bestDist && isPointSafeFromBarriers(f.x, f.y, room, 60)) {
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

  bot.boosting = bot.score > 60 && Math.abs(diff) < 0.15 && Math.random() < 0.04;
}

// ==========================================
// MAIN GAME LOOP
// ==========================================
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
  for (let i = 0; i < FOOD_TARGET; i++) {
    spawnFood(room);
  }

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
  const now = Date.now();
  const arenaSize = (room) => getRoomArenaSize(room);

  for (const [roomId, room] of rooms.entries()) {
    if (now - room.createdAt >= SERVER_ROTATION_MS) {
      room.createdAt = now;
      room.foods = [];
      for (let i = 0; i < FOOD_TARGET; i++) spawnFood(room);
      for (const snake of room.snakes.values()) respawnSnake(room, snake);
      io.to(roomId).emit('server_refreshed', {
        message: 'Arena refreshed for optimal performance!'
      });
    }

    ensureBots(room);

    if (room.isPrivate && room.hostMode === 'party') {
      room.partyCycleTimer += DT;
      if (room.partyCycleTimer >= 10 || !room.partySpectateId) {
        room.partyCycleTimer = 0;
        const aliveSnakes = Array.from(room.snakes.values()).filter((s) => s.alive);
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
          if (!winner || s.score > winner.score) {
            winner = s;
          }
        }
        if (winner) {
          room.roundWinnerBanner = `@${winner.name} Won!`;
          if (!winner.isBot && winner.score > 0) {
            io.to(winner.id).emit('round_win', {
              score: winner.score,
              winnerBanner: room.roundWinnerBanner,
              leaderboard: getAllTimeLeaderboard()
            });
          }
        }
      }
    } else if (room.phase === 'VOTING') {
      if (!room.botVotesCast) {
        room.botVotesCast = true;
        for (const s of room.snakes.values()) {
          if (s.isBot) {
            const pick = Math.floor(Math.random() * MAPS.length);
            room.votes[pick] += 1;
          }
        }
      }

      if (room.timer <= 0) {
        startNextRound(room);
      }
    }

    if (room.phase === 'PLAYING') {
      const snakesList = Array.from(room.snakes.values());
      const curArena = arenaSize(room);
      const activeBarriers = getActiveBarriers(room);

      for (const snake of snakesList) {
        if (!snake.alive) {
          if (snake.explosionAnimTimer > 0) {
            snake.explosionAnimTimer = Math.max(0, snake.explosionAnimTimer - DT);
          }
          snake.respawnTimer -= DT;
          const target = room.snakes.get(snake.spectateTargetId);
          if (!target || !target.alive) {
            const liveOthers = snakesList.filter((s) => s.alive && s.id !== snake.id);
            snake.spectateTargetId =
              liveOthers.length > 0
                ? liveOthers[Math.floor(Math.random() * liveOthers.length)].id
                : null;
          }

          if (snake.respawnTimer <= 0) {
            respawnSnake(room, snake);
            if (!snake.isBot) {
              io.to(snake.id).emit('player_respawned');
            }
          }
          continue;
        }

        if (snake.isBot) {
          updateBotAI(room, snake);
        }

        if (snake.burnTimer > 0) {
          snake.burnTimer = Math.max(0, snake.burnTimer - DT);
          snake.score = Math.max(0, snake.score - 14 * DT);
        }
        if (snake.freezeTimer > 0) {
          snake.freezeTimer = Math.max(0, snake.freezeTimer - DT);
        }
        if (snake.flingTimer > 0) {
          snake.flingTimer = Math.max(0, snake.flingTimer - DT);
        }
        if (snake.scrambleTimer > 0) {
          snake.scrambleTimer = Math.max(0, snake.scrambleTimer - DT);
        }

        if (snake.freezeTimer > 0) {
          continue;
        }

        const effectiveSteer = snake.scrambleTimer > 0 ? -snake.steer : snake.steer;
        const turnSpeed = 3.5;
        snake.angle = normalizeAngle(snake.angle + effectiveSteer * turnSpeed * DT);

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
        while (snake.segments.length > snake.targetLength) {
          snake.segments.pop();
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
          const dist = Math.hypot(snake.x - f.x, snake.y - f.y);
          if (dist < snake.radius + f.radius + 8) {
            snake.score += f.value;
            snake.foodEaten += 1;
            snake.targetLength = 18 + Math.floor(snake.score / 12);
            room.foods.splice(i, 1);
            if (!snake.isBot) {
              recordPlayerProgress(snake.name, 0, 1);
            }
          }
        }
      }

      if (!room.mods.noKillSnakes) {
        for (const snake of snakesList) {
          if (!snake.alive) continue;
          for (const other of snakesList) {
            if (!other.alive || other.id === snake.id) continue;

            for (let i = 2; i < other.segments.length; i++) {
              const seg = other.segments[i];
              const dist = Math.hypot(snake.x - seg.x, snake.y - seg.y);
              if (dist < snake.radius + other.radius - 4) {
                eliminateSnake(room, snake, other, false);
                break;
              }
            }
            if (!snake.alive) break;
          }
        }
      }

      while (room.foods.length < FOOD_TARGET) {
        spawnFood(room);
      }
    }

    const seenIds = new Set();
    const serializedSnakes = [];
    for (const s of room.snakes.values()) {
      if (seenIds.has(s.id)) continue;
      seenIds.add(s.id);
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
        foodEaten: s.foodEaten,
        skin: s.skin,
        segments: s.segments.map((seg) => ({
          x: Math.round(seg.x),
          y: Math.round(seg.y)
        }))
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
      map: {
        ...room.map,
        barriers: getActiveBarriers(room)
      },
      votes: room.votes,
      snakes: serializedSnakes,
      foods: room.foods
    });
  }
}, 1000 / TICK_RATE);

// ==========================================
// SERVER BROWSER, PROFILES, SOCIAL & SOCKET HANDLERS
// ==========================================
function buildServerList() {
  const list = [];
  for (const room of rooms.values()) {
    if (room.isPrivate) continue;
    let humans = 0;
    const previewSnakes = [];
    for (const s of room.snakes.values()) {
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
      countryCode: room.countryCode,
      location: room.location,
      lat: room.lat,
      lon: room.lon,
      hostMode: room.hostMode,
      mapName: room.map.name,
      mapIndex: room.mapIndex,
      mapTheme: {
        bg: room.map.bg,
        border: room.map.border,
        barrierColor: room.map.barrierColor,
        barriers: getActiveBarriers(room)
      },
      humans,
      maxHumans: room.maxHumans || MAX_PUBLIC_HUMANS,
      botCount: typeof room.botCount === 'number' ? room.botCount : DEFAULT_PUBLIC_BOTS,
      previewSnakes
    });
  }
  return list;
}

function buildFriendPrivateServers(friendsList = []) {
  const friendSet = new Set(
    (Array.isArray(friendsList) ? friendsList : [])
      .map((f) => String(f || '').trim().toLowerCase())
      .filter(Boolean)
  );
  if (friendSet.size === 0) return [];

  const list = [];
  for (const room of rooms.values()) {
    if (!room.isPrivate || room.joinMode !== 'type_code') continue;
    if (!friendSet.has((room.hostName || '').toLowerCase())) continue;

    let humans = 0;
    for (const s of room.snakes.values()) {
      if (!s.isBot) humans++;
    }

    list.push({
      id: room.id,
      hostName: room.hostName,
      location: room.location,
      region: room.region,
      mapName: room.map.name,
      humans,
      maxHumans: room.maxHumans || MAX_PRIVATE_HUMANS,
      botCount: typeof room.botCount === 'number' ? room.botCount : 0
    });
  }
  return list;
}

function findClosestPublicRoom(detected) {
  let best = null;
  let bestDist = Infinity;
  for (const room of rooms.values()) {
    if (room.isPrivate) continue;
    let humans = 0;
    for (const s of room.snakes.values()) {
      if (!s.isBot) humans++;
    }
    if (humans >= (room.maxHumans || MAX_PUBLIC_HUMANS)) continue;

    const dLat = room.lat - detected.lat;
    const dLon = room.lon - detected.lon;
    const regionBonus = room.region === detected.region ? -15 : 0;
    const dist = Math.hypot(dLat, dLon) + regionBonus;
    if (dist < bestDist) {
      bestDist = dist;
      best = room;
    }
  }
  return best || rooms.get('PUBLIC-1') || createRoom({ id: 'PUBLIC-1' });
}

function joinPlayerToRoom(socket, room, rawName, skinPayload = null, stats = {}, friends = []) {
  const ip = getClientIp(socket);
  if (ipBannedSet.has(ip)) {
    socket.emit('action_notice', { message: 'You are IP-banned from the server.' });
    return;
  }

  for (const r of rooms.values()) {
    r.snakes.delete(socket.id);
    ensureBots(r);
  }

  let currentHumans = 0;
  let currentBots = 0;
  for (const s of room.snakes.values()) {
    if (s.isBot) currentBots++;
    else currentHumans++;
  }

  const isPartySpectator = Boolean(room.isPrivate && room.hostMode === 'party' && socket.id === room.hostSocketId);
  if (isPartySpectator && currentBots < 2 && currentHumans === 0) {
    socket.emit('action_notice', {
      message: 'TV Spectator requires at least 2 bots or 1 player in the server.'
    });
    return;
  }

  const cap = room.isPrivate ? Math.min(MAX_PRIVATE_HUMANS, room.maxHumans || MAX_PRIVATE_HUMANS) : (room.maxHumans || MAX_PUBLIC_HUMANS);
  if (currentHumans >= cap) {
    socket.emit('action_notice', { message: `Server is full (${cap} players max).` });
    return;
  }

  const claimedName = claimOrTouchUniqueName(rawName, stats, friends, ip);
  const lowerClaimed = claimedName.toLowerCase();

  if (!room.isPrivate && publicBannedNames.has(lowerClaimed)) {
    socket.emit('action_notice', { message: 'This name is banned from public servers.' });
    return;
  }

  const kickedExpiry = room.kickedUntil.get(lowerClaimed);
  if (kickedExpiry && Date.now() < kickedExpiry) {
    socket.emit('action_notice', {
      message: 'You were kicked from this private server and cannot rejoin for 24h unless invited.'
    });
    return;
  }

  if (lowerClaimed === 'nikoy') {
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
    if (prevSockId === socket.id) {
      socketByName.delete(socket.data.nickname.toLowerCase());
    }
  }

  socket.join(room.id);
  socket.data.roomId = room.id;
  socket.data.nickname = claimedName;
  socketByName.set(lowerClaimed, socket.id);

  if (!isPartySpectator) {
    const snake = createSnakeEntity(room, socket.id, claimedName, false, skinPayload);
    room.snakes.set(socket.id, snake);
    ensureBots(room);
  }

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
    lat: room.lat,
    lon: room.lon,
    playerId: socket.id,
    nickname: claimedName,
    arenaSize: getRoomArenaSize(room),
    maps: MAPS,
    mapIndex: room.mapIndex,
    map: {
      ...room.map,
      barriers: getActiveBarriers(room)
    }
  });
}

io.on('connection', (socket) => {
  const ip = getClientIp(socket);
  if (ipBannedSet.has(ip)) {
    socket.emit('action_notice', { message: 'Access denied: IP banned.' });
    socket.disconnect(true);
    return;
  }

  const detected = detectRegionFromSocket(socket);
  socket.data.region = detected.region;
  socket.data.location = detected.location;
  socket.data.lat = detected.lat;
  socket.data.lon = detected.lon;

  socket.emit('welcome_info', {
    region: detected.region,
    location: detected.location,
    lat: detected.lat,
    lon: detected.lon,
    maps: MAPS,
    servers: buildServerList(),
    friendServers: [],
    leaderboard: getAllTimeLeaderboard()
  });

  socket.on('get_servers', ({ friends } = {}) => {
    socket.emit('server_list', {
      region: detected.region,
      location: detected.location,
      lat: detected.lat,
      lon: detected.lon,
      servers: buildServerList(),
      friendServers: buildFriendPrivateServers(friends),
      leaderboard: getAllTimeLeaderboard()
    });
  });

  socket.on('sync_profile', ({ nickname, stats, friends } = {}) => {
    const cleanNick = (nickname || '').trim().slice(0, 16);
    const prevNick = (socket.data.nickname || '').trim();

    if (prevNick && cleanNick && prevNick.toLowerCase() !== cleanNick.toLowerCase()) {
      const prevSocketOwner = socketByName.get(prevNick.toLowerCase());
      if (prevSocketOwner === socket.id) {
        socketByName.delete(prevNick.toLowerCase());
      }
    }

    if (cleanNick) {
      const key = cleanNick.toLowerCase();
      if (key === 'nikoy') nikoyIpAddresses.add(ip);
      socket.data.nickname = cleanNick;
      socketByName.set(key, socket.id);

      let entry = nameRegistry.get(key);
      if (!entry) {
        entry = {
          name: cleanNick,
          ownerIp: ip,
          claimedAt: Date.now(),
          lastUsed: Date.now(),
          lastActive: Date.now(),
          allTimeKills: 0,
          allTimeFood: 0,
          friends: new Set()
        };
        nameRegistry.set(key, entry);
      } else {
        entry.name = cleanNick;
        entry.lastUsed = Date.now();
        entry.lastActive = Date.now();
      }
      if (stats) {
        entry.allTimeKills = Math.max(entry.allTimeKills, stats.totalKills || 0);
        entry.allTimeFood = Math.max(entry.allTimeFood, stats.foodCollected || 0);
      }
      if (Array.isArray(friends)) {
        friends.forEach((f) => entry.friends.add(f));
      }

      if (socket.data.roomId && rooms.has(socket.data.roomId)) {
        const curRoom = rooms.get(socket.data.roomId);
        const liveSnake = curRoom.snakes.get(socket.id);
        if (liveSnake) {
          liveSnake.name = cleanNick;
        }
      }
    }

    socket.emit('friend_servers_update', buildFriendPrivateServers(friends));
    socket.emit('leaderboard_update', getAllTimeLeaderboard());
  });

  socket.on('add_friend_by_name', ({ targetName, friends } = {}) => {
    const cleanTarget = (targetName || '').trim();
    if (!cleanTarget) return;
    socket.emit('friend_added', { friendName: cleanTarget });
    socket.emit('friend_servers_update', buildFriendPrivateServers(friends));
    socket.emit('action_notice', { message: `Added ${cleanTarget} to your friends list!` });
  });

  socket.on('view_player_profile', ({ targetName } = {}) => {
    const clean = (targetName || '').trim();
    const entry = nameRegistry.get(clean.toLowerCase());
    socket.emit('player_profile_data', {
      name: entry ? entry.name : clean,
      allTimeKills: entry ? entry.allTimeKills : 0,
      allTimeFood: entry ? entry.allTimeFood : 0,
      isOnline: socketByName.has(clean.toLowerCase())
    });
  });

  socket.on('view_server_profile', ({ roomId } = {}) => {
    const room = rooms.get(roomId);
    if (!room) return;
    let humans = 0;
    let bots = 0;
    for (const s of room.snakes.values()) {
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

  socket.on('quick_play_closest', ({ nickname, skin, stats, friends } = {}) => {
    const closestRoom = findClosestPublicRoom(detected);
    joinPlayerToRoom(socket, closestRoom, nickname, skin, stats, friends);
  });

  socket.on('join_random', ({ nickname, skin, stats, friends } = {}) => {
    const publicOpen = Array.from(rooms.values()).filter((r) => {
      if (r.isPrivate) return false;
      let humans = 0;
      for (const s of r.snakes.values()) {
        if (!s.isBot) humans++;
      }
      return humans < (r.maxHumans || MAX_PUBLIC_HUMANS);
    });
    const targetRoom =
      publicOpen.length > 0
        ? publicOpen[Math.floor(Math.random() * publicOpen.length)]
        : createRoom({ region: detected.region, countryCode: detected.countryCode, location: detected.location });
    joinPlayerToRoom(socket, targetRoom, nickname, skin, stats, friends);
  });

  socket.on('join_low_ping', ({ nickname, skin, stats, friends } = {}) => {
    const closestRoom = findClosestPublicRoom(detected);
    joinPlayerToRoom(socket, closestRoom, nickname, skin, stats, friends);
  });

  socket.on('join_specific_room', ({ roomId, nickname, skin, stats, friends } = {}) => {
    let room = rooms.get(roomId);
    if (!room) {
      room = findClosestPublicRoom(detected);
    }
    let humans = 0;
    for (const s of room.snakes.values()) {
      if (!s.isBot) humans++;
    }
    const cap = room.isPrivate ? Math.min(MAX_PRIVATE_HUMANS, room.maxHumans || MAX_PRIVATE_HUMANS) : (room.maxHumans || MAX_PUBLIC_HUMANS);
    if (!room.isPrivate && humans >= cap) {
      room = createRoom({
        id: `${room.id}-DUP-${Math.floor(10 + Math.random() * 89)}`,
        region: room.region,
        countryCode: room.countryCode,
        location: room.location,
        lat: room.lat,
        lon: room.lon
      });
    }
    joinPlayerToRoom(socket, room, nickname, skin, stats, friends);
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
    skin,
    stats,
    friends
  } = {}) => {
    const cleanHostName = (nickname || '').trim().slice(0, 16) || `Host-${Math.floor(1000 + Math.random() * 9000)}`;
    const chosenRegion = region || detected.region || 'Canada';
    const matchedBase = INITIAL_SERVERS.find((s) => s.region === chosenRegion) || INITIAL_SERVERS[0];

    let normalizedCode = null;
    if (isPrivate) {
      const requested = (privateCode || '').trim().toLowerCase();
      if (requested && !isCodeInUse(requested)) {
        normalizedCode = requested;
      } else {
        normalizedCode = generateUniqueServerCode(chosenRegion);
      }
    }

    const roomId = isPrivate
      ? `PRIV-${normalizedCode.toUpperCase()}`
      : `PUB-${chosenRegion.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;

    const safeMods = {
      noKillSnakes: Boolean(mods && mods.noKillSnakes),
      expandBoundaries: Boolean(mods && mods.expandBoundaries),
      unknownColour: Boolean(mods && mods.unknownColour),
      allowTaunts: mods && typeof mods.allowTaunts === 'boolean' ? mods.allowTaunts : true
    };

    const parsedBots = isPrivate
      ? Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(botCount) ?? 0))
      : DEFAULT_PUBLIC_BOTS;
    const parsedMaxPlayers = isPrivate
      ? Math.max(2, Math.min(MAX_PRIVATE_HUMANS, Number(maxPlayers) || MAX_PRIVATE_HUMANS))
      : MAX_PUBLIC_HUMANS;

    const chosenHostMode = isPrivate && hostMode === 'party' ? 'party' : 'online';
    if (isPrivate && chosenHostMode === 'party' && parsedBots < 2) {
      socket.emit('action_notice', {
        message: 'TV Spectator requires at least 2 bots or 1 player. Set Bot Amount to at least 2!'
      });
      return;
    }

    const newRoom = createRoom({
      id: roomId,
      isPrivate,
      privateCode: normalizedCode,
      joinMode: joinMode === 'invite_friends' ? 'invite_friends' : 'type_code',
      hostMode: chosenHostMode,
      hostSocketId: isPrivate ? socket.id : null,
      hostName: isPrivate ? cleanHostName : 'Public Server',
      botCount: parsedBots,
      maxPlayers: parsedMaxPlayers,
      region: matchedBase.region,
      countryCode: matchedBase.countryCode,
      location: matchedBase.location,
      lat: matchedBase.lat,
      lon: matchedBase.lon
    });
    newRoom.mods = safeMods;

    joinPlayerToRoom(socket, newRoom, cleanHostName, skin, stats, friends);
    io.emit('server_list', {
      region: detected.region,
      location: detected.location,
      servers: buildServerList(),
      leaderboard: getAllTimeLeaderboard()
    });
  });

  socket.on('join_private_by_code', ({ code, nickname, skin, stats, friends } = {}) => {
    const cleanCode = (code || '').trim().toLowerCase();
    let target = null;
    for (const room of rooms.values()) {
      if (room.isPrivate && room.privateCode === cleanCode) {
        target = room;
        break;
      }
    }
    if (!target) {
      socket.emit('action_notice', { message: 'Private server code not found.' });
      return;
    }

    const claimedName = claimOrTouchUniqueName(nickname, stats, friends, ip);
    const kickedExpiry = target.kickedUntil.get(claimedName.toLowerCase());
    if (kickedExpiry && Date.now() < kickedExpiry) {
      socket.emit('action_notice', {
        message: 'You were kicked from this server and cannot rejoin for 1 day unless invited.'
      });
      return;
    }

    if (target.joinMode === 'invite_friends') {
      const entry = nameRegistry.get(claimedName.toLowerCase());
      const invited = entry && entry.invitedRooms && entry.invitedRooms.has(target.id);
      if (!invited) {
        socket.emit('action_notice', {
          message: 'This server is set to Invite Friends only.'
        });
        return;
      }
    }

    joinPlayerToRoom(socket, target, claimedName, skin, stats, friends);
  });

  socket.on('invite_friend_to_room', ({ friendName } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate) return;
    const cleanFriend = (friendName || '').trim();
    if (!cleanFriend) return;
    const lowerF = cleanFriend.toLowerCase();

    room.kickedUntil.delete(lowerF);

    let entry = nameRegistry.get(lowerF);
    if (!entry) {
      entry = {
        name: cleanFriend,
        ownerIp: '',
        claimedAt: Date.now(),
        lastUsed: Date.now(),
        lastActive: Date.now(),
        allTimeKills: 0,
        allTimeFood: 0,
        friends: new Set()
      };
      nameRegistry.set(lowerF, entry);
    }
    if (!entry.invitedRooms) entry.invitedRooms = new Set();
    entry.invitedRooms.add(room.id);

    const targetSocketId = socketByName.get(lowerF);
    if (targetSocketId) {
      io.to(targetSocketId).emit('server_invite_notification', {
        from: socket.data.nickname || 'Host',
        roomId: room.id,
        privateCode: room.privateCode,
        location: room.location
      });
    }
    socket.emit('action_notice', { message: `Invite sent to ${cleanFriend}!` });
  });

  socket.on('host_kick_player', ({ targetName } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    const cleanTarget = (targetName || '').trim().toLowerCase();
    if (!cleanTarget) return;

    room.kickedUntil.set(cleanTarget, Date.now() + ONE_DAY_MS);
    const targetSocketId = socketByName.get(cleanTarget);
    if (targetSocketId) {
      const targetSock = io.sockets.sockets.get(targetSocketId);
      if (targetSock && targetSock.data.roomId === room.id) {
        room.snakes.delete(targetSocketId);
        targetSock.leave(room.id);
        targetSock.data.roomId = null;
        targetSock.emit('kicked_from_server', {
          message: 'Removed from the server. You cannot join for 1 day unless invited.'
        });
      }
    }
    socket.emit('action_notice', { message: `Removed ${targetName} from the room.` });
  });

  socket.on('host_change_code', ({ newCode } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate || room.hostSocketId !== socket.id) return;
    const clean = (newCode || '').trim().toLowerCase() || generateUniqueServerCode(room.region);
    if (isCodeInUse(clean) && room.privateCode !== clean) {
      socket.emit('action_notice', { message: 'That code is already in use by another server.' });
      return;
    }
    room.privateCode = clean;
    room.id = `PRIV-${clean.toUpperCase()}`;
    socket.emit('action_notice', { message: `Server code updated to ${clean}!` });
  });

  socket.on('party_switch_spectate', () => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate || room.hostMode !== 'party' || room.hostSocketId !== socket.id) return;
    const aliveList = Array.from(room.snakes.values()).filter((s) => s.alive);
    if (aliveList.length === 0) return;
    const idx = aliveList.findIndex((s) => s.id === room.partySpectateId);
    const next = aliveList[(idx + 1) % aliveList.length];
    room.partySpectateId = next.id;
    room.partyCycleTimer = 0;
  });

  // Taunts respect room.mods.allowTaunts strictly for both players and bots.
  // TV Spectator has no cooldown; regular players have a 60s cooldown.
  socket.on('trigger_taunt', ({ targetId, tauntType } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    if (!room.mods || !room.mods.allowTaunts) {
      socket.emit('action_notice', { message: 'Taunts are turned OFF in this server.' });
      return;
    }

    const isTvSpectator = Boolean(room.isPrivate && room.hostMode === 'party' && room.hostSocketId === socket.id);
    if (!isTvSpectator) {
      const lastUsed = playerTauntCooldowns.get(socket.id) || 0;
      const elapsed = Date.now() - lastUsed;
      if (elapsed < PLAYER_TAUNT_COOLDOWN_MS) {
        const remSec = Math.ceil((PLAYER_TAUNT_COOLDOWN_MS - elapsed) / 1000);
        socket.emit('action_notice', { message: `Taunt cooldown: ${remSec}s remaining (1 min cooldown).` });
        return;
      }
      playerTauntCooldowns.set(socket.id, Date.now());
    }

    const target = room.snakes.get(targetId);
    if (!target || !target.alive) return;

    const actorName = isTvSpectator ? 'TV Spectator' : (socket.data.nickname || 'Player');
    applyTauntEffect(room, target, tauntType, actorName);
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
    const tauntStatus = room.mods.allowTaunts ? 'ON' : 'OFF';
    io.to(room.id).emit('action_notice', {
      message: `Server mods updated! Taunts: ${tauntStatus}`
    });
  });

  // ONLY players named Nikoy can ban or IP-ban
  socket.on('ban_player_public', ({ targetName, nickname } = {}) => {
    if (!isNikoyActor(socket, nickname)) {
      socket.emit('action_notice', { message: 'Only the Nikoy account can ban players.' });
      return;
    }
    const clean = (targetName || '').trim().toLowerCase();
    if (!clean || clean === 'nikoy') return;
    publicBannedNames.add(clean);
    const targetSockId = socketByName.get(clean);
    if (targetSockId) {
      const targetSock = io.sockets.sockets.get(targetSockId);
      if (targetSock) {
        if (targetSock.data.roomId) {
          const r = rooms.get(targetSock.data.roomId);
          if (r) {
            r.snakes.delete(targetSockId);
            targetSock.leave(r.id);
            targetSock.data.roomId = null;
          }
        }
        targetSock.emit('action_notice', { message: 'You were banned by Nikoy.' });
      }
    }
    socket.emit('action_notice', { message: `Banned ${targetName}.` });
  });

  socket.on('ip_ban_player', ({ targetName, nickname } = {}) => {
    if (!isNikoyActor(socket, nickname)) {
      socket.emit('action_notice', { message: 'Only the Nikoy account can IP-ban players.' });
      return;
    }
    const clean = (targetName || '').trim().toLowerCase();
    if (!clean || clean === 'nikoy') return;

    const targetSockId = socketByName.get(clean);
    if (!targetSockId) {
      socket.emit('action_notice', { message: 'Player not currently connected.' });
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
    targetSock.emit('action_notice', { message: 'Your IP has been banned by Nikoy.' });
    targetSock.disconnect(true);
    socket.emit('action_notice', { message: `IP-banned ${targetName}.` });
  });

  socket.on('send_chat', ({ text } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    const sender = socket.data.nickname || 'Guest';
    const raw = (text || '').trim().slice(0, 220);
    if (!raw) return;

    const whisperMatch = raw.match(/^@(\S+)\s+([\s\S]+)$/);
    if (whisperMatch) {
      const targetLower = whisperMatch[1].toLowerCase();
      const msgBody = whisperMatch[2].trim();
      const targetSockId = socketByName.get(targetLower);
      const payload = {
        privateMsg: true,
        from: sender,
        to: whisperMatch[1],
        text: msgBody,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      socket.emit('chat_message', payload);
      if (targetSockId && targetSockId !== socket.id) {
        io.to(targetSockId).emit('chat_message', payload);
      }
      return;
    }

    io.to(room.id).emit('chat_message', {
      privateMsg: false,
      from: sender,
      text: raw,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
  });

  socket.on('player_input', ({ steer, boosting } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    if (room.isPrivate && room.hostMode === 'party' && room.hostSocketId === socket.id) return;
    const snake = room.snakes.get(socket.id);
    if (!snake || !snake.alive) return;

    if (typeof steer === 'number') {
      snake.steer = Math.max(-1, Math.min(1, steer));
    }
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

  socket.on('ping_check', (clientTime) => {
    const room = rooms.get(socket.data.roomId);
    socket.emit('pong_check', {
      clientTime,
      roomLat: room ? room.lat : detected.lat,
      roomLon: room ? room.lon : detected.lon
    });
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
    if (socket.data.nickname) {
      const lower = socket.data.nickname.toLowerCase();
      if (socketByName.get(lower) === socket.id) {
        socketByName.delete(lower);
      }
    }
    for (const room of rooms.values()) {
      if (room.snakes.has(socket.id)) {
        room.snakes.delete(socket.id);
        ensureBots(room);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Snake multiplayer server running on port ${PORT}`);
});
