/**
 * サウンド管理モジュール（Web Audio API + ボス戦MP3 3曲ランダム再生）
 * - ボス戦BGM：boss-theme.mp3 / gang_v2.mp3 / gang_v3.mp3 の3曲からランダム選曲（MP3未配置時は専用マルチトラックシンセへ自動フォールバック）
 * - ワールド別BGM：南国ジャングル / 青空・屋上 / 氷の洞窟 / 火山要塞 / 無敵スター
 */
class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmMode = null;
    this.bgmStep = 0;

    // ボス戦3曲（既存 + Google Drive追加2曲: gang_v2 / gang_v3）
    this.bossTracks = [
      { id: "boss1", title: "ちびっこギャングのテーマ", src: "assets/boss-theme.mp3", audio: null, failed: false },
      { id: "boss2", title: "gang_v2（ネオン・オーバードライブ）", src: "assets/gang_v2.mp3", audio: null, failed: false },
      { id: "boss3", title: "gang_v3（皇帝決戦メタル）", src: "assets/gang_v3.mp3", audio: null, failed: false },
    ];
    this.activeBossTrackIdx = 0;
    this.forceSynthBoss = false; // スタンドアロンHTML等で外部MP3が無い場合の切替フラグ
  }

  ensureBossTrackAudio(track) {
    if (!track.audio && !track.failed && !this.forceSynthBoss) {
      const audio = new Audio(track.src);
      audio.loop = true;
      audio.volume = 0.56;
      audio.preload = "auto";
      audio.addEventListener("error", () => {
        track.failed = true;
      });
      track.audio = audio;
    }
    return track.audio;
  }

  // ボス戦開始時に3曲からランダムに1曲を選択し、曲名を返す
  pickRandomBossTrack() {
    const idx = Math.floor(Math.random() * this.bossTracks.length);
    this.activeBossTrackIdx = idx;
    const tr = this.bossTracks[idx];
    if (tr.audio) {
      tr.audio.pause();
      try {
        tr.audio.currentTime = 0;
      } catch (_) {}
    }
    return tr;
  }

  getCurrentBossTrackTitle() {
    const tr = this.bossTracks[this.activeBossTrackIdx];
    return tr ? tr.title : "ボス戦テーマ";
  }

  resetBossBgm() {
    for (const tr of this.bossTracks) {
      if (tr.audio) {
        tr.audio.pause();
        try {
          tr.audio.currentTime = 0;
        } catch (_) {}
      }
    }
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.muted) {
      this.stopBgm(false);
    } else if (this.bgmMode) {
      this.startBgm(this.bgmMode);
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  playTone(freqStart, freqEnd, duration, type = "square", volume = 0.11, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, volume = 0.14, filterFreq = 1200, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // --- アクション＆ギミック効果音 ---
  playJump() { this.playTone(260, 580, 0.12, "square", 0.09); }
  playDoubleJump() { this.playTone(440, 920, 0.13, "triangle", 0.12); }
  playSpring() { this.playTone(220, 980, 0.22, "triangle", 0.14); }
  playCloudBounce() { this.playTone(300, 740, 0.16, "sine", 0.13); }
  playStomp() {
    this.playTone(320, 680, 0.09, "triangle", 0.13);
    this.playNoise(0.06, 0.1, 1400);
  }
  playHipDrop() { this.playTone(540, 140, 0.14, "sawtooth", 0.11); }
  playHipDropImpact() {
    this.playNoise(0.24, 0.22, 650);
    this.playTone(150, 48, 0.24, "sawtooth", 0.15);
  }
  playSkateboard() {
    const notes = [440, 554, 659, 880];
    notes.forEach((n, i) => this.playTone(n, n * 1.05, 0.08, "triangle", 0.12, i * 0.045));
  }
  playFruit() {
    this.playTone(659, 880, 0.07, "triangle", 0.11, 0);
    this.playTone(880, 1319, 0.12, "triangle", 0.11, 0.06);
  }
  playBoulderSmash() {
    this.playNoise(0.25, 0.22, 720);
    this.playTone(160, 52, 0.22, "sawtooth", 0.15);
  }
  playCoin() {
    this.playTone(988, 988, 0.06, "square", 0.08, 0);
    this.playTone(1319, 1319, 0.16, "square", 0.08, 0.055);
  }
  playMedal() {
    const notes = [659, 784, 1046, 1319, 1568];
    notes.forEach((n, i) => this.playTone(n, n, 0.12, "triangle", 0.14, i * 0.065));
  }
  playShopBuy() {
    this.playTone(784, 784, 0.07, "square", 0.09, 0);
    this.playTone(1046, 1046, 0.07, "square", 0.09, 0.07);
    this.playTone(1568, 1568, 0.16, "triangle", 0.13, 0.14);
  }
  playWeaponSwitch() { this.playTone(620, 880, 0.07, "square", 0.08); }
  playBlockBump() { this.playTone(180, 110, 0.09, "square", 0.11); }
  playPowerup() {
    const notes = [523, 659, 784, 1046, 1319];
    notes.forEach((n, i) => this.playTone(n, n, 0.09, "triangle", 0.12, i * 0.055));
  }
  playCheckpoint() {
    this.playTone(587, 587, 0.1, "triangle", 0.12, 0);
    this.playTone(880, 880, 0.22, "triangle", 0.13, 0.09);
  }
  playStageClear() {
    const notes = [523, 659, 784, 659, 784, 1046];
    notes.forEach((n, i) => this.playTone(n, n, 0.14, "square", 0.1, i * 0.1));
  }
  playBridgeCollapse() {
    this.playNoise(0.65, 0.22, 600);
    this.playTone(240, 55, 0.6, "sawtooth", 0.14);
  }
  playShoot() { this.playTone(920, 320, 0.08, "square", 0.07); }
  playSpreadShot() {
    this.playTone(760, 260, 0.09, "square", 0.08);
    this.playNoise(0.06, 0.08, 2200);
  }
  playLaser() {
    this.playTone(1480, 380, 0.14, "sawtooth", 0.09);
    this.playTone(980, 260, 0.12, "triangle", 0.07, 0.02);
  }
  playChargeReady() { this.playTone(880, 1320, 0.1, "triangle", 0.09); }
  playChargeShot() {
    this.playTone(580, 140, 0.24, "sawtooth", 0.15);
    this.playNoise(0.18, 0.16, 1600);
  }
  playSuper() {
    const notes = [440, 659, 880, 1319];
    notes.forEach((n, i) => this.playTone(n, n * 1.1, 0.12, "sawtooth", 0.11, i * 0.04));
    this.playNoise(0.45, 0.2, 1900, 0.12);
    this.playTone(900, 180, 0.48, "square", 0.12, 0.14);
  }
  playDash() {
    this.playNoise(0.11, 0.12, 2400);
    this.playTone(540, 220, 0.1, "sawtooth", 0.06);
  }
  playHit() { this.playTone(220, 110, 0.07, "sawtooth", 0.09); }
  playShieldClang() { this.playTone(1200, 820, 0.09, "triangle", 0.12); }
  playEnemyDefeat() {
    this.playNoise(0.18, 0.15, 950);
    this.playTone(300, 90, 0.18, "square", 0.1);
  }
  playPlayerDamage() {
    this.playNoise(0.22, 0.18, 700);
    this.playTone(190, 65, 0.24, "sawtooth", 0.14);
  }
  playHeal() {
    this.playTone(523, 659, 0.1, "triangle", 0.12, 0);
    this.playTone(659, 1046, 0.16, "triangle", 0.12, 0.09);
  }
  playBossShot() {
    this.playNoise(0.09, 0.14, 1500);
    this.playTone(180, 70, 0.09, "sawtooth", 0.11);
  }
  playShotgun() {
    this.playNoise(0.16, 0.2, 1200);
    this.playTone(160, 52, 0.14, "sawtooth", 0.14);
  }
  playRocket() {
    this.playNoise(0.22, 0.16, 1800);
    this.playTone(280, 95, 0.22, "sawtooth", 0.11);
  }
  playExplosion() {
    this.playNoise(0.32, 0.24, 580);
    this.playTone(140, 38, 0.3, "sawtooth", 0.16);
  }
  playLaserWarn() {
    this.playTone(1100, 1320, 0.1, "square", 0.09, 0);
    this.playTone(1100, 1320, 0.1, "square", 0.09, 0.14);
  }
  playBossDash() {
    this.playTone(150, 420, 0.2, "sawtooth", 0.12);
    this.playNoise(0.18, 0.11, 1800, 0.05);
  }
  playWarning() {
    for (let i = 0; i < 3; i++) {
      this.playTone(620, 440, 0.18, "sawtooth", 0.12, i * 0.28);
    }
  }
  playBossAngry() {
    this.playTone(140, 520, 0.35, "sawtooth", 0.14, 0);
    this.playTone(520, 210, 0.25, "square", 0.12, 0.32);
    this.playNoise(0.35, 0.15, 1100, 0.08);
  }
  playBossTransform() {
    const notes = [196, 247, 294, 392, 587];
    notes.forEach((n, i) => this.playTone(n, n * 1.15, 0.16, "sawtooth", 0.13, i * 0.09));
    this.playNoise(0.5, 0.2, 1300, 0.15);
  }
  playVictory() {
    const notes = [523, 659, 784, 1046, 784, 1046, 1319];
    notes.forEach((n, idx) => this.playTone(n, n, 0.16, "triangle", 0.14, idx * 0.11));
  }
  playGameOver() {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, idx) => this.playTone(n, n * 0.96, 0.24, "sawtooth", 0.1, idx * 0.22));
  }

  // --- BGM再生（ボス戦は3曲ランダム＋MP3未配置時は専用シンセへ自動切替） ---
  startBgm(mode) {
    this.bgmMode = mode;
    if (this.muted) return;
    this.init();
    this.stopBgm(false);

    if (mode === "boss") {
      const tr = this.bossTracks[this.activeBossTrackIdx] || this.bossTracks[0];
      if (!this.forceSynthBoss && !tr.failed) {
        const audio = this.ensureBossTrackAudio(tr);
        if (audio) {
          audio.muted = this.muted;
          const p = audio.play();
          if (p && typeof p.catch === "function") {
            p.catch(() => {
              this.startSynthBgm(tr.id);
            });
          }
          return;
        }
      }
      this.startSynthBgm(tr.id);
      return;
    }

    this.startSynthBgm(mode);
  }

  startSynthBgm(mode) {
    const tracks = {
      jungle: {
        tempo: 158,
        wave: "square",
        drums: true,
        melody: [523, 0, 659, 784, 659, 0, 587, 523, 440, 523, 659, 587, 523, 0, 392, 0],
        bass: [131, 196, 165, 196, 175, 220, 196, 165, 110, 165, 147, 196, 131, 196, 196, 147],
      },
      sky: {
        tempo: 146,
        wave: "square",
        drums: true,
        melody: [440, 523, 587, 659, 0, 587, 523, 440, 392, 440, 523, 587, 659, 784, 659, 0],
        bass: [147, 147, 175, 175, 196, 196, 175, 147, 131, 131, 165, 165, 196, 196, 220, 196],
      },
      ice: {
        tempo: 162,
        wave: "triangle",
        drums: false,
        melody: [659, 784, 988, 784, 698, 880, 1046, 880, 587, 740, 880, 740, 659, 784, 988, 0],
        bass: [165, 165, 247, 165, 175, 175, 262, 175, 147, 147, 220, 147, 165, 196, 247, 196],
      },
      castle: {
        tempo: 156,
        wave: "sawtooth",
        drums: true,
        melody: [220, 233, 220, 196, 220, 262, 247, 220, 196, 208, 196, 175, 196, 220, 208, 196],
        bass: [110, 110, 117, 110, 110, 131, 123, 110, 98, 98, 104, 98, 98, 110, 104, 98],
      },
      // ボス曲1（既存テーマフォールバック）
      boss1: {
        tempo: 136,
        wave: "sawtooth",
        drums: true,
        melody: [220, 262, 294, 330, 311, 294, 262, 247, 220, 330, 392, 440, 415, 392, 330, 294],
        bass: [110, 110, 110, 131, 110, 110, 147, 131, 110, 110, 165, 165, 147, 131, 123, 110],
      },
      // ボス曲2（gang_v2 フォールバック：疾走ネオンロック）
      boss2: {
        tempo: 122,
        wave: "square",
        drums: true,
        melody: [330, 330, 392, 440, 494, 440, 392, 330, 294, 330, 392, 523, 494, 440, 392, 330,
                 440, 440, 523, 587, 659, 587, 523, 440, 392, 440, 494, 587, 523, 494, 440, 392],
        bass:   [110, 110, 165, 110, 147, 147, 196, 147, 131, 131, 196, 131, 147, 165, 196, 165,
                 110, 110, 165, 110, 175, 175, 220, 175, 196, 196, 247, 196, 165, 147, 131, 110],
      },
      // ボス曲3（gang_v3 フォールバック：皇帝決戦メタル）
      boss3: {
        tempo: 116,
        wave: "sawtooth",
        drums: true,
        melody: [294, 349, 440, 587, 554, 440, 349, 294, 330, 392, 494, 659, 587, 494, 392, 330,
                 349, 440, 523, 698, 659, 587, 523, 440, 392, 440, 466, 523, 587, 554, 587, 0],
        bass:   [147, 147, 147, 147, 139, 139, 139, 139, 131, 131, 131, 131, 123, 123, 123, 123,
                 117, 117, 117, 117, 110, 110, 110, 110, 98, 98, 110, 110, 147, 139, 147, 110],
      },
      star: {
        tempo: 112,
        wave: "square",
        drums: true,
        melody: [523, 523, 523, 659, 523, 659, 784, 659, 587, 587, 587, 740, 587, 740, 880, 740],
        bass: [262, 330, 392, 330, 262, 330, 392, 330, 294, 370, 440, 370, 294, 370, 440, 370],
      },
    };

    const tr = tracks[mode] || tracks.jungle;
    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const idx = this.bgmStep % tr.melody.length;
      const m = tr.melody[idx];
      const b = tr.bass[idx % tr.bass.length];
      if (m > 0) {
        this.playTone(m, m, (tr.tempo / 1000) * 0.72, tr.wave, 0.038);
      }
      if (b > 0) {
        this.playTone(b, b, (tr.tempo / 1000) * 0.78, "triangle", 0.048);
      }
      if (tr.drums) {
        if (idx % 4 === 0) this.playTone(95, 36, 0.07, "sine", 0.075);
        else if (idx % 4 === 2) this.playNoise(0.055, 0.045, 2200);
        else if (idx % 2 === 1) this.playNoise(0.025, 0.022, 5200);
      }
      this.bgmStep++;
    }, tr.tempo);
  }

  stopBgm(clearMode = true) {
    if (this.bgmTimer) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    for (const tr of this.bossTracks) {
      if (tr.audio) {
        tr.audio.pause();
        if (clearMode) {
          try {
            tr.audio.currentTime = 0;
          } catch (_) {}
        }
      }
    }
    if (clearMode) {
      this.bgmMode = null;
    }
  }
}

window.soundManager = new SoundManager();
