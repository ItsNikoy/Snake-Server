const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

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

// Serve static files directly from root folder (no public folder)
app.use(express.static(__dirname));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// ==========================================
// GAME CONSTANTS & MAPS
// ==========================================
const ARENA_SIZE = 3200;
const TICK_RATE = 30;
const DT = 1 / TICK_RATE;
const ROUND_DURATION = 300; // 5 minutes
const INTERMISSION_DURATION = 15; // 15 seconds map vote
const RESPAWN_COOLDOWN = 5; // 5 seconds spectate cooldown
const MAX_HUMANS_PER_ROOM = 30;
const MAX_BOTS_ACTIVE = 5;
const SERVER_ROTATION_MS = 2 * 60 * 60 * 1000; // 2 hours
const FOOD_TARGET = 280;
const BARRIER_SAFE_MARGIN = 75;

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

const SNAKE_SKINS = [
  { primary: '#00f3ff', secondary: '#0077ff' },
  { primary: '#ff007f', secondary: '#7f00ff' },
  { primary: '#00ff88', secondary: '#009944' },
  { primary: '#ffbe0b', secondary: '#fb5607' },
  { primary: '#b5179e', secondary: '#480ca8' },
  { primary: '#3a86ff', secondary: '#8338ec' },
  { primary: '#ff5400', secondary: '#ffbd00' },
  { primary: '#4cc9f0', secondary: '#4361ee' }
];

const BOT_NAMES = [
  'Viper-X', 'NeonFang', 'CyberCoil', 'PulseByte', 'ZeroDrift',
  'FluxScale', 'NovaVenom', 'GridRunner', 'ArcPython', 'SynthBoa'
];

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

function isPointSafeFromBarriers(x, y, mapObj, margin = BARRIER_SAFE_MARGIN) {
  if (x < margin || x > ARENA_SIZE - margin || y < margin || y > ARENA_SIZE - margin) {
    return false;
  }
  for (const b of mapObj.barriers) {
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

function getSafeSpawnPoint(mapObj, snakesMap) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const x = randRange(180, ARENA_SIZE - 180);
    const y = randRange(180, ARENA_SIZE - 180);
    if (!isPointSafeFromBarriers(x, y, mapObj, 130)) continue;

    let tooCloseToSnake = false;
    for (const s of snakesMap.values()) {
      if (!s.alive) continue;
      const dist = Math.hypot(s.x - x, s.y - y);
      if (dist < 260) {
        tooCloseToSnake = true;
        break;
      }
    }
    if (!tooCloseToSnake) return { x, y };
  }
  return { x: ARENA_SIZE / 2, y: 300 };
}

function detectCountryFromSocket(socket) {
  const headers = socket.handshake.headers || {};
  const cfCountry = headers['cf-ipcountry'];
  const vercelCountry = headers['x-vercel-ip-country'];
  const renderCountry = headers['x-country'] || headers['x-geo-country'];
  const raw = (cfCountry || vercelCountry || renderCountry || '').toUpperCase().trim();

  const countryNames = {
    CA: 'Canada',
    US: 'United States',
    GB: 'United Kingdom',
    UK: 'United Kingdom',
    DE: 'Germany',
    FR: 'France',
    BR: 'Brazil',
    AU: 'Australia',
    JP: 'Japan',
    IN: 'India',
    MX: 'Mexico',
    SG: 'Singapore',
    NL: 'Netherlands',
    SE: 'Sweden',
    KR: 'South Korea'
  };

  if (raw && countryNames[raw]) return countryNames[raw];
  if (raw && raw.length === 2 && raw !== 'XX') return raw;
  return 'Canada';
}

// ==========================================
// ROOM & LOBBY MANAGEMENT
// ==========================================
const rooms = new Map();
let roomCounter = 1;

function createRoom(customId = null, country = 'Canada') {
  const id = customId || `PUBLIC-${roomCounter++}`;
  const initialMap = MAPS[0];
  const room = {
    id,
    country,
    createdAt: Date.now(),
    mapIndex: 0,
    map: initialMap,
    phase: 'PLAYING', // 'PLAYING' or 'VOTING'
    timer: ROUND_DURATION,
    votes: [0, 0, 0, 0, 0],
    voterIds: new Set(),
    snakes: new Map(),
    foods: [],
    foodIdCounter: 1,
    botVotesCast: false
  };

  // Populate initial safe food
  for (let i = 0; i < FOOD_TARGET; i++) {
    spawnFood(room);
  }

  // Spawn anchor bot immediately so server stays alive
  ensureBots(room);

  rooms.set(id, room);
  return room;
}

function spawnFood(room, x = null, y = null, value = 10, color = null) {
  let fx = x;
  let fy = y;
  if (fx === null || fy === null) {
    for (let i = 0; i < 40; i++) {
      const tx = randRange(BARRIER_SAFE_MARGIN, ARENA_SIZE - BARRIER_SAFE_MARGIN);
      const ty = randRange(BARRIER_SAFE_MARGIN, ARENA_SIZE - BARRIER_SAFE_MARGIN);
      if (isPointSafeFromBarriers(tx, ty, room.map, BARRIER_SAFE_MARGIN)) {
        fx = tx;
        fy = ty;
        break;
      }
    }
    if (fx === null) {
      fx = 250;
      fy = 250;
    }
  } else {
    if (!isPointSafeFromBarriers(fx, fy, room.map, 35)) return;
  }

  const palette = ['#00f3ff', '#ff007f', '#00ff88', '#ffbe0b', '#b5179e', '#ffffff'];
  room.foods.push({
    id: room.foodIdCounter++,
    x: Math.round(fx),
    y: Math.round(fy),
    value,
    radius: value > 15 ? 9 : 6,
    color: color || palette[Math.floor(Math.random() * palette.length)]
  });
}

function createSnakeEntity(room, id, name, isBot = false) {
  const spawn = getSafeSpawnPoint(room.map, room.snakes);
  const angle = randRange(-Math.PI, Math.PI);
  const skin = SNAKE_SKINS[Math.floor(Math.random() * SNAKE_SKINS.length)];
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
    steer: 0, // -1 left, 0 straight, 1 right
    boosting: false,
    score: 0,
    kills: 0,
    targetLength: initialLength,
    radius: 13,
    skin,
    segments,
    botTurnTimer: 0,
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

  // 1 anchor bot when empty, 5 smart bots when humans are active
  const desiredBots = humanCount > 0 ? MAX_BOTS_ACTIVE : 1;

  if (existingBots.length < desiredBots) {
    for (let i = existingBots.length; i < desiredBots; i++) {
      const botId = `bot_${room.id}_${i}_${Date.now()}`;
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

function eliminateSnake(room, snake, killerSnake = null) {
  if (!snake.alive) return;
  snake.alive = false;
  snake.respawnTimer = RESPAWN_COOLDOWN;
  snake.boosting = false;

  // Drop glowing food orbs along body segments (strictly outside kill barriers)
  for (let i = 0; i < snake.segments.length; i += 2) {
    const seg = snake.segments[i];
    spawnFood(
      room,
      seg.x + randRange(-10, 10),
      seg.y + randRange(-10, 10),
      18,
      snake.skin.primary
    );
  }

  if (killerSnake && killerSnake.id !== snake.id) {
    killerSnake.kills += 1;
    killerSnake.score += 100;
    killerSnake.targetLength += 4;
    if (!killerSnake.isBot) {
      io.to(killerSnake.id).emit('kill_credit', {
        victim: snake.name,
        kills: killerSnake.kills,
        score: killerSnake.score
      });
    }
  }

  // Assign random live snake to spectate
  const liveCandidates = Array.from(room.snakes.values()).filter(
    (s) => s.alive && s.id !== snake.id
  );
  if (liveCandidates.length > 0) {
    const chosen = liveCandidates[Math.floor(Math.random() * liveCandidates.length)];
    snake.spectateTargetId = chosen.id;
  } else {
    snake.spectateTargetId = null;
  }

  if (!snake.isBot) {
    io.to(snake.id).emit('player_died', {
      respawnIn: RESPAWN_COOLDOWN,
      spectateTargetId: snake.spectateTargetId,
      finalScore: snake.score
    });
  }
}

function respawnSnake(room, snake) {
  const spawn = getSafeSpawnPoint(room.map, room.snakes);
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
  snake.score = 0;
  snake.targetLength = initialLength;
  snake.segments = segments;
}

// Create primary default Canada public room
createRoom('PUBLIC-1', 'Canada');

// ==========================================
// BOT AI STEERING & BARRIER AVOIDANCE
// ==========================================
function updateBotAI(room, bot) {
  bot.botTurnTimer -= DT;

  // Look ahead whiskers to avoid walls and glowing kill barriers
  const lookDistances = [90, 165, 240];
  let dangerLeft = 0;
  let dangerRight = 0;
  let dangerCenter = 0;

  for (const dist of lookDistances) {
    const cx = bot.x + Math.cos(bot.angle) * dist;
    const cy = bot.y + Math.sin(bot.angle) * dist;
    if (!isPointSafeFromBarriers(cx, cy, room.map, 65)) dangerCenter += 2;

    const lx = bot.x + Math.cos(bot.angle - 0.55) * dist;
    const ly = bot.y + Math.sin(bot.angle - 0.55) * dist;
    if (!isPointSafeFromBarriers(lx, ly, room.map, 65)) dangerLeft += 1;

    const rx = bot.x + Math.cos(bot.angle + 0.55) * dist;
    const ry = bot.y + Math.sin(bot.angle + 0.55) * dist;
    if (!isPointSafeFromBarriers(rx, ry, room.map, 65)) dangerRight += 1;
  }

  if (dangerCenter > 0 || dangerLeft > 0 || dangerRight > 0) {
    bot.boosting = false;
    if (dangerLeft < dangerRight) {
      bot.steer = -1;
    } else if (dangerRight < dangerLeft) {
      bot.steer = 1;
    } else {
      bot.steer = 1;
    }
    return;
  }

  // Seek nearest safe food orb
  if (bot.botTurnTimer <= 0) {
    bot.botTurnTimer = randRange(0.15, 0.35);
    let nearestFood = null;
    let bestDist = 520;
    for (let i = 0; i < room.foods.length; i += 2) {
      const f = room.foods[i];
      const d = Math.hypot(f.x - bot.x, f.y - bot.y);
      if (d < bestDist && isPointSafeFromBarriers(f.x, f.y, room.map, 60)) {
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
// MAIN GAME LOOP & SERVER ROTATION
// ==========================================
function startNextRound(room) {
  // Pick highest voted map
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
  room.votes = [0, 0, 0, 0, 0];
  room.voterIds.clear();
  room.botVotesCast = false;

  // Reset foods safely for new map
  room.foods = [];
  for (let i = 0; i < FOOD_TARGET; i++) {
    spawnFood(room);
  }

  // Respawn all snakes cleanly on the new map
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

  for (const [roomId, room] of rooms.entries()) {
    // 2-hour automatic room rotation/refresh to prevent memory leaks
    if (now - room.createdAt >= SERVER_ROTATION_MS) {
      room.createdAt = now;
      room.foods = [];
      for (let i = 0; i < FOOD_TARGET; i++) spawnFood(room);
      for (const snake of room.snakes.values()) {
        respawnSnake(room, snake);
      }
      io.to(roomId).emit('server_refreshed', {
        message: 'Arena refreshed for optimal performance!'
      });
    }

    ensureBots(room);

    // Handle Round Timer & Intermission Voting
    room.timer -= DT;

    if (room.phase === 'PLAYING') {
      if (room.timer <= 0) {
        room.phase = 'VOTING';
        room.timer = INTERMISSION_DURATION;
        room.votes = [0, 0, 0, 0, 0];
        room.voterIds.clear();
        room.botVotesCast = false;

        // Determine round winner
        let winner = null;
        for (const s of room.snakes.values()) {
          if (!winner || s.score > winner.score) {
            winner = s;
          }
        }
        if (winner && !winner.isBot && winner.score > 0) {
          io.to(winner.id).emit('round_win', { score: winner.score });
        }
      }
    } else if (room.phase === 'VOTING') {
      // Bots cast random votes during map voting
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

    // Update Snakes ONLY while PLAYING (freeze completely during VOTING)
    if (room.phase === 'PLAYING') {
      const snakesList = Array.from(room.snakes.values());

      for (const snake of snakesList) {
        if (!snake.alive) {
          snake.respawnTimer -= DT;
          // Ensure spectate target is still alive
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

        // Steering & Speed
        const turnSpeed = 3.6;
        snake.angle = normalizeAngle(snake.angle + snake.steer * turnSpeed * DT);

        let speed = 215;
        if (snake.boosting && snake.score > 5) {
          speed = 355;
          snake.score = Math.max(0, snake.score - 12 * DT);
          snake.targetLength = Math.max(14, 18 + Math.floor(snake.score / 12));
        }

        snake.x += Math.cos(snake.angle) * speed * DT;
        snake.y += Math.sin(snake.angle) * speed * DT;

        // Add new head segment & maintain spacing
        snake.segments.unshift({ x: snake.x, y: snake.y });
        while (snake.segments.length > snake.targetLength) {
          snake.segments.pop();
        }

        // Arena Border Collision
        if (
          snake.x - snake.radius <= 0 ||
          snake.x + snake.radius >= ARENA_SIZE ||
          snake.y - snake.radius <= 0 ||
          snake.y + snake.radius >= ARENA_SIZE
        ) {
          eliminateSnake(room, snake, null);
          continue;
        }

        // Kill Barrier Collision
        let hitBarrier = false;
        for (const b of room.map.barriers) {
          if (circleRectCollision(snake.x, snake.y, snake.radius - 2, b)) {
            hitBarrier = true;
            break;
          }
        }
        if (hitBarrier) {
          eliminateSnake(room, snake, null);
          continue;
        }

        // Food Pickup
        for (let i = room.foods.length - 1; i >= 0; i--) {
          const f = room.foods[i];
          const dist = Math.hypot(snake.x - f.x, snake.y - f.y);
          if (dist < snake.radius + f.radius + 8) {
            snake.score += f.value;
            snake.targetLength = 18 + Math.floor(snake.score / 12);
            room.foods.splice(i, 1);
          }
        }
      }

      // Snake-on-Snake Body Collisions
      for (const snake of snakesList) {
        if (!snake.alive) continue;
        for (const other of snakesList) {
          if (!other.alive || other.id === snake.id) continue;

          // Check head of `snake` against body segments of `other`
          for (let i = 2; i < other.segments.length; i++) {
            const seg = other.segments[i];
            const dist = Math.hypot(snake.x - seg.x, snake.y - seg.y);
            if (dist < snake.radius + other.radius - 4) {
              eliminateSnake(room, snake, other);
              break;
            }
          }
          if (!snake.alive) break;
        }
      }

      // Replenish food up to target
      while (room.foods.length < FOOD_TARGET) {
        spawnFood(room);
      }
    }

    // Broadcast compact state to room
    const serializedSnakes = [];
    for (const s of room.snakes.values()) {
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
        score: Math.floor(s.score),
        kills: s.kills,
        skin: s.skin,
        segments: s.segments.map((seg) => ({
          x: Math.round(seg.x),
          y: Math.round(seg.y)
        }))
      });
    }

    io.to(roomId).emit('game_state', {
      roomId: room.id,
      country: room.country,
      phase: room.phase,
      timer: Math.max(0, Math.ceil(room.timer)),
      mapIndex: room.mapIndex,
      map: room.map,
      votes: room.votes,
      snakes: serializedSnakes,
      foods: room.foods
    });
  }
}, 1000 / TICK_RATE);

// ==========================================
// SERVER BROWSER & SOCKET HANDLERS
// ==========================================
function buildServerList() {
  const list = [];
  for (const room of rooms.values()) {
    let humans = 0;
    const previewSnakes = [];
    for (const s of room.snakes.values()) {
      if (!s.isBot) humans++;
      if (s.alive) {
        previewSnakes.push({
          x: Math.round(s.x),
          y: Math.round(s.y),
          color: s.skin.primary
        });
      }
    }
    list.push({
      id: room.id,
      country: room.country,
      mapName: room.map.name,
      mapIndex: room.mapIndex,
      mapTheme: {
        bg: room.map.bg,
        border: room.map.border,
        barrierColor: room.map.barrierColor,
        barriers: room.map.barriers
      },
      humans,
      maxHumans: MAX_HUMANS_PER_ROOM,
      previewSnakes
    });
  }
  return list;
}

function joinPlayerToRoom(socket, room, rawName) {
  // Leave any previous room
  if (socket.data.roomId && rooms.has(socket.data.roomId)) {
    const oldRoom = rooms.get(socket.data.roomId);
    oldRoom.snakes.delete(socket.id);
    ensureBots(oldRoom);
    socket.leave(oldRoom.id);
  }

  const cleanName =
    (rawName || '').trim().slice(0, 16) || `Guest-${Math.floor(1000 + Math.random() * 9000)}`;

  socket.join(room.id);
  socket.data.roomId = room.id;
  socket.data.nickname = cleanName;

  const snake = createSnakeEntity(room, socket.id, cleanName, false);
  room.snakes.set(socket.id, snake);
  ensureBots(room);

  socket.emit('joined_room', {
    roomId: room.id,
    country: room.country,
    playerId: socket.id,
    nickname: cleanName,
    arenaSize: ARENA_SIZE,
    maps: MAPS,
    mapIndex: room.mapIndex,
    map: room.map
  });
}

io.on('connection', (socket) => {
  const detectedCountry = detectCountryFromSocket(socket);
  socket.data.country = detectedCountry;

  socket.emit('welcome_info', {
    country: detectedCountry,
    maps: MAPS,
    servers: buildServerList()
  });

  socket.on('get_servers', () => {
    socket.emit('server_list', {
      country: detectedCountry,
      servers: buildServerList()
    });
  });

  socket.on('join_random', ({ nickname } = {}) => {
    let targetRoom = null;
    for (const room of rooms.values()) {
      let humans = 0;
      for (const s of room.snakes.values()) {
        if (!s.isBot) humans++;
      }
      if (humans < MAX_HUMANS_PER_ROOM) {
        targetRoom = room;
        break;
      }
    }
    if (!targetRoom) {
      targetRoom = createRoom(null, detectedCountry);
    }
    joinPlayerToRoom(socket, targetRoom, nickname);
  });

  socket.on('join_low_ping', ({ nickname } = {}) => {
    let targetRoom = null;
    for (const room of rooms.values()) {
      if (room.country.toLowerCase() === detectedCountry.toLowerCase()) {
        let humans = 0;
        for (const s of room.snakes.values()) {
          if (!s.isBot) humans++;
        }
        if (humans < MAX_HUMANS_PER_ROOM) {
          targetRoom = room;
          break;
        }
      }
    }
    if (!targetRoom) {
      targetRoom = createRoom(null, detectedCountry);
    }
    joinPlayerToRoom(socket, targetRoom, nickname);
  });

  socket.on('join_specific_room', ({ roomId, nickname } = {}) => {
    let room = rooms.get(roomId);
    if (!room) {
      room = rooms.get('PUBLIC-1') || createRoom('PUBLIC-1', 'Canada');
    }
    let humans = 0;
    for (const s of room.snakes.values()) {
      if (!s.isBot) humans++;
    }
    if (humans >= MAX_HUMANS_PER_ROOM) {
      room = createRoom(null, detectedCountry);
    }
    joinPlayerToRoom(socket, room, nickname);
  });

  socket.on('player_input', ({ steer, boosting } = {}) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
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
    const room = rooms.get(socket.data.roomId);
    if (room) {
      room.snakes.delete(socket.id);
      ensureBots(room);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Neon Serpent server running on port ${PORT}`);
});
