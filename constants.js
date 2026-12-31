export const TICK_RATE = 60;
export const BROADCAST_RATE = 30;
export const FIXED_DT = 1 / TICK_RATE;

export const MAP_PRESETS = {
  normal: {
    id: 'normal',
    label: 'Normal (64×96)',
    halfWidth: 32,
    halfLength: 48,
    height: 26,
    cornerRadius: 14,
    wallCurveBottom: 5.5,
    wallCurveTop: 12.5
  },
  large: {
    id: 'large',
    label: 'Büyük (84×124)',
    halfWidth: 42,
    halfLength: 62,
    height: 30,
    cornerRadius: 17,
    wallCurveBottom: 6.2,
    wallCurveTop: 14.0
  },
  mega: {
    id: 'mega',
    label: 'Dev Stadyum (104×152)',
    halfWidth: 52,
    halfLength: 76,
    height: 34,
    cornerRadius: 20,
    wallCurveBottom: 7.0,
    wallCurveTop: 16.0
  }
};

export const GOAL_PRESETS = {
  normal: { id: 'normal', label: 'Normal Kale', goalHalfWidth: 8.4, goalHeight: 8.2, goalDepth: 6.5 },
  large: { id: 'large', label: 'Büyük Kale', goalHalfWidth: 11.4, goalHeight: 10.2, goalDepth: 7.5 },
  mega: { id: 'mega', label: 'Dev Kale', goalHalfWidth: 14.8, goalHeight: 12.2, goalDepth: 8.5 }
};

export function computeArenaConfig(mapSize = 'normal', goalSize = 'normal') {
  const m = MAP_PRESETS[mapSize] || MAP_PRESETS.normal;
  const g = GOAL_PRESETS[goalSize] || GOAL_PRESETS.normal;
  const hw = m.halfWidth;
  const hl = m.halfLength;
  const padX1 = Math.round(hw * 0.69);
  const padX2 = Math.round(hw * 0.78);
  const padZ1 = Math.round(hl * 0.63);
  const padZ2 = Math.round(hl * 0.21);
  return {
    mapSize: m.id,
    goalSize: g.id,
    halfWidth: hw,
    halfLength: hl,
    height: m.height,
    cornerRadius: m.cornerRadius,
    wallCurveBottom: m.wallCurveBottom,
    wallCurveTop: m.wallCurveTop,
    goalHalfWidth: Math.min(g.goalHalfWidth, hw - m.cornerRadius - 1),
    goalHeight: g.goalHeight,
    goalDepth: g.goalDepth,
    boostPadPositions: [
      { x: -padX1, z: -padZ1 },
      { x: padX1, z: -padZ1 },
      { x: -padX2, z: -padZ2 },
      { x: padX2, z: -padZ2 },
      { x: -padX2, z: padZ2 },
      { x: padX2, z: padZ2 },
      { x: -padX1, z: padZ1 },
      { x: padX1, z: padZ1 }
    ]
  };
}

export const ARENA = computeArenaConfig('normal', 'normal');

export const PLAYER = {
  radius: 1.35,
  height: 2.3,
  walkSpeed: 22.0,
  sprintSpeed: 35.5,
  groundAccel: 58,
  sprintAccel: 86,
  butterCoastDrag: 0.968,
  airAccel: 32,
  gravity: 34,
  jumpVelocity: 15.6,
  airDashSpeed: 40.0,
  airDashUpVelocity: 8.2,
  airDashDuration: 0.28,
  coyoteTime: 0.12,
  jumpBufferTime: 0.1,
  maxStamina: 100,
  staminaDrain: 30,
  staminaRegen: 26,
  staminaRegenDelay: 0.42,
  staminaMinToStart: 8
};

export const BALL = {
  radius: 2.25,
  gravity: 29,
  groundBounce: 0.56,
  wallBounce: 0.68,
  groundDrag: 0.984,
  rollingDecel: 3.6,
  stopSpeed: 0.25,
  bounceStopVy: 2.8,
  airDrag: 0.994,
  maxSpeed: 68
};

export const BOOST_PADS = {
  radius: 1.65,
  staminaRestore: 45,
  respawnTime: 7,
  positions: [
    { x: -22, z: -30 },
    { x: 22, z: -30 },
    { x: -25, z: -10 },
    { x: 25, z: -10 },
    { x: -25, z: 10 },
    { x: 25, z: 10 },
    { x: -22, z: 30 },
    { x: 22, z: 30 }
  ]
};

export const COSMETICS = {
  breadStyles: [
    { id: 'acik', label: 'Açık Ekmek', crust: '#c98e46', crumb: '#f6d899', grill: '#9c6327' },
    { id: 'altin', label: 'Altın Tost', crust: '#9e5d1e', crumb: '#e8b963', grill: '#6b3910' },
    { id: 'kitir', label: 'Kıtır Kıtır', crust: '#6e3710', crumb: '#c98c3e', grill: '#3d1c07' }
  ],
  toppings: [
    { id: 'kasar', label: 'Bol Kaşar' },
    { id: 'sucuk', label: 'Sucuklu' },
    { id: 'tereyagi', label: 'Tereyağı' },
    { id: 'biber', label: 'Acı Biber' },
    { id: 'gozluk', label: 'Gözlük' },
    { id: 'tac', label: 'Tost Kralı' }
  ]
};

export const QUICK_CHATS = {
  1: 'Güzel Pas!',
  2: 'Harika Gol!',
  3: 'Kaşar Eridi!',
  4: 'Pardon!'
};

export const BOT_NAMES = [
  'Bot Sucuk',
  'Bot Çift Kaşar',
  'Bot Ayvalık',
  'Bot Yengen',
  'Bot Bazlama',
  'Bot Kumru'
];

export const DEFAULT_NAMES = [
  'KaşarlıTost',
  'SucukluTost',
  'ÇiftKaşar',
  'AyvalıkTostu',
  'KıtırEkmek',
  'Tereyağlı'
];

export const DEFAULT_SETTINGS = {
  durationSec: 180,
  scoreLimit: 5,
  botFill: '2v2',
  mapSize: 'normal',
  goalSize: 'normal',
  powerupsEnabled: true,
  powerupIntervalSec: 30,
  isPublic: true
};

export const POWERUPS = {
  magnet: {
    id: 'magnet',
    name: '🧲 Kaşar Mıknatısı',
    short: 'MIKNATIS',
    desc: 'Topu alanın içindeyken kendine çeker!',
    duration: 8.0,
    radius: 17.5,
    pullAccel: 46,
    color: '#00e5ff',
    colorHex: 0x00e5ff
  },
  giant: {
    id: 'giant',
    name: '🦖 Dev Tost',
    short: 'DEV TOST',
    desc: 'Kocaman ol, hitbox & şut gücün büyüsün!',
    duration: 10.0,
    scale: 1.85,
    kickMult: 1.28,
    color: '#ff9500',
    colorHex: 0xff9500
  },
  stun_dash: {
    id: 'stun_dash',
    name: '⚡ Şok Dashi',
    short: 'ŞOK VURUŞU',
    desc: 'Topa vurduğunda topun etrafındaki rakipler 3.5 sn şok yer!',
    duration: 10.0,
    shockRadius: 18.0,
    stunDuration: 3.5,
    color: '#ffe600',
    colorHex: 0xffe600
  },
  flame_shot: {
    id: 'flame_shot',
    name: '🌶️ Alevli Sucuk Şutu',
    short: 'SUCUK ŞUTU',
    desc: 'Sonraki vuruşta top alev alıp 2x roket hızla uçar!',
    duration: 10.0,
    kickMult: 1.95,
    maxBallSpeed: 88,
    fireDuration: 2.4,
    color: '#ff3d00',
    colorHex: 0xff3d00
  },
  shrink_curse: {
    id: 'shrink_curse',
    name: '🤏 Kırıntı Laneti',
    short: 'KIRINTI LANETİ',
    desc: 'En yakın rakibi 6 sn minicik kırıntı tost yapar!',
    duration: 6.0,
    scale: 0.52,
    kickMult: 0.68,
    color: '#c026d3',
    colorHex: 0xc026d3
  },
  butter_turbo: {
    id: 'butter_turbo',
    name: '🧈 Tereyağı Turbo',
    short: 'TURBO',
    desc: '7 sn boyunca +%38 hız ve sınırsız sprint!',
    duration: 7.0,
    speedMult: 1.38,
    color: '#ffdf3b',
    colorHex: 0xffdf3b
  },
  cheese_freeze: {
    id: 'cheese_freeze',
    name: '❄️ Donmuş Kaşar',
    short: 'BUZ KAŞAR',
    desc: 'Topu 2.8 sn havada/yerde dondurur, takımın kırıp şut çeker!',
    duration: 2.8,
    color: '#38bdf8',
    colorHex: 0x38bdf8
  },
  cheese_wall: {
    id: 'cheese_wall',
    name: '🧱 Kaşar Duvarı',
    short: 'KALE KALKANI',
    desc: '6.5 sn boyunca kendi kalene kaşar kalkanı örer!',
    duration: 6.5,
    color: '#f59e0b',
    colorHex: 0xf59e0b
  }
};

export const POWERUP_IDS = [
  'magnet',
  'giant',
  'stun_dash',
  'flame_shot',
  'shrink_curse',
  'butter_turbo',
  'cheese_freeze',
  'cheese_wall'
];
export const POWERUP_BOX = { radius: 2.15, x: 0, z: 0 };
export const EMOTE_SLOTS = { 1: '👊', 2: '🔥', 3: '😂', 4: '👏', fist: '👊' };

export const GOAL_ANTHEMS = [
  { id: 'demba_ba', name: '🦅 Demba Ba', url: './demba_ba.mp3' },
  { id: 'cehennem', name: '🔥 Cehennem', url: './cehennem.mp3' },
  { id: 'askin_olayim', name: '🦁 Aşkın Olayım', url: './askin_olayim.mp3' },
  { id: 'wimoweh', name: '🐒 A-Wimoweh', url: './wimoweh.mp3' },
  { id: 'cingenem', name: '💃 Çingenem', url: './cingenem.mp3' },
  { id: 'malibu_hyena', name: '🐺 Animal (Hyena)', url: './malibu_hyena.m4a' },
  { id: 'stadyum_bando', name: '🎺 Stadyum Bando', url: './stadyum_bando.mp3' },
  { id: 'club_bass', name: '⚡ Club Bass', url: './club_bass.mp3' },
  { id: 'trap_808', name: '💣 Trap 808', url: './trap_808.mp3' },
  { id: 'nossa_nossa', name: '🇧🇷 Nossa Nossa', url: './nossa_nossa.mp3' },
  { id: 'none', name: '📢 Sadece Gol Sesi', url: null }
];

export const GOAL_CELEBRATIONS = [
  { id: 'siuu', name: '🐐 SIUUU!' },
  { id: 'halay', name: '🇹🇷 Tost Halayı' },
  { id: 'takla', name: '🤸 Takla + Headspin' },
  { id: 'random', name: '🎲 Rastgele' }
];
