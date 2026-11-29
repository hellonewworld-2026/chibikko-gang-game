/**
 * サウンド管理モジュール（v4.2：単一ロック解除Audio・世代トークン制御・スター加速演出・全12ステージLyria 3.5 MP3完全安定版）
 */
class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmMode = null;
    this.bgmStep = 0;

    // 世代トークン＆単一再利用 Audio プレイヤー（モバイル自動再生ブロック＆AbortError競合を完全防止）
    this.bgmSeq = 0;
    this.bgmAudio = typeof Audio === "function" ? new Audio() : null;
    this.bgmAudioSrc = "";
    this.bgmUsingAudio = false;
    this.bgmBoosted = false;
    this.bgmNeedsResume = false;
    this.audioUnlocked = false;
    this.activeVoices = 0;
    this.maxVoices = 14;

    if (this.bgmAudio) {
      this.bgmAudio.loop = true;
      this.bgmAudio.preload = "auto";
      this.bgmAudio.addEventListener("ended", () => {
        if (!this.bgmUsingAudio || this.muted || !this.bgmMode) return;
        try { this.bgmAudio.currentTime = 0; } catch (_) {}
        const p = this.bgmAudio.play();
        if (p && typeof p.catch === "function") p.catch(() => { this.bgmNeedsResume = true; });
      });
      this.bgmAudio.addEventListener("error", () => {
        if (!this.bgmUsingAudio || this.muted || !this.bgmMode || !this.bgmAudioSrc) return;
        const seq = this.bgmSeq;
        const tr = this.getActiveTrackMeta(this.bgmMode);
        if (tr) tr.failed = true;
        this.bgmUsingAudio = false;
        this.bgmNeedsResume = false;
        const fallbackId = this.bgmMode === "boss"
          ? ((this.bossTracks[this.activeBossTrackIdx] || this.bossTracks[0]).id)
          : this.bgmMode;
        this.startSynthBgm(fallbackId, seq);
      });
    }

    this.bossTracks = [
      { id: "boss1", title: "ちびっこギャングのテーマ", src: "assets/boss-theme.mp3", failed: false },
      { id: "boss2", title: "gang_v2（ネオン・オーバードライブ）", src: "assets/gang_v2.mp3", failed: false },
      { id: "boss3", title: "gang_v3（皇帝決戦メタル）", src: "assets/gang_v3.mp3", failed: false },
    ];
    this.activeBossTrackIdx = 0;
    this.forceSynthBoss = false;

    const STAGE_TRACK_TITLES = {
      stage01: "01. Lobby Floor Dash",
      stage02: "02. Midnight Gauntlet",
      stage03: "03. Top Floor Showdown",
      stage04: "04. Pipeline Plunge",
      stage05: "05. Midnight Skybridge Duel",
      stage06: "06. Full Pressure",
      stage07: "07. Gold Coin Coastline",
      stage08: "08. Glacial Passage",
      stage09: "09. Icy Fortress Breach",
      stage10: "10. Steel Over Lava",
      stage11: "11. Clockwork Siege",
      stage12: "12. The Last Keep",
    };
    this.stageTracks = {};
    for (let i = 1; i <= 12; i++) {
      const id = `stage${String(i).padStart(2, "0")}`;
      const relPath = `assets/bgm/${id}.mp3`;
      this.stageTracks[id] = {
        id,
        title: STAGE_TRACK_TITLES[id] || `Stage ${i} BGM`,
        src: relPath,
        available: true,
        failed: false,
      };
    }

    this.loadStageBgmManifest();
    this.installLifecycleHandlers();
  }

  getActiveTrackMeta(mode) {
    if (mode === "boss") return this.bossTracks[this.activeBossTrackIdx] || this.bossTracks[0];
    return this.stageTracks[mode] || null;
  }

  getStageTrackTitle(mode) {
    const tr = this.stageTracks[mode];
    return tr ? tr.title : null;
  }

  loadStageBgmManifest() {
    if (typeof fetch !== "function" || (typeof location !== "undefined" && location.protocol === "file:")) return;
    fetch("assets/bgm/manifest.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((manifest) => {
        if (!manifest || !Array.isArray(manifest.files)) return;
        for (const fname of manifest.files) {
          const id = String(fname).replace(/\.mp3$/i, "");
          if (this.stageTracks[id]) this.stageTracks[id].available = true;
        }
      })
      .catch(() => {});
  }

  installLifecycleHandlers() {
    if (typeof document === "undefined") return;
    const onGesture = () => {
      this.unlock();
      this.ensureBgmPlaying();
    };
    document.addEventListener("touchstart", onGesture, { capture: true, passive: true });
    document.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
    document.addEventListener("keydown", onGesture, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        this.init();
        this.ensureBgmPlaying();
      }
    });
  }

  unlock() {
    this.init();
    if (this.audioUnlocked || !this.bgmAudio) return;
    // BGM 未再生の初回タップ時に極短無音WAVで Audio 要素のモバイル自動再生ロックを事前解除
    if (!this.bgmMode && !this.bgmAudioSrc) {
      const silentWav = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      try {
        this.bgmAudio.volume = 0;
        this.bgmAudio.src = silentWav;
        const p = this.bgmAudio.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            this.audioUnlocked = true;
            if (!this.bgmMode) {
              try { this.bgmAudio.pause(); } catch (_) {}
            }
          }).catch(() => {});
        } else {
          this.audioUnlocked = true;
        }
      } catch (_) {}
    }
  }

  ensureBgmPlaying() {
    if (this.muted || !this.bgmMode) return;
    this.init();
    if (this.bgmUsingAudio && this.bgmAudio) {
      if (this.bgmAudio.paused || this.bgmNeedsResume) {
        try {
          this.bgmAudio.muted = false;
          this.bgmAudio.playbackRate = this.bgmBoosted ? 1.18 : 1.0;
          const p = this.bgmAudio.play();
          if (p && typeof p.then === "function") {
            p.then(() => {
              this.audioUnlocked = true;
              this.bgmNeedsResume = false;
            }).catch(() => {});
          }
        } catch (_) {}
      }
    } else if (!this.bgmUsingAudio && !this.bgmTimer) {
      const fallbackId = this.bgmMode === "boss"
        ? ((this.bossTracks[this.activeBossTrackIdx] || this.bossTracks[0]).id)
        : this.bgmMode;
      this.startSynthBgm(fallbackId, this.bgmSeq);
    }
  }

  setBgmBoost(active) {
    this.bgmBoosted = !!active;
    if (this.bgmAudio) {
      try {
        this.bgmAudio.playbackRate = this.bgmBoosted ? 1.18 : 1.0;
      } catch (_) {}
    }
  }

  pickRandomBossTrack() {
    const idx = Math.floor(Math.random() * this.bossTracks.length);
    this.activeBossTrackIdx = idx;
    return this.bossTracks[idx];
  }

  init() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended" || this.ctx.state === "interrupted") {
        this.ctx.resume().catch(() => {});
      }
    } catch (_) {}
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.muted) this.stopBgm(false);
    else if (this.bgmMode) this.startBgm(this.bgmMode, { restart: false });
    return this.muted;
  }

  toggleMute() { return this.setMuted(!this.muted); }

  playTone(freqStart, freqEnd, duration, type = "square", volume = 0.11, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx || this.activeVoices >= this.maxVoices) return;
    try {
      const safeDur = Math.max(0.015, duration);
      const safeVol = Math.max(0.002, volume);
      const now = this.ctx.currentTime + Math.max(0, delay);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + safeDur);
      gain.gain.setValueAtTime(safeVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + safeDur);
      osc.connect(gain); gain.connect(this.ctx.destination);
      this.activeVoices++;
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        try { osc.disconnect(); gain.disconnect(); } catch (_) {}
      };
      osc.start(now); osc.stop(now + safeDur + 0.02);
    } catch (_) {}
  }

  playNoise(duration, volume = 0.14, filterFreq = 1200, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx || this.activeVoices >= this.maxVoices) return;
    try {
      const safeDur = Math.max(0.015, duration);
      const safeVol = Math.max(0.002, volume);
      const now = this.ctx.currentTime + Math.max(0, delay);
      const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * safeDur));
      const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.setValueAtTime(filterFreq, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(safeVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + safeDur);
      src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      this.activeVoices++;
      src.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch (_) {}
      };
      src.start(now); src.stop(now + safeDur + 0.02);
    } catch (_) {}
  }

  // --- 基本＆専用武器SE ---
  playJump() { this.playTone(260, 580, 0.12, "square", 0.09); }
  playDoubleJump() { this.playTone(440, 920, 0.13, "triangle", 0.12); }
  playSpring() { this.playTone(220, 980, 0.22, "triangle", 0.14); }
  playCloudBounce() { this.playTone(300, 740, 0.16, "sine", 0.13); }
  playStomp() { this.playTone(320, 680, 0.09, "triangle", 0.13); this.playNoise(0.06, 0.1, 1400); }
  playHipDrop() { this.playTone(540, 140, 0.14, "sawtooth", 0.11); }
  playHipDropImpact() { this.playNoise(0.24, 0.22, 650); this.playTone(150, 48, 0.24, "sawtooth", 0.15); }
  playFruit() { this.playTone(659, 880, 0.07, "triangle", 0.11, 0); this.playTone(880, 1319, 0.12, "triangle", 0.11, 0.06); }
  playBoulderSmash() { this.playNoise(0.25, 0.22, 720); this.playTone(160, 52, 0.22, "sawtooth", 0.15); }
  playCoin() { this.playTone(988, 988, 0.06, "square", 0.08, 0); this.playTone(1319, 1319, 0.16, "square", 0.08, 0.055); }
  playMedal() { [659, 784, 1046, 1319, 1568].forEach((n, i) => this.playTone(n, n, 0.12, "triangle", 0.14, i * 0.065)); }
  playShopBuy() {
    this.playTone(784, 784, 0.07, "square", 0.09, 0);
    this.playTone(1046, 1046, 0.07, "square", 0.09, 0.07);
    this.playTone(1568, 1568, 0.16, "triangle", 0.13, 0.14);
  }
  playWeaponSwitch() { this.playTone(620, 880, 0.07, "square", 0.08); }
  playBlockBump() { this.playTone(180, 110, 0.09, "square", 0.11); }
  playPowerup() { [523, 659, 784, 1046, 1319].forEach((n, i) => this.playTone(n, n, 0.09, "triangle", 0.12, i * 0.055)); }
  playCheckpoint() { this.playTone(587, 587, 0.1, "triangle", 0.12, 0); this.playTone(880, 880, 0.22, "triangle", 0.13, 0.09); }
  playStageClear() { [523, 659, 784, 659, 784, 1046].forEach((n, i) => this.playTone(n, n, 0.14, "square", 0.1, i * 0.1)); }
  playBridgeCollapse() { this.playNoise(0.65, 0.22, 600); this.playTone(240, 55, 0.6, "sawtooth", 0.14); }
  playShoot() { this.playTone(920, 320, 0.08, "square", 0.07); }
  playSpreadShot() { this.playTone(760, 260, 0.09, "square", 0.08); this.playNoise(0.06, 0.08, 2200); }
  playLaser() { this.playTone(1480, 380, 0.14, "sawtooth", 0.09); this.playTone(980, 260, 0.12, "triangle", 0.07, 0.02); }
  // 水道局ヒロイン専用SE
  playWaterShot() { this.playNoise(0.09, 0.11, 2600); this.playTone(460, 720, 0.08, "sine", 0.09); }
  playWrenchThrow() { this.playTone(420, 260, 0.12, "triangle", 0.11); this.playTone(620, 380, 0.1, "square", 0.05, 0.04); }
  playHydroWave() { this.playNoise(0.22, 0.15, 2200); this.playTone(320, 680, 0.18, "sine", 0.11); }
  playGeyser() { this.playNoise(0.18, 0.12, 2400); this.playTone(260, 620, 0.16, "sine", 0.09); }

  playChargeReady() { this.playTone(880, 1320, 0.1, "triangle", 0.09); }
  playChargeShot() { this.playTone(580, 140, 0.24, "sawtooth", 0.15); this.playNoise(0.18, 0.16, 1600); }
  playSuper() {
    [440, 659, 880, 1319].forEach((n, i) => this.playTone(n, n * 1.1, 0.12, "sawtooth", 0.11, i * 0.04));
    this.playNoise(0.45, 0.2, 1900, 0.12);
    this.playTone(900, 180, 0.48, "square", 0.12, 0.14);
  }
  playDash() { this.playNoise(0.11, 0.12, 2400); this.playTone(540, 220, 0.1, "sawtooth", 0.06); }
  playHit() { this.playTone(220, 110, 0.07, "sawtooth", 0.09); }
  playShieldClang() { this.playTone(1200, 820, 0.09, "triangle", 0.12); }
  playEnemyDefeat() { this.playNoise(0.18, 0.15, 950); this.playTone(300, 90, 0.18, "square", 0.1); }
  playPlayerDamage() { this.playNoise(0.22, 0.18, 700); this.playTone(190, 65, 0.24, "sawtooth", 0.14); }
  playHeal() { this.playTone(523, 659, 0.1, "triangle", 0.12, 0); this.playTone(659, 1046, 0.16, "triangle", 0.12, 0.09); }
  playBossShot() { this.playNoise(0.09, 0.14, 1500); this.playTone(180, 70, 0.09, "sawtooth", 0.11); }
  playShotgun() { this.playNoise(0.16, 0.2, 1200); this.playTone(160, 52, 0.14, "sawtooth", 0.14); }
  playRocket() { this.playNoise(0.22, 0.16, 1800); this.playTone(280, 95, 0.22, "sawtooth", 0.11); }
  playExplosion() { this.playNoise(0.32, 0.24, 580); this.playTone(140, 38, 0.3, "sawtooth", 0.16); }
  playLaserWarn() { this.playTone(1100, 1320, 0.1, "square", 0.09, 0); this.playTone(1100, 1320, 0.1, "square", 0.09, 0.14); }
  playBossDash() { this.playTone(150, 420, 0.2, "sawtooth", 0.12); this.playNoise(0.18, 0.11, 1800, 0.05); }
  playWarning() { for (let i = 0; i < 3; i++) this.playTone(620, 440, 0.18, "sawtooth", 0.12, i * 0.28); }
  playBossAngry() {
    this.playTone(140, 520, 0.35, "sawtooth", 0.14, 0);
    this.playTone(520, 210, 0.25, "square", 0.12, 0.32);
    this.playNoise(0.35, 0.15, 1100, 0.08);
  }
  playBossTransform() {
    [196, 247, 294, 392, 587].forEach((n, i) => this.playTone(n, n * 1.15, 0.16, "sawtooth", 0.13, i * 0.09));
    this.playNoise(0.5, 0.2, 1300, 0.15);
  }
  playVictory() { [523, 659, 784, 1046, 784, 1046, 1319].forEach((n, i) => this.playTone(n, n, 0.16, "triangle", 0.14, i * 0.11)); }
  playGameOver() { [392, 349, 311, 261].forEach((n, i) => this.playTone(n, n * 0.96, 0.24, "sawtooth", 0.1, i * 0.22)); }

  startBgm(mode, options = {}) {
    const { restart = true } = options;
    this.bgmMode = mode;
    const seq = ++this.bgmSeq;
    if (this.muted) {
      if (this.bgmTimer) { window.clearInterval(this.bgmTimer); this.bgmTimer = null; }
      if (this.bgmAudio) { try { this.bgmAudio.pause(); } catch (_) {} }
      return;
    }
    this.init();
    if (this.bgmTimer) { window.clearInterval(this.bgmTimer); this.bgmTimer = null; }

    const isBoss = mode === "boss";
    const tr = this.getActiveTrackMeta(mode);
    const fallbackId = isBoss ? ((this.bossTracks[this.activeBossTrackIdx] || this.bossTracks[0]).id) : mode;
    const canUseMp3 = !!(
      this.bgmAudio &&
      tr &&
      !tr.failed &&
      (isBoss ? !this.forceSynthBoss : tr.available)
    );

    if (canUseMp3) {
      const sameTrack = this.bgmAudioSrc === tr.src;
      this.bgmUsingAudio = true;
      this.bgmNeedsResume = false;

      if (!sameTrack) {
        try { this.bgmAudio.pause(); } catch (_) {}
        this.bgmAudioSrc = tr.src;
        this.bgmAudio.src = tr.src;
        try { this.bgmAudio.load(); } catch (_) {}
      } else if (restart) {
        try { this.bgmAudio.currentTime = 0; } catch (_) {}
      }

      this.bgmAudio.loop = true;
      this.bgmAudio.muted = false;
      this.bgmAudio.volume = isBoss ? 0.56 : 0.5;
      try { this.bgmAudio.playbackRate = this.bgmBoosted ? 1.18 : 1.0; } catch (_) {}

      // 同一トラックを継続再生中なら不要な再playを避ける
      if (sameTrack && !restart && !this.bgmAudio.paused) return;

      const p = this.bgmAudio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          if (seq !== this.bgmSeq || this.muted) {
            try { this.bgmAudio.pause(); } catch (_) {}
            return;
          }
          this.audioUnlocked = true;
          this.bgmNeedsResume = false;
        }).catch((err) => {
          if (seq !== this.bgmSeq || this.muted) return;
          const errName = err && err.name;
          if (errName === "AbortError") return;
          if (errName === "NotAllowedError") {
            // 自動再生ブロック時は次のユーザー操作で即座に本来のMP3を再生できるよう待機
            this.bgmNeedsResume = true;
            return;
          }
          tr.failed = true;
          this.bgmUsingAudio = false;
          this.startSynthBgm(fallbackId, seq);
        });
      }
      return;
    }

    if (this.bgmAudio) { try { this.bgmAudio.pause(); } catch (_) {} }
    this.bgmUsingAudio = false;
    this.bgmNeedsResume = false;
    this.startSynthBgm(fallbackId, seq);
  }

  startSynthBgm(mode, expectedSeq = this.bgmSeq) {
    if (expectedSeq !== this.bgmSeq || this.muted) return;
    if (this.bgmTimer) { window.clearInterval(this.bgmTimer); this.bgmTimer = null; }
    // 音名→周波数テーブル（純粋な8-bit ファミコン 2A03 チップチューン用）
    const N = {
      _: 0,
      E2: 82, F2: 87, Gb2: 92, G2: 98, Ab2: 104, A2: 110, Bb2: 117, B2: 123,
      C3: 131, Db3: 139, D3: 147, Eb3: 156, E3: 165, F3: 175, Gb3: 185, G3: 196, Ab3: 208, A3: 220, Bb3: 233, B3: 247,
      C4: 262, Db4: 277, D4: 294, Eb4: 311, E4: 330, F4: 349, Gb4: 370, G4: 392, Ab4: 415, A4: 440, Bb4: 466, B4: 494,
      C5: 523, Db5: 554, D5: 587, Eb5: 622, E5: 659, F5: 698, Gb5: 740, G5: 784, Ab5: 831, A5: 880, Bb5: 932, B5: 988,
      C6: 1046, D6: 1175, E6: 1319,
    };
    const seq = (str) => str.trim().split(/\s+/).map((k) => N[k] || 0);

    const tracks = {
      // ST1: 高層オフィスフロア（爽快ヒロイック・ファミコン王道1面）
      stage01: {
        tempo: 136, wave: "square", drums: "standard",
        melody: seq("E5 _ G5 A5 G5 E5 D5 C5  D5 _ E5 G5 A5 _ G5 _  C6 B5 A5 G5 E5 G5 A5 G5  F5 E5 D5 C5 D5 _ G4 _"),
        harm:   seq("C5 _ E5 F5 E5 C5 B4 G4  B4 _ C5 E5 F5 _ E5 _  A5 G5 F5 E5 C5 E5 F5 E5  D5 C5 B4 G4 B4 _ _ _"),
        bass:   seq("C3 G3 C3 G3 E3 G3 C3 G3  G3 D3 G3 D3 F3 C3 G3 D3  A2 E3 A2 E3 C3 G3 C3 G3  F3 C3 G3 D3 G3 B2 D3 G3"),
      },
      // ST2: 残業サーバー＆連絡通路（電脳サイバー・ハイスピード短調アルペジオ）
      stage02: {
        tempo: 124, wave: "square", drums: "drive",
        melody: seq("A4 C5 E5 A5 G5 E5 C5 E5  F5 E5 D5 C5 B4 _ E5 _  A4 C5 E5 A5 B5 A5 G5 E5  F5 G5 A5 E5 D5 C5 B4 _"),
        harm:   seq("E4 A4 C5 E5 D5 B4 A4 C5  C5 B4 A4 G4 Ab4 _ B4 _  E4 A4 C5 E5 G5 E5 D5 B4  C5 D5 E5 C5 B4 A4 Ab4 _"),
        bass:   seq("A2 A2 A3 A2 G2 G2 G3 G2  F2 F2 F3 F2 E3 E3 Ab3 E3  A2 A2 A3 A2 G2 G2 G3 G2  F3 F3 E3 E3 D3 C3 B2 E3"),
      },
      // ST3: オフィス最上階フロント（熱血ストリート＆ボス前決戦）
      stage03: {
        tempo: 122, wave: "square", drums: "drive",
        melody: seq("E5 E5 G5 A5 _ G5 E5 D5  E5 G5 B5 A5 G5 _ E5 _  D5 D5 F5 G5 _ F5 D5 C5  B4 D5 G5 F5 E5 _ _ _"),
        harm:   seq("B4 B4 E5 F5 _ E5 B4 A4  B4 E5 G5 F5 E5 _ B4 _  A4 A4 D5 E5 _ D5 A4 G4  G4 B4 D5 C5 B4 _ _ _"),
        bass:   seq("E3 E3 B2 E3 G3 G3 D3 G3  E3 E3 B2 E3 C3 C3 D3 D3  D3 D3 A2 D3 F3 F3 C3 F3  G3 G3 B2 D3 E3 B2 G2 B2"),
      },
      // ST4: 水道工事現場パイプライン（バブルファンク＆軽快ワークリズム）
      stage04: {
        tempo: 138, wave: "square", drums: "funk",
        melody: seq("G4 _ B4 D5 G5 _ F5 E5  D5 C5 B4 A4 B4 _ G4 _  C5 _ E5 G5 A5 G5 F5 E5  D5 _ F5 A5 G5 _ _ _"),
        harm:   seq("D4 _ G4 B4 D5 _ C5 B4  A4 G4 Gb4 D4 G4 _ D4 _  G4 _ C5 E5 F5 E5 D5 C5  A4 _ D5 F5 D5 _ _ _"),
        bass:   seq("G2 G3 D3 G3 G2 G3 F3 E3  D3 A3 D3 A3 G2 D3 G3 D3  C3 G3 C3 G3 F3 C3 F3 C3  D3 A3 D3 A3 G2 B2 D3 G3"),
      },
      // ST5: 青空クラウド高架水道橋（青空アスレチック・爽快スキップ）
      stage05: {
        tempo: 132, wave: "square", drums: "standard",
        melody: seq("F5 _ A5 C6 Bb5 A5 G5 F5  G5 _ A5 Bb5 C6 _ _ _  D6 C6 Bb5 A5 G5 A5 Bb5 G5  A5 G5 F5 E5 F5 _ C5 _"),
        harm:   seq("C5 _ F5 A5 G5 F5 E5 C5  E5 _ F5 G5 A5 _ _ _  Bb5 A5 G5 F5 E5 F5 G5 E5  F5 E5 C5 Bb4 C5 _ A4 _"),
        bass:   seq("F3 C3 F3 C3 Bb2 F3 Bb2 F3  C3 G3 C3 G3 F3 C3 A2 C3  Bb2 F3 Bb2 F3 C3 G3 C3 G3  F3 C3 C3 G3 F3 A2 C3 F3"),
      },
      // ST6: 夕焼け貯水タンク屋上（哀愁エモーショナル8-bitアクション）
      stage06: {
        tempo: 130, wave: "square", drums: "drive",
        melody: seq("D5 _ F5 A5 G5 F5 E5 D5  C5 _ E5 G5 F5 _ D5 _  Bb4 _ D5 F5 A5 G5 F5 E5  F5 G5 A5 G5 E5 _ A4 _"),
        harm:   seq("A4 _ D5 F5 E5 D5 C5 A4  G4 _ C5 E5 D5 _ A4 _  F4 _ Bb4 D5 F5 E5 D5 C5  D5 E5 F5 E5 Db5 _ _ _"),
        bass:   seq("D3 A3 D3 A3 Bb2 F3 Bb2 F3  C3 G3 C3 G3 D3 A3 D3 A3  Bb2 F3 Bb2 F3 C3 G3 C3 G3  D3 A3 A2 E3 A2 Db3 E3 A3"),
      },
      // ST7: 南国ジャングル海岸（高橋名人の冒険島風トロピカル）
      stage07: {
        tempo: 136, wave: "square", drums: "funk",
        melody: seq("G5 E5 C5 E5 G5 _ A5 G5  F5 D5 B4 D5 F5 _ G5 F5  E5 C5 G4 C5 E5 G5 A5 G5  F5 E5 D5 C5 D5 _ G4 _"),
        harm:   seq("E5 C5 G4 C5 E5 _ F5 E5  D5 B4 G4 B4 D5 _ E5 D5  C5 G4 E4 G4 C5 E5 F5 E5  D5 C5 B4 G4 B4 _ _ _"),
        bass:   seq("C3 G3 E3 G3 C3 G3 C3 G3  G2 D3 B2 D3 G2 D3 G2 B2  C3 G3 E3 G3 A2 E3 A2 E3  F3 C3 G3 D3 G2 B2 D3 G3"),
      },
      // ST8: 氷の地下貯水洞窟（キラキラ高音クリスタル・アイス）
      stage08: {
        tempo: 140, wave: "triangle", drums: "light",
        melody: seq("E5 B5 G5 B5 E5 B5 A5 G5  Gb5 A5 D6 A5 Gb5 A5 G5 Gb5  E5 G5 C6 G5 D5 Gb5 B5 Gb5  E5 Gb5 G5 A5 B5 _ _ _"),
        harm:   seq("B4 E5 _ G5 B4 E5 _ E5  D5 Gb5 _ A5 D5 Gb5 _ D5  C5 E5 _ G5 B4 D5 _ Gb5  C5 D5 E5 Gb5 G5 _ _ _"),
        bass:   seq("E3 B2 E3 B2 E3 B2 G3 E3  D3 A2 D3 A2 D3 A2 Gb3 D3  C3 G2 C3 G2 B2 Gb3 B2 Gb3  C3 G2 D3 A2 E3 B2 E3 B2"),
      },
      // ST9: 氷結地下神殿の強襲（悪魔城ドラキュラ風バロック短調）
      stage09: {
        tempo: 120, wave: "square", drums: "drive",
        melody: seq("D5 F5 A5 D6 Db6 A5 G5 F5  E5 G5 Bb5 A5 G5 F5 E5 D5  C5 E5 G5 C6 B5 G5 F5 E5  D5 E5 F5 A5 G5 F5 E5 _"),
        harm:   seq("A4 D5 F5 A5 A5 F5 E5 D5  Bb4 E5 G5 F5 E5 D5 Db5 A4  G4 C5 E5 G5 G5 E5 D5 C5  A4 Db5 D5 F5 E5 D5 Db5 _"),
        bass:   seq("D3 D3 A2 D3 Db3 Db3 A2 Db3  C3 C3 G2 C3 Bb2 Bb2 F2 Bb2  C3 C3 G2 C3 G2 G2 D3 G2  A2 A2 A2 A2 A2 Db3 E3 A3"),
      },
      // ST10: 灼熱マグマ工事区域（灼熱ヘヴィ8-bitハードリフ）
      stage10: {
        tempo: 118, wave: "square", drums: "heavy",
        melody: seq("E4 E4 G4 A4 Bb4 A4 G4 E4  E4 E4 B4 A4 G4 _ E4 _  G4 G4 Bb4 C5 D5 C5 Bb4 G4  A4 _ Bb4 A4 G4 E4 D4 E4"),
        harm:   seq("B4 _ E5 _ F5 E5 D5 B4  B4 _ G5 F5 E5 _ B4 _  D5 _ G5 _ A5 G5 F5 D5  E5 _ F5 E5 D5 B4 A4 B4"),
        bass:   seq("E3 E3 E3 E3 Bb2 Bb2 A2 G2  E3 E3 E3 E3 G2 G2 A2 B2  G2 G2 G2 G2 Bb2 Bb2 C3 D3  A2 A2 Bb2 A2 G2 E3 D3 B2"),
      },
      // ST11: 鉄鎖の要塞回廊（ワイリー城風・高速緊迫チップチューン）
      stage11: {
        tempo: 112, wave: "square", drums: "heavy",
        melody: seq("C5 _ Eb5 G5 F5 Eb5 D5 C5  D5 _ F5 Ab5 G5 F5 Eb5 D5  Eb5 _ G5 C6 Bb5 Ab5 G5 F5  G5 _ Ab5 G5 F5 Eb5 D5 _"),
        harm:   seq("G4 _ C5 Eb5 D5 C5 B4 G4  B4 _ D5 F5 Eb5 D5 C5 B4  C5 _ Eb5 G5 G5 F5 Eb5 D5  D5 _ F5 Eb5 D5 C5 B4 _"),
        bass:   seq("C3 C3 G2 C3 C3 C3 G2 C3  G2 G2 D3 G2 G2 G2 D3 G2  Ab2 Ab2 Eb3 Ab2 Bb2 Bb2 F3 Bb2  G2 G2 G2 G2 G2 B2 D3 G3"),
      },
      // ST12: 皇帝要塞・最終決戦（壮大ヒロイック8-bitファイナル）
      stage12: {
        tempo: 108, wave: "square", drums: "heavy",
        melody: seq("A4 _ C5 E5 A5 _ G5 A5  B5 _ A5 G5 E5 _ D5 E5  F5 _ G5 A5 C6 B5 A5 G5  A5 _ B5 C6 D6 C6 B5 _"),
        harm:   seq("E4 _ A4 C5 E5 _ D5 E5  G5 _ F5 E5 C5 _ B4 C5  C5 _ D5 F5 A5 G5 F5 E5  E5 _ G5 A5 B5 A5 Ab5 _"),
        bass:   seq("A2 A2 E3 A2 A2 A2 E3 A2  G2 G2 D3 G2 C3 C3 G2 C3  F2 F2 C3 F2 G2 G2 D3 G2  A2 A2 G2 G2 F2 E3 Ab2 E3"),
      },
      // ボス曲（MP3再生失敗時のファミコン風フォールバック）
      boss1: {
        tempo: 126, wave: "square", drums: "heavy",
        melody: seq("A4 C5 D5 E5 Eb5 D5 C5 B4  A4 E5 G5 A5 Ab5 G5 E5 D5"),
        harm:   seq("E4 A4 B4 C5 B4 A4 G4 Ab4  E4 C5 E5 F5 E5 D5 C5 B4"),
        bass:   seq("A2 A2 A2 C3 A2 A2 D3 C3  A2 A2 E3 E3 D3 C3 B2 A2"),
      },
      boss2: {
        tempo: 118, wave: "square", drums: "heavy",
        melody: seq("E5 E5 G5 A5 B5 A5 G5 E5  D5 E5 G5 C6 B5 A5 G5 E5"),
        harm:   seq("B4 B4 D5 E5 G5 E5 D5 B4  A4 B4 D5 G5 G5 E5 D5 B4"),
        bass:   seq("A2 A2 E3 A2 D3 D3 G3 D3  C3 C3 G3 C3 D3 E3 G3 E3"),
      },
      boss3: {
        tempo: 112, wave: "square", drums: "heavy",
        melody: seq("D5 F5 A5 D6 Db6 A5 F5 D5  E5 G5 B5 E6 D6 B5 G5 E5"),
        harm:   seq("A4 D5 F5 A5 A5 F5 D5 A4  B4 E5 G5 B5 B5 G5 E5 B4"),
        bass:   seq("D3 D3 D3 D3 Db3 Db3 Db3 Db3  C3 C3 C3 C3 B2 B2 B2 B2"),
      },
      // スター無敵BGM（王道ファミコン無敵テーマ）
      star: {
        tempo: 108, wave: "square", drums: "drive",
        melody: seq("C5 C5 C5 E5 C5 E5 G5 E5  D5 D5 D5 Gb5 D5 Gb5 A5 Gb5"),
        harm:   seq("G4 G4 G4 C5 G4 C5 E5 C5  A4 A4 A4 D5 A4 D5 Gb5 D5"),
        bass:   seq("C3 E3 G3 E3 C3 E3 G3 E3  D3 Gb3 A3 Gb3 D3 Gb3 A3 Gb3"),
      },
    };

    const tr = tracks[mode] || tracks.stage01;
    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || expectedSeq !== this.bgmSeq || !this.ctx) return;
      const idx = this.bgmStep % tr.melody.length;
      const dur = (tr.tempo / 1000) * 0.72;
      const m = tr.melody[idx];
      const h = tr.harm ? tr.harm[idx % tr.harm.length] : 0;
      const b = tr.bass[idx % tr.bass.length];

      // ファミコン 2A03 風：矩形波CH1(リード) + 矩形波CH2(ハモリ) + 三角波CH3(ベース) + ノイズCH4(ドラム)
      if (m > 0) this.playTone(m, m, dur, tr.wave, 0.036);
      if (h > 0) this.playTone(h, h, dur * 0.85, "square", 0.018);
      if (b > 0) this.playTone(b, b, (tr.tempo / 1000) * 0.8, "triangle", 0.052);

      if (tr.drums === "heavy") {
        if (idx % 4 === 0 || idx % 8 === 6) this.playTone(105, 36, 0.07, "sine", 0.085);
        if (idx % 4 === 2) this.playNoise(0.06, 0.055, 2400);
        else if (idx % 2 === 1) this.playNoise(0.024, 0.025, 5800);
      } else if (tr.drums === "drive") {
        if (idx % 4 === 0) this.playTone(98, 36, 0.065, "sine", 0.075);
        else if (idx % 4 === 2) this.playNoise(0.055, 0.048, 2500);
        else if (idx % 2 === 1) this.playNoise(0.022, 0.022, 5400);
      } else if (tr.drums === "funk") {
        if (idx % 4 === 0 || idx % 8 === 5) this.playTone(92, 38, 0.06, "sine", 0.07);
        if (idx % 4 === 2) this.playNoise(0.048, 0.042, 2900);
        else if (idx % 2 === 1) this.playNoise(0.02, 0.02, 6000);
      } else if (tr.drums === "light") {
        if (idx % 4 === 0) this.playTone(88, 42, 0.05, "sine", 0.045);
        else if (idx % 4 === 2) this.playNoise(0.03, 0.025, 4200);
      } else if (tr.drums) {
        if (idx % 4 === 0) this.playTone(95, 36, 0.065, "sine", 0.07);
        else if (idx % 4 === 2) this.playNoise(0.05, 0.042, 2200);
        else if (idx % 2 === 1) this.playNoise(0.022, 0.02, 5200);
      }
      this.bgmStep++;
    }, tr.tempo);
  }

  stopBgm(clearMode = true) {
    this.bgmSeq++;
    if (this.bgmTimer) { window.clearInterval(this.bgmTimer); this.bgmTimer = null; }
    this.bgmNeedsResume = false;
    if (this.bgmAudio) {
      try {
        this.bgmAudio.pause();
        if (clearMode) this.bgmAudio.currentTime = 0;
      } catch (_) {}
    }
    if (clearMode) {
      this.bgmMode = null;
      this.bgmUsingAudio = false;
      this.setBgmBoost(false);
    }
  }
}

window.soundManager = new SoundManager();
