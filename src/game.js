/**
 * ちびっこギャングをやっつけろ！ v4.0
 * - 雲リフト硬直バグ＆全体バグ修正（セミソリッド足場と4方向ソリッド壁の物理分離）
 * - 2主人公選択（👔 熱血サラリーマン「ケンジ」／👷‍♀️ 水道局員「ミナ」＋専用水圧・ブーメランレンチ・ハイドロ波武器）
 * - 新敵3種追加（計9種）・スケボー完全廃止
 * - オフィス風＆水道工事現場風ステージ（高圧水柱ギミック）を含む全12ステージ・ボス3曲ランダム再生
 */
(() => {
  "use strict";

  const { GROUND_Y, TOTAL_STAGES, DIFFICULTY_CONFIG, BOSS_PROFILES, STAGE_CATALOG, buildStageData } = window.STAGE_DEFS;
  const SAVE = window.SAVE_MANAGER;

  // =========================================================
  // 基本定数・主人公プロファイル・DOM要素
  // =========================================================
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const VIEW_W = canvas.width;   // 960
  const VIEW_H = canvas.height;  // 540
  const GRAVITY = 1660;

  const HERO_PROFILES = {
    salaryman: {
      id: "salaryman",
      name: "ケンジ",
      hudLabel: "👔 ケンジ",
      previewSrc: "assets/chars/hero_idle.png",
      sprites: { idle: "heroIdle", run: "heroRun", jump: "heroJump" },
      superName: "🌟 ギャングバスター！！",
      superColors: ["rgba(56,232,255,0)", "rgba(56,232,255,0.88)", "#ffffff", "rgba(255,212,71,0.88)", "rgba(255,62,127,0)"],
      weapons: {
        slot0: { id: "slot0", name: "光線ブラスター", icon: "🔫", color: "#38e8ff", mode: "normal" },
        slot1: { id: "slot1", name: "3WAY砲", icon: "🔱", color: "#ffd447", mode: "spread" },
        slot2: { id: "slot2", name: "貫通レーザー", icon: "⚡", color: "#d47bff", mode: "laser" },
      },
      chargeLabel: "CHARGE",
    },
    waterworks: {
      id: "waterworks",
      name: "ミナ",
      hudLabel: "👷‍♀️ 水道局ミナ",
      previewSrc: "assets/chars/heroine_idle.png",
      sprites: { idle: "heroineIdle", run: "heroineRun", jump: "heroineJump" },
      superName: "🌊 タイダル・フラッシュ！！",
      superColors: ["rgba(0,180,255,0)", "rgba(38,208,255,0.92)", "#e8fbff", "rgba(18,125,255,0.9)", "rgba(0,80,200,0)"],
      weapons: {
        slot0: { id: "slot0", name: "高圧水圧砲", icon: "💧", color: "#38d9ff", mode: "water" },
        slot1: { id: "slot1", name: "パイプレンチ", icon: "🔧", color: "#ff6b4a", mode: "wrench" },
        slot2: { id: "slot2", name: "ハイドロ激流波", icon: "🌊", color: "#4de8ff", mode: "hydro" },
      },
      chargeLabel: "HYDRO",
    },
  };

  const overlays = {
    title: document.getElementById("overlay-title"),
    shop: document.getElementById("overlay-shop"),
    records: document.getElementById("overlay-records"),
    stageclear: document.getElementById("overlay-stageclear"),
    pause: document.getElementById("overlay-pause"),
    gameover: document.getElementById("overlay-gameover"),
    clear: document.getElementById("overlay-clear"),
  };

  const elTouchControls = document.getElementById("touch-controls");
  const elRenderModeBadge = document.getElementById("render-mode-badge");
  const elToastMsg = document.getElementById("toast-msg");
  const elRotateOverlay = document.getElementById("rotate-overlay");
  const btnDismissRotate = document.getElementById("btn-dismiss-rotate");
  const btnToggleFcPc = document.getElementById("btn-toggle-fc-pc");
  const btnFullscreenPc = document.getElementById("btn-fullscreen-pc");
  const btnControlMode = document.getElementById("btn-control-mode");
  const btnMute = document.getElementById("btn-mute");
  const btnPause = document.getElementById("btn-pause");
  const btnMobileFs = document.getElementById("btn-mobile-fs");
  const btnMobilePad = document.getElementById("btn-mobile-pad");
  const btnMobileMute = document.getElementById("btn-mobile-mute");
  const btnMobilePause = document.getElementById("btn-mobile-pause");

  const elTitleHighscore = document.getElementById("title-highscore");
  const elTitleWallet = document.getElementById("title-wallet");
  const elTitleMedals = document.getElementById("title-medals");
  const elTitleHeroImg = document.getElementById("title-hero-img");
  const elTitleBossImg = document.getElementById("title-boss-img");
  const elTitleBossOutfit = document.getElementById("title-boss-outfit");
  const elTitleBossDots = document.getElementById("title-boss-dots");
  const elWorldTabs = document.getElementById("world-tabs");
  const elStageCardsRow = document.getElementById("stage-cards-row");

  const elShopWallet = document.getElementById("shop-wallet");
  const elShopGrid = document.getElementById("shop-grid");
  const elRecordsAchCount = document.getElementById("records-ach-count");
  const elRecordsSummary = document.getElementById("records-summary");
  const elAchievementsGrid = document.getElementById("achievements-grid");

  const btnStartStory = document.getElementById("btn-start-story");
  const btnOpenShop = document.getElementById("btn-open-shop");
  const btnOpenRecords = document.getElementById("btn-open-records");
  const btnCloseShop = document.getElementById("btn-close-shop");
  const btnCloseRecords = document.getElementById("btn-close-records");

  const btnNextStage = document.getElementById("btn-next-stage");
  const btnStageclearShop = document.getElementById("btn-stageclear-shop");
  const btnResume = document.getElementById("btn-resume");
  const btnRestartStage = document.getElementById("btn-restart-stage");
  const btnBackTitlePause = document.getElementById("btn-back-title-pause");
  const btnRetryCp = document.getElementById("btn-retry-cp");
  const btnBackTitleOver = document.getElementById("btn-back-title-over");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnBackTitleClear = document.getElementById("btn-back-title-clear");

  const elStageclearTitle = document.getElementById("stageclear-title");
  const elStageclearMsg = document.getElementById("stageclear-msg");
  const elStageclearScore = document.getElementById("stageclear-score");
  const elStageclearCoins = document.getElementById("stageclear-coins");
  const elStageclearMedals = document.getElementById("stageclear-medals");
  const elStageclearRank = document.getElementById("stageclear-rank");

  const elGameoverReason = document.getElementById("gameover-reason");
  const elGameoverMeta = document.getElementById("gameover-meta");
  const elGameoverScore = document.getElementById("gameover-score");
  const elGameoverCoins = document.getElementById("gameover-coins");

  const elClearEyebrow = document.getElementById("clear-eyebrow");
  const elClearTitle = document.getElementById("clear-title");
  const elClearMsg = document.getElementById("clear-msg");
  const elClearDiff = document.getElementById("clear-diff");
  const elClearScore = document.getElementById("clear-score");
  const elClearTime = document.getElementById("clear-time");
  const elClearCombo = document.getElementById("clear-combo");
  const elClearRank = document.getElementById("clear-rank");

  const vjoyZone = document.getElementById("vjoy-zone");
  const vjoyBase = document.getElementById("vjoy-base");
  const vjoyKnob = document.getElementById("vjoy-knob");
  const vjoyDirLeft = document.getElementById("vjoy-dir-left");
  const vjoyDirRight = document.getElementById("vjoy-dir-right");
  const vjoyDirDown = document.getElementById("vjoy-dir-down");
  const touchLeftCompact = document.getElementById("touch-left-compact");
  const touchDownCompact = document.getElementById("touch-down-compact");
  const touchRightCompact = document.getElementById("touch-right-compact");
  const touchJump = document.getElementById("touch-jump");
  const touchShoot = document.getElementById("touch-shoot");
  const touchDash = document.getElementById("touch-dash");
  const touchSuper = document.getElementById("touch-super");
  const touchSelect = document.getElementById("touch-select");
  const touchStart = document.getElementById("touch-start");
  const touchHandSwap = document.getElementById("touch-hand-swap");

  // =========================================================
  // 画像素材読み込み（2主人公・全8敵・4衣装ボス・Blender 3D素材）
  // =========================================================
  const BOSS_SPRITE_FILES = {
    bossSuit: "assets/chibikko-gang.png",
    bossStreet: "assets/boss_street.png",
    bossRooftop: "assets/boss_rooftop.png",
    bossEmperor: "assets/boss_emperor.png",
  };

  const CHAR_SPRITE_FILES = {
    heroIdle: "assets/chars/hero_idle.png",
    heroRun: "assets/chars/hero_run.png",
    heroJump: "assets/chars/hero_jump.png",
    heroineIdle: "assets/chars/heroine_idle.png",
    heroineRun: "assets/chars/heroine_run.png",
    heroineJump: "assets/chars/heroine_jump.png",
    enemyGrunt: "assets/chars/enemy_grunt.png",
    enemyShield: "assets/chars/enemy_shield.png",
    enemyDrone: "assets/chars/enemy_drone.png",
    enemyBomber: "assets/chars/enemy_bomber.png",
    enemyPlant: "assets/chars/enemy_plant.png",
    enemyExec: "assets/chars/enemy_exec.png",
    enemyPlumber: "assets/chars/enemy_plumber.png",
    enemySkater: "assets/chars/enemy_skater.png",
  };

  const bossSprites = {};
  Object.entries(BOSS_SPRITE_FILES).forEach(([key, src]) => {
    const img = new Image(); const rec = { img, ready: false }; bossSprites[key] = rec;
    img.onload = () => { rec.ready = true; }; img.src = src;
  });

  const charSprites = {};
  Object.entries(CHAR_SPRITE_FILES).forEach(([key, src]) => {
    const img = new Image(); const rec = { img, ready: false }; charSprites[key] = rec;
    img.onload = () => { rec.ready = true; }; img.src = src;
  });

  function getBossSprite(key) {
    const rec = bossSprites[key] || bossSprites.bossSuit;
    if (rec && rec.ready) return rec.img;
    return bossSprites.bossSuit && bossSprites.bossSuit.ready ? bossSprites.bossSuit.img : null;
  }

  function getCharSprite(key) {
    const rec = charSprites[key];
    return rec && rec.ready ? rec.img : null;
  }

  const BLENDER_ASSET_FILES = {
    // 既存＆Colab Blender v4リアル素材（配置されていれば自動適用！）
    bgOfficeFar: "bg_office_far.png",
    bgWaterworksFar: "bg_waterworks_far.png",
    bgJungleFar: "bg_jungle_far.png",
    bgIceFar: "bg_ice_far.png",
    itemMedal: "item_medal.png",
    itemWeaponSpread: "item_weapon_spread.png",
    itemWeaponLaser: "item_weapon_laser.png",
    itemFruitApple: "item_fruit_apple.png",
    itemFruitBanana: "item_fruit_banana.png",
    propCone: "prop_cone.png",
    enemyShieldSpin: "enemy_shield_spin.png",
    enemyFire: "enemy_fire.png",
    bulletBomb: "bullet_bomb.png",
    itemHeart: "item_heart.png",
    itemCoin: "item_coin.png",
    itemStar: "item_star.png",
    blockQuestion: "block_question.png",
    blockBrick: "block_brick.png",
    blockUsed: "block_used.png",
    propSpring: "prop_spring.png",
    propFlagIdle: "prop_flag_idle.png",
    propFlagActive: "prop_flag_active.png",
    propGoalPole: "prop_goal_pole.png",
    propSwitchLocked: "prop_switch_locked.png",
    propSwitchReady: "prop_switch_ready.png",
    bridgePlank: "bridge_plank.png",
    platformFall: "platform_fall.png",
    propElectricOff: "prop_electric_off.png",
    propElectricOn: "prop_electric_on.png",
    propFirebarHub: "prop_firebar_hub.png",
    propStairBlock: "prop_stair_block.png",
    platformSteel: "platform_steel.png",
    platformCrate: "platform_crate.png",
    platformArena: "platform_arena.png",
    groundTile: "ground_tile.png",
    bgFar: "bg_far.png",
    bgMid: "bg_mid.png",
    bgRooftopFar: "bg_rooftop_far.png",
    bgRooftopMid: "bg_rooftop_mid.png",
    bgCastleFar: "bg_castle_far.png",
    bgCastleMid: "bg_castle_mid.png",
  };

  const blenderAssets = { loadedCount: 0, v4Count: 0, images: {} };
  const OPTIONAL_V4_KEYS = new Set([
    "bgOfficeFar", "bgWaterworksFar", "bgJungleFar", "bgIceFar",
    "itemMedal", "itemWeaponSpread", "itemWeaponLaser",
    "itemFruitApple", "itemFruitBanana", "propCone",
  ]);

  function getBlenderImg(key) {
    const entry = blenderAssets.images[key];
    return entry && entry.ready ? entry.img : null;
  }

  function updateRenderModeBadge() {
    if (!elRenderModeBadge) return;
    if (blenderAssets.v4Count > 0) {
      elRenderModeBadge.textContent = "💎 超リアル3D (Blender)";
      elRenderModeBadge.classList.add("is-3d");
    } else {
      elRenderModeBadge.textContent = "✨ 統一3Dフィギュア";
      elRenderModeBadge.classList.add("is-3d");
    }
  }

  function loadBlenderAssetEntry(key, filename) {
    if (blenderAssets.images[key] && blenderAssets.images[key].started) return;
    const img = new Image();
    const record = { img, ready: false, started: true };
    blenderAssets.images[key] = record;
    img.onload = () => {
      record.ready = true;
      blenderAssets.loadedCount++;
      if (OPTIONAL_V4_KEYS.has(key)) blenderAssets.v4Count++;
      updateRenderModeBadge();
    };
    img.onerror = () => {};
    img.src = `assets/blender/${filename}`;
  }

  Object.entries(BLENDER_ASSET_FILES).forEach(([key, filename]) => {
    const relPath = `assets/blender/${filename}`;
    const hasBundled = typeof window !== "undefined" && window.__BUNDLED_ASSETS__ && window.__BUNDLED_ASSETS__[relPath];
    if (!OPTIONAL_V4_KEYS.has(key) || hasBundled) {
      loadBlenderAssetEntry(key, filename);
    }
  });

  if (typeof fetch === "function" && location.protocol !== "file:") {
    fetch("assets/blender/manifest.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((manifest) => {
        if (!manifest || !Array.isArray(manifest.files)) return;
        const available = new Set(manifest.files);
        Object.entries(BLENDER_ASSET_FILES).forEach(([key, filename]) => {
          if (OPTIONAL_V4_KEYS.has(key) && available.has(filename)) {
            loadBlenderAssetEntry(key, filename);
          }
        });
      })
      .catch(() => {});
  }

  // =========================================================
  // ユーザー設定（主人公選択・難易度・パッド設定）
  // =========================================================
  const savedSettings = SAVE.getData().settings;
  const settings = {
    heroId: savedSettings.heroId === "waterworks" ? "waterworks" : "salaryman",
    difficulty: savedSettings.difficulty || "normal",
    controlMode: savedSettings.controlMode || "dual",
    leftHanded: !!savedSettings.leftHanded,
    showFcPadOnPc: true,
    selectedWorld: 1,
  };

  if (savedSettings.muted) {
    window.soundManager.setMuted(true);
    if (btnMute) btnMute.textContent = "🔇 OFF";
    if (btnMobileMute) btnMobileMute.textContent = "🔇";
  }

  function getHeroProfile() { return HERO_PROFILES[settings.heroId] || HERO_PROFILES.salaryman; }
  function getDiff() { return DIFFICULTY_CONFIG[settings.difficulty] || DIFFICULTY_CONFIG.normal; }

  function syncSettingsUI() {
    document.querySelectorAll("#hero-selector .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.hero === settings.heroId);
    });
    if (elTitleHeroImg) elTitleHeroImg.src = getHeroProfile().previewSrc;

    document.querySelectorAll("#difficulty-selector .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.diff === settings.difficulty);
    });
    document.querySelectorAll("#control-selector .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.ctrl === settings.controlMode);
    });
    if (btnControlMode) btnControlMode.textContent = settings.controlMode === "compact" ? "👍 片手" : "🎮 両手パッド";
    if (btnMobilePad) btnMobilePad.textContent = settings.controlMode === "compact" ? "👍" : "🎮";
    if (btnToggleFcPc) btnToggleFcPc.classList.toggle("accent-toggle", settings.showFcPadOnPc);
    elTouchControls.classList.toggle("mode-dual", settings.controlMode === "dual");
    elTouchControls.classList.toggle("mode-compact", settings.controlMode === "compact");
    elTouchControls.classList.toggle("left-handed", settings.leftHanded);
    elTouchControls.classList.toggle("pc-hidden", !settings.showFcPadOnPc && !window.matchMedia("(pointer: coarse)").matches);
  }

  let toastTimer = null;
  function showToast(message) {
    if (!elToastMsg) return;
    elToastMsg.textContent = message;
    elToastMsg.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToastMsg.classList.remove("show"), 3400);
  }

  SAVE.onAchievementUnlock((ach) => {
    showToast(`🏆 実績解除！「${ach.title}」`);
    window.soundManager.playMedal();
  });

  function toggleFullscreen() {
    const docEl = document.documentElement;
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (isFs) {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFn) exitFn.call(document).catch?.(() => {});
      return;
    }
    const reqFn = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    if (!reqFn) { showToast("iPhoneは共有ボタン→「ホーム画面に追加」で完全全画面になります！"); return; }
    Promise.resolve(reqFn.call(docEl))
      .then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); })
      .catch(() => { showToast("ブラウザの「ホーム画面に追加」でも全画面で遊べます！"); });
  }

  // =========================================================
  // タイトル画面・ショップ・実績UI
  // =========================================================
  const TITLE_OUTFITS = [
    { src: "assets/boss_street.png", label: "ST3：レザー＆ショットガン" },
    { src: "assets/boss_rooftop.png", label: "ST6：黄金コート＆バズーカ" },
    { src: "assets/chibikko-gang.png", label: "ST9：黒スーツ親分＆マシンガン" },
    { src: "assets/boss_emperor.png", label: "ST12：皇帝アーマー＆ガトリング" },
  ];
  let titleOutfitIndex = 0;

  function setTitleOutfit(idx) {
    titleOutfitIndex = ((idx % TITLE_OUTFITS.length) + TITLE_OUTFITS.length) % TITLE_OUTFITS.length;
    const item = TITLE_OUTFITS[titleOutfitIndex];
    if (elTitleBossImg) elTitleBossImg.src = item.src;
    if (elTitleBossOutfit) elTitleBossOutfit.textContent = item.label;
    if (elTitleBossDots) {
      elTitleBossDots.querySelectorAll(".boss-dot").forEach((dot, i) => dot.classList.toggle("active", i === titleOutfitIndex));
    }
  }

  window.setInterval(() => { if (state.mode === "title") setTitleOutfit(titleOutfitIndex + 1); }, 3400);
  if (elTitleBossImg) elTitleBossImg.addEventListener("click", () => setTitleOutfit(titleOutfitIndex + 1));
  if (elTitleBossDots) {
    elTitleBossDots.querySelectorAll(".boss-dot").forEach((dot) => {
      dot.addEventListener("click", () => setTitleOutfit(Number(dot.dataset.outfit || 0)));
    });
  }

  function renderWorldStageCards(worldNum) {
    settings.selectedWorld = worldNum;
    if (elWorldTabs) {
      elWorldTabs.querySelectorAll(".world-tab").forEach((tab) => tab.classList.toggle("active", Number(tab.dataset.world) === worldNum));
    }
    if (!elStageCardsRow) return;
    const d = SAVE.getData();
    const stagesInWorld = STAGE_CATALOG.filter((s) => s.world === worldNum);
    elStageCardsRow.innerHTML = "";
    for (const st of stagesInWorld) {
      const rec = d.stages[st.id];
      const mCount = rec.medals.filter(Boolean).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `stage-mini-card ${st.bossProfile ? "boss-stage-card" : ""}`;
      btn.innerHTML = `
        <span class="smc-head">ST${st.id}（${st.code}）${rec.cleared ? "✅" : ""}</span>
        <span class="smc-boss">${st.tag}</span>
        <span class="smc-meta">🏅${mCount}/3 ・ ランク ${rec.bestRank}</span>
      `;
      btn.addEventListener("click", () => startCampaign(st.id));
      elStageCardsRow.appendChild(btn);
    }
  }

  if (elWorldTabs) {
    elWorldTabs.querySelectorAll(".world-tab").forEach((tab) => {
      tab.addEventListener("click", () => renderWorldStageCards(Number(tab.dataset.world || 1)));
    });
  }

  function refreshTitleStatsUI() {
    const d = SAVE.getData();
    if (elTitleHighscore) elTitleHighscore.textContent = d.highScore.toLocaleString();
    if (elTitleWallet) elTitleWallet.textContent = d.walletCoins.toLocaleString();
    if (elTitleMedals) elTitleMedals.textContent = `${SAVE.getTotalMedals()} / ${TOTAL_STAGES * 3}`;
    renderWorldStageCards(settings.selectedWorld || 1);
  }

  function renderShopModal() {
    const d = SAVE.getData();
    if (elShopWallet) elShopWallet.textContent = d.walletCoins.toLocaleString();
    if (!elShopGrid) return;
    elShopGrid.innerHTML = "";
    for (const item of SAVE.SHOP_ITEMS) {
      const lv = SAVE.getUpgradeLevel(item.id), cost = SAVE.getUpgradeCost(item.id);
      const isMax = cost === null, canBuy = !isMax && d.walletCoins >= cost;
      const card = document.createElement("div");
      card.className = "shop-item-card";
      let pipsHtml = "";
      for (let i = 0; i < item.maxLevel; i++) pipsHtml += `<span class="shop-pip ${i < lv ? "filled" : ""}"></span>`;
      card.innerHTML = `
        <div class="shop-item-head"><span class="shop-item-title">${item.icon} ${item.name}</span><span class="shop-item-lv">Lv.${lv}/${item.maxLevel}</span></div>
        <div class="shop-item-desc">${item.desc}</div>
        <div class="shop-pips">${pipsHtml}</div>
        <button type="button" class="shop-buy-btn" ${canBuy ? "" : "disabled"}>${isMax ? "✅ MAX強化済み" : `🪙 ${cost} コインで強化`}</button>
      `;
      const buyBtn = card.querySelector(".shop-buy-btn");
      if (canBuy) {
        buyBtn.addEventListener("click", () => {
          if (SAVE.buyUpgrade(item.id)) {
            window.soundManager.playShopBuy();
            showToast(`${item.icon} ${item.name} を Lv.${SAVE.getUpgradeLevel(item.id)} に強化！`);
            renderShopModal(); refreshTitleStatsUI();
          }
        });
      }
      elShopGrid.appendChild(card);
    }
  }

  function renderRecordsModal() {
    const d = SAVE.getData();
    const unlockedCount = Object.keys(d.achievements).length;
    const clearedStages = Object.values(d.stages).filter((s) => s.cleared).length;
    if (elRecordsAchCount) elRecordsAchCount.textContent = `解除：${unlockedCount} / ${SAVE.ACHIEVEMENTS.length}`;
    if (elRecordsSummary) {
      elRecordsSummary.innerHTML = `
        <div class="stat-box"><span class="stat-label">HIGH SCORE</span><span class="stat-value">${d.highScore.toLocaleString()}</span></div>
        <div class="stat-box"><span class="stat-label">クリアステージ</span><span class="stat-value gold-text">${clearedStages} / ${TOTAL_STAGES}</span></div>
        <div class="stat-box"><span class="stat-label">隠しメダル</span><span class="stat-value gold-text">${SAVE.getTotalMedals()} / ${TOTAL_STAGES * 3}</span></div>
        <div class="stat-box"><span class="stat-label">最大コンボ</span><span class="stat-value">${d.maxCombo}</span></div>
      `;
    }
    if (elAchievementsGrid) {
      elAchievementsGrid.innerHTML = "";
      for (const ach of SAVE.ACHIEVEMENTS) {
        const unlocked = !!d.achievements[ach.id];
        const card = document.createElement("div");
        card.className = `ach-card ${unlocked ? "unlocked" : ""}`;
        card.innerHTML = `<span class="ach-icon">${unlocked ? ach.icon : "🔒"}</span><div><div class="ach-title">${ach.title}</div><div class="ach-desc">${ach.desc}</div></div>`;
        elAchievementsGrid.appendChild(card);
      }
    }
  }

  // =========================================================
  // 入力管理（複数ジャンプキー同時押しバグ修正済み！）
  // =========================================================
  const keys = { left: false, right: false, up: false, down: false, shoot: false };
  const heldJumpCodes = new Set();
  const touchHold = { left: false, right: false, up: false, down: false, shoot: false, jump: false };
  let jumpBufferTimer = 0;
  let jumpJustReleased = false;
  let dashPressedQueue = false;
  let superPressedQueue = false;
  let weaponSwitchQueue = false;
  let downJustPressed = false;
  let prevShootHeld = false;

  const preventKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", " "]);
  const jumpKeyCodes = new Set(["Space", "ArrowUp", "KeyW"]);

  window.addEventListener("keydown", (e) => {
    if (preventKeys.has(e.code) || preventKeys.has(e.key)) e.preventDefault();
    if (state.mode === "title" && (e.code === "Enter" || e.code === "Space")) { startCampaign(1); return; }
    if (state.mode === "stageclear" && (e.code === "Enter" || e.code === "Space")) { goToNextStage(); return; }
    if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) {
      if (state.mode === "playing") setPaused(true);
      else if (state.mode === "paused") setPaused(false);
      else if (state.mode === "shop" || state.mode === "records") closeSubModal();
      return;
    }

    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") { if (!keys.down) downJustPressed = true; keys.down = true; }
    if (e.code === "KeyZ" || e.code === "KeyJ" || e.code === "Enter") keys.shoot = true;

    if (!e.repeat) {
      if (jumpKeyCodes.has(e.code)) { heldJumpCodes.add(e.code); jumpBufferTimer = 0.13; }
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyX" || e.code === "KeyK") dashPressedQueue = true;
      if (e.code === "KeyQ" || e.code === "KeyC") weaponSwitchQueue = true;
      if (e.code === "KeyE") superPressedQueue = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = false;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.down = false;
    if (e.code === "KeyZ" || e.code === "KeyJ" || e.code === "Enter") keys.shoot = false;
    if (jumpKeyCodes.has(e.code)) {
      heldJumpCodes.delete(e.code);
      if (heldJumpCodes.size === 0 && !touchHold.jump) jumpJustReleased = true;
    }
  });

  const touchActionButtons = Array.from(document.querySelectorAll("[data-touch-action]"));
  let lastTouchTimestamp = 0;

  const vjoyState = {
    touchId: null,
    mouseActive: false,
    left: false,
    right: false,
    down: false,
  };

  function isPointNearElement(x, y, el, pad = 10) {
    if (!el || el.offsetParent === null) return false;
    const r = el.getBoundingClientRect();
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }

  function applyVirtualJoystickVisuals(kx, ky, active) {
    if (vjoyKnob) {
      vjoyKnob.classList.toggle("dragging", active);
      vjoyKnob.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    }
    if (vjoyBase) vjoyBase.classList.toggle("active", active);
    if (vjoyDirLeft) vjoyDirLeft.classList.toggle("active", vjoyState.left);
    if (vjoyDirRight) vjoyDirRight.classList.toggle("active", vjoyState.right);
    if (vjoyDirDown) vjoyDirDown.classList.toggle("active", vjoyState.down);
  }

  function resetVirtualJoystick() {
    vjoyState.touchId = null;
    vjoyState.mouseActive = false;
    vjoyState.left = false;
    vjoyState.right = false;
    vjoyState.down = false;
    applyVirtualJoystickVisuals(0, 0, false);
  }

  function updateVirtualJoystickFromPoint(clientX, clientY) {
    if (!vjoyBase || vjoyBase.offsetParent === null) {
      resetVirtualJoystick();
      return;
    }
    const r = vjoyBase.getBoundingClientRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const maxRadius = Math.max(26, r.width * 0.34);

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0.5 ? Math.sin(angle) * clampedDist : 0;

    // 横スクロール特化判定：左右は広く機敏に、下（急降下/しゃがみ）は真下倒し込み時のみ発動して誤爆防止
    const deadX = 10;
    const isDown = dy >= 28 && dy > Math.abs(dx) * 1.15;
    const isLeft = !isDown && dx <= -deadX;
    const isRight = !isDown && dx >= deadX;

    vjoyState.left = isLeft;
    vjoyState.right = isRight;
    vjoyState.down = isDown;
    applyVirtualJoystickVisuals(kx, ky, true);
  }

  function syncTouches(touchList) {
    let leftActive = false, rightActive = false, upActive = false, downActive = false;
    let shootActive = false, jumpActive = false, dashActive = false, superActive = false, weaponActive = false;

    // 1. バーチャルジョイスティック担当の指を追跡（円の外へ出ても離すまで継続）
    if (vjoyState.touchId !== null) {
      let foundJoyTouch = null;
      for (let i = 0; i < touchList.length; i++) {
        if (touchList[i].identifier === vjoyState.touchId) {
          foundJoyTouch = touchList[i];
          break;
        }
      }
      if (foundJoyTouch) {
        updateVirtualJoystickFromPoint(foundJoyTouch.clientX, foundJoyTouch.clientY);
      } else {
        resetVirtualJoystick();
      }
    }

    if (vjoyState.left) leftActive = true;
    if (vjoyState.right) rightActive = true;
    if (vjoyState.down) downActive = true;

    // 2. ジョイスティック以外の指でアクションボタン＆片手モード方向ボタンを判定
    for (let i = 0; i < touchList.length; i++) {
      const t = touchList[i];
      if (vjoyState.touchId !== null && t.identifier === vjoyState.touchId) continue;
      for (const btn of touchActionButtons) {
        if (isPointNearElement(t.clientX, t.clientY, btn, 12)) {
          const act = btn.dataset.touchAction;
          if (act === "left") leftActive = true;
          else if (act === "right") rightActive = true;
          else if (act === "up") upActive = true;
          else if (act === "down") downActive = true;
          else if (act === "shoot") shootActive = true;
          else if (act === "jump") jumpActive = true;
          else if (act === "dash") dashActive = true;
          else if (act === "super") superActive = true;
          else if (act === "weapon") weaponActive = true;
        }
      }
    }

    if (downActive && !touchHold.down) downJustPressed = true;
    if (touchHold.jump && !jumpActive && heldJumpCodes.size === 0) jumpJustReleased = true;
    touchHold.left = leftActive; touchHold.right = rightActive; touchHold.up = upActive;
    touchHold.down = downActive; touchHold.shoot = shootActive; touchHold.jump = jumpActive;

    for (const btn of touchActionButtons) {
      const act = btn.dataset.touchAction;
      const pressed =
        (act === "left" && leftActive) || (act === "right" && rightActive) ||
        (act === "up" && upActive) || (act === "down" && downActive) ||
        (act === "shoot" && shootActive) || (act === "jump" && jumpActive) ||
        (act === "dash" && dashActive) || (act === "super" && superActive) || (act === "weapon" && weaponActive);
      btn.classList.toggle("pressed", pressed);
    }
  }

  elTouchControls.addEventListener("touchstart", (e) => {
    lastTouchTimestamp = performance.now();
    if (e.target.closest("#touch-hand-swap, #touch-start")) return;
    if (!e.target.closest(".touch-btn, .vjoy-zone, .fc-ab-plate, .fc-mid-pills, .fc-right-aux-row")) return;
    e.preventDefault();
    window.soundManager.init();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (vjoyState.touchId === null && isPointNearElement(t.clientX, t.clientY, vjoyZone, 18)) {
        vjoyState.touchId = t.identifier;
        updateVirtualJoystickFromPoint(t.clientX, t.clientY);
        continue;
      }
      if (isPointNearElement(t.clientX, t.clientY, touchJump, 14)) jumpBufferTimer = 0.13;
      if (isPointNearElement(t.clientX, t.clientY, touchDash, 14)) dashPressedQueue = true;
      if (isPointNearElement(t.clientX, t.clientY, touchSuper, 14)) superPressedQueue = true;
      if (isPointNearElement(t.clientX, t.clientY, touchSelect, 12)) weaponSwitchQueue = true;
    }
    syncTouches(e.touches);
  }, { passive: false });

  elTouchControls.addEventListener("touchmove", (e) => {
    lastTouchTimestamp = performance.now();
    if (e.target.closest("#touch-hand-swap, #touch-start") || e.touches.length === 0) return;
    e.preventDefault();
    syncTouches(e.touches);
  }, { passive: false });

  const handleTouchEnd = (e) => {
    lastTouchTimestamp = performance.now();
    if (e.target.closest("#touch-hand-swap, #touch-start") && vjoyState.touchId === null) return;
    syncTouches(e.touches);
  };
  elTouchControls.addEventListener("touchend", handleTouchEnd, { passive: false });
  elTouchControls.addEventListener("touchcancel", handleTouchEnd, { passive: false });

  // PC マウスドラッグでもバーチャルジョイスティックを操作可能にする
  function syncMouseJoystickToHold() {
    if (vjoyState.down && !touchHold.down) downJustPressed = true;
    touchHold.left = vjoyState.left;
    touchHold.right = vjoyState.right;
    touchHold.down = vjoyState.down;
  }

  if (vjoyZone) {
    vjoyZone.addEventListener("mousedown", (e) => {
      if (performance.now() - lastTouchTimestamp < 600) return;
      e.preventDefault();
      window.soundManager.init();
      vjoyState.mouseActive = true;
      updateVirtualJoystickFromPoint(e.clientX, e.clientY);
      syncMouseJoystickToHold();
    });
  }

  window.addEventListener("mousemove", (e) => {
    if (!vjoyState.mouseActive) return;
    updateVirtualJoystickFromPoint(e.clientX, e.clientY);
    syncMouseJoystickToHold();
  });

  const releaseMouseJoystick = () => {
    if (!vjoyState.mouseActive) return;
    resetVirtualJoystick();
    touchHold.left = false;
    touchHold.right = false;
    touchHold.down = false;
  };
  window.addEventListener("mouseup", releaseMouseJoystick);
  window.addEventListener("blur", () => {
    resetVirtualJoystick();
    touchHold.left = touchHold.right = touchHold.up = touchHold.down = touchHold.shoot = touchHold.jump = false;
  });

  function bindMouseFallback(el, prop, isTap = false) {
    if (!el) return;
    el.addEventListener("mousedown", (e) => {
      if (performance.now() - lastTouchTimestamp < 600) return;
      e.preventDefault(); window.soundManager.init(); el.classList.add("pressed");
      if (isTap) {
        if (prop === "jump") { touchHold.jump = true; jumpBufferTimer = 0.13; }
        if (prop === "dash") dashPressedQueue = true;
        if (prop === "super") superPressedQueue = true;
        if (prop === "weapon") weaponSwitchQueue = true;
      } else {
        if (prop === "down" && !touchHold.down) downJustPressed = true;
        touchHold[prop] = true;
        if (prop === "up") jumpBufferTimer = 0.13;
      }
    });
    const release = () => {
      if (performance.now() - lastTouchTimestamp < 600) return;
      el.classList.remove("pressed");
      if (prop === "jump" && touchHold.jump) {
        touchHold.jump = false;
        if (heldJumpCodes.size === 0) jumpJustReleased = true;
      } else if (!isTap) touchHold[prop] = false;
    };
    el.addEventListener("mouseup", release);
    el.addEventListener("mouseleave", release);
  }

  bindMouseFallback(touchLeftCompact, "left");
  bindMouseFallback(touchDownCompact, "down");
  bindMouseFallback(touchRightCompact, "right");
  bindMouseFallback(touchShoot, "shoot");
  bindMouseFallback(touchJump, "jump", true);
  bindMouseFallback(touchDash, "dash", true);
  bindMouseFallback(touchSuper, "super", true);
  bindMouseFallback(touchSelect, "weapon", true);

  if (touchStart) touchStart.addEventListener("click", (e) => { e.stopPropagation(); if (state.mode === "playing") setPaused(true); else if (state.mode === "paused") setPaused(false); });
  if (touchHandSwap) touchHandSwap.addEventListener("click", (e) => { e.stopPropagation(); settings.leftHanded = !settings.leftHanded; SAVE.updateSettings({ leftHanded: settings.leftHanded }); syncSettingsUI(); });

  const weatherDrops = Array.from({ length: 64 }, (_, i) => ({
    x: (i * 97) % VIEW_W, y: (i * 53) % GROUND_Y, len: 8 + (i % 4) * 4, speed: 380 + (i % 5) * 65, phase: i * 0.6,
  }));

  // =========================================================
  // ゲーム状態管理
  // =========================================================
  const state = {
    mode: "title", prevOverlayMode: "title",
    stageNum: 1, stage: null,
    totalTime: 0, stageTime: 0, score: 0, coins: 0, fruitsEaten: 0, coinsTowardHeal: 0,
    combo: 0, maxCombo: 0, comboTimer: 0,
    superGauge: 0, superBeamTimer: 0, superBeamTick: 0,
    hitstopTimer: 0, screenFlash: 0, screenFlashColor: "#ffffff",
    activeCheckpointX: null, reachedCheckpoints: new Set(),
    cameraX: 0, arenaLocked: false, midBossCleared: false,
    warningTimer: 0, warningSubtext: "",
    shakeTimer: 0, shakePower: 0,
    goalAnimating: false, goalTimer: 0,
    bridgeCollapsed: false, bridgeCollapseProgress: 0, switchUnlocked: false,
    bossDefeatTimer: 0, bossClearBySwitch: false,
    player: null,
    platforms: [], fallingPlatforms: [], electrics: [], firebars: [], pipes: [], geysers: [],
    boulderSpawners: [], boulders: [], fruitsList: [],
    blocks: [], springs: [], coinsList: [], medalsList: [],
    enemies: [], boss: null,
    playerBullets: [], enemyBullets: [], shockwaves: [], items: [],
    particles: [], floatingTexts: [], afterimages: [],
  };

  // =========================================================
  // ユーティリティ ＆ 物理衝突リスト分離（雲・リフト硬直バグ根絶！）
  // =========================================================
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  function rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function formatTime(sec) { return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`; }

  function addCombo(amount = 1) { state.combo += amount; state.comboTimer = 3.8; if (state.combo > state.maxCombo) state.maxCombo = state.combo; SAVE.recordCombo(state.combo); }
  function addSuperGauge(baseAmount) {
    state.superGauge = clamp(state.superGauge + baseAmount * (1 + SAVE.getUpgradeLevel("superGain") * 0.25), 0, 100);
    if (touchSuper) touchSuper.classList.toggle("ready", state.superGauge >= 100);
  }
  function addScore(basePoints, x = null, y = null, color = "#ffd447") {
    const pts = Math.round(basePoints * getDiff().scoreMul * (1 + Math.min(2.0, state.combo * 0.08)));
    state.score += pts; SAVE.recordScore(state.score);
    if (x !== null && y !== null) spawnFloatingText(x, y, `+${pts}`, color);
  }
  function addShake(power, duration) { state.shakePower = Math.max(state.shakePower, power); state.shakeTimer = Math.max(state.shakeTimer, duration); }
  function triggerHitstop(duration) { state.hitstopTimer = Math.max(state.hitstopTimer, duration); }
  function triggerFlash(color = "#ffffff", duration = 0.16) { state.screenFlashColor = color; state.screenFlash = Math.max(state.screenFlash, duration); }

  function spawnParticles(x, y, color, count = 10, speed = 220, size = 4) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, spd = (0.35 + Math.random() * 0.85) * speed;
      state.particles.push({ x, y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd - 45, size: size * (0.6 + Math.random() * 0.8), color, life: 0.25 + Math.random() * 0.35, maxLife: 0.6, gravity: 420 });
    }
  }
  function spawnFloatingText(x, y, text, color = "#ffd447") { state.floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 }); }
  function showOverlay(name) {
    Object.entries(overlays).forEach(([key, el]) => { if (el) el.classList.toggle("visible", key === name); });
    elTouchControls.classList.toggle("hidden", name !== null);
  }
  function isOverPit(x, w) {
    if (!state.stage) return false;
    const cx = x + w / 2;
    for (const pit of state.stage.pits) {
      if (pit.isBridgePit && !state.bridgeCollapsed) continue;
      if (cx > pit.x1 + 8 && cx < pit.x2 - 8) return true;
    }
    return false;
  }
  function isOnIce(x, w) {
    if (!state.stage || !state.stage.iceZones) return false;
    const cx = x + w / 2;
    for (const iz of state.stage.iceZones) if (cx >= iz.x1 && cx <= iz.x2) return true;
    return false;
  }

  // 4方向ソリッド壁（階段・ブロック・土管・ファイアバー台座のみ）
  function getSolidWalls() {
    const walls = [];
    for (const pl of state.platforms) if (pl.type === "stair") walls.push({ x: pl.x, y: pl.y, w: pl.w, h: pl.h, ref: pl, kind: "stair" });
    for (const bl of state.blocks) walls.push({ x: bl.x, y: bl.y, w: bl.w, h: bl.h, ref: bl, kind: "block" });
    for (const fb of state.firebars) walls.push({ x: fb.x, y: fb.y, w: 38, h: 38, ref: fb, kind: "firehub" });
    for (const pipe of state.pipes) walls.push({ x: pipe.x, y: GROUND_Y - pipe.h, w: pipe.w, h: pipe.h, ref: pipe, kind: "pipe" });
    return walls;
  }

  // セミソリッド空中足場（雲・鋼鉄・デスク・木箱・落ちる足場：横から引っかからず上からのみ安全に着地！）
  function getOneWayPlatforms() {
    const plats = [];
    for (const pl of state.platforms) if (pl.type !== "stair") plats.push({ x: pl.x, y: pl.y, w: pl.w, h: pl.h, ref: pl, kind: "platform" });
    for (const fp of state.fallingPlatforms) if (fp.status === "idle" || fp.status === "shaking") plats.push({ x: fp.x, y: fp.y, w: fp.w, h: fp.h, ref: fp, kind: "falling" });
    return plats;
  }

  function computeRank(hp, maxHp, medalsFound = 0) {
    let rank = "B";
    if (hp >= Math.ceil(maxHp * 0.72) || medalsFound >= 3) rank = "S";
    else if (hp >= Math.ceil(maxHp * 0.42)) rank = "A";
    if ((settings.difficulty === "hard" || medalsFound >= 3) && hp >= Math.ceil(maxHp * 0.75)) rank = "SS";
    return rank;
  }

  // =========================================================
  // プレイヤー・敵（新3種含む）・ボス生成
  // =========================================================
  function createPlayer(startX, carryHp = null, carryWeapons = null, carrySelected = null) {
    const diff = getDiff();
    const maxHp = diff.playerHp + SAVE.getUpgradeLevel("hp");
    const hasStarter = SAVE.getUpgradeLevel("startWeapons") > 0;
    const unlocked = carryWeapons ? [...carryWeapons] : hasStarter ? ["slot0", "slot1", "slot2"] : ["slot0"];

    return {
      heroId: settings.heroId,
      x: startX, y: GROUND_Y - 56, w: 38, h: 56, vx: 0, vy: 0, facing: 1,
      hp: carryHp !== null ? clamp(carryHp, 2, maxHp) : maxHp, maxHp,
      onGround: false, standingPlatform: null, coyoteTimer: 0, jumpsLeft: 2, stompCombo: 0,
      crouching: false, hipDropping: false, hipDropWindup: 0,
      shootCooldown: 0, chargeTime: 0, chargeReadyPlayed: false,
      weapons: unlocked,
      weapon: carrySelected && unlocked.includes(carrySelected) ? carrySelected : unlocked[0],
      dashTimer: 0, dashCooldown: 0, invulnTimer: 0, starTimer: 0,
      animTime: 0, muzzleFlash: 0, lastSafeX: startX, lastSafeY: GROUND_Y - 56,
    };
  }

  function instantiateEnemy(def) {
    const diff = getDiff();
    if (def.kind === "grunt") {
      return { kind: "grunt", x: def.x, y: def.y, w: 40, h: 48, vx: -80 * diff.enemySpeedMul, vy: 0, hp: 2, facing: -1, patrolMin: def.patrolMin, patrolMax: def.patrolMax, shootTimer: (1.5 + Math.random() * 0.8) * diff.shootIntervalMul, hitFlash: 0, animTime: Math.random() * 5 };
    }
    if (def.kind === "shield") {
      return { kind: "shield", x: def.x, y: def.y, w: 42, h: 50, vx: -68 * diff.enemySpeedMul, vy: 0, hp: 3, facing: -1, patrolMin: def.patrolMin, patrolMax: def.patrolMax, shellMode: false, shellSpeed: 0, hitFlash: 0, animTime: Math.random() * 5 };
    }
    if (def.kind === "drone") {
      return { kind: "drone", x: def.x, y: def.y, baseY: def.y, w: 44, h: 40, vx: 0, vy: 0, hp: 2, facing: -1, shootTimer: (1.7 + Math.random() * 0.8) * diff.shootIntervalMul, hitFlash: 0, animTime: Math.random() * 6 };
    }
    if (def.kind === "bomber") {
      return { kind: "bomber", x: def.x, y: def.y, w: 42, h: 50, vx: 0, vy: 0, hp: 3, facing: -1, shootTimer: (1.6 + Math.random() * 0.6) * diff.shootIntervalMul, hitFlash: 0, animTime: Math.random() * 5 };
    }
    // 🆕 新敵1：クレーマー幹部（音波ウェーブ＆積極前進）
    if (def.kind === "exec") {
      return { kind: "exec", x: def.x, y: def.y, w: 42, h: 50, vx: -105 * diff.enemySpeedMul, vy: 0, hp: 3, facing: -1, patrolMin: def.patrolMin, patrolMax: def.patrolMax, shootTimer: 1.8 * diff.shootIntervalMul, hitFlash: 0, animTime: Math.random() * 5 };
    }
    // 🆕 新敵2：いたずら配管ギャング（ジャンプ＆回転スパナ投げ）
    if (def.kind === "plumber") {
      return { kind: "plumber", x: def.x, y: def.y, baseY: def.y, w: 42, h: 50, vx: -72 * diff.enemySpeedMul, vy: 0, hp: 3, facing: -1, patrolMin: def.patrolMin, patrolMax: def.patrolMax, shootTimer: 1.7 * diff.shootIntervalMul, hopTimer: 1.6, hitFlash: 0, animTime: Math.random() * 5 };
    }
    // 🆕 新敵3：高速スケーター兵（超スピード突撃！）
    if (def.kind === "skater") {
      return { kind: "skater", x: def.x, y: def.y, w: 42, h: 48, vx: -205 * diff.enemySpeedMul, vy: 0, hp: 2, facing: -1, patrolMin: def.patrolMin, patrolMax: def.patrolMax, hitFlash: 0, animTime: Math.random() * 5 };
    }
    return { kind: "fire", x: def.x, y: GROUND_Y + 45, baseX: def.x, w: 28, h: 28, vx: 0, vy: 0, hp: 999, phase: def.phase || 0, animTime: def.phase || 0, hitFlash: 0 };
  }

  function createBoss(arena) {
    const diff = getDiff();
    const profile = BOSS_PROFILES[(arena && arena.profileId) || "emperor"] || BOSS_PROFILES.emperor;
    const maxHp = Math.max(18, Math.round(diff.bossHp * (profile.hpMul || 1.0)));
    return {
      profileId: profile.id, profile, name: profile.name, spriteKey: profile.spriteKey,
      x: arena.startX + VIEW_W + 50, y: 120, w: 128, h: 136, vx: 0, vy: 0, facing: -1, hp: maxHp, maxHp,
      enraged: false, transformed: false, transformTimer: 0, active: false, defeated: false, fallingToLava: false,
      aiState: "intro", stateTimer: 0, patternIndex: 0, shotsLeft: 0, shotInterval: 0,
      laserY: GROUND_Y - 64, laserActiveTimer: 0, hitFlash: 0, muzzleFlash: 0, recoil: 0, animTime: 0,
      speechText: "", speechTimer: 0, onGround: false, defeatSpin: 0,
    };
  }

  function loadStage(stageNum, options = {}) {
    const { fromCheckpoint = false, resetCampaign = false } = options;
    window.soundManager.init();
    if (resetCampaign) {
      state.score = 0; state.coins = 0; state.fruitsEaten = 0; state.coinsTowardHeal = 0;
      state.totalTime = 0; state.combo = 0; state.maxCombo = 0; state.superGauge = 0;
    }

    state.stageNum = clamp(stageNum, 1, TOTAL_STAGES);
    state.stage = buildStageData(state.stageNum);
    state.mode = "playing"; state.stageTime = 0;
    state.arenaLocked = false; state.midBossCleared = false;
    state.warningTimer = 0; state.warningSubtext = "";
    state.shakeTimer = 0; state.shakePower = 0; state.hitstopTimer = 0;
    state.screenFlash = 0; state.superBeamTimer = 0;
    state.goalAnimating = false; state.goalTimer = 0;
    state.bridgeCollapsed = false; state.bridgeCollapseProgress = 0;
    state.switchUnlocked = false; state.bossDefeatTimer = 0; state.bossClearBySwitch = false;

    if (!fromCheckpoint) { state.activeCheckpointX = null; state.reachedCheckpoints = new Set(); }
    const startX = fromCheckpoint && state.activeCheckpointX !== null ? state.activeCheckpointX : 80;
    const prevHp = !resetCampaign && !fromCheckpoint && state.player ? Math.min(getDiff().playerHp + SAVE.getUpgradeLevel("hp"), state.player.hp + 2) : null;
    const carryWeapons = !resetCampaign && state.player && state.player.heroId === settings.heroId ? state.player.weapons : null;
    const carrySelected = !resetCampaign && state.player && state.player.heroId === settings.heroId ? state.player.weapon : null;

    state.player = createPlayer(startX, prevHp, carryWeapons, carrySelected);
    state.cameraX = clamp(startX - VIEW_W * 0.25, 0, Math.max(0, state.stage.worldWidth - VIEW_W));

    state.platforms = state.stage.platforms.map((pl) => ({ ...pl, baseX: pl.x, baseY: pl.y, dx: 0, dy: 0, t: Math.random() * Math.PI * 2, bounce: 0 }));
    state.fallingPlatforms = (state.stage.fallingPlatforms || []).map((fp) => ({ ...fp, baseX: fp.x, baseY: fp.y, vy: 0, status: "idle", timer: 0 }));
    state.electrics = (state.stage.electrics || []).map((el) => ({ ...el, state: "safe" }));
    state.firebars = (state.stage.firebars || []).map((fb) => ({ ...fb, angle: fb.phase || 0 }));
    state.pipes = (state.stage.pipes || []).map((pi) => ({ ...pi, plantOffset: 0, plantAlive: !!pi.hasPlant, plantHitFlash: 0 }));
    state.geysers = (state.stage.geysers || []).map((g) => ({ ...g, currentH: 0, active: false }));
    state.boulderSpawners = (state.stage.boulderSpawners || []).map((sp) => ({ ...sp, timer: 1.0 }));
    state.boulders = [];
    state.fruitsList = (state.stage.fruits || []).map((f, i) => ({ ...f, w: 28, h: 28, collected: false, phase: i * 0.9 }));
    state.blocks = state.stage.blocks.map((bl) => ({ ...bl, w: 38, h: 38, used: false, bumpY: 0 }));
    state.springs = state.stage.springs.map((sp) => ({ x: sp.x, y: sp.y, w: 36, h: 22, compress: 0 }));
    state.coinsList = state.stage.coins.map((c, i) => ({ x: c.x, y: c.y, w: 22, h: 22, collected: false, phase: i * 0.4 }));

    const savedMedals = SAVE.getData().stages[state.stageNum].medals;
    state.medalsList = (state.stage.medals || []).map((m) => ({ ...m, w: 34, h: 34, collected: false, alreadyOwned: !!savedMedals[m.index], phase: m.index * 1.4 }));
    state.enemies = state.stage.enemies.map(instantiateEnemy);
    state.boss = state.stage.bossArena ? createBoss(state.stage.bossArena) : null;

    state.playerBullets = []; state.enemyBullets = []; state.shockwaves = [];
    state.items = []; state.particles = []; state.floatingTexts = []; state.afterimages = [];

    keys.left = keys.right = keys.up = keys.down = keys.shoot = false;
    heldJumpCodes.clear();
    resetVirtualJoystick();
    touchHold.left = touchHold.right = touchHold.up = touchHold.down = touchHold.shoot = touchHold.jump = false;
    jumpBufferTimer = 0; jumpJustReleased = false;
    dashPressedQueue = superPressedQueue = weaponSwitchQueue = downJustPressed = false;
    prevShootHeld = false;

    if (touchSuper) touchSuper.classList.toggle("ready", state.superGauge >= 100);
    showOverlay(null); syncSettingsUI();
    window.soundManager.startBgm(state.stage.bgm);
  }

  function startCampaign(stageNum = 1) { loadStage(stageNum, { resetCampaign: true }); }
  function goToNextStage() { const next = state.stageNum + 1; if (next <= TOTAL_STAGES) loadStage(next, { resetCampaign: false }); else returnToTitle(); }
  function openShop(fromMode = "title") { state.prevOverlayMode = fromMode; state.mode = "shop"; renderShopModal(); showOverlay("shop"); }
  function openRecords() { state.prevOverlayMode = "title"; state.mode = "records"; renderRecordsModal(); showOverlay("records"); }
  function closeSubModal() { if (state.prevOverlayMode === "stageclear") { state.mode = "stageclear"; showOverlay("stageclear"); } else returnToTitle(); }

  function setPaused(paused) {
    if (paused && state.mode === "playing") {
      resetVirtualJoystick();
      touchHold.left = touchHold.right = touchHold.up = touchHold.down = touchHold.shoot = touchHold.jump = false;
      state.mode = "paused"; showOverlay("pause"); window.soundManager.stopBgm(false);
    }
    else if (!paused && state.mode === "paused") {
      state.mode = "playing"; showOverlay(null);
      if (state.player && state.player.starTimer > 0) window.soundManager.startBgm("star");
      else if (state.arenaLocked && state.boss) window.soundManager.startBgm("boss");
      else window.soundManager.startBgm(state.stage.bgm);
    }
  }

  function returnToTitle() {
    resetVirtualJoystick();
    touchHold.left = touchHold.right = touchHold.up = touchHold.down = touchHold.shoot = touchHold.jump = false;
    state.mode = "title"; window.soundManager.stopBgm(true); refreshTitleStatsUI(); showOverlay("title");
  }

  function triggerBossEncounter() {
    const arena = state.stage.bossArena;
    if (!arena || !state.boss) return;
    const chosenTrack = window.soundManager.pickRandomBossTrack();
    state.arenaLocked = true; state.warningTimer = 2.1; state.warningSubtext = state.boss.profile.warningSub;
    state.enemies = []; state.boulders = [];
    window.soundManager.stopBgm(true); window.soundManager.playWarning();
    showToast(`🎵 BOSS BGM：${chosenTrack.title}`);

    const b = state.boss;
    b.active = true; b.aiState = "intro"; b.x = arena.startX + VIEW_W + 40; b.y = 120;
    b.vx = -310; b.vy = -120; b.facing = -1; b.stateTimer = 2.0;
  }

  function triggerStageClear(poleBonus) {
    if (state.mode !== "playing") return;
    state.mode = "stageclear"; window.soundManager.stopBgm(true); window.soundManager.playStageClear();
    addScore(poleBonus);
    const medalsFound = state.medalsList.filter((m) => m.collected || m.alreadyOwned).length;
    const rank = computeRank(state.player.hp, state.player.maxHp, medalsFound);
    SAVE.recordStageClear(state.stageNum, state.score, state.stageTime, rank, state.player.heroId);

    const nextMeta = STAGE_CATALOG[state.stageNum];
    elStageclearTitle.textContent = `🏁 ${state.stage.name} クリア！`;
    elStageclearMsg.textContent = nextMeta ? `ゴールボーナス +${poleBonus}！次は「${nextMeta.name}」だ！` : `ゴールボーナス +${poleBonus}！`;
    elStageclearScore.textContent = state.score.toLocaleString();
    elStageclearCoins.textContent = state.coins.toString();
    if (elStageclearMedals) elStageclearMedals.textContent = `${medalsFound} / 3`;
    if (elStageclearRank) elStageclearRank.textContent = rank;
    showOverlay("stageclear");
  }

  function triggerGameOver(reason) {
    if (state.mode !== "playing") return;
    state.mode = "gameover"; window.soundManager.stopBgm(true); window.soundManager.playGameOver(); SAVE.save();
    elGameoverReason.textContent = reason;
    elGameoverMeta.textContent = `${state.stage.shortName} / ${getDiff().label}`;
    elGameoverScore.textContent = state.score.toLocaleString();
    elGameoverCoins.textContent = SAVE.getData().walletCoins.toLocaleString();
    btnRetryCp.textContent = state.activeCheckpointX !== null ? "🚩 中間チェックポイントから再挑戦" : "↻ このステージから再挑戦";
    showOverlay("gameover");
  }

  function triggerFinalClear() {
    if (state.mode !== "playing") return;
    state.mode = "clear"; window.soundManager.stopBgm(true); window.soundManager.playVictory();
    addScore(state.player.hp * 600);
    const diff = getDiff();
    const medalsFound = state.medalsList.filter((m) => m.collected || m.alreadyOwned).length;
    const rank = computeRank(state.player.hp, state.player.maxHp, medalsFound);
    SAVE.addWalletCoins(50);
    if (state.bossClearBySwitch) SAVE.unlockAchievement("bridge_drop");
    SAVE.recordStageClear(12, state.score, state.stageTime, rank, state.player.heroId);

    if (elClearEyebrow) elClearEyebrow.textContent = "ALL 12 STAGES COMPLETE!";
    if (elClearTitle) elClearTitle.textContent = "🎉 全12ステージ完全制覇！";
    elClearMsg.textContent = state.bossClearBySwitch
      ? `溶岩つり橋を落として皇帝ちびっこギャングを撃退！${getHeroProfile().name}の大逆転勝利！（報酬 +50🪙）`
      : `皇帝アーマーのちびっこギャングを正面から完全撃破！${getHeroProfile().name}は伝説のヒーローだ！（報酬 +50🪙）`;
    elClearDiff.textContent = diff.label; elClearScore.textContent = state.score.toLocaleString();
    elClearTime.textContent = formatTime(state.totalTime);
    if (elClearCombo) elClearCombo.textContent = String(state.maxCombo);
    elClearRank.textContent = rank; showOverlay("clear");
  }

  // =========================================================
  // メイン更新処理
  // =========================================================
  function update(dt) {
    if (state.mode === "title") { state.cameraX = (state.cameraX + dt * 44) % 3000; return; }
    if (state.mode !== "playing") return;
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt);
    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      return;
    }

    state.totalTime += dt; state.stageTime += dt;
    if (state.comboTimer > 0) { state.comboTimer = Math.max(0, state.comboTimer - dt); if (state.comboTimer === 0) state.combo = 0; }
    if (state.shakeTimer > 0) { state.shakeTimer = Math.max(0, state.shakeTimer - dt); if (state.shakeTimer === 0) state.shakePower = 0; }
    if (state.warningTimer > 0) {
      state.warningTimer = Math.max(0, state.warningTimer - dt);
      if (state.warningTimer === 0 && state.player.starTimer <= 0 && state.boss) window.soundManager.startBgm("boss");
    }
    if (state.bridgeCollapsed && state.bridgeCollapseProgress < 1) state.bridgeCollapseProgress = Math.min(1, state.bridgeCollapseProgress + dt * 1.4);

    updatePlatformsAndGimmicks(dt);
    updatePlayer(dt);
    updateSuperBeam(dt);
    updateCamera(dt);
    updateCoinsAndItems(dt);
    updateBoulders(dt);
    updateEnemies(dt);
    updateBoss(dt);
    updateBullets(dt);
    updateShockwaves(dt);
    updateEffects(dt);

    if (state.stage.bossArena && !state.arenaLocked && !state.midBossCleared && state.player.x >= state.stage.bossArena.startX + 40) {
      triggerBossEncounter();
    }
  }

  function updatePlatformsAndGimmicks(dt) {
    const diff = getDiff(), p = state.player;

    for (const pl of state.platforms) {
      const oldX = pl.x, oldY = pl.y;
      if (pl.moveX || pl.moveY) {
        pl.t += dt * (pl.speed || 1.8);
        if (pl.moveX) pl.x = pl.baseX + Math.sin(pl.t) * pl.moveX;
        if (pl.moveY) pl.y = pl.baseY + Math.sin(pl.t) * pl.moveY;
      }
      if (pl.bounce > 0) pl.bounce = Math.max(0, pl.bounce - dt * 5);
      pl.dx = pl.x - oldX; pl.dy = pl.y - oldY;
    }

    for (const fp of state.fallingPlatforms) {
      if (fp.status === "shaking") {
        fp.timer -= dt;
        if (fp.timer <= 0) { fp.status = "falling"; fp.vy = 40; window.soundManager.playBlockBump(); }
      } else if (fp.status === "falling") {
        fp.vy += 1200 * dt; fp.y += fp.vy * dt;
        if (fp.y > VIEW_H + 80) { fp.status = "gone"; fp.timer = 3.2; }
      } else if (fp.status === "gone") {
        fp.timer -= dt;
        if (fp.timer <= 0) { fp.x = fp.baseX; fp.y = fp.baseY; fp.vy = 0; fp.status = "idle"; }
      }
    }

    for (const el of state.electrics) {
      const cyc = (state.totalTime + (el.phase || 0)) % el.period;
      const activeDur = 0.95 * (settings.difficulty === "hard" ? 1.15 : 1.0);
      if (cyc >= el.period - activeDur) el.state = "active";
      else if (cyc >= el.period - activeDur - 0.55) el.state = "warning";
      else el.state = "safe";
    }

    for (const fb of state.firebars) fb.angle += fb.speed * diff.enemySpeedMul * dt;

    // 🚧 水道工事現場：高圧水柱ギミック更新（乗ると高く上昇！）
    for (const g of state.geysers) {
      const cyc = ((state.totalTime + (g.phase || 0)) % g.period) / g.period;
      const targetH = cyc > 0.3 && cyc < 0.85 ? Math.sin(((cyc - 0.3) / 0.55) * Math.PI) * g.maxH : 0;
      g.currentH += (targetH - g.currentH) * Math.min(1, dt * 10);
      g.active = g.currentH > 22;
      if (g.active && p) {
        const gRect = { x: g.x, y: GROUND_Y - g.currentH, w: g.w, h: g.currentH };
        if (rectsOverlap(p, gRect)) {
          p.vy = Math.min(p.vy, -560);
          p.onGround = false; p.standingPlatform = null; p.jumpsLeft = 1;
          if (Math.random() < 0.25) window.soundManager.playGeyser();
          spawnParticles(g.x + g.w / 2, GROUND_Y - g.currentH, "#99f2ff", 2, 140, 3.5);
        }
      }
    }

    for (const pipe of state.pipes) {
      if (!pipe.plantAlive) continue;
      if (pipe.plantHitFlash > 0) pipe.plantHitFlash -= dt;
      const playerOnPipe = p && Math.abs(p.x + p.w / 2 - (pipe.x + pipe.w / 2)) < pipe.w * 0.72 && p.y + p.h <= GROUND_Y - pipe.h + 14;
      const cyc = ((state.totalTime + (pipe.phase || 0)) % pipe.period) / pipe.period;
      const targetOff = !playerOnPipe && cyc > 0.35 && cyc < 0.85 ? Math.sin(((cyc - 0.35) / 0.5) * Math.PI) * 52 : 0;
      pipe.plantOffset += (targetOff - pipe.plantOffset) * Math.min(1, dt * 8);
      if (pipe.plantOffset > 14 && p) {
        const plantRect = { x: pipe.x + 10, y: GROUND_Y - pipe.h - pipe.plantOffset + 6, w: pipe.w - 20, h: pipe.plantOffset - 6 };
        if (rectsOverlap(p, plantRect)) {
          if (p.starTimer > 0) {
            pipe.plantAlive = false; addCombo(1); addScore(300, pipe.x + pipe.w / 2, plantRect.y, "#ffd447");
            window.soundManager.playEnemyDefeat(); spawnParticles(pipe.x + pipe.w / 2, plantRect.y + 16, "#ff3e7f", 16, 240, 4.5);
          } else damagePlayer(1, pipe.x + pipe.w / 2, "土管から飛び出したギャングパックンに噛まれた！");
        }
      }
    }

    for (const bl of state.blocks) if (bl.bumpY < 0) bl.bumpY = Math.min(0, bl.bumpY + dt * 90);
    for (const sp of state.springs) if (sp.compress > 0) sp.compress = Math.max(0, sp.compress - dt * 4);
  }

  function updateBoulders(dt) {
    const p = state.player, diff = getDiff();
    if (!p) return;
    for (const sp of state.boulderSpawners) {
      if (p.x >= sp.triggerMinX && p.x <= sp.triggerMaxX && !state.arenaLocked) {
        sp.timer -= dt;
        if (sp.timer <= 0) {
          sp.timer = sp.interval;
          state.boulders.push({ x: sp.x, y: GROUND_Y - 42, w: 42, h: 42, vx: -(sp.speed || 250) * diff.enemySpeedMul, vy: -80, rot: 0, hp: 3 });
        }
      }
    }
    for (let i = state.boulders.length - 1; i >= 0; i--) {
      const bo = state.boulders[i];
      bo.vy += GRAVITY * dt; bo.x += bo.vx * dt; bo.y += bo.vy * dt; bo.rot -= 8.5 * dt;
      if (!isOverPit(bo.x, bo.w) && bo.y + bo.h >= GROUND_Y) { bo.y = GROUND_Y - bo.h; bo.vy = -120; }
      // バグ修正：土管にぶつかった大岩は自然に跳ね越える！
      for (const pipe of state.pipes) {
        if (rectsOverlap(bo, { x: pipe.x, y: GROUND_Y - pipe.h, w: pipe.w, h: pipe.h })) {
          bo.vy = -440; bo.y = Math.min(bo.y, GROUND_Y - pipe.h - bo.h - 2);
        }
      }
      if (bo.y > VIEW_H + 80 || bo.x < state.cameraX - 180) { state.boulders.splice(i, 1); continue; }
      if (rectsOverlap(p, { x: bo.x + 4, y: bo.y + 4, w: bo.w - 8, h: bo.h - 8 })) {
        if (p.starTimer > 0 || p.hipDropping) {
          addCombo(1); addSuperGauge(12); addScore(400, bo.x + 21, bo.y, "#ffd447");
          window.soundManager.playBoulderSmash(); spawnParticles(bo.x + 21, bo.y + 21, "#c4a484", 18, 280, 5);
          if (p.hipDropping) { p.vy = -420; p.hipDropping = false; }
          state.boulders.splice(i, 1);
        } else damagePlayer(1, bo.x + 21, "転がる大岩に押しつぶされてしまった！");
      }
    }
  }

  // --- 武器切替＆2主人公ごとの専用武器発射 ---
  function unlockWeapon(slotId) {
    const p = state.player;
    if (!p) return;
    if (!p.weapons.includes(slotId)) p.weapons.push(slotId);
    p.weapon = slotId;
    const wInfo = getHeroProfile().weapons[slotId];
    window.soundManager.playPowerup();
    spawnFloatingText(p.x + p.w / 2, p.y - 18, `${wInfo.icon} ${wInfo.name} 獲得！`, wInfo.color);
  }

  function cycleWeapon() {
    const p = state.player;
    if (!p || p.weapons.length <= 1) {
      spawnFloatingText(p.x + p.w / 2, p.y - 12, "ブロックで新武器を解放しよう!", "#9eb0d6");
      return;
    }
    const idx = p.weapons.indexOf(p.weapon);
    p.weapon = p.weapons[(idx + 1) % p.weapons.length];
    const wInfo = getHeroProfile().weapons[p.weapon];
    window.soundManager.playWeaponSwitch();
    spawnFloatingText(p.x + p.w / 2, p.y - 14, `${wInfo.icon} ${wInfo.name}`, wInfo.color);
  }

  function firePlayerWeapon(p, isCharged = false) {
    const hero = getHeroProfile();
    const wInfo = hero.weapons[p.weapon] || hero.weapons.slot0;
    const chargeLv = SAVE.getUpgradeLevel("charge");
    const bx = p.facing > 0 ? p.x + p.w + 2 : p.x - (isCharged ? 30 : 16);
    const by = p.y + (p.crouching ? 32 : 22);
    p.muzzleFlash = isCharged ? 0.14 : 0.06;

    if (isCharged) {
      const isWaterHero = p.heroId === "waterworks";
      state.playerBullets.push({
        x: bx, y: by - 10, w: 36, h: 28, vx: p.facing * 840, vy: 0, life: 1.3,
        damage: 4 + chargeLv, pierce: true, isCharge: true, isWater: isWaterHero,
        color: isWaterHero ? "#38e8ff" : "#ffd447",
      });
      if (isWaterHero) window.soundManager.playHydroWave();
      else window.soundManager.playChargeShot();
      addShake(4.5, 0.12);
      spawnParticles(bx + 12, by + 4, isWaterHero ? "#66e8ff" : "#ffd447", 14, 220, 4.5);
      return;
    }

    const mode = wInfo.mode;
    if (mode === "spread") {
      p.shootCooldown = p.starTimer > 0 ? 0.15 : 0.22;
      [-0.19, 0, 0.19].forEach((ang) => {
        state.playerBullets.push({ x: bx, y: by, w: 14, h: 8, vx: Math.cos(ang) * 760 * p.facing, vy: Math.sin(ang) * 760, life: 0.78, damage: 1, pierce: false, color: "#ffd447" });
      });
      window.soundManager.playSpreadShot();
    } else if (mode === "laser") {
      p.shootCooldown = p.starTimer > 0 ? 0.19 : 0.27;
      state.playerBullets.push({ x: bx, y: by - 2, w: 38, h: 9, vx: p.facing * 980, vy: 0, life: 0.95, damage: 2, pierce: true, isLaser: true, color: "#d47bff" });
      window.soundManager.playLaser();
    } else if (mode === "water") {
      // 💧 水道局ミナ専用1：高圧ウォーターキャノン（高速連射＋水しぶき＋ノックバック）
      p.shootCooldown = p.starTimer > 0 ? 0.09 : 0.14;
      state.playerBullets.push({ x: bx, y: by - 2, w: 22, h: 11, vx: p.facing * 820, vy: (Math.random() - 0.5) * 35, life: 0.95, damage: 1, pierce: false, isWater: true, knockback: 90, color: "#38d9ff" });
      window.soundManager.playWaterShot();
    } else if (mode === "wrench") {
      // 🔧 水道局ミナ専用2：ブーメラン・パイプレンチ（往復2回ヒットの高威力！）
      p.shootCooldown = p.starTimer > 0 ? 0.24 : 0.34;
      state.playerBullets.push({
        x: bx, y: by - 6, w: 24, h: 24, vx: p.facing * 620, vy: 0, life: 1.5,
        damage: 2, pierce: true, isWrench: true, returnAccel: -p.facing * 1280, rot: 0, color: "#ff5c42",
      });
      window.soundManager.playWrenchThrow();
    } else if (mode === "hydro") {
      // 🌊 水道局ミナ専用3：ハイドロ・スプラッシュ波（貫通＆敵弾・爆弾消去！）
      p.shootCooldown = p.starTimer > 0 ? 0.22 : 0.32;
      state.playerBullets.push({
        x: bx, y: by - 14, w: 28, h: 36, vx: p.facing * 680, vy: 0, life: 0.95,
        damage: 2, pierce: true, isWater: true, isHydroWave: true, color: "#4de8ff",
      });
      window.soundManager.playHydroWave();
    } else {
      p.shootCooldown = p.starTimer > 0 ? 0.11 : 0.16;
      state.playerBullets.push({ x: bx, y: by, w: 16, h: 7, vx: p.facing * 780, vy: 0, life: 1.05, damage: 1, pierce: false, color: "#38e8ff" });
      window.soundManager.playShoot();
    }
  }

  function triggerSuperMove() {
    const p = state.player;
    if (!p || state.superGauge < 100 || state.superBeamTimer > 0) return;
    state.superGauge = 0;
    if (touchSuper) touchSuper.classList.remove("ready");
    state.superBeamTimer = 0.95; state.superBeamTick = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 1.35);
    window.soundManager.playSuper();
    addShake(11, 0.55);
    triggerFlash(p.heroId === "waterworks" ? "#38e8ff" : "#ffd447", 0.22);
    triggerHitstop(0.05);
    spawnFloatingText(p.x + p.w / 2, p.y - 24, getHeroProfile().superName, p.heroId === "waterworks" ? "#4de8ff" : "#ffd447");
    SAVE.unlockAchievement("super_blast");
  }

  function updateSuperBeam(dt) {
    if (state.superBeamTimer <= 0) return;
    const p = state.player;
    state.superBeamTimer = Math.max(0, state.superBeamTimer - dt);
    state.superBeamTick -= dt;
    if (state.superBeamTick > 0) return;
    state.superBeamTick = 0.11;

    const beamX = p.facing > 0 ? p.x + p.w : state.cameraX - 40;
    const beamW = p.facing > 0 ? state.cameraX + VIEW_W + 40 - beamX : p.x - beamX;
    const beamRect = { x: beamX, y: p.y - 18, w: Math.max(10, beamW), h: p.h + 36 };

    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      if (rectsOverlap(beamRect, state.enemyBullets[i])) {
        spawnParticles(state.enemyBullets[i].x, state.enemyBullets[i].y, "#66e8ff", 4, 150, 3);
        state.enemyBullets.splice(i, 1);
      }
    }
    for (let i = state.boulders.length - 1; i >= 0; i--) {
      if (rectsOverlap(beamRect, state.boulders[i])) {
        window.soundManager.playBoulderSmash();
        spawnParticles(state.boulders[i].x + 21, state.boulders[i].y + 21, "#c4a484", 12, 240, 4);
        state.boulders.splice(i, 1);
      }
    }
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.kind !== "fire" && rectsOverlap(beamRect, e)) {
        addCombo(1); SAVE.recordEnemyDefeat(); addScore(350, e.x + e.w / 2, e.y, "#ffd447");
        window.soundManager.playEnemyDefeat(); spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ffd447", 16, 260, 5);
        state.enemies.splice(i, 1);
      }
    }
    const b = state.boss;
    if (b && b.active && !b.defeated && b.aiState !== "intro" && rectsOverlap(beamRect, b)) damageBoss(2, b.x + b.w / 2, b.y + b.h / 2, true);
  }

  // --- プレイヤー更新（雲・動くリフトでの硬直バグ完全修正版！） ---
  function updatePlayer(dt) {
    const p = state.player, diff = getDiff();
    const dashCdMax = Math.max(0.38, 0.8 - SAVE.getUpgradeLevel("dash") * 0.14);
    const chargeNeeded = Math.max(0.36, 0.78 - SAVE.getUpgradeLevel("charge") * 0.14);

    p.animTime += dt;
    if (p.shootCooldown > 0) p.shootCooldown -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.muzzleFlash > 0) p.muzzleFlash -= dt;
    if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

    if (weaponSwitchQueue) { weaponSwitchQueue = false; cycleWeapon(); }
    if (superPressedQueue) { superPressedQueue = false; triggerSuperMove(); }

    if (p.starTimer > 0) {
      p.starTimer = Math.max(0, p.starTimer - dt);
      if (Math.random() < 0.5) spawnParticles(p.x + Math.random() * p.w, p.y + Math.random() * p.h, "#ffd447", 1, 80, 4);
      if (p.starTimer === 0) window.soundManager.startBgm(state.arenaLocked && state.boss ? "boss" : state.stage.bgm);
    }

    if (state.goalAnimating) {
      state.goalTimer -= dt; p.vx = 0; p.vy = 160;
      p.y = Math.min(GROUND_Y - p.h, p.y + p.vy * dt);
      if (state.goalTimer <= 0) triggerStageClear(Math.max(500, Math.round((GROUND_Y - p.y) * 6 + 600)));
      return;
    }

    // 動くリフトの移動量を反映（足元のリフトと一緒に滑らかに移動）
    if (p.standingPlatform) {
      p.x += p.standingPlatform.dx || 0;
      p.y += p.standingPlatform.dy || 0;
    }

    if (dashPressedQueue) {
      dashPressedQueue = false;
      if (p.dashCooldown <= 0 && p.dashTimer <= 0) {
        p.dashTimer = 0.2; p.dashCooldown = dashCdMax; p.invulnTimer = Math.max(p.invulnTimer, 0.26);
        p.hipDropping = false; p.vy = 0;
        window.soundManager.playDash();
        spawnParticles(p.x + p.w / 2, p.y + p.h / 2, "#38e8ff", 9, 180, 4);
      }
    }

    if (downJustPressed) {
      downJustPressed = false;
      if (!p.onGround && !p.hipDropping && p.dashTimer <= 0 && p.y < GROUND_Y - p.h - 24) {
        p.hipDropping = true; p.hipDropWindup = 0.08; p.vx = 0; p.vy = -80;
        window.soundManager.playHipDrop();
        spawnParticles(p.x + p.w / 2, p.y + p.h / 2, "#38e8ff", 8, 160, 4);
      }
    }

    const starSpeedBoost = p.starTimer > 0 ? 1.24 : 1.0;
    const slippery = p.onGround && !p.standingPlatform && isOnIce(p.x, p.w);

    if (p.hipDropping) {
      p.crouching = false;
      if (p.hipDropWindup > 0) { p.hipDropWindup -= dt; p.vy = 0; p.vx = 0; }
      else { p.vx = 0; p.vy = 980; state.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, life: 0.14, maxLife: 0.14, color: "255, 212, 71" }); }
    } else if (p.dashTimer > 0) {
      p.crouching = false; p.dashTimer -= dt; p.vx = p.facing * 700; p.vy = 0;
      state.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, life: 0.16, maxLife: 0.16, color: "56, 232, 255" });
    } else {
      const goLeft = keys.left || touchHold.left;
      const goRight = keys.right || touchHold.right;
      const goDown = keys.down || touchHold.down;
      p.crouching = p.onGround && goDown;

      const moveDir = (goRight ? 1 : 0) - (goLeft ? 1 : 0);
      const targetVx = moveDir * 340 * starSpeedBoost * (p.crouching ? 0.45 : 1.0);
      const accel = slippery ? 3.8 : 21;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
      if (Math.abs(p.vx) < 4 && moveDir === 0 && !slippery) p.vx = 0;
      if (moveDir !== 0) p.facing = moveDir;
      if (slippery && Math.abs(p.vx) > 90 && Math.random() < 0.25) spawnParticles(p.x + p.w / 2, p.y + p.h, "#c4f4ff", 1, 55, 3);

      if (p.onGround) { p.coyoteTimer = 0.11; p.jumpsLeft = 2; p.stompCombo = 0; }
      else if (p.coyoteTimer > 0) p.coyoteTimer -= dt;

      if (jumpBufferTimer > 0) {
        if (p.coyoteTimer > 0) {
          p.vy = -635; p.onGround = false; p.standingPlatform = null; p.coyoteTimer = 0; p.jumpsLeft = 1; jumpBufferTimer = 0;
          window.soundManager.playJump(); spawnParticles(p.x + p.w / 2, p.y + p.h, "#d4f7ff", 6, 120, 3);
        } else if (p.jumpsLeft > 0) {
          p.vy = -580; p.jumpsLeft = 0; jumpBufferTimer = 0;
          window.soundManager.playDoubleJump(); spawnParticles(p.x + p.w / 2, p.y + p.h, "#38e8ff", 10, 170, 3.5);
        }
      }

      if (jumpJustReleased) { jumpJustReleased = false; if (p.vy < -230) p.vy *= 0.56; }
      p.vy = Math.min(980, p.vy + GRAVITY * dt);
    }

    const solidWalls = getSolidWalls();
    const oneWayPlats = getOneWayPlatforms();
    const minX = state.arenaLocked && state.stage.bossArena ? state.stage.bossArena.startX + 14 : 14;
    const maxX = state.arenaLocked && state.stage.bossArena ? state.stage.bossArena.startX + VIEW_W - p.w - 14 : state.stage.worldWidth - p.w - 14;

    // 1. X軸移動：4方向ソリッド壁（階段・ブロック・土管）のみと水平衝突（雲や空中足場で絶対に引っかからない！）
    p.x += p.vx * dt;
    p.x = clamp(p.x, minX, maxX);

    const horizBox = { x: p.x, y: p.y + 6, w: p.w, h: p.h - 12 };
    for (const s of solidWalls) {
      if (rectsOverlap(horizBox, s)) {
        if (p.vx > 0) { p.x = s.x - p.w; p.vx = 0; horizBox.x = p.x; }
        else if (p.vx < 0) { p.x = s.x + s.w; p.vx = 0; horizBox.x = p.x; }
      }
    }

    // 2. Y軸移動：ソリッド壁（上下衝突）＋ セミソリッド空中足場（上からのみ安全に着地）
    const prevBottom = p.y + p.h;
    const wasHipDropping = p.hipDropping && p.hipDropWindup <= 0;
    p.y += p.vy * dt;
    p.onGround = false;
    p.standingPlatform = null;

    const vertBox = { x: p.x + 4, y: p.y, w: p.w - 8, h: p.h };

    // 2a. 4方向ソリッド壁との縦衝突
    for (const s of solidWalls) {
      if (rectsOverlap(vertBox, s)) {
        if (p.vy >= 0) {
          p.y = s.y - p.h; p.vy = 0; p.onGround = true; vertBox.y = p.y;
        } else if (p.vy < 0) {
          p.y = s.y + s.h; p.vy = 45; vertBox.y = p.y;
          if (s.kind === "block") hitBlockFromBelow(s.ref);
          else window.soundManager.playBlockBump();
        }
      }
    }

    // 2b. セミソリッド足場（雲・鋼鉄・デスク・木箱・落ちる足場）との上側着地判定
    if (p.vy >= 0) {
      for (const s of oneWayPlats) {
        const horizAlign = p.x + p.w - 5 > s.x && p.x + 5 < s.x + s.w;
        const stepMargin = Math.max(14, Math.abs(s.ref.dy || 0) + 12);
        if (horizAlign && prevBottom <= s.y + stepMargin && p.y + p.h >= s.y) {
          if (s.kind === "platform" && s.ref.type === "cloud" && p.vy > 260) {
            // ☁️ 勢いよく着地した時だけ気持ちよく跳ねる（静止＆左右移動は自由自在！）
            p.y = s.y - p.h - 1;
            p.vy = -510;
            p.onGround = false;
            p.jumpsLeft = 1;
            s.ref.bounce = 1.0;
            window.soundManager.playCloudBounce();
            spawnParticles(p.x + p.w / 2, s.y, "#ffffff", 8, 150, 4);
          } else {
            p.y = s.y - p.h;
            p.vy = 0;
            p.onGround = true;
            if (s.kind === "platform") p.standingPlatform = s.ref;
            else if (s.kind === "falling" && s.ref.status === "idle") {
              s.ref.status = "shaking"; s.ref.timer = 0.65; window.soundManager.playBlockBump();
            }
          }
          break;
        }
      }
    }

    // 地面との着地判定（安全復帰座標は土管・電流上を避けて記録）
    if (!isOverPit(p.x, p.w) && prevBottom <= GROUND_Y + 14 && p.y + p.h >= GROUND_Y && p.vy >= 0) {
      p.y = GROUND_Y - p.h; p.vy = 0; p.onGround = true;
      const nearHazard = state.electrics.some((el) => p.x + p.w > el.x - 16 && p.x < el.x + el.w + 16) ||
        state.pipes.some((pi) => p.x + p.w > pi.x - 12 && p.x < pi.x + pi.w + 12);
      if (!isOverPit(p.x - 24, p.w + 48) && !nearHazard) {
        p.lastSafeX = p.x; p.lastSafeY = GROUND_Y - p.h;
      }
    }

    if (wasHipDropping && p.onGround) {
      p.hipDropping = false; window.soundManager.playHipDropImpact(); addShake(9, 0.24); triggerHitstop(0.04);
      spawnParticles(p.x + p.w / 2, p.y + p.h, "#ffd447", 18, 280, 4.5);
      const blast = { x: p.x - 75, y: p.y - 20, w: p.w + 150, h: p.h + 26 };
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        const e = state.enemies[i];
        if (e.kind !== "fire" && rectsOverlap(blast, e)) {
          addCombo(1); addSuperGauge(10); SAVE.recordEnemyDefeat(); SAVE.unlockAchievement("hip_drop");
          addScore(320, e.x + e.w / 2, e.y, "#38ef7d"); window.soundManager.playEnemyDefeat();
          spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ffd447", 14, 240, 4.5);
          state.enemies.splice(i, 1);
        }
      }
      state.shockwaves.push({ x: p.x + p.w / 2, y: p.y + p.h - 4, vx: -360, life: 0.35, color: "#38e8ff", friendly: true });
      state.shockwaves.push({ x: p.x + p.w / 2, y: p.y + p.h - 4, vx: 360, life: 0.35, color: "#38e8ff", friendly: true });
    }

    for (const sp of state.springs) {
      if (p.vy >= 0 && rectsOverlap(p, sp)) {
        p.vy = -860; p.onGround = false; p.hipDropping = false; p.standingPlatform = null; p.jumpsLeft = 1; sp.compress = 1.0;
        window.soundManager.playSpring(); spawnParticles(sp.x + sp.w / 2, sp.y, "#ffd447", 10, 190, 4);
      }
    }

    for (const el of state.electrics) {
      if (el.state === "active" && rectsOverlap(p, { x: el.x + 4, y: el.y - 6, w: el.w - 8, h: el.h + 6 })) {
        damagePlayer(1, el.x + el.w / 2, "ビリビリ電流トラップにしびれてしまった！");
      }
    }

    for (const fb of state.firebars) {
      const cx = fb.x + 19, cy = fb.y + 19;
      for (let k = 1; k <= fb.length; k++) {
        const fx = cx + Math.cos(fb.angle) * (k * 26), fy = cy + Math.sin(fb.angle) * (k * 26);
        if (rectsOverlap(p, { x: fx - 9, y: fy - 9, w: 18, h: 18 })) {
          damagePlayer(1, fx, "回転ファイアバーに焼かれてしまった！"); break;
        }
      }
    }

    if (p.y > VIEW_H + 35) {
      const isLava = state.stage.theme === "castle";
      p.hp = Math.max(0, p.hp - diff.pitDamage); p.hipDropping = false;
      addShake(9, 0.25); window.soundManager.playPlayerDamage();
      if (p.hp <= 0) { triggerGameOver(isLava ? "要塞の燃えるネオン溶岩に落ちてしまった！" : "谷間へ落下してしまった！"); return; }
      p.x = p.lastSafeX; p.y = p.lastSafeY - 30; p.vx = 0; p.vy = -260; p.invulnTimer = 1.6;
      spawnFloatingText(p.x + p.w / 2, p.y, isLava ? "アチチ！復帰" : "復帰！", "#ff7a3e");
    }

    for (const cpX of state.stage.checkpoints || []) {
      if (!state.reachedCheckpoints.has(cpX) && p.x >= cpX) {
        state.reachedCheckpoints.add(cpX); state.activeCheckpointX = cpX;
        window.soundManager.playCheckpoint();
        spawnParticles(cpX, GROUND_Y - 70, "#ffd447", 20, 240, 5);
        spawnFloatingText(cpX, GROUND_Y - 95, "🚩 CHECKPOINT!", "#38ef7d");
        addScore(500);
      }
    }

    if (state.stage.goalX && !state.goalAnimating && p.x + p.w >= state.stage.goalX - 10) {
      state.goalAnimating = true; state.goalTimer = 1.1; p.x = state.stage.goalX - p.w / 2;
      window.soundManager.playCheckpoint();
      spawnParticles(state.stage.goalX, p.y + 10, "#ffd447", 24, 260, 5);
      spawnFloatingText(state.stage.goalX, p.y - 14, "GOAL!!", "#ffd447");
    }

    const arena = state.stage.bossArena;
    if (arena && arena.switchX && state.switchUnlocked && !state.bridgeCollapsed && state.boss && !state.boss.defeated) {
      if (rectsOverlap(p, { x: arena.switchX - 18, y: GROUND_Y - 40, w: 38, h: 40 })) activateBridgeSwitch();
    }

    const shootHeld = keys.shoot || touchHold.shoot;
    const canFire = !state.boss || !state.boss.defeated || state.midBossCleared;
    if (shootHeld && canFire) {
      if (!prevShootHeld && p.shootCooldown <= 0) firePlayerWeapon(p, false);
      else if (p.chargeTime < 0.2 && p.shootCooldown <= 0) firePlayerWeapon(p, false);
      p.chargeTime += dt;
      if (p.chargeTime >= 0.25 && Math.random() < 0.45) {
        const ang = Math.random() * Math.PI * 2, rad = 28 + Math.random() * 14;
        state.particles.push({ x: p.x + p.w / 2 + Math.cos(ang) * rad, y: p.y + p.h / 2 + Math.sin(ang) * rad, vx: -Math.cos(ang) * 90, vy: -Math.sin(ang) * 90, size: 3.5, color: p.chargeTime >= chargeNeeded ? "#ffd447" : "#38e8ff", life: 0.22, maxLife: 0.22, gravity: 0 });
      }
      if (p.chargeTime >= chargeNeeded && !p.chargeReadyPlayed) { p.chargeReadyPlayed = true; window.soundManager.playChargeReady(); }
    } else {
      if (prevShootHeld && p.chargeTime >= chargeNeeded && canFire) firePlayerWeapon(p, true);
      p.chargeTime = 0; p.chargeReadyPlayed = false;
    }
    prevShootHeld = shootHeld;
  }

  function hitBlockFromBelow(bl) {
    bl.bumpY = -12;
    if (bl.used) { window.soundManager.playBlockBump(); return; }
    bl.used = true;
    const hero = getHeroProfile();
    if (bl.reward === "coin") {
      window.soundManager.playCoin(); collectCoin(bl.x + 19, bl.y - 10, 3); spawnParticles(bl.x + 19, bl.y, "#ffd447", 10, 180, 4);
    } else if (bl.reward === "heart") {
      window.soundManager.playPowerup(); state.items.push({ x: bl.x + 6, y: bl.y - 34, w: 26, h: 26, kind: "heart", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, "❤ ハート出現!", "#ff5fa2");
    } else if (bl.reward === "star") {
      window.soundManager.playPowerup(); state.items.push({ x: bl.x + 6, y: bl.y - 36, w: 28, h: 28, kind: "star", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, "⭐ 無敵スター!", "#ffd447");
    } else if (bl.reward === "weapon_spread") {
      window.soundManager.playPowerup(); state.items.push({ x: bl.x + 5, y: bl.y - 36, w: 28, h: 28, kind: "weapon_slot1", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, `${hero.weapons.slot1.icon} ${hero.weapons.slot1.name}出現!`, hero.weapons.slot1.color);
    } else if (bl.reward === "weapon_laser") {
      window.soundManager.playPowerup(); state.items.push({ x: bl.x + 5, y: bl.y - 36, w: 28, h: 28, kind: "weapon_slot2", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, `${hero.weapons.slot2.icon} ${hero.weapons.slot2.name}出現!`, hero.weapons.slot2.color);
    }
  }

  function collectCoin(x, y, count = 1) {
    const diff = getDiff();
    state.coins += count; state.coinsTowardHeal += count;
    SAVE.addWalletCoins(count); addSuperGauge(count * 1.6); addScore(100 * count);
    if (state.coinsTowardHeal >= diff.coinsForHeal) {
      state.coinsTowardHeal -= diff.coinsForHeal;
      if (state.player.hp < state.player.maxHp) {
        state.player.hp++; window.soundManager.playHeal(); spawnFloatingText(x, y - 16, "コイン回復 HP+1!", "#38ef7d");
      }
    }
  }

  function damagePlayer(amount, sourceX, reason) {
    const p = state.player;
    if (!p || p.invulnTimer > 0 || p.starTimer > 0 || state.superBeamTimer > 0) return;
    if (state.boss && state.boss.defeated && !state.midBossCleared) return;

    p.hp = Math.max(0, p.hp - amount); p.invulnTimer = 1.25; p.hipDropping = false;
    p.vy = -310; p.vx = p.x + p.w / 2 < sourceX ? -240 : 240; state.combo = 0;
    addShake(8, 0.25); triggerFlash("#ff3e7f", 0.14); window.soundManager.playPlayerDamage();
    spawnParticles(p.x + p.w / 2, p.y + p.h / 2, "#ff3e7f", 14, 240, 4.5);
    spawnFloatingText(p.x + p.w / 2, p.y - 8, `-${amount}`, "#ff598c");
    if (p.hp <= 0) triggerGameOver(reason);
  }

  function activateBridgeSwitch() {
    const b = state.boss;
    state.bridgeCollapsed = true; state.bossClearBySwitch = true; state.enemyBullets = [];
    b.defeated = true; b.fallingToLava = true; b.vx = 0; b.vy = -120; state.bossDefeatTimer = 2.4;
    SAVE.recordBossDefeat(); addScore(4000, b.x + b.w / 2, b.y, "#ffd447");
    setBossSpeech("うわあああ！！橋がぁぁ！！おぼえてろよぉ〜！！", 2.4);
    addShake(15, 0.75); triggerFlash("#ffd447", 0.26); triggerHitstop(0.08);
    window.soundManager.playBridgeCollapse(); spawnParticles(state.stage.bossArena.switchX, GROUND_Y - 12, "#ff477e", 26, 280, 5);
  }

  function updateCamera(dt) {
    if (state.arenaLocked && state.stage.bossArena) state.cameraX += (state.stage.bossArena.startX - state.cameraX) * Math.min(1, dt * 8);
    else state.cameraX += (clamp(state.player.x - VIEW_W * 0.34, 0, Math.max(0, state.stage.worldWidth - VIEW_W)) - state.cameraX) * Math.min(1, dt * 7);
  }

  function updateCoinsAndItems(dt) {
    const p = state.player, magnetRange = SAVE.getUpgradeLevel("magnet") * 62;
    for (const c of state.coinsList) {
      if (c.collected) continue;
      c.phase += dt * 5;
      if (magnetRange > 0) {
        const dx = p.x + p.w / 2 - (c.x + 11), dy = p.y + p.h / 2 - (c.y + 11), dist = Math.hypot(dx, dy);
        if (dist < magnetRange && dist > 1) { c.x += (dx / dist) * 320 * dt; c.y += (dy / dist) * 320 * dt; }
      }
      if (rectsOverlap(p, c)) { c.collected = true; window.soundManager.playCoin(); collectCoin(c.x + 11, c.y); spawnParticles(c.x + 11, c.y + 11, "#ffd447", 5, 130, 3); }
    }
    for (const f of state.fruitsList) {
      if (f.collected) continue;
      f.phase += dt * 4.2;
      if (magnetRange > 0) {
        const dx = p.x + p.w / 2 - (f.x + 14), dy = p.y + p.h / 2 - (f.y + 14), dist = Math.hypot(dx, dy);
        if (dist < magnetRange && dist > 1) { f.x += (dx / dist) * 280 * dt; f.y += (dy / dist) * 280 * dt; }
      }
      if (rectsOverlap(p, f)) {
        f.collected = true; state.fruitsEaten++; addCombo(1); addSuperGauge(8);
        addScore(250, f.x + 14, f.y - 8, "#38ef7d"); window.soundManager.playFruit();
        spawnParticles(f.x + 14, f.y + 14, "#38ef7d", 10, 170, 3.5);
        if (state.fruitsEaten % 4 === 0 && p.hp < p.maxHp) { p.hp++; window.soundManager.playHeal(); spawnFloatingText(f.x + 14, f.y - 24, "🍎 フルーツ回復 HP+1!", "#38ef7d"); }
      }
    }
    for (const m of state.medalsList) {
      if (m.collected) continue;
      m.phase += dt * 3.8;
      if (rectsOverlap(p, m)) {
        m.collected = true; const isNew = SAVE.collectMedal(state.stageNum, m.index);
        SAVE.addWalletCoins(15); addCombo(2); addSuperGauge(25);
        addScore(1500, m.x + 17, m.y - 10, "#ffd447"); window.soundManager.playMedal(); triggerFlash("#ffd447", 0.14);
        spawnParticles(m.x + 17, m.y + 17, "#ffd447", 24, 280, 5);
        spawnFloatingText(m.x + 17, m.y - 26, isNew ? "🏅 隠しメダル発見! +15🪙" : "🏅 MEDAL BONUS!", "#ffd447");
      }
    }
    for (let i = state.items.length - 1; i >= 0; i--) {
      const it = state.items[i]; it.bob += dt * 4.5;
      if (rectsOverlap(p, it)) {
        if (it.kind === "heart") {
          const healed = p.hp < p.maxHp; p.hp = Math.min(p.maxHp, p.hp + 2); addScore(250);
          window.soundManager.playHeal(); spawnParticles(it.x + 13, it.y + 13, "#ff5fa2", 14, 200, 4);
          spawnFloatingText(it.x + 13, it.y - 6, healed ? "HP回復!" : "+250", "#ff77b7");
        } else if (it.kind === "star") {
          p.starTimer = 8.0; addScore(500); window.soundManager.playPowerup(); window.soundManager.startBgm("star");
          spawnParticles(it.x + 14, it.y + 14, "#ffd447", 20, 260, 5); spawnFloatingText(it.x + 14, it.y - 10, "⭐ 無敵モード!!", "#ffd447");
        } else if (it.kind === "weapon_slot1") unlockWeapon("slot1");
        else if (it.kind === "weapon_slot2") unlockWeapon("slot2");
        state.items.splice(i, 1);
      }
    }
  }

  function updateEnemies(dt) {
    const p = state.player, diff = getDiff();
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      e.animTime += dt; if (e.hitFlash > 0) e.hitFlash -= dt;
      const distX = Math.abs(p.x - e.x);

      if (e.kind === "grunt") {
        e.x += e.vx * dt;
        if (e.x <= e.patrolMin) { e.x = e.patrolMin; e.vx = Math.abs(e.vx); }
        else if (e.x >= e.patrolMax) { e.x = e.patrolMax; e.vx = -Math.abs(e.vx); }
        e.facing = distX < 420 ? (p.x < e.x ? -1 : 1) : (e.vx >= 0 ? 1 : -1);
        if (distX < 440) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.0 * diff.shootIntervalMul;
            state.enemyBullets.push({ x: e.x + (e.facing > 0 ? e.w : -10), y: e.y + 20, w: 11, h: 11, vx: e.facing * 270 * diff.bulletSpeedMul, vy: 0, gravity: 0, color: "#ff9b42", life: 2.2 });
          }
        }
      } else if (e.kind === "exec") {
        // 💼 新敵：クレーマー幹部（音波リング攻撃＆積極前進）
        e.x += e.vx * dt;
        if (e.x <= e.patrolMin) { e.x = e.patrolMin; e.vx = Math.abs(e.vx); }
        else if (e.x >= e.patrolMax) { e.x = e.patrolMax; e.vx = -Math.abs(e.vx); }
        e.facing = distX < 460 ? (p.x < e.x ? -1 : 1) : (e.vx >= 0 ? 1 : -1);
        if (distX < 460) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.1 * diff.shootIntervalMul;
            state.enemyBullets.push({ x: e.x + (e.facing > 0 ? e.w : -14), y: e.y + 14, w: 18, h: 24, vx: e.facing * 290 * diff.bulletSpeedMul, vy: 0, gravity: 0, isSonic: true, color: "#d47bff", life: 2.0 });
          }
        }
      } else if (e.kind === "plumber") {
        // 🔧 新敵：いたずら配管ギャング（ホップ＆回転スパナ投げ）
        e.x += e.vx * dt;
        if (e.x <= e.patrolMin) { e.x = e.patrolMin; e.vx = Math.abs(e.vx); }
        else if (e.x >= e.patrolMax) { e.x = e.patrolMax; e.vx = -Math.abs(e.vx); }
        e.hopTimer -= dt;
        if (e.hopTimer <= 0 && e.y >= e.baseY) { e.vy = -340; e.hopTimer = 1.8; }
        e.vy += 1200 * dt; e.y += e.vy * dt;
        if (e.y >= e.baseY) { e.y = e.baseY; e.vy = 0; }
        e.facing = p.x < e.x ? -1 : 1;
        if (distX < 480) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.05 * diff.shootIntervalMul;
            state.enemyBullets.push({ x: e.x + e.w / 2 - 8, y: e.y + 6, w: 18, h: 18, vx: e.facing * 230 * diff.bulletSpeedMul, vy: -390, gravity: 920, isWrench: true, color: "#ff7a3e", life: 2.6 });
          }
        }
      } else if (e.kind === "skater") {
        // 🛞 新敵：高速スケーター兵（超スピード往復突撃！）
        e.x += e.vx * dt;
        if (e.x <= e.patrolMin) { e.x = e.patrolMin; e.vx = Math.abs(e.vx); }
        else if (e.x >= e.patrolMax) { e.x = e.patrolMax; e.vx = -Math.abs(e.vx); }
        e.facing = e.vx >= 0 ? 1 : -1;
        if (Math.random() < 0.35) spawnParticles(e.x + e.w / 2, e.y + e.h, "#38e8ff", 1, 60, 3);
      } else if (e.kind === "shield") {
        if (e.shellMode) {
          e.x += e.shellSpeed * dt;
          for (let j = state.enemies.length - 1; j >= 0; j--) {
            if (j === i) continue;
            const other = state.enemies[j];
            if (other.kind !== "fire" && rectsOverlap(e, other)) {
              addCombo(1); addSuperGauge(8); SAVE.recordEnemyDefeat();
              addScore(300, other.x + other.w / 2, other.y, "#38e8ff"); window.soundManager.playEnemyDefeat();
              spawnParticles(other.x + other.w / 2, other.y + other.h / 2, "#ffd447", 14, 240, 4.5);
              state.enemies.splice(j, 1); if (j < i) i--;
            }
          }
          if (e.x < state.cameraX - 80 || e.x > state.cameraX + VIEW_W + 80) { state.enemies.splice(i, 1); continue; }
        } else {
          e.x += e.vx * dt;
          if (e.x <= e.patrolMin) { e.x = e.patrolMin; e.vx = Math.abs(e.vx); }
          else if (e.x >= e.patrolMax) { e.x = e.patrolMax; e.vx = -Math.abs(e.vx); }
          e.facing = e.vx >= 0 ? 1 : -1;
        }
      } else if (e.kind === "drone") {
        e.y = e.baseY + Math.sin(e.animTime * 3.1) * 26; e.facing = p.x < e.x ? -1 : 1;
        if (distX < 500) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.1 * diff.shootIntervalMul;
            const dx = p.x + p.w / 2 - (e.x + e.w / 2), dy = p.y + p.h / 2 - (e.y + e.h / 2), len = Math.hypot(dx, dy) || 1, spd = 250 * diff.bulletSpeedMul;
            state.enemyBullets.push({ x: e.x + e.w / 2 - 5, y: e.y + e.h / 2 - 5, w: 11, h: 11, vx: (dx / len) * spd, vy: (dy / len) * spd, gravity: 0, color: "#ff477e", life: 2.5 });
          }
        }
      } else if (e.kind === "bomber") {
        e.facing = p.x < e.x ? -1 : 1;
        if (distX < 520) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.15 * diff.shootIntervalMul;
            state.enemyBullets.push({ x: e.x + e.w / 2 - 7, y: e.y + 6, w: 15, h: 15, vx: e.facing * (190 + Math.random() * 80) * diff.bulletSpeedMul, vy: -430, gravity: 980, isBomb: true, color: "#ff5c38", life: 2.8 });
          }
        }
      } else if (e.kind === "fire") {
        const cycle = (e.animTime * 0.85 * diff.enemySpeedMul) % 2.6;
        e.y = cycle < 1.35 ? GROUND_Y + 48 - Math.sin((cycle / 1.35) * Math.PI) * 240 : GROUND_Y + 60;
      }

      if (!rectsOverlap(p, e)) continue;
      if (p.starTimer > 0 && e.kind !== "fire") {
        addCombo(1); addSuperGauge(8); SAVE.recordEnemyDefeat(); addScore(300, e.x + e.w / 2, e.y, "#ffd447");
        window.soundManager.playEnemyDefeat(); spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ffd447", 16, 280, 5);
        state.enemies.splice(i, 1); continue;
      }

      const isStomp = e.kind !== "fire" && (p.hipDropping || (p.vy > 0 && p.y + p.h - e.y < 26));
      if (isStomp) {
        const wasDrop = p.hipDropping;
        p.vy = e.kind === "skater" ? -560 : -480; p.hipDropping = false; p.jumpsLeft = 1; p.stompCombo++;
        addCombo(1); addSuperGauge(11); triggerHitstop(0.035); window.soundManager.playStomp();
        if (wasDrop) SAVE.unlockAchievement("hip_drop");
        if (e.kind === "shield" && !e.shellMode && !wasDrop) {
          e.shellMode = true; e.shellSpeed = (p.facing || 1) * 520; e.h = 30; e.y += 18;
          addScore(250, e.x + e.w / 2, e.y, "#38e8ff"); spawnFloatingText(e.x + e.w / 2, e.y - 16, "SPIN SHOT!!", "#38e8ff");
        } else {
          SAVE.recordEnemyDefeat();
          addScore(200 * p.stompCombo, e.x + e.w / 2, e.y, p.stompCombo > 1 ? "#38ef7d" : "#ffd447");
          if (p.stompCombo > 1) spawnFloatingText(e.x + e.w / 2, e.y - 18, `${p.stompCombo} COMBO!`, "#38ef7d");
          spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ffae38", 14, 230, 4.5);
          state.enemies.splice(i, 1);
        }
        continue;
      }
      if (e.kind === "shield" && e.shellMode) continue;
      damagePlayer(1, e.x + e.w / 2, e.kind === "fire" ? "溶岩のファイア玉に焼かれてしまった！" : "ちびっこギャングの手下にやられてしまった！");
    }
  }

  function setBossSpeech(text, duration = 2.0) { if (!state.boss) return; state.boss.speechText = text; state.boss.speechTimer = duration; }

  function updateBoss(dt) {
    const b = state.boss, p = state.player, diff = getDiff();
    if (!b || !p || !b.active) return;

    b.animTime += dt;
    if (b.hitFlash > 0) b.hitFlash -= dt;
    if (b.muzzleFlash > 0) b.muzzleFlash -= dt;
    if (b.recoil > 0) b.recoil = Math.max(0, b.recoil - dt * 40);
    if (b.speechTimer > 0) b.speechTimer = Math.max(0, b.speechTimer - dt);

    if (b.defeated) {
      state.bossDefeatTimer -= dt; b.defeatSpin += dt * (b.fallingToLava ? 6 : 11);
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 680 * dt;
      if (Math.random() < 0.45) spawnParticles(b.x + Math.random() * b.w, b.y + Math.random() * b.h, "#ffd447", 6, 240, 5);
      if (state.bossDefeatTimer <= 0) {
        if (state.stage.bossArena && state.stage.bossArena.isMidBoss) {
          b.active = false; state.arenaLocked = false; state.midBossCleared = true;
          state.items.push({ x: b.x + 40, y: GROUND_Y - 40, w: 26, h: 26, kind: "heart", bob: 0 });
          window.soundManager.startBgm(state.stage.bgm);
          spawnFloatingText(p.x + p.w / 2, p.y - 28, "🏁 ボス撃退！右のゴールポールへ進め！", "#38ef7d");
        } else triggerFinalClear();
      }
      return;
    }

    if (b.transformTimer > 0) {
      b.transformTimer -= dt; b.vx = 0;
      if (Math.random() < 0.6) spawnParticles(b.x + Math.random() * b.w, b.y + Math.random() * b.h, "#ffd447", 4, 260, 5);
      return;
    }

    if (b.profile.hasBridgeSwitch && state.stage.bossArena.switchX && !state.switchUnlocked && b.hp <= b.maxHp * diff.switchUnlockRatio) {
      state.switchUnlocked = true; window.soundManager.playPowerup();
      spawnFloatingText(state.stage.bossArena.switchX - 40, GROUND_Y - 60, "⚡ スイッチ解放！橋を落とせ！", "#38ef7d");
    }

    if (!b.enraged && b.hp <= b.maxHp * 0.5) {
      b.enraged = true; b.name = b.profile.enragedName;
      if (b.profile.enragedSpriteKey !== b.spriteKey) {
        b.spriteKey = b.profile.enragedSpriteKey; b.transformed = true; b.transformTimer = 0.85;
        b.w = 142; b.h = 148; b.y = Math.min(b.y, GROUND_Y - b.h);
        window.soundManager.playBossTransform(); triggerFlash("#ff3e7f", 0.32); triggerHitstop(0.06);
      } else window.soundManager.playBossAngry();
      addShake(12, 0.5); setBossSpeech(b.profile.angrySpeech, 2.6);
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, "#ffd447", 34, 340, 6);
    }

    const speedMul = diff.bossSpeedMul * (b.enraged ? 1.22 : 1.0), arena = state.stage.bossArena;
    if (b.aiState === "intro") {
      b.x += b.vx * dt; b.vy += GRAVITY * dt; b.y += b.vy * dt;
      if (b.y + b.h >= GROUND_Y) {
        b.y = GROUND_Y - b.h; b.vy = 0;
        if (!b.onGround) {
          b.onGround = true; b.vx = 0; addShake(10, 0.35);
          spawnParticles(b.x + b.w / 2, GROUND_Y, "#ffd447", 18, 260, 5);
          setBossSpeech(b.profile.introSpeech, 2.5);
        }
      }
      b.stateTimer -= dt;
      if (b.stateTimer <= 0 && b.onGround) { b.aiState = "idle"; b.stateTimer = 0.55; }
      return;
    }

    const chooseNextPattern = () => {
      if (b.profileId === "street") return ["shotgun_blast", "dash_prep", "jump_spray", "shotgun_blast", "reposition"][b.patternIndex++ % 5];
      if (b.profileId === "rooftop") return ["rocket_barrage", "homing_missile", "jump_spray", "dash_prep", "reposition"][b.patternIndex++ % 5];
      if (b.profileId === "suit_elite") return ["shoot_burst", "quake_slam", "dash_prep", "jump_spray", "shoot_burst"][b.patternIndex++ % 5];
      return (b.transformed ? ["shoot_burst", "laser_charge", "quake_slam", "dash_prep", "jump_spray"] : ["shoot_burst", "dash_prep", "jump_spray", "shoot_burst", "reposition"])[b.patternIndex++ % 5];
    };

    switch (b.aiState) {
      case "idle": {
        b.vx *= 0.85; b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; b.stateTimer -= dt;
        if (b.stateTimer <= 0) {
          const next = chooseNextPattern();
          if (next === "shotgun_blast") { b.aiState = "shotgun_blast"; b.shotsLeft = b.enraged ? 3 : 2; b.shotInterval = 0.25 / diff.bossSpeedMul; if (Math.random() < 0.6) setBossSpeech("散弾ショットガンをくらえ！", 1.5); }
          else if (next === "rocket_barrage") { b.aiState = "rocket_barrage"; b.shotsLeft = b.enraged ? 3 : 2; b.shotInterval = 0.35 / diff.bossSpeedMul; if (Math.random() < 0.6) setBossSpeech("バズーカ直撃だぜ！！", 1.5); }
          else if (next === "homing_missile") { b.aiState = "homing_missile"; b.shotsLeft = b.enraged ? 2 : 1; b.shotInterval = 0.4; setBossSpeech("誘導ミサイル発射！！", 1.6); }
          else if (next === "laser_charge") { b.aiState = "laser_charge"; b.stateTimer = 0.68; b.laserY = clamp(p.y + p.h / 2, 240, GROUND_Y - 32); b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; window.soundManager.playLaserWarn(); setBossSpeech("皇帝極太レーザー！消し飛べェ！！", 1.8); }
          else if (next === "quake_slam") { b.aiState = "quake_slam"; b.vy = -760; b.vx = b.facing * 240 * speedMul; b.onGround = false; window.soundManager.playJump(); setBossSpeech("衝撃波ダイブだ！！", 1.5); }
          else if (next === "shoot_burst") { b.aiState = "shoot_burst"; b.shotsLeft = b.enraged ? 7 : 4; b.shotInterval = 0.22 / diff.bossSpeedMul; if (Math.random() < 0.5) setBossSpeech(b.transformed ? "ガトリングの雨だぁ！！" : "くらえ！マシンガンだ！", 1.5); }
          else if (next === "dash_prep") { b.aiState = "dash_prep"; b.stateTimer = (b.enraged ? 0.45 : 0.6) / diff.bossSpeedMul; b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; setBossSpeech("どけえええ！！", 1.4); }
          else if (next === "jump_spray") { b.aiState = "jump_spray"; b.vy = -720; b.vx = b.facing * 220 * speedMul; b.onGround = false; b.shotsLeft = 1; window.soundManager.playJump(); setBossSpeech("上からハチの巣だぜ！", 1.5); }
          else { b.aiState = "reposition"; b.stateTimer = 0.65; const center = arena.startX + VIEW_W * 0.52 - b.w / 2; b.vx = (b.x < center ? 1 : -1) * 200 * speedMul; }
        }
        break;
      }
      case "shotgun_blast": {
        b.vx *= 0.8; b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; b.shotInterval -= dt;
        if (b.shotInterval <= 0 && b.shotsLeft > 0) {
          b.shotsLeft--; b.shotInterval = (b.enraged ? 0.42 : 0.55) / diff.bossSpeedMul; b.muzzleFlash = 0.1; b.recoil = 11;
          window.soundManager.playShotgun(); addShake(4, 0.1);
          const gunX = b.facing < 0 ? b.x + 8 : b.x + b.w - 14, gunY = b.y + 52;
          (b.enraged ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.25, -0.08, 0.08, 0.25]).forEach((ang) => {
            const spd = 365 * diff.bulletSpeedMul;
            state.enemyBullets.push({ x: gunX, y: gunY, w: 12, h: 12, vx: Math.cos(ang) * spd * b.facing, vy: Math.sin(ang) * spd, gravity: 0, color: "#ffae38", life: 1.9 });
          });
          spawnParticles(gunX, gunY, "#ffae38", 10, 210, 4);
        }
        if (b.shotsLeft <= 0 && b.shotInterval <= 0) { b.aiState = "idle"; b.stateTimer = 0.6 / diff.bossSpeedMul; }
        break;
      }
      case "rocket_barrage": {
        b.vx *= 0.8; b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; b.shotInterval -= dt;
        if (b.shotInterval <= 0 && b.shotsLeft > 0) {
          b.shotsLeft--; b.shotInterval = (b.enraged ? 0.48 : 0.64) / diff.bossSpeedMul; b.muzzleFlash = 0.12; b.recoil = 13;
          window.soundManager.playRocket(); addShake(5, 0.14);
          const gunX = b.facing < 0 ? b.x + 6 : b.x + b.w - 18, gunY = b.y + 46;
          state.enemyBullets.push({ x: gunX, y: gunY, w: 22, h: 14, vx: b.facing * 390 * diff.bulletSpeedMul, vy: (Math.random() - 0.5) * 45, gravity: 0, isRocket: true, color: "#ff5c38", life: 2.8 });
          spawnParticles(gunX, gunY, "#ff7a3e", 12, 220, 4.5);
        }
        if (b.shotsLeft <= 0 && b.shotInterval <= 0) { b.aiState = "idle"; b.stateTimer = 0.65 / diff.bossSpeedMul; }
        break;
      }
      case "homing_missile": {
        b.vx *= 0.8; b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; b.shotInterval -= dt;
        if (b.shotInterval <= 0 && b.shotsLeft > 0) {
          b.shotsLeft--; b.shotInterval = 0.55; b.muzzleFlash = 0.12; b.recoil = 10; window.soundManager.playRocket();
          const gunX = b.facing < 0 ? b.x + 8 : b.x + b.w - 16, gunY = b.y + 42;
          state.enemyBullets.push({ x: gunX, y: gunY, w: 20, h: 14, vx: b.facing * 240 * diff.bulletSpeedMul, vy: -110, gravity: 0, isRocket: true, homing: true, color: "#ffd447", life: 3.1 });
        }
        if (b.shotsLeft <= 0 && b.shotInterval <= 0) { b.aiState = "idle"; b.stateTimer = 0.7 / diff.bossSpeedMul; }
        break;
      }
      case "laser_charge": {
        b.vx = 0; b.stateTimer -= dt;
        if (b.stateTimer <= 0) { b.aiState = "laser_fire"; b.laserActiveTimer = 0.55; b.recoil = 14; window.soundManager.playSuper(); addShake(9, 0.45); }
        break;
      }
      case "laser_fire": {
        b.vx = 0; b.laserActiveTimer -= dt;
        const beamRect = b.facing < 0
          ? { x: arena.startX, y: b.laserY - 18, w: Math.max(10, b.x - arena.startX + 20), h: 36 }
          : { x: b.x + b.w - 20, y: b.laserY - 18, w: Math.max(10, arena.startX + VIEW_W - (b.x + b.w - 20)), h: 36 };
        if (rectsOverlap(p, beamRect)) damagePlayer(1, b.x + b.w / 2, "皇帝ちびっこギャングの極太レーザーを浴びてしまった！");
        if (b.laserActiveTimer <= 0) { b.aiState = "idle"; b.stateTimer = 0.55 / diff.bossSpeedMul; }
        break;
      }
      case "quake_slam": {
        if (b.onGround && b.vy === 0) {
          b.vx = 0; addShake(11, 0.35); window.soundManager.playExplosion();
          spawnParticles(b.x + b.w / 2, GROUND_Y, "#ff5c38", 22, 290, 5);
          state.shockwaves.push({ x: b.x + b.w / 2, y: GROUND_Y - 10, vx: -340 * diff.bulletSpeedMul, life: 1.8, color: "#ff3e7f", friendly: false });
          state.shockwaves.push({ x: b.x + b.w / 2, y: GROUND_Y - 10, vx: 340 * diff.bulletSpeedMul, life: 1.8, color: "#ff3e7f", friendly: false });
          b.aiState = "idle"; b.stateTimer = 0.6 / diff.bossSpeedMul;
        }
        break;
      }
      case "shoot_burst": {
        b.vx *= 0.8; b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; b.shotInterval -= dt;
        if (b.shotInterval <= 0 && b.shotsLeft > 0) {
          b.shotsLeft--; b.shotInterval = (b.enraged ? 0.18 : 0.27) / diff.bossSpeedMul; b.muzzleFlash = 0.08; b.recoil = 8;
          window.soundManager.playBossShot(); addShake(2.5, 0.07);
          const gunX = b.facing < 0 ? b.x + 8 : b.x + b.w - 14, gunY = b.y + 52;
          if (b.enraged && b.shotsLeft % 2 === 0) {
            [-0.22, 0, 0.22].forEach((ang) => {
              const spd = 405 * diff.bulletSpeedMul;
              state.enemyBullets.push({ x: gunX, y: gunY, w: 14, h: 10, vx: Math.cos(ang) * spd * b.facing, vy: Math.sin(ang) * spd, gravity: 0, color: "#ff477e", life: 2.5 });
            });
          } else {
            state.enemyBullets.push({ x: gunX, y: gunY, w: 15, h: 9, vx: b.facing * 380 * diff.bulletSpeedMul, vy: (Math.random() - 0.5) * 65, gravity: 0, color: "#ffd447", life: 2.5 });
          }
          spawnParticles(gunX, gunY, "#ffae38", 5, 160, 3.5);
        }
        if (b.shotsLeft <= 0 && b.shotInterval <= 0) { b.aiState = "idle"; b.stateTimer = (b.enraged ? 0.45 : 0.72) / diff.bossSpeedMul; }
        break;
      }
      case "dash_prep": {
        b.vx = 0; b.stateTimer -= dt;
        if (b.stateTimer <= 0) { b.aiState = "dash_run"; b.stateTimer = 0.85; b.vx = b.facing * 560 * speedMul; window.soundManager.playBossDash(); addShake(5, 0.16); }
        break;
      }
      case "dash_run": {
        b.stateTimer -= dt;
        if ((b.x <= arena.bridgeStartX + 10 && b.vx < 0) || (b.x + b.w >= arena.bridgeEndX - 10 && b.vx > 0) || b.stateTimer <= 0) {
          b.vx = 0; b.aiState = "idle"; b.stateTimer = (b.enraged ? 0.48 : 0.75) / diff.bossSpeedMul;
        }
        break;
      }
      case "jump_spray": {
        if (b.shotsLeft > 0 && b.vy > -70) {
          b.shotsLeft = 0; b.muzzleFlash = 0.12;
          if (b.profileId === "rooftop") window.soundManager.playRocket();
          else if (b.profileId === "street") window.soundManager.playShotgun();
          else window.soundManager.playBossShot();
          const gunX = b.x + b.w / 2, gunY = b.y + 62;
          const baseAngle = Math.atan2(p.y + p.h / 2 - gunY, p.x + p.w / 2 - gunX);
          (b.enraged ? [-0.38, -0.19, 0, 0.19, 0.38] : [-0.26, 0, 0.26]).forEach((off) => {
            const ang = baseAngle + off, spd = 330 * diff.bulletSpeedMul;
            state.enemyBullets.push({ x: gunX - 6, y: gunY - 6, w: 14, h: 14, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, gravity: b.profileId === "rooftop" ? 280 : 0, isBomb: b.profileId === "rooftop", color: "#ff5c38", life: 2.6 });
          });
        }
        if (b.onGround && b.vy === 0 && b.shotsLeft === 0) { b.vx = 0; addShake(6, 0.18); b.aiState = "idle"; b.stateTimer = (b.enraged ? 0.45 : 0.7) / diff.bossSpeedMul; }
        break;
      }
      case "reposition": {
        b.facing = b.vx >= 0 ? 1 : -1; b.stateTimer -= dt;
        if (b.stateTimer <= 0) { b.vx = 0; b.aiState = "idle"; b.stateTimer = 0.4; }
        break;
      }
    }

    b.vy += GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    b.x = clamp(b.x, arena.bridgeStartX, arena.bridgeEndX - b.w);
    if (b.y + b.h >= GROUND_Y) { b.y = GROUND_Y - b.h; b.vy = 0; b.onGround = true; } else b.onGround = false;

    const bossHitbox = { x: b.x + 22, y: b.y + 18, w: b.w - 44, h: b.h - 24 };
    if (rectsOverlap(p, bossHitbox)) {
      if (p.hipDropping || (p.vy > 0 && p.y + p.h - bossHitbox.y < 30)) {
        const dmg = p.hipDropping ? 6 : 4;
        p.vy = -550; p.hipDropping = false; p.jumpsLeft = 1;
        addCombo(2); addSuperGauge(14); triggerHitstop(0.045); window.soundManager.playStomp();
        damageBoss(dmg, p.x + p.w / 2, b.y + 18, true);
        spawnFloatingText(b.x + b.w / 2, b.y - 12, dmg >= 6 ? "METEOR STOMP -6!" : "STOMP -4!", "#38ef7d");
      } else damagePlayer(1, b.x + b.w / 2, `${b.name}の強烈な体当たりを受けてしまった！`);
    }
  }

  function damageBoss(amount, hitX, hitY, heavy = false) {
    const b = state.boss;
    if (!b || !b.active || b.defeated || b.aiState === "intro" || b.transformTimer > 0) return;
    b.hp = Math.max(0, b.hp - amount); b.hitFlash = 0.1; addSuperGauge(amount * 2.1); addScore(55 * amount);
    window.soundManager.playHit(); if (heavy) triggerHitstop(0.03);
    spawnParticles(hitX, hitY, heavy ? "#ffd447" : "#38e8ff", heavy ? 12 : 6, 200, 4);
    if (b.hp <= 0) {
      b.defeated = true; state.bossDefeatTimer = state.stage.bossArena && state.stage.bossArena.isMidBoss ? 1.8 : 2.2;
      state.enemyBullets = []; SAVE.recordBossDefeat(); SAVE.addWalletCoins(20); addScore(3500);
      b.vx = b.facing * -180; b.vy = -420; setBossSpeech(b.profile.defeatSpeech, 2.2);
      addShake(14, 0.6); triggerFlash("#ffd447", 0.25); triggerHitstop(0.08);
      window.soundManager.playEnemyDefeat(); spawnParticles(b.x + b.w / 2, b.y + b.h / 2, "#ffd447", 38, 360, 6);
    }
  }

  function updateBullets(dt) {
    const p = state.player, b = state.boss, walls = getSolidWalls();

    for (let i = state.playerBullets.length - 1; i >= 0; i--) {
      const bl = state.playerBullets[i];
      if (bl.isWrench) {
        // 🔧 ブーメラン・パイプレンチ：減速して戻ってくる！
        const prevSign = Math.sign(bl.vx);
        bl.vx += bl.returnAccel * dt;
        bl.rot = (bl.rot || 0) + 18 * dt;
        if (prevSign !== Math.sign(bl.vx)) bl.hitSet = new Set(); // 折り返しで再ヒット可能！
      }
      bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.life -= dt;
      let remove = bl.life <= 0 || bl.x < state.cameraX - 80 || bl.x > state.cameraX + VIEW_W + 80;
      if (bl.isWrench && bl.life < 1.15 && rectsOverlap(bl, p)) remove = true;

      if (!remove && !bl.pierce) {
        for (const s of walls) {
          if (rectsOverlap(bl, s)) { remove = true; spawnParticles(bl.x, bl.y, bl.color || "#38e8ff", 4, 130, 2.5); break; }
        }
      }

      // 🌊 ハイドロ激流波は敵の弾・爆弾・スパナを押し流して消去！
      if (!remove && bl.isHydroWave) {
        for (let k = state.enemyBullets.length - 1; k >= 0; k--) {
          if (rectsOverlap(bl, state.enemyBullets[k])) {
            spawnParticles(state.enemyBullets[k].x, state.enemyBullets[k].y, "#99f2ff", 5, 140, 3);
            state.enemyBullets.splice(k, 1);
          }
        }
      }

      if (!remove) {
        for (let k = state.boulders.length - 1; k >= 0; k--) {
          const bo = state.boulders[k];
          if (rectsOverlap(bl, bo)) {
            if (!bl.pierce) remove = true;
            bo.hp -= bl.damage || 1; spawnParticles(bl.x, bl.y, "#d9c2a3", 6, 170, 3.5);
            if (bo.hp <= 0) {
              addCombo(1); addSuperGauge(10); addScore(400, bo.x + 21, bo.y, "#ffd447");
              window.soundManager.playBoulderSmash(); spawnParticles(bo.x + 21, bo.y + 21, "#c4a484", 16, 260, 5);
              state.boulders.splice(k, 1);
            } else window.soundManager.playHit();
            if (remove) break;
          }
        }
      }

      if (!remove) {
        for (const pipe of state.pipes) {
          if (!pipe.plantAlive || pipe.plantOffset < 12) continue;
          const plantRect = { x: pipe.x + 8, y: GROUND_Y - pipe.h - pipe.plantOffset + 4, w: pipe.w - 16, h: pipe.plantOffset };
          if (rectsOverlap(bl, plantRect)) {
            if (!bl.pierce) remove = true;
            pipe.plantAlive = false; addCombo(1); addSuperGauge(8); SAVE.recordEnemyDefeat();
            addScore(250, pipe.x + pipe.w / 2, plantRect.y, "#38ef7d"); window.soundManager.playEnemyDefeat();
            spawnParticles(pipe.x + pipe.w / 2, plantRect.y + 18, "#ff3e7f", 14, 240, 4.5);
            if (remove) break;
          }
        }
      }

      if (!remove) {
        for (let j = state.enemies.length - 1; j >= 0; j--) {
          const e = state.enemies[j];
          if (e.kind === "fire") continue;
          if (bl.hitSet && bl.hitSet.has(e)) continue;
          if (rectsOverlap(bl, e)) {
            if (bl.pierce) { if (!bl.hitSet) bl.hitSet = new Set(); bl.hitSet.add(e); }
            else remove = true;
            if (e.kind === "shield" && !e.shellMode && !bl.pierce && Math.sign(bl.vx) !== e.facing) {
              window.soundManager.playShieldClang(); spawnParticles(bl.x, bl.y, "#ffffff", 6, 170, 3);
              spawnFloatingText(e.x + e.w / 2, e.y - 8, "GUARD!", "#9eb0d6"); break;
            }
            e.hp -= bl.damage || 1; e.hitFlash = 0.12;
            if (bl.knockback && e.patrolMin !== undefined) e.x = clamp(e.x + Math.sign(bl.vx) * 14, e.patrolMin, e.patrolMax);
            spawnParticles(bl.x, bl.y, bl.isWater ? "#8ceeff" : (bl.color || "#38e8ff"), bl.isCharge ? 12 : 6, 180, 3.5);
            if (e.hp <= 0) {
              addCombo(1); addSuperGauge(7); SAVE.recordEnemyDefeat();
              addScore(e.kind === "exec" || e.kind === "plumber" ? 320 : e.kind === "bomber" ? 300 : 180, e.x + e.w / 2, e.y);
              window.soundManager.playEnemyDefeat(); spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ff9b42", 15, 240, 4.5);
              if (Math.random() < 0.25 && p.hp < p.maxHp) state.items.push({ x: e.x + 8, y: Math.min(e.y, GROUND_Y - 34), w: 26, h: 26, kind: "heart", bob: 0 });
              state.enemies.splice(j, 1);
            } else window.soundManager.playHit();
            if (remove) break;
          }
        }
      }

      if (!remove && b && b.active && !b.defeated && b.aiState !== "intro") {
        if (!bl.bossHit && rectsOverlap(bl, { x: b.x + 16, y: b.y + 12, w: b.w - 32, h: b.h - 16 })) {
          if (bl.isWrench) bl.bossHit = true; else remove = true;
          damageBoss(bl.damage || 1, bl.x, bl.y, !!bl.isCharge);
          if (bl.isCharge) spawnFloatingText(bl.x, bl.y - 16, `${getHeroProfile().chargeLabel} -${bl.damage}!`, "#ffd447");
        }
      }

      if (remove) state.playerBullets.splice(i, 1);
    }

    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const eb = state.enemyBullets[i];
      if (eb.homing) {
        const dx = p.x + p.w / 2 - (eb.x + eb.w / 2), dy = p.y + p.h / 2 - (eb.y + eb.h / 2), len = Math.hypot(dx, dy) || 1;
        eb.vx += (dx / len) * 280 * dt; eb.vy += (dy / len) * 280 * dt;
        const spd = Math.hypot(eb.vx, eb.vy);
        if (spd > 280) { eb.vx = (eb.vx / spd) * 280; eb.vy = (eb.vy / spd) * 280; }
      }
      eb.x += eb.vx * dt; eb.y += eb.vy * dt;
      if (eb.gravity) eb.vy += eb.gravity * dt;
      eb.life -= dt;
      if (eb.isRocket && Math.random() < 0.65) spawnParticles(eb.x + eb.w / 2, eb.y + eb.h / 2, "#ffae38", 1, 60, 3);

      const out = eb.life <= 0 || eb.y > GROUND_Y + 24 || eb.x < state.cameraX - 70 || eb.x > state.cameraX + VIEW_W + 70;
      if (out) {
        if ((eb.isBomb || eb.isRocket) && eb.y >= GROUND_Y - 12) { window.soundManager.playExplosion(); spawnParticles(eb.x, GROUND_Y, "#ff7a3e", 14, 220, 4.5); }
        state.enemyBullets.splice(i, 1); continue;
      }
      if (rectsOverlap(eb, p)) {
        state.enemyBullets.splice(i, 1);
        if (eb.isRocket) { window.soundManager.playExplosion(); spawnParticles(eb.x, eb.y, "#ff7a3e", 16, 240, 5); }
        damagePlayer(1, eb.x, eb.isWrench ? "配管ギャングのスパナが命中した！" : eb.isSonic ? "クレーマー幹部の怒鳴り音波を受けた！" : eb.isRocket ? "バズーカの爆風を受けた！" : "敵の攻撃を受けた！");
      }
    }
  }

  function updateShockwaves(dt) {
    const p = state.player;
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i]; sw.x += sw.vx * dt; sw.life -= dt;
      if (sw.life <= 0) { state.shockwaves.splice(i, 1); continue; }
      if (!sw.friendly && rectsOverlap(p, { x: sw.x - 16, y: sw.y - 24, w: 32, h: 28 })) damagePlayer(1, sw.x, "ちびっこギャングの衝撃波に吹き飛ばされた！");
    }
  }

  function updateEffects(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) { const pt = state.particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.gravity * dt; pt.life -= dt; if (pt.life <= 0) state.particles.splice(i, 1); }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) { const ft = state.floatingTexts[i]; ft.y -= 42 * dt; ft.life -= dt; if (ft.life <= 0) state.floatingTexts.splice(i, 1); }
    for (let i = state.afterimages.length - 1; i >= 0; i--) { const af = state.afterimages[i]; af.life -= dt; if (af.life <= 0) state.afterimages.splice(i, 1); }
  }

  // =========================================================
  // 描画処理（オフィス＆水道工事現場リアル背景・高圧水柱・2主人公・新敵3種）
  // =========================================================
  function render() {
    ctx.save();
    if (state.shakeTimer > 0) ctx.translate((Math.random() - 0.5) * 2 * state.shakePower, (Math.random() - 0.5) * 2 * state.shakePower);

    drawBackground();

    ctx.save();
    ctx.translate(-Math.floor(state.cameraX), 0);

    drawGroundAndPits();
    drawIceZones();
    drawGeysers();
    drawPlatforms();
    drawFallingPlatforms();
    drawElectrics();
    drawPipesAndPlants();
    drawBlocks();
    drawFirebars();
    drawSprings();
    drawCheckpointAndGoal();
    drawCoinsAndItems();
    drawBoulders();
    drawContactShadows();
    drawEnemies();
    drawBoss();
    drawAfterimages();
    if (state.player) drawPlayer(state.player);
    drawSuperBeam();
    drawBullets();
    drawShockwaves();
    drawParticles();
    drawFloatingTexts();

    ctx.restore();

    drawAtmosphericLighting();
    drawWeather();

    if (state.screenFlash > 0) {
      ctx.fillStyle = state.screenFlashColor; ctx.globalAlpha = clamp(state.screenFlash * 2.2, 0, 0.45);
      ctx.fillRect(0, 0, VIEW_W, VIEW_H); ctx.globalAlpha = 1;
    }
    if (state.mode !== "title" && state.mode !== "shop" && state.mode !== "records" && state.player) drawHUD();
    if (state.warningTimer > 0) drawWarningBanner();
    ctx.restore();
  }

  function drawTiledLayer(img, parallax, destY, destH) {
    const scale = destH / img.height, drawW = Math.max(1, Math.round(img.width * scale));
    const offset = ((state.cameraX * parallax) % drawW + drawW) % drawW;
    for (let x = -offset; x < VIEW_W; x += drawW) ctx.drawImage(img, Math.floor(x), destY, drawW + 1, destH);
  }

  function drawBackground() {
    const theme = state.stage ? state.stage.theme : "office";
    const t = performance.now() / 1000;

    if (theme === "office") {
      // 🏢 オフィス風ステージ（Colab Blender背景があれば自動優先＋リアル3Dライティングオフィス内装！）
      const bgOffice = getBlenderImg("bgOfficeFar");
      if (bgOffice) { drawTiledLayer(bgOffice, 0.2, 0, GROUND_Y + 6); return; }

      // 夕暮れ大都会の全面ガラス窓
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#121b38"); sky.addColorStop(0.55, "#283e6e"); sky.addColorStop(1, "#635a88");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

      // 窓の外の高層ビル群（Blender遠景があれば活用）
      const farCity = getBlenderImg("bgFar");
      if (farCity) {
        ctx.save(); ctx.globalAlpha = 0.72; drawTiledLayer(farCity, 0.14, 16, GROUND_Y - 12); ctx.restore();
      }

      // 窓枠＆ガラス反射ライン
      const winOff = (state.cameraX * 0.25) % 240;
      ctx.fillStyle = "rgba(18, 25, 44, 0.78)";
      for (let x = -winOff; x < VIEW_W + 240; x += 240) {
        ctx.fillRect(x, 0, 12, GROUND_Y);
        ctx.fillStyle = "rgba(140, 220, 255, 0.08)";
        ctx.beginPath(); ctx.moveTo(x + 20, 0); ctx.lineTo(x + 95, 0); ctx.lineTo(x + 40, GROUND_Y); ctx.lineTo(x + 12, GROUND_Y); ctx.fill();
        ctx.fillStyle = "rgba(18, 25, 44, 0.78)";
      }

      // 天井LEDライトパネル＋壁の腰板
      ctx.fillStyle = "#1c243a"; ctx.fillRect(0, 0, VIEW_W, 38);
      for (let x = -((state.cameraX * 0.4) % 220); x < VIEW_W + 220; x += 220) {
        ctx.fillStyle = "#e6f9ff"; ctx.shadowColor = "#38e8ff"; ctx.shadowBlur = 14;
        ctx.fillRect(x + 36, 22, 128, 8); ctx.shadowBlur = 0;
      }

      // 中景：オフィスデスク＆デュアルモニター＆コピー機＆観葉植物
      const dOff = (state.cameraX * 0.42) % 340;
      for (let x = -dOff - 100; x < VIEW_W + 240; x += 340) {
        // オフィスデスク
        ctx.fillStyle = "#2d3752"; ctx.fillRect(x + 20, GROUND_Y - 58, 130, 10);
        ctx.fillStyle = "#1c2338"; ctx.fillRect(x + 28, GROUND_Y - 48, 8, 48); ctx.fillRect(x + 134, GROUND_Y - 48, 8, 48);
        // デュアルモニター（発光画面）
        ctx.fillStyle = "#0e1526"; ctx.fillRect(x + 38, GROUND_Y - 98, 44, 30); ctx.fillRect(x + 88, GROUND_Y - 98, 44, 30);
        ctx.fillStyle = "#38e8ff"; ctx.fillRect(x + 41, GROUND_Y - 95, 38, 22);
        ctx.fillStyle = "#7cf29c"; ctx.fillRect(x + 91, GROUND_Y - 95, 38, 22);
        ctx.fillStyle = "#485678"; ctx.fillRect(x + 56, GROUND_Y - 68, 8, 10); ctx.fillRect(x + 106, GROUND_Y - 68, 8, 10);
        // コピー機 / キャビネット
        ctx.fillStyle = "#cdd8ec"; ctx.fillRect(x + 210, GROUND_Y - 88, 66, 88);
        ctx.fillStyle = "#26324d"; ctx.fillRect(x + 216, GROUND_Y - 82, 54, 14);
        ctx.fillStyle = "#38ef7d"; ctx.fillRect(x + 260, GROUND_Y - 78, 6, 5);
      }
      return;
    }

    if (theme === "waterworks") {
      // 🚧 水道工事現場風ステージ（Colab Blender背景自動優先＋リアル配管＆給水塔＆工事現場！）
      const bgWater = getBlenderImg("bgWaterworksFar");
      if (bgWater) { drawTiledLayer(bgWater, 0.2, 0, GROUND_Y + 6); return; }

      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#1d6fd6"); sky.addColorStop(0.65, "#69c7ff"); sky.addColorStop(1, "#e0f6ff");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

      // 遠景の配水塔（給水タンク）＆青空の雲
      const tOff = (state.cameraX * 0.14) % 460;
      for (let x = -tOff - 100; x < VIEW_W + 240; x += 460) {
        ctx.fillStyle = "rgba(255,255,255,0.82)";
        ctx.beginPath(); ctx.arc(x + 60, 86, 22, 0, Math.PI * 2); ctx.arc(x + 86, 76, 28, 0, Math.PI * 2); ctx.arc(x + 114, 86, 20, 0, Math.PI * 2); ctx.fill();
        // 給水塔シルエット
        ctx.fillStyle = "#3e6f9c";
        ctx.fillRect(x + 280, 145, 76, 54);
        ctx.fillStyle = "#76b8eb"; ctx.fillRect(x + 286, 152, 64, 12);
        ctx.strokeStyle = "#2b4d6e"; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x + 292, 199); ctx.lineTo(x + 282, GROUND_Y); ctx.moveTo(x + 344, 199); ctx.lineTo(x + 354, GROUND_Y); ctx.stroke();
      }

      // 中景：巨大なメタリック青色水道本管パイプライン＋安全カラーコーン＋工事バリケード
      const pOff = (state.cameraX * 0.38) % 360;
      // 横に伸びる巨大水道本管
      const pipeGrad = ctx.createLinearGradient(0, GROUND_Y - 148, 0, GROUND_Y - 96);
      pipeGrad.addColorStop(0, "#145ea8"); pipeGrad.addColorStop(0.32, "#59c6ff"); pipeGrad.addColorStop(0.75, "#1976d2"); pipeGrad.addColorStop(1, "#0b3563");
      ctx.fillStyle = pipeGrad; ctx.fillRect(0, GROUND_Y - 144, VIEW_W, 44);
      for (let x = -pOff; x < VIEW_W + 360; x += 180) {
        // パイプ継ぎ手フランジ＆ボルト
        ctx.fillStyle = "#0e437a"; ctx.fillRect(x, GROUND_Y - 150, 16, 56);
        ctx.fillStyle = "#9ae2ff"; ctx.fillRect(x + 4, GROUND_Y - 146, 4, 48);
        // 支柱
        ctx.fillStyle = "#4d5a73"; ctx.fillRect(x + 4, GROUND_Y - 94, 8, 94);
      }

      // 地面近くの安全カラーコーン＆トラ柄バリケード
      for (let x = -pOff; x < VIEW_W + 360; x += 240) {
        // カラーコーン
        ctx.fillStyle = "#ff5a1f";
        ctx.beginPath(); ctx.moveTo(x + 56, GROUND_Y - 38); ctx.lineTo(x + 42, GROUND_Y); ctx.lineTo(x + 70, GROUND_Y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.fillRect(x + 48, GROUND_Y - 22, 16, 6);
        // トラ柄バリケード
        ctx.fillStyle = "#ffd447"; ctx.fillRect(x + 120, GROUND_Y - 30, 68, 12);
        ctx.fillStyle = "#181c26";
        for (let k = 0; k < 4; k++) ctx.fillRect(x + 124 + k * 16, GROUND_Y - 30, 8, 12);
        ctx.fillStyle = "#7c8aa6"; ctx.fillRect(x + 126, GROUND_Y - 18, 5, 18); ctx.fillRect(x + 177, GROUND_Y - 18, 5, 18);
      }
      return;
    }

    if (theme === "jungle") {
      const bgJ = getBlenderImg("bgJungleFar");
      if (bgJ) { drawTiledLayer(bgJ, 0.2, 0, GROUND_Y + 6); return; }
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#143875"); sky.addColorStop(0.55, "#2296b8"); sky.addColorStop(1, "#ff9d5c");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
      const sunGrad = ctx.createRadialGradient(730, 128, 12, 730, 128, 95);
      sunGrad.addColorStop(0, "#fff8cf"); sunGrad.addColorStop(0.45, "rgba(255,212,71,0.85)"); sunGrad.addColorStop(1, "rgba(255,130,60,0)");
      ctx.fillStyle = sunGrad; ctx.beginPath(); ctx.arc(730, 128, 95, 0, Math.PI * 2); ctx.fill();
      const mOff = (state.cameraX * 0.14) % 480;
      ctx.fillStyle = "#195c6e";
      for (let x = -mOff - 240; x < VIEW_W + 240; x += 240) { ctx.beginPath(); ctx.moveTo(x, GROUND_Y - 56); ctx.quadraticCurveTo(x + 120, GROUND_Y - 210, x + 240, GROUND_Y - 56); ctx.fill(); }
      const seaGrad = ctx.createLinearGradient(0, GROUND_Y - 62, 0, GROUND_Y);
      seaGrad.addColorStop(0, "#178ca8"); seaGrad.addColorStop(1, "#0d4d6e");
      ctx.fillStyle = seaGrad; ctx.fillRect(0, GROUND_Y - 62, VIEW_W, 62);
      const pOff = (state.cameraX * 0.36) % 320;
      for (let x = -pOff - 80; x < VIEW_W + 160; x += 320) {
        ctx.strokeStyle = "#6e4226"; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(x + 40, GROUND_Y); ctx.quadraticCurveTo(x + 25, GROUND_Y - 95, x + 52, GROUND_Y - 172); ctx.stroke();
        const sway = Math.sin(t * 2 + x * 0.02) * 5;
        ctx.fillStyle = "#1e8f4e";
        for (let a = -2; a <= 2; a++) { ctx.beginPath(); ctx.ellipse(x + 52 + a * 26, GROUND_Y - 172 + Math.abs(a) * 9 + sway, 32, 10, a * 0.35, 0, Math.PI * 2); ctx.fill(); }
      }
      return;
    }

    if (theme === "sky") {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#1c67c9"); sky.addColorStop(0.65, "#4fb8ff"); sky.addColorStop(1, "#ffe0b2");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
      const cOff = (state.cameraX * 0.16 + t * 14) % 340;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let x = -cOff - 120; x < VIEW_W + 160; x += 340) {
        const cy = 78 + (Math.abs(Math.floor(x / 340)) % 2) * 52;
        ctx.beginPath(); ctx.arc(x, cy, 24, 0, Math.PI * 2); ctx.arc(x + 24, cy - 12, 30, 0, Math.PI * 2); ctx.arc(x + 54, cy, 22, 0, Math.PI * 2); ctx.fill();
      }
      const bgRoof = getBlenderImg("bgRooftopMid");
      if (bgRoof) { ctx.save(); ctx.globalAlpha = 0.7; drawTiledLayer(bgRoof, 0.34, 48, GROUND_Y + 6); ctx.restore(); }
      return;
    }

    if (theme === "ice") {
      const bgI = getBlenderImg("bgIceFar");
      if (bgI) { drawTiledLayer(bgI, 0.2, 0, GROUND_Y + 6); return; }
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#08142b"); sky.addColorStop(0.5, "#123866"); sky.addColorStop(1, "#2a6f9c");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
      const aur = ctx.createLinearGradient(0, 30, VIEW_W, 180);
      aur.addColorStop(0, "rgba(56,239,180,0.08)"); aur.addColorStop(0.5, "rgba(56,232,255,0.25)"); aur.addColorStop(1, "rgba(180,110,255,0.14)");
      ctx.fillStyle = aur; ctx.beginPath(); ctx.moveTo(0, 95);
      for (let x = 0; x <= VIEW_W; x += 48) ctx.lineTo(x, 95 + Math.sin(x * 0.012 + t * 1.4) * 28);
      ctx.lineTo(VIEW_W, 200); ctx.lineTo(0, 200); ctx.closePath(); ctx.fill();
      const icOff = (state.cameraX * 0.28) % 180;
      ctx.fillStyle = "rgba(185,240,255,0.34)";
      for (let x = -icOff; x < VIEW_W + 180; x += 90) {
        const h = 44 + ((Math.abs(Math.round(x)) * 13) % 48);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 28, 0); ctx.lineTo(x + 14, h); ctx.closePath(); ctx.fill();
      }
      return;
    }

    const bgCastleFar = getBlenderImg("bgCastleFar");
    if (bgCastleFar) { drawTiledLayer(bgCastleFar, 0.14, -10, GROUND_Y + 42); ctx.fillStyle = "rgba(48,6,14,0.24)"; ctx.fillRect(0, 0, VIEW_W, GROUND_Y); }
    else { const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y); sky.addColorStop(0, "#1c050c"); sky.addColorStop(1, "#7d2014"); ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y); }
    const bgCastleMid = getBlenderImg("bgCastleMid");
    if (bgCastleMid) drawTiledLayer(bgCastleMid, 0.38, 36, GROUND_Y + 14);
  }

  function drawAtmosphericLighting() {
    const theme = state.stage ? state.stage.theme : "office";
    ctx.save();
    const fog = ctx.createLinearGradient(0, GROUND_Y - 96, 0, GROUND_Y + 20);
    if (theme === "castle") { fog.addColorStop(0, "rgba(255,80,20,0)"); fog.addColorStop(1, "rgba(255,68,28,0.16)"); }
    else if (theme === "waterworks" || theme === "ice") { fog.addColorStop(0, "rgba(120,230,255,0)"); fog.addColorStop(1, "rgba(120,230,255,0.12)"); }
    else if (theme === "office") { fog.addColorStop(0, "rgba(56,232,255,0)"); fog.addColorStop(1, "rgba(56,232,255,0.09)"); }
    else { fog.addColorStop(0, "rgba(255,210,130,0)"); fog.addColorStop(1, "rgba(255,190,110,0.09)"); }
    ctx.fillStyle = fog; ctx.fillRect(0, GROUND_Y - 96, VIEW_W, 116);
    const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.38, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(4,6,14,0.26)");
    ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }

  function drawGroundAndPits() {
    // バグ修正：タイトル画面待機中は画面幅に合わせて無限地面を描画！
    const isTitle = state.mode === "title" || !state.stage;
    const worldW = isTitle ? state.cameraX + VIEW_W + 120 : state.stage.worldWidth;
    const theme = state.stage ? state.stage.theme : "office";
    const roadH = VIEW_H - GROUND_Y;
    const groundImg = getBlenderImg("groundTile");
    const pits = isTitle ? [] : state.stage.pits;

    const sortedPits = [...pits].sort((a, b) => a.x1 - b.x1);
    const segments = [];
    let curX = isTitle ? Math.max(0, state.cameraX - 60) : 0;
    for (const pit of sortedPits) {
      if (pit.x1 > curX) segments.push({ x1: curX, x2: pit.x1 });
      curX = Math.max(curX, pit.x2);
    }
    if (curX < worldW) segments.push({ x1: curX, x2: worldW });

    for (const seg of segments) {
      if (seg.x2 < state.cameraX - 40 || seg.x1 > state.cameraX + VIEW_W + 40) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH); ctx.clip();

      if (theme === "office") {
        // 🏢 ツヤのあるオフィス大理石＆カーペットタイル床
        ctx.fillStyle = "#222c44"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
        ctx.fillStyle = "#4f6896"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 7);
        ctx.fillStyle = "rgba(140, 232, 255, 0.45)"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)"; ctx.lineWidth = 1.5;
        for (let bx = Math.floor(seg.x1 / 64) * 64; bx < seg.x2; bx += 64) ctx.strokeRect(bx, GROUND_Y + 8, 64, roadH - 8);
      } else if (theme === "waterworks") {
        // 🚧 水道工事現場の舗装アスファルト＋黄色安全ライン＆マンホール
        ctx.fillStyle = "#2a303d"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
        ctx.fillStyle = "#ffd447"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 8);
        ctx.fillStyle = "#181c26";
        for (let bx = Math.floor(seg.x1 / 36) * 36; bx < seg.x2; bx += 36) ctx.fillRect(bx, GROUND_Y, 18, 8);
        ctx.fillStyle = "#48546b";
        for (let bx = Math.floor(seg.x1 / 220) * 220; bx < seg.x2; bx += 220) {
          ctx.beginPath(); ctx.roundRect(bx + 40, GROUND_Y + 20, 56, 16, 4); ctx.fill();
        }
      } else if (theme === "jungle") {
        ctx.fillStyle = "#8a5228"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
        ctx.fillStyle = "#26b859"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 16);
        ctx.fillStyle = "#5af07a"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 5);
        ctx.strokeStyle = "rgba(48, 24, 8, 0.35)"; ctx.lineWidth = 2;
        for (let bx = Math.floor(seg.x1 / 48) * 48; bx < seg.x2; bx += 48) { ctx.strokeRect(bx, GROUND_Y + 18, 48, 28); ctx.strokeRect(bx + 24, GROUND_Y + 46, 48, 28); }
      } else if (theme === "ice") {
        ctx.fillStyle = "#1d4a75"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
        ctx.fillStyle = "#9ae8ff"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 14);
        ctx.fillStyle = "#e6fbff"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 4);
      } else if (groundImg) {
        const srcY = Math.floor(groundImg.height * 0.22), srcH = Math.max(1, groundImg.height - srcY);
        const tileW = Math.round((groundImg.width / srcH) * roadH);
        for (let x = Math.floor(seg.x1 / tileW) * tileW; x < seg.x2; x += tileW) ctx.drawImage(groundImg, 0, srcY, groundImg.width, srcH, x, GROUND_Y, tileW + 1, roadH);
        ctx.fillStyle = theme === "castle" ? "rgba(80,12,18,0.42)" : "rgba(18,24,48,0.2)"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
      } else {
        ctx.fillStyle = "#182038"; ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
      }
      ctx.restore();
    }

    const t = performance.now() / 1000;
    for (const pit of sortedPits) {
      if (pit.x2 < state.cameraX - 40 || pit.x1 > state.cameraX + VIEW_W + 40) continue;
      if (theme === "castle") {
        const lavaGrad = ctx.createLinearGradient(0, GROUND_Y + 14, 0, VIEW_H);
        lavaGrad.addColorStop(0, "#ffae2b"); lavaGrad.addColorStop(0.35, "#ff3b1f"); lavaGrad.addColorStop(1, "#7a0912");
        ctx.fillStyle = lavaGrad; ctx.fillRect(pit.x1, GROUND_Y + 22, pit.x2 - pit.x1, VIEW_H - GROUND_Y);
        ctx.fillStyle = "#ffe066";
        for (let x = pit.x1 + 8; x < pit.x2 - 8; x += 28) { ctx.beginPath(); ctx.arc(x, GROUND_Y + 22 + Math.sin(t * 5 + x * 0.05) * 4, 9, 0, Math.PI * 2); ctx.fill(); }
      } else if (theme === "waterworks" || theme === "jungle") {
        ctx.fillStyle = "rgba(12, 84, 138, 0.88)"; ctx.fillRect(pit.x1, GROUND_Y + 18, pit.x2 - pit.x1, roadH);
      } else {
        ctx.fillStyle = "rgba(4, 6, 15, 0.88)"; ctx.fillRect(pit.x1, GROUND_Y, pit.x2 - pit.x1, roadH);
      }
    }

    const arena = state.stage && state.stage.bossArena;
    if (arena && arena.switchX) {
      const bridgeImg = getBlenderImg("bridgePlank"), plankW = 36, totalPlanks = Math.ceil((arena.bridgeEndX - arena.bridgeStartX) / plankW);
      for (let i = 0; i < totalPlanks; i++) {
        const px = arena.bridgeStartX + i * plankW;
        const collapsedOffset = state.bridgeCollapsed ? Math.max(0, state.bridgeCollapseProgress * totalPlanks - i) : 0;
        if (collapsedOffset > 2.2) continue;
        ctx.save(); ctx.translate(px + plankW / 2, GROUND_Y + 8 + collapsedOffset * collapsedOffset * 48); ctx.rotate(collapsedOffset * 0.45);
        if (bridgeImg) ctx.drawImage(bridgeImg, -plankW / 2 - 2, -10, plankW + 4, 20);
        else { ctx.fillStyle = "#4d2b24"; ctx.fillRect(-plankW / 2 + 1, -8, plankW - 2, 15); }
        ctx.restore();
      }
      const sx = arena.switchX, swImg = state.switchUnlocked && !state.bridgeCollapsed ? getBlenderImg("propSwitchReady") : getBlenderImg("propSwitchLocked");
      if (swImg) {
        ctx.save(); ctx.drawImage(swImg, sx - 26, GROUND_Y - 46, 52, 52); ctx.font = "900 12px sans-serif"; ctx.textAlign = "center";
        if (!state.bridgeCollapsed) { ctx.fillStyle = state.switchUnlocked ? "#ffd447" : "#9eb0d6"; ctx.fillText(state.switchUnlocked ? "⚡ 踏んで落とせ!" : "🔒 HPを削れ", sx, GROUND_Y - 48); }
        ctx.restore();
      }
    }
  }

  // 🚧 水道工事現場の高圧水柱描画
  function drawGeysers() {
    for (const g of state.geysers) {
      if (g.x + g.w < state.cameraX - 40 || g.x > state.cameraX + VIEW_W + 40) continue;
      // 地面の青いバルブ口
      ctx.fillStyle = "#1976d2"; ctx.fillRect(g.x - 4, GROUND_Y - 8, g.w + 8, 10);
      ctx.fillStyle = "#9ae8ff"; ctx.fillRect(g.x, GROUND_Y - 8, g.w, 3);
      if (g.currentH > 4) {
        ctx.save();
        const grad = ctx.createLinearGradient(g.x, 0, g.x + g.w, 0);
        grad.addColorStop(0, "rgba(24, 165, 255, 0.78)");
        grad.addColorStop(0.5, "rgba(225, 252, 255, 0.94)");
        grad.addColorStop(1, "rgba(24, 165, 255, 0.78)");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.roundRect(g.x + 2, GROUND_Y - g.currentH, g.w - 4, g.currentH, 10); ctx.fill();
        // 水しぶきの頂上
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.beginPath(); ctx.ellipse(g.x + g.w / 2, GROUND_Y - g.currentH, g.w * 0.75, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawIceZones() {
    if (!state.stage || !state.stage.iceZones) return;
    for (const iz of state.stage.iceZones) {
      if (iz.x2 < state.cameraX - 40 || iz.x1 > state.cameraX + VIEW_W + 40) continue;
      ctx.save(); ctx.fillStyle = "rgba(180,245,255,0.52)"; ctx.fillRect(iz.x1, GROUND_Y - 3, iz.x2 - iz.x1, 9);
      ctx.fillStyle = "#fff"; for (let x = iz.x1 + 12; x < iz.x2 - 20; x += 54) ctx.fillRect(x, GROUND_Y - 2, 24, 3);
      ctx.restore();
    }
  }

  function drawPipesAndPlants() {
    const plantImg = getCharSprite("enemyPlant");
    for (const pipe of state.pipes) {
      if (pipe.x + pipe.w < state.cameraX - 60 || pipe.x > state.cameraX + VIEW_W + 60) continue;
      const py = GROUND_Y - pipe.h;
      if (pipe.plantAlive && pipe.plantOffset > 2) {
        ctx.save(); ctx.beginPath(); ctx.rect(pipe.x - 16, py - 90, pipe.w + 32, 92); ctx.clip();
        if (plantImg) ctx.drawImage(plantImg, pipe.x - 6, py - pipe.plantOffset - 4, pipe.w + 12, pipe.w + 12);
        ctx.restore();
      }
      ctx.save();
      const isWater = state.stage && state.stage.theme === "waterworks";
      const bodyGrad = ctx.createLinearGradient(pipe.x, 0, pipe.x + pipe.w, 0);
      if (isWater) {
        bodyGrad.addColorStop(0, "#0c4f94"); bodyGrad.addColorStop(0.28, "#56d0ff"); bodyGrad.addColorStop(0.65, "#1b82d6"); bodyGrad.addColorStop(1, "#08305c");
      } else {
        bodyGrad.addColorStop(0, "#126b2e"); bodyGrad.addColorStop(0.28, "#3be86c"); bodyGrad.addColorStop(0.65, "#1ca845"); bodyGrad.addColorStop(1, "#0b471e");
      }
      ctx.fillStyle = bodyGrad; ctx.strokeStyle = "#082912"; ctx.lineWidth = 2.5;
      ctx.fillRect(pipe.x + 5, py + 22, pipe.w - 10, pipe.h - 22); ctx.strokeRect(pipe.x + 5, py + 22, pipe.w - 10, pipe.h - 22);
      ctx.fillRect(pipe.x, py, pipe.w, 22); ctx.strokeRect(pipe.x, py, pipe.w, 22);
      ctx.fillStyle = "rgba(255,255,255,0.34)"; ctx.fillRect(pipe.x + 11, py + 3, 7, 16); ctx.fillRect(pipe.x + 13, py + 25, 6, pipe.h - 28);
      ctx.restore();
    }
  }

  function drawBoulders() {
    const theme = state.stage ? state.stage.theme : "office";
    for (const bo of state.boulders) {
      ctx.save(); ctx.translate(bo.x + bo.w / 2, bo.y + bo.h / 2); ctx.rotate(bo.rot);
      const r = bo.w / 2, g = ctx.createRadialGradient(-5, -6, 3, 0, 0, r);
      if (theme === "ice") { g.addColorStop(0, "#d8f8ff"); g.addColorStop(1, "#3b82b5"); }
      else if (theme === "castle") { g.addColorStop(0, "#704238"); g.addColorStop(1, "#261212"); }
      else { g.addColorStop(0, "#b89c78"); g.addColorStop(1, "#4f3b26"); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlatforms() {
    const stairImg = getBlenderImg("propStairBlock");
    for (const pl of state.platforms) {
      if (pl.x + pl.w < state.cameraX - 40 || pl.x > state.cameraX + VIEW_W + 40) continue;

      if (pl.type === "cloud") {
        const squash = pl.bounce * 6;
        ctx.save(); ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(40,120,220,0.35)"; ctx.shadowBlur = 10;
        const count = Math.max(3, Math.round(pl.w / 32));
        for (let i = 0; i < count; i++) {
          const cx = pl.x + 14 + (i * (pl.w - 28)) / Math.max(1, count - 1);
          ctx.beginPath(); ctx.arc(cx, pl.y + 11 + squash, 16, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#d9f0ff"; ctx.fillRect(pl.x + 10, pl.y + 14 + squash, pl.w - 20, 8);
        ctx.restore(); continue;
      }

      if (pl.type === "desk") {
        // 🏢 オフィス用木目＆スチールデスク足場
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
        ctx.fillStyle = "#d49b63"; ctx.beginPath(); ctx.roundRect(pl.x, pl.y, pl.w, 11, 3); ctx.fill();
        ctx.fillStyle = "#f2c68f"; ctx.fillRect(pl.x + 2, pl.y + 1, pl.w - 4, 3);
        ctx.fillStyle = "#364566"; ctx.fillRect(pl.x + 4, pl.y + 11, pl.w - 8, pl.h - 11);
        ctx.fillStyle = "#38e8ff"; ctx.fillRect(pl.x + 10, pl.y + 14, 18, 4);
        ctx.restore(); continue;
      }

      if (pl.type === "stair") {
        const rows = Math.max(1, Math.round(pl.h / 44)), rowH = pl.h / rows;
        for (let r = 0; r < rows; r++) {
          const ry = pl.y + r * rowH;
          if (stairImg) ctx.drawImage(stairImg, pl.x - 2, ry - 2, pl.w + 4, rowH + 4);
          else { ctx.fillStyle = "#3c4768"; ctx.fillRect(pl.x, ry, pl.w, rowH); }
        }
        continue;
      }

      const key = pl.type === "crate" ? "platformCrate" : pl.type === "arena" ? "platformArena" : "platformSteel";
      const img = getBlenderImg(key);
      if (img) {
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
        ctx.drawImage(img, pl.x - 4, pl.y - 4, pl.w + 8, pl.h + 10); ctx.restore();
      } else { ctx.fillStyle = "#2a3964"; ctx.fillRect(pl.x, pl.y, pl.w, pl.h); }
    }
  }

  function drawFallingPlatforms() {
    const fallImg = getBlenderImg("platformFall");
    for (const fp of state.fallingPlatforms) {
      if (fp.status === "gone" || fp.x + fp.w < state.cameraX - 40 || fp.x > state.cameraX + VIEW_W + 40) continue;
      ctx.save(); ctx.translate(fp.x + (fp.status === "shaking" ? (Math.random() - 0.5) * 6 : 0), fp.y);
      if (fallImg) { if (fp.status === "shaking") ctx.filter = "brightness(1.35)"; ctx.drawImage(fallImg, -4, -4, fp.w + 8, fp.h + 10); ctx.filter = "none"; }
      else { ctx.fillStyle = "#783c24"; ctx.fillRect(0, 0, fp.w, fp.h); }
      ctx.restore();
    }
  }

  function drawElectrics() {
    const imgOff = getBlenderImg("propElectricOff"), imgOn = getBlenderImg("propElectricOn"), t = performance.now() / 1000;
    for (const el of state.electrics) {
      if (el.x + el.w < state.cameraX - 40 || el.x > state.cameraX + VIEW_W + 40) continue;
      ctx.save();
      const sprite = el.state === "active" ? imgOn : imgOff;
      if (sprite) ctx.drawImage(sprite, el.x - 4, el.y - 16, el.w + 8, el.h + 20);
      if (el.state === "warning" && Math.floor(t * 16) % 2 === 0) {
        ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(el.x + 12, el.y); ctx.lineTo(el.x + el.w - 12, el.y); ctx.stroke();
      } else if (el.state === "active") {
        ctx.strokeStyle = "#38e8ff"; ctx.shadowColor = "#38e8ff"; ctx.shadowBlur = 12; ctx.lineWidth = 3; ctx.beginPath();
        for (let i = 0; i <= 7; i++) {
          const lx = el.x + 8 + ((el.w - 16) * i) / 7, ly = el.y - 2 + (i === 0 || i === 7 ? 0 : (Math.random() - 0.5) * 14);
          if (i === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawFirebars() {
    const hubImg = getBlenderImg("propFirebarHub"), fireImg = getBlenderImg("enemyFire");
    for (const fb of state.firebars) {
      if (fb.x < state.cameraX - 180 || fb.x > state.cameraX + VIEW_W + 180) continue;
      if (hubImg) ctx.drawImage(hubImg, fb.x - 4, fb.y - 4, 46, 46);
      const cx = fb.x + 19, cy = fb.y + 19;
      for (let k = 1; k <= fb.length; k++) {
        const fx = cx + Math.cos(fb.angle) * (k * 26), fy = cy + Math.sin(fb.angle) * (k * 26);
        if (fireImg) ctx.drawImage(fireImg, fx - 14, fy - 14, 28, 28);
        else { ctx.fillStyle = "#ff6b1c"; ctx.beginPath(); ctx.arc(fx, fy, 10, 0, Math.PI * 2); ctx.fill(); }
      }
    }
  }

  function drawBlocks() {
    const imgQ = getBlenderImg("blockQuestion"), imgB = getBlenderImg("blockBrick"), imgU = getBlenderImg("blockUsed");
    for (const bl of state.blocks) {
      if (bl.x + bl.w < state.cameraX - 40 || bl.x > state.cameraX + VIEW_W + 40) continue;
      const by = bl.y + bl.bumpY;
      ctx.save();
      const sprite = bl.used ? imgU : bl.kind === "question" ? imgQ : imgB;
      if (!bl.used && (bl.reward === "weapon_spread" || bl.reward === "weapon_laser")) {
        ctx.shadowColor = bl.reward === "weapon_laser" ? "#d47bff" : "#ffd447"; ctx.shadowBlur = 12;
      }
      if (sprite) ctx.drawImage(sprite, bl.x - 4, by - 4, bl.w + 8, bl.h + 8);
      else { ctx.fillStyle = bl.used ? "#3a425e" : "#ffd447"; ctx.fillRect(bl.x, by, bl.w, bl.h); }
      ctx.restore();
    }
  }

  function drawSprings() {
    const springImg = getBlenderImg("propSpring");
    for (const sp of state.springs) {
      if (sp.x + sp.w < state.cameraX - 40 || sp.x > state.cameraX + VIEW_W + 40) continue;
      if (springImg) ctx.drawImage(springImg, sp.x - 6, sp.y - 10 + sp.compress * 8, sp.w + 12, sp.h + 14 - sp.compress * 8);
    }
  }

  function drawCheckpointAndGoal() {
    if (!state.stage) return;
    for (const cx of state.stage.checkpoints || []) {
      const flagImg = state.reachedCheckpoints.has(cx) ? getBlenderImg("propFlagActive") : getBlenderImg("propFlagIdle");
      if (flagImg) ctx.drawImage(flagImg, cx - 22, GROUND_Y - 102, 74, 106);
    }
    if (state.stage.goalX) {
      const goalImg = getBlenderImg("propGoalPole");
      if (goalImg) ctx.drawImage(goalImg, state.stage.goalX - 42, GROUND_Y - 280, 122, 286);
    }
  }

  function drawCoinsAndItems() {
    const coinImg = getBlenderImg("itemCoin"), starImg = getBlenderImg("itemStar"), heartImg = getBlenderImg("itemHeart");
    const medalImg = getBlenderImg("itemMedal"), spreadImg = getBlenderImg("itemWeaponSpread"), laserImg = getBlenderImg("itemWeaponLaser");
    const appleImg = getBlenderImg("itemFruitApple"), bananaImg = getBlenderImg("itemFruitBanana");

    for (const c of state.coinsList) {
      if (c.collected || c.x < state.cameraX - 30 || c.x > state.cameraX + VIEW_W + 30) continue;
      const spinScale = Math.max(0.25, Math.abs(Math.cos(c.phase)));
      ctx.save(); ctx.translate(c.x + 11, c.y + 11);
      if (coinImg) { ctx.scale(spinScale, 1); ctx.drawImage(coinImg, -15, -15, 30, 30); }
      else { ctx.fillStyle = "#ffd447"; ctx.beginPath(); ctx.ellipse(0, 0, spinScale * 10, 11, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    const FRUIT_EMOJI = { banana: "🍌", pine: "🍍", melon: "🍈", apple: "🍎" };
    for (const f of state.fruitsList) {
      if (f.collected || f.x < state.cameraX - 36 || f.x > state.cameraX + VIEW_W + 36) continue;
      ctx.save(); ctx.translate(f.x + 14, f.y + 14 + Math.sin(f.phase) * 5);
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 20);
      glow.addColorStop(0, "rgba(255,240,140,0.5)"); glow.addColorStop(1, "rgba(255,240,140,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
      if (f.kind === "apple" && appleImg) ctx.drawImage(appleImg, -18, -18, 36, 36);
      else if (f.kind === "banana" && bananaImg) ctx.drawImage(bananaImg, -18, -18, 36, 36);
      else { ctx.font = "24px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(FRUIT_EMOJI[f.kind] || "🍎", 0, 2); }
      ctx.restore();
    }

    for (const m of state.medalsList) {
      if (m.collected || m.x < state.cameraX - 40 || m.x > state.cameraX + VIEW_W + 40) continue;
      ctx.save(); ctx.translate(m.x + 17, m.y + 17 + Math.sin(m.phase) * 6);
      if (m.alreadyOwned) ctx.globalAlpha = 0.55;
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      glow.addColorStop(0, "rgba(255,224,96,0.65)"); glow.addColorStop(1, "rgba(255,224,96,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
      ctx.scale(Math.max(0.32, Math.abs(Math.cos(m.phase * 0.8))), 1);
      if (medalImg) ctx.drawImage(medalImg, -22, -22, 44, 44);
      else { ctx.fillStyle = "#ffd447"; ctx.strokeStyle = "#fff4bd"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); drawStarShape(0, 0, 10, "#ff5c38"); }
      ctx.restore();
    }

    const hero = getHeroProfile();
    for (const it of state.items) {
      ctx.save(); ctx.translate(it.x + 14, it.y + 14 + Math.sin(it.bob) * 5);
      if (it.kind === "star") {
        ctx.fillStyle = "rgba(255,212,71,0.35)"; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
        if (starImg) ctx.drawImage(starImg, -20, -20, 40, 40); else drawStarShape(0, 0, 14, "#ffd447");
      } else if (it.kind === "weapon_slot1") {
        if (spreadImg) ctx.drawImage(spreadImg, -20, -20, 40, 40);
        else {
          ctx.fillStyle = hero.weapons.slot1.color; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 7); ctx.fill(); ctx.stroke();
          ctx.font = "16px sans-serif"; ctx.textAlign = "center"; ctx.fillText(hero.weapons.slot1.icon, 0, 6);
        }
      } else if (it.kind === "weapon_slot2") {
        if (laserImg) ctx.drawImage(laserImg, -20, -20, 40, 40);
        else {
          ctx.fillStyle = hero.weapons.slot2.color; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 7); ctx.fill(); ctx.stroke();
          ctx.font = "16px sans-serif"; ctx.textAlign = "center"; ctx.fillText(hero.weapons.slot2.icon, 0, 6);
        }
      } else if (heartImg) ctx.drawImage(heartImg, -18, -18, 36, 36);
      else drawHeartShape(0, 2, 11, "#ff477e");
      ctx.restore();
    }
  }

  function drawHeartShape(x, y, size, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(0, size * 0.45);
    ctx.bezierCurveTo(-size, -size * 0.2, -size * 0.9, -size, 0, -size * 0.35);
    ctx.bezierCurveTo(size * 0.9, -size, size, -size * 0.2, 0, size * 0.45);
    ctx.fill(); ctx.restore();
  }

  function drawStarShape(x, y, r, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46, ang = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad); else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function drawContactShadows() {
    const drawShadow = (cx, footY, baseRx) => {
      if (isOverPit(cx - baseRx, baseRx * 2)) return;
      const dist = GROUND_Y - footY; if (dist < -8 || dist > 230) return;
      const scale = clamp(1 - dist / 240, 0.28, 1);
      ctx.save(); ctx.fillStyle = `rgba(4,6,14,${(0.4 * scale).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(cx, GROUND_Y + 3, baseRx * scale, 5.5 * scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    };
    if (state.player) drawShadow(state.player.x + state.player.w / 2, state.player.y + state.player.h, 22);
    for (const e of state.enemies) if (e.kind !== "fire") drawShadow(e.x + e.w / 2, e.y + e.h, 20);
    if (state.boss && state.boss.active && !state.boss.fallingToLava) drawShadow(state.boss.x + state.boss.w / 2, state.boss.y + state.boss.h, 46);
  }

  function drawPlayer(p) {
    if (p.invulnTimer > 0 && p.dashTimer <= 0 && p.starTimer <= 0 && state.superBeamTimer <= 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) return;
    const hero = getHeroProfile();
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    const running = Math.abs(p.vx) > 25 && p.onGround;
    const bodyBob = running ? Math.abs(Math.sin(p.animTime * 18)) * 3.5 : 0;
    const chargeNeeded = Math.max(0.36, 0.78 - SAVE.getUpgradeLevel("charge") * 0.14);
    const chargeRatio = clamp(p.chargeTime / chargeNeeded, 0, 1);

    ctx.save();
    ctx.translate(cx, cy - bodyBob + (p.crouching ? 8 : 0));

    if (p.starTimer > 0) {
      ctx.fillStyle = `hsla(${Math.floor(performance.now() * 0.5) % 360}, 100%, 60%, 0.36)`;
      ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
    } else if (chargeRatio >= 0.3) {
      ctx.fillStyle = chargeRatio >= 1 ? "rgba(255,212,71,0.48)" : "rgba(56,232,255,0.34)";
      ctx.beginPath(); ctx.arc(0, 0, 26 + chargeRatio * 14 + Math.sin(performance.now() * 0.03) * 3, 0, Math.PI * 2); ctx.fill();
    }

    ctx.scale(p.facing, p.crouching ? 0.8 : 1);
    if (running) ctx.rotate(Math.sin(p.animTime * 18) * 0.06);

    let heroSprite = null;
    if (!p.onGround || p.hipDropping) heroSprite = getCharSprite(hero.sprites.jump) || getCharSprite(hero.sprites.idle);
    else if (running) heroSprite = getCharSprite(Math.floor(p.animTime * 11) % 2 === 0 ? hero.sprites.run : hero.sprites.idle);
    else heroSprite = getCharSprite(hero.sprites.idle);

    if (heroSprite) {
      if (p.starTimer > 0) ctx.filter = `hue-rotate(${Math.floor(performance.now() * 0.6) % 360}deg) brightness(1.25)`;
      else if (chargeRatio >= 1 && Math.floor(performance.now() / 65) % 2 === 0) ctx.filter = "brightness(1.45) drop-shadow(0 0 8px #ffd447)";
      ctx.drawImage(heroSprite, -38, -42, 76, 76);
      ctx.filter = "none";
      if (p.muzzleFlash > 0) {
        ctx.fillStyle = p.heroId === "waterworks" ? "rgba(120, 235, 255, 0.92)" : "rgba(140, 248, 255, 0.92)";
        ctx.beginPath(); ctx.arc(32, -2, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore(); return;
    }
    ctx.fillStyle = "#269dff"; ctx.fillRect(-14, -20, 28, 44); ctx.restore();
  }

  function drawSuperBeam() {
    if (state.superBeamTimer <= 0 || !state.player) return;
    const p = state.player, cols = getHeroProfile().superColors;
    const bx = p.facing > 0 ? p.x + p.w : state.cameraX - 40;
    const bw = p.facing > 0 ? state.cameraX + VIEW_W + 60 - bx : p.x - bx;
    const by = p.y + p.h / 2, pulse = 1 + Math.sin(performance.now() * 0.06) * 0.2;
    ctx.save();
    const grad = ctx.createLinearGradient(0, by - 44, 0, by + 44);
    grad.addColorStop(0, cols[0]); grad.addColorStop(0.25, cols[1]); grad.addColorStop(0.5, cols[2]); grad.addColorStop(0.75, cols[3]); grad.addColorStop(1, cols[4]);
    ctx.fillStyle = grad; ctx.fillRect(bx, by - 42 * pulse, bw, 84 * pulse);
    ctx.restore();
  }

  function drawAfterimages() {
    for (const af of state.afterimages) {
      ctx.fillStyle = `rgba(${af.color || "56, 232, 255"}, ${((af.life / af.maxLife) * 0.42).toFixed(2)})`;
      ctx.beginPath(); ctx.roundRect(af.x, af.y, af.w, af.h, 12); ctx.fill();
    }
  }

  function drawEnemies() {
    const map = {
      grunt: getCharSprite("enemyGrunt"),
      shield: getCharSprite("enemyShield"),
      drone: getCharSprite("enemyDrone"),
      bomber: getCharSprite("enemyBomber"),
      exec: getCharSprite("enemyExec"),
      plumber: getCharSprite("enemyPlumber"),
      skater: getCharSprite("enemySkater"),
    };
    const shieldSpinImg = getBlenderImg("enemyShieldSpin"), fireImg = getBlenderImg("enemyFire");

    for (const e of state.enemies) {
      if (e.x + e.w < state.cameraX - 60 || e.x > state.cameraX + VIEW_W + 60) continue;
      ctx.save(); ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
      if (e.kind === "fire") {
        if (fireImg) ctx.drawImage(fireImg, -22, -22, 44, 44);
        else { ctx.fillStyle = "#ff7b1c"; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore(); continue;
      }

      ctx.scale(e.facing || 1, 1);
      if (e.kind === "shield" && e.shellMode) {
        ctx.rotate(e.animTime * 18);
        if (shieldSpinImg) ctx.drawImage(shieldSpinImg, -22, -22, 44, 44);
        else { ctx.fillStyle = "#2be3ff"; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore(); continue;
      }

      const sprite = map[e.kind];
      if (sprite) {
        if (e.kind === "grunt" || e.kind === "exec" || e.kind === "shield") ctx.translate(0, -Math.abs(Math.sin(e.animTime * 11) * 3));
        if (e.kind === "skater") ctx.rotate(0.12);
        if (e.hitFlash > 0) ctx.filter = "brightness(2.3)";
        ctx.drawImage(sprite, -35, -37, 70, 70);
        ctx.filter = "none";
      }
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || !b.active) return;
    const arena = state.stage.bossArena, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const isMoving = Math.abs(b.vx) > 25 && b.onGround;
    const bounce = isMoving ? Math.abs(Math.sin(b.animTime * 16)) * 8 : Math.sin(b.animTime * 4) * 2.5;
    const tilt = b.aiState === "dash_run" ? -0.12 : b.aiState === "dash_prep" ? Math.sin(b.animTime * 45) * 0.08 : 0;

    if (b.aiState === "laser_charge" && !b.defeated) {
      ctx.save();
      ctx.strokeStyle = Math.floor(performance.now() / 60) % 2 === 0 ? "#ff3e7f" : "#ffd447"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(b.facing < 0 ? arena.startX : b.x + b.w - 10, b.laserY); ctx.lineTo(b.facing < 0 ? b.x + 10 : arena.startX + VIEW_W, b.laserY); ctx.stroke();
      ctx.restore();
    } else if (b.aiState === "laser_fire" && !b.defeated) {
      ctx.save();
      const bx = b.facing < 0 ? arena.startX : b.x + b.w - 16, bw = b.facing < 0 ? b.x - arena.startX + 16 : arena.startX + VIEW_W - (b.x + b.w - 16);
      const grad = ctx.createLinearGradient(0, b.laserY - 22, 0, b.laserY + 22);
      grad.addColorStop(0, "rgba(255,42,95,0)"); grad.addColorStop(0.25, "rgba(255,42,95,0.92)"); grad.addColorStop(0.5, "#fff8d6"); grad.addColorStop(0.75, "rgba(255,160,40,0.92)"); grad.addColorStop(1, "rgba(255,42,95,0)");
      ctx.fillStyle = grad; ctx.fillRect(bx, b.laserY - 22, Math.max(10, bw), 44); ctx.restore();
    }

    ctx.save(); ctx.translate(cx - b.facing * b.recoil, cy - bounce);
    if ((b.enraged || b.transformTimer > 0) && !b.defeated) {
      const auraR = (b.transformed ? 82 : 68) + Math.sin(b.animTime * 16) * 8;
      const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, auraR);
      grad.addColorStop(0, b.profile.auraColor || "rgba(255,62,127,0.58)"); grad.addColorStop(1, "rgba(255,62,127,0)");
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
    }
    if (b.defeated) ctx.rotate(b.defeatSpin); else { ctx.scale(b.facing < 0 ? 1 : -1, 1); ctx.rotate(tilt); }
    const sprite = getBossSprite(b.spriteKey);
    if (sprite) {
      if (b.hitFlash > 0 || b.transformTimer > 0) ctx.filter = "brightness(2.2) saturate(1.4)";
      else if (b.enraged) ctx.filter = "drop-shadow(0 0 14px rgba(255,70,95,0.85))";
      ctx.drawImage(sprite, -b.w / 2, -b.h / 2, b.w, b.h); ctx.filter = "none";
    }
    if (b.muzzleFlash > 0) { ctx.fillStyle = "rgba(255,224,96,0.92)"; ctx.beginPath(); ctx.arc(-b.w / 2 + 12, -20, 19, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();

    if (b.aiState === "dash_prep" && !b.defeated) { ctx.save(); ctx.fillStyle = "#ff3e7f"; ctx.font = "900 34px sans-serif"; ctx.textAlign = "center"; ctx.fillText("！", cx, b.y - 18); ctx.restore(); }
    if (b.speechTimer > 0 && b.speechText) drawSpeechBubble(cx, b.y - 26, b.speechText);
  }

  function drawSpeechBubble(x, y, text) {
    const arena = state.stage.bossArena;
    ctx.save(); ctx.font = "bold 13px sans-serif";
    const boxW = ctx.measureText(text).width + 24, boxH = 28;
    const minBx = arena ? arena.startX + 10 : state.cameraX + 10;
    const maxBx = (arena ? arena.startX + VIEW_W : state.cameraX + VIEW_W) - boxW - 10;
    const bx = clamp(x - boxW / 2, minBx, maxBx), by = Math.max(78, y - boxH);
    ctx.fillStyle = "rgba(255,255,255,0.96)"; ctx.strokeStyle = "#161d38"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx, by, boxW, boxH, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#161d38"; ctx.textAlign = "center"; ctx.fillText(text, bx + boxW / 2, by + 18); ctx.restore();
  }

  function drawWrenchSprite(cx, cy, rot, color = "#ff4a3d") {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.fillStyle = color; ctx.strokeStyle = "#181e2c"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-12, -3.5, 22, 7, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d8e6f8";
    ctx.beginPath(); ctx.arc(10, 0, 7, 0.45, Math.PI * 2 - 0.45); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBullets() {
    for (const bl of state.playerBullets) {
      ctx.save();
      if (bl.isWrench) {
        drawWrenchSprite(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.rot || 0, "#ff4a3d");
      } else if (bl.isHydroWave) {
        ctx.fillStyle = "rgba(56, 225, 255, 0.85)"; ctx.shadowColor = "#38e8ff"; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.h / 2, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.quadraticCurveTo(bl.x + bl.w * 0.2, bl.y + bl.h / 2, bl.x + bl.w / 2, bl.y);
        ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
      } else if (bl.isCharge) {
        ctx.fillStyle = bl.color || "#ffd447"; ctx.shadowColor = bl.color || "#ffd447"; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.ellipse(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.w / 2, bl.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.w * 0.3, bl.h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      } else if (bl.isWater) {
        ctx.fillStyle = "#38d9ff"; ctx.shadowColor = "#38d9ff"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.ellipse(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.w / 2, bl.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e8fbff"; ctx.beginPath(); ctx.ellipse(bl.x + bl.w / 2, bl.y + bl.h / 2 - 1, bl.w * 0.32, bl.h * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        const col = bl.color || "#38e8ff"; ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.roundRect(bl.x, bl.y, bl.w, bl.h, 4); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(bl.x + 3, bl.y + 2, bl.w - 6, bl.h - 4);
      }
      ctx.restore();
    }

    const bombImg = getBlenderImg("bulletBomb");
    for (const eb of state.enemyBullets) {
      ctx.save();
      if (eb.isWrench) {
        drawWrenchSprite(eb.x + eb.w / 2, eb.y + eb.h / 2, performance.now() * 0.018, "#ff9138");
      } else if (eb.isSonic) {
        ctx.strokeStyle = "#d47bff"; ctx.shadowColor = "#d47bff"; ctx.shadowBlur = 10; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(eb.x + eb.w / 2, eb.y + eb.h / 2, 11, -0.9, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(eb.x + eb.w / 2 - 5, eb.y + eb.h / 2, 7, -0.9, 0.9); ctx.stroke();
      } else if (eb.isRocket) {
        ctx.translate(eb.x + eb.w / 2, eb.y + eb.h / 2); ctx.rotate(Math.atan2(eb.vy, eb.vx));
        ctx.fillStyle = "#2b3040"; ctx.strokeStyle = eb.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-11, -6, 22, 12, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffd447"; ctx.beginPath(); ctx.arc(-11, 0, 5, 0, Math.PI * 2); ctx.fill();
      } else if (eb.isBomb && bombImg) {
        ctx.translate(eb.x + eb.w / 2, eb.y + eb.h / 2); ctx.rotate(performance.now() * 0.012);
        ctx.drawImage(bombImg, -14, -14, 28, 28);
      } else {
        ctx.fillStyle = eb.isBomb ? "#1b1d2b" : eb.color; ctx.shadowColor = eb.color; ctx.shadowBlur = 9;
        ctx.beginPath(); ctx.arc(eb.x + eb.w / 2, eb.y + eb.h / 2, eb.w / 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = eb.isBomb ? "#ffd447" : "#fff8dc";
        ctx.beginPath(); ctx.arc(eb.x + eb.w / 2, eb.y + eb.h / 2 - (eb.isBomb ? 4 : 0), eb.w / 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawShockwaves() {
    for (const sw of state.shockwaves) {
      ctx.save(); ctx.fillStyle = sw.color; ctx.shadowColor = sw.color; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(sw.x - 16, sw.y + 4); ctx.quadraticCurveTo(sw.x, sw.y - 32, sw.x + 16, sw.y + 4); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }

  function drawParticles() {
    for (const pt of state.particles) { ctx.fillStyle = pt.color; ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1); ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size); }
    ctx.globalAlpha = 1;
  }

  function drawFloatingTexts() {
    ctx.save(); ctx.font = "900 15px sans-serif"; ctx.textAlign = "center";
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = "#090d1a"; ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  function drawWeather() {
    const t = performance.now() / 1000, theme = state.stage ? state.stage.theme : "office";
    ctx.save();
    if (theme === "castle") {
      ctx.fillStyle = "rgba(255,165,65,0.58)";
      for (const r of weatherDrops) {
        const rx = ((r.x + Math.sin(t * 2 + r.len) * 20) % VIEW_W + VIEW_W) % VIEW_W;
        const ry = ((GROUND_Y - ((r.y + t * 90) % GROUND_Y)) + GROUND_Y) % GROUND_Y;
        ctx.fillRect(rx, ry, 3, 3);
      }
    } else if (theme === "ice") {
      ctx.fillStyle = "rgba(235,250,255,0.72)";
      for (const r of weatherDrops) {
        const rx = ((r.x + Math.sin(t * 1.6 + r.phase) * 28 - state.cameraX * 0.25) % VIEW_W + VIEW_W) % VIEW_W;
        const ry = (r.y + t * 75) % GROUND_Y;
        ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHUD() {
    const p = state.player, b = state.boss, diff = getDiff(), hero = getHeroProfile();
    const wInfo = hero.weapons[p.weapon] || hero.weapons.slot0;
    const dashCdMax = Math.max(0.38, 0.8 - SAVE.getUpgradeLevel("dash") * 0.14);

    ctx.save();
    const hpPanelW = Math.max(252, 34 + p.maxHp * 20);
    ctx.fillStyle = "rgba(11,16,33,0.84)"; ctx.strokeStyle = "rgba(214,169,71,0.55)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(12, 10, hpPanelW, 74, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = diff.badgeColor; ctx.font = "900 10.5px sans-serif";
    ctx.fillText(`${hero.hudLabel} [${diff.label}] ${wInfo.icon}${wInfo.name}`, 20, 25);
    for (let i = 0; i < p.maxHp; i++) drawHeartShape(28 + i * 20, 41, 7.2, i < p.hp ? "#ff3e7f" : "rgba(255,255,255,0.16)");

    const dashReady = clamp(1 - p.dashCooldown / dashCdMax, 0, 1);
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(20, 56, hpPanelW - 20, 5);
    ctx.fillStyle = p.starTimer > 0 ? "#ffd447" : dashReady >= 1 ? "#38e8ff" : "#5e7aa8";
    ctx.fillRect(20, 56, (hpPanelW - 20) * (p.starTimer > 0 ? p.starTimer / 8.0 : dashReady), 5);

    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(20, 67, hpPanelW - 20, 8);
    const superGrad = ctx.createLinearGradient(20, 0, hpPanelW, 0);
    superGrad.addColorStop(0, p.heroId === "waterworks" ? "#1e90ff" : "#ff5c38");
    superGrad.addColorStop(1, p.heroId === "waterworks" ? "#56f0ff" : "#ffd447");
    ctx.fillStyle = state.superGauge >= 100 && Math.floor(performance.now() / 120) % 2 === 0 ? "#ffffff" : superGrad;
    ctx.fillRect(20, 67, (hpPanelW - 20) * (state.superGauge / 100), 8);
    ctx.fillStyle = state.superGauge >= 100 ? "#ffd447" : "#cfe0ff"; ctx.font = "900 9.5px sans-serif";
    ctx.fillText(state.superGauge >= 100 ? "🌟 SUPER READY! [E]" : `SUPER ${Math.floor(state.superGauge)}%`, 22, 74);

    ctx.fillStyle = "rgba(11,16,33,0.84)"; ctx.strokeStyle = "rgba(56,232,255,0.4)";
    ctx.beginPath(); ctx.roundRect(VIEW_W - 214, 10, 202, 68, 10); ctx.fill(); ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd447"; ctx.font = "900 15px sans-serif"; ctx.fillText(`SCORE ${state.score.toLocaleString()}`, VIEW_W - 20, 29);
    ctx.fillStyle = "#ffe58f"; ctx.font = "bold 11.5px sans-serif";
    ctx.fillText(`🪙 ${state.coins}  🏅${state.medalsList.filter((m) => m.collected || m.alreadyOwned).length}/3  ⏱ ${formatTime(state.totalTime)}`, VIEW_W - 20, 49);
    if (state.combo >= 2) { ctx.fillStyle = "#38ef7d"; ctx.font = "900 12.5px sans-serif"; ctx.fillText(`⚡ ${state.combo} COMBO!`, VIEW_W - 20, 68); }
    else { ctx.fillStyle = "#9eb0d6"; ctx.font = "bold 10.5px sans-serif"; ctx.fillText(`SELECT: 武器切替 (${p.weapons.length}種)`, VIEW_W - 20, 68); }
    ctx.textAlign = "left";

    if (b && b.active) {
      const barW = 350, barX = (VIEW_W - barW) / 2;
      ctx.fillStyle = "rgba(11,16,33,0.9)"; ctx.strokeStyle = b.enraged ? "#ff3e7f" : "#ffd447"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(barX - 10, 10, barW + 20, 52, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = b.enraged ? "#ff6b98" : "#ffd447"; ctx.font = "900 12px sans-serif"; ctx.fillText(b.name, barX, 27);
      ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(barX, 36, barW, 13);
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0); grad.addColorStop(0, "#ff2e63"); grad.addColorStop(1, "#ffd447");
      ctx.fillStyle = grad; ctx.fillRect(barX, 36, barW * clamp(b.hp / b.maxHp, 0, 1), 13);
    } else if (state.stage) {
      const barW = 260, barX = (VIEW_W - barW) / 2;
      const endX = state.stage.goalX || (state.stage.bossArena ? state.stage.bossArena.startX : state.stage.worldWidth);
      ctx.fillStyle = "rgba(11,16,33,0.8)"; ctx.strokeStyle = "rgba(56,232,255,0.35)";
      ctx.beginPath(); ctx.roundRect(barX - 10, 10, barW + 20, 42, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d9e6ff"; ctx.font = "bold 11.5px sans-serif"; ctx.fillText(`${state.stage.name} (${state.stageNum}/${TOTAL_STAGES})`, barX, 26);
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(barX, 34, barW, 7);
      ctx.fillStyle = state.stage.theme === "castle" ? "#ff477e" : state.stage.theme === "waterworks" ? "#4de8ff" : "#38ef7d";
      ctx.fillRect(barX, 34, barW * clamp(p.x / Math.max(1, endX), 0, 1), 7);
    }
    ctx.restore();
  }

  function drawWarningBanner() {
    const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.02);
    ctx.save();
    ctx.fillStyle = `rgba(255,30,86,${(0.84 * pulse).toFixed(2)})`; ctx.fillRect(0, VIEW_H / 2 - 48, VIEW_W, 96);
    ctx.fillStyle = "#ffd447"; ctx.fillRect(0, VIEW_H / 2 - 48, VIEW_W, 6); ctx.fillRect(0, VIEW_H / 2 + 42, VIEW_W, 6);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "900 34px sans-serif"; ctx.fillText("⚠ WARNING!! ⚠", VIEW_W / 2, VIEW_H / 2 - 4);
    ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#ffe58f"; ctx.fillText(state.warningSubtext || "大ボス「ちびっこギャング」登場！！", VIEW_W / 2, VIEW_H / 2 + 26);
    ctx.restore();
  }

  // =========================================================
  // UIボタン接続
  // =========================================================
  document.querySelectorAll("#hero-selector .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      settings.heroId = btn.dataset.hero;
      SAVE.updateSettings({ heroId: settings.heroId });
      syncSettingsUI();
      showToast(`主人公を ${getHeroProfile().hudLabel} に切り替えました！`);
    });
  });

  document.querySelectorAll("#difficulty-selector .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => { settings.difficulty = btn.dataset.diff; SAVE.updateSettings({ difficulty: settings.difficulty }); syncSettingsUI(); });
  });

  document.querySelectorAll("#control-selector .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => { settings.controlMode = btn.dataset.ctrl; SAVE.updateSettings({ controlMode: settings.controlMode }); syncSettingsUI(); });
  });

  const handleToggleControlMode = () => { settings.controlMode = settings.controlMode === "dual" ? "compact" : "dual"; SAVE.updateSettings({ controlMode: settings.controlMode }); syncSettingsUI(); };
  const handleTogglePause = () => { if (state.mode === "playing") setPaused(true); else if (state.mode === "paused") setPaused(false); };
  const handleToggleMute = () => {
    const muted = window.soundManager.toggleMute(); SAVE.updateSettings({ muted });
    if (btnMute) btnMute.textContent = muted ? "🔇 OFF" : "🔊 ON";
    if (btnMobileMute) btnMobileMute.textContent = muted ? "🔇" : "🔊";
  };

  if (btnToggleFcPc) btnToggleFcPc.addEventListener("click", () => { settings.showFcPadOnPc = !settings.showFcPadOnPc; syncSettingsUI(); });
  if (btnFullscreenPc) btnFullscreenPc.addEventListener("click", toggleFullscreen);
  if (btnMobileFs) btnMobileFs.addEventListener("click", toggleFullscreen);
  if (btnControlMode) btnControlMode.addEventListener("click", handleToggleControlMode);
  if (btnMobilePad) btnMobilePad.addEventListener("click", handleToggleControlMode);
  if (btnPause) btnPause.addEventListener("click", handleTogglePause);
  if (btnMobilePause) btnMobilePause.addEventListener("click", handleTogglePause);
  if (btnMute) btnMute.addEventListener("click", handleToggleMute);
  if (btnMobileMute) btnMobileMute.addEventListener("click", handleToggleMute);
  if (btnDismissRotate && elRotateOverlay) btnDismissRotate.addEventListener("click", () => elRotateOverlay.classList.add("dismissed"));

  btnStartStory.addEventListener("click", () => startCampaign(1));
  if (btnOpenShop) btnOpenShop.addEventListener("click", () => openShop("title"));
  if (btnOpenRecords) btnOpenRecords.addEventListener("click", openRecords);
  if (btnCloseShop) btnCloseShop.addEventListener("click", closeSubModal);
  if (btnCloseRecords) btnCloseRecords.addEventListener("click", closeSubModal);

  btnNextStage.addEventListener("click", goToNextStage);
  if (btnStageclearShop) btnStageclearShop.addEventListener("click", () => openShop("stageclear"));
  btnResume.addEventListener("click", () => setPaused(false));
  btnRestartStage.addEventListener("click", () => loadStage(state.stageNum, { fromCheckpoint: false }));
  btnBackTitlePause.addEventListener("click", returnToTitle);
  btnRetryCp.addEventListener("click", () => loadStage(state.stageNum, { fromCheckpoint: true }));
  btnBackTitleOver.addEventListener("click", returnToTitle);
  btnPlayAgain.addEventListener("click", () => startCampaign(1));
  btnBackTitleClear.addEventListener("click", returnToTitle);

  refreshTitleStatsUI();
  setTitleOutfit(0);
  syncSettingsUI();

  // デバッグ・自動テスト用に状態参照を安全に公開
  window.__GAME_DEBUG__ = { state, loadStage };

  let lastTime = performance.now();
  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }
  requestAnimationFrame(gameLoop);
})();
