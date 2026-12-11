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
const BARRIER_SAFE_MARGIN = 95;
const SPAWN_BARRIER_CLEARANCE = 230;
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const PLAYER_TAUNT_COOLDOWN_MS = 60 * 1000;
const FREEZE_DURATION_SEC = 8;
const MAX_VOICE_PARTY_SIZE = 30;
const MIN_VOICE_PARTY_SIZE = 2;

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

const BOT_NAMES = [
  'Viper-X', 'NeonFang', 'CyberCoil', 'PulseByte', 'ZeroDrift',
  'FluxScale', 'NovaVenom', 'GridRunner', 'ArcPython', 'SynthBoa'
];

// ==========================================
// PERSISTENT DISK-BACKED ACCOUNTS & STRICT USERNAME OWNERSHIP
// ==========================================
const accountProfiles = new Map();
const nameRegistry = new Map();
const ipBannedSet = new Set();
const publicBannedNames = new Set();
const socketByName = new Map();
const nikoyIpAddresses = new Set();
const playerTauntCooldowns = new Map();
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
    if (Array.isArray(raw.publicBannedNames)) {
      raw.publicBannedNames.forEach((n) => publicBannedNames.add(n));
    }
    if (Array.isArray(raw.ipBannedSet)) {
      raw.ipBannedSet.forEach((ip) => ipBannedSet.add(ip));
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

function serializeAccountProfile(acc) {
  return {
    profileId: acc.profileId,
    nickname: acc.nickname || '',
    skinEffect: sanitizeEffect(acc.skinEffect),
    bestScore: acc.bestScore || 0,
    totalKills: acc.totalKills || 0,
    foodCollected: acc.foodCollected || 0,
    roundWins: acc.roundWins || 0,
    friends: Array.isArray(acc.friends) ? acc.friends : [],
    mainDeviceId: acc.mainDeviceId || null,
    devices: Array.isArray(acc.devices) ? acc.devices : []
  };
}

function getOrCreateAccountProfile(requestedId, deviceLabel = 'Browser Device') {
  const cleanId = (requestedId || '').trim().toUpperCase();
  if (cleanId && accountProfiles.has(cleanId)) {
    const existing = accountProfiles.get(cleanId);
    existing.updatedAt = Date.now();
    return existing;
  }
  const newId = generateServerProfileId();
  const devId = `DEV-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const created = {
    profileId: newId,
    nickname: '',
    skinEffect: 'rainbow',
    bestScore: 0,
    totalKills: 0,
    foodCollected: 0,
    roundWins: 0,
    friends: [],
    mainDeviceId: devId,
    devices: [{ id: devId, name: `${deviceLabel} (${devId})`, lastActive: Date.now() }],
    updatedAt: Date.now()
  };
  accountProfiles.set(newId, created);
  scheduleSaveData();
  return created;
}

function emitSystemLog(roomId, text) {
  const payload = {
    privateMsg: false,
    friendMsg: false,
    partyMsg: false,
    systemLog: true,
    from: 'SYSTEM',
    text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
  if (roomId) {
    io.to(roomId).emit('chat_message', payload);
  } else {
    io.emit('chat_message', payload);
  }
}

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

function sanitizeEffect(eff) {
  return ['none', 'fire', 'frost', 'rainbow'].includes(eff) ? eff : 'rainbow';
}

function createUniqueFallbackName(baseCandidate) {
  const safeBase = baseCandidate.toLowerCase() === 'nikoy' ? 'Player' : baseCandidate.slice(0, 11);
  for (let i = 0; i < 100; i++) {
    const tag = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${safeBase}#${tag}`;
    if (!nameRegistry.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
}

function claimOrTouchUniqueName(rawName, stats = {}, friends = [], clientIp = '', requestedEffect = null, profileId = null) {
  const now = Date.now();
  pruneExpiredNames(now);

  let candidate = (rawName || '').trim().slice(0, 16);
  if (!candidate) {
    candidate = `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const key = candidate.toLowerCase();
  const existing = nameRegistry.get(key);
  const acc = profileId ? accountProfiles.get(profileId) : null;
  const chosenEffect = sanitizeEffect(
    requestedEffect || (acc && acc.skinEffect) || (existing && existing.skinEffect) || 'rainbow'
  );

  const isOwner =
    !existing ||
    (profileId && existing.ownerProfileId === profileId) ||
    (!existing.ownerProfileId && profileId);

  if (isOwner) {
    const canonicalName = existing ? existing.name : candidate;
    const bestScoreVal = Math.max(
      existing ? (existing.bestScore || 0) : 0,
      acc ? (acc.bestScore || 0) : 0,
      stats.bestScore || 0
    );

    if (acc && acc.nickname && acc.nickname.toLowerCase() !== key) {
      const oldEntry = nameRegistry.get(acc.nickname.toLowerCase());
      if (oldEntry && oldEntry.ownerProfileId === profileId) {
        nameRegistry.delete(acc.nickname.toLowerCase());
      }
    }

    nameRegistry.set(key, {
      name: canonicalName,
      ownerProfileId: profileId || (existing && existing.ownerProfileId) || null,
      ownerIp: clientIp,
      claimedAt: existing && existing.claimedAt ? existing.claimedAt : now,
      lastUsed: now,
      lastActive: now,
      bestScore: bestScoreVal,
      allTimeKills: Math.max(existing ? existing.allTimeKills : 0, acc ? (acc.totalKills || 0) : 0, stats.totalKills || 0),
      allTimeFood: Math.max(existing ? existing.allTimeFood : 0, acc ? (acc.foodCollected || 0) : 0, stats.foodCollected || 0),
      skinEffect: chosenEffect,
      friends: new Set([
        ...(existing ? Array.from(existing.friends) : []),
        ...(Array.isArray(friends) ? friends : [])
      ]),
      invitedRooms: existing && existing.invitedRooms ? existing.invitedRooms : new Set()
    });

    if (acc) {
      acc.nickname = canonicalName;
      acc.skinEffect = chosenEffect;
    }
    scheduleSaveData();
    return {
      claimedName: canonicalName,
      savedEffect: chosenEffect,
      wasTakenByAnother: false
    };
  }

  const disambiguated = createUniqueFallbackName(candidate);
  const dKey = disambiguated.toLowerCase();
  nameRegistry.set(dKey, {
    name: disambiguated,
    ownerProfileId: profileId || null,
    ownerIp: clientIp,
    claimedAt: now,
    lastUsed: now,
    lastActive: now,
    bestScore: acc ? (acc.bestScore || 0) : (stats.bestScore || 0),
    allTimeKills: acc ? (acc.totalKills || 0) : (stats.totalKills || 0),
    allTimeFood: acc ? (acc.foodCollected || 0) : (stats.foodCollected || 0),
    skinEffect: chosenEffect,
    friends: new Set(Array.isArray(friends) ? friends : []),
    invitedRooms: new Set()
  });
  if (acc) {
    acc.nickname = disambiguated;
    acc.skinEffect = chosenEffect;
  }
  scheduleSaveData();
  return {
    claimedName: disambiguated,
    savedEffect: chosenEffect,
    wasTakenByAnother: true
  };
}

function recordPlayerProgress(name, killsDelta = 0, foodDelta = 0, scoreSample = 0, profileId = null, roundWinDelta = 0) {
  if (!name) return;
  const now = Date.now();
  const key = name.toLowerCase();
  let entry = nameRegistry.get(key);
  if (!entry) {
    entry = {
      name,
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
    list.push({
      name: entry.name,
      bestScore: entry.bestScore || 0,
      allTimeKills: entry.allTimeKills || 0,
      allTimeFood: entry.allTimeFood || 0
    });
  }
  list.sort((a, b) => b.bestScore - a.bestScore || b.allTimeKills - a.allTimeKills || b.allTimeFood - a.allTimeFood);
  return list.slice(0, 500);
}

function broadcastVoicePartiesList() {
  const list = [];
  for (const vp of voiceParties.values()) {
    const memberNames = [];
    for (const sid of vp.members) {
      const s = io.sockets.sockets.get(sid);
      if (s) memberNames.push(s.data.nickname || 'Player');
    }
    list.push({
      id: vp.id,
      hostName: vp.hostName,
      count: vp.members.size,
      maxSize: vp.maxSize,
      members: memberNames
    });
  }
  io.emit('voice_parties_update', list);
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

function distanceToRect(px, py, rect) {
  const dx = Math.max(rect.x - px, 0, px - (rect.x + rect.w));
  const dy = Math.max(rect.y - py, 0, py - (rect.y + rect.h));
  return Math.hypot(dx, dy);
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

function createSnakeEntity(room, id, name, isBot = false, skinPayload = null, profileId = null) {
  const angle = randRange(-Math.PI, Math.PI);
  const spawn = getSafeSpawnPoint(room, room.snakes, angle);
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
    profileId,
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
  if (!snake.isBot) {
    const acc = snake.profileId ? accountProfiles.get(snake.profileId) : null;
    const regEntry = nameRegistry.get((snake.name || '').toLowerCase());
    const savedEff = (acc && acc.skinEffect) || (regEntry && regEntry.skinEffect);
    if (savedEff) {
      snake.skin = normalizeRainbowSkin({ effect: savedEff });
    }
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
// BOT AI & MAIN GAME LOOP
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

  bot.boosting = bot.score > 60 && Math.abs(diff) < 0.15 && Math.random() < 0.04;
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
      emitSystemLog(roomId, 'Arena refreshed for optimal performance!');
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
              recordPlayerProgress(snake.name, 0, 1, snake.score, snake.profileId, 0);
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
// SERVER BROWSER, PROFILES, SOCIAL, VOICE PARTIES & SOCKET HANDLERS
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
    emitSystemLog(room.id, 'You are IP-banned from the server.');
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
    emitSystemLog(room.id, 'TV Spectator requires at least 2 bots or 1 player in the server.');
    return;
  }

  const cap = room.isPrivate ? Math.min(MAX_PRIVATE_HUMANS, room.maxHumans || MAX_PRIVATE_HUMANS) : (room.maxHumans || MAX_PUBLIC_HUMANS);
  if (currentHumans >= cap) {
    emitSystemLog(room.id, `Server is full (${cap} players max).`);
    return;
  }

  const profileId = socket.data.profileId || null;
  const { claimedName, savedEffect, wasTakenByAnother } = claimOrTouchUniqueName(
    rawName,
    stats,
    friends,
    ip,
    skinPayload && skinPayload.effect,
    profileId
  );
  const lowerClaimed = claimedName.toLowerCase();

  if (!room.isPrivate && publicBannedNames.has(lowerClaimed)) {
    emitSystemLog(room.id, 'This name is banned from public servers.');
    return;
  }

  const kickedExpiry = room.kickedUntil.get(lowerClaimed);
  if (kickedExpiry && Date.now() < kickedExpiry) {
    emitSystemLog(room.id, 'You were kicked from this private server and cannot rejoin for 24h unless invited.');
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

  const resolvedSkin = normalizeRainbowSkin({ effect: savedEffect });

  if (!isPartySpectator) {
    const snake = createSnakeEntity(room, socket.id, claimedName, false, resolvedSkin, profileId);
    room.snakes.set(socket.id, snake);
    ensureBots(room);
  }

  const acc = profileId ? accountProfiles.get(profileId) : null;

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
    savedEffect,
    wasTakenByAnother,
    profile: acc ? serializeAccountProfile(acc) : null,
    arenaSize: getRoomArenaSize(room),
    maps: MAPS,
    mapIndex: room.mapIndex,
    map: {
      ...room.map,
      barriers: getActiveBarriers(room)
    }
  });
  if (wasTakenByAnother) {
    socket.emit('action_notice', {
      message: `That username is owned by another Server Account ID. Assigned ${claimedName}.`
    });
  }
  emitSystemLog(room.id, `${claimedName} joined ${room.id}.`);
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
  broadcastVoicePartiesList();

  socket.on('init_server_profile', ({ profileId, deviceLabel } = {}) => {
    const acc = getOrCreateAccountProfile(profileId, deviceLabel || 'Browser Device');
    socket.data.profileId = acc.profileId;
    if (acc.nickname) {
      socket.data.nickname = acc.nickname;
      socketByName.set(acc.nickname.toLowerCase(), socket.id);
      if (acc.nickname.toLowerCase() === 'nikoy') nikoyIpAddresses.add(ip);
    }
    socket.emit('server_profile_loaded', serializeAccountProfile(acc));
    socket.emit('friend_servers_update', buildFriendPrivateServers(acc.friends));
    socket.emit('leaderboard_update', getAllTimeLeaderboard());
  });

  socket.on('get_servers', ({ friends } = {}) => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    const effectiveFriends = acc ? acc.friends : friends;
    socket.emit('server_list', {
      region: detected.region,
      location: detected.location,
      lat: detected.lat,
      lon: detected.lon,
      servers: buildServerList(),
      friendServers: buildFriendPrivateServers(effectiveFriends),
      leaderboard: getAllTimeLeaderboard()
    });
    broadcastVoicePartiesList();
  });

  socket.on('sync_profile', ({ profileId, nickname, stats, friends, skinEffect, mainDeviceId, devices } = {}) => {
    const resolvedId = (profileId || socket.data.profileId || '').trim().toUpperCase();
    const acc = getOrCreateAccountProfile(resolvedId, 'Browser Device');
    socket.data.profileId = acc.profileId;

    const cleanNick = (nickname || '').trim().slice(0, 16);

    if (skinEffect) {
      acc.skinEffect = sanitizeEffect(skinEffect);
    }
    if (stats) {
      acc.bestScore = Math.max(acc.bestScore || 0, Number(stats.bestScore) || 0);
      acc.totalKills = Math.max(acc.totalKills || 0, Number(stats.totalKills) || 0);
      acc.foodCollected = Math.max(acc.foodCollected || 0, Number(stats.foodCollected) || 0);
      acc.roundWins = Math.max(acc.roundWins || 0, Number(stats.roundWins) || 0);
    }
    if (Array.isArray(friends)) {
      acc.friends = Array.from(new Set(friends.map((f) => String(f).trim()).filter(Boolean)));
    }
    if (mainDeviceId !== undefined) {
      acc.mainDeviceId = mainDeviceId;
    }
    if (Array.isArray(devices)) {
      acc.devices = devices;
    }
    acc.updatedAt = Date.now();

    if (cleanNick) {
      const { claimedName, wasTakenByAnother } = claimOrTouchUniqueName(
        cleanNick,
        acc,
        acc.friends,
        ip,
        acc.skinEffect,
        acc.profileId
      );

      const prevNick = (socket.data.nickname || '').trim();
      if (prevNick && prevNick.toLowerCase() !== claimedName.toLowerCase()) {
        const prevSocketOwner = socketByName.get(prevNick.toLowerCase());
        if (prevSocketOwner === socket.id) {
          socketByName.delete(prevNick.toLowerCase());
        }
      }

      const key = claimedName.toLowerCase();
      if (key === 'nikoy') nikoyIpAddresses.add(ip);
      socket.data.nickname = claimedName;
      socketByName.set(key, socket.id);
      acc.nickname = claimedName;

      if (wasTakenByAnother) {
        socket.emit('action_notice', {
          message: `Username "${cleanNick}" is owned by another account. Assigned "${claimedName}".`
        });
      }

      if (socket.data.roomId && rooms.has(socket.data.roomId)) {
        const curRoom = rooms.get(socket.data.roomId);
        const liveSnake = curRoom.snakes.get(socket.id);
        if (liveSnake) {
          liveSnake.name = claimedName;
          liveSnake.skin = normalizeRainbowSkin({ effect: acc.skinEffect });
        }
      }
    }

    scheduleSaveData();
    socket.emit('server_profile_loaded', serializeAccountProfile(acc));
    socket.emit('friend_servers_update', buildFriendPrivateServers(acc.friends));
    socket.emit('leaderboard_update', getAllTimeLeaderboard());
  });

  socket.on('add_friend_by_name', ({ targetName } = {}) => {
    const cleanTarget = (targetName || '').trim().slice(0, 16);
    if (!cleanTarget) return;
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    if (acc) {
      if (!acc.friends.includes(cleanTarget)) {
        acc.friends.push(cleanTarget);
        scheduleSaveData();
      }
      socket.emit('server_profile_loaded', serializeAccountProfile(acc));
      socket.emit('friend_servers_update', buildFriendPrivateServers(acc.friends));
    }
    emitSystemLog(socket.data.roomId, `Added ${cleanTarget} to your friends list!`);
  });

  socket.on('view_player_profile', ({ targetName } = {}) => {
    const clean = (targetName || '').trim();
    const entry = nameRegistry.get(clean.toLowerCase());
    socket.emit('player_profile_data', {
      name: entry ? entry.name : clean,
      bestScore: entry ? (entry.bestScore || 0) : 0,
      allTimeKills: entry ? (entry.allTimeKills || 0) : 0,
      allTimeFood: entry ? (entry.allTimeFood || 0) : 0,
      skinEffect: entry ? (entry.skinEffect || 'rainbow') : 'rainbow',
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

  // ==========================================
  // VOICE PARTY (2 TO 30 PEOPLE MAX), PRIVATE VC ACCEPT FLOW & WEBRTC SIGNALING
  // ==========================================
  socket.on('create_voice_party', ({ partySize } = {}) => {
    const desiredCap = Math.max(MIN_VOICE_PARTY_SIZE, Math.min(MAX_VOICE_PARTY_SIZE, Number(partySize) || MAX_VOICE_PARTY_SIZE));
    for (const vp of voiceParties.values()) {
      vp.members.delete(socket.id);
    }
    const partyId = `VP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const hostName = socket.data.nickname || 'Host';
    voiceParties.set(partyId, {
      id: partyId,
      hostName,
      maxSize: desiredCap,
      members: new Set([socket.id])
    });
    socket.join(partyId);
    socket.data.voicePartyId = partyId;
    socket.emit('voice_party_joined', { partyId, hostName, maxSize: desiredCap, peers: [] });
    broadcastVoicePartiesList();
    emitSystemLog(socket.data.roomId, `${hostName} started Voice Party ${partyId} (max ${desiredCap} players).`);
  });

  socket.on('join_voice_party', ({ partyId } = {}) => {
    const vp = voiceParties.get(partyId);
    if (!vp) {
      emitSystemLog(socket.data.roomId, 'Voice party not found.');
      return;
    }
    if (!vp.members.has(socket.id) && vp.members.size >= vp.maxSize) {
      emitSystemLog(socket.data.roomId, `Voice party ${partyId} is full (${vp.maxSize} max).`);
      return;
    }
    for (const otherParty of voiceParties.values()) {
      if (otherParty.id !== partyId) otherParty.members.delete(socket.id);
    }
    const existingPeers = Array.from(vp.members).filter((id) => id !== socket.id);
    vp.members.add(socket.id);
    socket.join(partyId);
    socket.data.voicePartyId = partyId;
    socket.emit('voice_party_joined', {
      partyId: vp.id,
      hostName: vp.hostName,
      maxSize: vp.maxSize,
      peers: existingPeers
    });
    for (const peerId of existingPeers) {
      io.to(peerId).emit('voice_peer_joined', { peerId: socket.id, peerName: socket.data.nickname || 'Player' });
    }
    broadcastVoicePartiesList();
    emitSystemLog(socket.data.roomId, `${socket.data.nickname || 'Player'} joined Voice Party ${partyId}.`);
  });

  socket.on('leave_voice_party', () => {
    const pid = socket.data.voicePartyId;
    if (pid && voiceParties.has(pid)) {
      const vp = voiceParties.get(pid);
      vp.members.delete(socket.id);
      socket.leave(pid);
      io.to(pid).emit('voice_peer_left', { peerId: socket.id });
      if (vp.members.size === 0) voiceParties.delete(pid);
    }
    socket.data.voicePartyId = null;
    socket.emit('voice_party_left');
    broadcastVoicePartiesList();
  });

  socket.on('request_private_vc', ({ targetName } = {}) => {
    const cleanTarget = (targetName || '').trim();
    if (!cleanTarget) return;
    const targetSockId = socketByName.get(cleanTarget.toLowerCase());
    if (!targetSockId || targetSockId === socket.id) {
      socket.emit('action_notice', { message: `Player "${cleanTarget}" is not online right now.` });
      return;
    }
    const callerName = socket.data.nickname || 'Player';
    socket.emit('private_vc_pending', { targetId: targetSockId, targetName: cleanTarget });
    io.to(targetSockId).emit('private_vc_invite', {
      fromId: socket.id,
      fromName: callerName
    });
  });

  socket.on('respond_private_vc', ({ fromId, accepted } = {}) => {
    if (!fromId) return;
    const responderName = socket.data.nickname || 'Player';
    if (accepted) {
      socket.emit('private_vc_accepted', { peerId: fromId, peerName: 'Caller', initiator: false });
      io.to(fromId).emit('private_vc_accepted', { peerId: socket.id, peerName: responderName, initiator: true });
    } else {
      io.to(fromId).emit('private_vc_declined', { byId: socket.id, byName: responderName });
    }
  });

  socket.on('end_private_vc', ({ peerId } = {}) => {
    if (!peerId) return;
    io.to(peerId).emit('private_vc_ended', { peerId: socket.id });
  });

  socket.on('voice_signal', ({ to, signal, channel } = {}) => {
    if (!to || !signal) return;
    io.to(to).emit('voice_signal', { from: socket.id, signal, channel: channel || 'private_vc' });
  });

  socket.on('quick_play_closest', ({ nickname, skin } = {}) => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    const closestRoom = findClosestPublicRoom(detected);
    joinPlayerToRoom(socket, closestRoom, nickname, skin, acc || {}, acc ? acc.friends : []);
  });

  socket.on('join_random', ({ nickname, skin } = {}) => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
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
    joinPlayerToRoom(socket, targetRoom, nickname, skin, acc || {}, acc ? acc.friends : []);
  });

  socket.on('join_low_ping', ({ nickname, skin } = {}) => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    const closestRoom = findClosestPublicRoom(detected);
    joinPlayerToRoom(socket, closestRoom, nickname, skin, acc || {}, acc ? acc.friends : []);
  });

  socket.on('join_specific_room', ({ roomId, nickname, skin } = {}) => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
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
    joinPlayerToRoom(socket, room, nickname, skin, acc || {}, acc ? acc.friends : []);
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
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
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
      allowTaunts: Boolean(mods && mods.allowTaunts)
    };

    const parsedBots = isPrivate
      ? Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(botCount) ?? 0))
      : DEFAULT_PUBLIC_BOTS;
    const parsedMaxPlayers = isPrivate
      ? Math.max(2, Math.min(MAX_PRIVATE_HUMANS, Number(maxPlayers) || MAX_PRIVATE_HUMANS))
      : MAX_PUBLIC_HUMANS;

    const chosenHostMode = isPrivate && hostMode === 'party' ? 'party' : 'online';
    if (isPrivate && chosenHostMode === 'party' && parsedBots < 2) {
      emitSystemLog(socket.data.roomId, 'TV Spectator requires at least 2 bots or 1 player. Set Bot Amount to at least 2!');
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

    joinPlayerToRoom(socket, newRoom, cleanHostName, skin, acc || {}, acc ? acc.friends : []);
    io.emit('server_list', {
      region: detected.region,
      location: detected.location,
      servers: buildServerList(),
      leaderboard: getAllTimeLeaderboard()
    });
  });

  socket.on('join_private_by_code', ({ code, nickname, skin } = {}) => {
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;
    const cleanCode = (code || '').trim().toLowerCase();
    let target = null;
    for (const room of rooms.values()) {
      if (room.isPrivate && room.privateCode === cleanCode) {
        target = room;
        break;
      }
    }
    if (!target) {
      emitSystemLog(socket.data.roomId, 'Private server code not found.');
      return;
    }

    const { claimedName } = claimOrTouchUniqueName(
      nickname,
      acc || {},
      acc ? acc.friends : [],
      ip,
      skin && skin.effect,
      socket.data.profileId
    );
    const kickedExpiry = target.kickedUntil.get(claimedName.toLowerCase());
    if (kickedExpiry && Date.now() < kickedExpiry) {
      emitSystemLog(socket.data.roomId, 'You were kicked from this server and cannot rejoin for 1 day unless invited.');
      return;
    }

    if (target.joinMode === 'invite_friends') {
      const entry = nameRegistry.get(claimedName.toLowerCase());
      const invited = entry && entry.invitedRooms && entry.invitedRooms.has(target.id);
      if (!invited) {
        emitSystemLog(socket.data.roomId, 'This server is set to Invite Friends only.');
        return;
      }
    }

    joinPlayerToRoom(socket, target, claimedName, skin, acc || {}, acc ? acc.friends : []);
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
        ownerProfileId: null,
        ownerIp: '',
        claimedAt: Date.now(),
        lastUsed: Date.now(),
        lastActive: Date.now(),
        bestScore: 0,
        allTimeKills: 0,
        allTimeFood: 0,
        skinEffect: 'rainbow',
        friends: new Set(),
        invitedRooms: new Set()
      };
      nameRegistry.set(lowerF, entry);
    }
    if (!entry.invitedRooms) entry.invitedRooms = new Set();
    entry.invitedRooms.add(room.id);
    scheduleSaveData();

    const targetSocketId = socketByName.get(lowerF);
    if (targetSocketId) {
      io.to(targetSocketId).emit('chat_message', {
        privateMsg: false,
        friendMsg: true,
        partyMsg: false,
        systemLog: true,
        from: 'INVITE',
        text: `Invited by ${socket.data.nickname || 'Host'} to ${room.id} (Code: ${room.privateCode || 'N/A'})`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }
    emitSystemLog(room.id, `Invite sent to ${cleanFriend}!`);
  });

  socket.on('host_kick_player', ({ targetName } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate || room.hostSocketId !== socket.id) return;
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
    emitSystemLog(room.id, `Removed ${targetName} from the room.`);
  });

  socket.on('host_change_code', ({ newCode } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || !room.isPrivate || room.hostSocketId !== socket.id) return;
    const clean = (newCode || '').trim().toLowerCase() || generateUniqueServerCode(room.region);
    if (isCodeInUse(clean) && room.privateCode !== clean) {
      emitSystemLog(room.id, 'That code is already in use by another server.');
      return;
    }
    room.privateCode = clean;
    room.id = `PRIV-${clean.toUpperCase()}`;
    emitSystemLog(room.id, `Server code updated to ${clean}!`);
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

  socket.on('trigger_taunt', ({ targetId, tauntType } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    if (!room.mods || !room.mods.allowTaunts) {
      emitSystemLog(room.id, 'Taunts are turned OFF in this server.');
      return;
    }

    const isTvSpectator = Boolean(room.isPrivate && room.hostMode === 'party' && room.hostSocketId === socket.id);
    if (!isTvSpectator) {
      const lastUsed = playerTauntCooldowns.get(socket.id) || 0;
      const elapsed = Date.now() - lastUsed;
      if (elapsed < PLAYER_TAUNT_COOLDOWN_MS) {
        const remSec = Math.ceil((PLAYER_TAUNT_COOLDOWN_MS - elapsed) / 1000);
        emitSystemLog(room.id, `Taunt cooldown: ${remSec}s remaining (1 min cooldown).`);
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
    const prev = room.mods || {};
    room.mods = {
      noKillSnakes: Boolean(mods && mods.noKillSnakes),
      expandBoundaries: Boolean(mods && mods.expandBoundaries),
      unknownColour: Boolean(mods && mods.unknownColour),
      allowTaunts: Boolean(mods && mods.allowTaunts)
    };

    const modLabels = [
      ['noKillSnakes', 'No Kill Snakes'],
      ['expandBoundaries', 'Expand Boundaries'],
      ['unknownColour', 'Unknown Colour'],
      ['allowTaunts', 'Taunts']
    ];
    for (const [k, label] of modLabels) {
      if (Boolean(prev[k]) !== Boolean(room.mods[k])) {
        const verb = room.mods[k] ? 'applied' : 'disabled';
        emitSystemLog(room.id, `@Nikoy ${verb} [${label}]`);
      }
    }
  });

  socket.on('ban_player_public', ({ targetName, nickname } = {}) => {
    if (!isNikoyActor(socket, nickname)) {
      emitSystemLog(socket.data.roomId, 'Only the Nikoy account can ban players.');
      return;
    }
    const clean = (targetName || '').trim().toLowerCase();
    if (!clean || clean === 'nikoy') return;
    publicBannedNames.add(clean);
    scheduleSaveData();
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
        targetSock.emit('kicked_from_server', { message: 'You were banned by Nikoy.' });
      }
    }
    emitSystemLog(socket.data.roomId, `@Nikoy banned ${targetName}.`);
  });

  socket.on('ip_ban_player', ({ targetName, nickname } = {}) => {
    if (!isNikoyActor(socket, nickname)) {
      emitSystemLog(socket.data.roomId, 'Only the Nikoy account can IP-ban players.');
      return;
    }
    const clean = (targetName || '').trim().toLowerCase();
    if (!clean || clean === 'nikoy') return;

    const targetSockId = socketByName.get(clean);
    if (!targetSockId) {
      emitSystemLog(socket.data.roomId, 'Player not currently connected.');
      return;
    }
    const targetSock = io.sockets.sockets.get(targetSockId);
    if (!targetSock) return;

    const targetIp = getClientIp(targetSock);
    if (nikoyIpAddresses.has(targetIp) || targetIp === ip) {
      emitSystemLog(socket.data.roomId, 'Cannot IP-ban Nikoy IP.');
      return;
    }

    ipBannedSet.add(targetIp);
    scheduleSaveData();
    targetSock.disconnect(true);
    emitSystemLog(socket.data.roomId, `@Nikoy IP-banned ${targetName}.`);
  });

  socket.on('send_chat', ({ text, friendsOnly, partyOnly } = {}) => {
    const sender = socket.data.nickname || 'Guest';
    const raw = (text || '').trim().slice(0, 220);
    if (!raw) return;
    const room = rooms.get(socket.data.roomId);
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const acc = socket.data.profileId ? accountProfiles.get(socket.data.profileId) : null;

    // "@Player vc" opens private VC invite (recipient must press Accept)
    const vcCommandMatch = raw.match(/^@(\S+)\s+vc$/i);
    if (vcCommandMatch) {
      const targetName = vcCommandMatch[1];
      const targetSockId = socketByName.get(targetName.toLowerCase());
      socket.emit('chat_message', {
        privateMsg: true,
        friendMsg: false,
        partyMsg: false,
        from: sender,
        to: targetName,
        text: 'Requested private VC (waiting for Accept)...',
        time: timeStr
      });
      if (!targetSockId || targetSockId === socket.id) {
        socket.emit('action_notice', { message: `Player "${targetName}" is not online for VC.` });
        return;
      }
      socket.emit('private_vc_pending', { targetId: targetSockId, targetName });
      io.to(targetSockId).emit('private_vc_invite', {
        fromId: socket.id,
        fromName: sender
      });
      return;
    }

    // "@Player [msg]" sends private message
    const whisperMatch = raw.match(/^@(\S+)\s+([\s\S]+)$/);
    if (whisperMatch) {
      const targetLower = whisperMatch[1].toLowerCase();
      const msgBody = whisperMatch[2].trim();
      const targetSockId = socketByName.get(targetLower);
      const payload = {
        privateMsg: true,
        friendMsg: false,
        partyMsg: false,
        from: sender,
        to: whisperMatch[1],
        text: msgBody,
        time: timeStr
      };
      socket.emit('chat_message', payload);
      if (targetSockId && targetSockId !== socket.id) {
        io.to(targetSockId).emit('chat_message', payload);
      }
      return;
    }

    if (partyOnly) {
      const pid = socket.data.voicePartyId;
      if (!pid || !voiceParties.has(pid)) {
        socket.emit('action_notice', { message: 'Join or start a Party first to use Party chat.' });
        return;
      }
      io.to(pid).emit('chat_message', {
        privateMsg: false,
        friendMsg: false,
        partyMsg: true,
        from: sender,
        text: raw,
        time: timeStr
      });
      return;
    }

    if (friendsOnly) {
      const friendSet = new Set(
        ((acc && acc.friends) || []).map((f) => String(f).toLowerCase())
      );
      const payload = {
        privateMsg: false,
        friendMsg: true,
        partyMsg: false,
        from: sender,
        text: raw,
        time: timeStr
      };
      socket.emit('chat_message', payload);
      for (const [fLower, fSid] of socketByName.entries()) {
        if (friendSet.has(fLower) && fSid !== socket.id) {
          io.to(fSid).emit('chat_message', payload);
        }
      }
      return;
    }

    if (room) {
      io.to(room.id).emit('chat_message', {
        privateMsg: false,
        friendMsg: false,
        partyMsg: false,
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
    if (!snake || !snake.alive) return;

    if (typeof steer === 'number') {
      snake.steer = Math.max(-1, Math.min(1, steer));
    }
    snake.boosting = Boolean(boosting);
  });

  socket.on('cast_vote', ({ mapIndex } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room || room.phase !== 'VOTING') {
      socket.emit('vote_rejected', { reason: 'Voting is not active right now.' });
      return;
    }
    if (typeof mapIndex !== 'number' || mapIndex < 0 || mapIndex >= MAPS.length) {
      socket.emit('vote_rejected', { reason: 'Invalid map selection.' });
      return;
    }
    if (room.voterIds.has(socket.id)) {
      socket.emit('vote_rejected', { reason: 'You already voted this round.' });
      return;
    }

    room.voterIds.add(socket.id);
    room.votes[mapIndex] += 1;
    socket.emit('vote_confirmed', { mapIndex });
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
