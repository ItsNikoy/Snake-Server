const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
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
const FOOD_TARGET = 280;
const BARRIER_SAFE_MARGIN = 95;
const SPAWN_BARRIER_CLEARANCE = 230;
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const FREEZE_DURATION_SEC = 8;

const DATA_FILE = path.join(__dirname, 'snake_accounts.json');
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

const accountProfiles = new Map();
const nameRegistry = new Map();
const socketByName = new Map();
const voiceParties = new Map();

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
      fs.writeFileSync(DATA_FILE, JSON.stringify({ profiles: profilesObj, names: namesObj }, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist snake_accounts.json:', err.message);
    }
  }, 500);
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
  } catch (err) {
    console.error('Failed to load snake_accounts.json:', err.message);
  }
}

loadPersistedData();

const PROFILE_ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateServerProfileId() {
  for (let attempt = 0; attempt < 200; attempt++) {
    let body = '';
    for (let i = 0; i < 8; i++) {
      body += PROFILE_ID_CHARS[Math.floor(Math.random() * PROFILE_ID_CHARS.length)];
    }
    const candidate = `ACC-${body}`;
    if (!accountProfiles.has(candidate)) return candidate;
  }
  return `ACC-${Date.now().toString(36).toUpperCase().slice(-8)}`;
}

function sanitizeEffect(eff) {
  return ['none', 'fire', 'frost', 'rainbow'].includes(eff) ? eff : 'rainbow';
}

function serializeAccountProfile(acc) {
  return {
    profileId: acc.profileId,
    nickname: acc.nickname || '',
    deviceType: acc.deviceType || 'Desktop',
    skinEffect: sanitizeEffect(acc.skinEffect),
    bestScore: acc.bestScore || 0,
    totalKills: acc.totalKills || 0,
    foodCollected: acc.foodCollected || 0,
    roundWins: acc.roundWins || 0,
    friends: Array.isArray(acc.friends) ? acc.friends : []
  };
}

function getOrCreateAccountProfile(requestedId, deviceLabel = 'Desktop') {
  const cleanId = (requestedId || '').trim().toUpperCase();
  if (cleanId && accountProfiles.has(cleanId)) {
    const existing = accountProfiles.get(cleanId);
    if (deviceLabel) existing.deviceType = deviceLabel;
    existing.updatedAt = Date.now();
    return existing;
  }
  const newId = generateServerProfileId();
  const created = {
    profileId: newId,
    nickname: '',
    deviceType: deviceLabel || 'Desktop',
    skinEffect: 'rainbow',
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

function isBotName(name) {
  return String(name || '').trim().toLowerCase() === 'bot';
}

function pruneExpiredNames(now = Date.now()) {
  let changed = false;
  for (const [key, entry] of nameRegistry.entries()) {
    const lastUsed = entry.lastUsed || entry.lastActive || 0;
    if (now - lastUsed >= ONE_MONTH_MS) {
      nameRegistry.delete(key);
      changed = true;
    }
  }
  if (changed) scheduleSaveData();
}

function createUniqueFallbackName(baseCandidate) {
  const cleanBase = baseCandidate.replace(/#\d+$/, '').slice(0, 11) || 'Player';
  for (let i = 0; i < 100; i++) {
    const tag = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${cleanBase}#${tag}`;
    if (!nameRegistry.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
}

function claimOrTouchUniqueName(rawName, stats = {}, friends = [], requestedEffect = null, profileId = null, deviceType = 'Desktop') {
  const now = Date.now();
  pruneExpiredNames(now);

  let candidate = (rawName || '').trim().slice(0, 16);
  if (!candidate) {
    candidate = `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  if (isBotName(candidate)) {
    candidate = 'Player';
  }

  const key = candidate.toLowerCase();
  const existing = nameRegistry.get(key);
  const acc = profileId ? accountProfiles.get(profileId) : null;
  const chosenEffect = sanitizeEffect(
    requestedEffect || (acc && acc.skinEffect) || (existing && existing.skinEffect) || 'rainbow'
  );
  const resolvedDevice = deviceType || (acc && acc.deviceType) || (existing && existing.deviceType) || 'Desktop';

  const isOwner = !existing || (profileId && existing.ownerProfileId === profileId) || (!existing.ownerProfileId && profileId);

  if (isOwner) {
    const canonicalName = existing ? existing.name : candidate;
    if (acc && acc.nickname && acc.nickname.toLowerCase() !== key) {
      const oldEntry = nameRegistry.get(acc.nickname.toLowerCase());
      if (oldEntry && oldEntry.ownerProfileId === profileId) {
        nameRegistry.delete(acc.nickname.toLowerCase());
      }
    }

    nameRegistry.set(key, {
      name: canonicalName,
      deviceType: resolvedDevice,
      ownerProfileId: profileId || (existing && existing.ownerProfileId) || null,
      claimedAt: existing && existing.claimedAt ? existing.claimedAt : now,
      lastUsed: now,
      lastActive: now,
      bestScore: Math.max(existing ? (existing.bestScore || 0) : 0, acc ? (acc.bestScore || 0) : 0, stats.bestScore || 0),
      allTimeKills: Math.max(existing ? existing.allTimeKills : 0, acc ? (acc.totalKills || 0) : 0, stats.totalKills || 0),
      allTimeFood: Math.max(existing ? existing.allTimeFood : 0, acc ? (acc.foodCollected || 0) : 0, stats.foodCollected || 0),
      skinEffect: chosenEffect,
      friends: new Set([
        ...(existing ? Array.from(existing.friends) : []),
        ...(Array.isArray(friends) ? friends.filter((f) => !isBotName(f)) : [])
      ]),
      invitedRooms: existing && existing.invitedRooms ? existing.invitedRooms : new Set()
    });

    if (acc) {
      acc.nickname = canonicalName;
      acc.deviceType = resolvedDevice;
      acc.skinEffect = chosenEffect;
    }
    scheduleSaveData();
    return { claimedName: canonicalName, savedEffect: chosenEffect };
  }

  const disambiguated = createUniqueFallbackName(candidate);
  const dKey = disambiguated.toLowerCase();
  nameRegistry.set(dKey, {
    name: disambiguated,
    deviceType: resolvedDevice,
    ownerProfileId: profileId || null,
    claimedAt: now,
    lastUsed: now,
    lastActive: now,
    bestScore: acc ? (acc.bestScore || 0) : (stats.bestScore || 0),
    allTimeKills: acc ? (acc.totalKills || 0) : (stats.totalKills || 0),
    allTimeFood: acc ? (acc.foodCollected || 0) : (stats.foodCollected || 0),
    skinEffect: chosenEffect,
    friends: new Set(Array.isArray(friends) ? friends.filter((f) => !isBotName(f)) : []),
    invitedRooms: new Set()
  });
  if (acc) {
    acc.nickname = disambiguated;
    acc.deviceType = resolvedDevice;
    acc.skinEffect = chosenEffect;
  }
  scheduleSaveData();
  return { claimedName: disambiguated, savedEffect: chosenEffect };
}

function recordPlayerProgress(name, killsDelta = 0, foodDelta = 0, scoreSample = 0, profileId = null, roundWinDelta = 0, deviceType = null) {
  if (!name || isBotName(name)) return;
  const now = Date.now();
  const key = name.toLowerCase();
  let entry = nameRegistry.get(key);
  if (!entry) {
    entry = {
      name,
      deviceType: deviceType || 'Desktop',
      ownerProfileId: profileId || null,
      claimedAt: now,
      lastUsed: now,
      lastActive: now,
      bestScore: 0,
      allTimeKills: 0,
      allTimeFood: 0,
      skinEffect: 'rainbow',
      friends: new Set(),
      invitedRooms: new Set()
    };
    nameRegistry.set(key, entry);
  }
  if (deviceType) entry.deviceType = deviceType;
  entry.lastUsed = now;
  entry.lastActive = now;
  entry.allTimeKills += Math.max(0, killsDelta);
  entry.allTimeFood += Math.max(0, foodDelta);
  if (scoreSample > (entry.bestScore || 0)) {
    entry.bestScore = Math.floor(scoreSample);
  }

  const resolvedProfileId = profileId || entry.ownerProfileId;
  if (resolvedProfileId && accountProfiles.has(resolvedProfileId)) {
    const acc = accountProfiles.get(resolvedProfileId);
    if (deviceType) acc.deviceType = deviceType;
    acc.totalKills = (acc.totalKills || 0) + Math.max(0, killsDelta);
    acc.foodCollected = (acc.foodCollected || 0) + Math.max(0, foodDelta);
    acc.roundWins = (acc.roundWins || 0) + Math.max(0, roundWinDelta);
    if (scoreSample > (acc.bestScore || 0)) {
      acc.bestScore = Math.floor(scoreSample);
    }
    acc.updatedAt = now;
  }
  scheduleSaveData();
}

function getAllTimeLeaderboard() {
  const now = Date.now();
  pruneExpiredNames(now);
  const list = [];
  for (const entry of nameRegistry.values()) {
    if (isBotName(entry.name)) continue;
    list.push({
      name: entry.name,
      deviceType: entry.deviceType || 'Desktop',
      bestScore: entry.bestScore || 0,
      allTimeKills: entry.allTimeKills || 0,
      allTimeFood: entry.allTimeFood || 0
    });
  }
  list.sort((a, b) => b.bestScore - a.bestScore || b.allTimeKills - a.allTimeKills || b.allTimeFood - a.allTimeFood);
  return list.slice(0, 500);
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
    if (distanceToRect(x, y, b) < margin) {
      return false;
    }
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

    let tooCloseToSnake = false;
    for (const s of snakesMap.values()) {
      if (!s.alive) continue;
      if (Math.hypot(s.x - x, s.y - y) < 300) {
        tooCloseToSnake = true;
        break;
      }
    }
    if (!tooCloseToSnake) return { x, y };
  }
  return { x: arenaSize * 0.5, y: arenaSize * 0.2 };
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

const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
const rooms = new Map();
let dupCounter = 1;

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

function createRoom(config = {}) {
  const id = config.id || `DUP-${dupCounter++}`;
  const isPrivate = Boolean(config.isPrivate);
  const initialMap = MAPS[0];

  const room = {
    id,
    isPrivate,
    privateCode: isPrivate ? (config.privateCode || generateUniqueServerCode(config.region || 'Canada')) : null,
    maxHumans: isPrivate
      ? Math.max(2, Math.min(MAX_PRIVATE_HUMANS, Number(config.maxPlayers) || MAX_PRIVATE_HUMANS))
      : MAX_PUBLIC_HUMANS,
    botCount: isPrivate
      ? Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(config.botCount) ?? DEFAULT_PUBLIC_BOTS))
      : DEFAULT_PUBLIC_BOTS,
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
    votes: [0, 0, 0, 0, 0],
    voterIds: new Set(),
    snakes: new Map(),
    foods: [],
    foodIdCounter: 1,
    tauntLog: [],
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

function normalizeRainbowSkin(skinInput) {
  const effect = sanitizeEffect(skinInput && skinInput.effect);
  return {
    id: 'rainbow_full',
    name: 'Full Rainbow Spectrum',
    colors: [...RAINBOW_SPECTRUM],
    effect
  };
}

function createSnakeEntity(room, id, name, isBot = false, skinPayload = null, profileId = null, deviceType = 'Desktop') {
  const angle = randRange(-Math.PI, Math.PI);
  const spawn = getSafeSpawnPoint(room, room.snakes, angle);
  const skin = isBot
    ? { id: 'bot_rainbow', name: 'Bot', colors: [...RAINBOW_SPECTRUM], effect: 'rainbow' }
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
    profileId,
    name: isBot ? 'Bot' : ((name || '').trim().slice(0, 16) || `Guest-${Math.floor(1000 + Math.random() * 9000)}`),
    deviceType: isBot ? 'Bot' : (deviceType || 'Desktop'),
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
    botTauntTimer: randRange(8, 18)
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
      room.snakes.set(botId, createSnakeEntity(room, botId, 'Bot', true, null, null, 'Bot'));
    }
  } else if (existingBots.length > desiredBots) {
    const toRemove = existingBots.slice(desiredBots);
    for (const b of toRemove) {
      room.snakes.delete(b.id);
    }
  }
}

function recordTauntEntry(room, targetName, tauntType, actorLabel) {
  room.tauntLog.push({
    target: targetName,
    taunt: tauntType,
    by: actorLabel,
    at: Date.now()
  });
  if (room.tauntLog.length > 100) {
    room.tauntLog.shift();
  }
}

function applyTauntEffect(room, target, tauntType, actorLabel = 'Someone') {
  if (!room.mods || !room.mods.allowTaunts) return;
  if (!target || !target.alive) return;
  recordTauntEntry(room, target.name, tauntType, actorLabel);
  if (tauntType === 'fling') {
    target.flingTimer = 2.0;
    target.angle = normalizeAngle(target.angle + randRange(-1.3, 1.3));
  } else if (tauntType === 'burn') {
    target.burnTimer = 5.5;
  } else if (tauntType === 'freeze') {
    target.freezeTimer = FREEZE_DURATION_SEC;
    target.boosting = false;
  } else if (tauntType === 'explode') {
    eliminateSnake(room, target, null, true);
  } else if (tauntType === 'scramble') {
    target.scrambleTimer = 6.5;
  }
}

function eliminateSnake(room, snake, killerSnake = null, exploded = false) {
  if (!snake.alive) return;
  const activeTaunts = [];
  if (snake.burnTimer > 0) activeTaunts.push('burn');
  if (snake.freezeTimer > 0) activeTaunts.push('freeze');
  if (snake.flingTimer > 0) activeTaunts.push('fling');
  if (snake.scrambleTimer > 0) activeTaunts.push('scramble');
  if (exploded) activeTaunts.push('explode');

  for (const t of activeTaunts) {
    recordTauntEntry(room, snake.name, t, killerSnake ? killerSnake.name : 'Arena');
  }

  snake.alive = false;
  snake.respawnTimer = RESPAWN_COOLDOWN;
  snake.boosting = false;
  snake.burnTimer = 0;
  snake.freezeTimer = 0;
  snake.flingTimer = 0;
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
      recordPlayerProgress(killerSnake.name, 1, 0, killerSnake.score, killerSnake.profileId, 0, killerSnake.deviceType);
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

  const liveCandidates = Array.from(room.snakes.values()).filter((s) => s.alive && s.id !== snake.id);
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

const TAUNT_TYPES = ['fling', 'burn', 'freeze', 'explode', 'scramble'];

function updateBotAI(room, bot) {
  bot.botTurnTimer -= DT;
  bot.botTauntTimer -= DT;

  if (bot.botTauntTimer <= 0) {
    bot.botTauntTimer = randRange(14, 28);
    if (room.mods && room.mods.allowTaunts) {
      const candidates = Array.from(room.snakes.values()).filter((s) => s.alive && s.id !== bot.id);
      if (candidates.length > 0 && Math.random() < 0.5) {
        const victim = candidates[Math.floor(Math.random() * candidates.length)];
        applyTauntEffect(room, victim, TAUNT_TYPES[Math.floor(Math.random() * TAUNT_TYPES.length)], 'Bot');
      }
    }
  }

  let dangerLeft = 0;
  let dangerRight = 0;
  let dangerCenter = 0;
  for (const dist of [90, 165, 240]) {
    if (!isPointSafeFromBarriers(bot.x + Math.cos(bot.angle) * dist, bot.y + Math.sin(bot.angle) * dist, room, 75)) {
      dangerCenter += 2;
    }
    if (!isPointSafeFromBarriers(bot.x + Math.cos(bot.angle - 0.55) * dist, bot.y + Math.sin(bot.angle - 0.55) * dist, room, 75)) {
      dangerLeft += 1;
    }
    if (!isPointSafeFromBarriers(bot.x + Math.cos(bot.angle + 0.55) * dist, bot.y + Math.sin(bot.angle + 0.55) * dist, room, 75)) {
      dangerRight += 1;
    }
  }

  if (dangerCenter > 0 || dangerLeft > 0 || dangerRight > 0) {
    bot.boosting = false;
    bot.steer = dangerLeft > dangerRight ? 1 : -1;
    return;
  }

  if (bot.botTurnTimer <= 0) {
    bot.botTurnTimer = randRange(0.45, 1.2);
    bot.steer = [-1, 0, 1][Math.floor(Math.random() * 3)];
    bot.boosting = Math.random() < 0.12;
  }
}

function stepRoom(room) {
  const arenaSize = getRoomArenaSize(room);
  const barriers = getActiveBarriers(room);

  for (const snake of room.snakes.values()) {
    if (!snake.alive) {
      if (snake.respawnTimer > 0) {
        snake.respawnTimer = Math.max(0, +(snake.respawnTimer - DT).toFixed(1));
        if (snake.respawnTimer <= 0) {
          respawnSnake(room, snake);
        }
      }
      continue;
    }

    if (snake.isBot) {
      updateBotAI(room, snake);
    }

    if (snake.freezeTimer > 0) snake.freezeTimer = Math.max(0, +(snake.freezeTimer - DT).toFixed(2));
    if (snake.flingTimer > 0) snake.flingTimer = Math.max(0, +(snake.flingTimer - DT).toFixed(2));
    if (snake.scrambleTimer > 0) snake.scrambleTimer = Math.max(0, +(snake.scrambleTimer - DT).toFixed(2));
    if (snake.burnTimer > 0) snake.burnTimer = Math.max(0, +(snake.burnTimer - DT).toFixed(2));

    const canBoost = Boolean(snake.boosting) && snake.freezeTimer <= 0 && snake.score >= 5;
    const speed = snake.freezeTimer > 0 ? 105 : snake.flingTimer > 0 ? 430 : canBoost ? 340 : 215;
    const turnRate = snake.freezeTimer > 0 ? 1.8 : 4.2;
    const steerDir = snake.scrambleTimer > 0 ? -snake.steer : snake.steer;

    snake.angle = normalizeAngle(snake.angle + steerDir * turnRate * DT);
    snake.x += Math.cos(snake.angle) * speed * DT;
    snake.y += Math.sin(snake.angle) * speed * DT;

    if (canBoost) {
      snake.boostDropAccumulator += DT;
      if (snake.boostDropAccumulator >= 0.25) {
        snake.boostDropAccumulator = 0;
        snake.score = Math.max(0, snake.score - 2);
        snake.targetLength = Math.max(12, snake.targetLength - 0.35);
      }
    }

    if (snake.x < 14 || snake.x > arenaSize - 14 || snake.y < 14 || snake.y > arenaSize - 14) {
      eliminateSnake(room, snake, null, false);
      continue;
    }

    let hitBarrier = false;
    for (const b of barriers) {
      if (circleRectCollision(snake.x, snake.y, snake.radius, b)) {
        hitBarrier = true;
        break;
      }
    }
    if (hitBarrier) {
      eliminateSnake(room, snake, null, false);
      continue;
    }

    const head = snake.segments[0] || { x: snake.x, y: snake.y };
    const distMoved = Math.hypot(snake.x - head.x, snake.y - head.y);
    if (distMoved >= 7) {
      snake.segments.unshift({ x: snake.x, y: snake.y });
      const desiredLen = Math.max(12, Math.floor(snake.targetLength));
      while (snake.segments.length > desiredLen) {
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
          recordPlayerProgress(snake.name, 0, 1, snake.score, snake.profileId, 0, snake.deviceType);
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
        const seg = other.segments[i];
        if (Math.hypot(snake.x - seg.x, snake.y - seg.y) < snake.radius + 9) {
          eliminateSnake(room, snake, other, false);
          break;
        }
      }
      if (!snake.alive) break;
    }
  }

  while (room.foods.length < FOOD_TARGET) {
    spawnFood(room);
  }
}

setInterval(() => {
  for (const room of rooms.values()) {
    stepRoom(room);
  }
}, 1000 / TICK_RATE);

setInterval(() => {
  for (const room of rooms.values()) {
    room.timer -= 1;
    if (room.timer <= 0) {
      if (room.phase === 'PLAYING') {
        room.phase = 'VOTING';
        room.timer = INTERMISSION_DURATION;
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
        for (const s of room.snakes.values()) {
          if (!s.isBot) {
            recordPlayerProgress(s.name, 0, 0, s.score, s.profileId, s.score > 0 ? 1 : 0, s.deviceType);
          }
          respawnSnake(room, s);
        }
        io.to(room.id).emit('round_started', { map: room.map });
      }
    }

    const snakesList = Array.from(room.snakes.values()).map((s) => ({
      id: s.id,
      name: s.isBot ? 'Bot' : s.name,
      deviceType: s.isBot ? 'Bot' : (s.deviceType || 'Desktop'),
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
      lat: room.lat,
      lon: room.lon,
      arenaSize: getRoomArenaSize(room),
      phase: room.phase,
      timer: room.timer,
      votes: room.votes,
      map: room.map,
      snakes: snakesList,
      foods: room.foods
    });
  }
}, 1000);

function getPublicServersSummary() {
  const list = [];
  for (const room of rooms.values()) {
    if (room.isPrivate) continue;
    let humans = 0;
    for (const s of room.snakes.values()) {
      if (!s.isBot) humans++;
    }
    list.push({
      id: room.id,
      region: room.region,
      location: room.location,
      lat: room.lat,
      lon: room.lon,
      mapName: room.map.name,
      humans,
      maxHumans: room.maxHumans
    });
  }
  return list;
}

function joinSocketToRoom(socket, room, payload = {}) {
  if (socket.data.roomId && rooms.has(socket.data.roomId)) {
    const prevRoom = rooms.get(socket.data.roomId);
    prevRoom.snakes.delete(socket.id);
    socket.leave(prevRoom.id);
    ensureBots(prevRoom);
  }

  const profileId = socket.data.profileId || null;
  const deviceType = payload.deviceType || socket.data.deviceType || 'Desktop';
  const claimed = claimOrTouchUniqueName(
    payload.nickname || socket.data.nickname,
    {},
    socket.data.friends || [],
    payload.skin && payload.skin.effect,
    profileId,
    deviceType
  );

  socket.data.nickname = claimed.claimedName;
  socket.data.deviceType = deviceType;
  socket.data.roomId = room.id;
  socketByName.set(claimed.claimedName.toLowerCase(), socket.id);

  const snake = createSnakeEntity(
    room,
    socket.id,
    claimed.claimedName,
    false,
    { ...(payload.skin || {}), effect: claimed.savedEffect },
    profileId,
    deviceType
  );
  room.snakes.set(socket.id, snake);
  ensureBots(room);
  socket.join(room.id);

  socket.emit('joined_room', {
    playerId: socket.id,
    roomId: room.id,
    region: room.region,
    location: room.location,
    lat: room.lat,
    lon: room.lon,
    arenaSize: getRoomArenaSize(room),
    maps: MAPS,
    map: room.map
  });
}

io.on('connection', (socket) => {
  const detectedRegion = detectRegionFromSocket(socket);
  socket.data.regionInfo = detectedRegion;
  socket.data.deviceType = 'Desktop';

  socket.on('init_server_profile', (payload = {}) => {
    const dev = payload.deviceLabel || 'Desktop';
    socket.data.deviceType = dev;
    const acc = getOrCreateAccountProfile(payload.profileId, dev);
    socket.data.profileId = acc.profileId;
    if (acc.nickname) socket.data.nickname = acc.nickname;
    socket.emit('server_profile_loaded', serializeAccountProfile(acc));
  });

  socket.on('sync_profile', (payload = {}) => {
    const dev = payload.deviceType || socket.data.deviceType || 'Desktop';
    socket.data.deviceType = dev;
    const acc = getOrCreateAccountProfile(payload.profileId || socket.data.profileId, dev);
    socket.data.profileId = acc.profileId;
    if (Array.isArray(payload.friends)) {
      socket.data.friends = payload.friends.filter((f) => !isBotName(f));
      acc.friends = socket.data.friends;
    }
    if (payload.nickname) {
      const claimed = claimOrTouchUniqueName(
        payload.nickname,
        {},
        socket.data.friends || [],
        payload.skinEffect,
        acc.profileId,
        dev
      );
      socket.data.nickname = claimed.claimedName;
      socketByName.set(claimed.claimedName.toLowerCase(), socket.id);
    } else if (payload.skinEffect) {
      acc.skinEffect = sanitizeEffect(payload.skinEffect);
    }
    scheduleSaveData();
    socket.emit('server_profile_loaded', serializeAccountProfile(acc));
  });

  socket.on('get_servers', () => {
    socket.emit('welcome_info', {
      region: detectedRegion.region,
      lat: detectedRegion.lat,
      lon: detectedRegion.lon,
      maps: MAPS,
      servers: getPublicServersSummary(),
      leaderboard: getAllTimeLeaderboard()
    });
  });

  socket.on('quick_play_closest', (payload = {}) => {
    let chosenRoom = null;
    for (const r of rooms.values()) {
      if (r.isPrivate) continue;
      let humans = 0;
      for (const s of r.snakes.values()) if (!s.isBot) humans++;
      if (humans < r.maxHumans) {
        chosenRoom = r;
        break;
      }
    }
    if (!chosenRoom) chosenRoom = createRoom(detectedRegion);
    joinSocketToRoom(socket, chosenRoom, payload);
  });

  socket.on('join_specific_room', (payload = {}) => {
    const target = rooms.get(payload.roomId);
    if (!target) {
      return socket.emit('action_notice', { message: 'Server not found' });
    }
    joinSocketToRoom(socket, target, payload);
  });

  socket.on('join_private_by_code', (payload = {}) => {
    const code = String(payload.code || '').trim().toLowerCase();
    for (const r of rooms.values()) {
      if (r.isPrivate && r.privateCode && r.privateCode.toLowerCase() === code) {
        return joinSocketToRoom(socket, r, payload);
      }
    }
    socket.emit('action_notice', { message: 'Private room code not found' });
  });

  socket.on('leave_room', () => {
    const rid = socket.data.roomId;
    if (rid && rooms.has(rid)) {
      const room = rooms.get(rid);
      room.snakes.delete(socket.id);
      socket.leave(rid);
      ensureBots(room);
    }
    socket.data.roomId = null;
  });

  socket.on('player_input', (input = {}) => {
    const rid = socket.data.roomId;
    if (!rid || !rooms.has(rid)) return;
    const room = rooms.get(rid);
    const snake = room.snakes.get(socket.id);
    if (!snake || !snake.alive) return;
    const steer = Number(input.steer) || 0;
    snake.steer = Math.max(-1, Math.min(1, steer));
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
        allTimeFood: 0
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
        allTimeFood: entry.allTimeFood || 0
      });
    }
  });

  socket.on('create_voice_party', ({ partySize } = {}) => {
    const pid = `PARTY-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const vp = {
      id: pid,
      hostId: socket.id,
      hostName: socket.data.nickname || 'Player',
      maxSize: Math.max(2, Math.min(30, Number(partySize) || 30)),
      members: new Set([socket.id])
    };
    voiceParties.set(pid, vp);
    socket.data.partyId = pid;
    socket.emit('voice_party_joined', { partyId: pid });
  });

  socket.on('leave_voice_party', () => {
    const pid = socket.data.partyId;
    if (pid && voiceParties.has(pid)) {
      const vp = voiceParties.get(pid);
      vp.members.delete(socket.id);
      for (const mId of vp.members) {
        io.to(mId).emit('voice_peer_left', { peerId: socket.id });
      }
      if (vp.members.size === 0) voiceParties.delete(pid);
    }
    socket.data.partyId = null;
    socket.emit('voice_party_left');
  });

  socket.on('invite_friend_to_party', ({ targetName, partyId } = {}) => {
    const clean = String(targetName || '').trim().toLowerCase();
    const targetSocketId = socketByName.get(clean);
    if (targetSocketId) {
      io.to(targetSocketId).emit('party_invite_received', {
        fromName: socket.data.nickname || 'Player',
        partyId: partyId || socket.data.partyId || ''
      });
    }
  });

  socket.on('voice_signal', ({ to, signal, channel } = {}) => {
    if (!to || !signal) return;
    io.to(to).emit('voice_signal', { from: socket.id, signal, channel: channel || 'party' });
  });

  socket.on('request_private_vc', ({ targetName } = {}) => {
    const targetSocketId = socketByName.get(String(targetName || '').trim().toLowerCase());
    if (targetSocketId) {
      io.to(targetSocketId).emit('private_vc_invite', {
        fromId: socket.id,
        fromName: socket.data.nickname || 'Player'
      });
    }
  });

  socket.on('respond_private_vc', ({ fromId, accepted } = {}) => {
    if (accepted && fromId) {
      io.to(fromId).emit('private_vc_accepted', { peerId: socket.id, initiator: true });
      socket.emit('private_vc_accepted', { peerId: fromId, initiator: false });
    }
  });

  socket.on('send_chat', (msg = {}) => {
    const text = String(msg.text || '').trim().slice(0, 220);
    if (!text) return;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const fromName = socket.data.nickname || 'Player';

    if (text.startsWith('@')) {
      const spaceIdx = text.indexOf(' ');
      if (spaceIdx > 1) {
        const targetNick = text.slice(1, spaceIdx).trim().toLowerCase();
        const body = text.slice(spaceIdx + 1).trim();
        const targetSocketId = socketByName.get(targetNick);
        if (targetSocketId && body) {
          const dmPayload = { privateMsg: true, from: fromName, text: body, time: timeStr };
          io.to(targetSocketId).emit('chat_message', dmPayload);
          socket.emit('chat_message', dmPayload);
        }
      }
      return;
    }

    if (msg.partyOnly && socket.data.partyId && voiceParties.has(socket.data.partyId)) {
      const vp = voiceParties.get(socket.data.partyId);
      const partyPayload = { partyMsg: true, from: fromName, text, time: timeStr };
      for (const mId of vp.members) {
        io.to(mId).emit('chat_message', partyPayload);
      }
      return;
    }

    if (msg.friendsOnly) {
      const friendPayload = { friendMsg: true, from: fromName, text, time: timeStr };
      socket.emit('chat_message', friendPayload);
      for (const fname of socket.data.friends || []) {
        const fSid = socketByName.get(String(fname).toLowerCase());
        if (fSid) io.to(fSid).emit('chat_message', friendPayload);
      }
      return;
    }

    const rid = socket.data.roomId;
    if (rid) {
      io.to(rid).emit('chat_message', { from: fromName, text, time: timeStr });
    }
  });

  socket.on('ping_check', (clientTime) => {
    const rid = socket.data.roomId;
    const room = rid && rooms.has(rid) ? rooms.get(rid) : null;
    socket.emit('pong_check', {
      clientTime,
      roomLat: room ? room.lat : detectedRegion.lat,
      roomLon: room ? room.lon : detectedRegion.lon
    });
  });

  socket.on('disconnect', () => {
    if (socket.data.nickname) {
      socketByName.delete(socket.data.nickname.toLowerCase());
    }
    const rid = socket.data.roomId;
    if (rid && rooms.has(rid)) {
      const room = rooms.get(rid);
      room.snakes.delete(socket.id);
      ensureBots(room);
    }
    const pid = socket.data.partyId;
    if (pid && voiceParties.has(pid)) {
      const vp = voiceParties.get(pid);
      vp.members.delete(socket.id);
      for (const mId of vp.members) {
        io.to(mId).emit('voice_peer_left', { peerId: socket.id });
      }
      if (vp.members.size === 0) voiceParties.delete(pid);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`SNAKE server listening on port ${PORT}`);
});
