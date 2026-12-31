import express from 'express';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import {
  BALL,
  BOOST_PADS,
  BOT_NAMES,
  BROADCAST_RATE,
  COSMETICS,
  DEFAULT_SETTINGS,
  EMOTE_SLOTS,
  FIXED_DT,
  GOAL_ANTHEMS,
  GOAL_CELEBRATIONS,
  GOAL_PRESETS,
  MAP_PRESETS,
  PLAYER,
  POWERUPS,
  POWERUP_BOX,
  POWERUP_IDS,
  QUICK_CHATS,
  TICK_RATE,
  computeArenaConfig
} from './constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

function getGoalAnthems() {
  return [...GOAL_ANTHEMS];
}

function sanitizeGoalAnthem(raw) {
  return GOAL_ANTHEMS.some((a) => a.id === raw) ? raw : 'askin_olayim';
}

function sanitizeGoalCelebration(raw) {
  return GOAL_CELEBRATIONS.some((c) => c.id === raw) ? raw : 'siuu';
}

// ---- Express App (Render-hardened flat root) ----
const app = express();
app.set('trust proxy', 1);

const BLOCKED_STATIC_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/render.yaml',
  '/readme.md',
  '/.gitignore',
  '/leaderboard.json'
]);

app.use((req, res, next) => {
  const normalized = (req.path || '').toLowerCase();
  if (
    BLOCKED_STATIC_PATHS.has(normalized) ||
    normalized.startsWith('/.') ||
    normalized.startsWith('/node_modules')
  ) {
    return res.status(403).type('text/plain').send('Forbidden');
  }
  return next();
});

// ---- Persistent Nickname Goal Leaderboard (Supabase + Local Fallback) ----
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_KEY = (
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  ''
).trim();
const SUPABASE_TABLE = (process.env.SUPABASE_LEADERBOARD_TABLE || 'goal_leaderboard').trim();
const supabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

const LEADERBOARD_FILE = process.env.LEADERBOARD_FILE || path.join(__dirname, 'leaderboard.json');
const leaderboardMap = new Map();
let leaderboardSaveTimer = null;
let lastSupabaseSyncAt = 0;
let lastSupabaseError = null;

function supabaseHeaders(extra = {}) {
  const headers = {
    apikey: SUPABASE_KEY,
    'Content-Type': 'application/json',
    ...extra
  };
  // Legacy JWT keys (eyJ...) also use Authorization: Bearer; new sb_secret_ keys use apikey only
  if (SUPABASE_KEY.split('.').length === 3) {
    headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  }
  return headers;
}

function broadcastLeaderboardToAll() {
  if (typeof wss === 'undefined' || !wss?.clients) return;
  const raw = JSON.stringify({
    type: 'leaderboard_update',
    leaderboard: getTopLeaderboard(10),
    storage: supabaseEnabled ? 'supabase' : 'local'
  });
  for (const wsClient of wss.clients) {
    if (wsClient.readyState === 1) {
      wsClient.send(raw);
    }
  }
}

async function syncLeaderboardFromSupabase(force = false) {
  if (!supabaseEnabled) return;
  const now = Date.now();
  if (!force && now - lastSupabaseSyncAt < 8000) return;
  lastSupabaseSyncAt = now;
  try {
    const url = `${SUPABASE_URL}/rest/v1/${encodeURIComponent(SUPABASE_TABLE)}?select=nick_key,name,goals,updated_at&order=goals.desc,updated_at.desc&limit=100`;
    const res = await fetch(url, { headers: supabaseHeaders() });
    if (!res.ok) {
      const body = (await res.text().catch(() => '')).slice(0, 160);
      lastSupabaseError = `sync HTTP ${res.status}: ${body}`;
      console.warn(`[Supabase] ${lastSupabaseError}`);
      return;
    }
    lastSupabaseError = null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return;
    let changed = false;
    for (const row of rows) {
      if (!row || typeof row.name !== 'string') continue;
      const cleanName = row.name.trim().slice(0, 18);
      const key = String(row.nick_key || cleanName.toLowerCase()).trim().toLowerCase();
      const goals = Math.max(0, Math.floor(Number(row.goals) || 0));
      if (!key || !cleanName || goals <= 0) continue;
      const existing = leaderboardMap.get(key);
      const updatedMs = row.updated_at ? Date.parse(row.updated_at) || now : now;
      if (!existing || goals > existing.goals || existing.name !== cleanName) {
        leaderboardMap.set(key, { name: cleanName, goals, lastAt: updatedMs });
        changed = true;
      }
    }
    if (changed) {
      broadcastLeaderboardToAll();
    }
  } catch (err) {
    lastSupabaseError = `sync error: ${err?.message || err}`;
    console.warn('[Supabase]', lastSupabaseError);
  }
}

async function persistGoalToSupabase(key, cleanName, fallbackGoals) {
  if (!supabaseEnabled) return;
  try {
    // 1. Try atomic RPC increment_goal_leaderboard(p_nick_key, p_display_name)
    const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_goal_leaderboard`, {
      method: 'POST',
      headers: supabaseHeaders(),
      body: JSON.stringify({ p_nick_key: key, p_display_name: cleanName })
    });
    if (rpcRes.ok) {
      lastSupabaseError = null;
      const data = await rpcRes.json().catch(() => null);
      const row = Array.isArray(data) ? data[0] : data;
      if (row && typeof row.goals === 'number') {
        const cur = leaderboardMap.get(key);
        if (!cur || row.goals > cur.goals) {
          leaderboardMap.set(key, { name: cleanName, goals: row.goals, lastAt: Date.now() });
          broadcastLeaderboardToAll();
        }
      }
      return;
    }

    // 2. Fallback: direct table upsert if RPC function wasn't created yet
    const upsertUrl = `${SUPABASE_URL}/rest/v1/${encodeURIComponent(SUPABASE_TABLE)}?on_conflict=nick_key`;
    const upRes = await fetch(upsertUrl, {
      method: 'POST',
      headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates,return=representation' }),
      body: JSON.stringify({
        nick_key: key,
        name: cleanName,
        goals: fallbackGoals,
        updated_at: new Date().toISOString()
      })
    });
    if (upRes.ok) {
      lastSupabaseError = null;
    } else {
      const body = (await upRes.text().catch(() => '')).slice(0, 160);
      lastSupabaseError = `upsert HTTP ${upRes.status}: ${body}`;
      console.warn(`[Supabase] ${lastSupabaseError}`);
    }
  } catch (err) {
    lastSupabaseError = `persist error: ${err?.message || err}`;
    console.warn('[Supabase]', lastSupabaseError);
  }
}

app.get('/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    rooms: rooms.size,
    players: wss.clients.size,
    uptimeSec: Math.round(process.uptime()),
    supabaseLeaderboard: supabaseEnabled,
    leaderboardCount: leaderboardMap.size,
    supabaseError: lastSupabaseError
  });
});

function loadLeaderboard() {
  try {
    if (!fs.existsSync(LEADERBOARD_FILE)) return;
    const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    for (const entry of parsed) {
      if (!entry || typeof entry.name !== 'string') continue;
      const cleanName = entry.name.trim().slice(0, 18);
      const goals = Math.max(0, Math.floor(Number(entry.goals) || 0));
      if (!cleanName || goals <= 0) continue;
      leaderboardMap.set(cleanName.toLowerCase(), {
        name: cleanName,
        goals,
        lastAt: Number(entry.lastAt) || Date.now()
      });
    }
  } catch {
    // Ignore corrupt or missing leaderboard file
  }
}

function saveLeaderboardDebounced() {
  if (leaderboardSaveTimer) return;
  leaderboardSaveTimer = setTimeout(() => {
    leaderboardSaveTimer = null;
    try {
      const arr = Array.from(leaderboardMap.values())
        .sort((a, b) => b.goals - a.goals || b.lastAt - a.lastAt)
        .slice(0, 200);
      fs.writeFile(LEADERBOARD_FILE, JSON.stringify(arr, null, 2), 'utf8', () => {});
    } catch {
      // Ignore write errors on read-only filesystems
    }
  }, 1200);
}

function getTopLeaderboard(limit = 10) {
  return Array.from(leaderboardMap.values())
    .sort((a, b) => b.goals - a.goals || b.lastAt - a.lastAt)
    .slice(0, limit)
    .map((entry, idx) => ({
      rank: idx + 1,
      name: entry.name,
      goals: entry.goals
    }));
}

function recordLeaderboardGoal(displayName) {
  const cleanName = String(displayName || '').trim().slice(0, 18);
  if (!cleanName) return;
  const key = cleanName.toLowerCase();
  const prev = leaderboardMap.get(key);
  const nextGoals = (prev ? prev.goals : 0) + 1;
  leaderboardMap.set(key, {
    name: cleanName,
    goals: nextGoals,
    lastAt: Date.now()
  });
  broadcastLeaderboardToAll();
  if (supabaseEnabled) {
    persistGoalToSupabase(key, cleanName, nextGoals);
  } else {
    saveLeaderboardDebounced();
  }
}

loadLeaderboard();
if (supabaseEnabled) {
  syncLeaderboardFromSupabase(true).then(() => {
    console.log(`🗄️  Supabase Gol Krallığı aktif! (${leaderboardMap.size} oyuncu yüklendi)`);
  });
}

app.get('/api/leaderboard', async (_req, res) => {
  if (supabaseEnabled) await syncLeaderboardFromSupabase(false);
  res.status(200).json({
    leaderboard: getTopLeaderboard(10),
    storage: supabaseEnabled ? 'supabase' : 'local'
  });
});

app.use(express.static(__dirname, { index: 'index.html' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 8192 });

// 10-second WebSocket keepalive heartbeat so Render's proxy never drops idle lobby connections and dead sockets clear fast
const HEARTBEAT_INTERVAL_MS = 10000;
const heartbeatTimer = setInterval(() => {
  for (const wsClient of wss.clients) {
    if (wsClient.isAlive === false) {
      wsClient.terminate();
      continue;
    }
    wsClient.isAlive = false;
    try {
      wsClient.ping();
    } catch {
      wsClient.terminate();
    }
  }
}, HEARTBEAT_INTERVAL_MS);

wss.on('close', () => {
  clearInterval(heartbeatTimer);
});

// ---- Helpers ----
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rooms = new Map();
const activeSessions = new Map(); // sessionId -> client
let nextClientId = 1;

function normalizeIp(raw) {
  if (!raw) return null;
  let ip = String(raw).split(',')[0].trim();
  if (!ip) return null;
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') ip = '127.0.0.1';
  return ip;
}

function getClientIp(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  const cfIp = req?.headers?.['cf-connecting-ip'];
  return normalizeIp(xff || cfIp || req?.socket?.remoteAddress || null);
}

const GLOBAL_BANNED_IPS = new Set(
  String(process.env.BANNED_IPS || '')
    .split(',')
    .map((s) => normalizeIp(s))
    .filter(Boolean)
);

// ---- Anti-Spam & Rate-Limit Controls ----
const MAX_ROOMS = 40;
const MAX_PLAYERS_PER_ROOM = 16;
const IP_ROOM_CREATE_WINDOW_MS = 60000;
const IP_ROOM_CREATE_MAX = 4;
const MAX_MESSAGES_PER_SEC = 100;
const ipRoomCreates = new Map(); // ip -> timestamp[]

function canIpCreateRoom(ip) {
  if (!ip) return true;
  const now = Date.now();
  const list = (ipRoomCreates.get(ip) || []).filter((t) => now - t < IP_ROOM_CREATE_WINDOW_MS);
  if (list.length >= IP_ROOM_CREATE_MAX) {
    ipRoomCreates.set(ip, list);
    return false;
  }
  list.push(now);
  ipRoomCreates.set(ip, list);
  return true;
}

function notifySpam(client, message) {
  const now = Date.now();
  if (now - client.lastSpamNoticeAt < 1100) return;
  client.lastSpamNoticeAt = now;
  sendJson(client.ws, { type: 'error', message });
}

function checkChatSpam(client, cleanText, isQuickChat = false) {
  const now = Date.now();
  if (now < client.chatMutedUntil) {
    const leftSec = Math.max(1, Math.ceil((client.chatMutedUntil - now) / 1000));
    notifySpam(client, `Spam engeli aktif! ${leftSec} sn bekle. 🔇`);
    return false;
  }

  client.chatTimestamps = client.chatTimestamps.filter((t) => now - t < 4500);
  const tooFast = now - client.lastChatAt < 650;
  const burstExceeded = client.chatTimestamps.length >= 3;
  const lower = cleanText.toLowerCase();
  const isDuplicate = !isQuickChat && lower === client.lastChatText && now - client.lastChatAt < 5000;

  if (tooFast || burstExceeded || isDuplicate) {
    client.spamStrikes++;
    if (client.spamStrikes >= 3) {
      client.chatMutedUntil = now + 8000;
      client.spamStrikes = 0;
      client.lastSpamNoticeAt = 0;
      notifySpam(client, 'Çok hızlı/tekrarlı yazıyorsun! 8 saniye sohbet engeli. 🔇');
    } else {
      notifySpam(
        client,
        isDuplicate ? 'Aynı mesajı üst üste gönderemezsin! ⏳' : 'Çok hızlı yazıyorsun, biraz yavaş! ⏳'
      );
    }
    return false;
  }

  client.spamStrikes = Math.max(0, client.spamStrikes - 1);
  client.lastChatAt = now;
  if (!isQuickChat) client.lastChatText = lower;
  client.chatTimestamps.push(now);
  return true;
}

function sanitizeSessionId(raw) {
  const s = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return s || null;
}

function terminateSocketSafely(ws, code = 4000, reason = 'replaced') {
  if (!ws) return;
  try {
    if (ws.readyState === 0 || ws.readyState === 1) {
      ws.close(code, reason);
    }
  } catch {
    // Ignore close errors
  }
  setTimeout(() => {
    try {
      if (ws.readyState !== 3) ws.terminate();
    } catch {
      // Ignore terminate errors
    }
  }, 150);
}

function bindSession(client, rawSessionId) {
  const sid = sanitizeSessionId(rawSessionId);
  if (!sid) return;
  if (client.sessionId && client.sessionId !== sid && activeSessions.get(client.sessionId) === client) {
    activeSessions.delete(client.sessionId);
  }
  const prev = activeSessions.get(sid);
  if (prev && prev !== client) {
    prev.replaced = true;
    if (prev.roomCode) {
      const oldRoom = rooms.get(prev.roomCode);
      if (oldRoom) oldRoom.removeClient(prev.id);
    }
    terminateSocketSafely(prev.ws, 4000, 'replaced');
  }
  client.sessionId = sid;
  activeSessions.set(sid, client);
}

function generateRoomCode() {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `T${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function sanitizeName(raw) {
  const s = String(raw || '').trim().slice(0, 18);
  return s || 'KaşarlıTost';
}

function sanitizeCosmetic(raw) {
  const validBread = COSMETICS.breadStyles.some((b) => b.id === raw?.bread) ? raw.bread : 'altin';
  const validTopping = COSMETICS.toppings.some((t) => t.id === raw?.topping) ? raw.topping : 'kasar';
  return { bread: validBread, topping: validTopping };
}

function sanitizeSettings(raw, prev = DEFAULT_SETTINGS) {
  const durationSec = [120, 180, 300].includes(Number(raw?.durationSec))
    ? Number(raw.durationSec)
    : prev.durationSec;
  const scoreLimit = [0, 3, 5, 7].includes(Number(raw?.scoreLimit))
    ? Number(raw.scoreLimit)
    : prev.scoreLimit;
  const botFill = ['off', '1v1', '2v2', '3v3'].includes(raw?.botFill)
    ? raw.botFill
    : prev.botFill;
  const mapSize = MAP_PRESETS[raw?.mapSize] ? raw.mapSize : (prev.mapSize || 'normal');
  const goalSize = GOAL_PRESETS[raw?.goalSize] ? raw.goalSize : (prev.goalSize || 'normal');
  const powerupsEnabled = typeof raw?.powerupsEnabled === 'boolean' ? raw.powerupsEnabled : (prev.powerupsEnabled ?? true);
  const powerupIntervalSec = [15, 30, 60, 120].includes(Number(raw?.powerupIntervalSec))
    ? Number(raw.powerupIntervalSec)
    : (prev.powerupIntervalSec || 30);
  const isPublic = typeof raw?.isPublic === 'boolean' ? raw.isPublic : prev.isPublic;
  return { durationSec, scoreLimit, botFill, mapSize, goalSize, powerupsEnabled, powerupIntervalSec, isPublic };
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(a, b, t) {
  const diff = normalizeAngle(b - a);
  return a + diff * Math.min(1, t);
}

// ---- Physics & Room Class ----
class Room {
  constructor(code, hostClient, settings = DEFAULT_SETTINGS) {
    this.code = code;
    this.hostId = hostClient.id;
    this.settings = sanitizeSettings(settings);
    this.arena = computeArenaConfig(this.settings.mapSize, this.settings.goalSize);
    this.phase = 'lobby'; // lobby | countdown | playing | goal_celebration | goal_replay | match_end
    this.clients = new Map();
    this.chatLog = [];
    this.bans = new Map(); // banId -> { id, name, ip, sessionId, bannedAt }
    this.nextBanSeq = 1;
    this.rosterVersion = 1;
    this.statsVersion = 1;
    this.bestMoment = null;
    this.lastMatchEndPayload = null;

    // Match state
    this.timer = this.settings.durationSec;
    this.phaseTimer = 0;
    this.overtime = false;
    this.scores = { blue: 0, red: 0 };
    this.goalWalls = { blue: 0, red: 0 };
    this.paused = false;
    this.winner = null;
    this.lastGoalInfo = null;
    this.entities = new Map();
    this.ball = this.createBall();
    this.pads = this.buildPads();
    this.powerupBox = {
      active: false,
      x: POWERUP_BOX.x,
      z: POWERUP_BOX.z,
      nextSpawnIn: this.settings.powerupIntervalSec
    };
    this.events = [];
    this.tickCount = 0;
    this.lastCountdownDigit = 0;

    // Goal Replay state
    this.replayBuffer = [];
    this.replayFrames = [];
    this.replayCursor = 0;
    this.replayGoalFrameIndex = 0;
    this.replayGoalTriggered = false;
    this.skipVotes = new Set();
  }

  buildPads() {
    return this.arena.boostPadPositions.map((pos, idx) => ({
      id: idx,
      x: pos.x,
      z: pos.z,
      active: true,
      respawnTimer: 0
    }));
  }

  applyArenaFromSettings() {
    this.arena = computeArenaConfig(this.settings.mapSize, this.settings.goalSize);
    this.pads = this.buildPads();
  }

  createBall() {
    return {
      x: 0,
      y: 3.5,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      fireTimer: 0,
      freezeTimer: 0,
      freezeTeam: null,
      lastTouchedBy: null,
      lastTouchedName: null,
      lastTouchedTeam: null,
      lastTouchedAt: 0,
      prevTouchedBy: null,
      prevTouchedTeam: null,
      prevTouchedAt: 0
    };
  }

  pruneDeadClients() {
    for (const c of Array.from(this.clients.values())) {
      if (!c.ws || c.ws.readyState !== 1) {
        this.removeClient(c.id);
      }
    }
  }

  addClient(client, preferredTeam = null) {
    this.pruneDeadClients();
    if (client.sessionId) {
      for (const other of Array.from(this.clients.values())) {
        if (other.id !== client.id && other.sessionId === client.sessionId) {
          other.replaced = true;
          this.removeClient(other.id);
          terminateSocketSafely(other.ws, 4000, 'replaced');
        }
      }
    }
    let team = preferredTeam;
    if (!team) {
      let blueCount = 0;
      let redCount = 0;
      for (const c of this.clients.values()) {
        if (c.team === 'blue') blueCount++;
        else if (c.team === 'red') redCount++;
      }
      team = blueCount <= redCount ? 'blue' : 'red';
    }
    client.roomCode = this.code;
    client.team = team;
    client.lastRosterVersion = 0;
    client.lastStatsVersion = 0;
    client.input = { moveX: 0, moveZ: 0, sprint: false, jumpSeq: 0 };
    this.clients.set(client.id, client);

    if (this.phase !== 'lobby' && this.phase !== 'match_end' && (team === 'blue' || team === 'red')) {
      this.spawnEntityForMember(client.id, client.name, team, false, client.cosmetic, 0, 0, client.goalAnthem, client.goalCelebration);
      this.rosterVersion++;
    }

    this.broadcastLobbyState();
  }

  removeClient(clientId) {
    const client = this.clients.get(clientId);
    if (!client) return;
    client.roomCode = null;
    this.clients.delete(clientId);
    if (this.entities.delete(clientId)) {
      this.rosterVersion++;
    }
    this.skipVotes.delete(clientId);

    if (this.clients.size === 0) {
      rooms.delete(this.code);
      return;
    }

    if (this.hostId === clientId) {
      const nextHost = this.clients.values().next().value;
      this.hostId = nextHost.id;
      this.addSystemChat(`${nextHost.name} yeni lobi lideri oldu.`);
    }

    if (this.phase === 'goal_replay' && this.skipVotes.size >= this.getRequiredSkipVotes()) {
      this.finishReplay();
    }

    this.broadcastLobbyState();
  }

  addSystemChat(text) {
    const msg = { id: Date.now() + Math.random(), sender: 'Sistem', team: 'system', text };
    this.chatLog.push(msg);
    if (this.chatLog.length > 30) this.chatLog.shift();
    this.broadcast({ type: 'chat', message: msg });
  }

  addPlayerChat(client, text) {
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean) return;
    const msg = {
      id: Date.now() + Math.random(),
      senderId: client.id,
      sender: client.name,
      team: client.team,
      text: clean
    };
    this.chatLog.push(msg);
    if (this.chatLog.length > 30) this.chatLog.shift();
    this.broadcast({ type: 'chat', message: msg });
  }

  isClientBanned(client) {
    if (!client) return false;
    for (const ban of this.bans.values()) {
      if (ban.ip && client.ip && ban.ip === client.ip) return true;
      if (ban.sessionId && client.sessionId && ban.sessionId === client.sessionId) return true;
    }
    return false;
  }

  banTarget(target, hostClient) {
    if (!target || target.id === this.hostId) return;
    const banId = `ban_${this.nextBanSeq++}`;
    // Prevent host from accidentally IP-banning themselves on shared Wi-Fi / localhost testing
    const bannedIp = target.ip && target.ip !== hostClient?.ip ? target.ip : null;
    const bannedSession = target.sessionId || null;
    this.bans.set(banId, {
      id: banId,
      name: target.name,
      ip: bannedIp,
      sessionId: bannedSession,
      bannedAt: Date.now()
    });

    const toKick = [];
    for (const c of this.clients.values()) {
      if (c.id === this.hostId) continue;
      if (
        c.id === target.id ||
        (bannedIp && c.ip && c.ip === bannedIp) ||
        (bannedSession && c.sessionId && c.sessionId === bannedSession)
      ) {
        toKick.push(c);
      }
    }

    for (const c of toKick) {
      sendJson(c.ws, {
        type: 'kicked',
        banned: true,
        message: 'Lobi lideri tarafından bu odadan IP ban yedin! 🚫'
      });
      this.removeClient(c.id);
    }

    this.addSystemChat(`${target.name} odadan IP ban yedi! 🚫`);
    this.broadcastLobbyState();
  }

  unban(banId) {
    const entry = this.bans.get(banId);
    if (!entry) return;
    this.bans.delete(banId);
    this.addSystemChat(`${entry.name} oyuncusunun banı kaldırıldı.`);
    this.broadcastLobbyState();
  }

  setPlayerTeam(targetClient, newTeam) {
    if (!targetClient || !['blue', 'red', 'spectator'].includes(newTeam)) return;
    if (targetClient.team === newTeam) return;
    targetClient.team = newTeam;

    if (this.phase !== 'lobby' && this.phase !== 'match_end') {
      if (newTeam === 'spectator') {
        if (this.entities.delete(targetClient.id)) {
          this.rosterVersion++;
        }
      } else {
        let slot = 0;
        for (const ent of this.entities.values()) {
          if (ent.team === newTeam && ent.id !== targetClient.id) slot++;
        }
        this.spawnEntityForMember(
          targetClient.id,
          targetClient.name,
          newTeam,
          false,
          targetClient.cosmetic,
          slot,
          slot,
          targetClient.goalAnthem,
          targetClient.goalCelebration
        );
        const ent = this.entities.get(targetClient.id);
        if (ent) ent.lastJumpSeq = targetClient.input?.jumpSeq || 0;
        this.rosterVersion++;
      }
    }

    const label = newTeam === 'blue' ? '🔵 Mavi Takım' : newTeam === 'red' ? '🔴 Kırmızı Takım' : '👀 İzleyici';
    this.addSystemChat(`${targetClient.name} → ${label}`);
    this.broadcastLobbyState();
  }

  getLobbyPayload() {
    const players = [];
    for (const c of this.clients.values()) {
      players.push({
        id: c.id,
        name: c.name,
        team: c.team,
        cosmetic: c.cosmetic,
        goalAnthem: c.goalAnthem,
        isHost: c.id === this.hostId
      });
    }
    const bannedList = Array.from(this.bans.values()).map((b) => ({
      id: b.id,
      name: b.name
    }));
    return {
      type: 'lobby_state',
      code: this.code,
      hostId: this.hostId,
      phase: this.phase,
      paused: Boolean(this.paused),
      settings: this.settings,
      players,
      bannedList,
      chatLog: this.chatLog
    };
  }

  broadcast(payload) {
    const serialized = JSON.stringify(payload);
    for (const c of this.clients.values()) {
      if (c.ws && c.ws.readyState === 1) {
        c.ws.send(serialized);
      }
    }
  }

  broadcastLobbyState() {
    this.broadcast(this.getLobbyPayload());
  }

  getSpawnPoint(team, slotIndex) {
    const side = team === 'blue' ? -1 : 1;
    const scaleX = this.arena.halfWidth / 32;
    const scaleZ = this.arena.halfLength / 48;
    const offsets = [
      { x: 0, z: Math.round(18 * scaleZ) },
      { x: -Math.round(9 * scaleX), z: Math.round(27 * scaleZ) },
      { x: Math.round(9 * scaleX), z: Math.round(27 * scaleZ) },
      { x: -Math.round(15 * scaleX), z: Math.round(35 * scaleZ) },
      { x: Math.round(15 * scaleX), z: Math.round(35 * scaleZ) }
    ];
    const spot = offsets[slotIndex % offsets.length];
    return {
      x: spot.x * (team === 'blue' ? 1 : -1),
      y: 0,
      z: side * spot.z,
      yaw: team === 'blue' ? 0 : Math.PI
    };
  }

  spawnEntityForMember(id, name, team, isBot, cosmetic, slotIndex, roleIndex = 0, goalAnthem = 'askin_olayim', goalCelebration = 'siuu') {
    const sp = this.getSpawnPoint(team, slotIndex);
    const prev = this.entities.get(id);
    this.entities.set(id, {
      id,
      name,
      team,
      isBot,
      roleIndex,
      cosmetic,
      goalAnthem: sanitizeGoalAnthem(goalAnthem),
      goalCelebration: sanitizeGoalCelebration(goalCelebration),
      celebrationType: null,
      celebrationTime: 0,
      x: sp.x,
      y: sp.y,
      z: sp.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: sp.yaw,
      stamina: PLAYER.maxStamina,
      staminaRegenWait: 0,
      sprinting: false,
      sliding: false,
      grounded: true,
      coyoteTimer: PLAYER.coyoteTime,
      jumpBufferTimer: 0,
      canAirDash: false,
      usedAirDash: false,
      wallResetCooldown: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 1,
      lastJumpSeq: prev ? prev.lastJumpSeq : 0,
      botJumpSeq: 0,
      botDashCooldown: 0,
      powerupHeld: prev ? prev.powerupHeld : null,
      powerupActive: null,
      powerupTimer: 0,
      stunTimer: 0,
      shrinkTimer: 0,
      goalStreak: prev ? (prev.goalStreak || 0) : 0,
      onFire: prev ? Boolean(prev.onFire) : false,
      shots: prev ? (prev.shots || 0) : 0,
      shotsOnTarget: prev ? (prev.shotsOnTarget || 0) : 0,
      assists: prev ? (prev.assists || 0) : 0,
      stuns: prev ? (prev.stuns || 0) : 0,
      saves: prev ? (prev.saves || 0) : 0,
      lastShotAt: 0,
      goals: prev ? prev.goals : 0,
      touches: prev ? prev.touches : 0
    });
  }

  activatePowerup(ent) {
    if (!ent || !ent.powerupHeld || ent.stunTimer > 0 || this.phase !== 'playing') return;
    const def = POWERUPS[ent.powerupHeld];
    if (!def) return;

    // Instant-cast curse targeting nearest enemy!
    if (ent.powerupHeld === 'shrink_curse') {
      let nearest = null;
      let bestDist = Infinity;
      for (const other of this.entities.values()) {
        if (other.team === ent.team) continue;
        const d = Math.hypot(other.x - ent.x, other.z - ent.z);
        if (d < bestDist) {
          bestDist = d;
          nearest = other;
        }
      }
      if (!nearest) return;
      nearest.shrinkTimer = def.duration;
      ent.powerupHeld = null;
      this.events.push({
        type: 'player_shrunk',
        id: nearest.id,
        byId: ent.id,
        name: nearest.name,
        byName: ent.name,
        x: nearest.x,
        y: nearest.y + 1.0,
        z: nearest.z
      });
      return;
    }

    // Instant-cast Freeze Ball!
    if (ent.powerupHeld === 'cheese_freeze') {
      this.ball.freezeTimer = def.duration;
      this.ball.freezeTeam = ent.team;
      this.ball.vx = 0;
      this.ball.vy = 0;
      this.ball.vz = 0;
      ent.powerupHeld = null;
      this.events.push({
        type: 'ball_frozen',
        id: ent.id,
        name: ent.name,
        team: ent.team,
        x: this.ball.x,
        y: this.ball.y,
        z: this.ball.z
      });
      return;
    }

    // Instant-cast Goal Cheese Wall!
    if (ent.powerupHeld === 'cheese_wall') {
      this.goalWalls[ent.team] = def.duration;
      ent.powerupHeld = null;
      this.events.push({
        type: 'goal_wall_up',
        id: ent.id,
        name: ent.name,
        team: ent.team
      });
      return;
    }

    ent.powerupActive = ent.powerupHeld;
    ent.powerupTimer = def.duration;
    ent.powerupHeld = null;
    this.events.push({
      type: 'powerup_activate',
      id: ent.id,
      name: ent.name,
      team: ent.team,
      powerup: ent.powerupActive,
      x: ent.x,
      y: ent.y,
      z: ent.z
    });
  }

  startMatch() {
    this.applyArenaFromSettings();
    this.scores = { blue: 0, red: 0 };
    this.goalWalls = { blue: 0, red: 0 };
    this.paused = false;
    this.timer = this.settings.durationSec;
    this.overtime = false;
    this.winner = null;
    this.lastGoalInfo = null;
    this.bestMoment = null;
    this.lastMatchEndPayload = null;
    this.entities.clear();
    this.powerupBox = {
      active: false,
      x: POWERUP_BOX.x,
      z: POWERUP_BOX.z,
      nextSpawnIn: this.settings.powerupIntervalSec
    };

    const blueHumans = [];
    const redHumans = [];
    for (const c of this.clients.values()) {
      c.input = { moveX: 0, moveZ: 0, sprint: false, jumpSeq: c.input?.jumpSeq || 0 };
      if (c.team === 'blue') blueHumans.push(c);
      else if (c.team === 'red') redHumans.push(c);
    }

    if (blueHumans.length === 0 && redHumans.length === 0) {
      const host = this.clients.get(this.hostId);
      if (host) {
        host.team = 'blue';
        blueHumans.push(host);
      }
    }

    const targetPerTeam =
      this.settings.botFill === '1v1'
        ? 1
        : this.settings.botFill === '2v2'
          ? 2
          : this.settings.botFill === '3v3'
            ? 3
            : 0;

    let botNameIdx = 0;
    const breadIds = COSMETICS.breadStyles.map((b) => b.id);
    const toppingIds = COSMETICS.toppings.map((t) => t.id);
    const playableAnthems = getGoalAnthems().filter((a) => a.url);
    const celebChoices = ['siuu', 'halay', 'takla'];

    const setupTeam = (humans, team) => {
      let slot = 0;
      for (const h of humans) {
        this.spawnEntityForMember(h.id, h.name, team, false, h.cosmetic, slot, slot, h.goalAnthem, h.goalCelebration);
        const ent = this.entities.get(h.id);
        ent.lastJumpSeq = h.input.jumpSeq;
        slot++;
      }
      const botsNeeded = Math.max(0, targetPerTeam - humans.length);
      for (let i = 0; i < botsNeeded; i++) {
        const botId = `bot_${team}_${i + 1}`;
        const botName = BOT_NAMES[botNameIdx % BOT_NAMES.length];
        const cosmetic = {
          bread: breadIds[botNameIdx % breadIds.length],
          topping: toppingIds[(botNameIdx + 1) % toppingIds.length]
        };
        const botAnthem = playableAnthems[botNameIdx % playableAnthems.length]?.id || 'askin_olayim';
        const botCeleb = celebChoices[botNameIdx % celebChoices.length];
        botNameIdx++;
        this.spawnEntityForMember(botId, botName, team, true, cosmetic, slot, i, botAnthem, botCeleb);
        slot++;
      }
    };

    setupTeam(blueHumans, 'blue');
    setupTeam(redHumans, 'red');
    this.rosterVersion++;
    this.statsVersion++;
    for (const c of this.clients.values()) {
      c.lastRosterVersion = 0;
      c.lastStatsVersion = 0;
    }

    this.resetForKickoff();
    this.broadcastLobbyState();
    this.broadcast({ type: 'match_started' });
  }

  resetForKickoff() {
    this.phase = 'countdown';
    this.paused = false;
    this.phaseTimer = 3.0;
    this.lastCountdownDigit = 4;
    this.ball = this.createBall();
    this.goalWalls = { blue: 0, red: 0 };
    this.replayBuffer = [];
    this.replayFrames = [];
    this.replayCursor = 0;
    this.replayGoalFrameIndex = 0;
    this.replayGoalTriggered = false;
    this.skipVotes.clear();

    for (const pad of this.pads) {
      pad.active = true;
      pad.respawnTimer = 0;
    }
    if (this.powerupBox.active) {
      this.powerupBox.active = false;
      this.powerupBox.nextSpawnIn = Math.min(this.powerupBox.nextSpawnIn, 5);
    }

    let blueSlot = 0;
    let redSlot = 0;
    for (const ent of this.entities.values()) {
      const slot = ent.team === 'blue' ? blueSlot++ : redSlot++;
      const sp = this.getSpawnPoint(ent.team, slot);
      ent.x = sp.x;
      ent.y = 0;
      ent.z = sp.z;
      ent.vx = 0;
      ent.vy = 0;
      ent.vz = 0;
      ent.yaw = sp.yaw;
      ent.stamina = PLAYER.maxStamina;
      ent.staminaRegenWait = 0;
      ent.sprinting = false;
      ent.sliding = false;
      ent.grounded = true;
      ent.coyoteTimer = PLAYER.coyoteTime;
      ent.jumpBufferTimer = 0;
      ent.canAirDash = false;
      ent.usedAirDash = false;
      ent.wallResetCooldown = 0;
      ent.dashTimer = 0;
      ent.powerupActive = null;
      ent.powerupTimer = 0;
      ent.stunTimer = 0;
      ent.shrinkTimer = 0;
      ent.celebrationType = null;
      ent.celebrationTime = 0;
    }
  }

  returnToLobby() {
    this.phase = 'lobby';
    this.paused = false;
    this.entities.clear();
    this.events.length = 0;
    this.replayBuffer = [];
    this.replayFrames = [];
    this.skipVotes.clear();
    this.broadcastLobbyState();
  }

  setPaused(nextPaused) {
    if (this.phase === 'lobby' || this.phase === 'match_end') return;
    const val = Boolean(nextPaused);
    if (this.paused === val) return;
    this.paused = val;
    this.events.push({ type: 'match_paused', paused: val });
    this.addSystemChat(val ? '⏸️ Maç lider tarafından durduruldu.' : '▶ Maç kaldığı yerden devam ediyor!');
    this.broadcastLobbyState();
  }

  getRequiredSkipVotes() {
    return Math.min(4, Math.max(1, this.clients.size));
  }

  packEntity(p) {
    const f =
      (p.sprinting ? 1 : 0) |
      (p.sliding ? 2 : 0) |
      (p.grounded ? 4 : 0) |
      (p.canAirDash ? 8 : 0) |
      (p.onFire ? 16 : 0);
    const obj = {
      id: p.id,
      x: Math.round(p.x * 100) / 100,
      y: Math.round(p.y * 100) / 100,
      z: Math.round(p.z * 100) / 100,
      vx: Math.round(p.vx * 100) / 100,
      vy: Math.round(p.vy * 100) / 100,
      vz: Math.round(p.vz * 100) / 100,
      yaw: Math.round(p.yaw * 1000) / 1000,
      st: Math.round(p.stamina * 10) / 10,
      f,
      g: p.goals
    };
    if (p.dashTimer > 0) {
      obj.dt = Math.round(p.dashTimer * 1000) / 1000;
      obj.dx = Math.round(p.dashDirX * 1000) / 1000;
      obj.dz = Math.round(p.dashDirZ * 1000) / 1000;
    }
    if (p.celebrationType) {
      obj.cel = p.celebrationType;
      obj.ct = Math.round((p.celebrationTime || 0) * 1000) / 1000;
    }
    if (p.powerupHeld) obj.ph = p.powerupHeld;
    if (p.powerupActive) {
      obj.pa = p.powerupActive;
      obj.pt = Math.round(p.powerupTimer * 10) / 10;
    }
    if (p.stunTimer > 0) {
      obj.stT = Math.round(p.stunTimer * 10) / 10;
    }
    if (p.shrinkTimer > 0) {
      obj.shT = Math.round(p.shrinkTimer * 10) / 10;
    }
    return obj;
  }

  getStatsArray() {
    const stats = [];
    for (const ent of this.entities.values()) {
      const mvpScore =
        ent.goals * 100 +
        (ent.assists || 0) * 60 +
        (ent.saves || 0) * 50 +
        (ent.shotsOnTarget || 0) * 15 +
        (ent.stuns || 0) * 35 +
        ent.touches * 2;
      stats.push({
        id: ent.id,
        name: ent.name,
        team: ent.team,
        isBot: ent.isBot,
        goals: ent.goals,
        assists: ent.assists || 0,
        shots: ent.shots || 0,
        shotsOnTarget: ent.shotsOnTarget || 0,
        saves: ent.saves || 0,
        stuns: ent.stuns || 0,
        touches: ent.touches,
        onFire: Boolean(ent.onFire),
        mvpScore
      });
    }
    stats.sort((a, b) => b.mvpScore - a.mvpScore || b.goals - a.goals || b.assists - a.assists || b.shotsOnTarget - a.shotsOnTarget);
    return stats;
  }

  getRosterMap() {
    const map = {};
    for (const p of this.entities.values()) {
      map[p.id] = {
        name: p.name,
        team: p.team,
        isBot: p.isBot,
        cosmetic: p.cosmetic
      };
    }
    return map;
  }

  broadcastStateWithRoster(basePayload) {
    let baseJson = null;
    let rosterMap = null;
    let statsArr = null;
    for (const c of this.clients.values()) {
      if (!c.ws || c.ws.readyState !== 1) continue;
      const needRoster = c.lastRosterVersion !== this.rosterVersion;
      const needStats = c.lastStatsVersion !== this.statsVersion;
      if (!needRoster && !needStats) {
        if (!baseJson) baseJson = JSON.stringify(basePayload);
        c.ws.send(baseJson);
      } else {
        const extra = { ...basePayload };
        if (needRoster) {
          if (!rosterMap) rosterMap = this.getRosterMap();
          extra.roster = rosterMap;
          c.lastRosterVersion = this.rosterVersion;
        }
        if (needStats) {
          if (!statsArr) statsArr = this.getStatsArray();
          extra.liveStats = statsArr;
          c.lastStatsVersion = this.statsVersion;
        }
        c.ws.send(JSON.stringify(extra));
      }
    }
  }

  recordReplayFrame() {
    const players = [];
    for (const p of this.entities.values()) {
      players.push(this.packEntity(p));
    }
    this.replayBuffer.push({
      ball: {
        x: Math.round(this.ball.x * 100) / 100,
        y: Math.round(this.ball.y * 100) / 100,
        z: Math.round(this.ball.z * 100) / 100,
        vx: Math.round(this.ball.vx * 100) / 100,
        vy: Math.round(this.ball.vy * 100) / 100,
        vz: Math.round(this.ball.vz * 100) / 100,
        ...(this.ball.fireTimer > 0 ? { fire: 1 } : {}),
        ...(this.ball.freezeTimer > 0 ? { frozen: 1 } : {})
      },
      players
    });
    if (this.replayBuffer.length > 200) {
      this.replayBuffer.shift();
      if (this.replayGoalFrameIndex > 0) this.replayGoalFrameIndex--;
    }
  }

  startGoalReplay() {
    const maxFrames = 155;
    const sliceStart = Math.max(0, this.replayBuffer.length - maxFrames);
    this.replayFrames = this.replayBuffer.slice(sliceStart);
    this.replayGoalFrameIndex = Math.max(0, this.replayGoalFrameIndex - sliceStart);
    this.replayCursor = 0;
    this.replayGoalTriggered = false;
    this.skipVotes.clear();

    // Record Play of the Match (Best Moment) if this goal beats previous best!
    if (this.lastGoalInfo && this.replayFrames.length >= 4) {
      const scorer = this.lastGoalInfo.scorerId ? this.entities.get(this.lastGoalInfo.scorerId) : null;
      const momentScore =
        (this.lastGoalInfo.speedKmh || 0) +
        (this.lastGoalInfo.isFlameShot ? 65 : 0) +
        (this.overtime ? 80 : 0) +
        (scorer?.onFire ? 25 : 0);
      if (!this.bestMoment || momentScore >= this.bestMoment.score) {
        this.bestMoment = {
          id: this.lastGoalInfo.goalId,
          score: momentScore,
          frames: this.replayFrames.slice(),
          goalFrameIndex: this.replayGoalFrameIndex,
          goalInfo: { ...this.lastGoalInfo }
        };
      }
    }

    if (this.replayFrames.length < 4) {
      this.finishReplay();
      return;
    }
    this.phase = 'goal_replay';
  }

  startBestMomentReplay() {
    if (!this.bestMoment || this.bestMoment.frames.length < 4) {
      this.finalizeMatchEnd();
      return;
    }
    this.replayFrames = this.bestMoment.frames;
    this.replayGoalFrameIndex = this.bestMoment.goalFrameIndex;
    this.replayCursor = 0;
    this.replayGoalTriggered = false;
    this.skipVotes.clear();
    this.phase = 'best_moment';
  }

  finishReplay() {
    const wasBestMoment = this.phase === 'best_moment';
    this.replayFrames = [];
    this.skipVotes.clear();
    if (wasBestMoment) {
      this.finalizeMatchEnd();
      return;
    }
    const hitScoreLimit =
      this.settings.scoreLimit > 0 &&
      (this.scores.blue >= this.settings.scoreLimit ||
        this.scores.red >= this.settings.scoreLimit);
    if (this.overtime || hitScoreLimit) {
      this.finishMatch();
    } else {
      this.resetForKickoff();
    }
  }

  computeBotInput(bot, dt) {
    bot.botDashCooldown = Math.max(0, bot.botDashCooldown - dt);

    const ball = this.ball;
    const attackDir = bot.team === 'blue' ? 1 : -1;
    const enemyGoalZ = attackDir * this.arena.halfLength;
    const ownGoalZ = -attackDir * this.arena.halfLength;

    const gToBallX = ball.x;
    const gToBallZ = ball.z - enemyGoalZ;
    const gDist = Math.hypot(gToBallX, gToBallZ) || 1;
    const behindX = ball.x + (gToBallX / gDist) * 3.2;
    const behindZ = ball.z + (gToBallZ / gDist) * 3.2;

    let targetX = behindX;
    let targetZ = behindZ;

    const isDefender = bot.roleIndex > 0;
    const ballInEnemyHalf = ball.z * attackDir > 6;
    if (isDefender && ballInEnemyHalf) {
      targetX = ball.x * 0.45;
      targetZ = ownGoalZ * 0.45;
    }

    targetX = Math.max(-this.arena.halfWidth + 3, Math.min(this.arena.halfWidth - 3, targetX));
    targetZ = Math.max(-this.arena.halfLength + 3, Math.min(this.arena.halfLength - 3, targetZ));

    const dxBall = ball.x - bot.x;
    const dzBall = ball.z - bot.z;
    const distToBall = Math.hypot(dxBall, dzBall);

    const isBehindBall = (ball.z - bot.z) * attackDir > -1.0;
    let dirX = targetX - bot.x;
    let dirZ = targetZ - bot.z;
    if (isBehindBall && distToBall < 11) {
      dirX = dxBall;
      dirZ = dzBall;
    }

    const len = Math.hypot(dirX, dirZ);
    const moveX = len > 0.3 ? dirX / len : 0;
    const moveZ = len > 0.3 ? dirZ / len : 0;

    const sprint = len > 11 && bot.stamina > 25;

    if (isBehindBall && distToBall < 7.5 && bot.botDashCooldown <= 0) {
      if (bot.grounded && (ball.y > 2.4 || distToBall < 5.4)) {
        bot.botJumpSeq++;
        bot.botDashCooldown = 0.22;
      } else if (!bot.grounded && bot.canAirDash && distToBall < 6.2) {
        bot.botJumpSeq++;
        bot.botDashCooldown = 1.6;
      }
    }

    return {
      moveX,
      moveZ,
      sprint,
      jumpSeq: bot.botJumpSeq
    };
  }

  step(dt) {
    if (this.phase === 'lobby' || this.phase === 'match_end') return;
    this.tickCount++;
    if (this.tickCount % 60 === 0) {
      this.pruneDeadClients();
      if (!rooms.has(this.code)) return;
    }

    if (this.paused) return;

    if (this.phase === 'countdown') {
      this.phaseTimer -= dt;
      const digit = Math.ceil(this.phaseTimer);
      if (digit < this.lastCountdownDigit && digit > 0) {
        this.lastCountdownDigit = digit;
        this.events.push({ type: 'countdown', value: digit });
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        this.events.push({ type: 'countdown', value: 0 });
      }
      return;
    }

    if (this.phase === 'goal_celebration') {
      this.phaseTimer -= dt;
      this.stepPhysics(dt, true);
      if (this.tickCount % 2 === 0) this.recordReplayFrame();
      if (this.phaseTimer <= 0) {
        this.startGoalReplay();
      }
      return;
    }

    if (this.phase === 'goal_replay' || this.phase === 'best_moment') {
      const distToGoalFrame = this.replayCursor - this.replayGoalFrameIndex;
      const inSlowMo = distToGoalFrame >= -18 && distToGoalFrame <= 14;
      const playbackSpeed = inSlowMo ? 0.45 : 0.95;
      this.replayCursor += 30 * playbackSpeed * dt;

      const info = this.phase === 'best_moment' ? this.bestMoment?.goalInfo : this.lastGoalInfo;
      if (!this.replayGoalTriggered && this.replayCursor >= this.replayGoalFrameIndex) {
        this.replayGoalTriggered = true;
        if (info) {
          this.events.push({
            type: 'replay_goal_impact',
            scoringTeam: info.scoringTeam,
            x: info.goalPos.x,
            y: info.goalPos.y,
            z: info.goalPos.z
          });
        }
      }

      if (this.replayCursor >= this.replayFrames.length - 1) {
        this.finishReplay();
      }
      return;
    }

    if (!this.overtime) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 0;
        if (this.scores.blue === this.scores.red) {
          this.overtime = true;
          this.events.push({ type: 'overtime' });
        } else {
          this.finishMatch();
          return;
        }
      }
    } else {
      this.timer += dt;
    }

    this.stepPhysics(dt, false);
    if (this.tickCount % 2 === 0) this.recordReplayFrame();
    this.checkGoal();
  }

  finishMatch(skipBestMoment = false) {
    const endedOnTimer = this.phase === 'playing';
    const bestIsDifferentGoal =
      this.bestMoment && (!this.lastGoalInfo || this.bestMoment.id !== this.lastGoalInfo.goalId);
    if (!skipBestMoment && this.bestMoment && this.bestMoment.frames.length >= 4 && (endedOnTimer || bestIsDifferentGoal)) {
      this.startBestMomentReplay();
      return;
    }
    this.finalizeMatchEnd();
  }

  finalizeMatchEnd() {
    this.phase = 'match_end';
    if (this.scores.blue > this.scores.red) this.winner = 'blue';
    else if (this.scores.red > this.scores.blue) this.winner = 'red';
    else this.winner = 'draw';

    const stats = this.getStatsArray();
    const mvp = stats.length > 0 ? stats[0] : null;
    const bestMomentInfo = this.bestMoment ? this.bestMoment.goalInfo : null;

    this.lastMatchEndPayload = {
      type: 'match_end',
      winner: this.winner,
      scores: this.scores,
      stats,
      mvp,
      bestMomentInfo,
      hasBestMoment: Boolean(this.bestMoment && this.bestMoment.frames.length >= 4)
    };

    this.events.push({ type: 'match_end', winner: this.winner });
    this.broadcast(this.lastMatchEndPayload);
    this.broadcastLobbyState();
  }

  stepPhysics(dt, isCelebration) {
    // 1. Update boost pads & goal cheese walls
    if (this.goalWalls.blue > 0) this.goalWalls.blue = Math.max(0, this.goalWalls.blue - dt);
    if (this.goalWalls.red > 0) this.goalWalls.red = Math.max(0, this.goalWalls.red - dt);
    for (const pad of this.pads) {
      if (!pad.active) {
        pad.respawnTimer -= dt;
        if (pad.respawnTimer <= 0) {
          pad.active = true;
          pad.respawnTimer = 0;
        }
      }
    }

    // 1b. Update Center Mystery (?) Power-Up Box
    const entityList = Array.from(this.entities.values());
    const getScale = (ent) =>
      ent.powerupActive === 'giant'
        ? POWERUPS.giant.scale
        : ent.shrinkTimer > 0
          ? POWERUPS.shrink_curse.scale
          : 1.0;

    if (!isCelebration && this.settings.powerupsEnabled) {
      if (!this.powerupBox.active) {
        this.powerupBox.nextSpawnIn -= dt;
        if (this.powerupBox.nextSpawnIn <= 0) {
          this.powerupBox.active = true;
          this.powerupBox.nextSpawnIn = this.settings.powerupIntervalSec;
          this.events.push({ type: 'powerup_spawn', x: POWERUP_BOX.x, z: POWERUP_BOX.z });
        }
      } else {
        for (const p of entityList) {
          if (p.stunTimer > 0) continue;
          const pr = PLAYER.radius * getScale(p);
          const dx = p.x - POWERUP_BOX.x;
          const dz = p.z - POWERUP_BOX.z;
          if (p.y < 4.5 && dx * dx + dz * dz < (pr + POWERUP_BOX.radius) ** 2) {
            this.powerupBox.active = false;
            this.powerupBox.nextSpawnIn = this.settings.powerupIntervalSec;
            const pid = POWERUP_IDS[Math.floor(Math.random() * POWERUP_IDS.length)];
            p.powerupHeld = pid;
            this.events.push({
              type: 'powerup_pickup',
              id: p.id,
              name: p.name,
              team: p.team,
              powerup: pid,
              x: POWERUP_BOX.x,
              z: POWERUP_BOX.z
            });
            break;
          }
        }
      }
    }

    // 2. Step players & bots
    for (const p of entityList) {
      if (isCelebration && p.celebrationType) {
        p.celebrationTime = (p.celebrationTime || 0) + dt;
        continue;
      }

      // Tick power-up, stun & shrink timers
      if (p.powerupTimer > 0) {
        p.powerupTimer = Math.max(0, p.powerupTimer - dt);
        if (p.powerupTimer <= 0) {
          p.powerupActive = null;
        }
      }
      if (p.stunTimer > 0) {
        p.stunTimer = Math.max(0, p.stunTimer - dt);
      }
      if (p.shrinkTimer > 0) {
        p.shrinkTimer = Math.max(0, p.shrinkTimer - dt);
      }

      // Bot auto-activation of held power-ups
      if (p.isBot && !isCelebration && p.powerupHeld && p.stunTimer <= 0) {
        if (p.powerupHeld === 'giant' || p.powerupHeld === 'shrink_curse' || p.powerupHeld === 'butter_turbo') {
          this.activatePowerup(p);
        } else if (p.powerupHeld === 'flame_shot') {
          if (Math.hypot(this.ball.x - p.x, this.ball.z - p.z) < 22) {
            this.activatePowerup(p);
          }
        } else if (p.powerupHeld === 'stun_dash') {
          if (Math.hypot(this.ball.x - p.x, this.ball.z - p.z) < 18) {
            this.activatePowerup(p);
          }
        } else if (p.powerupHeld === 'magnet') {
          if (Math.hypot(this.ball.x - p.x, this.ball.z - p.z) < POWERUPS.magnet.radius) {
            this.activatePowerup(p);
          }
        } else if (p.powerupHeld === 'cheese_freeze') {
          const towardOwn = p.team === 'blue' ? this.ball.vz < -12 : this.ball.vz > 12;
          if (towardOwn || Math.hypot(this.ball.x - p.x, this.ball.z - p.z) < 22) {
            this.activatePowerup(p);
          }
        } else if (p.powerupHeld === 'cheese_wall') {
          const inOwnHalf = p.team === 'blue' ? this.ball.z < -8 : this.ball.z > 8;
          if (inOwnHalf) this.activatePowerup(p);
        }
      }

      const isStunned = p.stunTimer > 0;
      let input;
      if (isStunned) {
        input = { moveX: 0, moveZ: 0, sprint: false, jumpSeq: p.lastJumpSeq };
      } else if (p.isBot) {
        input = isCelebration
          ? { moveX: 0, moveZ: 0, sprint: false, jumpSeq: p.botJumpSeq }
          : this.computeBotInput(p, dt);
      } else {
        const client = this.clients.get(p.id);
        input = client ? client.input : { moveX: 0, moveZ: 0, sprint: false, jumpSeq: p.lastJumpSeq };
      }

      let moveX = Number(input.moveX) || 0;
      let moveZ = Number(input.moveZ) || 0;
      const mag = Math.hypot(moveX, moveZ);
      if (mag > 1) {
        moveX /= mag;
        moveZ /= mag;
      }
      const clampedMag = Math.min(1, mag);

      // Edge-triggered jumpSeq -> jump buffer
      if ((Number(input.jumpSeq) || 0) > p.lastJumpSeq) {
        p.lastJumpSeq = Number(input.jumpSeq);
        p.jumpBufferTimer = PLAYER.jumpBufferTime;
      } else if (p.jumpBufferTimer > 0) {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (p.wallResetCooldown > 0) {
        p.wallResetCooldown = Math.max(0, p.wallResetCooldown - dt);
      }

      // Coyote timer & wall-launch air-dash availability
      if (p.grounded) {
        p.coyoteTimer = PLAYER.coyoteTime;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        if (!p.usedAirDash && p.y > 0.35) {
          p.canAirDash = true;
        }
      }

      // 1st Space: Ground Jump
      if (p.jumpBufferTimer > 0 && (p.grounded || p.coyoteTimer > 0) && p.y < 1.2) {
        p.vy = PLAYER.jumpVelocity;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.canAirDash = true;
        p.usedAirDash = false;
        this.events.push({ type: 'jump', id: p.id, x: p.x, y: p.y, z: p.z });
      }
      // 2nd Space (or Space after launching up off curved wall): Directional Air-Dash!
      else if (p.jumpBufferTimer > 0 && p.canAirDash && (!p.grounded || p.y >= 1.2)) {
        p.canAirDash = false;
        p.usedAirDash = true;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;

        let dx;
        let dz;
        if (clampedMag > 0.1) {
          dx = moveX / clampedMag;
          dz = moveZ / clampedMag;
        } else {
          dx = Math.sin(p.yaw);
          dz = Math.cos(p.yaw);
        }

        p.vx = dx * PLAYER.airDashSpeed;
        p.vz = dz * PLAYER.airDashSpeed;
        p.vy = Math.max(p.vy * 0.35 + 6.5, PLAYER.airDashUpVelocity);
        p.dashTimer = PLAYER.airDashDuration;
        p.dashDirX = dx;
        p.dashDirZ = dz;
        p.yaw = Math.atan2(dx, dz);

        this.events.push({
          type: 'air_dash',
          id: p.id,
          x: p.x,
          y: p.y + 1.0,
          z: p.z,
          dx,
          dz
        });
      }

      // Sprint (Shift) + Butter Turbo infinite stamina!
      const isTurbo = p.powerupActive === 'butter_turbo';
      const wantsSprint = Boolean(input.sprint) && clampedMag > 0.05;
      if (isTurbo) {
        p.stamina = PLAYER.maxStamina;
        p.sprinting = wantsSprint || clampedMag > 0.05;
      } else if (wantsSprint && (p.sprinting ? p.stamina > 0 : p.stamina >= PLAYER.staminaMinToStart)) {
        p.sprinting = true;
        p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
        p.staminaRegenWait = PLAYER.staminaRegenDelay;
        if (p.stamina <= 0) p.sprinting = false;
      } else {
        p.sprinting = false;
        if (p.staminaRegenWait > 0) {
          p.staminaRegenWait = Math.max(0, p.staminaRegenWait - dt);
        } else if (p.stamina < PLAYER.maxStamina) {
          p.stamina = Math.min(PLAYER.maxStamina, p.stamina + PLAYER.staminaRegen * dt);
        }
      }

      // Horizontal movement (Buttery sliding & carving on melted butter!)
      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        const drag = Math.pow(0.985, dt * 60);
        p.vx *= drag;
        p.vz *= drag;
        p.sliding = false;
      } else {
        const turboMult = isTurbo ? POWERUPS.butter_turbo.speedMult : 1.0;
        const targetSpeed = (p.sprinting ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * turboMult;
        const speedXZ = Math.hypot(p.vx, p.vz);

        if (p.grounded) {
          if (clampedMag > 0.05) {
            const targetVx = moveX * targetSpeed;
            const targetVz = moveZ * targetSpeed;
            let accel = (p.sprinting ? PLAYER.sprintAccel : PLAYER.groundAccel) * (isTurbo ? 1.35 : 1.0);
            const velDotMove = speedXZ > 0.5 ? (p.vx * moveX + p.vz * moveZ) / (speedXZ * clampedMag) : 1;
            if (velDotMove < 0) accel *= 1.35;

            const maxDelta = accel * dt;
            const dvx = targetVx - p.vx;
            const dvz = targetVz - p.vz;
            const dvLen = Math.hypot(dvx, dvz);
            if (dvLen <= maxDelta) {
              p.vx = targetVx;
              p.vz = targetVz;
            } else if (dvLen > 0) {
              p.vx += (dvx / dvLen) * maxDelta;
              p.vz += (dvz / dvLen) * maxDelta;
            }

            p.sliding = speedXZ > 7 && velDotMove < 0.88;
          } else {
            const glide = Math.pow(PLAYER.butterCoastDrag, dt * 60);
            p.vx *= glide;
            p.vz *= glide;
            if (Math.hypot(p.vx, p.vz) < 0.15) {
              p.vx = 0;
              p.vz = 0;
            }
            p.sliding = speedXZ > 7;
          }
        } else {
          const targetVx = moveX * targetSpeed;
          const targetVz = moveZ * targetSpeed;
          const maxDelta = PLAYER.airAccel * dt;
          const dvx = targetVx - p.vx;
          const dvz = targetVz - p.vz;
          const dvLen = Math.hypot(dvx, dvz);
          if (dvLen <= maxDelta) {
            p.vx = targetVx;
            p.vz = targetVz;
          } else if (dvLen > 0) {
            p.vx += (dvx / dvLen) * maxDelta;
            p.vz += (dvz / dvLen) * maxDelta;
          }
          p.sliding = false;
        }

        if (clampedMag > 0.08) {
          const desiredYaw = Math.atan2(moveX, moveZ);
          p.yaw = lerpAngle(p.yaw, desiredYaw, p.grounded ? 12 * dt : 7 * dt);
        }
      }

      // Gravity & integrate
      p.vy -= PLAYER.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      // Ground check
      if (p.y <= 0) {
        p.y = 0;
        if (p.vy < 0) p.vy = 0;
        p.grounded = true;
        p.canAirDash = false;
        p.usedAirDash = false;
      } else {
        p.grounded = false;
      }

      // Scaled hitbox (Giant Toast or Shrunk Curse!)
      const pScale = getScale(p);
      const pRadius = PLAYER.radius * pScale;
      const pHeight = PLAYER.height * pScale;

      // Ceiling
      if (p.y + pHeight > this.arena.height) {
        p.y = this.arena.height - pHeight;
        if (p.vy > 0) p.vy = 0;
      }

      // Arena walls & beveled corners
      this.resolveArenaBounds(p, pRadius, pHeight, 0.25, false);

      // Boost pad pickup
      for (const pad of this.pads) {
        if (!pad.active) continue;
        const dx = p.x - pad.x;
        const dz = p.z - pad.z;
        if (p.y < 2.2 + (pHeight - PLAYER.height) * 0.3 && dx * dx + dz * dz < (pRadius + BOOST_PADS.radius) ** 2) {
          pad.active = false;
          pad.respawnTimer = BOOST_PADS.respawnTime;
          p.stamina = Math.min(PLAYER.maxStamina, p.stamina + BOOST_PADS.staminaRestore);
          this.events.push({ type: 'boost_pickup', id: p.id, padId: pad.id, x: pad.x, z: pad.z });
        }
      }
    }

    // 3. Player-vs-Player bumps + Giant/Shrunk mass!
    for (let i = 0; i < entityList.length; i++) {
      for (let j = i + 1; j < entityList.length; j++) {
        const a = entityList[i];
        const b = entityList[j];
        const sA = getScale(a);
        const sB = getScale(b);
        const rA = PLAYER.radius * sA;
        const hA = PLAYER.height * sA;
        const rB = PLAYER.radius * sB;
        const hB = PLAYER.height * sB;

        const dy = Math.abs(a.y - b.y);
        if (dy > Math.max(hA, hB) * 0.95) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const bodyDist = rA + rB;

        if (dist > 0.001 && dist < bodyDist) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (bodyDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;

          const rvx = b.vx - a.vx;
          const rvz = b.vz - a.vz;
          const relNormal = rvx * nx + rvz * nz;
          if (relNormal < 0) {
            const impulse = -relNormal * 0.75;
            const aDashBonus = a.dashTimer > 0 ? 10 : 0;
            const bDashBonus = b.dashTimer > 0 ? 10 : 0;
            const aMass = a.powerupActive === 'giant' ? 1.55 : a.shrinkTimer > 0 ? 0.65 : 1.0;
            const bMass = b.powerupActive === 'giant' ? 1.55 : b.shrinkTimer > 0 ? 0.65 : 1.0;
            a.vx -= nx * ((impulse + bDashBonus) * (bMass / aMass));
            a.vz -= nz * ((impulse + bDashBonus) * (bMass / aMass));
            b.vx += nx * ((impulse + aDashBonus) * (aMass / bMass));
            b.vz += nz * ((impulse + aDashBonus) * (aMass / bMass));
          }
        }
      }
    }

    // 4. Step Kaşar Cheese Ball (+ Magnet pull, Flame Shot timer & Freeze Ball!)
    const ball = this.ball;
    if (ball.fireTimer > 0) {
      ball.fireTimer = Math.max(0, ball.fireTimer - dt);
    }
    if (ball.freezeTimer > 0) {
      ball.freezeTimer = Math.max(0, ball.freezeTimer - dt);
      if (ball.freezeTimer <= 0) {
        ball.freezeTeam = null;
      } else {
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
      }
    }
    if (ball.freezeTimer <= 0) {
      if (!isCelebration) {
        for (const p of entityList) {
          if (p.powerupActive !== 'magnet' || p.stunTimer > 0) continue;
          const tx = p.x + Math.sin(p.yaw) * 1.4;
          const ty = p.y + 1.8;
          const tz = p.z + Math.cos(p.yaw) * 1.4;
          const dx = tx - ball.x;
          const dy = ty - ball.y;
          const dz = tz - ball.z;
          const dist = Math.hypot(dx, dy, dz);
          if (dist > 0.5 && dist < POWERUPS.magnet.radius) {
            const falloff = 0.45 + 0.55 * (1 - dist / POWERUPS.magnet.radius);
            const pull = POWERUPS.magnet.pullAccel * falloff * dt;
            ball.vx += (dx / dist) * pull;
            ball.vy += (dy / dist) * pull * 0.42;
            ball.vz += (dz / dist) * pull;
            const spd = Math.hypot(ball.vx, ball.vy, ball.vz);
            if (spd > BALL.maxSpeed) {
              const sc = BALL.maxSpeed / spd;
              ball.vx *= sc;
              ball.vy *= sc;
              ball.vz *= sc;
            }
          }
        }
      }
      ball.vy -= BALL.gravity * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;

      if (ball.y <= BALL.radius) {
        ball.y = BALL.radius;
        if (ball.vy < -5.5) {
          this.events.push({ type: 'ball_bounce', x: ball.x, z: ball.z, intensity: Math.min(1, Math.abs(ball.vy) / 18) });
        }
        if (ball.vy < -BALL.bounceStopVy) {
          ball.vy = -ball.vy * BALL.groundBounce;
        } else {
          ball.vy = 0;
        }
        const gDrag = Math.pow(BALL.groundDrag, dt * 60);
        ball.vx *= gDrag;
        ball.vz *= gDrag;

        const hSpeed = Math.hypot(ball.vx, ball.vz);
        if (hSpeed > 0) {
          const nextSpeed = Math.max(0, hSpeed - BALL.rollingDecel * dt);
          if (nextSpeed < BALL.stopSpeed) {
            ball.vx = 0;
            ball.vz = 0;
          } else {
            const ratio = nextSpeed / hSpeed;
            ball.vx *= ratio;
            ball.vz *= ratio;
          }
        }
      } else {
        const aDrag = Math.pow(BALL.airDrag, dt * 60);
        ball.vx *= aDrag;
        ball.vz *= aDrag;
      }

      if (ball.y > this.arena.height - BALL.radius) {
        ball.y = this.arena.height - BALL.radius;
        if (ball.vy > 0) ball.vy = -ball.vy * BALL.wallBounce;
      }

      this.resolveArenaBounds(ball, BALL.radius, BALL.radius * 2, BALL.wallBounce, true);
    }

    // 5. Player-vs-Ball collisions (Giant Toast, Flame Shot, Shrink Curse + Shot/Save stats!)
    if (!isCelebration) {
      const nowMs = Date.now();
      for (const p of entityList) {
        const isGiant = p.powerupActive === 'giant';
        const isFlame = p.powerupActive === 'flame_shot';
        const isShrunk = p.shrinkTimer > 0;
        const pScale = getScale(p);
        const pRadius = PLAYER.radius * pScale;
        const pHeight = PLAYER.height * pScale;
        const pcx = p.x;
        const pcy = p.y + pHeight * 0.5;
        const pcz = p.z;

        const dx = ball.x - pcx;
        const dy = ball.y - pcy;
        const dz = ball.z - pcz;
        const dist = Math.hypot(dx, dy, dz);
        const minDist = pRadius + BALL.radius;

        if (dist > 0.001 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;
          const overlap = minDist - dist;

          // Frozen ball interaction: caster's team shatters ice for free shot; enemies chip away at freeze!
          if (ball.freezeTimer > 0) {
            if (p.team === ball.freezeTeam) {
              ball.freezeTimer = 0;
              ball.freezeTeam = null;
              this.events.push({ type: 'ball_unfreeze', x: ball.x, y: ball.y, z: ball.z });
            } else {
              ball.freezeTimer = Math.max(0, ball.freezeTimer - 0.85);
              p.x -= nx * overlap;
              p.z -= nz * overlap;
              p.vx = -nx * 8;
              p.vz = -nz * 8;
              this.events.push({ type: 'ball_hit', id: p.id, x: ball.x, y: ball.y, z: ball.z, intensity: 0.35 });
              continue;
            }
          }

          ball.x += nx * overlap;
          ball.y = Math.max(BALL.radius, ball.y + ny * overlap);
          ball.z += nz * overlap;

          const prevBallVx = ball.vx;
          const prevBallVz = ball.vz;

          const playerSpeed = Math.hypot(p.vx, p.vy, p.vz);
          const isPowerDash = p.dashTimer > 0;
          const powerMult = isFlame
            ? POWERUPS.flame_shot.kickMult
            : isGiant
              ? POWERUPS.giant.kickMult
              : isShrunk
                ? POWERUPS.shrink_curse.kickMult
                : 1.0;
          const multiplier = (isPowerDash ? 1.48 : p.sprinting ? 1.22 : 1.0) * powerMult;

          const baseKick = Math.max(isFlame ? 18 : 10.5, playerSpeed * 1.12) * multiplier;
          const relVx = ball.vx - p.vx;
          const relVy = ball.vy - p.vy;
          const relVz = ball.vz - p.vz;
          const approach = relVx * nx + relVy * ny + relVz * nz;

          if (approach < 4) {
            const kickX = nx * baseKick + p.vx * 0.42;
            const kickZ = nz * baseKick + p.vz * 0.42;
            let kickY = Math.max(ny * baseKick * 0.55, isFlame ? 6.5 : isPowerDash ? 8.0 : 2.2);
            if (!p.grounded) kickY += 2.2;

            ball.vx = kickX;
            ball.vy = Math.min(isFlame ? 28 : 24, kickY);
            ball.vz = kickZ;

            const maxSpd = isFlame ? POWERUPS.flame_shot.maxBallSpeed : BALL.maxSpeed;
            const bSpeed = Math.hypot(ball.vx, ball.vy, ball.vz);
            if (bSpeed > maxSpd) {
              const scale = maxSpd / bSpeed;
              ball.vx *= scale;
              ball.vy *= scale;
              ball.vz *= scale;
            }

            if (isFlame) {
              p.powerupActive = null;
              p.powerupTimer = 0;
              ball.fireTimer = POWERUPS.flame_shot.fireDuration || 2.4;
              this.events.push({
                type: 'flame_shot',
                id: p.id,
                name: p.name,
                team: p.team,
                x: ball.x,
                y: ball.y,
                z: ball.z
              });
            }

            // NEW Şok Dashi: hitting the ball unleashes an Electric AoE Shockwave around the ball!
            if (p.powerupActive === 'stun_dash') {
              p.powerupActive = null;
              p.powerupTimer = 0;
              const shockR = POWERUPS.stun_dash.shockRadius || 18.0;
              this.events.push({
                type: 'ball_shockwave',
                id: p.id,
                name: p.name,
                team: p.team,
                x: ball.x,
                y: ball.y,
                z: ball.z,
                radius: shockR
              });
              for (const other of entityList) {
                if (other.team === p.team) continue;
                const sdx = other.x - ball.x;
                const sdz = other.z - ball.z;
                const sDist = Math.hypot(sdx, sdz);
                if (sDist <= shockR && Math.abs(other.y - ball.y) < 12) {
                  other.stunTimer = POWERUPS.stun_dash.stunDuration;
                  const snx = sDist > 0.01 ? sdx / sDist : 1;
                  const snz = sDist > 0.01 ? sdz / sDist : 0;
                  other.vx += snx * 18;
                  other.vz += snz * 18;
                  other.vy = Math.max(other.vy, 6.5);
                  other.grounded = false;
                  p.stuns = (p.stuns || 0) + 1;
                  this.statsVersion++;
                  this.events.push({
                    type: 'player_stunned',
                    id: other.id,
                    byId: p.id,
                    name: other.name,
                    byName: p.name,
                    x: other.x,
                    y: other.y + 1.2,
                    z: other.z
                  });
                }
              }
            }

            // Assist chain tracking
            if (ball.lastTouchedBy && ball.lastTouchedBy !== p.id) {
              ball.prevTouchedBy = ball.lastTouchedBy;
              ball.prevTouchedTeam = ball.lastTouchedTeam;
              ball.prevTouchedAt = ball.lastTouchedAt || nowMs;
            }
            ball.lastTouchedBy = p.id;
            ball.lastTouchedName = p.name;
            ball.lastTouchedTeam = p.team;
            ball.lastTouchedAt = nowMs;
            p.touches++;

            // Save & Shot / Shot-on-Target stats (debounced 900ms per player)
            const ownGoalZ = p.team === 'blue' ? -this.arena.halfLength : this.arena.halfLength;
            const oppGoalZ = -ownGoalZ;
            const towardOwnBefore = p.team === 'blue' ? -prevBallVz : prevBallVz;
            const distToOwnGoal = Math.abs(ball.z - ownGoalZ);

            if (
              nowMs - (p.lastShotAt || 0) > 900 &&
              towardOwnBefore > 13 &&
              distToOwnGoal < 24 &&
              Math.abs(ball.x) < this.arena.goalHalfWidth + 6
            ) {
              const towardOwnAfter = p.team === 'blue' ? -ball.vz : ball.vz;
              if (towardOwnAfter < 4) {
                p.saves = (p.saves || 0) + 1;
                p.lastShotAt = nowMs;
                this.statsVersion++;
              }
            }

            const towardOpp = p.team === 'blue' ? ball.vz : -ball.vz;
            if (nowMs - (p.lastShotAt || 0) > 900 && towardOpp > 16) {
              const timeToGoal = Math.abs(oppGoalZ - ball.z) / towardOpp;
              if (timeToGoal < 3.6) {
                const projX = Math.abs(ball.x + ball.vx * timeToGoal);
                if (projX < this.arena.goalHalfWidth + 8.5) {
                  p.shots = (p.shots || 0) + 1;
                  if (projX < this.arena.goalHalfWidth + 1.5) {
                    p.shotsOnTarget = (p.shotsOnTarget || 0) + 1;
                  }
                  p.lastShotAt = nowMs;
                  this.statsVersion++;
                }
              }
            }

            this.events.push({
              type: isFlame || isPowerDash ? 'power_hit' : 'ball_hit',
              id: p.id,
              x: ball.x,
              y: ball.y,
              z: ball.z,
              intensity: Math.min(1, bSpeed / 38)
            });
          }
        }
      }
    }
  }

  resolveArenaBounds(body, radius, height, bounce, isBall) {
    const hw = this.arena.halfWidth;
    const hl = this.arena.halfLength;
    const cr = this.arena.cornerRadius;
    const gw = this.arena.goalHalfWidth;
    const gh = this.arena.goalHeight;
    const gd = this.arena.goalDepth;
    const rBot = this.arena.wallCurveBottom;
    const rTop = this.arena.wallCurveTop;

    const bodyBottom = isBall ? body.y - radius : body.y;
    const bodyTop = isBall ? body.y + radius : body.y + height;
    const centerY = isBall ? body.y : body.y + radius;

    // 1. Goal mouth cavity exemption
    const inGoalMouthX = Math.abs(body.x) < gw - radius * 0.4;
    const inGoalMouthY = bodyBottom < gh && bodyTop <= gh + 0.5;
    const nearEndWall = Math.abs(body.z) > hl - rBot - 1.5;

    if (inGoalMouthX && inGoalMouthY && nearEndWall) {
      // Kaşar Duvarı (Goal Cheese Wall) blocks incoming ball at the goal line!
      if (isBall) {
        if (body.z < -(hl - radius - 0.5) && this.goalWalls.blue > 0) {
          body.z = -(hl - radius - 0.5);
          body.vz = Math.max(16, Math.abs(body.vz) * 1.15);
          this.events.push({ type: 'goal_wall_block', team: 'blue', x: body.x, y: body.y, z: body.z });
          return;
        }
        if (body.z > hl - radius - 0.5 && this.goalWalls.red > 0) {
          body.z = hl - radius - 0.5;
          body.vz = -Math.max(16, Math.abs(body.vz) * 1.15);
          this.events.push({ type: 'goal_wall_block', team: 'red', x: body.x, y: body.y, z: body.z });
          return;
        }
      }
      const signZ = body.z >= 0 ? 1 : -1;
      const maxZ = hl + gd - radius;
      if (Math.abs(body.z) > maxZ) {
        body.z = signZ * maxZ;
        if (body.vz * signZ > 0) body.vz = -body.vz * bounce;
      }
      if (Math.abs(body.x) > gw - radius) {
        const sx = body.x >= 0 ? 1 : -1;
        body.x = sx * (gw - radius);
        if (body.vx * sx > 0) body.vx = -body.vx * bounce;
      }
      if (isBall && body.y > gh - radius) {
        body.y = gh - radius;
        if (body.vy > 0) body.vy = -body.vy * bounce;
      }
      return;
    }

    // 2. Goalpost clang check
    if (isBall && Math.abs(body.z) > hl - radius * 1.1) {
      const nearPost = Math.abs(Math.abs(body.x) - gw) < radius * 1.35 && bodyBottom < gh + radius;
      if (nearPost && Math.abs(body.vz) > 8) {
        this.events.push({ type: 'post_clang', x: body.x, y: body.y, z: body.z });
      }
    }

    // 3. Exact Rounded-Rectangle XZ Signed Distance & Outward Normal
    const innerW = hw - cr;
    const innerL = hl - cr;
    const sx = body.x >= 0 ? 1 : -1;
    const sz = body.z >= 0 ? 1 : -1;
    const qx = Math.abs(body.x) - innerW;
    const qz = Math.abs(body.z) - innerL;

    let distFromWall;
    let wnx = 0;
    let wnz = 0;

    if (qx > 0 && qz > 0) {
      const d = Math.hypot(qx, qz) || 0.0001;
      distFromWall = cr - d;
      wnx = (sx * qx) / d;
      wnz = (sz * qz) / d;
    } else if (qx >= qz) {
      distFromWall = hw - Math.abs(body.x);
      wnx = sx;
      wnz = 0;
    } else {
      distFromWall = hl - Math.abs(body.z);
      wnx = 0;
      wnz = sz;
    }

    // 4. Outer perimeter hard safety clamp
    if (distFromWall < radius) {
      const push = radius - distFromWall;
      body.x -= wnx * push;
      body.z -= wnz * push;
      const vn = body.vx * wnx + body.vz * wnz;
      if (vn > 0) {
        body.vx -= (1 + bounce) * vn * wnx;
        body.vz -= (1 + bounce) * vn * wnz;
      }
      if (!isBall && body.y > 0.45 && (body.wallResetCooldown || 0) <= 0) {
        body.usedAirDash = false;
        body.canAirDash = true;
        body.wallResetCooldown = 0.25;
      }
      distFromWall = radius;
    }

    // 5. Lower Bombeli Banked Curve
    if (distFromWall < rBot && centerY < rBot) {
      const du = distFromWall - rBot;
      const dy = centerY - rBot;
      const d = Math.hypot(du, dy);
      const maxD = rBot - radius;
      if (d > maxD && d > 0.0001) {
        const nu = -du / d;
        const ny = -dy / d;
        const nx = -wnx * nu;
        const nz = -wnz * nu;
        const pen = d - maxD;

        body.x += nx * pen;
        body.y += ny * pen;
        body.z += nz * pen;

        const vn = body.vx * nx + body.vy * ny + body.vz * nz;
        if (vn < 0) {
          const effBounce = isBall ? bounce : 0.12;
          body.vx -= (1 + effBounce) * vn * nx;
          body.vy -= (1 + effBounce) * vn * ny;
          body.vz -= (1 + effBounce) * vn * nz;
        }
        if (!isBall) {
          if (ny > 0.4) {
            body.grounded = true;
            body.usedAirDash = false;
          }
          if (body.y > 0.45 && (body.wallResetCooldown || 0) <= 0) {
            body.usedAirDash = false;
            body.canAirDash = true;
            body.wallResetCooldown = 0.25;
          }
        }
      }
    }

    // 6. Upper Bombeli Glass Dome Curve
    const domeCenterY = this.arena.height - rTop;
    if (distFromWall < rTop && centerY > domeCenterY) {
      const du = distFromWall - rTop;
      const dy = centerY - domeCenterY;
      const d = Math.hypot(du, dy);
      const maxD = rTop - radius;
      if (d > maxD && d > 0.0001) {
        const nu = -du / d;
        const ny = -dy / d;
        const nx = -wnx * nu;
        const nz = -wnz * nu;
        const pen = d - maxD;

        body.x += nx * pen;
        body.y += ny * pen;
        body.z += nz * pen;

        const vn = body.vx * nx + body.vy * ny + body.vz * nz;
        if (vn < 0) {
          const effBounce = isBall ? bounce : 0.2;
          body.vx -= (1 + effBounce) * vn * nx;
          body.vy -= (1 + effBounce) * vn * ny;
          body.vz -= (1 + effBounce) * vn * nz;
        }
      }
    }
  }

  checkGoal() {
    const ball = this.ball;
    const threshold = this.arena.halfLength + BALL.radius * 0.35;
    if (Math.abs(ball.z) <= threshold) return;
    if (Math.abs(ball.x) > this.arena.goalHalfWidth || ball.y > this.arena.goalHeight) return;

    const scoringTeam = ball.z > 0 ? 'blue' : 'red';
    this.scores[scoringTeam]++;

    const isOwnGoal = ball.lastTouchedTeam && ball.lastTouchedTeam !== scoringTeam;
    if (ball.lastTouchedBy && !isOwnGoal) {
      const scorer = this.entities.get(ball.lastTouchedBy);
      if (scorer) {
        scorer.goals++;
        scorer.goalStreak = (scorer.goalStreak || 0) + 1;
        scorer.onFire = scorer.goalStreak >= 2;
        if (!scorer.isBot) {
          recordLeaderboardGoal(scorer.name);
        }
      }
      if (
        ball.prevTouchedBy &&
        ball.prevTouchedBy !== ball.lastTouchedBy &&
        ball.prevTouchedTeam === scoringTeam &&
        Date.now() - (ball.prevTouchedAt || 0) < 6500
      ) {
        const assister = this.entities.get(ball.prevTouchedBy);
        if (assister) assister.assists = (assister.assists || 0) + 1;
      }
    }
    // Conceding team loses their On-Fire streak
    for (const ent of this.entities.values()) {
      if (ent.team !== scoringTeam) {
        ent.goalStreak = 0;
        ent.onFire = false;
      }
    }
    this.statsVersion++;

    const speedUnits = Math.hypot(ball.vx, ball.vy, ball.vz);
    const speedKmh = Math.round(speedUnits * 3.1);

    const scorerEntity = ball.lastTouchedBy ? this.entities.get(ball.lastTouchedBy) : null;
    const anthemId = scorerEntity ? scorerEntity.goalAnthem : 'askin_olayim';
    const anthemObj = getGoalAnthems().find((a) => a.id === anthemId);
    const goalAnthem = anthemObj && anthemObj.url
      ? { id: anthemObj.id, name: anthemObj.name, url: anthemObj.url }
      : null;

    const celebPool = ['siuu', 'halay', 'takla'];
    const rawCeleb = scorerEntity ? scorerEntity.goalCelebration : 'siuu';
    const chosenCeleb = rawCeleb === 'random'
      ? celebPool[Math.floor(Math.random() * celebPool.length)]
      : (celebPool.includes(rawCeleb) ? rawCeleb : 'siuu');
    const celebObj = GOAL_CELEBRATIONS.find((c) => c.id === chosenCeleb) || GOAL_CELEBRATIONS[0];
    const celebration = scorerEntity
      ? { scorerId: scorerEntity.id, type: chosenCeleb, name: celebObj.name }
      : null;

    this.lastGoalInfo = {
      goalId: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      scoringTeam,
      scorerId: ball.lastTouchedBy || null,
      scorerName: ball.lastTouchedName || (scoringTeam === 'blue' ? 'Mavi Takım' : 'Kırmızı Takım'),
      isOwnGoal: Boolean(isOwnGoal),
      isFlameShot: ball.fireTimer > 0,
      speedKmh,
      goalAnthem,
      celebration,
      goalPos: { x: ball.x, y: ball.y, z: ball.z }
    };

    this.replayGoalFrameIndex = this.replayBuffer.length;

    if (scorerEntity) {
      scorerEntity.vx = 0;
      scorerEntity.vy = 0;
      scorerEntity.vz = 0;
      scorerEntity.y = 0;
      scorerEntity.grounded = true;
      scorerEntity.x = Math.max(-this.arena.halfWidth + 8, Math.min(this.arena.halfWidth - 8, scorerEntity.x));
      scorerEntity.z = Math.max(-this.arena.halfLength + 9, Math.min(this.arena.halfLength - 9, scorerEntity.z));
      scorerEntity.yaw = Math.atan2(-scorerEntity.x, -scorerEntity.z);
      scorerEntity.celebrationType = chosenCeleb;
      scorerEntity.celebrationTime = 0;
    }

    for (const p of this.entities.values()) {
      if (scorerEntity && p.id === scorerEntity.id) continue;
      const dx = p.x - ball.x;
      const dy = p.y + 1 - ball.y;
      const dz = p.z - ball.z;
      const dist = Math.max(2, Math.hypot(dx, dy, dz));
      const blast = Math.max(0, 32 - dist * 0.7);
      p.vx += (dx / dist) * blast;
      p.vy += Math.max(6, blast * 0.45);
      p.vz += (dz / dist) * blast;
      p.grounded = false;
    }

    this.phase = 'goal_celebration';
    this.phaseTimer = 2.6;
    this.events.push({
      type: 'goal',
      ...this.lastGoalInfo,
      x: ball.x,
      y: ball.y,
      z: ball.z
    });
  }

  broadcastSnapshot() {
    if (this.phase === 'lobby' || this.phase === 'match_end') return;

    if ((this.phase === 'goal_replay' || this.phase === 'best_moment') && this.replayFrames.length > 0) {
      const idx = Math.min(this.replayFrames.length - 1, Math.max(0, Math.floor(this.replayCursor)));
      const frame = this.replayFrames[idx];
      const distToGoalFrame = this.replayCursor - this.replayGoalFrameIndex;
      const slowMo = distToGoalFrame >= -18 && distToGoalFrame <= 14;
      const isBestMoment = this.phase === 'best_moment';
      const activeGoalInfo = isBestMoment ? this.bestMoment?.goalInfo : this.lastGoalInfo;

      const payload = {
        type: 'state',
        phase: this.phase,
        paused: Boolean(this.paused),
        timer: Math.round(this.timer * 10) / 10,
        phaseTimer: 0,
        overtime: this.overtime,
        scores: this.scores,
        ball: frame.ball,
        players: frame.players,
        pads: this.pads.map((pad) => (pad.active ? 1 : 0)),
        arenaConfig: { mapSize: this.settings.mapSize, goalSize: this.settings.goalSize },
        replay: {
          progress: Math.min(1, this.replayCursor / Math.max(1, this.replayFrames.length - 1)),
          slowMo,
          isBestMoment,
          scorerId: activeGoalInfo?.scorerId || null,
          goalInfo: activeGoalInfo,
          goalPos: activeGoalInfo?.goalPos || { x: 0, y: 3, z: 0 },
          skipCount: this.skipVotes.size,
          skipRequired: this.getRequiredSkipVotes(),
          skippedIds: Array.from(this.skipVotes)
        },
        events: this.events
      };

      this.broadcastStateWithRoster(payload);
      this.events = [];
      return;
    }

    const players = [];
    for (const p of this.entities.values()) {
      players.push(this.packEntity(p));
    }

    const payload = {
      type: 'state',
      phase: this.phase,
      paused: Boolean(this.paused),
      timer: Math.round(this.timer * 10) / 10,
      phaseTimer: Math.round(this.phaseTimer * 10) / 10,
      overtime: this.overtime,
      scores: this.scores,
      ball: {
        x: Math.round(this.ball.x * 100) / 100,
        y: Math.round(this.ball.y * 100) / 100,
        z: Math.round(this.ball.z * 100) / 100,
        vx: Math.round(this.ball.vx * 100) / 100,
        vy: Math.round(this.ball.vy * 100) / 100,
        vz: Math.round(this.ball.vz * 100) / 100,
        ...(this.ball.fireTimer > 0 ? { fire: 1 } : {}),
        ...(this.ball.freezeTimer > 0 ? { frozen: 1 } : {})
      },
      players,
      pads: this.pads.map((pad) => (pad.active ? 1 : 0)),
      pbox: this.settings.powerupsEnabled
        ? { a: this.powerupBox.active ? 1 : 0, t: this.powerupBox.active ? 0 : Math.max(0, Math.ceil(this.powerupBox.nextSpawnIn)) }
        : null,
      gw:
        this.goalWalls.blue > 0 || this.goalWalls.red > 0
          ? { b: Math.round(this.goalWalls.blue * 10) / 10, r: Math.round(this.goalWalls.red * 10) / 10 }
          : null,
      arenaConfig: { mapSize: this.settings.mapSize, goalSize: this.settings.goalSize },
      celebration: this.phase === 'goal_celebration' ? (this.lastGoalInfo?.celebration || null) : null,
      events: this.events
    };

    this.broadcastStateWithRoster(payload);
    this.events = [];
  }
}

// ---- WebSocket Handling ----
function getPublicLobbies() {
  const list = [];
  for (const room of rooms.values()) {
    if (!room.settings.isPublic) continue;
    const host = room.clients.get(room.hostId);
    list.push({
      code: room.code,
      hostName: host ? host.name : 'Host',
      playerCount: room.clients.size,
      phase: room.phase,
      botFill: room.settings.botFill
    });
  }
  return list;
}

wss.on('connection', (ws, req) => {
  const clientIp = getClientIp(req);
  if (clientIp && GLOBAL_BANNED_IPS.has(clientIp)) {
    sendJson(ws, { type: 'error', message: 'Sunucudan IP ban yedin! 🚫' });
    terminateSocketSafely(ws, 4003, 'ip_banned');
    return;
  }

  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  const client = {
    id: `p_${nextClientId++}`,
    ws,
    ip: clientIp,
    sessionId: null,
    replaced: false,
    lastRoomActionAt: 0,
    lastLobbyActionAt: 0,
    msgWindowStart: Date.now(),
    msgCountInWindow: 0,
    lastChatAt: 0,
    lastEmoteAt: 0,
    lastChatText: '',
    chatTimestamps: [],
    spamStrikes: 0,
    chatMutedUntil: 0,
    lastSpamNoticeAt: 0,
    name: 'KaşarlıTost',
    cosmetic: { bread: 'altin', topping: 'kasar' },
    goalAnthem: 'askin_olayim',
    goalCelebration: 'siuu',
    team: 'blue',
    roomCode: null,
    input: { moveX: 0, moveZ: 0, sprint: false, jumpSeq: 0 }
  };

  sendJson(ws, {
    type: 'welcome',
    id: client.id,
    lobbies: getPublicLobbies(),
    goalAnthems: getGoalAnthems(),
    leaderboard: getTopLeaderboard(10),
    leaderboardStorage: supabaseEnabled ? 'supabase' : 'local'
  });

  if (supabaseEnabled && leaderboardMap.size === 0) {
    syncLeaderboardFromSupabase(true);
  }

  ws.on('message', (raw) => {
    const nowPacket = Date.now();
    if (nowPacket - client.msgWindowStart >= 1000) {
      client.msgWindowStart = nowPacket;
      client.msgCountInWindow = 0;
    }
    client.msgCountInWindow++;
    if (client.msgCountInWindow > MAX_MESSAGES_PER_SEC) {
      sendJson(ws, { type: 'error', message: 'Aşırı paket spam tespit edildi, bağlantı kesildi. 🚫' });
      terminateSocketSafely(ws, 4008, 'rate_limit');
      return;
    }

    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    const leaveCurrentRoom = () => {
      if (client.roomCode) {
        const old = rooms.get(client.roomCode);
        if (old) old.removeClient(client.id);
      }
    };

    switch (msg.type) {
      case 'identify': {
        bindSession(client, msg.sessionId);
        break;
      }

      case 'list_lobbies': {
        sendJson(ws, { type: 'lobbies_list', lobbies: getPublicLobbies() });
        break;
      }

      case 'get_leaderboard': {
        if (supabaseEnabled) {
          syncLeaderboardFromSupabase(false).then(() => {
            sendJson(ws, {
              type: 'leaderboard_update',
              leaderboard: getTopLeaderboard(10),
              storage: 'supabase'
            });
          });
        } else {
          sendJson(ws, {
            type: 'leaderboard_update',
            leaderboard: getTopLeaderboard(10),
            storage: 'local'
          });
        }
        break;
      }

      case 'create_lobby': {
        const now = Date.now();
        if (now - client.lastRoomActionAt < 400) return;
        client.lastRoomActionAt = now;
        if (msg.sessionId) bindSession(client, msg.sessionId);
        if (rooms.size >= MAX_ROOMS) {
          sendJson(ws, { type: 'error', message: 'Sunucuda çok fazla aktif oda var, biraz sonra dene.' });
          return;
        }
        if (!canIpCreateRoom(client.ip)) {
          sendJson(ws, { type: 'error', message: 'Çok sık oda açıyorsun! 1 dakika içinde en fazla 4 oda açabilirsin. ⏳' });
          return;
        }
        leaveCurrentRoom();
        client.name = sanitizeName(msg.name);
        client.cosmetic = sanitizeCosmetic(msg.cosmetic);
        if (msg.goalAnthem) client.goalAnthem = sanitizeGoalAnthem(msg.goalAnthem);
        if (msg.goalCelebration) client.goalCelebration = sanitizeGoalCelebration(msg.goalCelebration);
        const code = generateRoomCode();
        const room = new Room(code, client, msg.settings || DEFAULT_SETTINGS);
        rooms.set(code, room);
        room.addClient(client, 'blue');
        room.addSystemChat(`${client.name} lobiyi kurdu!`);
        break;
      }

      case 'quick_solo': {
        const now = Date.now();
        if (now - client.lastRoomActionAt < 400) return;
        client.lastRoomActionAt = now;
        if (msg.sessionId) bindSession(client, msg.sessionId);
        if (rooms.size >= MAX_ROOMS) {
          sendJson(ws, { type: 'error', message: 'Sunucuda çok fazla aktif oda var, biraz sonra dene.' });
          return;
        }
        if (!canIpCreateRoom(client.ip)) {
          sendJson(ws, { type: 'error', message: 'Çok sık maç açıyorsun! 1 dakika içinde en fazla 4 oda açabilirsin. ⏳' });
          return;
        }
        leaveCurrentRoom();
        client.name = sanitizeName(msg.name);
        client.cosmetic = sanitizeCosmetic(msg.cosmetic);
        if (msg.goalAnthem) client.goalAnthem = sanitizeGoalAnthem(msg.goalAnthem);
        if (msg.goalCelebration) client.goalCelebration = sanitizeGoalCelebration(msg.goalCelebration);
        const code = generateRoomCode();
        const room = new Room(code, client, {
          ...DEFAULT_SETTINGS,
          botFill: '2v2',
          isPublic: false
        });
        rooms.set(code, room);
        room.addClient(client, 'blue');
        room.startMatch();
        break;
      }

      case 'join_lobby': {
        const now = Date.now();
        if (now - client.lastRoomActionAt < 400) return;
        client.lastRoomActionAt = now;
        if (msg.sessionId) bindSession(client, msg.sessionId);
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: `"${code}" kodlu lobi bulunamadı.` });
          return;
        }
        if (room.isClientBanned(client)) {
          sendJson(ws, { type: 'error', message: 'Bu odadan IP ban yediğin için katılamazsın! 🚫' });
          return;
        }
        if (room.clients.size >= MAX_PLAYERS_PER_ROOM && !room.clients.has(client.id)) {
          sendJson(ws, { type: 'error', message: `Bu oda dolu! (Maksimum ${MAX_PLAYERS_PER_ROOM} oyuncu)` });
          return;
        }
        leaveCurrentRoom();
        client.name = sanitizeName(msg.name);
        client.cosmetic = sanitizeCosmetic(msg.cosmetic);
        if (msg.goalAnthem) client.goalAnthem = sanitizeGoalAnthem(msg.goalAnthem);
        if (msg.goalCelebration) client.goalCelebration = sanitizeGoalCelebration(msg.goalCelebration);
        room.addClient(client, 'spectator');
        const isLiveMatch = room.phase !== 'lobby' && room.phase !== 'match_end';
        room.addSystemChat(`${client.name} odaya katıldı (İzleyici)!`);
        const host = room.clients.get(room.hostId);
        if (host && host.id !== client.id) {
          sendJson(host.ws, {
            type: 'host_notify',
            message: isLiveMatch
              ? `👀 ${client.name} odaya katıldı (İzleyici)! ESC ile takıma atayabilirsin.`
              : `👀 ${client.name} odaya katıldı (İzleyici)!`
          });
        }
        if (isLiveMatch) {
          sendJson(ws, { type: 'match_started' });
          sendJson(ws, {
            type: 'host_notify',
            message: '👀 Maç devam ediyor — İzleyici olarak katıldın. Lobi lideri seni takıma atayınca oyuna gireceksin!'
          });
        }
        break;
      }

      case 'leave_lobby': {
        leaveCurrentRoom();
        sendJson(ws, { type: 'left_lobby', lobbies: getPublicLobbies(), leaderboard: getTopLeaderboard(10) });
        break;
      }

      case 'switch_team': {
        const now = Date.now();
        if (now - client.lastLobbyActionAt < 200) return;
        client.lastLobbyActionAt = now;
        const room = rooms.get(client.roomCode);
        if (!room || room.phase === 'match_end') return;
        if (room.phase !== 'lobby' && client.id !== room.hostId && msg.team !== 'spectator') {
          sendJson(ws, { type: 'error', message: 'Maç devam ederken takıma sadece lobi lideri alabilir! 👀' });
          return;
        }
        room.setPlayerTeam(client, msg.team);
        break;
      }

      case 'move_player_team': {
        const now = Date.now();
        if (now - client.lastLobbyActionAt < 120) return;
        client.lastLobbyActionAt = now;
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id || room.phase === 'match_end') return;
        const target = room.clients.get(String(msg.targetId || ''));
        if (!target) return;
        room.setPlayerTeam(target, msg.team);
        break;
      }

      case 'update_cosmetic': {
        const now = Date.now();
        if (now - client.lastLobbyActionAt < 180) return;
        client.lastLobbyActionAt = now;
        client.cosmetic = sanitizeCosmetic(msg.cosmetic);
        if (msg.goalAnthem) client.goalAnthem = sanitizeGoalAnthem(msg.goalAnthem);
        if (msg.goalCelebration) client.goalCelebration = sanitizeGoalCelebration(msg.goalCelebration);
        const room = rooms.get(client.roomCode);
        if (room) {
          const ent = room.entities.get(client.id);
          if (ent) {
            ent.cosmetic = client.cosmetic;
            ent.goalAnthem = client.goalAnthem;
            room.rosterVersion++;
          }
          room.broadcastLobbyState();
        }
        break;
      }

      case 'update_goal_anthem': {
        const now = Date.now();
        if (now - client.lastLobbyActionAt < 180) return;
        client.lastLobbyActionAt = now;
        client.goalAnthem = sanitizeGoalAnthem(msg.goalAnthem);
        const room = rooms.get(client.roomCode);
        if (room) {
          const ent = room.entities.get(client.id);
          if (ent) ent.goalAnthem = client.goalAnthem;
          room.broadcastLobbyState();
        }
        break;
      }

      case 'update_goal_celebration': {
        const now = Date.now();
        if (now - client.lastLobbyActionAt < 180) return;
        client.lastLobbyActionAt = now;
        client.goalCelebration = sanitizeGoalCelebration(msg.goalCelebration);
        const room = rooms.get(client.roomCode);
        if (room) {
          const ent = room.entities.get(client.id);
          if (ent) ent.goalCelebration = client.goalCelebration;
        }
        break;
      }

      case 'update_settings': {
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id || room.phase !== 'lobby') return;
        room.settings = sanitizeSettings(msg.settings, room.settings);
        room.applyArenaFromSettings();
        room.broadcastLobbyState();
        break;
      }

      case 'kick_player': {
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        const targetId = String(msg.targetId || '');
        if (!targetId || targetId === room.hostId) return;
        const target = room.clients.get(targetId);
        if (!target) return;
        sendJson(target.ws, {
          type: 'kicked',
          message: 'Lobi lideri tarafından odadan atıldın.'
        });
        room.removeClient(targetId);
        room.addSystemChat(`${target.name} lobiden atıldı.`);
        break;
      }

      case 'ban_player': {
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        const targetId = String(msg.targetId || '');
        if (!targetId || targetId === room.hostId) return;
        const target = room.clients.get(targetId);
        if (!target) return;
        room.banTarget(target, client);
        break;
      }

      case 'unban_player': {
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        const banId = String(msg.banId || '');
        if (!banId) return;
        room.unban(banId);
        break;
      }

      case 'start_match': {
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        room.startMatch();
        break;
      }

      case 'return_to_lobby': {
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        room.returnToLobby();
        break;
      }

      case 'toggle_pause': {
        const room = rooms.get(client.roomCode);
        if (!room || room.hostId !== client.id) return;
        room.setPaused(typeof msg.paused === 'boolean' ? msg.paused : !room.paused);
        break;
      }

      case 'chat': {
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const clean = String(msg.text || '').trim().slice(0, 120);
        if (!clean) return;
        if (!checkChatSpam(client, clean, false)) return;
        room.addPlayerChat(client, clean);
        break;
      }

      case 'quick_chat': {
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const slotIdx = Number(msg.slot);
        const text = QUICK_CHATS[slotIdx];
        if (!text) return;
        if (!checkChatSpam(client, text, true)) return;
        room.broadcast({
          type: 'quick_chat',
          playerId: client.id,
          sender: client.name,
          team: client.team,
          emoji: EMOTE_SLOTS[slotIdx] || '👊',
          text
        });
        break;
      }

      case 'emote': {
        const room = rooms.get(client.roomCode);
        if (!room) return;
        const now = Date.now();
        if (now - client.lastEmoteAt < 600) return;
        client.lastEmoteAt = now;
        const allowed = ['👊', '🔥', '😂', '👏', '🌶️'];
        const emoji = allowed.includes(msg.emoji) ? msg.emoji : '👊';
        room.broadcast({
          type: 'player_emote',
          playerId: client.id,
          emoji
        });
        break;
      }

      case 'skip_replay': {
        const room = rooms.get(client.roomCode);
        if (!room || (room.phase !== 'goal_replay' && room.phase !== 'best_moment')) return;
        room.skipVotes.add(client.id);
        if (room.skipVotes.size >= room.getRequiredSkipVotes()) {
          room.finishReplay();
        }
        break;
      }

      case 'watch_best_moment': {
        const room = rooms.get(client.roomCode);
        if (!room || room.phase !== 'match_end') return;
        if (room.bestMoment && room.bestMoment.frames.length >= 4) {
          room.startBestMomentReplay();
          room.broadcast({ type: 'match_started' });
        }
        break;
      }

      case 'use_powerup': {
        const room = rooms.get(client.roomCode);
        if (!room || room.phase !== 'playing') return;
        const ent = room.entities.get(client.id);
        if (ent) room.activatePowerup(ent);
        break;
      }

      case 'input': {
        client.input = {
          moveX: Number(msg.moveX) || 0,
          moveZ: Number(msg.moveZ) || 0,
          sprint: Boolean(msg.sprint),
          jumpSeq: Math.max(client.input.jumpSeq, Number(msg.jumpSeq) || 0)
        };
        break;
      }
    }
  });

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    if (client.sessionId && activeSessions.get(client.sessionId) === client) {
      activeSessions.delete(client.sessionId);
    }
    if (client.roomCode) {
      const room = rooms.get(client.roomCode);
      if (room) room.removeClient(client.id);
    }
  };

  ws.on('close', cleanup);
  ws.on('error', cleanup);
});

// ---- Main Fixed-Timestep Server Loop ----
let broadcastCounter = 0;
const broadcastIntervalTicks = Math.max(1, Math.round(TICK_RATE / BROADCAST_RATE));

setInterval(() => {
  broadcastCounter++;
  const shouldBroadcast = broadcastCounter >= broadcastIntervalTicks;
  if (shouldBroadcast) broadcastCounter = 0;

  for (const room of rooms.values()) {
    room.step(FIXED_DT);
    if (shouldBroadcast) {
      room.broadcastSnapshot();
    }
  }
}, 1000 / TICK_RATE);

// ---- Start HTTP + WS Server ----
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🍞🧀 TOST GOAL! dedicated sunucusu çalışıyor! (Port: ${PORT})`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`   Ağ/LAN: http://${net.address}:${PORT}`);
      }
    }
  }
  console.log('');
});
