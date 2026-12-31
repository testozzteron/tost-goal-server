class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.muted = false;
    this.unlocked = false;

    const rawGoalVol = localStorage.getItem('tost_goal_vol');
    const rawSfxVol = localStorage.getItem('tost_sfx_vol');
    this.goalAnthemVolume =
      rawGoalVol !== null && Number.isFinite(Number(rawGoalVol))
        ? Math.max(0, Math.min(1, Number(rawGoalVol)))
        : 0.85;
    this.sfxVolume =
      rawSfxVol !== null && Number.isFinite(Number(rawSfxVol))
        ? Math.max(0, Math.min(1, Number(rawSfxVol)))
        : 0.85;

    // Shared Custom SFX Pack cache (slotId -> url & decoded AudioBuffer)
    this.sfxUrls = {};
    this.sfxBuffers = {};
    this.sfxLoadingUrls = {};
    this._noiseCache = new Map();

    // Per-Player Goal Anthems cache & playback (zero-latency!)
    this.anthemUrls = [];
    this.anthemBuffers = {};
    this.anthemLoading = new Set();
    this.activeAnthemSource = null;
    this.activeAnthemGain = null;
    this.goalAnthemEl = new Audio();
    this.goalAnthemEl.preload = 'auto';
    this.previewEl = new Audio();
    this.previewEl.preload = 'auto';
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolume;
        this.sfxGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        this.unlocked = true;
        this._preloadAllSfxBuffers();
        this._preloadAllAnthemBuffers();
      }).catch(() => {});
    } else if (this.ctx && this.ctx.state === 'running') {
      if (!this.unlocked) {
        this.unlocked = true;
        this._preloadAllSfxBuffers();
        this._preloadAllAnthemBuffers();
      }
    }
  }

  setGoalAnthemVolume(vol) {
    this.goalAnthemVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    localStorage.setItem('tost_goal_vol', String(this.goalAnthemVolume));
    const effective = this.muted ? 0 : this.goalAnthemVolume;
    if (this.activeAnthemGain && this.ctx) {
      this.activeAnthemGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.03);
    }
    this.goalAnthemEl.volume = effective;
    this.previewEl.volume = effective;
  }

  setSfxVolume(vol) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    localStorage.setItem('tost_sfx_vol', String(this.sfxVolume));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.03);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.03);
    }
    const goalEff = this.muted ? 0 : this.goalAnthemVolume;
    if (this.activeAnthemGain && this.ctx) {
      this.activeAnthemGain.gain.setTargetAtTime(goalEff, this.ctx.currentTime, 0.03);
    }
    this.goalAnthemEl.volume = goalEff;
    this.previewEl.volume = goalEff;
    return this.muted;
  }

  // ---- Per-Player Goal Anthems ----
  preloadGoalAnthems(anthems) {
    this.anthemUrls = (anthems || []).filter((a) => a && a.url).map((a) => a.url);
    if (this.unlocked) {
      this._preloadAllAnthemBuffers();
    }
  }

  _preloadAllAnthemBuffers() {
    for (const url of this.anthemUrls) {
      if (!this.anthemBuffers[url]) {
        this._loadAnthemBuffer(url);
      }
    }
  }

  async _loadAnthemBuffer(url) {
    if (!this.ctx || this.anthemLoading.has(url) || this.anthemBuffers[url]) return;
    this.anthemLoading.add(url);
    try {
      const resp = await fetch(url);
      if (!resp.ok) return;
      const arr = await resp.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(arr);
      this.anthemBuffers[url] = decoded;
    } catch {
      // Fall back to HTMLAudioElement if decode fails
    } finally {
      this.anthemLoading.delete(url);
    }
  }

  playGoalAnthem(url) {
    if (!url || this.muted || this.goalAnthemVolume <= 0.001) return;
    this.stopPreviewAnthem();
    this.stopGoalAnthem(0);

    const buf = this.anthemBuffers[url];
    if (buf && this.ctx && this.ctx.state === 'running') {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(this.goalAnthemVolume, this.ctx.currentTime);
      src.connect(g).connect(this.ctx.destination);
      src.onended = () => {
        if (this.activeAnthemSource === src) {
          this.activeAnthemSource = null;
          this.activeAnthemGain = null;
        }
      };
      this.activeAnthemSource = src;
      this.activeAnthemGain = g;
      src.start(0);
      return;
    }

    this.goalAnthemEl.src = url;
    this.goalAnthemEl.currentTime = 0;
    this.goalAnthemEl.volume = this.muted ? 0 : this.goalAnthemVolume;
    this.goalAnthemEl.play().catch(() => {});
    if (this.unlocked) this._loadAnthemBuffer(url);
  }

  stopGoalAnthem(fadeSec = 0.35) {
    if (this.activeAnthemSource && this.activeAnthemGain && this.ctx) {
      const src = this.activeAnthemSource;
      const g = this.activeAnthemGain;
      this.activeAnthemSource = null;
      this.activeAnthemGain = null;
      if (fadeSec > 0 && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + fadeSec);
        try { src.stop(now + fadeSec + 0.02); } catch {}
      } else {
        try { src.stop(); } catch {}
      }
    }
    if (!this.goalAnthemEl.paused) {
      this.goalAnthemEl.pause();
      this.goalAnthemEl.currentTime = 0;
    }
  }

  togglePreviewAnthem(url, onEnd) {
    this.unlock();
    if (!url) {
      this.stopPreviewAnthem();
      this.playGoal();
      if (onEnd) onEnd();
      return false;
    }
    if (!this.previewEl.paused && this.previewEl.dataset.url === url) {
      this.stopPreviewAnthem();
      if (onEnd) onEnd();
      return false;
    }
    this.stopPreviewAnthem();
    this.previewEl.dataset.url = url;
    this.previewEl.src = url;
    this.previewEl.currentTime = 0;
    this.previewEl.volume = this.muted ? 0 : this.goalAnthemVolume;
    this.previewEl.onended = () => {
      if (onEnd) onEnd();
    };
    this.previewEl.play().catch(() => {});
    return true;
  }

  stopPreviewAnthem() {
    if (!this.previewEl.paused) {
      this.previewEl.pause();
      this.previewEl.currentTime = 0;
    }
    this.previewEl.dataset.url = '';
  }

  // ---- Shared Custom SFX Preloading & Playback ----
  applySfxState(sfxMap) {
    if (!sfxMap) return;
    for (const [slotId, entry] of Object.entries(sfxMap)) {
      const nextUrl = entry ? entry.url : null;
      if (this.sfxUrls[slotId] !== nextUrl) {
        this.sfxUrls[slotId] = nextUrl;
        delete this.sfxBuffers[slotId];
        delete this.sfxLoadingUrls[slotId];
        if (nextUrl && this.unlocked) {
          this._loadSfxBuffer(slotId, nextUrl);
        }
      }
    }
  }

  _preloadAllSfxBuffers() {
    for (const [slotId, url] of Object.entries(this.sfxUrls)) {
      if (url && !this.sfxBuffers[slotId]) {
        this._loadSfxBuffer(slotId, url);
      }
    }
  }

  _getSoftNoiseBuffer(durSec = 0.16) {
    const key = String(durSec);
    if (this._noiseCache.has(key)) return this._noiseCache.get(key);
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * durSec));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Smooth brown/pink-tinted noise (much softer & warmer than harsh raw white noise!)
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      prev = prev * 0.65 + (Math.random() * 2 - 1) * 0.35;
      data[i] = prev * env;
    }
    this._noiseCache.set(key, buf);
    return buf;
  }

  async _loadSfxBuffer(slotId, url) {
    if (!this.ctx || this.sfxLoadingUrls[slotId] === url) return;
    this.sfxLoadingUrls[slotId] = url;
    try {
      const resp = await fetch(url);
      if (!resp.ok) return;
      const arr = await resp.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(arr);
      if (this.sfxUrls[slotId] === url) {
        this.sfxBuffers[slotId] = decoded;
      }
    } catch {
      // Fallback safely
    }
  }

  _playCustomOrFallback(slotId, fallbackFn, gainScale = 1.0) {
    if (this.muted || this.sfxVolume <= 0.001) return;
    if (!this.ctx) this.unlock();

    const customBuf = this.sfxBuffers[slotId];
    if (customBuf && this.ctx && this.ctx.state === 'running' && this.sfxGain) {
      const src = this.ctx.createBufferSource();
      src.buffer = customBuf;
      const g = this.ctx.createGain();
      g.gain.value = gainScale;
      src.connect(g).connect(this.sfxGain);
      src.start(0);
      return;
    }

    const customUrl = this.sfxUrls[slotId];
    if (customUrl) {
      const el = new Audio(customUrl);
      el.volume = Math.min(1, this.sfxVolume * gainScale);
      el.play().catch(() => {});
      if (this.unlocked) this._loadSfxBuffer(slotId, customUrl);
      return;
    }

    if (this._ready()) {
      fallbackFn();
    }
  }

  previewSfx(slotId) {
    this.unlock();
    switch (slotId) {
      case 'goal': this.playGoal(); break;
      case 'power_hit': this.playKick(1.0, true); break;
      case 'kick': this.playKick(0.65, false); break;
      case 'jump': this.playJump(); break;
      case 'air_dash': this.playAirDash(); break;
      case 'post_clang': this.playPostClang(); break;
      case 'boost': this.playBoostPickup(); break;
      case 'countdown': this.playCountdown(false); break;
      case 'go': this.playCountdown(true); break;
      case 'whistle': this.playWhistle(); break;
    }
  }

  _ready() {
    if (this.muted || this.sfxVolume <= 0.001) return false;
    if (!this.ctx) this.unlock();
    return Boolean(this.ctx && this.sfxGain && this.ctx.state === 'running');
  }

  playJump() {
    this._playCustomOrFallback('jump', () => {
      const now = this.ctx.currentTime;
      const v = 0.96 + Math.random() * 0.09; // subtle natural pitch variation

      // Warm, bouncy sine "boing-pop"
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(185 * v, now);
      osc.frequency.exponentialRampToValueAtTime(435 * v, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.17, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);

      // Soft warm harmonic shimmer
      const over = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      over.type = 'triangle';
      over.frequency.setValueAtTime(370 * v, now);
      over.frequency.exponentialRampToValueAtTime(660 * v, now + 0.08);
      og.gain.setValueAtTime(0.045, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      over.connect(og).connect(this.sfxGain);
      over.start(now);
      over.stop(now + 0.1);
    }, 0.85);
  }

  playAirDash() {
    this._playCustomOrFallback('air_dash', () => {
      const now = this.ctx.currentTime;
      const v = 0.96 + Math.random() * 0.08;

      // Smooth low sine boost punch
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(310 * v, now);
      osc.frequency.exponentialRampToValueAtTime(115 * v, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.19);

      // Silky low-passed air whoosh (zero harsh hiss!)
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._getSoftNoiseBuffer(0.17);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(1150 * v, now);
      bp.frequency.exponentialRampToValueAtTime(360 * v, now + 0.16);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.26, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      noise.connect(bp).connect(lp).connect(nGain).connect(this.sfxGain);
      noise.start(now);
    }, 0.9);
  }

  playKick(intensity = 0.6, isPower = false) {
    const slot = isPower ? 'power_hit' : 'kick';
    this._playCustomOrFallback(slot, () => {
      const now = this.ctx.currentTime;
      const v = 0.95 + Math.random() * 0.1;
      const amt = Math.max(0.35, Math.min(1.0, intensity));

      // Warm rubbery soccer-ball "thoomp" (pure sine body, zero grating sawtooth!)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime((isPower ? 205 : 155 + amt * 45) * v, now);
      osc.frequency.exponentialRampToValueAtTime((isPower ? 42 : 56) * v, now + (isPower ? 0.21 : 0.12));

      const vol = isPower ? 0.34 : 0.15 + amt * 0.12;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isPower ? 0.24 : 0.14));
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + (isPower ? 0.25 : 0.15));

      // Soft warm leather tap transient (heavily low-passed!)
      const tap = this.ctx.createBufferSource();
      tap.buffer = this._getSoftNoiseBuffer(0.05);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = isPower ? 1200 : 720;
      const tGain = this.ctx.createGain();
      tGain.gain.setValueAtTime(isPower ? 0.22 : 0.09 + amt * 0.06, now);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      tap.connect(lp).connect(tGain).connect(this.sfxGain);
      tap.start(now);

      if (isPower) {
        // Warm booming triangle overtone for rocket power shots
        const sub = this.ctx.createOscillator();
        const subLp = this.ctx.createBiquadFilter();
        subLp.type = 'lowpass';
        subLp.frequency.value = 950;
        const sg = this.ctx.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(140 * v, now);
        sub.frequency.exponentialRampToValueAtTime(48 * v, now + 0.18);
        sg.gain.setValueAtTime(0.14, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        sub.connect(subLp).connect(sg).connect(this.sfxGain);
        sub.start(now);
        sub.stop(now + 0.21);
      }
    }, isPower ? 1.0 : Math.max(0.55, intensity));
  }

  playLand(intensity = 0.7) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const g = Math.max(0.25, Math.min(0.85, intensity * 0.7));
    const v = 0.94 + Math.random() * 0.12;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102 * v, now);
    osc.frequency.exponentialRampToValueAtTime(44 * v, now + 0.075);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13 * g, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playBallBounce(intensity = 0.55) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const g = Math.max(0.2, Math.min(0.75, intensity * 0.65));
    const v = 0.95 + Math.random() * 0.1;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(138 * v, now);
    osc.frequency.exponentialRampToValueAtTime(70 * v, now + 0.068);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11 * g, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playBoostPickup() {
    this._playCustomOrFallback('boost', () => {
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        gain.gain.setValueAtTime(0.13, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.14);
        osc.connect(gain).connect(this.sfxGain);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.15);
      });
    }, 0.85);
  }

  playPostClang() {
    this._playCustomOrFallback('post_clang', () => {
      const now = this.ctx.currentTime;
      [420, 685, 1020].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.13 / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.36);
      });
    }, 0.9);
  }

  playCountdown(isGo = false) {
    const slot = isGo ? 'go' : 'countdown';
    this._playCustomOrFallback(slot, () => {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.35 : 0.16));
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + (isGo ? 0.36 : 0.18));
    }, 0.9);
  }

  playGoal() {
    this._playCustomOrFallback('goal', () => {
      const now = this.ctx.currentTime;
      [220, 277.18, 329.63, 440].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 1.02, now + 0.7);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(filter).connect(gain).connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + 0.98);
      });
    }, 1.0);
  }

  playWhistle() {
    this._playCustomOrFallback('whistle', () => {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400, now);
      osc.frequency.linearRampToValueAtTime(2750, now + 0.15);
      osc.frequency.linearRampToValueAtTime(2500, now + 0.45);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.52);
    }, 0.9);
  }
}

export const sound = new SoundEngine();
