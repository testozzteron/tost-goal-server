import * as THREE from 'three';
import { BALL, COSMETICS, PLAYER, POWERUPS, computeArenaConfig } from './constants.js';

function createMysteryBoxTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Vibrant radial gold-orange sunburst base
  const bg = ctx.createRadialGradient(256, 256, 30, 256, 256, 350);
  bg.addColorStop(0, '#fff380');
  bg.addColorStop(0.55, '#ffaa00');
  bg.addColorStop(1, '#e64900');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sunburst rays
  ctx.save();
  ctx.translate(256, 256);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-26, -340);
    ctx.lineTo(26, -340);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Embossed metallic gold frame & corner rivets
  ctx.strokeStyle = '#fff5b8';
  ctx.lineWidth = 28;
  ctx.strokeRect(22, 22, 468, 468);
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 8;
  ctx.strokeRect(42, 42, 428, 428);

  for (const cx of [74, 438]) {
    for (const cy of [74, 438]) {
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Big bold 3D-extruded Question Mark (?)
  ctx.font = '900 320px "Outfit", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(67, 20, 7, 0.55)';
  ctx.fillText('?', 268, 286);
  ctx.lineWidth = 24;
  ctx.strokeStyle = '#431407';
  ctx.strokeText('?', 256, 272);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', 256, 266);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPitchTextures() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d');

  // Matching roughness map: matte grass (#b8b8b8), super glossy melted butter (#1c1c1c)!
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 768;
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, 512, 768);

  // Vibrant mowed stadium football grass stripes
  const stripeCount = 14;
  const stripeH = canvas.height / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2fa84d' : '#269140';
    ctx.fillRect(0, i * stripeH, canvas.width, stripeH + 1);
  }

  // Fine organic grass-blade micro-grain
  for (let i = 0; i < 4200; i++) {
    const gx = Math.random() * canvas.width;
    const gy = Math.random() * canvas.height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.055)' : 'rgba(8, 45, 18, 0.08)';
    ctx.fillRect(gx, gy, 2 + Math.random() * 2, 5 + Math.random() * 6);
  }

  // Melted golden butter glaze across the pitch
  const butterWash = ctx.createRadialGradient(512, 768, 80, 512, 768, 760);
  butterWash.addColorStop(0, 'rgba(255, 226, 98, 0.25)');
  butterWash.addColorStop(0.62, 'rgba(255, 210, 66, 0.16)');
  butterWash.addColorStop(1, 'rgba(255, 194, 30, 0.32)');
  ctx.fillStyle = butterWash;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Glossy melted butter puddles (drawn onto BOTH albedo + glossy roughnessMap!)
  for (let i = 0; i < 48; i++) {
    const bx = 85 + Math.random() * (canvas.width - 170);
    const by = 105 + Math.random() * (canvas.height - 210);
    const rx = 26 + Math.random() * 82;
    const ry = 16 + Math.random() * 54;
    const rot = Math.random() * Math.PI;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    grad.addColorStop(0, 'rgba(255, 246, 168, 0.46)');
    grad.addColorStop(0.6, 'rgba(255, 218, 78, 0.24)');
    grad.addColorStop(1, 'rgba(255, 215, 74, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    rctx.save();
    rctx.translate(bx * 0.5, by * 0.5);
    rctx.rotate(rot);
    const rgrad = rctx.createRadialGradient(0, 0, 2, 0, 0, rx * 0.5);
    rgrad.addColorStop(0, 'rgba(22, 22, 22, 0.92)');
    rgrad.addColorStop(1, 'rgba(168, 168, 168, 0)');
    rctx.fillStyle = rgrad;
    rctx.beginPath();
    rctx.ellipse(0, 0, rx * 0.5, ry * 0.5, 0, 0, Math.PI * 2);
    rctx.fill();
    rctx.restore();
  }

  // Crisp white stadium pitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 10;
  const padX = 56;
  const padY = 54;
  ctx.strokeRect(padX, padY, canvas.width - padX * 2, canvas.height - padY * 2);

  // Corner quarter-arcs
  const cornerR = 46;
  ctx.beginPath(); ctx.arc(padX, padY, cornerR, 0, Math.PI / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(canvas.width - padX, padY, cornerR, Math.PI / 2, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(canvas.width - padX, canvas.height - padY, cornerR, Math.PI, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(padX, canvas.height - padY, cornerR, Math.PI * 1.5, Math.PI * 2); ctx.stroke();

  // Midfield line
  ctx.beginPath();
  ctx.moveTo(padX, canvas.height / 2);
  ctx.lineTo(canvas.width - padX, canvas.height / 2);
  ctx.stroke();

  // Center circle + golden inner accent ring
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 136, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 214, 72, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 10;

  // Center spot (golden butter pat!)
  ctx.fillStyle = '#fff08a';
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 18, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes & penalty arcs (ceza yayı)
  const boxW = 500;
  const boxH = 235;
  ctx.strokeRect((canvas.width - boxW) / 2, padY, boxW, boxH);
  ctx.strokeRect((canvas.width - boxW) / 2, canvas.height - padY - boxH, boxW, boxH);
  ctx.beginPath();
  ctx.arc(canvas.width / 2, padY + boxH - 42, 92, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height - padY - boxH + 42, 92, 1.22 * Math.PI, 1.78 * Math.PI);
  ctx.stroke();

  // Goal areas
  const gW = 310;
  const gH = 98;
  ctx.strokeRect((canvas.width - gW) / 2, padY, gW, gH);
  ctx.strokeRect((canvas.width - gW) / 2, canvas.height - padY - gH, gW, gH);

  // Subtle team tint near goal mouths
  const blueGrad = ctx.createLinearGradient(0, padY, 0, padY + 230);
  blueGrad.addColorStop(0, 'rgba(56, 152, 255, 0.26)');
  blueGrad.addColorStop(1, 'rgba(56, 152, 255, 0)');
  ctx.fillStyle = blueGrad;
  ctx.fillRect(padX, padY, canvas.width - padX * 2, 230);

  const redGrad = ctx.createLinearGradient(0, canvas.height - padY, 0, canvas.height - padY - 230);
  redGrad.addColorStop(0, 'rgba(255, 76, 76, 0.26)');
  redGrad.addColorStop(1, 'rgba(255, 76, 76, 0)');
  ctx.fillStyle = redGrad;
  ctx.fillRect(padX, canvas.height - padY - 230, canvas.width - padX * 2, 230);

  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;
  return { map, roughnessMap };
}

function createGrillPlateTextures() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d');

  ctx.fillStyle = '#181a20';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, 512, 512);

  // Classic Turkish tost makinesi parallel cast-iron grill ribs + matching bump height
  for (let y = 0; y < 512; y += 28) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 28);
    grad.addColorStop(0, '#0d0f14');
    grad.addColorStop(0.32, '#3d4350');
    grad.addColorStop(0.52, '#555d6e');
    grad.addColorStop(0.75, '#2b303a');
    grad.addColorStop(1, '#0f1116');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 512, 28);

    const bgrad = bctx.createLinearGradient(0, y, 0, y + 28);
    bgrad.addColorStop(0, '#101010');
    bgrad.addColorStop(0.45, '#f0f0f0');
    bgrad.addColorStop(0.55, '#ffffff');
    bgrad.addColorStop(1, '#101010');
    bctx.fillStyle = bgrad;
    bctx.fillRect(0, y, 512, 28);
  }

  // Cast-iron micro-speckle texture
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 5);
  return { map, bumpMap };
}

function createBrushedInoxTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#cfd6df');
  grad.addColorStop(0.5, '#eef2f7');
  grad.addColorStop(1, '#bcc5d1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const alpha = 0.03 + Math.random() * 0.06;
    ctx.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,30,45,${alpha})`;
    ctx.fillRect(0, y, 512, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createKitchenCounterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#252d3d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dark granite/marble speckles & veins
  const tones = ['rgba(255,255,255,0.06)', 'rgba(148,163,184,0.08)', 'rgba(15,23,42,0.18)', 'rgba(255,214,130,0.05)'];
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = tones[i % tones.length];
    const sz = 1 + Math.random() * 3.2;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, sz, sz);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, Math.random() * 512);
    ctx.bezierCurveTo(170, Math.random() * 512, 340, Math.random() * 512, 512, Math.random() * 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createToasterLogoTexture(subtitle = 'ÇİFT KAŞAR · DÖKÜM IZGARA') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1c1f26';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#ffca2c';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 996, 228);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 84px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TOST-MATİK 3000', 512, 108);

  ctx.fillStyle = '#ffca2c';
  ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, 512, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createThermostatDialTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a1e26';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  const labels = ['0', '1', '2', '3', 'MAX'];
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  labels.forEach((lbl, i) => {
    const angle = (-Math.PI * 0.78) + (i / (labels.length - 1)) * (Math.PI * 1.56);
    const rx = 128 + Math.cos(angle) * 84;
    const ry = 128 + Math.sin(angle) * 84;
    ctx.fillStyle = lbl === 'MAX' ? '#ff4d4d' : '#f8fafc';
    ctx.fillText(lbl, rx, ry);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createKasarBallTextures() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#dcdcdc';
  bctx.fillRect(0, 0, 512, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ffec7a');
  grad.addColorStop(0.45, '#ffcb2e');
  grad.addColorStop(1, '#eb9800');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Creamy melted kaşar swirls & cheese-pull streaks
  ctx.fillStyle = 'rgba(255, 252, 215, 0.28)';
  for (let i = 0; i < 32; i++) {
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 512,
      Math.random() * 256,
      18 + Math.random() * 40,
      6 + Math.random() * 14,
      Math.random() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // 3D-shaded kaşar air pockets (dark inner rim + bright highlight + bump pit)
  for (let i = 0; i < 58; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const r = 4.5 + Math.random() * 13;

    const pit = ctx.createRadialGradient(x + r * 0.2, y + r * 0.2, r * 0.1, x, y, r);
    pit.addColorStop(0, 'rgba(175, 96, 0, 0.62)');
    pit.addColorStop(0.7, 'rgba(218, 136, 0, 0.45)');
    pit.addColorStop(1, 'rgba(255, 232, 120, 0)');
    ctx.fillStyle = pit;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 248, 196, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.88, Math.PI * 0.9, Math.PI * 1.8);
    ctx.stroke();

    const bpit = bctx.createRadialGradient(x, y, 1, x, y, r);
    bpit.addColorStop(0, '#222222');
    bpit.addColorStop(1, '#dcdcdc');
    bctx.fillStyle = bpit;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}

const breadTextureCache = new Map();
function getBreadTextures(styleId) {
  if (breadTextureCache.has(styleId)) return breadTextureCache.get(styleId);
  const style = COSMETICS.breadStyles.find((b) => b.id === styleId) || COSMETICS.breadStyles[1];

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, 512, 512);

  // Caramelized outer crust
  ctx.fillStyle = style.crust;
  ctx.fillRect(0, 0, 512, 512);

  // Warm toasted bread crumb with soft inner vignette
  ctx.fillStyle = style.crumb;
  ctx.beginPath();
  ctx.roundRect(36, 36, 440, 440, 52);
  ctx.fill();

  const vig = ctx.createRadialGradient(256, 256, 90, 256, 256, 265);
  vig.addColorStop(0, 'rgba(255, 244, 200, 0.16)');
  vig.addColorStop(1, 'rgba(92, 42, 6, 0.28)');
  ctx.fillStyle = vig;
  ctx.beginPath();
  ctx.roundRect(36, 36, 440, 440, 52);
  ctx.fill();

  // Layered porous bread crumb grain
  for (let i = 0; i < 420; i++) {
    const px = 52 + Math.random() * 408;
    const py = 52 + Math.random() * 408;
    const pr = 1.6 + Math.random() * 5.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 246, 210, 0.16)' : 'rgba(110, 55, 8, 0.16)';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = i % 3 === 0 ? '#e0e0e0' : '#787878';
    bctx.beginPath();
    bctx.arc(px, py, pr, 0, Math.PI * 2);
    bctx.fill();
  }

  // Sizzling diagonal Turkish tost makinesi pressed grill char stripes + bump grooves
  ctx.lineCap = 'round';
  bctx.lineCap = 'round';
  for (let offset = -240; offset <= 320; offset += 110) {
    // Soft toasted amber halo
    ctx.strokeStyle = 'rgba(145, 70, 10, 0.35)';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(48, 256 + offset);
    ctx.lineTo(464, 96 + offset);
    ctx.stroke();

    // Dark pressed grill char core
    ctx.strokeStyle = style.grill;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(48, 256 + offset);
    ctx.lineTo(464, 96 + offset);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Pressed groove on bump map
    bctx.strokeStyle = '#303030';
    bctx.lineWidth = 28;
    bctx.beginPath();
    bctx.moveTo(48, 256 + offset);
    bctx.lineTo(464, 96 + offset);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const pair = { map, bumpMap };
  breadTextureCache.set(styleId, pair);
  return pair;
}

const emoteTextureCache = new Map();
function getEmoteTexture(emoji) {
  if (emoteTextureCache.has(emoji)) return emoteTextureCache.get(emoji);
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  // Speech-bubble circle with tail
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = 'rgba(18, 22, 34, 0.92)';
  ctx.beginPath();
  ctx.arc(96, 86, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(78, 146);
  ctx.lineTo(96, 178);
  ctx.lineTo(114, 146);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#ffd02b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(96, 86, 68, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '82px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 96, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  emoteTextureCache.set(emoji, tex);
  return tex;
}

function createNameSprite(name, team) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = team === 'blue' ? 'rgba(20, 95, 220, 0.85)' : 'rgba(215, 42, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 300, 52, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 16), 160, 37);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.8, 0.86, 1);
  sprite.position.set(0, 3.3, 0);
  sprite.renderOrder = 10;
  return sprite;
}

function createToastMesh(playerData) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.15;
  root.add(bodyPivot);

  const styleId = playerData.cosmetic?.bread || 'altin';
  const toppingId = playerData.cosmetic?.topping || 'kasar';
  const breadStyle = COSMETICS.breadStyles.find((b) => b.id === styleId) || COSMETICS.breadStyles[1];
  const breadTex = getBreadTextures(styleId);

  const breadFaceMat = new THREE.MeshStandardMaterial({
    map: breadTex.map,
    bumpMap: breadTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.68,
    metalness: 0.05
  });
  const crustMat = new THREE.MeshStandardMaterial({
    color: breadStyle.crust,
    roughness: 0.8
  });

  const sliceGeo = new THREE.BoxGeometry(1.85, 2.05, 0.36);
  const sliceMats = [crustMat, crustMat, crustMat, crustMat, breadFaceMat, breadFaceMat];

  const frontSlice = new THREE.Mesh(sliceGeo, sliceMats);
  frontSlice.position.z = 0.28;
  frontSlice.castShadow = true;
  frontSlice.receiveShadow = true;
  bodyPivot.add(frontSlice);

  const backSlice = new THREE.Mesh(sliceGeo, sliceMats);
  backSlice.position.z = -0.28;
  backSlice.castShadow = true;
  backSlice.receiveShadow = true;
  bodyPivot.add(backSlice);

  const cheeseMat = new THREE.MeshStandardMaterial({
    color: 0xffd02b,
    emissive: 0x3b2200,
    roughness: 0.32,
    metalness: 0.08
  });
  const cheeseFill = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.92, 0.28), cheeseMat);
  cheeseFill.castShadow = true;
  bodyPivot.add(cheeseFill);

  const dripGeo = new THREE.SphereGeometry(0.24, 10, 10);
  const dripPositions = [
    [-0.96, 0.45, 0.02],
    [0.95, 0.2, 0.02],
    [-0.5, 0.98, 0.04],
    [0.65, -0.55, 0.02]
  ];
  for (const [dx, dy, dz] of dripPositions) {
    const drip = new THREE.Mesh(dripGeo, cheeseMat);
    drip.position.set(dx, dy, dz);
    drip.scale.set(0.9, 1.25, 0.85);
    bodyPivot.add(drip);
  }

  const teamColor = playerData.team === 'blue' ? 0x2589ff : 0xff3b3b;
  const bandMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    emissive: teamColor,
    emissiveIntensity: 0.25,
    roughness: 0.4
  });
  const headband = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.28, 1.02), bandMat);
  headband.position.set(0, 0.68, 0);
  bodyPivot.add(headband);

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 });
  const eyeGeo = new THREE.SphereGeometry(0.2, 12, 12);
  const pupilGeo = new THREE.SphereGeometry(0.11, 10, 10);

  for (const side of [-0.42, 0.42]) {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(side, 0.18, 0.46);
    eye.scale.set(1, 1.15, 0.65);
    bodyPivot.add(eye);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(side, 0.18, 0.56);
    bodyPivot.add(pupil);
  }

  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.055, 8, 16, Math.PI),
    pupilMat
  );
  mouth.position.set(0, -0.18, 0.47);
  mouth.rotation.z = Math.PI;
  bodyPivot.add(mouth);

  const footMat = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.5 });
  const leftFoot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), footMat);
  leftFoot.position.set(-0.48, -1.02, 0.05);
  leftFoot.scale.set(1, 0.65, 1.35);
  bodyPivot.add(leftFoot);

  const rightFoot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), footMat);
  rightFoot.position.set(0.48, -1.02, 0.05);
  rightFoot.scale.set(1, 0.65, 1.35);
  bodyPivot.add(rightFoot);

  if (toppingId === 'sucuk') {
    const sucukMat = new THREE.MeshStandardMaterial({ color: 0x9b2218, roughness: 0.55 });
    for (const sx of [-0.55, 0, 0.55]) {
      const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 14), sucukMat);
      slice.position.set(sx, 1.02, 0);
      slice.rotation.z = sx * 0.25;
      bodyPivot.add(slice);
    }
  } else if (toppingId === 'tereyagi') {
    const butterMat = new THREE.MeshStandardMaterial({ color: 0xfff3a1, roughness: 0.25 });
    const pat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.75), butterMat);
    pat.position.set(0, 1.12, 0);
    pat.rotation.y = 0.35;
    bodyPivot.add(pat);
  } else if (toppingId === 'biber') {
    const pepperMat = new THREE.MeshStandardMaterial({ color: 0x2bbf44, roughness: 0.35 });
    const pepper = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.75, 6, 10), pepperMat);
    pepper.position.set(0, 1.14, 0.05);
    pepper.rotation.z = Math.PI / 2.2;
    bodyPivot.add(pepper);
  } else if (toppingId === 'gozluk') {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x111522, roughness: 0.15, metalness: 0.7 });
    const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.12), glassMat);
    leftLens.position.set(-0.42, 0.2, 0.58);
    const rightLens = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.12), glassMat);
    rightLens.position.set(0.42, 0.2, 0.58);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.1), glassMat);
    bridge.position.set(0, 0.24, 0.58);
    bodyPivot.add(leftLens, rightLens, bridge);
  } else if (toppingId === 'tac') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0x553900,
      roughness: 0.25,
      metalness: 0.85
    });
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.45, 0.32, 6), goldMat);
    crownBase.position.set(0, 1.18, 0);
    bodyPivot.add(crownBase);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 6), goldMat);
      spike.position.set(Math.cos(a) * 0.42, 1.44, Math.sin(a) * 0.42);
      bodyPivot.add(spike);
    }
  } else {
    const extraCheese = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.8), cheeseMat);
    extraCheese.position.set(0, 1.05, 0);
    bodyPivot.add(extraCheese);
  }

  const ringMat = new THREE.MeshBasicMaterial({
    color: teamColor,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide
  });
  const groundRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.5, 28), ringMat);
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.05;
  root.add(groundRing);

  const nameplate = createNameSprite(playerData.name, playerData.team);
  root.add(nameplate);

  // Magnet Power-Up field ring (cyan)
  const magnetRing = new THREE.Mesh(
    new THREE.RingGeometry(POWERUPS.magnet.radius - 0.55, POWERUPS.magnet.radius, 48),
    new THREE.MeshBasicMaterial({
      color: POWERUPS.magnet.colorHex,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    })
  );
  magnetRing.rotation.x = -Math.PI / 2;
  magnetRing.position.y = 0.09;
  magnetRing.visible = false;
  root.add(magnetRing);

  // Stunned dizzy stars orbiting above head
  const stunGroup = new THREE.Group();
  stunGroup.position.y = 3.2;
  stunGroup.visible = false;
  const starGeo = new THREE.OctahedronGeometry(0.24, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
    stunGroup.add(star);
  }
  root.add(stunGroup);

  // 3D Floating Emote Bubble (Q Fist / 1-4 Quick Chats)
  const emoteMat = new THREE.SpriteMaterial({
    map: getEmoteTexture('👊'),
    transparent: true,
    opacity: 1,
    depthTest: false
  });
  const emoteSprite = new THREE.Sprite(emoteMat);
  emoteSprite.position.set(0, 4.75, 0);
  emoteSprite.scale.set(2.3, 2.3, 1);
  emoteSprite.renderOrder = 15;
  emoteSprite.visible = false;
  root.add(emoteSprite);

  root.userData = {
    bodyPivot,
    leftFoot,
    rightFoot,
    groundRing,
    groundRingMat: ringMat,
    teamColor,
    nameplate,
    magnetRing,
    stunGroup,
    emoteSprite,
    emoteTimer: 0,
    emoteMaxTime: 2.2,
    currentScale: 1.0,
    cosmeticKey: `${styleId}_${toppingId}_${playerData.team}_${playerData.name}`,
    walkCycle: Math.random() * 10,
    prevGrounded: true,
    squash: 1
  };

  return root;
}

// Helper: sample smooth rounded-rectangle perimeter points (x, z, outward nx, nz)
function sampleRoundedRectPerimeter(hw, hl, cr) {
  const pts = [];
  const iw = hw - cr;
  const il = hl - cr;

  const pushArc = (cx, cz, startA, endA, segs) => {
    for (let i = 0; i <= segs; i++) {
      const a = startA + (endA - startA) * (i / segs);
      const nx = Math.cos(a);
      const nz = Math.sin(a);
      pts.push({ x: cx + nx * cr, z: cz + nz * cr, nx, nz });
    }
  };
  const pushLine = (x1, z1, x2, z2, nx, nz, segs) => {
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({ x: x1 + (x2 - x1) * t, z: z1 + (z2 - z1) * t, nx, nz });
    }
  };

  // Counter-clockwise around XZ
  pushArc(iw, il, 0, Math.PI / 2, 10);
  pushLine(iw, hl, -iw, hl, 0, 1, 14);
  pushArc(-iw, il, Math.PI / 2, Math.PI, 10);
  pushLine(-hw, il, -hw, -il, -1, 0, 16);
  pushArc(-iw, -il, Math.PI, (3 * Math.PI) / 2, 10);
  pushLine(-iw, -hl, iw, -hl, 0, -1, 14);
  pushArc(iw, -il, (3 * Math.PI) / 2, Math.PI * 2, 10);
  pushLine(hw, -il, hw, il, 1, 0, 16);

  return pts;
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6ec6ff);
    this.scene.fog = new THREE.Fog(0x7acbff, 130, 310);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 450);
    this.camera.position.set(0, 30, -64);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.cameraMode = 'follow'; // 'follow' | 'ball' | 'stadium' | 'free'
    this.prevNonFreeMode = 'follow';
    this.cameraLookAt = new THREE.Vector3(0, 2, 0);
    this.menuOrbitAngle = 0.55;
    this.lastReplayCut = -1;

    // 3rd-Person Mouse-Look Orbit Camera around your Toast (Pointer Lock + Drag fallback!)
    this.freeOrbitYaw = 0;
    this.freeOrbitPitch = -0.32;
    this.freeOrbitDist = 15.5;
    this.isPointerLocked = false;
    this.onPointerLockChange = null;
    const rawSens = localStorage.getItem('tost_freecam_sens');
    this.freeCamSensitivity =
      rawSens !== null && Number.isFinite(Number(rawSens))
        ? Math.max(0.2, Math.min(3.0, Number(rawSens)))
        : 1.0;
    this.isFreeDragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    this.arena = computeArenaConfig('normal', 'normal');
    this.currentArenaKey = 'normal_normal';
    this.arenaGroup = new THREE.Group();
    this.scene.add(this.arenaGroup);

    this.playerMeshes = new Map();
    this.padMeshes = [];
    this.spectators = [];
    this.particles = [];
    this.particlePool = [];
    this.particleGeo = new THREE.BoxGeometry(1, 1, 1);
    this.particleMatCache = new Map();
    this.shockwaveGeo = new THREE.RingGeometry(0.6, 1.05, 24);
    this.shockwaves = [];
    this.goalFlashTimer = 0;
    this.goalFlashTeam = null;

    // Reusable scratch vectors (zero per-frame GC allocations)
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();
    this._v4 = new THREE.Vector3();
    this._axis = new THREE.Vector3();
    this._camFwd = new THREE.Vector3();

    const savedGfx = localStorage.getItem('tost_gfx_quality');
    this.graphicsQuality = ['low', 'medium', 'high'].includes(savedGfx) ? savedGfx : 'high';
    this.particleScale = 1.0;
    this.maxParticles = 180;

    this.buildLights();
    this.setGraphicsQuality(this.graphicsQuality);
    this.buildCurrentArena();
    this.buildBall();
    this.buildMysteryBox();

    this._onPointerLockChange = () => {
      this.isPointerLocked = document.pointerLockElement === this.canvas;
      if (this.onPointerLockChange) this.onPointerLockChange(this.isPointerLocked);
    };
    document.addEventListener('pointerlockchange', this._onPointerLockChange);

    this._onPointerDown = (e) => {
      if (this.cameraMode !== 'free' || e.button !== 0) return;
      this.isFreeDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.requestPointerLockSafe();
    };
    this._onMouseMove = (e) => {
      if (this.cameraMode !== 'free') return;
      let dx = 0;
      let dy = 0;
      if (this.isPointerLocked) {
        dx = Math.max(-120, Math.min(120, e.movementX || 0));
        dy = Math.max(-120, Math.min(120, e.movementY || 0));
      } else if (this.isFreeDragging) {
        dx = e.clientX - this.lastPointerX;
        dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      } else {
        return;
      }
      const sens = 0.0032 * this.freeCamSensitivity;
      this.freeOrbitYaw -= dx * sens;
      this.freeOrbitPitch = Math.max(-0.88, Math.min(0.28, this.freeOrbitPitch - dy * sens));
    };
    this._onPointerUp = () => {
      this.isFreeDragging = false;
    };
    this._onWheel = (e) => {
      if (this.cameraMode !== 'free') return;
      this.freeOrbitDist = Math.max(9.5, Math.min(26, this.freeOrbitDist + e.deltaY * 0.01));
    };
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('pointerup', this._onPointerUp);
    canvas.addEventListener('wheel', this._onWheel, { passive: true });

    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._onResize);
  }

  buildCurrentArena() {
    this.buildPitchAndBombeliArena();
    this.buildTurkishToastMachine();
    this.buildBoostPads();
    const scale = Math.max(1, this.arena.halfLength / 48);
    this.scene.fog = new THREE.Fog(0x7acbff, 140 * scale, 340 * scale);
    this.camera.far = 520 * scale;
    this.camera.updateProjectionMatrix();
    if (this.sunLight) {
      const d = 68 * scale;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.far = 250 * scale;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }
  }

  setGraphicsQuality(level = 'high') {
    const q = ['low', 'medium', 'high'].includes(level) ? level : 'high';
    this.graphicsQuality = q;
    localStorage.setItem('tost_gfx_quality', q);

    const dpr = window.devicePixelRatio || 1;
    if (q === 'low') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
      this.renderer.shadowMap.enabled = false;
      if (this.sunLight) this.sunLight.castShadow = false;
      this.particleScale = 0.35;
      this.maxParticles = 55;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      if (this.sunLight) {
        this.sunLight.castShadow = true;
        if (this.sunLight.shadow.mapSize.width !== 1024) {
          this.sunLight.shadow.mapSize.set(1024, 1024);
          if (this.sunLight.shadow.map) {
            this.sunLight.shadow.map.dispose();
            this.sunLight.shadow.map = null;
          }
        }
      }
      this.particleScale = 0.65;
      this.maxParticles = 110;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      if (this.sunLight) {
        this.sunLight.castShadow = true;
        if (this.sunLight.shadow.mapSize.width !== 2048) {
          this.sunLight.shadow.mapSize.set(2048, 2048);
          if (this.sunLight.shadow.map) {
            this.sunLight.shadow.map.dispose();
            this.sunLight.shadow.map = null;
          }
        }
      }
      this.particleScale = 1.0;
      this.maxParticles = 180;
    }

    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    return q;
  }

  rebuildArena(mapSize = 'normal', goalSize = 'normal') {
    const key = `${mapSize}_${goalSize}`;
    if (key === this.currentArenaKey) return;
    this.currentArenaKey = key;
    this.arena = computeArenaConfig(mapSize, goalSize);

    // Cleanly dispose old arena geometries, materials, and canvas textures
    const geos = new Set();
    const mats = new Set();
    const texs = new Set();
    this.arenaGroup.traverse((obj) => {
      if (obj.geometry) geos.add(obj.geometry);
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          mats.add(m);
          if (m.map) texs.add(m.map);
          if (m.bumpMap) texs.add(m.bumpMap);
          if (m.roughnessMap) texs.add(m.roughnessMap);
        }
      }
    });
    for (const g of geos) g.dispose();
    for (const t of texs) t.dispose();
    for (const m of mats) m.dispose();

    this.scene.remove(this.arenaGroup);
    this.arenaGroup = new THREE.Group();
    this.scene.add(this.arenaGroup);
    this.padMeshes = [];
    this.spectators = [];
    this.goalBackdrops = {};
    this.goalWallMeshes = {};

    this.buildCurrentArena();
  }

  buildLights() {
    const hemi = new THREE.HemisphereLight(0xe6f7ff, 0x3b6e2c, 1.0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6dc, 1.45);
    this.sunLight = sun;
    sun.position.set(48, 76, 32);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 220;
    const d = 68;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    // Warm under-lid grill glow light
    const grillLight = new THREE.PointLight(0xffae42, 1.2, 140);
    grillLight.position.set(-22, 34, 0);
    this.scene.add(grillLight);
  }

  buildPitchAndBombeliArena() {
    const hw = this.arena.halfWidth;
    const hl = this.arena.halfLength;
    const cr = this.arena.cornerRadius;
    const gw = this.arena.goalHalfWidth;
    const gh = this.arena.goalHeight;
    const gd = this.arena.goalDepth;
    const rBot = this.arena.wallCurveBottom;
    const rTop = this.arena.wallCurveTop;
    const H = this.arena.height;

    // 1. Glossy Buttery Football Pitch (rounded-rectangle floor inside bombeli perimeter!)
    const pitchShape = new THREE.Shape();
    const iw = hw - cr;
    const il = hl - cr;
    pitchShape.moveTo(-iw, -hl);
    pitchShape.lineTo(iw, -hl);
    pitchShape.absarc(iw, -il, cr, -Math.PI / 2, 0, false);
    pitchShape.lineTo(hw, il);
    pitchShape.absarc(iw, il, cr, 0, Math.PI / 2, false);
    pitchShape.lineTo(-iw, hl);
    pitchShape.absarc(-iw, il, cr, Math.PI / 2, Math.PI, false);
    pitchShape.lineTo(-hw, -il);
    pitchShape.absarc(-iw, -il, cr, Math.PI, (3 * Math.PI) / 2, false);

    const pitchGeo = new THREE.ShapeGeometry(pitchShape, 18);
    // Normalize UVs to [0..1] across pitch bounds so football stripes map cleanly
    const posAttr = pitchGeo.attributes.position;
    const uvs = new Float32Array(posAttr.count * 2);
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      uvs[i * 2] = (px + hw) / (hw * 2);
      uvs[i * 2 + 1] = (py + hl) / (hl * 2);
    }
    pitchGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const pitchTex = createPitchTextures();
    const pitchMat = new THREE.MeshStandardMaterial({
      map: pitchTex.map,
      roughnessMap: pitchTex.roughnessMap,
      roughness: 0.88, // Roughness map makes butter pools super glossy (~0.08) and grass matte!
      metalness: 0.14
    });
    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    this.arenaGroup.add(pitchMesh);

    // 2. Procedural Bombeli Curved Walls & Transparent Glass Dome!
    // Cross-section profile: array of { u (distance inward from outer wall), y }
    const lowerProfile = [];
    for (let i = 0; i <= 7; i++) {
      const a = (i / 7) * (Math.PI / 2); // 0 = floor tangent (u=rBot, y=0) -> PI/2 = wall (u=0, y=rBot)
      lowerProfile.push({
        u: rBot * (1 - Math.sin(a)),
        y: rBot * (1 - Math.cos(a))
      });
    }

    const upperProfile = [];
    // Vertical middle band connecting rBot -> (H - rTop)
    upperProfile.push({ u: 0, y: rBot });
    upperProfile.push({ u: 0, y: H - rTop });
    // Upper bombeli dome curve curving inward overhead!
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      upperProfile.push({
        u: rTop * (1 - Math.cos(a)),
        y: H - rTop + rTop * Math.sin(a)
      });
    }

    const perim = sampleRoundedRectPerimeter(hw, hl, cr);

    const buildLoftedRibbon = (profile, material, skipGoalMouth) => {
      const positions = [];
      const indices = [];
      const nP = perim.length;
      const nS = profile.length;

      for (let i = 0; i < nP; i++) {
        const p = perim[i];
        for (let j = 0; j < nS; j++) {
          const s = profile[j];
          const wx = p.x - p.nx * s.u;
          const wz = p.z - p.nz * s.u;
          positions.push(wx, s.y, wz);
        }
      }

      for (let i = 0; i < nP; i++) {
        const nextI = (i + 1) % nP;
        const pA = perim[i];
        const pB = perim[nextI];
        const midX = (pA.x + pB.x) * 0.5;
        const midZ = (pA.z + pB.z) * 0.5;
        const isGoalEnd = Math.abs(midZ) > hl - 0.6 && Math.abs(midX) < gw - 0.1;

        for (let j = 0; j < nS - 1; j++) {
          const midY = (profile[j].y + profile[j + 1].y) * 0.5;
          if (skipGoalMouth && isGoalEnd && midY < gh) continue;

          const a = i * nS + j;
          const b = nextI * nS + j;
          const c = nextI * nS + (j + 1);
          const d = i * nS + (j + 1);
          indices.push(a, b, c, a, c, d);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, material);
    };

    // Lower bombeli banked buttery curb (glossy warm gold/buttery curved ramp!)
    const lowerMat = new THREE.MeshStandardMaterial({
      color: 0xf4c84c,
      emissive: 0x3b2600,
      emissiveIntensity: 0.18,
      roughness: 0.24,
      metalness: 0.18,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide
    });
    const lowerMesh = buildLoftedRibbon(lowerProfile, lowerMat, true);
    lowerMesh.receiveShadow = true;
    this.arenaGroup.add(lowerMesh);

    // Upper bombeli transparent glass dome
    const glassDomeMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.14,
      roughness: 0.08,
      metalness: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const upperMesh = buildLoftedRibbon(upperProfile, glassDomeMat, true);
    this.arenaGroup.add(upperMesh);

    // Sleek golden arched dome ribs every ~6 perimeter segments so the bombeli curvature pops visually!
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0xffcf40,
      emissive: 0x422800,
      roughness: 0.3,
      metalness: 0.55
    });
    const fullProfile = [...lowerProfile, ...upperProfile.slice(1)];
    for (let i = 0; i < perim.length; i += 6) {
      const p = perim[i];
      const inGoalX = Math.abs(p.z) > hl - 0.6 && Math.abs(p.x) < gw + 0.5;
      if (inGoalX) continue;

      const curvePts = fullProfile.map(
        (s) => new THREE.Vector3(p.x - p.nx * s.u, s.y, p.z - p.nz * s.u)
      );
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.22, 6, false), ribMat);
      this.arenaGroup.add(rib);
    }

    // Horizontal glowing gold belt rail at mid-height — split cleanly around BOTH goal mouths!
    const isInsideGoalMouth = (p) => Math.abs(p.z) > hl - 0.6 && Math.abs(p.x) < gw + 0.15;
    let startIdx = perim.findIndex((p) => p.z > hl - 0.6 && Math.abs(p.x) < gw);
    if (startIdx < 0) startIdx = 0;

    const runs = [];
    let currentRun = [];
    for (let k = 0; k < perim.length; k++) {
      const p = perim[(startIdx + k) % perim.length];
      if (isInsideGoalMouth(p)) {
        if (currentRun.length > 0) {
          runs.push(currentRun);
          currentRun = [];
        }
      } else {
        currentRun.push(p);
      }
    }
    if (currentRun.length > 0) runs.push(currentRun);

    for (const run of runs) {
      if (run.length < 2) continue;
      const pts = run.map((p) => new THREE.Vector3(p.x, rBot, p.z));
      const first = run[0];
      const last = run[run.length - 1];
      const startPost = new THREE.Vector3((first.x < 0 ? -1 : 1) * gw, rBot, (first.z < 0 ? -1 : 1) * hl);
      const endPost = new THREE.Vector3((last.x < 0 ? -1 : 1) * gw, rBot, (last.z < 0 ? -1 : 1) * hl);
      if (startPost.distanceTo(pts[0]) > 0.15) pts.unshift(startPost);
      if (endPost.distanceTo(pts[pts.length - 1]) > 0.15) pts.push(endPost);
      const beltCurve = new THREE.CatmullRomCurve3(pts, false);
      const beltMesh = new THREE.Mesh(new THREE.TubeGeometry(beltCurve, 64, 0.24, 6, false), ribMat);
      this.arenaGroup.add(beltMesh);
    }

    // 3. Enlarged Goals (Blue at -Z, Red at +Z)
    this.goalBackdrops = {};
    this.goalWallMeshes = {};
    this.buildGoal('blue', -1, 0x2589ff, gw, gh, gd, hl);
    this.buildGoal('red', 1, 0xff3b3b, gw, gh, gd, hl);
  }

  buildTurkishToastMachine() {
    const hw = this.arena.halfWidth;
    const hl = this.arena.halfLength;
    const target = this.arenaGroup;

    const inoxMat = new THREE.MeshStandardMaterial({
      map: createBrushedInoxTexture(),
      color: 0xe6ecf4,
      roughness: 0.26,
      metalness: 0.82
    });
    const crimsonMat = new THREE.MeshStandardMaterial({
      color: 0xc81d25, // Iconic Turkish crimson-red Korkmaz/Arzum tost makinesi casing!
      roughness: 0.24,
      metalness: 0.35
    });
    const darkCastIronMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.72,
      metalness: 0.45
    });
    const blackHandleMat = new THREE.MeshStandardMaterial({
      color: 0x14171c,
      roughness: 0.55,
      metalness: 0.2
    });

    // Kitchen counter / tabletop far below the giant toast machine
    const counter = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({
        map: createKitchenCounterTexture(),
        roughness: 0.62,
        metalness: 0.12
      })
    );
    counter.rotation.x = -Math.PI / 2;
    counter.position.y = -11.5;
    counter.receiveShadow = true;
    target.add(counter);

    // ---- 1. LOWER TOAST MACHINE BODY (Wrapping around the pitch) ----
    const baseW = hw * 2 + 24;
    const baseL = hl * 2 + 24;

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(baseW, 7.5, baseL), crimsonMat);
    lowerBody.position.set(0, -4.4, 0);
    lowerBody.receiveShadow = true;
    target.add(lowerBody);

    const deckRim = new THREE.Mesh(new THREE.BoxGeometry(baseW + 1.5, 1.3, baseL + 1.5), inoxMat);
    deckRim.position.set(0, -0.75, 0);
    deckRim.receiveShadow = true;
    target.add(deckRim);

    const sideBezelL = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.6, baseL - 4), darkCastIronMat);
    sideBezelL.position.set(-hw - 7.5, 0.3, 0);
    target.add(sideBezelL);

    const sideBezelR = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.6, baseL - 4), darkCastIronMat);
    sideBezelR.position.set(hw + 7.5, 0.3, 0);
    target.add(sideBezelR);

    const footGeo = new THREE.CylinderGeometry(4.2, 5.0, 3.8, 16);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const foot = new THREE.Mesh(footGeo, blackHandleMat);
        foot.position.set(sx * (baseW / 2 - 9), -9.6, sz * (baseL / 2 - 11));
        target.add(foot);
      }
    }

    // ---- 2. FRONT CONTROL PANEL (+X side) ----
    const panelX = baseW / 2 + 1.2;
    const panelBox = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 42), darkCastIronMat);
    panelBox.position.set(panelX, -4.0, 0);
    target.add(panelBox);

    const frontBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 5.0),
      new THREE.MeshBasicMaterial({ map: createToasterLogoTexture('TEREYAĞLI · ÇİFT KAŞAR') })
    );
    frontBadge.position.set(panelX + 1.65, -3.9, 0);
    frontBadge.rotation.y = Math.PI / 2;
    target.add(frontBadge);

    const dialPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 2.7, 0.4, 24),
      new THREE.MeshBasicMaterial({ map: createThermostatDialTexture() })
    );
    dialPlate.rotation.z = -Math.PI / 2;
    dialPlate.position.set(panelX + 1.7, -3.9, 15.5);
    target.add(dialPlate);

    const knob = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 1.8, 20), inoxMat);
    knob.rotation.z = -Math.PI / 2;
    knob.position.set(panelX + 2.5, -3.9, 15.5);
    target.add(knob);

    const knobPointer = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.35), crimsonMat);
    knobPointer.position.set(panelX + 3.45, -3.2, 15.5);
    target.add(knobPointer);

    const redLed = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xff2b2b })
    );
    redLed.position.set(panelX + 1.85, -3.9, -14.5);
    target.add(redLed);

    const greenLed = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0x22ff66 })
    );
    greenLed.position.set(panelX + 1.85, -3.9, -17.8);
    target.add(greenLed);

    // ---- 3. HEAVY HINGE TOWERS & TOWERING OPEN TOP LID (-X side!) ----
    const hingeX = -baseW / 2 - 1.5;
    for (const sz of [-28, 28]) {
      const hingeTower = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13.5, 8.5), inoxMat);
      hingeTower.position.set(hingeX, 2.5, sz);
      target.add(hingeTower);

      const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 11, 16), blackHandleMat);
      hingePin.rotation.x = Math.PI / 2;
      hingePin.position.set(hingeX, 7.8, sz);
      target.add(hingePin);
    }

    const lidPivot = new THREE.Group();
    lidPivot.position.set(hingeX, 8.2, 0);
    lidPivot.rotation.z = 0.92;
    target.add(lidPivot);

    const lidW = baseW * 0.92;
    const lidL = baseL * 0.94;

    // Crimson-red outer top shell of the toast machine lid
    const lidOuter = new THREE.Mesh(new THREE.BoxGeometry(lidW, 5.2, lidL), crimsonMat);
    lidOuter.position.set(lidW / 2, 3.2, 0);
    lidPivot.add(lidOuter);

    // Brushed inox decorative top crown plate
    const lidCrown = new THREE.Mesh(new THREE.BoxGeometry(lidW - 10, 1.4, lidL - 12), inoxMat);
    lidCrown.position.set(lidW / 2, 6.2, 0);
    lidPivot.add(lidCrown);

    // Brand logo on the top exterior of the open lid
    const topLogo = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 13.5),
      new THREE.MeshBasicMaterial({ map: createToasterLogoTexture('TÜRK TOST MAKİNESİ · ARENA') })
    );
    topLogo.position.set(lidW / 2, 6.96, 0);
    topLogo.rotation.x = -Math.PI / 2;
    topLogo.rotation.z = -Math.PI / 2;
    lidPivot.add(topLogo);

    // Iconic Dark Cast-Iron Ribbed Grill Plate on the underside facing the pitch!
    const grillTex = createGrillPlateTextures();
    const grillPlate = new THREE.Mesh(
      new THREE.BoxGeometry(lidW - 5, 1.4, lidL - 6),
      new THREE.MeshStandardMaterial({
        map: grillTex.map,
        bumpMap: grillTex.bumpMap,
        bumpScale: 0.24,
        roughness: 0.48,
        metalness: 0.58
      })
    );
    grillPlate.position.set(lidW / 2, 0.2, 0);
    lidPivot.add(grillPlate);

    // Warm glowing heating coil strips under the lid edges
    const coilMat = new THREE.MeshBasicMaterial({ color: 0xff7b1a });
    for (const sz of [-1, 1]) {
      const coil = new THREE.Mesh(new THREE.BoxGeometry(lidW - 12, 0.45, 0.9), coilMat);
      coil.position.set(lidW / 2, -0.55, sz * (lidL / 2 - 4.5));
      lidPivot.add(coil);
    }

    // Massive Ergonomic Black Heat-Resistant Front Handle protruding from the open lid!
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 48, 16), blackHandleMat);
    handleBar.rotation.x = Math.PI / 2;
    handleBar.position.set(lidW + 9.5, 2.6, 0);
    lidPivot.add(handleBar);

    for (const sz of [-18, 18]) {
      const handleArm = new THREE.Mesh(new THREE.BoxGeometry(12, 3.2, 3.6), inoxMat);
      handleArm.position.set(lidW + 4.2, 2.6, sz);
      lidPivot.add(handleArm);
    }

    // ---- 4. CHEERING TOAST SPECTATORS PERCHED ON THE TOASTER DECKS ----
    const specGeo = new THREE.BoxGeometry(1.25, 1.55, 0.6);
    const specMats = [0xf2c16b, 0xff6b6b, 0x4da6ff, 0xffe066, 0x7ae582].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
    );
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 28; i++) {
        const zPos = -hl * 0.85 + (i / 27) * (hl * 1.7);
        const spec = new THREE.Mesh(specGeo, specMats[i % specMats.length]);
        const baseY = 1.85;
        spec.position.set(sx * (hw + 7.5), baseY, zPos);
        spec.rotation.y = sx === 1 ? -Math.PI / 2 : Math.PI / 2;
        spec.userData = { baseY, phase: Math.random() * Math.PI * 2, speed: 3 + Math.random() * 2.5 };
        target.add(spec);
        this.spectators.push(spec);
      }
    }
  }

  buildGoal(team, signZ, colorHex, gw, gh, gd, hl) {
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.35
    });
    const postR = 0.4;

    const postGeo = new THREE.CylinderGeometry(postR, postR, gh, 12);
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(sx * gw, gh / 2, signZ * hl);
      post.castShadow = true;
      group.add(post);
    }

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, gw * 2 + postR * 2, 12), postMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, gh, signZ * hl);
    bar.castShadow = true;
    group.add(bar);

    const goalFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(gw * 2, gd),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45, transparent: true, opacity: 0.58 })
    );
    goalFloor.rotation.x = -Math.PI / 2;
    goalFloor.position.set(0, 0.03, signZ * (hl + gd / 2));
    group.add(goalFloor);

    const netMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      wireframe: true,
      transparent: true,
      opacity: 0.55
    });
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(gw * 2, gh, 14, 7), netMat);
    backNet.position.set(0, gh / 2, signZ * (hl + gd));
    group.add(backNet);

    const roofNet = new THREE.Mesh(new THREE.PlaneGeometry(gw * 2, gd, 14, 5), netMat);
    roofNet.rotation.x = Math.PI / 2;
    roofNet.position.set(0, gh, signZ * (hl + gd / 2));
    group.add(roofNet);

    for (const sx of [-1, 1]) {
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(gd, gh, 5, 7), netMat);
      sideNet.rotation.y = Math.PI / 2;
      sideNet.position.set(sx * gw, gh / 2, signZ * (hl + gd / 2));
      group.add(sideNet);
    }

    const backdropMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide
    });
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(gw * 2, gh), backdropMat);
    backdrop.position.set(0, gh / 2, signZ * (hl + gd + 0.06));
    group.add(backdrop);
    this.goalBackdrops[team] = backdropMat;

    // Kaşar Duvarı (Goal Cheese Wall Barrier)
    const wallGroup = new THREE.Group();
    wallGroup.visible = false;
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffd02b,
      emissive: 0xff8c00,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.45,
      roughness: 0.2,
      side: THREE.DoubleSide
    });
    const wallPlane = new THREE.Mesh(new THREE.PlaneGeometry(gw * 2, gh), wallMat);
    wallPlane.position.set(0, gh / 2, signZ * (hl - 0.15));
    wallGroup.add(wallPlane);
    const wallGrid = new THREE.Mesh(
      new THREE.PlaneGeometry(gw * 2, gh, 10, 5),
      new THREE.MeshBasicMaterial({ color: 0xfff3a1, wireframe: true, transparent: true, opacity: 0.65 })
    );
    wallGrid.position.set(0, gh / 2, signZ * (hl - 0.22));
    wallGroup.add(wallGrid);
    wallGroup.userData = { wallMat };
    group.add(wallGroup);
    this.goalWallMeshes[team] = wallGroup;

    this.arenaGroup.add(group);
  }

  buildBall() {
    const ballTex = createKasarBallTextures();
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex.map,
      bumpMap: ballTex.bumpMap,
      bumpScale: 0.14,
      roughness: 0.28,
      metalness: 0.08,
      emissive: 0x331d00,
      emissiveIntensity: 0.24
    });
    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL.radius, 32, 24), ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.ballMesh.position.set(0, 3.5, 0);
    this.scene.add(this.ballMesh);

    this.ballShadowRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.4, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide
      })
    );
    this.ballShadowRing.rotation.x = -Math.PI / 2;
    this.ballShadowRing.position.y = 0.05;
    this.scene.add(this.ballShadowRing);

    // Donmuş Kaşar (Frozen Ball Ice Cage)
    this.ballIceShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(BALL.radius * 1.24, 1),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.56,
        roughness: 0.12,
        metalness: 0.28
      })
    );
    this.ballIceShell.visible = false;
    this.scene.add(this.ballIceShell);
  }

  buildMysteryBox() {
    this.mysteryBoxGroup = new THREE.Group();
    this.mysteryBoxGroup.visible = false;

    const boxMat = new THREE.MeshStandardMaterial({
      map: createMysteryBoxTexture(),
      emissive: 0xff8c00,
      emissiveIntensity: 0.32,
      roughness: 0.25,
      metalness: 0.2
    });
    this.mysteryCube = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.35, 2.35), boxMat);
    this.mysteryCube.position.y = 2.35;
    this.mysteryCube.castShadow = true;
    this.mysteryBoxGroup.add(this.mysteryCube);

    this.mysteryBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xffe047,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    this.mysteryBeacon = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.75, 32), this.mysteryBeaconMat);
    this.mysteryBeacon.rotation.x = -Math.PI / 2;
    this.mysteryBeacon.position.y = 0.08;
    this.mysteryBoxGroup.add(this.mysteryBeacon);

    this.scene.add(this.mysteryBoxGroup);
  }

  buildBoostPads() {
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.5, metalness: 0.4 });
    const butterMat = new THREE.MeshStandardMaterial({
      color: 0xfff08a,
      emissive: 0xffb300,
      emissiveIntensity: 0.58,
      roughness: 0.22
    });

    for (const pos of this.arena.boostPadPositions) {
      const group = new THREE.Group();
      group.position.set(pos.x, 0, pos.z);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.65, 0.16, 18), baseMat);
      base.position.y = 0.08;
      group.add(base);

      const butter = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 1.15), butterMat);
      butter.position.y = 1.1;
      butter.castShadow = true;
      group.add(butter);

      this.arenaGroup.add(group);
      this.padMeshes.push({ group, butter });
    }
  }

  spawnParticles(x, y, z, colorHex, count = 14, speed = 10, size = 0.26) {
    const scaledCount = Math.max(1, Math.round(count * this.particleScale));
    let mat = this.particleMatCache.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      this.particleMatCache.set(colorHex, mat);
    }

    for (let i = 0; i < scaledCount; i++) {
      if (this.particles.length >= this.maxParticles) break;
      let mesh = this.particlePool.pop();
      if (!mesh) {
        mesh = new THREE.Mesh(this.particleGeo, mat);
        this.scene.add(mesh);
      } else {
        mesh.material = mat;
        mesh.visible = true;
      }
      mesh.position.set(x, y, z);
      mesh.rotation.set(0, 0, 0);
      mesh.scale.setScalar(size);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.7;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        mesh,
        baseSize: size,
        vx: Math.cos(theta) * Math.sin(phi) * sp,
        vy: Math.cos(phi) * sp + 2.5,
        vz: Math.sin(theta) * Math.sin(phi) * sp,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8
      });
    }
  }

  spawnShockwave(x, y, z, dx, dz, colorHex = 0xffe45e) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(this.shockwaveGeo, mat);
    ring.position.set(x, y, z);
    ring.lookAt(x + dx, y, z + dz);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, mat, life: 0.28, maxLife: 0.28, targetScale: 3.4 });
  }

  spawnBallShockwave(x, y, z, radius = 18) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe600,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(this.shockwaveGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.28, z);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, mat, life: 0.44, maxLife: 0.44, targetScale: Math.max(8, radius * 0.95) });
    this.spawnParticles(x, Math.max(1.2, y), z, 0xffe600, 26, 17, 0.34);
    this.spawnParticles(x, Math.max(1.2, y), z, 0x00e5ff, 18, 15, 0.28);
  }

  triggerGoalFlash(team) {
    this.goalFlashTeam = team;
    this.goalFlashTimer = 1.6;
  }

  triggerPlayerEmote(playerId, emoji = '👊') {
    const mesh = this.playerMeshes.get(playerId);
    if (!mesh || !mesh.userData?.emoteSprite) return;
    const u = mesh.userData;
    u.emoteSprite.material.map = getEmoteTexture(emoji);
    u.emoteSprite.material.needsUpdate = true;
    u.emoteSprite.material.opacity = 1;
    u.emoteSprite.visible = true;
    u.emoteTimer = u.emoteMaxTime || 2.2;
    this.spawnParticles(mesh.position.x, mesh.position.y + 3.4 * u.currentScale, mesh.position.z, 0xffd02b, 7, 6.5, 0.22);
  }

  requestPointerLockSafe() {
    try {
      const p = this.canvas.requestPointerLock?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Ignore pointer lock rejection
    }
  }

  exitPointerLockSafe() {
    try {
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  cycleCameraMode(targetMode) {
    if (targetMode === 'free' && this.cameraMode !== 'free') {
      this.prevNonFreeMode = this.cameraMode;
      this.initFreeCamFromCurrent();
      this.cameraMode = 'free';
      this.requestPointerLockSafe();
    } else {
      this.cameraMode = targetMode;
      if (targetMode !== 'free') this.exitPointerLockSafe();
    }
    this.isFreeDragging = false;
    return this.cameraMode;
  }

  setFreeCamSensitivity(mult) {
    this.freeCamSensitivity = Math.max(0.2, Math.min(3.0, Number(mult) || 1.0));
    localStorage.setItem('tost_freecam_sens', String(this.freeCamSensitivity));
    return this.freeCamSensitivity;
  }

  toggleFreeCam() {
    if (this.cameraMode === 'free') {
      this.cameraMode = this.prevNonFreeMode || 'follow';
      this.isFreeDragging = false;
      this.exitPointerLockSafe();
    } else {
      this.prevNonFreeMode = this.cameraMode;
      this.initFreeCamFromCurrent();
      this.cameraMode = 'free';
      this.requestPointerLockSafe();
    }
    return this.cameraMode;
  }

  initFreeCamFromCurrent() {
    this.camera.getWorldDirection(this._camFwd);
    this.freeOrbitYaw = Math.atan2(this._camFwd.x, this._camFwd.z);
    this.freeOrbitPitch = Math.max(-0.85, Math.min(0.22, Math.asin(Math.max(-0.98, Math.min(0.98, this._camFwd.y)))));
  }

  updateFreeCam(dt, localPlayer) {
    let px = 0;
    let py = 0;
    let pz = 0;
    if (localPlayer) {
      const pMesh = this.playerMeshes.get(localPlayer.id);
      px = pMesh ? pMesh.position.x : localPlayer.x;
      py = pMesh ? pMesh.position.y : localPlayer.y;
      pz = pMesh ? pMesh.position.z : localPlayer.z;
    }

    const pivot = this._v1.set(px, py + 2.3, pz);
    const cosP = Math.cos(this.freeOrbitPitch);
    const look = this._v2.set(
      Math.sin(this.freeOrbitYaw) * cosP,
      Math.sin(this.freeOrbitPitch),
      Math.cos(this.freeOrbitYaw) * cosP
    ).normalize();

    // Spring-arm camera collision against inner arena walls & corners so tribün/walls NEVER block the view!
    const margin = 2.3;
    const maxX = this.arena.halfWidth - margin;
    const maxZ = this.arena.halfLength - margin;
    const minY = 1.6;
    const maxY = this.arena.height - 2.2;
    const bx = -look.x;
    const by = -look.y;
    const bz = -look.z;

    let tMax = this.freeOrbitDist;
    if (bx > 0.001) tMax = Math.min(tMax, (maxX - pivot.x) / bx);
    else if (bx < -0.001) tMax = Math.min(tMax, (-maxX - pivot.x) / bx);
    if (bz > 0.001) tMax = Math.min(tMax, (maxZ - pivot.z) / bz);
    else if (bz < -0.001) tMax = Math.min(tMax, (-maxZ - pivot.z) / bz);
    if (by > 0.001) tMax = Math.min(tMax, (maxY - pivot.y) / by);
    else if (by < -0.001) tMax = Math.min(tMax, (minY - pivot.y) / by);

    // Pull in slightly at rounded corners too
    const innerW = this.arena.halfWidth - this.arena.cornerRadius;
    const innerL = this.arena.halfLength - this.arena.cornerRadius;
    const maxCornerR = Math.max(1, this.arena.cornerRadius - margin);
    for (let iter = 0; iter < 3; iter++) {
      const cx = pivot.x + bx * tMax;
      const cz = pivot.z + bz * tMax;
      const qx = Math.abs(cx) - innerW;
      const qz = Math.abs(cz) - innerL;
      if (qx > 0 && qz > 0) {
        const d = Math.hypot(qx, qz);
        if (d > maxCornerR) {
          tMax *= maxCornerR / d;
        }
      }
    }

    tMax = Math.max(3.0, Math.min(this.freeOrbitDist, tMax));
    const desiredPos = this._v3.copy(pivot).addScaledVector(look, -tMax);
    desiredPos.x = Math.max(-maxX, Math.min(maxX, desiredPos.x));
    desiredPos.y = Math.max(minY, Math.min(maxY, desiredPos.y));
    desiredPos.z = Math.max(-maxZ, Math.min(maxZ, desiredPos.z));

    const desiredLook = this._v4.copy(pivot).addScaledVector(look, 12);
    const posLerp = tMax < this.freeOrbitDist - 0.5 ? Math.min(1, dt * 26) : Math.min(1, dt * 18);

    this.camera.position.lerp(desiredPos, posLerp);
    this.cameraLookAt.lerp(desiredLook, Math.min(1, dt * 22));
    this.camera.lookAt(this.cameraLookAt);
  }

  getCameraBasisXZ() {
    const forward = this._camFwd;
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.0001) {
      forward.set(0, 0, 1);
    } else {
      forward.normalize();
    }
    const rightX = -forward.z;
    const rightZ = forward.x;
    return {
      forwardX: forward.x,
      forwardZ: forward.z,
      rightX,
      rightZ
    };
  }

  getBallScreenIndicator() {
    const pos = this._v1.copy(this.ballMesh.position);
    pos.project(this.camera);
    const isBehind = pos.z > 1;
    const onScreen = !isBehind && Math.abs(pos.x) <= 0.92 && Math.abs(pos.y) <= 0.92;
    if (onScreen) return { visible: false };

    let x = pos.x;
    let y = pos.y;
    if (isBehind) {
      x = -x;
      y = -y;
    }
    const angle = Math.atan2(y, x);
    const clampX = Math.max(-0.88, Math.min(0.88, Math.cos(angle) * 0.9));
    const clampY = Math.max(-0.82, Math.min(0.82, Math.sin(angle) * 0.86));
    return {
      visible: true,
      screenX: (clampX * 0.5 + 0.5) * 100,
      screenY: (-clampY * 0.5 + 0.5) * 100,
      angleDeg: (-angle * 180) / Math.PI
    };
  }

  update(dt, state, localPlayerId, isInMatch, keysDown = null) {
    const nowSec = performance.now() * 0.001;

    if (state?.arenaConfig) {
      this.rebuildArena(state.arenaConfig.mapSize, state.arenaConfig.goalSize);
    }

    const cheerBoost = this.goalFlashTimer > 0 ? 2.6 : 1.0;
    for (const spec of this.spectators) {
      const u = spec.userData;
      spec.position.y = u.baseY + Math.abs(Math.sin(nowSec * u.speed * cheerBoost + u.phase)) * (0.28 * cheerBoost);
    }

    if (this.goalFlashTimer > 0) {
      this.goalFlashTimer = Math.max(0, this.goalFlashTimer - dt);
      const pulse = 0.24 + Math.abs(Math.sin(nowSec * 16)) * 0.55;
      if (this.goalBackdrops.blue) {
        this.goalBackdrops.blue.opacity = this.goalFlashTeam === 'red' ? pulse : 0.25;
      }
      if (this.goalBackdrops.red) {
        this.goalBackdrops.red.opacity = this.goalFlashTeam === 'blue' ? pulse : 0.25;
      }
    } else {
      if (this.goalBackdrops.blue) this.goalBackdrops.blue.opacity = 0.25;
      if (this.goalBackdrops.red) this.goalBackdrops.red.opacity = 0.25;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.mesh.visible = false;
        this.particlePool.push(pt.mesh);
        const lastIdx = this.particles.length - 1;
        if (i !== lastIdx) this.particles[i] = this.particles[lastIdx];
        this.particles.pop();
        continue;
      }
      pt.vy -= 22 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.1, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += 6 * dt;
      pt.mesh.rotation.y += 5 * dt;
      const sc = Math.max(0.05, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(pt.baseSize * sc);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1 + progress * (sw.targetScale || 3.4));
      sw.mat.opacity = (1 - progress) * 0.85;
    }

    // Menu orbit preview showing the entire Turkish Toast Machine Stadium!
    if (!isInMatch || !state) {
      if (this.mysteryBoxGroup) this.mysteryBoxGroup.visible = false;
      if (this.ballIceShell) this.ballIceShell.visible = false;
      if (this.goalWallMeshes.blue) this.goalWallMeshes.blue.visible = false;
      if (this.goalWallMeshes.red) this.goalWallMeshes.red.visible = false;
      if (this.playerMeshes.size > 0) {
        for (const mesh of this.playerMeshes.values()) {
          this.scene.remove(mesh);
        }
        this.playerMeshes.clear();
      }
      const scale = Math.max(1, this.arena.halfLength / 48);
      this.menuOrbitAngle += dt * 0.14;
      this.camera.position.set(
        Math.cos(this.menuOrbitAngle) * 72 * scale,
        34 * scale,
        Math.sin(this.menuOrbitAngle) * 72 * scale
      );
      this.camera.lookAt(0, 6, 0);
      this.ballMesh.position.set(0, 4.0 + Math.sin(nowSec * 2.5) * 0.9, 0);
      this.ballMesh.rotation.y += dt * 0.8;
      this.ballShadowRing.position.set(0, 0.05, 0);
      for (const pm of this.padMeshes) {
        pm.butter.visible = true;
        pm.butter.rotation.y += dt * 2.2;
        pm.butter.position.y = 1.1 + Math.sin(nowSec * 3.5) * 0.15;
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.mysteryBoxGroup) {
      const boxActive = state.pbox?.a === 1;
      this.mysteryBoxGroup.visible = boxActive;
      if (boxActive) {
        this.mysteryCube.rotation.y += dt * 1.9;
        this.mysteryCube.rotation.x = Math.sin(nowSec * 2.2) * 0.18;
        this.mysteryCube.position.y = 2.3 + Math.sin(nowSec * 3.6) * 0.35;
        const pulse = 1 + Math.sin(nowSec * 6) * 0.14;
        this.mysteryBeacon.scale.setScalar(pulse);
        this.mysteryBeaconMat.opacity = 0.55 + Math.sin(nowSec * 6) * 0.25;
      }
    }

    if (state.pads) {
      state.pads.forEach((active, idx) => {
        const pm = this.padMeshes[idx];
        if (!pm) return;
        pm.butter.visible = Boolean(active);
        if (active) {
          pm.butter.rotation.y += dt * 2.5;
          pm.butter.position.y = 1.1 + Math.sin(nowSec * 4 + idx) * 0.16;
        }
      });
    }

    if (this.goalWallMeshes.blue) {
      const bWall = (state.gw?.b || 0) > 0;
      this.goalWallMeshes.blue.visible = bWall;
      if (bWall) {
        this.goalWallMeshes.blue.userData.wallMat.opacity = 0.36 + Math.sin(nowSec * 9) * 0.14;
      }
    }
    if (this.goalWallMeshes.red) {
      const rWall = (state.gw?.r || 0) > 0;
      this.goalWallMeshes.red.visible = rWall;
      if (rWall) {
        this.goalWallMeshes.red.userData.wallMat.opacity = 0.36 + Math.sin(nowSec * 9) * 0.14;
      }
    }

    const b = state.ball;
    this.ballMesh.position.lerp(this._v1.set(b.x, b.y, b.z), Math.min(1, dt * 26));
    if (this.ballIceShell) {
      const isFrozen = Boolean(b.frozen);
      this.ballIceShell.visible = isFrozen;
      if (isFrozen) {
        this.ballIceShell.position.copy(this.ballMesh.position);
        this.ballIceShell.rotation.y += dt * 1.1;
        if (Math.random() < 0.5) {
          this.spawnParticles(
            this.ballMesh.position.x + (Math.random() - 0.5) * 3.0,
            this.ballMesh.position.y + (Math.random() - 0.5) * 2.5,
            this.ballMesh.position.z + (Math.random() - 0.5) * 3.0,
            0x38bdf8,
            1,
            2.8,
            0.24
          );
        }
      }
    }
    const speedXZ = Math.hypot(b.vx, b.vz);
    if (speedXZ > 0.2) {
      this._axis.set(b.vz, 0, -b.vx).normalize();
      this.ballMesh.rotateOnWorldAxis(this._axis, (speedXZ * dt) / BALL.radius);
    }
    this.ballShadowRing.position.set(this.ballMesh.position.x, 0.05, this.ballMesh.position.z);
    const heightScale = Math.max(0.45, 1.15 - (this.ballMesh.position.y - BALL.radius) * 0.035);
    this.ballShadowRing.scale.setScalar(heightScale);

    if (b.fire) {
      const fColors = [0xff3d00, 0xff9100, 0xffe600];
      this.spawnParticles(
        this.ballMesh.position.x + (Math.random() - 0.5) * 1.1,
        this.ballMesh.position.y + (Math.random() - 0.5) * 1.1,
        this.ballMesh.position.z + (Math.random() - 0.5) * 1.1,
        fColors[Math.floor(Math.random() * fColors.length)],
        3,
        5.5,
        0.48
      );
    } else if (Math.hypot(b.vx, b.vy, b.vz) > 24 && Math.random() < 0.65) {
      this.spawnParticles(
        this.ballMesh.position.x,
        this.ballMesh.position.y,
        this.ballMesh.position.z,
        0xffdc4d,
        1,
        3.8,
        0.34
      );
    }

    const seenIds = new Set();
    let localPlayer = null;
    for (const p of state.players) {
      seenIds.add(p.id);
      if (p.id === localPlayerId) localPlayer = p;

      let mesh = this.playerMeshes.get(p.id);
      const desiredKey = `${p.cosmetic?.bread || 'altin'}_${p.cosmetic?.topping || 'kasar'}_${p.team}_${p.name}`;
      if (!mesh || mesh.userData.cosmeticKey !== desiredKey) {
        if (mesh) this.scene.remove(mesh);
        mesh = createToastMesh(p);
        mesh.position.set(p.x, p.y, p.z);
        this.scene.add(mesh);
        this.playerMeshes.set(p.id, mesh);
      }

      mesh.position.lerp(this._v1.set(p.x, p.y, p.z), Math.min(1, dt * 24));
      const u = mesh.userData;

      // Giant Toast / Shrink Curse smooth scale + Power-Up visual auras & Stun dizzy stars!
      const targetScale =
        p.powerupActive === 'giant'
          ? POWERUPS.giant.scale
          : (p.shrinkTimer || 0) > 0
            ? POWERUPS.shrink_curse.scale
            : 1.0;
      u.currentScale += (targetScale - u.currentScale) * Math.min(1, dt * 10);
      mesh.scale.setScalar(u.currentScale);

      u.groundRing.position.y = Math.max(0.05, (0.06 - mesh.position.y) / u.currentScale);
      if (u.groundRingMat) {
        if (p.powerupActive === 'magnet') u.groundRingMat.color.setHex(POWERUPS.magnet.colorHex);
        else if (p.powerupActive === 'giant') u.groundRingMat.color.setHex(POWERUPS.giant.colorHex);
        else if (p.powerupActive === 'stun_dash') u.groundRingMat.color.setHex(POWERUPS.stun_dash.colorHex);
        else if (p.powerupActive === 'flame_shot') u.groundRingMat.color.setHex(POWERUPS.flame_shot.colorHex);
        else if (p.powerupActive === 'butter_turbo') u.groundRingMat.color.setHex(POWERUPS.butter_turbo.colorHex);
        else if ((p.shrinkTimer || 0) > 0) u.groundRingMat.color.setHex(POWERUPS.shrink_curse.colorHex);
        else u.groundRingMat.color.setHex(u.teamColor);
      }

      if (u.magnetRing) {
        const isMag = p.powerupActive === 'magnet';
        u.magnetRing.visible = isMag;
        if (isMag) {
          u.magnetRing.scale.setScalar(1 / u.currentScale);
          u.magnetRing.position.y = Math.max(0.07, (0.09 - mesh.position.y) / u.currentScale);
          u.magnetRing.rotation.z += dt * 1.4;
          const distBall = Math.hypot(b.x - mesh.position.x, b.z - mesh.position.z);
          if (distBall < POWERUPS.magnet.radius && Math.random() < 0.45) {
            const t = Math.random();
            this.spawnParticles(
              b.x + (mesh.position.x - b.x) * t,
              b.y + (mesh.position.y + 1.5 - b.y) * t,
              b.z + (mesh.position.z - b.z) * t,
              POWERUPS.magnet.colorHex,
              1,
              3.5,
              0.24
            );
          }
        }
      }

      if (p.powerupActive === 'stun_dash' && Math.random() < 0.35) {
        this.spawnParticles(
          mesh.position.x + (Math.random() - 0.5) * 2.0,
          mesh.position.y + 0.6 + Math.random() * 1.8,
          mesh.position.z + (Math.random() - 0.5) * 2.0,
          POWERUPS.stun_dash.colorHex,
          1,
          5.0,
          0.2
        );
      }

      if (p.powerupActive === 'flame_shot' && Math.random() < 0.55) {
        this.spawnParticles(
          mesh.position.x + (Math.random() - 0.5) * 1.8,
          mesh.position.y + 0.7 + Math.random() * 1.6,
          mesh.position.z + (Math.random() - 0.5) * 1.8,
          Math.random() < 0.5 ? 0xff3d00 : 0xffb703,
          1,
          5.2,
          0.28
        );
      }

      if (p.powerupActive === 'butter_turbo' && Math.random() < 0.7) {
        this.spawnParticles(
          mesh.position.x - Math.sin(p.yaw) * 0.9 + (Math.random() - 0.5) * 1.1,
          mesh.position.y + 0.4 + Math.random() * 1.2,
          mesh.position.z - Math.cos(p.yaw) * 0.9 + (Math.random() - 0.5) * 1.1,
          Math.random() < 0.5 ? 0xffdf3b : 0xfff3a1,
          1,
          5.8,
          0.26
        );
      }

      if ((p.shrinkTimer || 0) > 0 && Math.random() < 0.35) {
        this.spawnParticles(
          mesh.position.x + (Math.random() - 0.5) * 1.4,
          mesh.position.y + 0.5 + Math.random() * 1.1,
          mesh.position.z + (Math.random() - 0.5) * 1.4,
          POWERUPS.shrink_curse.colorHex,
          1,
          3.8,
          0.2
        );
      }

      // ON FIRE! Goal streak flames rising from the toast
      if (p.onFire && Math.random() < 0.68) {
        const flameColors = [0xff4500, 0xff9500, 0xffe600];
        this.spawnParticles(
          mesh.position.x + (Math.random() - 0.5) * 1.5 * u.currentScale,
          mesh.position.y + (1.35 + Math.random() * 0.9) * u.currentScale,
          mesh.position.z + (Math.random() - 0.5) * 1.5 * u.currentScale,
          flameColors[Math.floor(Math.random() * flameColors.length)],
          1,
          6.2,
          0.32
        );
      }

      // 3D Emote Bubble pop-in & fade-out animation
      if (u.emoteSprite) {
        if (u.emoteTimer > 0) {
          u.emoteTimer = Math.max(0, u.emoteTimer - dt);
          const elapsed = (u.emoteMaxTime || 2.2) - u.emoteTimer;
          const popScale = elapsed < 0.22
            ? 0.4 + Math.sin((elapsed / 0.22) * (Math.PI * 0.65)) * 0.72
            : 1.0 + Math.sin(elapsed * 6) * 0.05;
          const invS = 1 / Math.max(0.45, u.currentScale);
          const finalS = 2.25 * popScale * invS;
          u.emoteSprite.scale.set(finalS, finalS, 1);
          u.emoteSprite.position.y = 4.65 + Math.sin(elapsed * 5) * 0.16;
          u.emoteSprite.material.opacity = u.emoteTimer < 0.4 ? u.emoteTimer / 0.4 : 1;
          if (u.emoteTimer <= 0) u.emoteSprite.visible = false;
        }
      }

      if (u.stunGroup) {
        const isStunned = (p.stunTimer || 0) > 0;
        u.stunGroup.visible = isStunned;
        if (isStunned) {
          u.stunGroup.rotation.y += dt * 7.5;
        }
      }

      if (!u.prevGrounded && p.grounded) {
        u.squash = 0.72;
      } else if (u.prevGrounded && !p.grounded) {
        u.squash = 1.24;
      }
      u.prevGrounded = p.grounded;
      u.squash += (1 - u.squash) * Math.min(1, dt * 12);
      const invSq = 1 / Math.sqrt(u.squash);
      u.bodyPivot.scale.set(invSq, u.squash, invSq);

      // Rotation, Celebration & Flip animation
      const speed = Math.hypot(p.vx, p.vz);
      if (p.celebrating) {
        const t = p.celebrationTime || 0;
        u.bodyPivot.rotation.set(0, p.yaw, 0);
        u.bodyPivot.position.y = 1.15;
        u.leftFoot.position.set(-0.48, -1.02, 0.05);
        u.rightFoot.position.set(0.48, -1.02, 0.05);

        if (p.celebrating === 'siuu') {
          // 🐐 SIUUU! Leap + 360° Spin + Power Slam Shockwave + Heroic Chest-Puff Stance!
          if (t < 0.45) {
            const k = t / 0.45;
            u.bodyPivot.position.y = 1.15 + Math.sin(k * Math.PI) * 4.4;
            u.bodyPivot.rotation.y = p.yaw + k * Math.PI * 2;
            u.bodyPivot.scale.set(0.88, 1.3, 0.88);
          } else if (t < 0.62) {
            if (!u.celebBurstDone) {
              u.celebBurstDone = true;
              this.spawnShockwave(mesh.position.x, 0.3, mesh.position.z, 0, 1, 0xffd02b);
              this.spawnParticles(mesh.position.x, 0.6, mesh.position.z, 0xffe45e, 26, 15, 0.32);
            }
            u.bodyPivot.scale.set(1.26, 0.72, 1.26);
            u.leftFoot.position.x = -0.78;
            u.rightFoot.position.x = 0.78;
          } else {
            const bounce = Math.abs(Math.sin((t - 0.62) * 8)) * 0.25;
            u.bodyPivot.position.y = 1.15 + bounce;
            u.bodyPivot.scale.set(1.22, 1.18, 1.22);
            u.bodyPivot.rotation.x = -0.26;
            u.leftFoot.position.x = -0.74;
            u.rightFoot.position.x = 0.74;
            if (Math.random() < 0.45) {
              this.spawnParticles(mesh.position.x, mesh.position.y + 2.4, mesh.position.z, 0xffd700, 1, 7, 0.24);
            }
          }
        } else if (p.celebrating === 'halay') {
          // 🇹🇷 Tost Halayı! Lively rhythmic Turkish bounce, shoulder-shimmy, footwork & twirls!
          u.bodyPivot.position.y = 1.15 + Math.abs(Math.sin(t * 11)) * 0.95;
          const twirl = Math.floor(t / 0.9) * Math.PI * 2 + Math.min(1, (t % 0.9) / 0.25) * 0;
          u.bodyPivot.rotation.y = p.yaw + Math.sin(t * 11) * 0.55 + (t > 1.1 && t < 1.6 ? ((t - 1.1) / 0.5) * Math.PI * 2 : twirl * 0);
          u.bodyPivot.rotation.z = Math.sin(t * 22) * 0.36;
          u.bodyPivot.scale.set(1.06, 1.04 + Math.sin(t * 22) * 0.08, 1.06);
          u.leftFoot.position.set(-0.52, -1.02 + Math.max(0, Math.sin(t * 16)) * 0.32, Math.sin(t * 16) * 0.4);
          u.rightFoot.position.set(0.52, -1.02 + Math.max(0, -Math.sin(t * 16)) * 0.32, -Math.sin(t * 16) * 0.4);
          if (Math.random() < 0.55) {
            const ang = t * 8;
            this.spawnParticles(
              mesh.position.x + Math.cos(ang) * 1.4,
              mesh.position.y + 1.4,
              mesh.position.z + Math.sin(ang) * 1.4,
              Math.random() < 0.5 ? 0xff4d4d : 0xffe45e,
              1,
              6,
              0.24
            );
          }
        } else if (p.celebrating === 'takla') {
          // 🤸 Takla + Breakdance Headspin! Double backflip into tornado upside-down spin!
          if (t < 0.78) {
            const k = t / 0.78;
            u.bodyPivot.position.y = 1.15 + Math.sin(k * Math.PI) * 5.2;
            u.bodyPivot.rotation.x = -k * Math.PI * 4;
            if (Math.random() < 0.75) {
              this.spawnParticles(mesh.position.x, u.bodyPivot.position.y, mesh.position.z, 0xffae2b, 1, 6, 0.25);
            }
          } else {
            if (!u.celebBurstDone) {
              u.celebBurstDone = true;
              this.spawnShockwave(mesh.position.x, 0.3, mesh.position.z, 0, 1, 0xfff08a);
            }
            const spinT = t - 0.78;
            u.bodyPivot.position.y = 1.25;
            u.bodyPivot.rotation.x = Math.PI; // Upside-down on its head!
            u.bodyPivot.rotation.y = p.yaw + spinT * 18;
            u.leftFoot.position.set(-0.62, -1.15 + Math.sin(spinT * 20) * 0.2, 0.25);
            u.rightFoot.position.set(0.62, -1.15 - Math.sin(spinT * 20) * 0.2, -0.25);
            if (Math.random() < 0.7) {
              this.spawnParticles(mesh.position.x, 0.4, mesh.position.z, 0xfff08a, 1, 9, 0.24);
            }
          }
        }
      } else {
        u.celebBurstDone = false;
        u.bodyPivot.position.y = 1.15;
        u.leftFoot.position.x = -0.48;
        u.leftFoot.position.y = -1.02;
        u.rightFoot.position.x = 0.48;
        u.rightFoot.position.y = -1.02;

        if (p.dashTimer > 0) {
          const progress = 1 - p.dashTimer / PLAYER.airDashDuration;
          const flipAngle = progress * Math.PI * 2;
          u.bodyPivot.rotation.set(0, p.yaw, 0);
          u.bodyPivot.rotateX(flipAngle);
          if (Math.random() < 0.75) {
            this.spawnParticles(mesh.position.x, mesh.position.y + 1.0, mesh.position.z, 0xffd24d, 1, 5.5, 0.24);
          }
        } else {
          u.bodyPivot.rotation.y = p.yaw;
          const targetPitch = p.sprinting ? 0.28 : p.sliding ? -0.14 : speed > 1 ? 0.1 : 0;
          u.bodyPivot.rotation.x += (targetPitch - u.bodyPivot.rotation.x) * Math.min(1, dt * 14);

          if ((p.stunTimer || 0) > 0) {
            u.bodyPivot.rotation.z = Math.sin(nowSec * 18) * 0.24;
            u.leftFoot.position.z *= 0.85;
            u.rightFoot.position.z *= 0.85;
          } else if (p.grounded && speed > 1.2) {
            u.walkCycle += dt * (p.sprinting ? 18 : 11);
            u.bodyPivot.rotation.z = p.sliding ? Math.sin(nowSec * 12) * 0.22 : Math.sin(u.walkCycle) * 0.12;
            u.leftFoot.position.z = Math.sin(u.walkCycle) * 0.35;
            u.rightFoot.position.z = -Math.sin(u.walkCycle) * 0.35;
          } else {
            u.bodyPivot.rotation.z *= 0.85;
            u.leftFoot.position.z *= 0.85;
            u.rightFoot.position.z *= 0.85;
          }

          if (p.grounded && (p.sliding || p.sprinting) && Math.random() < (p.sliding ? 0.75 : 0.45)) {
            this.spawnParticles(
              mesh.position.x - Math.sin(p.yaw) * 0.7,
              mesh.position.y + 0.25,
              mesh.position.z - Math.cos(p.yaw) * 0.7,
              p.sliding ? 0xfff08a : 0xffbd2e,
              1,
              p.sliding ? 6.5 : 4.5,
              0.24
            );
          }
        }
      }
    }

    for (const [id, mesh] of this.playerMeshes.entries()) {
      if (!seenIds.has(id)) {
        this.scene.remove(mesh);
        this.playerMeshes.delete(id);
      }
    }

    // Update Camera (Hero Celebration Cam -> Stylized Replay Director -> Mouse Free-Look / Normal Gameplay Cam!)
    if (state.phase === 'goal_celebration' && state.celebration?.scorerId) {
      this.lastReplayCut = -1;
      this.updateCelebrationCamera(dt, state);
    } else if ((state.phase === 'goal_replay' || state.phase === 'best_moment') && state.replay) {
      this.updateReplayCamera(dt, state);
    } else if (this.cameraMode === 'free') {
      this.lastReplayCut = -1;
      const targetFov = localPlayer?.dashTimer > 0 ? 73 : localPlayer?.sprinting ? 70 : 62;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 10);
        this.camera.updateProjectionMatrix();
      }
      this.updateFreeCam(dt, localPlayer);
    } else {
      this.lastReplayCut = -1;
      const targetFov = localPlayer?.dashTimer > 0 ? 73 : localPlayer?.sprinting ? 70 : 62;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 10);
        this.camera.updateProjectionMatrix();
      }
      this.updateCamera(dt, localPlayer);
    }
    this.renderer.render(this.scene, this.camera);
  }

  updateCelebrationCamera(dt, state) {
    const scorerId = state.celebration.scorerId;
    const scorer = state.players.find((p) => p.id === scorerId);
    const mesh = this.playerMeshes.get(scorerId);
    if (!scorer || !mesh) {
      this.updateCamera(dt, null);
      return;
    }

    const t = scorer.celebrationTime || 0;
    const angle = scorer.yaw + Math.sin(t * 1.35) * 0.45;
    const dist = 9.8;
    const camX = Math.max(-this.arena.halfWidth + 4, Math.min(this.arena.halfWidth - 4, mesh.position.x + Math.sin(angle) * dist));
    const camZ = Math.max(-this.arena.halfLength + 4, Math.min(this.arena.halfLength - 4, mesh.position.z + Math.cos(angle) * dist));
    const desiredPos = this._v1.set(camX, 4.3, camZ);
    const desiredLook = this._v2.set(mesh.position.x, 2.2, mesh.position.z);

    this.camera.position.lerp(desiredPos, Math.min(1, dt * 7.5));
    this.cameraLookAt.lerp(desiredLook, Math.min(1, dt * 10));
    this.camera.fov += (52 - this.camera.fov) * Math.min(1, dt * 8);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(this.cameraLookAt);
  }

  updateReplayCamera(dt, state) {
    const replay = state.replay;
    const progress = replay.progress || 0;
    const ballPos = this.ballMesh.position;
    const goalPos = replay.goalPos || { x: 0, y: 3, z: this.arena.halfLength };
    const goalSignZ = goalPos.z >= 0 ? 1 : -1;

    const scorerMesh = replay.scorerId ? this.playerMeshes.get(replay.scorerId) : null;
    const focusPos = scorerMesh
      ? this._v3.lerpVectors(scorerMesh.position, ballPos, 0.58)
      : this._v3.copy(ballPos);

    let cutIndex = 0;
    let targetFov = 50;
    const desiredPos = this._v1;
    const desiredLook = this._v2;

    if (progress < 0.42) {
      cutIndex = 0;
      targetFov = 48;
      const sideSign = ballPos.x >= 0 ? -1 : 1;
      desiredPos.set(
        focusPos.x + sideSign * 14.5,
        Math.max(3.6, focusPos.y + 3.2),
        focusPos.z - goalSignZ * 10.5
      );
      desiredLook.set(ballPos.x, Math.max(1.8, ballPos.y), ballPos.z);
    } else if (progress < 0.76) {
      cutIndex = 1;
      targetFov = 54;
      const cornerSide = goalPos.x >= 0 ? -1 : 1;
      desiredPos.set(
        cornerSide * (this.arena.goalHalfWidth - 1.4),
        4.6,
        goalSignZ * (this.arena.halfLength + this.arena.goalDepth - 1.0)
      );
      desiredLook.set(ballPos.x, Math.max(1.6, ballPos.y + 0.5), ballPos.z);
    } else {
      cutIndex = 2;
      targetFov = 58;
      const subT = (progress - 0.76) / 0.24;
      const orbitAngle = (goalSignZ > 0 ? Math.PI : 0) + (subT - 0.5) * 1.15;
      const orbitRadius = 18.5;
      desiredPos.set(
        Math.sin(orbitAngle) * orbitRadius,
        7.8 + Math.sin(subT * Math.PI) * 2.2,
        goalSignZ * this.arena.halfLength + Math.cos(orbitAngle) * orbitRadius
      );
      desiredLook.set(ballPos.x * 0.7, Math.max(2.4, ballPos.y), goalSignZ * (this.arena.halfLength + 1.5));
    }

    const isCutChange = cutIndex !== this.lastReplayCut;
    this.lastReplayCut = cutIndex;

    if (isCutChange) {
      this.camera.position.copy(desiredPos);
      this.cameraLookAt.copy(desiredLook);
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    } else {
      this.camera.position.lerp(desiredPos, Math.min(1, dt * 6.5));
      this.cameraLookAt.lerp(desiredLook, Math.min(1, dt * 9.5));
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this.cameraLookAt);
  }

  updateCamera(dt, localPlayer) {
    const ballPos = this.ballMesh.position;
    const scale = Math.max(1, this.arena.halfLength / 48);
    const desiredPos = this._v1.set(58 * scale, 38 * scale, 0);
    const desiredLook = this._v2.set(ballPos.x * 0.35, 3, ballPos.z * 0.35);

    if (this.cameraMode === 'stadium' || !localPlayer) {
      desiredPos.set(60 * scale, 38 * scale, ballPos.z * 0.28);
      desiredLook.set(-4, 3.5, ballPos.z * 0.38);
    } else {
      const pMesh = this.playerMeshes.get(localPlayer.id);
      const px = pMesh ? pMesh.position.x : localPlayer.x;
      const py = pMesh ? pMesh.position.y : localPlayer.y;
      const pz = pMesh ? pMesh.position.z : localPlayer.z;

      if (this.cameraMode === 'ball') {
        let dx = ballPos.x - px;
        let dz = ballPos.z - pz;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.5) {
          dx = 0;
          dz = localPlayer.team === 'blue' ? 1 : -1;
        } else {
          dx /= dist;
          dz /= dist;
        }
        desiredPos.set(px - dx * 15.5, Math.max(8.0, py + 8.0), pz - dz * 15.5);
        desiredLook.set(ballPos.x, Math.max(2.0, ballPos.y * 0.85), ballPos.z);
      } else {
        const attackDir = localPlayer.team === 'blue' ? 1 : -1;
        const camBackZ = pz - attackDir * 16.5;
        const biasX = (ballPos.x - px) * 0.16;
        desiredPos.set(px - biasX * 0.35, Math.max(9.0, py + 8.8), camBackZ);
        desiredLook.set(px + biasX, Math.max(2.2, py + 2.4), pz + attackDir * 14);
      }
    }

    const smooth = Math.min(1, dt * 8.5);
    this.camera.position.lerp(desiredPos, smooth);
    this.cameraLookAt.lerp(desiredLook, Math.min(1, dt * 11));
    this.camera.lookAt(this.cameraLookAt);
  }
}
