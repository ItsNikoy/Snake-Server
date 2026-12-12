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

const BASE_ARENA_SIZE = 3200;
const EXPANDED_ARENA_SIZE = 4400;
const TICK_RATE = 30;
const DT = 1 / TICK_RATE;
const BROADCAST_RATE = 25;
const ROUND_DURATION = 300;
const VOTING_DURATION = 15;
const RESPAWN_COOLDOWN = 4;
const MAX_PUBLIC_HUMANS = 100;
const DEFAULT_PUBLIC_BOTS = 5;
const MAX_PRIVATE_BOTS = 10;
const FOOD_TARGET = 280;
const SEGMENT_SPACING = 6.5;
const DATA_FILE = path.join(__dirname, 'snake_accounts.json');
const RAINBOW = ['#ff0000', '#ff7f00', '#ffe66d', '#00ff9d', '#00e5ff', '#4d79ff', '#b829ff'];

const MAPS = [
  {
    id: 'cyber_laser',
    name: 'Cyber Laser Core',
    bg: '#070b14',
    grid: '#10203a',
    border: '#00f3ff',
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
    bg: '#0d0618',
    grid: '#23113d',
    border: '#b829ff',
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
    bg: '#04120c',
    grid: '#0c2b1e',
    border: '#00ff88',
    barrierColor: '#ff3b30',
    barriers: [
      { x: 900, y: 900, w: 36, h: 550 },
      { x: 2264, y: 900, w: 36, h: 550 },
      { x: 1350, y: 1582, w: 500, h: 36 }
    ]
  },
  {
    id: 'nebula_void',
    name: 'Nebula Void',
    bg: '#090919',
    grid: '#181838',
    border: '#5e72eb',
    barrierColor: '#00e5ff',
    barriers: [
      { x: 1200, y: 800, w: 800, h: 36 },
      { x: 1200, y: 2364, w: 800, h: 36 }
    ]
  },
  {
    id: 'solar_foundry',
    name: 'Solar Foundry',
    bg: '#140904',
    grid: '#2e160a',
    border: '#ff7b00',
    barrierColor: '#ffbe0b',
    barriers: [
      { x: 700, y: 1050, w: 550, h: 36 },
      { x: 1950, y: 1050, w: 550, h: 36 }
    ]
  }
];

const INITIAL_SERVERS = [
  { id: 'PUBLIC-1', region: 'Canada', location: 'Toronto, Canada', lat: 43.65, lon: -79.38, isPrivate: false },
  { id: 'US-VA-1', region: 'United States', location: 'Virginia, United States', lat: 37.43, lon: -78.65, isPrivate: false },
  { id: 'EU-DE-1', region: 'Europe', location: 'Germany', lat: 50.11, lon: 8.68, isPrivate: false },
  { id: 'JP-TYO-1', region: 'Asia', location: 'Japan', lat: 35.67, lon: 139.65, isPrivate: false }
];

const BOT_NAMES = ['Viper-X', 'NeonFang', 'CyberCoil', 'PulseByte', 'ZeroDrift', 'FluxScale', 'NovaVenom'];

const accountProfiles = new Map();
const nameRegistry = new Map();
const socketByName = new Map();
const bannedSet = new Set();
const rooms = new Map();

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
          bans: Array.from(bannedSet)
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
  }, 2000);
}

function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (raw.profiles) {
      Object.entries(raw.profiles).forEach(([k, v]) => accountProfiles.set(k, v));
    }
    if (raw.names) {
      Object.entries(raw.names).forEach(([k, v]) => {
        nameRegistry.set(k, { ...v, friends: new Set(v.friends || []) });
      });
    }
    if (Array.isArray(raw.bans)) {
      raw.bans.forEach((b) => bannedSet.add(String(b).toLowerCase()));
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

function getOrCreateAccount(pid, deviceType = 'PC') {
  const cleanId = (pid || '').trim().toUpperCase();
  if (cleanId && accountProfiles.has(cleanId)) {
    const acc = accountProfiles.get(cleanId);
    if (deviceType) acc.deviceType = deviceType;
    return acc;
  }
  const newId = `ACC-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  const acc = {
    profileId: newId,
    nickname: '',
    deviceType: deviceType || 'PC',
    skinEffect: 'rainbow',
    bestScore: 0,
    totalKills: 0,
    foodCollected: 0,
    roundWins: 0,
    friends: []
  };
  accountProfiles.set(newId, acc);
  scheduleSaveData();
  return acc;
}

function deleteAccountData(profileId, nickname) {
  const cleanPid = (profileId || '').trim().toUpperCase();
  if (cleanPid && accountProfiles.has(cleanPid)) {
    accountProfiles.delete(cleanPid);
  }
  const cleanNick = (nickname || '').trim().toLowerCase();
  if (cleanNick) {
    for (const [k, v] of accountProfiles.entries()) {
      if (v && (v.nickname || '').toLowerCase() === cleanNick) {
        accountProfiles.delete(k);
      }
    }
    const entry = nameRegistry.get(cleanNick);
    if (entry && (!cleanPid || entry.ownerProfileId === cleanPid)) {
      nameRegistry.delete(cleanNick);
    }
    socketByName.delete(cleanNick);
  }
  saveData();
}

function recordProgress(
  name,
  killsDelta = 0,
  foodDelta = 0,
  scoreSample = 0,
  profileId = null,
  winsDelta = 0,
  deviceType = 'PC'
) {
  if (!name || isBotName(name)) return;
  const key = name.toLowerCase();
  let entry = nameRegistry.get(key);
  if (!entry) {
    entry = {
      name,
      deviceType: deviceType || 'PC',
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
  if (profileId && !entry.ownerProfileId) entry.ownerProfileId = profileId;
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
      deviceType: e.deviceType || 'PC',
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

function getArenaSize(room) {
  return room.mods && room.mods.expandBoundaries ? EXPANDED_ARENA_SIZE : BASE_ARENA_SIZE;
}

function getBarriers(room) {
  return room.mods && room.mods.expandBoundaries ? [] : room.map.barriers || [];
}

function circleRectCollision(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function spawnFood(room, x = null, y = null, val = 10, color = null, radius = null) {
  const arenaSize = getArenaSize(room);
  const fx = x !== null ? x : randRange(120, arenaSize - 120);
  const fy = y !== null ? y : randRange(120, arenaSize - 120);
  if (fx < 20 || fx > arenaSize - 20 || fy < 20 || fy > arenaSize - 20) return;

  room.foods.push({
    id: room.foodIdCounter++,
    x: Math.round(fx),
    y: Math.round(fy),
    value: val,
    radius: radius || (val <= 5 ? 4 : val > 15 ? 9 : 6),
    color: color || RAINBOW[Math.floor(Math.random() * RAINBOW.length)]
  });
}

function buildInitialTrail(sx, sy, angle, count = 18) {
  const pts = [];
  for (let i = 0; i < count; i++) {
    pts.push({
      x: sx - Math.cos(angle) * i * SEGMENT_SPACING,
      y: sy - Math.sin(angle) * i * SEGMENT_SPACING
    });
  }
  return pts;
}

function createSnake(room, id, name, isBot = false, skin = null, profileId = null, deviceType = 'PC') {
  const arenaSize = getArenaSize(room);
  const angle = randRange(-Math.PI, Math.PI);
  const sx = randRange(320, arenaSize - 320);
  const sy = randRange(320, arenaSize - 320);
  const displayName = isBot
    ? BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)]
    : ((name || '').trim().slice(0, 16) || 'Player');

  return {
    id,
    profileId,
    name: displayName,
    deviceType: isBot ? 'Bot' : (deviceType || 'PC'),
    isBot,
    alive: true,
    respawnTimer: 0,
    spectateTargetId: null,
    x: sx,
    y: sy,
    angle,
    targetAngle: null,
    steer: 0,
    boosting: false,
    dropTimer: 0,
    score: 0,
    kills: 0,
    foodEaten: 0,
    targetLength: 18,
    radius: 13,
    skin: isBot ? { colors: [...RAINBOW], effect: 'rainbow' } : (skin || { colors: [...RAINBOW], effect: 'rainbow' }),
    pathHistory: buildInitialTrail(sx, sy, angle, 260),
    segments: buildInitialTrail(sx, sy, angle, 18),
    botTurnTimer: 0
  };
}

function createRoom(cfg = {}) {
  const room = {
    id: cfg.id || `ROOM-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    isPrivate: Boolean(cfg.isPrivate),
    region: cfg.region || 'Canada',
    location: cfg.location || 'Toronto, Canada',
    lat: cfg.lat || 43.65,
    lon: cfg.lon || -79.38,
    maxHumans: cfg.maxHumans || MAX_PUBLIC_HUMANS,
    botCount: typeof cfg.botCount === 'number' ? cfg.botCount : DEFAULT_PUBLIC_BOTS,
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
      noKillSnakes: false,
      expandBoundaries: false,
      unknownColour: false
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

function updateSegmentsAlongPath(snake) {
  snake.pathHistory.unshift({ x: snake.x, y: snake.y });
  const neededLen = Math.max(12, Math.floor(snake.targetLength));
  const maxPoints = neededLen * 12 + 40;
  if (snake.pathHistory.length > maxPoints) {
    snake.pathHistory.length = maxPoints;
  }

  const nextSegs = [{ x: snake.x, y: snake.y }];
  let pathIdx = 0;
  let accumDist = 0;

  for (let segIdx = 1; segIdx < neededLen; segIdx++) {
    const desiredDist = segIdx * SEGMENT_SPACING;
    while (pathIdx < snake.pathHistory.length - 1) {
      const pA = snake.pathHistory[pathIdx];
      const pB = snake.pathHistory[pathIdx + 1];
      const d = Math.hypot(pB.x - pA.x, pB.y - pA.y);
      if (d > 0.0001 && accumDist + d >= desiredDist) {
        const t = (desiredDist - accumDist) / d;
        nextSegs.push({
          x: pA.x + (pB.x - pA.x) * t,
          y: pA.y + (pB.y - pA.y) * t
        });
        break;
      }
      accumDist += d;
      pathIdx++;
    }
    if (nextSegs.length <= segIdx) {
      const last = snake.pathHistory[snake.pathHistory.length - 1] || { x: snake.x, y: snake.y };
      nextSegs.push({ x: last.x, y: last.y });
    }
  }
  snake.segments = nextSegs;
}

function eliminateSnake(room, snake, killer = null) {
  if (!snake.alive) return;
  if (killer && room.mods && room.mods.noKillSnakes) return;
  snake.alive = false;
  snake.respawnTimer = RESPAWN_COOLDOWN;
  snake.boosting = false;

  for (let i = 0; i < snake.segments.length; i += 2) {
    const seg = snake.segments[i];
    spawnFood(room, seg.x + randRange(-12, 12), seg.y + randRange(-12, 12), 18, RAINBOW[i % RAINBOW.length], 8.5);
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
  const arenaSize = getArenaSize(room);
  const angle = randRange(-Math.PI, Math.PI);
  const sx = randRange(320, arenaSize - 320);
  const sy = randRange(320, arenaSize - 320);
  snake.alive = true;
  snake.respawnTimer = 0;
  snake.spectateTargetId = null;
  snake.x = sx;
  snake.y = sy;
  snake.angle = angle;
  snake.targetAngle = null;
  snake.steer = 0;
  snake.boosting = false;
  snake.dropTimer = 0;
  snake.score = 0;
  snake.foodEaten = 0;
  snake.targetLength = 18;
  snake.pathHistory = buildInitialTrail(sx, sy, angle, 260);
  snake.segments = buildInitialTrail(sx, sy, angle, 18);
}

function stepRoom(room) {
  if (room.phase !== 'PLAYING') return;
  const arenaSize = getArenaSize(room);
  const barriers = getBarriers(room);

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
        snake.botTurnTimer = randRange(0.45, 1.25);
        snake.steer = [-1, 0, 1][Math.floor(Math.random() * 3)];
      }
      if (snake.x < 200 || snake.x > arenaSize - 200 || snake.y < 200 || snake.y > arenaSize - 200) {
        const toCenter = Math.atan2(arenaSize / 2 - snake.y, arenaSize / 2 - snake.x);
        const diff = normalizeAngle(toCenter - snake.angle);
        snake.steer = Math.max(-1, Math.min(1, diff * 1.5));
      }
    }

    // Smooth free-angle turning (Snake.io / Slither.io style)
    const maxTurnRate = 4.6;
    if (typeof snake.targetAngle === 'number' && !Number.isNaN(snake.targetAngle) && Math.abs(snake.steer) < 0.05) {
      const diff = normalizeAngle(snake.targetAngle - snake.angle);
      const stepTurn = Math.max(-maxTurnRate * DT, Math.min(maxTurnRate * DT, diff));
      snake.angle = normalizeAngle(snake.angle + stepTurn);
    } else {
      snake.angle = normalizeAngle(snake.angle + snake.steer * maxTurnRate * DT);
    }

    // Slower base speed + controlled boost speed
    const canBoost = Boolean(snake.boosting) && snake.score >= 5;
    const speed = canBoost ? 145 : 88;
    const prevX = snake.x;
    const prevY = snake.y;
    snake.x += Math.cos(snake.angle) * speed * DT;
    snake.y += Math.sin(snake.angle) * speed * DT;

    // Drop small +5 food while moving/boosting
    const movedDist = Math.hypot(snake.x - prevX, snake.y - prevY);
    if (movedDist > 0.2) {
      snake.dropTimer += DT;
      const dropInterval = canBoost ? 0.22 : 1.35;
      if (snake.dropTimer >= dropInterval) {
        snake.dropTimer = 0;
        const tail = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y };
        spawnFood(
          room,
          tail.x + randRange(-5, 5),
          tail.y + randRange(-5, 5),
          5,
          canBoost ? '#ffbe0b' : '#00f3ff',
          3.8
        );
        if (canBoost) {
          snake.score = Math.max(0, snake.score - 2);
          snake.targetLength = Math.max(14, 18 + Math.floor(snake.score / 14));
        }
      }
    }

    // Snake.io boundary freedom: clamp smoothly inside arena edge instead of instant death if desired,
    // or collide cleanly at edge without getting stuck
    if (snake.x < 18 || snake.x > arenaSize - 18 || snake.y < 18 || snake.y > arenaSize - 18) {
      snake.x = Math.max(18, Math.min(arenaSize - 18, snake.x));
      snake.y = Math.max(18, Math.min(arenaSize - 18, snake.y));
      const inward = Math.atan2(arenaSize / 2 - snake.y, arenaSize / 2 - snake.x);
      snake.angle = normalizeAngle(inward + randRange(-0.4, 0.4));
      snake.targetAngle = snake.angle;
    }

    // Smoothly deflect off inner barriers instead of sudden glitchy death
    for (const b of barriers) {
      if (circleRectCollision(snake.x, snake.y, snake.radius, b)) {
        const bxCenter = b.x + b.w / 2;
        const byCenter = b.y + b.h / 2;
        const pushAngle = Math.atan2(snake.y - byCenter, snake.x - bxCenter);
        snake.x += Math.cos(pushAngle) * 6;
        snake.y += Math.sin(pushAngle) * 6;
        snake.angle = normalizeAngle(pushAngle + randRange(-0.35, 0.35));
        snake.targetAngle = snake.angle;
      }
    }

    updateSegmentsAlongPath(snake);

    for (let i = room.foods.length - 1; i >= 0; i--) {
      const f = room.foods[i];
      if (Math.hypot(snake.x - f.x, snake.y - f.y) <= snake.radius + (f.radius || 6) + 5) {
        const pts = Number(f.value) || 5;
        snake.score += pts;
        snake.foodEaten += 1;
        snake.targetLength = Math.min(260, 18 + Math.floor(snake.score / 14));
        if (!snake.isBot) {
          recordProgress(snake.name, 0, 1, snake.score, snake.profileId, 0, snake.deviceType);
        }
        room.foods.splice(i, 1);
      }
    }
  }

  if (!room.mods.noKillSnakes) {
    for (const snake of room.snakes.values()) {
      if (!snake.alive) continue;
      for (const other of room.snakes.values()) {
        if (!other.alive || other.id === snake.id) continue;
        for (let i = 2; i < other.segments.length; i++) {
          if (Math.hypot(snake.x - other.segments[i].x, snake.y - other.segments[i].y) < snake.radius + 8) {
            eliminateSnake(room, snake, other);
            break;
          }
        }
        if (!snake.alive) break;
      }
    }
  }

  while (room.foods.length < FOOD_TARGET) spawnFood(room);
}

setInterval(() => {
  for (const room of rooms.values()) stepRoom(room);
}, 1000 / TICK_RATE);

// 1-second round clock & voting transitions only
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

// 25 Hz smooth snapshot broadcast (~40 ms)
setInterval(() => {
  for (const room of rooms.values()) {
    const arenaSize = getArenaSize(room);
    const snakesList = Array.from(room.snakes.values()).map((s) => ({
      id: s.id,
      name: s.isBot ? 'Bot' : s.name,
      deviceType: s.isBot ? 'Bot' : (s.deviceType || 'PC'),
      isBot: s.isBot,
      alive: s.alive,
      respawnTimer: Math.ceil(s.respawnTimer),
      spectateTargetId: s.spectateTargetId,
      x: Math.round(s.x),
      y: Math.round(s.y),
      angle: Number(s.angle.toFixed(3)),
      boosting: Boolean(s.boosting),
      score: Math.floor(s.score),
      kills: s.kills,
      foodEaten: s.foodEaten,
      skin: s.skin,
      segments: s.segments.map((seg) => ({ x: Math.round(seg.x), y: Math.round(seg.y) }))
    }));

    io.to(room.id).emit('game_state', {
      roomId: room.id,
      arenaSize,
      phase: room.phase,
      timer: Math.max(0, room.timer),
      votes: room.votes,
      map: {
        ...room.map,
        barriers: getBarriers(room)
      },
      mods: room.mods,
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

  const dev = payload.deviceType || socket.data.deviceType || 'PC';
  socket.data.nickname = nick;
  socket.data.deviceType = dev;
  socket.data.roomId = room.id;
  socketByName.set(nick.toLowerCase(), socket.id);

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
    arenaSize: getArenaSize(room),
    maps: MAPS,
    map: {
      ...room.map,
      barriers: getBarriers(room)
    },
    mods: room.mods
  });
}

io.on('connection', (socket) => {
  socket.data.deviceType = 'PC';
  socket.data.friends = [];

  socket.on('init_server_profile', (payload = {}) => {
    const dev = payload.deviceType || payload.deviceLabel || 'PC';
    socket.data.deviceType = dev;
    const acc = getOrCreateAccount(payload.profileId, dev);
    socket.data.profileId = acc.profileId;
    if (acc.nickname) {
      socket.data.nickname = acc.nickname;
      socketByName.set(acc.nickname.toLowerCase(), socket.id);
    }
    socket.emit('server_profile_loaded', acc);
    socket.emit('welcome_info', {
      region: 'Canada',
      maps: MAPS,
      servers: getServersSummary(),
      leaderboard: getAllTimeLeaderboard()
    });
  });

  socket.on('sync_profile', (payload = {}) => {
    const dev = payload.deviceType || socket.data.deviceType || 'PC';
    socket.data.deviceType = dev;
    const acc = getOrCreateAccount(payload.profileId || socket.data.profileId, dev);
    socket.data.profileId = acc.profileId;

    if (payload.nickname) {
      const clean = String(payload.nickname).trim().slice(0, 16);
      if (!isBotName(clean)) {
        acc.nickname = clean;
        socket.data.nickname = clean;
        socketByName.set(clean.toLowerCase(), socket.id);
      }
    }
    if (payload.skinEffect) acc.skinEffect = payload.skinEffect;
    if (payload.stats) {
      acc.bestScore = Math.max(acc.bestScore || 0, Number(payload.stats.bestScore) || 0);
      acc.totalKills = Math.max(acc.totalKills || 0, Number(payload.stats.totalKills) || 0);
      acc.foodCollected = Math.max(acc.foodCollected || 0, Number(payload.stats.foodCollected) || 0);
      acc.roundWins = Math.max(acc.roundWins || 0, Number(payload.stats.roundWins) || 0);
    }
    if (Array.isArray(payload.friends)) {
      socket.data.friends = payload.friends.filter((f) => !isBotName(f));
      acc.friends = socket.data.friends;
    }
    scheduleSaveData();
    socket.emit('server_profile_loaded', acc);
  });

  socket.on('delete_account', ({ profileId, nickname } = {}) => {
    deleteAccountData(profileId || socket.data.profileId, nickname || socket.data.nickname);
    socket.data.profileId = null;
    socket.data.nickname = null;
    socket.data.friends = [];
    socket.emit('account_deleted');
  });

  socket.on('get_servers', () => {
    socket.emit('welcome_info', {
      region: 'Canada',
      maps: MAPS,
      servers: getServersSummary(),
      leaderboard: getAllTimeLeaderboard()
    });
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

  socket.on('create_server', (payload = {}) => {
    const isPrivate = Boolean(payload.isPrivate);
    const reg = payload.region || 'Canada';
    const roomId = isPrivate
      ? `PRIV-${String(payload.privateCode || Math.random().toString(36).slice(2, 8)).toUpperCase()}`
      : `PUB-${reg.slice(0, 2).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
    const room = createRoom({
      id: roomId,
      isPrivate,
      region: reg,
      location: reg,
      botCount: isPrivate ? Math.max(0, Math.min(MAX_PRIVATE_BOTS, Number(payload.botCount) || 0)) : DEFAULT_PUBLIC_BOTS,
      maxHumans: isPrivate ? Math.max(2, Math.min(50, Number(payload.maxPlayers) || 50)) : MAX_PUBLIC_HUMANS
    });
    if (payload.mods) {
      room.mods = { ...room.mods, ...payload.mods };
    }
    joinSocketToRoom(socket, room, payload);
  });

  socket.on('update_room_mods', ({ mods } = {}) => {
    const rid = socket.data.roomId;
    if (!rid || !rooms.has(rid) || !mods) return;
    const room = rooms.get(rid);
    room.mods = {
      noKillSnakes: Boolean(mods.noKillSnakes),
      expandBoundaries: Boolean(mods.expandBoundaries),
      unknownColour: Boolean(mods.unknownColour),
      allowTaunts: Boolean(mods.allowTaunts)
    };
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
  });

  socket.on('player_input', (input = {}) => {
    const rid = socket.data.roomId;
    if (!rid || !rooms.has(rid)) return;
    const room = rooms.get(rid);
    if (room.phase !== 'PLAYING') return;
    const snake = room.snakes.get(socket.id);
    if (!snake || !snake.alive) return;

    snake.steer = Math.max(-1, Math.min(1, Number(input.steer) || 0));
    snake.targetAngle =
      typeof input.targetAngle === 'number' && !Number.isNaN(input.targetAngle)
        ? normalizeAngle(input.targetAngle)
        : null;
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
    }
  });

  socket.on('nikoy_ban_player', ({ target, actorName } = {}) => {
    if (!isStrictNikoy(actorName) || !isStrictNikoy(socket.data.nickname)) return;
    const clean = String(target || '').trim().toLowerCase();
    if (!clean) return;
    bannedSet.add(clean);
    saveData();
    const targetSid = socketByName.get(clean);
    if (targetSid) io.to(targetSid).emit('kicked_from_server', { message: 'Banned by Nikoy.' });
  });

  socket.on('view_player_profile', ({ targetName } = {}) => {
    const clean = String(targetName || '').trim();
    if (!clean) return;

    // Check active room snake first for live device & score
    const rid = socket.data.roomId;
    const room = rid && rooms.has(rid) ? rooms.get(rid) : null;
    const liveSnake = room
      ? Array.from(room.snakes.values()).find((s) => s.name.toLowerCase() === clean.toLowerCase())
      : null;

    if (liveSnake && liveSnake.isBot) {
      return socket.emit('player_profile_data', {
        name: liveSnake.name,
        deviceType: 'Bot',
        isBot: true,
        isOnline: true,
        bestScore: liveSnake.score || 0,
        allTimeKills: liveSnake.kills || 0,
        allTimeFood: liveSnake.foodEaten || 0,
        wins: 0
      });
    }

    const entry = nameRegistry.get(clean.toLowerCase());
    const liveDev = liveSnake ? liveSnake.deviceType : null;
    socket.emit('player_profile_data', {
      name: entry ? entry.name : (liveSnake ? liveSnake.name : clean),
      deviceType: liveDev || (entry && entry.deviceType) || 'PC',
      isBot: false,
      isOnline: Boolean(liveSnake || socketByName.has(clean.toLowerCase())),
      bestScore: Math.max(entry ? (entry.bestScore || 0) : 0, liveSnake ? (liveSnake.score || 0) : 0),
      allTimeKills: Math.max(entry ? (entry.allTimeKills || 0) : 0, liveSnake ? (liveSnake.kills || 0) : 0),
      allTimeFood: Math.max(entry ? (entry.allTimeFood || 0) : 0, liveSnake ? (liveSnake.foodEaten || 0) : 0),
      wins: entry ? (entry.wins || 0) : 0
    });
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
    if (socket.data.nickname) {
      if (socketByName.get(socket.data.nickname.toLowerCase()) === socket.id) {
        socketByName.delete(socket.data.nickname.toLowerCase());
      }
    }
    const rid = socket.data.roomId;
    if (rid && rooms.has(rid)) {
      const r = rooms.get(rid);
      r.snakes.delete(socket.id);
      r.vcPeers.delete(socket.id);
      socket.leave(rid);
      socket.to(rid).emit('room_vc_peer_left', { peerId: socket.id });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`SNAKE server listening on port ${PORT}`));
