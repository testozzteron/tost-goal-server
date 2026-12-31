import { COSMETICS, DEFAULT_NAMES, GOAL_ANTHEMS, GOAL_CELEBRATIONS, POWERUPS } from './constants.js';
import { sound } from './audio.js';
import { GameRenderer } from './renderer.js';

// ---- DOM Elements ----
const canvas = document.getElementById('game-canvas');
const toastNotify = document.getElementById('toast-notify');

const screenHome = document.getElementById('screen-home');
const screenLobby = document.getElementById('screen-lobby');
const screenMatchEnd = document.getElementById('screen-match-end');
const hud = document.getElementById('hud');

const inputName = document.getElementById('input-name');
const breadPicker = document.getElementById('bread-picker');
const toppingPicker = document.getElementById('topping-picker');
const goalAnthemPicker = document.getElementById('goal-anthem-picker');
const goalCelebrationPicker = document.getElementById('goal-celebration-picker');
const btnPreviewAnthem = document.getElementById('btn-preview-anthem');
const modalWardrobe = document.getElementById('modal-wardrobe');
const btnOpenWardrobeHome = document.getElementById('btn-open-wardrobe-home');
const btnOpenWardrobeLobby = document.getElementById('btn-open-wardrobe-lobby');
const btnCloseWardrobe = document.getElementById('btn-close-wardrobe');
const btnCloseWardrobeX = document.getElementById('btn-close-wardrobe-x');
const wardrobeSummaryPill = document.getElementById('wardrobe-summary-pill');
const lobbyBreadPicker = document.getElementById('lobby-bread-picker');
const lobbyToppingPicker = document.getElementById('lobby-topping-picker');
const lobbyGoalAnthemPicker = document.getElementById('lobby-goal-anthem-picker');
const lobbyGoalCelebrationPicker = document.getElementById('lobby-goal-celebration-picker');
const btnLobbyPreviewAnthem = document.getElementById('btn-lobby-preview-anthem');
const inputRoomCode = document.getElementById('input-room-code');
const publicLobbiesList = document.getElementById('public-lobbies-list');
const leaderboardListEl = document.getElementById('leaderboard-list');
const btnRefreshLeaderboard = document.getElementById('btn-refresh-leaderboard');
const serverStatusPill = document.getElementById('server-status-pill');

const lobbyCodeEl = document.getElementById('lobby-code');
const lobbyLiveBadge = document.getElementById('lobby-live-badge');
const hostDragHint = document.getElementById('host-drag-hint');
const teamBlueList = document.getElementById('team-blue-list');
const teamRedList = document.getElementById('team-red-list');
const teamSpecList = document.getElementById('team-spec-list');
const bannedPanel = document.getElementById('banned-panel');
const bannedListEl = document.getElementById('banned-list');
const selDuration = document.getElementById('sel-duration');
const selScoreLimit = document.getElementById('sel-score-limit');
const selBotFill = document.getElementById('sel-bot-fill');
const selMapSize = document.getElementById('sel-map-size');
const selGoalSize = document.getElementById('sel-goal-size');
const selPowerups = document.getElementById('sel-powerups');
const selPowerupInterval = document.getElementById('sel-powerup-interval');
const selPublic = document.getElementById('sel-public');
const hostOnlyTag = document.getElementById('host-only-tag');
const lobbyChatLog = document.getElementById('lobby-chat-log');
const lobbyChatForm = document.getElementById('lobby-chat-form');
const lobbyChatInput = document.getElementById('lobby-chat-input');
const btnStartMatch = document.getElementById('btn-start-match');
const btnResumeMatch = document.getElementById('btn-resume-match');
const btnPauseMatch = document.getElementById('btn-pause-match');
const btnRestartMatch = document.getElementById('btn-restart-match');
const btnStopMatch = document.getElementById('btn-stop-match');
const waitingHostMsg = document.getElementById('waiting-host-msg');

const hudScoreBlue = document.getElementById('hud-score-blue');
const hudScoreRed = document.getElementById('hud-score-red');
const hudClock = document.getElementById('hud-clock');
const hudOvertime = document.getElementById('hud-overtime');
const hudStaminaNum = document.getElementById('hud-stamina-num');
const hudStaminaFill = document.getElementById('hud-stamina-fill');
const hudAirDashBadge = document.getElementById('hud-airdash-badge');
const hudPowerupBox = document.getElementById('hud-powerup-box');
const hudPowerupText = document.getElementById('hud-powerup-text');
const hudControls = document.getElementById('hud-controls');
const sliderPopoverSens = document.getElementById('slider-popover-sens');
const lblPopoverSens = document.getElementById('lbl-popover-sens');
const selGfxQuality = document.getElementById('sel-gfx-quality');
const btnMutePopover = document.getElementById('btn-mute-popover');
const btnToggleControls = document.getElementById('btn-toggle-controls');
const btnCamMode = document.getElementById('btn-cam-mode');
const ballIndicator = document.getElementById('ball-indicator');
const quickChatFeed = document.getElementById('quick-chat-feed');
const ingameChatForm = document.getElementById('ingame-chat-form');
const ingameChatInput = document.getElementById('ingame-chat-input');
const centerBanner = document.getElementById('center-banner');
const bannerTitle = document.getElementById('banner-title');
const bannerSub = document.getElementById('banner-sub');
const hudPausedBanner = document.getElementById('hud-paused-banner');
const hudPausedSub = document.getElementById('hud-paused-sub');

const replayOverlay = document.getElementById('replay-overlay');
const replayLivePill = document.getElementById('replay-live-pill');
const replaySlowmoPill = document.getElementById('replay-slowmo-pill');
const replayScorerPill = document.getElementById('replay-scorer-pill');
const replaySkipBar = document.getElementById('replay-skip-bar');
const replaySkipLabel = document.getElementById('replay-skip-label');
const replaySkipCount = document.getElementById('replay-skip-count');
const replaySkipPips = document.getElementById('replay-skip-pips');

const hudTabScoreboard = document.getElementById('hud-tab-scoreboard');
const tabSbBody = document.getElementById('tab-sb-body');
const tabSbScoreBlue = document.getElementById('tab-sb-score-blue');
const tabSbScoreRed = document.getElementById('tab-sb-score-red');

const soundWidget = document.getElementById('sound-widget');
const btnSoundToggle = document.getElementById('btn-sound-toggle');
const soundPopover = document.getElementById('sound-popover');
const sliderGoalVol = document.getElementById('slider-goal-vol');
const lblGoalVol = document.getElementById('lbl-goal-vol');
const sliderSfxVol = document.getElementById('slider-sfx-vol');
const lblSfxVol = document.getElementById('lbl-sfx-vol');

const endTrophy = document.getElementById('end-trophy');
const endTitle = document.getElementById('end-title');
const endScoreline = document.getElementById('end-scoreline');
const endMvpCard = document.getElementById('end-mvp-card');
const endBestMomentBar = document.getElementById('end-best-moment-bar');
const endBestMomentText = document.getElementById('end-best-moment-text');
const btnWatchBestMoment = document.getElementById('btn-watch-best-moment');
const endStatsList = document.getElementById('end-stats-list');
const btnRematch = document.getElementById('btn-rematch');
const btnBackLobby = document.getElementById('btn-back-lobby');

// ---- App State ----
const renderer = new GameRenderer(canvas);

let ws = null;
let myId = null;
let reconnectTimer = null;
let isUnloading = false;
let currentLobby = null;
let currentRoster = {};
let latestLiveStats = [];
let latestLeaderboard = [];
let latestGameState = null;
let availableGoalAnthems = [...GOAL_ANTHEMS];
let isInMatch = false;
let isLobbyOverlayOpen = false;
let isTabScoreboardOpen = false;
let prevMeGrounded = true;
let meAirPeakY = 0;
let draggedPlayerId = null;
let isGameChatOpen = false;
let gameChatOpenedAt = 0;
let bannerHideTimeout = null;
let toastHideTimeout = null;

// Persistent browser session ID to prevent ghost/duplicate players on reconnect or refresh
let sessionId = localStorage.getItem('tost_session_id');
if (!sessionId) {
  sessionId = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem('tost_session_id', sessionId);
}

// Saved player profile
const savedName = localStorage.getItem('tost_name') || DEFAULT_NAMES[Math.floor(Math.random() * DEFAULT_NAMES.length)];
const savedBread = localStorage.getItem('tost_bread') || 'altin';
const savedTopping = localStorage.getItem('tost_topping') || 'kasar';
const savedAnthem = localStorage.getItem('tost_goal_anthem') || 'askin_olayim';
const savedCelebration = localStorage.getItem('tost_goal_celebration') || 'siuu';

const profile = {
  name: savedName,
  cosmetic: { bread: savedBread, topping: savedTopping },
  goalAnthem: savedAnthem,
  goalCelebration: savedCelebration
};
inputName.value = profile.name;

// Input state
const keysDown = new Set();
let jumpSeq = 0;

// ---- Helpers ----
function showNotify(msg, durationMs = 2600) {
  toastNotify.textContent = msg;
  toastNotify.classList.remove('hidden');
  clearTimeout(toastHideTimeout);
  toastHideTimeout = setTimeout(() => toastNotify.classList.add('hidden'), durationMs);
}

function showBanner(title, sub = '', durationMs = 1500) {
  bannerTitle.textContent = title;
  bannerSub.textContent = sub;
  centerBanner.classList.remove('hidden');
  clearTimeout(bannerHideTimeout);
  if (durationMs > 0) {
    bannerHideTimeout = setTimeout(() => centerBanner.classList.add('hidden'), durationMs);
  }
}

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function setPreviewButtonState(playing) {
  const label = playing ? '⏹ Durdur' : '▶ Dinle';
  if (btnPreviewAnthem) btnPreviewAnthem.textContent = label;
  if (btnLobbyPreviewAnthem) btnLobbyPreviewAnthem.textContent = label;
}

function closeGameChat() {
  if (!isGameChatOpen && ingameChatForm?.classList.contains('hidden')) return;
  isGameChatOpen = false;
  if (ingameChatInput) {
    ingameChatInput.value = '';
    ingameChatInput.blur();
  }
  if (ingameChatForm) ingameChatForm.classList.add('hidden');
}

function openGameChat() {
  if (!isInMatch || isGameChatOpen || !ingameChatForm || !ingameChatInput) return;
  isGameChatOpen = true;
  gameChatOpenedAt = performance.now();
  keysDown.clear();
  maybeSendInput(true);
  renderer.exitPointerLockSafe();
  ingameChatForm.classList.remove('hidden');
  ingameChatInput.value = '';
  // Defer focus past the opening Enter keystroke & Pointer Lock release!
  requestAnimationFrame(() => {
    if (isGameChatOpen && ingameChatInput) ingameChatInput.focus();
  });
  setTimeout(() => {
    if (isGameChatOpen && ingameChatInput && document.activeElement !== ingameChatInput) {
      ingameChatInput.focus();
    }
  }, 60);
}

function openLobbyOverlay() {
  if (!isInMatch || isLobbyOverlayOpen) return;
  closeGameChat();
  isTabScoreboardOpen = false;
  if (hudTabScoreboard) hudTabScoreboard.classList.add('hidden');
  isLobbyOverlayOpen = true;
  keysDown.clear();
  maybeSendInput(true);
  renderer.exitPointerLockSafe();
  screenLobby.classList.add('lobby-overlay-live');
  screenLobby.classList.remove('hidden');
  if (currentLobby) renderLobby(currentLobby);
}

function closeLobbyOverlay() {
  if (!isLobbyOverlayOpen) return;
  isLobbyOverlayOpen = false;
  screenLobby.classList.remove('lobby-overlay-live');
  if (isInMatch) {
    screenLobby.classList.add('hidden');
  }
  if (document.activeElement) {
    document.activeElement.blur();
  }
}

function setScreen(which) {
  isLobbyOverlayOpen = false;
  screenLobby.classList.remove('lobby-overlay-live');
  screenHome.classList.toggle('hidden', which !== 'home');
  screenLobby.classList.toggle('hidden', which !== 'lobby');
  hud.classList.toggle('hidden', which !== 'game');
  screenMatchEnd.classList.toggle('hidden', which !== 'end');
  isInMatch = which === 'game';
  if (which !== 'home' && which !== 'lobby') {
    sound.stopPreviewAnthem();
    setPreviewButtonState(false);
  }
  if (which !== 'game') {
    closeGameChat();
    isTabScoreboardOpen = false;
    prevMeGrounded = true;
    meAirPeakY = 0;
    if (hudTabScoreboard) hudTabScoreboard.classList.add('hidden');
    sound.stopGoalAnthem(0.2);
    renderer.exitPointerLockSafe();
  }
  if (which === 'game') {
    closeWardrobe();
  }
  if (which === 'game' && document.activeElement) {
    document.activeElement.blur();
  }
}

function openWardrobe() {
  if (!modalWardrobe) return;
  modalWardrobe.classList.remove('hidden');
}

function closeWardrobe() {
  if (!modalWardrobe || modalWardrobe.classList.contains('hidden')) return;
  modalWardrobe.classList.add('hidden');
  sound.stopPreviewAnthem();
  setPreviewButtonState(false);
}

function updateWardrobeSummary() {
  if (!wardrobeSummaryPill) return;
  const bread = COSMETICS.breadStyles.find((b) => b.id === profile.cosmetic.bread)?.label || 'Altın Tost';
  const topping = COSMETICS.toppings.find((t) => t.id === profile.cosmetic.topping)?.label || 'Bol Kaşar';
  const anthem = availableGoalAnthems.find((a) => a.id === profile.goalAnthem)?.name || '🦁 Aşkın Olayım';
  const celeb = GOAL_CELEBRATIONS.find((c) => c.id === profile.goalCelebration)?.name || '🐐 SIUUU!';
  wardrobeSummaryPill.textContent = `${bread} · ${topping} · ${anthem} · ${celeb}`;
}

if (btnOpenWardrobeHome) btnOpenWardrobeHome.onclick = () => { sound.unlock(); openWardrobe(); };
if (btnOpenWardrobeLobby) btnOpenWardrobeLobby.onclick = () => { sound.unlock(); openWardrobe(); };
if (btnCloseWardrobe) btnCloseWardrobe.onclick = () => closeWardrobe();
if (btnCloseWardrobeX) btnCloseWardrobeX.onclick = () => closeWardrobe();
if (modalWardrobe) {
  modalWardrobe.addEventListener('click', (e) => {
    if (e.target === modalWardrobe) closeWardrobe();
  });
}

function send(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

// ---- Cosmetic, Anthem & Celebration Pickers (Synced across Home + Lobby!) ----
function renderCosmeticPickers() {
  for (const container of [breadPicker, lobbyBreadPicker]) {
    if (!container) continue;
    container.innerHTML = '';
    for (const b of COSMETICS.breadStyles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${profile.cosmetic.bread === b.id ? 'active' : ''}`;
      const dot = document.createElement('span');
      dot.className = 'bread-dot';
      dot.style.background = b.crumb;
      dot.style.borderColor = b.crust;
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(b.label));
      btn.onclick = () => {
        profile.cosmetic.bread = b.id;
        localStorage.setItem('tost_bread', b.id);
        renderCosmeticPickers();
        send({ type: 'update_cosmetic', cosmetic: profile.cosmetic });
      };
      container.appendChild(btn);
    }
  }

  for (const container of [toppingPicker, lobbyToppingPicker]) {
    if (!container) continue;
    container.innerHTML = '';
    for (const t of COSMETICS.toppings) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${profile.cosmetic.topping === t.id ? 'active' : ''}`;
      btn.textContent = t.label;
      btn.onclick = () => {
        profile.cosmetic.topping = t.id;
        localStorage.setItem('tost_topping', t.id);
        renderCosmeticPickers();
        send({ type: 'update_cosmetic', cosmetic: profile.cosmetic });
      };
      container.appendChild(btn);
    }
  }
  updateWardrobeSummary();
}
renderCosmeticPickers();

function renderGoalAnthemPicker() {
  for (const container of [goalAnthemPicker, lobbyGoalAnthemPicker]) {
    if (!container) continue;
    container.innerHTML = '';
    for (const a of availableGoalAnthems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${profile.goalAnthem === a.id ? 'active' : ''}`;
      btn.textContent = a.name;
      btn.onclick = () => {
        sound.unlock();
        profile.goalAnthem = a.id;
        localStorage.setItem('tost_goal_anthem', a.id);
        renderGoalAnthemPicker();
        send({ type: 'update_goal_anthem', goalAnthem: a.id });
        const playing = sound.togglePreviewAnthem(a.url, () => {
          setPreviewButtonState(false);
        });
        setPreviewButtonState(playing);
      };
      container.appendChild(btn);
    }
  }
  updateWardrobeSummary();
}
renderGoalAnthemPicker();

function renderGoalCelebrationPicker() {
  for (const container of [goalCelebrationPicker, lobbyGoalCelebrationPicker]) {
    if (!container) continue;
    container.innerHTML = '';
    for (const c of GOAL_CELEBRATIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${profile.goalCelebration === c.id ? 'active' : ''}`;
      btn.textContent = c.name;
      btn.onclick = () => {
        profile.goalCelebration = c.id;
        localStorage.setItem('tost_goal_celebration', c.id);
        renderGoalCelebrationPicker();
        send({ type: 'update_goal_celebration', goalCelebration: c.id });
      };
      container.appendChild(btn);
    }
  }
  updateWardrobeSummary();
}
renderGoalCelebrationPicker();

function handlePreviewAnthemClick() {
  sound.unlock();
  const cur = availableGoalAnthems.find((a) => a.id === profile.goalAnthem);
  if (!cur) return;
  const playing = sound.togglePreviewAnthem(cur.url, () => {
    setPreviewButtonState(false);
  });
  setPreviewButtonState(playing);
}
if (btnPreviewAnthem) btnPreviewAnthem.onclick = handlePreviewAnthemClick;
if (btnLobbyPreviewAnthem) btnLobbyPreviewAnthem.onclick = handlePreviewAnthemClick;

inputName.addEventListener('input', () => {
  profile.name = inputName.value.trim() || 'KaşarlıTost';
  localStorage.setItem('tost_name', profile.name);
  renderLeaderboard(latestLeaderboard);
});

// ---- Top 10 Goal Leaderboard ----
function renderLeaderboard(list) {
  latestLeaderboard = Array.isArray(list) ? list : [];
  if (!leaderboardListEl) return;
  leaderboardListEl.innerHTML = '';
  if (latestLeaderboard.length === 0) {
    leaderboardListEl.innerHTML = '<div class="empty-note">Henüz gol atan yok — ilk gol kralı sen ol! ⚽</div>';
    return;
  }
  const myNorm = (profile.name || '').trim().toLowerCase();
  const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
  for (const item of latestLeaderboard) {
    const row = document.createElement('div');
    const isMe = myNorm && String(item.name || '').trim().toLowerCase() === myNorm;
    const rankClass = item.rank <= 3 ? ` lb-rank-${item.rank}` : '';
    row.className = `lb-row${rankClass}${isMe ? ' is-me' : ''}`;

    const rankSpan = document.createElement('span');
    rankSpan.className = 'lb-rank';
    rankSpan.textContent = medals[item.rank] || `#${item.rank}`;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'lb-name';
    nameSpan.textContent = item.name;

    const goalsSpan = document.createElement('span');
    goalsSpan.className = 'lb-goals';
    goalsSpan.textContent = `⚽ ${item.goals}`;

    row.appendChild(rankSpan);
    row.appendChild(nameSpan);
    row.appendChild(goalsSpan);
    leaderboardListEl.appendChild(row);
  }
}

// ---- Public Lobbies List ----
function renderPublicLobbies(lobbies) {
  publicLobbiesList.innerHTML = '';
  if (!lobbies || lobbies.length === 0) {
    publicLobbiesList.innerHTML = '<div class="empty-note">Henüz açık lobi yok. İlk lobiyi sen kur!</div>';
    return;
  }
  for (const room of lobbies) {
    const row = document.createElement('div');
    row.className = 'lobby-row-item';
    const statusLabel = room.phase === 'lobby' ? 'Bekliyor' : 'Maçta';
    row.innerHTML = `
      <div>
        <strong>${room.code}</strong> — ${room.hostName}
        <span style="color:#cbd5e1;font-size:12px;">(${room.playerCount} kişi · ${statusLabel})</span>
      </div>
    `;
    const joinBtn = document.createElement('button');
    joinBtn.className = 'btn btn-gold btn-sm';
    joinBtn.textContent = 'Katıl';
    joinBtn.onclick = () => {
      sound.unlock();
      send({
        type: 'join_lobby',
        code: room.code,
        sessionId,
        name: profile.name,
        cosmetic: profile.cosmetic,
        goalAnthem: profile.goalAnthem,
        goalCelebration: profile.goalCelebration
      });
    };
    row.appendChild(joinBtn);
    publicLobbiesList.appendChild(row);
  }
}

// ---- Lobby Screen Rendering ----
function renderLobby(lobby) {
  currentLobby = lobby;
  lobbyCodeEl.textContent = lobby.code;

  const isHost = lobby.hostId === myId;
  const matchActive = lobby.phase !== 'lobby' && lobby.phase !== 'match_end';
  hostOnlyTag.textContent = isHost ? 'Lider (Sen)' : 'Sadece Lider';
  selDuration.disabled = !isHost || matchActive;
  selScoreLimit.disabled = !isHost || matchActive;
  selBotFill.disabled = !isHost || matchActive;
  selMapSize.disabled = !isHost || matchActive;
  selGoalSize.disabled = !isHost || matchActive;
  if (selPowerups) selPowerups.disabled = !isHost || matchActive;
  const powerupsOn = lobby.settings.powerupsEnabled !== false;
  if (selPowerups) selPowerups.value = String(powerupsOn);
  if (selPowerupInterval) {
    selPowerupInterval.value = String(lobby.settings.powerupIntervalSec || 30);
    selPowerupInterval.disabled = !isHost || matchActive || !powerupsOn;
  }
  selPublic.disabled = !isHost || matchActive;

  selDuration.value = String(lobby.settings.durationSec);
  selScoreLimit.value = String(lobby.settings.scoreLimit);
  selBotFill.value = lobby.settings.botFill;
  selMapSize.value = lobby.settings.mapSize || 'normal';
  selGoalSize.value = lobby.settings.goalSize || 'normal';
  selPublic.value = String(lobby.settings.isPublic);

  renderer.rebuildArena(selMapSize.value, selGoalSize.value);

  if (lobbyLiveBadge) {
    lobbyLiveBadge.classList.toggle('hidden', !matchActive);
    lobbyLiveBadge.classList.toggle('paused', Boolean(lobby.paused));
    lobbyLiveBadge.textContent = lobby.paused ? '⏸️ MAÇ DURDURULDU' : '🟢 MAÇ DEVAM EDİYOR';
  }
  if (hostDragHint) hostDragHint.classList.toggle('hidden', !isHost);
  btnStartMatch.classList.toggle('hidden', matchActive || !isHost);
  waitingHostMsg.classList.toggle('hidden', matchActive || isHost);
  if (btnResumeMatch) btnResumeMatch.classList.toggle('hidden', !matchActive);
  if (btnPauseMatch) {
    btnPauseMatch.classList.toggle('hidden', !matchActive || !isHost);
    btnPauseMatch.textContent = lobby.paused ? '▶ Devam Ettir' : '⏸️ Maçı Durdur';
    btnPauseMatch.classList.toggle('btn-primary', Boolean(lobby.paused));
    btnPauseMatch.classList.toggle('btn-gold', !lobby.paused);
  }
  if (btnRestartMatch) btnRestartMatch.classList.toggle('hidden', !matchActive || !isHost);
  if (btnStopMatch) btnStopMatch.classList.toggle('hidden', !matchActive || !isHost);

  document.querySelectorAll('[data-switch-team]').forEach((btn) => {
    const t = btn.dataset.switchTeam;
    const locked = matchActive && !isHost && t !== 'spectator';
    btn.disabled = locked;
    btn.title = locked ? 'Maç devam ederken takıma sadece lobi lideri alabilir' : '';
  });

  teamBlueList.innerHTML = '';
  teamRedList.innerHTML = '';
  teamSpecList.innerHTML = '';

  for (const p of lobby.players) {
    const el = document.createElement('div');
    el.className = 'player-pill';
    const tags = [];
    const anthemObj = availableGoalAnthems.find((a) => a.id === p.goalAnthem);
    if (anthemObj && anthemObj.url) tags.push(anthemObj.name);
    if (p.isHost) tags.push('👑 Lider');
    if (p.id === myId) tags.push('Sen');

    const nameSpan = document.createElement('span');
    if (isHost) {
      const grip = document.createElement('span');
      grip.className = 'drag-grip';
      grip.textContent = '⋮⋮';
      nameSpan.appendChild(grip);
    }
    nameSpan.appendChild(document.createTextNode(`🍞 ${p.name}`));

    const rightWrap = document.createElement('span');
    rightWrap.className = 'player-pill-right';

    const tagSpan = document.createElement('span');
    tagSpan.className = 'pill-small';
    tagSpan.textContent = tags.join(' · ') || 'Oyuncu';
    rightWrap.appendChild(tagSpan);

    if (isHost) {
      el.draggable = true;
      el.classList.add('draggable');
      el.addEventListener('dragstart', (e) => {
        draggedPlayerId = p.id;
        el.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/plain', p.id);
          e.dataTransfer.effectAllowed = 'move';
        }
      });
      el.addEventListener('dragend', () => {
        draggedPlayerId = null;
        el.classList.remove('dragging');
        document.querySelectorAll('[data-drop-team].drop-hover').forEach((c) => c.classList.remove('drop-hover'));
      });
    }

    if (isHost && p.id !== myId) {
      const kickBtn = document.createElement('button');
      kickBtn.className = 'btn-kick';
      kickBtn.draggable = false;
      kickBtn.textContent = '👢 At';
      kickBtn.title = `${p.name} oyuncusunu lobiden at`;
      kickBtn.onmousedown = (e) => e.stopPropagation();
      kickBtn.onclick = () => send({ type: 'kick_player', targetId: p.id });
      rightWrap.appendChild(kickBtn);

      const banBtn = document.createElement('button');
      banBtn.className = 'btn-ban';
      banBtn.draggable = false;
      banBtn.textContent = '🚫 IP Ban';
      banBtn.title = `${p.name} oyuncusunu bu odadan IP banla`;
      banBtn.onmousedown = (e) => e.stopPropagation();
      banBtn.onclick = () => send({ type: 'ban_player', targetId: p.id });
      rightWrap.appendChild(banBtn);
    }

    el.appendChild(nameSpan);
    el.appendChild(rightWrap);
    if (p.team === 'blue') teamBlueList.appendChild(el);
    else if (p.team === 'red') teamRedList.appendChild(el);
    else teamSpecList.appendChild(el);
  }

  if (bannedPanel && bannedListEl) {
    const bans = Array.isArray(lobby.bannedList) ? lobby.bannedList : [];
    bannedPanel.classList.toggle('hidden', !isHost || bans.length === 0);
    bannedListEl.innerHTML = '';
    if (isHost) {
      for (const b of bans) {
        const row = document.createElement('div');
        row.className = 'player-pill';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = `🚫 ${b.name}`;
        const unbanBtn = document.createElement('button');
        unbanBtn.className = 'btn-unban';
        unbanBtn.textContent = '↩️ Banı Kaldır';
        unbanBtn.onclick = () => send({ type: 'unban_player', banId: b.id });
        row.appendChild(nameSpan);
        row.appendChild(unbanBtn);
        bannedListEl.appendChild(row);
      }
    }
  }

  lobbyChatLog.innerHTML = '';
  for (const msg of lobby.chatLog || []) {
    appendChatLine(msg);
  }
}

function appendChatLine(msg) {
  const div = document.createElement('div');
  if (msg.team === 'system') {
    div.className = 'chat-msg-sys';
    div.textContent = msg.text;
  } else {
    const badge = msg.team === 'blue' ? '🔵 ' : msg.team === 'red' ? '🔴 ' : '👀 ';
    const strong = document.createElement('strong');
    strong.className = msg.team === 'blue' ? 'chat-sender-blue' : msg.team === 'red' ? 'chat-sender-red' : 'chat-sender-spec';
    strong.textContent = `${badge}${msg.sender}: `;
    div.appendChild(strong);
    div.appendChild(document.createTextNode(msg.text));
  }
  lobbyChatLog.appendChild(div);
  lobbyChatLog.scrollTop = lobbyChatLog.scrollHeight;
}

function pushQuickChat(sender, text, team, durationMs = 4500) {
  const item = document.createElement('div');
  item.className = 'quick-chat-item';
  item.style.borderLeftColor = team === 'blue' ? '#2589ff' : team === 'red' ? '#ff3b3b' : '#ffca2c';
  const strong = document.createElement('strong');
  strong.textContent = `${sender}: `;
  item.appendChild(strong);
  item.appendChild(document.createTextNode(text));
  quickChatFeed.appendChild(item);
  while (quickChatFeed.children.length > 6) {
    quickChatFeed.firstElementChild.remove();
  }
  setTimeout(() => item.remove(), durationMs);
}

// ---- WebSocket Connection ----
function connectWS() {
  if (isUnloading) return;
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const socket = new WebSocket(`${proto}//${location.host}`);
  ws = socket;

  socket.addEventListener('open', () => {
    if (ws !== socket) return;
    send({ type: 'identify', sessionId });
    const params = new URLSearchParams(location.search);
    const inviteRoom = params.get('room');
    if (inviteRoom) {
      inputRoomCode.value = inviteRoom.toUpperCase();
      send({
        type: 'join_lobby',
        code: inviteRoom.toUpperCase(),
        sessionId,
        name: profile.name,
        cosmetic: profile.cosmetic,
        goalAnthem: profile.goalAnthem,
        goalCelebration: profile.goalCelebration
      });
    }
  });

  socket.addEventListener('message', (ev) => {
    if (ws !== socket) return;
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'welcome':
        myId = msg.id;
        if (Array.isArray(msg.goalAnthems) && msg.goalAnthems.length > 0) {
          availableGoalAnthems = msg.goalAnthems;
          sound.preloadGoalAnthems(availableGoalAnthems);
          renderGoalAnthemPicker();
        }
        renderPublicLobbies(msg.lobbies);
        if (Array.isArray(msg.leaderboard)) renderLeaderboard(msg.leaderboard);
        if (serverStatusPill) {
          serverStatusPill.textContent =
            msg.leaderboardStorage === 'supabase' ? '🟢 Online · 🗄️ Supabase' : '🟢 Online';
        }
        break;

      case 'lobbies_list':
        renderPublicLobbies(msg.lobbies);
        break;

      case 'leaderboard_update':
        renderLeaderboard(msg.leaderboard);
        break;

      case 'error':
        showNotify(msg.message, 3200);
        break;

      case 'host_notify':
        showNotify(msg.message, 5200);
        sound.playBoostPickup();
        break;

      case 'lobby_state':
        renderLobby(msg);
        if (msg.phase === 'lobby') {
          setScreen('lobby');
        }
        break;

      case 'left_lobby':
        currentLobby = null;
        currentRoster = {};
        latestLiveStats = [];
        latestGameState = null;
        renderPublicLobbies(msg.lobbies);
        if (Array.isArray(msg.leaderboard)) renderLeaderboard(msg.leaderboard);
        setScreen('home');
        break;

      case 'kicked':
        currentLobby = null;
        currentRoster = {};
        latestLiveStats = [];
        latestGameState = null;
        setScreen('home');
        showNotify(msg.message || 'Lobiden atıldın!', 4200);
        break;

      case 'match_started':
        currentRoster = {};
        latestLiveStats = [];
        setScreen('game');
        break;

      case 'chat':
        appendChatLine(msg.message);
        if (isInMatch && msg.message) {
          pushQuickChat(msg.message.sender, msg.message.text, msg.message.team, 6500);
        }
        break;

      case 'quick_chat':
        pushQuickChat(msg.sender, msg.text, msg.team);
        if (msg.playerId) renderer.triggerPlayerEmote(msg.playerId, msg.emoji || '👊');
        break;

      case 'player_emote':
        if (msg.playerId) renderer.triggerPlayerEmote(msg.playerId, msg.emoji || '👊');
        break;

      case 'state':
        latestGameState = hydrateState(msg);
        handleStateEvents(latestGameState.events || []);
        updateHud(latestGameState);
        break;

      case 'match_end':
        sound.playWhistle();
        showMatchEnd(msg);
        break;
    }
  });

  socket.addEventListener('close', (ev) => {
    if (ws !== socket || isUnloading) return;
    if (ev.code === 4000) {
      currentLobby = null;
      latestGameState = null;
      setScreen('home');
      showNotify('Başka bir sekmeden bağlanıldığı için bu bağlantı kapatıldı.', 5000);
      return;
    }
    if (ev.code === 4003) {
      currentLobby = null;
      latestGameState = null;
      setScreen('home');
      showNotify('Sunucudan IP ban yedin! 🚫', 6000);
      return;
    }
    if (ev.code === 4008) {
      currentLobby = null;
      latestGameState = null;
      setScreen('home');
      showNotify('Aşırı spam nedeniyle bağlantın kesildi! 🚫', 6000);
      return;
    }
    showNotify('Sunucu bağlantısı koptu. Yeniden bağlanılıyor...', 3000);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWS();
    }, 1800);
  });
}

function closeSocketOnUnload() {
  isUnloading = true;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    try {
      ws.close(1000, 'unload');
    } catch {
      // Ignore close errors during page unload
    }
  }
}
window.addEventListener('pagehide', closeSocketOnUnload);
window.addEventListener('beforeunload', closeSocketOnUnload);

function hydrateState(msg) {
  if (msg.roster && typeof msg.roster === 'object') {
    currentRoster = { ...currentRoster, ...msg.roster };
  }
  if (Array.isArray(msg.liveStats)) {
    latestLiveStats = msg.liveStats;
  }
  if (Array.isArray(msg.players)) {
    msg.players = msg.players.map((p) => {
      if (p.stamina !== undefined) return p;
      const meta = currentRoster[p.id] || {};
      const f = p.f || 0;
      return {
        id: p.id,
        name: meta.name || 'Tost',
        team: meta.team || 'blue',
        isBot: Boolean(meta.isBot),
        cosmetic: meta.cosmetic || { bread: 'altin', topping: 'kasar' },
        x: p.x,
        y: p.y,
        z: p.z,
        vx: p.vx,
        vy: p.vy,
        vz: p.vz,
        yaw: p.yaw,
        stamina: p.st ?? 100,
        sprinting: Boolean(f & 1),
        sliding: Boolean(f & 2),
        grounded: Boolean(f & 4),
        canAirDash: Boolean(f & 8),
        onFire: Boolean(f & 16),
        dashTimer: p.dt || 0,
        dashDirX: p.dx || 0,
        dashDirZ: p.dz || 0,
        celebrating: p.cel || null,
        celebrationTime: p.ct || 0,
        powerupHeld: p.ph || null,
        powerupActive: p.pa || null,
        powerupTimer: p.pt || 0,
        stunTimer: p.stT || 0,
        shrinkTimer: p.shT || 0,
        goals: p.g || 0
      };
    });
  }
  return msg;
}

function handleStateEvents(events) {
  for (const ev of events) {
    if (ev.type === 'countdown') {
      if (ev.value === 3) {
        sound.stopGoalAnthem(0.35);
      }
      if (ev.value > 0) {
        sound.playCountdown(false);
        showBanner(String(ev.value), 'Hazırlan!', 950);
      } else {
        sound.playCountdown(true);
        showBanner('BAŞLA!', 'Kaşar topu oyunda! 🧀', 900);
      }
    } else if (ev.type === 'overtime') {
      sound.playWhistle();
      showBanner('ALTIN GOL!', 'İlk golü atan kazanır!', 2000);
    } else if (ev.type === 'match_paused') {
      sound.playWhistle();
      if (!ev.paused) {
        showBanner('▶ DEVAM!', 'Maç kaldığı yerden sürüyor!', 950);
      }
    } else if (ev.type === 'jump') {
      if (ev.id === myId) sound.playJump();
      renderer.spawnParticles(ev.x, 0.2, ev.z, 0xf6d899, 7, 5, 0.18);
    } else if (ev.type === 'air_dash') {
      sound.playAirDash();
      renderer.spawnShockwave(ev.x, ev.y, ev.z, ev.dx, ev.dz, 0xffe45e);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffd02b, 14, 11, 0.24);
    } else if (ev.type === 'ball_hit') {
      sound.playKick(ev.intensity || 0.5, false);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffe066, 8, 8, 0.24);
    } else if (ev.type === 'ball_bounce') {
      sound.playBallBounce(ev.intensity || 0.55);
      renderer.spawnParticles(ev.x, 0.25, ev.z, 0xfff08a, 7, 6 + (ev.intensity || 0.5) * 6, 0.22);
    } else if (ev.type === 'power_hit') {
      sound.playKick(1.0, true);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffb703, 22, 16, 0.34);
    } else if (ev.type === 'post_clang') {
      sound.playPostClang();
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffffff, 10, 9, 0.2);
    } else if (ev.type === 'boost_pickup') {
      if (ev.id === myId) sound.playBoostPickup();
      renderer.spawnParticles(ev.x, 1.0, ev.z, 0xfff3a1, 12, 8, 0.25);
    } else if (ev.type === 'powerup_spawn') {
      sound.playBoostPickup();
      renderer.spawnParticles(0, 2.2, 0, 0xffd02b, 20, 11, 0.3);
      showNotify('❓ Ortada Özel Güç Kutusu Çıktı! İlk alan kapar!', 2600);
    } else if (ev.type === 'powerup_pickup') {
      sound.playBoostPickup();
      const def = POWERUPS[ev.powerup];
      renderer.spawnParticles(0, 2.0, 0, def?.colorHex || 0xffd02b, 22, 12, 0.28);
      if (ev.id === myId && def) {
        showNotify(`🎁 ${def.name} aldın! Kullanmak için [E] bas!`, 3400);
      } else if (def) {
        pushQuickChat('❓ Kutu', `${ev.name} özel güç aldı!`, ev.team, 3500);
      }
    } else if (ev.type === 'powerup_activate') {
      sound.playAirDash();
      const def = POWERUPS[ev.powerup];
      renderer.spawnShockwave(ev.x, ev.y + 1.0, ev.z, 0, 1, def?.colorHex || 0x00e5ff);
      renderer.spawnParticles(ev.x, ev.y + 1.2, ev.z, def?.colorHex || 0x00e5ff, 20, 13, 0.28);
      if (def) {
        pushQuickChat(ev.name, `${def.name} aktif!`, ev.team, 3500);
      }
    } else if (ev.type === 'player_stunned') {
      sound.playPostClang();
      renderer.spawnShockwave(ev.x, ev.y, ev.z, 0, 1, 0xffe600);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffe600, 24, 14, 0.28);
      if (ev.id === myId) {
        showBanner('⚡ SERSEMLEDİN!', `${ev.byName} şok dashi attı! (3.5 sn)`, 1600);
      } else {
        pushQuickChat('⚡ Şok', `${ev.byName} → ${ev.name} sersemletti!`, 'gold', 3500);
      }
    } else if (ev.type === 'flame_shot') {
      sound.playKick(1.0, true);
      renderer.spawnShockwave(ev.x, ev.y, ev.z, 0, 1, 0xff3d00);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xff3d00, 32, 18, 0.36);
      pushQuickChat('🌶️ Alevli Sucuk', `${ev.name} alevli roket şut çekti!`, ev.team, 3500);
    } else if (ev.type === 'player_shrunk') {
      sound.playPostClang();
      renderer.spawnShockwave(ev.x, ev.y, ev.z, 0, 1, 0xc026d3);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xc026d3, 24, 13, 0.28);
      if (ev.id === myId) {
        showBanner('🤏 KIRINTI LANETİ!', `${ev.byName} seni kırıntıya çevirdi! (6 sn)`, 1700);
      } else {
        pushQuickChat('🤏 Lanet', `${ev.byName} → ${ev.name} kırıntı laneti attı!`, 'gold', 3500);
      }
    } else if (ev.type === 'ball_shockwave') {
      sound.playPostClang();
      renderer.spawnBallShockwave(ev.x, ev.y, ev.z, ev.radius || 18);
      pushQuickChat('⚡ Şok Dalgası', `${ev.name} topun etrafına elektrik saldı!`, ev.team, 3500);
    } else if (ev.type === 'ball_frozen') {
      sound.playBoostPickup();
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0x38bdf8, 28, 12, 0.3);
      pushQuickChat('❄️ Donmuş Kaşar', `${ev.name} topu dondurdu!`, ev.team, 3500);
    } else if (ev.type === 'ball_unfreeze') {
      sound.playKick(0.85, true);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0x7dd3fc, 22, 14, 0.28);
    } else if (ev.type === 'goal_wall_up') {
      sound.playBoostPickup();
      pushQuickChat('🧱 Kaşar Duvarı', `${ev.name} kalesine kaşar kalkanı ördü!`, ev.team, 3500);
    } else if (ev.type === 'goal_wall_block') {
      sound.playPostClang();
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffd02b, 26, 14, 0.32);
      pushQuickChat('🧱 Kalkan', 'Kaşar duvarı golü engelledi!', 'gold', 3000);
    } else if (ev.type === 'goal') {
      if (ev.goalAnthem && ev.goalAnthem.url) {
        sound.playGoalAnthem(ev.goalAnthem.url);
      } else {
        sound.playGoal();
      }
      renderer.triggerGoalFlash(ev.scoringTeam);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffd02b, 48, 22, 0.42);
      renderer.spawnParticles(
        ev.x,
        ev.y,
        ev.z,
        ev.scoringTeam === 'blue' ? 0x2589ff : 0xff3b3b,
        36,
        20,
        0.38
      );
      const teamText = ev.scoringTeam === 'blue' ? 'MAVİ TAKIM GOLÜ!' : 'KIRMIZI TAKIM GOLÜ!';
      const celebTag = ev.celebration ? ` · ${ev.celebration.name}` : '';
      const anthemTag = ev.goalAnthem ? ` · 🎵 ${ev.goalAnthem.name}` : '';
      const subText = ev.isOwnGoal
        ? `${ev.scorerName} (Kendi Kalesine!) · ${ev.speedKmh} km/h${anthemTag}`
        : `⚽ ${ev.scorerName} · ${ev.speedKmh} km/h${celebTag}${anthemTag}`;
      showBanner('GOOOOL!', `${teamText} — ${subText}`, 2400);
    } else if (ev.type === 'replay_goal_impact') {
      sound.playKick(1.0, true);
      renderer.triggerGoalFlash(ev.scoringTeam);
      renderer.spawnParticles(ev.x, ev.y, ev.z, 0xffd02b, 38, 18, 0.38);
      renderer.spawnParticles(
        ev.x,
        ev.y,
        ev.z,
        ev.scoringTeam === 'blue' ? 0x2589ff : 0xff3b3b,
        28,
        16,
        0.34
      );
    }
  }
}

function updateHud(state) {
  hudScoreBlue.textContent = String(state.scores.blue);
  hudScoreRed.textContent = String(state.scores.red);
  hudClock.textContent = formatClock(state.timer);
  hudOvertime.classList.toggle('hidden', !state.overtime);

  if (hudPausedBanner) {
    const isPaused = Boolean(state.paused);
    hudPausedBanner.classList.toggle('hidden', !isPaused);
    if (isPaused && hudPausedSub) {
      const isHostNow = currentLobby && currentLobby.hostId === myId;
      hudPausedSub.textContent = isHostNow
        ? 'Devam ettirmek için [P] bas veya ESC → ▶ Devam Ettir'
        : 'Lobi lideri devam ettirdiğinde kaldığı yerden sürecek...';
    }
  }

  const inReplay = (state.phase === 'goal_replay' || state.phase === 'best_moment') && Boolean(state.replay);
  replayOverlay.classList.toggle('hidden', !inReplay);
  soundWidget.classList.toggle('hidden', inReplay);
  if (inReplay) {
    const r = state.replay;
    if (replayLivePill) {
      replayLivePill.innerHTML = r.isBestMoment
        ? '<span class="rec-dot"></span> 🎬 MAÇIN EN İYİ ANI'
        : '<span class="rec-dot"></span> GOL TEKRARI';
    }
    replaySlowmoPill.classList.toggle('hidden', !r.slowMo);
    const info = r.goalInfo;
    if (info) {
      const anthemPart = info.goalAnthem ? ` · 🎵 ${info.goalAnthem.name}` : '';
      const flameTag = info.isFlameShot ? ' 🌶️' : '';
      replayScorerPill.textContent = info.isOwnGoal
        ? `⚽ ${info.scorerName} (Kendi Kalesine) · ${info.speedKmh} km/h${anthemPart}`
        : `⚽ ${info.scorerName}${flameTag} · ${info.speedKmh} km/h${anthemPart}`;
    }
    const voted = Array.isArray(r.skippedIds) && r.skippedIds.includes(myId);
    replaySkipBar.classList.toggle('voted', voted);
    replaySkipLabel.innerHTML = voted
      ? '✓ OYLADIN — DİĞER OYUNCULAR BEKLENİYOR'
      : '⏭️ GEÇMEK İÇİN <kbd>SPACE</kbd> BAS';
    replaySkipCount.textContent = `${r.skipCount} / ${r.skipRequired}`;

    replaySkipPips.innerHTML = '';
    for (let i = 0; i < r.skipRequired; i++) {
      const pip = document.createElement('span');
      pip.className = `skip-pip ${i < r.skipCount ? 'filled' : ''}`;
      replaySkipPips.appendChild(pip);
    }
  }

  const me = state.players.find((p) => p.id === myId);
  if (hudPowerupBox && hudPowerupText) {
    const pbox = state.pbox;
    if (!pbox && !me?.powerupHeld && !me?.powerupActive && !(me?.stunTimer > 0) && !(me?.shrinkTimer > 0)) {
      hudPowerupBox.classList.add('hidden');
    } else {
      hudPowerupBox.classList.remove('hidden', 'box-ready', 'has-power', 'active-power', 'stunned', 'cursed');
      if (me && me.stunTimer > 0) {
        hudPowerupBox.classList.add('stunned');
        hudPowerupText.textContent = `💫 SERSEMLEDİN! (${me.stunTimer.toFixed(1)}s)`;
      } else if (me && me.shrinkTimer > 0) {
        hudPowerupBox.classList.add('cursed');
        hudPowerupText.textContent = `🤏 KIRINTI LANETİ! (${me.shrinkTimer.toFixed(1)}s)`;
      } else if (me && me.powerupActive) {
        const def = POWERUPS[me.powerupActive];
        hudPowerupBox.classList.add('active-power');
        hudPowerupText.textContent = `⚡ ${def ? def.name : me.powerupActive} — ${me.powerupTimer.toFixed(1)}s`;
      } else if (me && me.powerupHeld) {
        const def = POWERUPS[me.powerupHeld];
        hudPowerupBox.classList.add('has-power');
        hudPowerupText.textContent = `🎁 ${def ? def.name : me.powerupHeld} — [E] KULLAN!`;
      } else if (pbox?.a === 1) {
        hudPowerupBox.classList.add('box-ready');
        hudPowerupText.textContent = '❓ ORTADA ÖZEL GÜÇ KUTUSU ÇIKTI!';
      } else if (pbox) {
        hudPowerupText.textContent = `❓ Özel Güç Kutusu: ${pbox.t}s`;
      }
    }
  }

  if (isTabScoreboardOpen) {
    renderTabScoreboard(state);
  }

  if (me) {
    if (!me.grounded) {
      if ((me.y || 0) > meAirPeakY) meAirPeakY = me.y || 0;
    } else if (!prevMeGrounded && meAirPeakY > 0.65) {
      sound.playLand(Math.min(1, meAirPeakY / 5.5));
      meAirPeakY = 0;
    } else {
      meAirPeakY = 0;
    }
    prevMeGrounded = Boolean(me.grounded);

    const stam = Math.round(me.stamina);
    hudStaminaNum.textContent = String(stam);
    hudStaminaFill.style.width = `${stam}%`;
    hudStaminaFill.classList.toggle('low', stam < 25);

    const ready = !me.grounded && me.canAirDash;
    hudAirDashBadge.classList.toggle('ready', ready);
    hudAirDashBadge.textContent = ready
      ? '⚡ HAVADA ATILMA HAZIR! (SPACE + YÖN)'
      : me.grounded
        ? '⚡ HAVADA ATILMA: SPACE ×2 + YÖN'
        : '⏳ İnişte yenilenir';
  } else {
    hudStaminaNum.textContent = '-';
    hudStaminaFill.style.width = '0%';
    hudAirDashBadge.classList.remove('ready');
    const isHostNow = currentLobby && currentLobby.hostId === myId;
    hudAirDashBadge.textContent = isHostNow
      ? '👀 İZLEYİCİ MODU — ESC ile takımları yönet'
      : '👀 İZLEYİCİ MODU — Lider takıma atayınca oyuna gireceksin';
  }
}

function renderTabScoreboard(state) {
  if (!hudTabScoreboard || !tabSbBody) return;
  if (tabSbScoreBlue) tabSbScoreBlue.textContent = String(state?.scores?.blue ?? 0);
  if (tabSbScoreRed) tabSbScoreRed.textContent = String(state?.scores?.red ?? 0);

  const rows = latestLiveStats.length > 0
    ? latestLiveStats
    : (state?.players || []).map((p) => ({
        id: p.id,
        name: p.name,
        team: p.team,
        goals: p.goals || 0,
        assists: 0,
        shots: 0,
        shotsOnTarget: 0,
        stuns: 0,
        mvpScore: (p.goals || 0) * 100,
        onFire: Boolean(p.onFire)
      }));

  const sorted = [...rows].sort((a, b) => {
    if (a.team !== b.team) return a.team === 'blue' ? -1 : 1;
    return (b.mvpScore || 0) - (a.mvpScore || 0);
  });

  tabSbBody.innerHTML = '';
  for (const s of sorted) {
    const tr = document.createElement('tr');
    tr.className = `team-${s.team}${s.id === myId ? ' is-me' : ''}`;
    const fireTag = s.onFire ? ' 🔥' : '';
    const tdName = document.createElement('td');
    tdName.textContent = `🍞 ${s.name}${fireTag}`;
    tr.appendChild(tdName);
    for (const val of [s.goals || 0, s.assists || 0, s.shots || 0, s.shotsOnTarget || 0, s.stuns || 0, s.mvpScore || 0]) {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    }
    tabSbBody.appendChild(tr);
  }
}

function showMatchEnd(data) {
  isTabScoreboardOpen = false;
  if (hudTabScoreboard) hudTabScoreboard.classList.add('hidden');
  setScreen('end');
  if (data.winner === 'blue') {
    endTrophy.textContent = '🏆🔵';
    endTitle.textContent = 'MAVİ TAKIM KAZANDI!';
  } else if (data.winner === 'red') {
    endTrophy.textContent = '🏆🔴';
    endTitle.textContent = 'KIRMIZI TAKIM KAZANDI!';
  } else {
    endTrophy.textContent = '🤝';
    endTitle.textContent = 'BERABERE!';
  }
  endScoreline.textContent = `${data.scores.blue} - ${data.scores.red}`;

  // MVP Card
  if (endMvpCard) {
    if (data.mvp) {
      endMvpCard.classList.remove('hidden');
      const m = data.mvp;
      endMvpCard.innerHTML = `
        <div class="mvp-left">
          <span class="mvp-crown">👑</span>
          <div>
            <div class="mvp-label">MAÇIN MVP'Sİ</div>
            <div class="mvp-name"></div>
          </div>
        </div>
        <div class="mvp-metrics">
          ⚽ ${m.goals || 0} Gol &nbsp;·&nbsp; 🎯 ${m.assists || 0} Asist &nbsp;·&nbsp; 🥅 ${m.shotsOnTarget || 0}/${m.shots || 0} Şut<br/>
          ⭐ ${m.mvpScore || 0} MVP Puanı
        </div>
      `;
      const nameEl = endMvpCard.querySelector('.mvp-name');
      if (nameEl) nameEl.textContent = `${m.name}${m.onFire ? ' 🔥' : ''}`;
    } else {
      endMvpCard.classList.add('hidden');
    }
  }

  // Play of the Match bar
  if (endBestMomentBar) {
    if (data.hasBestMoment && data.bestMomentInfo) {
      endBestMomentBar.classList.remove('hidden');
      const bm = data.bestMomentInfo;
      if (endBestMomentText) {
        endBestMomentText.textContent = `🏆 En İyi An: ${bm.scorerName} (${bm.speedKmh} km/h${bm.isFlameShot ? ' 🌶️ Alevli Şut!' : ''})`;
      }
    } else {
      endBestMomentBar.classList.add('hidden');
    }
  }

  // Detailed Stats Table
  endStatsList.innerHTML = '';
  const table = document.createElement('table');
  table.className = 'stats-table';
  table.innerHTML = `
    <thead>
      <tr>
        <th>Oyuncu</th>
        <th>⚽ Gol</th>
        <th>🎯 Asist</th>
        <th>👟 Şut</th>
        <th>🥅 İsabet</th>
        <th>🧤 Kurt.</th>
        <th>⚡ Stun</th>
        <th>⭐ Puan</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector('tbody');
  const mvpId = data.mvp?.id || null;
  for (const s of data.stats || []) {
    const tr = document.createElement('tr');
    tr.className = `team-${s.team}${s.id === mvpId ? ' is-mvp' : ''}`;
    const tdName = document.createElement('td');
    tdName.textContent = `${s.id === mvpId ? '👑 ' : '🍞 '}${s.name}${s.onFire ? ' 🔥' : ''}`;
    tr.appendChild(tdName);
    for (const val of [
      s.goals || 0,
      s.assists || 0,
      s.shots || 0,
      s.shotsOnTarget || 0,
      s.saves || 0,
      s.stuns || 0,
      s.mvpScore || 0
    ]) {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  endStatsList.appendChild(table);

  const isHost = currentLobby && currentLobby.hostId === myId;
  btnRematch.classList.toggle('hidden', !isHost);
  btnBackLobby.classList.toggle('hidden', !isHost);
}

// ---- UI Button Wiring ----
document.getElementById('btn-quick-solo').onclick = () => {
  sound.unlock();
  send({ type: 'quick_solo', sessionId, name: profile.name, cosmetic: profile.cosmetic, goalAnthem: profile.goalAnthem, goalCelebration: profile.goalCelebration });
};

document.getElementById('btn-create-lobby').onclick = () => {
  sound.unlock();
  send({ type: 'create_lobby', sessionId, name: profile.name, cosmetic: profile.cosmetic, goalAnthem: profile.goalAnthem, goalCelebration: profile.goalCelebration });
};

document.getElementById('btn-join-code').onclick = () => {
  sound.unlock();
  const code = inputRoomCode.value.trim().toUpperCase();
  if (!code) {
    showNotify('Önce bir oda kodu gir!');
    return;
  }
  send({ type: 'join_lobby', code, sessionId, name: profile.name, cosmetic: profile.cosmetic, goalAnthem: profile.goalAnthem, goalCelebration: profile.goalCelebration });
};

document.getElementById('btn-refresh-lobbies').onclick = () => send({ type: 'list_lobbies' });
if (btnRefreshLeaderboard) {
  btnRefreshLeaderboard.onclick = () => send({ type: 'get_leaderboard' });
}

document.getElementById('btn-copy-invite').onclick = async () => {
  if (!currentLobby) return;
  const url = `${location.origin}${location.pathname}?room=${currentLobby.code}`;
  try {
    await navigator.clipboard.writeText(url);
    showNotify(`Davet linki kopyalandı! (${currentLobby.code})`);
  } catch {
    showNotify(`Oda kodu: ${currentLobby.code}`);
  }
};

document.getElementById('btn-leave-lobby').onclick = () => send({ type: 'leave_lobby' });

document.querySelectorAll('[data-switch-team]').forEach((btn) => {
  btn.onclick = () => send({ type: 'switch_team', team: btn.dataset.switchTeam });
});

// HaxBall-style Host Drag-and-Drop team assignment
document.querySelectorAll('[data-drop-team]').forEach((col) => {
  col.addEventListener('dragover', (e) => {
    if (!currentLobby || currentLobby.hostId !== myId) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    col.classList.add('drop-hover');
  });
  col.addEventListener('dragleave', (e) => {
    if (!col.contains(e.relatedTarget)) {
      col.classList.remove('drop-hover');
    }
  });
  col.addEventListener('drop', (e) => {
    e.preventDefault();
    col.classList.remove('drop-hover');
    if (!currentLobby || currentLobby.hostId !== myId) return;
    const targetId = draggedPlayerId || e.dataTransfer?.getData('text/plain');
    const team = col.dataset.dropTeam;
    draggedPlayerId = null;
    if (targetId && team) {
      send({ type: 'move_player_team', targetId, team });
    }
  });
});

function emitSettings() {
  send({
    type: 'update_settings',
    settings: {
      durationSec: Number(selDuration.value),
      scoreLimit: Number(selScoreLimit.value),
      botFill: selBotFill.value,
      mapSize: selMapSize.value,
      goalSize: selGoalSize.value,
      powerupsEnabled: selPowerups ? selPowerups.value === 'true' : true,
      powerupIntervalSec: selPowerupInterval ? Number(selPowerupInterval.value) : 30,
      isPublic: selPublic.value === 'true'
    }
  });
}
selDuration.onchange = emitSettings;
selScoreLimit.onchange = emitSettings;
selBotFill.onchange = emitSettings;
selMapSize.onchange = emitSettings;
selGoalSize.onchange = emitSettings;
if (selPowerups) selPowerups.onchange = emitSettings;
if (selPowerupInterval) selPowerupInterval.onchange = emitSettings;
selPublic.onchange = emitSettings;

lobbyChatForm.onsubmit = (e) => {
  e.preventDefault();
  const text = lobbyChatInput.value.trim();
  if (!text) return;
  send({ type: 'chat', text });
  lobbyChatInput.value = '';
};

btnStartMatch.onclick = () => {
  sound.unlock();
  send({ type: 'start_match' });
};

if (btnResumeMatch) {
  btnResumeMatch.onclick = () => closeLobbyOverlay();
}

if (btnPauseMatch) {
  btnPauseMatch.onclick = () => {
    const willResume = Boolean(currentLobby?.paused);
    send({ type: 'toggle_pause', paused: !willResume });
    if (willResume) {
      closeLobbyOverlay();
    }
  };
}

if (btnRestartMatch) {
  btnRestartMatch.onclick = () => {
    sound.unlock();
    closeLobbyOverlay();
    send({ type: 'start_match' });
  };
}

if (btnStopMatch) {
  btnStopMatch.onclick = () => {
    closeLobbyOverlay();
    send({ type: 'return_to_lobby' });
  };
}

const btnHudOpenLobby = document.getElementById('btn-hud-open-lobby');
if (btnHudOpenLobby) {
  btnHudOpenLobby.onclick = () => {
    openLobbyOverlay();
    btnHudOpenLobby.blur();
  };
}

btnRematch.onclick = () => {
  sound.unlock();
  send({ type: 'start_match' });
};

btnBackLobby.onclick = () => send({ type: 'return_to_lobby' });

if (btnWatchBestMoment) {
  btnWatchBestMoment.onclick = () => {
    sound.unlock();
    send({ type: 'watch_best_moment' });
  };
}

document.getElementById('btn-back-home').onclick = () => send({ type: 'leave_lobby' });

document.getElementById('btn-hud-lobby').onclick = () => {
  if (currentLobby && currentLobby.hostId === myId) {
    send({ type: 'return_to_lobby' });
  } else {
    send({ type: 'leave_lobby' });
  }
};

function updateCameraModeButton() {
  const labels = {
    follow: '📷 Takip',
    ball: '📷 Top',
    stadium: '📷 Saha',
    free: '🎥 Fare'
  };
  btnCamMode.textContent = labels[renderer.cameraMode] || '📷 Takip';
}

btnCamMode.onclick = () => {
  const order = ['follow', 'ball', 'stadium', 'free'];
  const next = order[(order.indexOf(renderer.cameraMode) + 1) % order.length];
  renderer.cycleCameraMode(next);
  updateCameraModeButton();
  btnCamMode.blur();
};

function updateMuteUI(muted) {
  if (btnMutePopover) {
    btnMutePopover.textContent = muted ? '🔇 Sesi Aç (M)' : '🔊 Sesi Kapat (M)';
  }
}

if (btnMutePopover) {
  btnMutePopover.onclick = () => {
    const muted = sound.toggleMute();
    updateMuteUI(muted);
    btnMutePopover.blur();
  };
}

let showControlsGuide = localStorage.getItem('tost_show_controls') !== 'false';
function applyControlsGuideUI() {
  if (hudControls) hudControls.classList.toggle('hidden', !showControlsGuide);
  if (btnToggleControls) {
    btnToggleControls.textContent = showControlsGuide
      ? '⌨️ Tuş Rehberi: Açık (H)'
      : '⌨️ Tuş Rehberi: Kapalı (H)';
  }
}
applyControlsGuideUI();

if (btnToggleControls) {
  btnToggleControls.onclick = () => {
    showControlsGuide = !showControlsGuide;
    localStorage.setItem('tost_show_controls', String(showControlsGuide));
    applyControlsGuideUI();
    btnToggleControls.blur();
  };
}

// ---- Settings Popover Wiring ----
const initGoalPct = Math.round(sound.goalAnthemVolume * 100);
const initSfxPct = Math.round(sound.sfxVolume * 100);
sliderGoalVol.value = String(initGoalPct);
lblGoalVol.textContent = `${initGoalPct}%`;
sliderSfxVol.value = String(initSfxPct);
lblSfxVol.textContent = `${initSfxPct}%`;

btnSoundToggle.onclick = (e) => {
  e.stopPropagation();
  sound.unlock();
  soundPopover.classList.toggle('hidden');
  btnSoundToggle.blur();
};

soundPopover.onclick = (e) => e.stopPropagation();
document.addEventListener('click', () => {
  soundPopover.classList.add('hidden');
});

sliderGoalVol.oninput = () => {
  sound.unlock();
  const pct = Number(sliderGoalVol.value);
  lblGoalVol.textContent = `${pct}%`;
  sound.setGoalAnthemVolume(pct / 100);
};

sliderSfxVol.oninput = () => {
  sound.unlock();
  const pct = Number(sliderSfxVol.value);
  lblSfxVol.textContent = `${pct}%`;
  sound.setSfxVolume(pct / 100);
};

function syncSensUI(mult) {
  const pct = String(Math.round(mult * 100));
  const txt = `${mult.toFixed(1)}x`;
  if (sliderPopoverSens) sliderPopoverSens.value = pct;
  if (lblPopoverSens) lblPopoverSens.textContent = txt;
}
syncSensUI(renderer.freeCamSensitivity);

if (sliderPopoverSens) {
  sliderPopoverSens.oninput = () => {
    const saved = renderer.setFreeCamSensitivity(Number(sliderPopoverSens.value) / 100);
    syncSensUI(saved);
  };
  sliderPopoverSens.onchange = () => sliderPopoverSens.blur();
}

if (selGfxQuality) {
  selGfxQuality.value = renderer.graphicsQuality || 'high';
  selGfxQuality.onchange = () => {
    renderer.setGraphicsQuality(selGfxQuality.value);
    selGfxQuality.blur();
  };
}

window.addEventListener('pointerdown', () => sound.unlock(), { once: true });

// ---- Keyboard Input & Camera-Relative Movement ----
function isTypingInInput() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function buildInputPayload() {
  let screenForward = 0;
  let screenRight = 0;

  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) screenForward += 1;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) screenForward -= 1;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) screenRight += 1;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) screenRight -= 1;

  const basis = renderer.getCameraBasisXZ();
  let moveX = basis.forwardX * screenForward + basis.rightX * screenRight;
  let moveZ = basis.forwardZ * screenForward + basis.rightZ * screenRight;
  const len = Math.hypot(moveX, moveZ);
  if (len > 1) {
    moveX /= len;
    moveZ /= len;
  }

  return {
    type: 'input',
    moveX: Math.round(moveX * 1000) / 1000,
    moveZ: Math.round(moveZ * 1000) / 1000,
    sprint: keysDown.has('ShiftLeft') || keysDown.has('ShiftRight'),
    jumpSeq
  };
}

const lastSentInput = { mx: 0, mz: 0, sprint: false, jumpSeq: 0, at: 0 };
function maybeSendInput(force = false) {
  if (!isInMatch) return;
  const p = buildInputPayload();
  const now = performance.now();
  const changed =
    Math.abs(p.moveX - lastSentInput.mx) > 0.015 ||
    Math.abs(p.moveZ - lastSentInput.mz) > 0.015 ||
    p.sprint !== lastSentInput.sprint ||
    p.jumpSeq !== lastSentInput.jumpSeq;
  const moving = p.moveX !== 0 || p.moveZ !== 0;
  const elapsed = now - lastSentInput.at;
  if (force || changed || (moving && elapsed >= 33) || elapsed >= 250) {
    lastSentInput.mx = p.moveX;
    lastSentInput.mz = p.moveZ;
    lastSentInput.sprint = p.sprint;
    lastSentInput.jumpSeq = p.jumpSeq;
    lastSentInput.at = now;
    send(p);
  }
}

if (ingameChatForm && ingameChatInput) {
  const submitGameChat = () => {
    if (!isGameChatOpen) return;
    if (performance.now() - gameChatOpenedAt < 120) return;
    const text = ingameChatInput.value.trim();
    if (text) {
      send({ type: 'chat', text });
    }
    closeGameChat();
  };

  ingameChatForm.onsubmit = (e) => {
    e.preventDefault();
    submitGameChat();
  };

  ingameChatInput.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape' || e.code === 'Escape') {
      e.preventDefault();
      closeGameChat();
      return;
    }
    if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      submitGameChat();
    }
  });

  ingameChatInput.addEventListener('blur', () => {
    if (isGameChatOpen && performance.now() - gameChatOpenedAt > 250) {
      closeGameChat();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    if (isGameChatOpen && ingameChatInput) {
      setTimeout(() => {
        if (isGameChatOpen) ingameChatInput.focus();
      }, 0);
    }
  });
}

window.addEventListener('keydown', (e) => {
  const isEscKey = e.key === 'Escape' || e.code === 'Escape';
  if (isEscKey && modalWardrobe && !modalWardrobe.classList.contains('hidden')) {
    e.preventDefault();
    e.stopPropagation();
    closeWardrobe();
    return;
  }
  if (isInMatch && isGameChatOpen && isEscKey) {
    e.preventDefault();
    e.stopPropagation();
    closeGameChat();
    return;
  }
  if (isInMatch && isEscKey && !e.repeat) {
    if (isLobbyOverlayOpen) {
      e.preventDefault();
      e.stopPropagation();
      closeLobbyOverlay();
      return;
    }
    if (!isTypingInInput()) {
      e.preventDefault();
      e.stopPropagation();
      openLobbyOverlay();
      return;
    }
  }
  const isEnterKey = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter';
  if (isInMatch && isLobbyOverlayOpen) {
    if (!isTypingInInput() && isEnterKey && !e.repeat) {
      e.preventDefault();
      lobbyChatInput?.focus();
    }
    return;
  }
  if (isInMatch && !isGameChatOpen && !isTypingInInput() && (isEnterKey || e.code === 'KeyT') && !e.repeat) {
    e.preventDefault();
    e.stopPropagation();
    openGameChat();
    return;
  }
  if (!isInMatch && !screenLobby.classList.contains('hidden') && !isTypingInInput() && isEnterKey && !e.repeat) {
    e.preventDefault();
    lobbyChatInput?.focus();
    return;
  }
  if (isTypingInInput()) return;
  sound.unlock();

  if (isInMatch && !isLobbyOverlayOpen && !isTypingInInput() && e.code === 'Tab') {
    e.preventDefault();
    if (!isTabScoreboardOpen) {
      isTabScoreboardOpen = true;
      if (hudTabScoreboard) hudTabScoreboard.classList.remove('hidden');
      if (latestGameState) renderTabScoreboard(latestGameState);
    }
    return;
  }

  if (isInMatch && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }

  keysDown.add(e.code);

  if (isInMatch && e.code === 'Space' && !e.repeat) {
    if (latestGameState?.phase === 'goal_replay' || latestGameState?.phase === 'best_moment') {
      send({ type: 'skip_replay' });
    } else {
      jumpSeq++;
      maybeSendInput(true);
    }
  } else if (isInMatch) {
    maybeSendInput(false);
  }

  if (isInMatch && !e.repeat) {
    if (e.code === 'KeyE') {
      send({ type: 'use_powerup' });
    } else if (e.code === 'KeyP') {
      if (currentLobby && currentLobby.hostId === myId) {
        send({ type: 'toggle_pause' });
      }
    } else if (e.code === 'KeyQ') {
      send({ type: 'emote', emoji: '👊' });
    } else if (e.code === 'KeyF') {
      renderer.toggleFreeCam();
      updateCameraModeButton();
    } else if (e.code === 'KeyC') {
      renderer.cycleCameraMode(renderer.cameraMode === 'ball' ? 'follow' : 'ball');
      updateCameraModeButton();
    } else if (e.code === 'KeyV') {
      renderer.cycleCameraMode(renderer.cameraMode === 'stadium' ? 'follow' : 'stadium');
      updateCameraModeButton();
    } else if (e.code === 'KeyM') {
      const muted = sound.toggleMute();
      updateMuteUI(muted);
    } else if (e.code === 'KeyH') {
      showControlsGuide = !showControlsGuide;
      localStorage.setItem('tost_show_controls', String(showControlsGuide));
      applyControlsGuideUI();
    } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      send({ type: 'quick_chat', slot: Number(e.code.replace('Digit', '')) });
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Tab' && isTabScoreboardOpen) {
    isTabScoreboardOpen = false;
    if (hudTabScoreboard) hudTabScoreboard.classList.add('hidden');
  }
  keysDown.delete(e.code);
  if (isInMatch) maybeSendInput(false);
});

window.addEventListener('blur', () => {
  if (isTabScoreboardOpen) {
    isTabScoreboardOpen = false;
    if (hudTabScoreboard) hudTabScoreboard.classList.add('hidden');
  }
  keysDown.clear();
  if (isInMatch) maybeSendInput(true);
});

// Smart delta/throttled input sender (30Hz max when moving, 4Hz keepalive when idle)
setInterval(() => {
  if (!isInMatch) return;
  maybeSendInput(false);
}, 33);

// ---- Render Loop ----
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  renderer.update(dt, latestGameState, myId, isInMatch, keysDown);

  if (isInMatch && latestGameState) {
    const ind = renderer.getBallScreenIndicator();
    if (ind.visible) {
      ballIndicator.classList.remove('hidden');
      ballIndicator.style.left = `${ind.screenX}%`;
      ballIndicator.style.top = `${ind.screenY}%`;
    } else {
      ballIndicator.classList.add('hidden');
    }
  } else {
    ballIndicator.classList.add('hidden');
  }
}

connectWS();
requestAnimationFrame(animate);
