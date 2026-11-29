/**
 * ちびっこギャングをやっつけろ！ v3.0
 * 全12ステージ（4ワールド×3面）・3面ごとのボス対決・サラリーマン主人公＆ちびキャラ敵統一デザイン・
 * マリオ＆高橋名人の冒険島風ギミック（スケボー・フルーツ・転がる大岩・土管＆パックン・氷床・雲リフト）・
 * ファミコン風操作UI（右ダッシュ配置）・ボス戦BGM 3曲ランダム再生
 */
(() => {
  "use strict";

  const { GROUND_Y, TOTAL_STAGES, DIFFICULTY_CONFIG, BOSS_PROFILES, STAGE_CATALOG, buildStageData } = window.STAGE_DEFS;
  const SAVE = window.SAVE_MANAGER;

  // =========================================================
  // 基本定数とDOM要素
  // =========================================================
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const VIEW_W = canvas.width;   // 960
  const VIEW_H = canvas.height;  // 540
  const GRAVITY = 1660;

  const WEAPONS = {
    normal: { id: "normal", name: "ブラスター", icon: "🔫", color: "#38e8ff" },
    spread: { id: "spread", name: "3WAY砲", icon: "🔱", color: "#ffd447" },
    laser: { id: "laser", name: "貫通レーザー", icon: "⚡", color: "#d47bff" },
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

  // ファミコン風コントローラー要素
  const touchUp = document.getElementById("touch-up");
  const touchDown = document.getElementById("touch-down");
  const touchLeft = document.getElementById("touch-left");
  const touchRight = document.getElementById("touch-right");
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
  // 画像素材読み込み（ちびっこ統一3D主人公・敵・全4衣装ボス・Blender 3D素材）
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
    enemyGrunt: "assets/chars/enemy_grunt.png",
    enemyShield: "assets/chars/enemy_shield.png",
    enemyDrone: "assets/chars/enemy_drone.png",
    enemyBomber: "assets/chars/enemy_bomber.png",
    enemyPlant: "assets/chars/enemy_plant.png",
  };

  const bossSprites = {};
  Object.entries(BOSS_SPRITE_FILES).forEach(([key, src]) => {
    const img = new Image();
    const rec = { img, ready: false };
    bossSprites[key] = rec;
    img.onload = () => { rec.ready = true; };
    img.src = src;
  });

  const charSprites = {};
  Object.entries(CHAR_SPRITE_FILES).forEach(([key, src]) => {
    const img = new Image();
    const rec = { img, ready: false };
    charSprites[key] = rec;
    img.onload = () => { rec.ready = true; };
    img.src = src;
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
    heroIdle: "hero_idle.png",
    heroRun1: "hero_run1.png",
    heroRun2: "hero_run2.png",
    heroJump: "hero_jump.png",
    heroCharge: "hero_charge.png",
    heroDrop: "hero_drop.png",
    itemMedal: "item_medal.png",
    itemWeaponSpread: "item_weapon_spread.png",
    itemWeaponLaser: "item_weapon_laser.png",
    enemyGrunt: "enemy_grunt.png",
    enemyDrone: "enemy_drone.png",
    enemyShield: "enemy_shield.png",
    enemyShieldSpin: "enemy_shield_spin.png",
    enemyBomber: "enemy_bomber.png",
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

  const blenderAssets = { enabled: false, loadedCount: 0, v3Count: 0, images: {} };
  const V3_KEYS = new Set(["heroCharge", "heroDrop", "itemMedal", "itemWeaponSpread", "itemWeaponLaser"]);

  function getBlenderImg(key) {
    const entry = blenderAssets.images[key];
    return entry && entry.ready ? entry.img : null;
  }

  function updateRenderModeBadge() {
    if (!elRenderModeBadge) return;
    if (blenderAssets.v3Count > 0) {
      elRenderModeBadge.textContent = "💎 超リアル3D";
      elRenderModeBadge.classList.add("is-3d");
    } else if (blenderAssets.loadedCount >= 35) {
      elRenderModeBadge.textContent = "✨ 統一3Dフィギュア";
      elRenderModeBadge.classList.add("is-3d");
    } else {
      elRenderModeBadge.textContent = "✨ 3D";
      elRenderModeBadge.classList.add("is-3d");
    }
  }

  Object.entries(BLENDER_ASSET_FILES).forEach(([key, filename]) => {
    const img = new Image();
    const record = { img, ready: false };
    blenderAssets.images[key] = record;
    img.onload = () => {
      record.ready = true;
      blenderAssets.enabled = true;
      blenderAssets.loadedCount++;
      if (V3_KEYS.has(key)) blenderAssets.v3Count++;
      updateRenderModeBadge();
    };
    img.onerror = () => {};
    img.src = `assets/blender/${filename}`;
  });

  // =========================================================
  // ユーザー設定（保存データ連動）
  // =========================================================
  const savedSettings = SAVE.getData().settings;
  const settings = {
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

  function getDiff() {
    return DIFFICULTY_CONFIG[settings.difficulty] || DIFFICULTY_CONFIG.normal;
  }

  function syncSettingsUI() {
    document.querySelectorAll("#difficulty-selector .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.diff === settings.difficulty);
    });
    document.querySelectorAll("#control-selector .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.ctrl === settings.controlMode);
    });
    if (btnControlMode) btnControlMode.textContent = settings.controlMode === "compact" ? "👍 片手FC" : "🎮 両手FC";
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
    if (!reqFn) {
      showToast("iPhoneは共有ボタン→「ホーム画面に追加」で完全全画面になります！");
      return;
    }
    Promise.resolve(reqFn.call(docEl))
      .then(() => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {});
      })
      .catch(() => {
        showToast("ブラウザの「ホーム画面に追加」でも全画面で遊べます！");
      });
  }

  // =========================================================
  // タイトル画面（4衣装ショーケース ＋ 4ワールド×全12ステージ選択）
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
      elTitleBossDots.querySelectorAll(".boss-dot").forEach((dot, i) => {
        dot.classList.toggle("active", i === titleOutfitIndex);
      });
    }
  }

  window.setInterval(() => {
    if (state.mode === "title") setTitleOutfit(titleOutfitIndex + 1);
  }, 3400);

  if (elTitleBossImg) elTitleBossImg.addEventListener("click", () => setTitleOutfit(titleOutfitIndex + 1));
  if (elTitleBossDots) {
    elTitleBossDots.querySelectorAll(".boss-dot").forEach((dot) => {
      dot.addEventListener("click", () => setTitleOutfit(Number(dot.dataset.outfit || 0)));
    });
  }

  function renderWorldStageCards(worldNum) {
    settings.selectedWorld = worldNum;
    if (elWorldTabs) {
      elWorldTabs.querySelectorAll(".world-tab").forEach((tab) => {
        tab.classList.toggle("active", Number(tab.dataset.world) === worldNum);
      });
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
      const lv = SAVE.getUpgradeLevel(item.id);
      const cost = SAVE.getUpgradeCost(item.id);
      const isMax = cost === null;
      const canBuy = !isMax && d.walletCoins >= cost;
      const card = document.createElement("div");
      card.className = "shop-item-card";
      let pipsHtml = "";
      for (let i = 0; i < item.maxLevel; i++) {
        pipsHtml += `<span class="shop-pip ${i < lv ? "filled" : ""}"></span>`;
      }
      card.innerHTML = `
        <div class="shop-item-head">
          <span class="shop-item-title">${item.icon} ${item.name}</span>
          <span class="shop-item-lv">Lv.${lv}/${item.maxLevel}</span>
        </div>
        <div class="shop-item-desc">${item.desc}</div>
        <div class="shop-pips">${pipsHtml}</div>
        <button type="button" class="shop-buy-btn" ${canBuy ? "" : "disabled"}>
          ${isMax ? "✅ MAX強化済み" : `🪙 ${cost} コインで強化`}
        </button>
      `;
      const buyBtn = card.querySelector(".shop-buy-btn");
      if (canBuy) {
        buyBtn.addEventListener("click", () => {
          if (SAVE.buyUpgrade(item.id)) {
            window.soundManager.playShopBuy();
            showToast(`${item.icon} ${item.name} を Lv.${SAVE.getUpgradeLevel(item.id)} に強化！`);
            renderShopModal();
            refreshTitleStatsUI();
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
        card.innerHTML = `
          <span class="ach-icon">${unlocked ? ach.icon : "🔒"}</span>
          <div>
            <div class="ach-title">${ach.title}</div>
            <div class="ach-desc">${ach.desc}</div>
          </div>
        `;
        elAchievementsGrid.appendChild(card);
      }
    }
  }

  // =========================================================
  // 入力管理（キーボード ＋ ファミコン風マルチタッチ）
  // =========================================================
  const keys = { left: false, right: false, up: false, down: false, shoot: false, jump: false };
  const touchHold = { left: false, right: false, up: false, down: false, shoot: false, jump: false };
  let jumpBufferTimer = 0;
  let jumpJustReleased = false;
  let dashPressedQueue = false;
  let superPressedQueue = false;
  let weaponSwitchQueue = false;
  let downJustPressed = false;
  let prevShootHeld = false;

  const preventKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", " "]);

  window.addEventListener("keydown", (e) => {
    if (preventKeys.has(e.code) || preventKeys.has(e.key)) e.preventDefault();

    if (state.mode === "title" && (e.code === "Enter" || e.code === "Space")) {
      startCampaign(1);
      return;
    }
    if (state.mode === "stageclear" && (e.code === "Enter" || e.code === "Space")) {
      goToNextStage();
      return;
    }
    if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) {
      if (state.mode === "playing") setPaused(true);
      else if (state.mode === "paused") setPaused(false);
      else if (state.mode === "shop" || state.mode === "records") closeSubModal();
      return;
    }

    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") {
      if (!keys.down) downJustPressed = true;
      keys.down = true;
    }
    if (e.code === "KeyZ" || e.code === "KeyJ" || e.code === "Enter") keys.shoot = true;

    if (!e.repeat) {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        keys.jump = true;
        jumpBufferTimer = 0.13;
      }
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
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      if (keys.jump) jumpJustReleased = true;
      keys.jump = false;
    }
  });

  const touchActionButtons = Array.from(document.querySelectorAll("[data-touch-action]"));
  let lastTouchTimestamp = 0;

  function isPointNearElement(x, y, el, pad = 10) {
    if (!el || el.offsetParent === null) return false;
    const r = el.getBoundingClientRect();
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }

  function syncTouches(touchList) {
    let leftActive = false, rightActive = false, upActive = false, downActive = false;
    let shootActive = false, jumpActive = false, dashActive = false, superActive = false, weaponActive = false;

    for (let i = 0; i < touchList.length; i++) {
      const t = touchList[i];
      for (const btn of touchActionButtons) {
        if (isPointNearElement(t.clientX, t.clientY, btn, 10)) {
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
    if (touchHold.jump && !jumpActive) jumpJustReleased = true;

    touchHold.left = leftActive;
    touchHold.right = rightActive;
    touchHold.up = upActive;
    touchHold.down = downActive;
    touchHold.shoot = shootActive;
    touchHold.jump = jumpActive;

    for (const btn of touchActionButtons) {
      const act = btn.dataset.touchAction;
      const pressed =
        (act === "left" && leftActive) || (act === "right" && rightActive) ||
        (act === "up" && upActive) || (act === "down" && downActive) ||
        (act === "shoot" && shootActive) || (act === "jump" && jumpActive) ||
        (act === "dash" && dashActive) || (act === "super" && superActive) ||
        (act === "weapon" && weaponActive);
      btn.classList.toggle("pressed", pressed);
    }
  }

  elTouchControls.addEventListener("touchstart", (e) => {
    lastTouchTimestamp = performance.now();
    if (e.target === touchHandSwap || e.target === touchStart) return;
    if (!e.target.closest(".touch-btn, .fc-dpad-plate, .fc-ab-plate, .fc-mid-pills, .fc-right-aux-row")) return;
    e.preventDefault();
    window.soundManager.init();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (isPointNearElement(t.clientX, t.clientY, touchJump, 12) || isPointNearElement(t.clientX, t.clientY, touchUp, 10)) jumpBufferTimer = 0.13;
      if (isPointNearElement(t.clientX, t.clientY, touchDash, 12)) dashPressedQueue = true;
      if (isPointNearElement(t.clientX, t.clientY, touchSuper, 12)) superPressedQueue = true;
      if (isPointNearElement(t.clientX, t.clientY, touchSelect, 10)) weaponSwitchQueue = true;
    }
    syncTouches(e.touches);
  }, { passive: false });

  elTouchControls.addEventListener("touchmove", (e) => {
    lastTouchTimestamp = performance.now();
    if (e.target === touchHandSwap || e.target === touchStart) return;
    if (e.touches.length === 0) return;
    e.preventDefault();
    syncTouches(e.touches);
  }, { passive: false });

  const handleTouchEnd = (e) => {
    lastTouchTimestamp = performance.now();
    if (e.target === touchHandSwap || e.target === touchStart) return;
    syncTouches(e.touches);
  };
  elTouchControls.addEventListener("touchend", handleTouchEnd, { passive: false });
  elTouchControls.addEventListener("touchcancel", handleTouchEnd, { passive: false });

  function bindMouseFallback(el, prop, isTap = false) {
    if (!el) return;
    el.addEventListener("mousedown", (e) => {
      if (performance.now() - lastTouchTimestamp < 600) return;
      e.preventDefault();
      window.soundManager.init();
      el.classList.add("pressed");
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
      if (prop === "jump" && touchHold.jump) { jumpJustReleased = true; touchHold.jump = false; }
      else if (!isTap) touchHold[prop] = false;
    };
    el.addEventListener("mouseup", release);
    el.addEventListener("mouseleave", release);
  }

  bindMouseFallback(touchUp, "up");
  bindMouseFallback(touchDown, "down");
  bindMouseFallback(touchLeft, "left");
  bindMouseFallback(touchRight, "right");
  bindMouseFallback(touchLeftCompact, "left");
  bindMouseFallback(touchDownCompact, "down");
  bindMouseFallback(touchRightCompact, "right");
  bindMouseFallback(touchShoot, "shoot");
  bindMouseFallback(touchJump, "jump", true);
  bindMouseFallback(touchDash, "dash", true);
  bindMouseFallback(touchSuper, "super", true);
  bindMouseFallback(touchSelect, "weapon", true);

  if (touchStart) {
    touchStart.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.mode === "playing") setPaused(true);
      else if (state.mode === "paused") setPaused(false);
    });
  }

  if (touchHandSwap) {
    touchHandSwap.addEventListener("click", (e) => {
      e.stopPropagation();
      settings.leftHanded = !settings.leftHanded;
      SAVE.updateSettings({ leftHanded: settings.leftHanded });
      syncSettingsUI();
    });
  }

  // =========================================================
  // 天候パーティクル
  // =========================================================
  const weatherDrops = Array.from({ length: 64 }, (_, i) => ({
    x: (i * 97) % VIEW_W,
    y: (i * 53) % GROUND_Y,
    len: 8 + (i % 4) * 4,
    speed: 380 + (i % 5) * 65,
    phase: i * 0.6,
  }));

  // =========================================================
  // ゲーム状態管理
  // =========================================================
  const state = {
    mode: "title",
    prevOverlayMode: "title",
    stageNum: 1,
    stage: null,
    totalTime: 0,
    stageTime: 0,
    score: 0,
    coins: 0,
    fruitsEaten: 0,
    coinsTowardHeal: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    superGauge: 0,
    superBeamTimer: 0,
    superBeamTick: 0,
    hitstopTimer: 0,
    screenFlash: 0,
    screenFlashColor: "#ffffff",
    activeCheckpointX: null,
    reachedCheckpoints: new Set(),
    cameraX: 0,
    arenaLocked: false,
    midBossCleared: false,
    warningTimer: 0,
    warningSubtext: "",
    shakeTimer: 0,
    shakePower: 0,
    goalAnimating: false,
    goalTimer: 0,
    bridgeCollapsed: false,
    bridgeCollapseProgress: 0,
    switchUnlocked: false,
    bossDefeatTimer: 0,
    bossClearBySwitch: false,
    player: null,
    platforms: [],
    fallingPlatforms: [],
    electrics: [],
    firebars: [],
    pipes: [],
    boulderSpawners: [],
    boulders: [],
    fruitsList: [],
    blocks: [],
    springs: [],
    coinsList: [],
    medalsList: [],
    enemies: [],
    boss: null,
    playerBullets: [],
    enemyBullets: [],
    shockwaves: [],
    items: [],
    particles: [],
    floatingTexts: [],
    afterimages: [],
  };

  // =========================================================
  // ユーティリティ
  // =========================================================
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function addCombo(amount = 1) {
    state.combo += amount;
    state.comboTimer = 3.8;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    SAVE.recordCombo(state.combo);
  }

  function addSuperGauge(baseAmount) {
    const gainMul = 1 + SAVE.getUpgradeLevel("superGain") * 0.25;
    state.superGauge = clamp(state.superGauge + baseAmount * gainMul, 0, 100);
    if (touchSuper) touchSuper.classList.toggle("ready", state.superGauge >= 100);
  }

  function addScore(basePoints, x = null, y = null, color = "#ffd447") {
    const comboMul = 1 + Math.min(2.0, state.combo * 0.08);
    const pts = Math.round(basePoints * getDiff().scoreMul * comboMul);
    state.score += pts;
    SAVE.recordScore(state.score);
    if (x !== null && y !== null) spawnFloatingText(x, y, `+${pts}`, color);
  }

  function addShake(power, duration) {
    state.shakePower = Math.max(state.shakePower, power);
    state.shakeTimer = Math.max(state.shakeTimer, duration);
  }

  function triggerHitstop(duration) { state.hitstopTimer = Math.max(state.hitstopTimer, duration); }
  function triggerFlash(color = "#ffffff", duration = 0.16) {
    state.screenFlashColor = color;
    state.screenFlash = Math.max(state.screenFlash, duration);
  }

  function spawnParticles(x, y, color, count = 10, speed = 220, size = 4) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      state.particles.push({
        x, y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd - 45,
        size: size * (0.6 + Math.random() * 0.8), color,
        life: 0.25 + Math.random() * 0.35, maxLife: 0.6, gravity: 420,
      });
    }
  }

  function spawnFloatingText(x, y, text, color = "#ffd447") {
    state.floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function showOverlay(name) {
    Object.entries(overlays).forEach(([key, el]) => {
      if (el) el.classList.toggle("visible", key === name);
    });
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
    for (const iz of state.stage.iceZones) {
      if (cx >= iz.x1 && cx <= iz.x2) return true;
    }
    return false;
  }

  function getSolidRects() {
    const solids = [];
    for (const pl of state.platforms) {
      solids.push({ x: pl.x, y: pl.y, w: pl.w, h: pl.h, ref: pl, kind: "platform" });
    }
    for (const fp of state.fallingPlatforms) {
      if (fp.status === "idle" || fp.status === "shaking") {
        solids.push({ x: fp.x, y: fp.y, w: fp.w, h: fp.h, ref: fp, kind: "falling" });
      }
    }
    for (const bl of state.blocks) {
      solids.push({ x: bl.x, y: bl.y, w: bl.w, h: bl.h, ref: bl, kind: "block" });
    }
    for (const fb of state.firebars) {
      solids.push({ x: fb.x, y: fb.y, w: 38, h: 38, ref: fb, kind: "firehub" });
    }
    for (const pipe of state.pipes) {
      solids.push({ x: pipe.x, y: GROUND_Y - pipe.h, w: pipe.w, h: pipe.h, ref: pipe, kind: "pipe" });
    }
    return solids;
  }

  function computeRank(hp, maxHp, medalsFound = 0) {
    let rank = "B";
    if (hp >= Math.ceil(maxHp * 0.72) || medalsFound >= 3) rank = "S";
    else if (hp >= Math.ceil(maxHp * 0.42)) rank = "A";
    if ((settings.difficulty === "hard" || medalsFound >= 3) && hp >= Math.ceil(maxHp * 0.75)) rank = "SS";
    return rank;
  }

  // =========================================================
  // プレイヤー・敵・ボス生成
  // =========================================================
  function createPlayer(startX, carryHp = null, carryWeapons = null, carrySelected = null, carrySkate = false) {
    const diff = getDiff();
    const maxHp = diff.playerHp + SAVE.getUpgradeLevel("hp");
    const hasStarter = SAVE.getUpgradeLevel("startWeapons") > 0;
    const unlocked = carryWeapons ? [...carryWeapons] : hasStarter ? ["normal", "spread", "laser"] : ["normal"];

    return {
      x: startX, y: GROUND_Y - 56, w: 38, h: 56,
      vx: 0, vy: 0, facing: 1,
      hp: carryHp !== null ? clamp(carryHp, 2, maxHp) : maxHp, maxHp,
      onGround: false, standingPlatform: null, coyoteTimer: 0, jumpsLeft: 2, stompCombo: 0,
      crouching: false, hipDropping: false, hipDropWindup: 0,
      hasSkateboard: !!carrySkate,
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
      return {
        kind: "grunt", x: def.x, y: def.y, w: 40, h: 48,
        vx: -80 * diff.enemySpeedMul, vy: 0, hp: 2, facing: -1,
        patrolMin: def.patrolMin, patrolMax: def.patrolMax,
        shootTimer: (1.5 + Math.random() * 0.8) * diff.shootIntervalMul,
        hitFlash: 0, animTime: Math.random() * 5,
      };
    }
    if (def.kind === "shield") {
      return {
        kind: "shield", x: def.x, y: def.y, w: 42, h: 50,
        vx: -68 * diff.enemySpeedMul, vy: 0, hp: 3, facing: -1,
        patrolMin: def.patrolMin, patrolMax: def.patrolMax,
        shellMode: false, shellSpeed: 0, hitFlash: 0, animTime: Math.random() * 5,
      };
    }
    if (def.kind === "drone") {
      return {
        kind: "drone", x: def.x, y: def.y, baseY: def.y, w: 44, h: 40,
        vx: 0, vy: 0, hp: 2, facing: -1,
        shootTimer: (1.7 + Math.random() * 0.8) * diff.shootIntervalMul,
        hitFlash: 0, animTime: Math.random() * 6,
      };
    }
    if (def.kind === "bomber") {
      return {
        kind: "bomber", x: def.x, y: def.y, w: 42, h: 50,
        vx: 0, vy: 0, hp: 3, facing: -1,
        shootTimer: (1.6 + Math.random() * 0.6) * diff.shootIntervalMul,
        hitFlash: 0, animTime: Math.random() * 5,
      };
    }
    return {
      kind: "fire", x: def.x, y: GROUND_Y + 45, baseX: def.x,
      w: 28, h: 28, vx: 0, vy: 0, hp: 999,
      phase: def.phase || 0, animTime: def.phase || 0, hitFlash: 0,
    };
  }

  function createBoss(arena) {
    const diff = getDiff();
    const profile = BOSS_PROFILES[(arena && arena.profileId) || "emperor"] || BOSS_PROFILES.emperor;
    const maxHp = Math.max(18, Math.round(diff.bossHp * (profile.hpMul || 1.0)));
    return {
      profileId: profile.id, profile, name: profile.name, spriteKey: profile.spriteKey,
      x: arena.startX + VIEW_W + 50, y: 120, w: 128, h: 136,
      vx: 0, vy: 0, facing: -1, hp: maxHp, maxHp,
      enraged: false, transformed: false, transformTimer: 0,
      active: false, defeated: false, fallingToLava: false,
      aiState: "intro", stateTimer: 0, patternIndex: 0, shotsLeft: 0, shotInterval: 0,
      laserY: GROUND_Y - 64, laserActiveTimer: 0,
      hitFlash: 0, muzzleFlash: 0, recoil: 0, animTime: 0,
      speechText: "", speechTimer: 0, onGround: false, defeatSpin: 0,
    };
  }

  // =========================================================
  // ステージ読み込み・遷移（全12ステージ）
  // =========================================================
  function loadStage(stageNum, options = {}) {
    const { fromCheckpoint = false, resetCampaign = false } = options;
    window.soundManager.init();

    if (resetCampaign) {
      state.score = 0;
      state.coins = 0;
      state.fruitsEaten = 0;
      state.coinsTowardHeal = 0;
      state.totalTime = 0;
      state.combo = 0;
      state.maxCombo = 0;
      state.superGauge = 0;
    }

    state.stageNum = clamp(stageNum, 1, TOTAL_STAGES);
    state.stage = buildStageData(state.stageNum);
    state.mode = "playing";
    state.stageTime = 0;
    state.arenaLocked = false;
    state.midBossCleared = false;
    state.warningTimer = 0;
    state.warningSubtext = "";
    state.shakeTimer = 0;
    state.shakePower = 0;
    state.hitstopTimer = 0;
    state.screenFlash = 0;
    state.superBeamTimer = 0;
    state.goalAnimating = false;
    state.goalTimer = 0;
    state.bridgeCollapsed = false;
    state.bridgeCollapseProgress = 0;
    state.switchUnlocked = false;
    state.bossDefeatTimer = 0;
    state.bossClearBySwitch = false;

    if (!fromCheckpoint) {
      state.activeCheckpointX = null;
      state.reachedCheckpoints = new Set();
    }

    const startX = fromCheckpoint && state.activeCheckpointX !== null ? state.activeCheckpointX : 80;
    const prevHp = !resetCampaign && !fromCheckpoint && state.player
      ? Math.min(getDiff().playerHp + SAVE.getUpgradeLevel("hp"), state.player.hp + 2)
      : null;
    const carryWeapons = !resetCampaign && state.player ? state.player.weapons : null;
    const carrySelected = !resetCampaign && state.player ? state.player.weapon : null;
    const carrySkate = !resetCampaign && !fromCheckpoint && state.player ? state.player.hasSkateboard : false;

    state.player = createPlayer(startX, prevHp, carryWeapons, carrySelected, carrySkate);
    state.cameraX = clamp(startX - VIEW_W * 0.25, 0, Math.max(0, state.stage.worldWidth - VIEW_W));

    state.platforms = state.stage.platforms.map((pl) => ({
      ...pl, baseX: pl.x, baseY: pl.y, dx: 0, dy: 0, t: Math.random() * Math.PI * 2, bounce: 0,
    }));
    state.fallingPlatforms = (state.stage.fallingPlatforms || []).map((fp) => ({
      ...fp, baseX: fp.x, baseY: fp.y, vy: 0, status: "idle", timer: 0,
    }));
    state.electrics = (state.stage.electrics || []).map((el) => ({ ...el, state: "safe" }));
    state.firebars = (state.stage.firebars || []).map((fb) => ({ ...fb, angle: fb.phase || 0 }));

    // マリオ風土管＆飛び出しパックン
    state.pipes = (state.stage.pipes || []).map((pi) => ({
      ...pi, plantOffset: 0, plantAlive: !!pi.hasPlant, plantHitFlash: 0,
    }));

    // 高橋名人の冒険島風・転がる大岩スポーナー
    state.boulderSpawners = (state.stage.boulderSpawners || []).map((sp) => ({
      ...sp, timer: 1.0,
    }));
    state.boulders = [];

    // 冒険島風フルーツ
    state.fruitsList = (state.stage.fruits || []).map((f, i) => ({
      ...f, w: 28, h: 28, collected: false, phase: i * 0.9,
    }));

    state.blocks = state.stage.blocks.map((bl) => ({ ...bl, w: 38, h: 38, used: false, bumpY: 0 }));
    state.springs = state.stage.springs.map((sp) => ({ x: sp.x, y: sp.y, w: 36, h: 22, compress: 0 }));
    state.coinsList = state.stage.coins.map((c, i) => ({ x: c.x, y: c.y, w: 22, h: 22, collected: false, phase: i * 0.4 }));

    const savedMedals = SAVE.getData().stages[state.stageNum].medals;
    state.medalsList = (state.stage.medals || []).map((m) => ({
      ...m, w: 34, h: 34, collected: false, alreadyOwned: !!savedMedals[m.index], phase: m.index * 1.4,
    }));

    state.enemies = state.stage.enemies.map(instantiateEnemy);
    state.boss = state.stage.bossArena ? createBoss(state.stage.bossArena) : null;

    state.playerBullets = [];
    state.enemyBullets = [];
    state.shockwaves = [];
    state.items = [];
    state.particles = [];
    state.floatingTexts = [];
    state.afterimages = [];

    keys.left = keys.right = keys.up = keys.down = keys.shoot = keys.jump = false;
    touchHold.left = touchHold.right = touchHold.up = touchHold.down = touchHold.shoot = touchHold.jump = false;
    jumpBufferTimer = 0;
    jumpJustReleased = false;
    dashPressedQueue = superPressedQueue = weaponSwitchQueue = downJustPressed = false;
    prevShootHeld = false;

    if (touchSuper) touchSuper.classList.toggle("ready", state.superGauge >= 100);
    showOverlay(null);
    syncSettingsUI();
    window.soundManager.startBgm(state.stage.bgm);
  }

  function startCampaign(stageNum = 1) {
    loadStage(stageNum, { resetCampaign: true });
  }

  function goToNextStage() {
    const next = state.stageNum + 1;
    if (next <= TOTAL_STAGES) loadStage(next, { resetCampaign: false });
    else returnToTitle();
  }

  function openShop(fromMode = "title") {
    state.prevOverlayMode = fromMode;
    state.mode = "shop";
    renderShopModal();
    showOverlay("shop");
  }

  function openRecords() {
    state.prevOverlayMode = "title";
    state.mode = "records";
    renderRecordsModal();
    showOverlay("records");
  }

  function closeSubModal() {
    if (state.prevOverlayMode === "stageclear") {
      state.mode = "stageclear";
      showOverlay("stageclear");
    } else {
      returnToTitle();
    }
  }

  function setPaused(paused) {
    if (paused && state.mode === "playing") {
      state.mode = "paused";
      showOverlay("pause");
      window.soundManager.stopBgm(false);
    } else if (!paused && state.mode === "paused") {
      state.mode = "playing";
      showOverlay(null);
      if (state.player && state.player.starTimer > 0) window.soundManager.startBgm("star");
      else if (state.arenaLocked && state.boss) window.soundManager.startBgm("boss");
      else window.soundManager.startBgm(state.stage.bgm);
    }
  }

  function returnToTitle() {
    state.mode = "title";
    window.soundManager.stopBgm(true);
    refreshTitleStatsUI();
    showOverlay("title");
  }

  // 3ステージごとのボス戦開始（3曲からランダム選曲！）
  function triggerBossEncounter() {
    const arena = state.stage.bossArena;
    if (!arena || !state.boss) return;

    const chosenTrack = window.soundManager.pickRandomBossTrack();
    state.arenaLocked = true;
    state.warningTimer = 2.1;
    state.warningSubtext = state.boss.profile.warningSub;
    state.enemies = [];
    state.boulders = [];
    window.soundManager.stopBgm(true);
    window.soundManager.playWarning();
    showToast(`🎵 BOSS BGM：${chosenTrack.title}`);

    const b = state.boss;
    b.active = true;
    b.aiState = "intro";
    b.x = arena.startX + VIEW_W + 40;
    b.y = 120;
    b.vx = -310;
    b.vy = -120;
    b.facing = -1;
    b.stateTimer = 2.0;
  }

  function triggerStageClear(poleBonus) {
    if (state.mode !== "playing") return;
    state.mode = "stageclear";
    window.soundManager.stopBgm(true);
    window.soundManager.playStageClear();

    addScore(poleBonus);
    const medalsFound = state.medalsList.filter((m) => m.collected || m.alreadyOwned).length;
    const rank = computeRank(state.player.hp, state.player.maxHp, medalsFound);
    SAVE.recordStageClear(state.stageNum, state.score, state.stageTime, rank);

    const nextMeta = STAGE_CATALOG[state.stageNum]; // 0-indexed next
    elStageclearTitle.textContent = `🏁 ${state.stage.name} クリア！`;
    elStageclearMsg.textContent = nextMeta
      ? `ゴールボーナス +${poleBonus}！次は「${nextMeta.name}」だ！`
      : `ゴールボーナス +${poleBonus}！`;
    elStageclearScore.textContent = state.score.toLocaleString();
    elStageclearCoins.textContent = state.coins.toString();
    if (elStageclearMedals) elStageclearMedals.textContent = `${medalsFound} / 3`;
    if (elStageclearRank) elStageclearRank.textContent = rank;
    showOverlay("stageclear");
  }

  function triggerGameOver(reason) {
    if (state.mode !== "playing") return;
    state.mode = "gameover";
    window.soundManager.stopBgm(true);
    window.soundManager.playGameOver();
    SAVE.save();

    elGameoverReason.textContent = reason;
    elGameoverMeta.textContent = `${state.stage.shortName} / ${getDiff().label}`;
    elGameoverScore.textContent = state.score.toLocaleString();
    elGameoverCoins.textContent = SAVE.getData().walletCoins.toLocaleString();
    btnRetryCp.textContent = state.activeCheckpointX !== null
      ? "🚩 中間チェックポイントから再挑戦"
      : "↻ このステージから再挑戦";
    showOverlay("gameover");
  }

  function triggerFinalClear() {
    if (state.mode !== "playing") return;
    state.mode = "clear";
    window.soundManager.stopBgm(true);
    window.soundManager.playVictory();

    addScore(state.player.hp * 600);
    const diff = getDiff();
    const medalsFound = state.medalsList.filter((m) => m.collected || m.alreadyOwned).length;
    const rank = computeRank(state.player.hp, state.player.maxHp, medalsFound);
    SAVE.addWalletCoins(50);
    if (state.bossClearBySwitch) SAVE.unlockAchievement("bridge_drop");
    SAVE.recordStageClear(12, state.score, state.stageTime, rank);

    if (elClearEyebrow) elClearEyebrow.textContent = "ALL 12 STAGES COMPLETE!";
    if (elClearTitle) elClearTitle.textContent = "🎉 全12ステージ完全制覇！";
    elClearMsg.textContent = state.bossClearBySwitch
      ? "溶岩つり橋を落として皇帝ちびっこギャングを撃退！マリオ級の大逆転勝利！（報酬 +50🪙）"
      : "皇帝アーマーのちびっこギャングを正面から完全撃破！伝説のサラリーマン誕生！（報酬 +50🪙）";
    elClearDiff.textContent = diff.label;
    elClearScore.textContent = state.score.toLocaleString();
    elClearTime.textContent = formatTime(state.totalTime);
    if (elClearCombo) elClearCombo.textContent = String(state.maxCombo);
    elClearRank.textContent = rank;
    showOverlay("clear");
  }

  // =========================================================
  // メイン更新処理
  // =========================================================
  function update(dt) {
    if (state.mode === "title") {
      state.cameraX = (state.cameraX + dt * 44) % 3000;
      return;
    }
    if (state.mode !== "playing") return;

    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt);

    if (state.hitstopTimer > 0) {
      state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      return;
    }

    state.totalTime += dt;
    state.stageTime += dt;

    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) state.combo = 0;
    }
    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      if (state.shakeTimer === 0) state.shakePower = 0;
    }
    if (state.warningTimer > 0) {
      state.warningTimer = Math.max(0, state.warningTimer - dt);
      if (state.warningTimer === 0 && state.player.starTimer <= 0 && state.boss) {
        window.soundManager.startBgm("boss");
      }
    }
    if (state.bridgeCollapsed && state.bridgeCollapseProgress < 1) {
      state.bridgeCollapseProgress = Math.min(1, state.bridgeCollapseProgress + dt * 1.4);
    }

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

    if (
      state.stage.bossArena &&
      !state.arenaLocked &&
      !state.midBossCleared &&
      state.player.x >= state.stage.bossArena.startX + 40
    ) {
      triggerBossEncounter();
    }
  }

  function updatePlatformsAndGimmicks(dt) {
    const diff = getDiff();
    const p = state.player;

    for (const pl of state.platforms) {
      const oldX = pl.x, oldY = pl.y;
      if (pl.moveX || pl.moveY) {
        pl.t += dt * (pl.speed || 1.8);
        if (pl.moveX) pl.x = pl.baseX + Math.sin(pl.t) * pl.moveX;
        if (pl.moveY) pl.y = pl.baseY + Math.sin(pl.t) * pl.moveY;
      }
      if (pl.bounce > 0) pl.bounce = Math.max(0, pl.bounce - dt * 5);
      pl.dx = pl.x - oldX;
      pl.dy = pl.y - oldY;
    }

    for (const fp of state.fallingPlatforms) {
      if (fp.status === "shaking") {
        fp.timer -= dt;
        if (fp.timer <= 0) { fp.status = "falling"; fp.vy = 40; window.soundManager.playBlockBump(); }
      } else if (fp.status === "falling") {
        fp.vy += 1200 * dt;
        fp.y += fp.vy * dt;
        if (fp.y > VIEW_H + 80) { fp.status = "gone"; fp.timer = 3.2; }
      } else if (fp.status === "gone") {
        fp.timer -= dt;
        if (fp.timer <= 0) { fp.x = fp.baseX; fp.y = fp.baseY; fp.vy = 0; fp.status = "idle"; }
      }
    }

    for (const el of state.electrics) {
      const cyc = (state.totalTime + (el.phase || 0)) % el.period;
      const activeDur = 0.95 * (settings.difficulty === "hard" ? 1.15 : 1.0);
      const warnStart = el.period - activeDur - 0.55;
      if (cyc >= el.period - activeDur) el.state = "active";
      else if (cyc >= warnStart) el.state = "warning";
      else el.state = "safe";
    }

    for (const fb of state.firebars) {
      fb.angle += fb.speed * diff.enemySpeedMul * dt;
    }

    // マリオ風土管パックン更新
    for (const pipe of state.pipes) {
      if (!pipe.plantAlive) continue;
      if (pipe.plantHitFlash > 0) pipe.plantHitFlash -= dt;
      const playerOnPipe = p && Math.abs(p.x + p.w / 2 - (pipe.x + pipe.w / 2)) < pipe.w * 0.72 && p.y + p.h <= GROUND_Y - pipe.h + 14;
      const cyc = ((state.totalTime + (pipe.phase || 0)) % pipe.period) / pipe.period;
      let targetOff = 0;
      if (!playerOnPipe && cyc > 0.35 && cyc < 0.85) {
        targetOff = Math.sin(((cyc - 0.35) / 0.5) * Math.PI) * 52;
      }
      pipe.plantOffset += (targetOff - pipe.plantOffset) * Math.min(1, dt * 8);

      // パックン当たり判定
      if (pipe.plantOffset > 14 && p) {
        const plantRect = { x: pipe.x + 10, y: GROUND_Y - pipe.h - pipe.plantOffset + 6, w: pipe.w - 20, h: pipe.plantOffset - 6 };
        if (rectsOverlap(p, plantRect)) {
          if (p.starTimer > 0) {
            pipe.plantAlive = false;
            addCombo(1);
            addScore(300, pipe.x + pipe.w / 2, plantRect.y, "#ffd447");
            window.soundManager.playEnemyDefeat();
            spawnParticles(pipe.x + pipe.w / 2, plantRect.y + 16, "#ff3e7f", 16, 240, 4.5);
          } else {
            damagePlayer(1, pipe.x + pipe.w / 2, "土管から飛び出したギャングパックンに噛まれた！");
          }
        }
      }
    }

    for (const bl of state.blocks) { if (bl.bumpY < 0) bl.bumpY = Math.min(0, bl.bumpY + dt * 90); }
    for (const sp of state.springs) { if (sp.compress > 0) sp.compress = Math.max(0, sp.compress - dt * 4); }
  }

  // --- 高橋名人の冒険島風：転がる大岩 ---
  function updateBoulders(dt) {
    const p = state.player;
    const diff = getDiff();
    if (!p) return;

    for (const sp of state.boulderSpawners) {
      if (p.x >= sp.triggerMinX && p.x <= sp.triggerMaxX && !state.arenaLocked) {
        sp.timer -= dt;
        if (sp.timer <= 0) {
          sp.timer = sp.interval;
          state.boulders.push({
            x: sp.x, y: GROUND_Y - 42, w: 42, h: 42,
            vx: -(sp.speed || 250) * diff.enemySpeedMul, vy: -80, rot: 0, hp: 3,
          });
        }
      }
    }

    for (let i = state.boulders.length - 1; i >= 0; i--) {
      const bo = state.boulders[i];
      bo.vy += GRAVITY * dt;
      bo.x += bo.vx * dt;
      bo.y += bo.vy * dt;
      bo.rot -= 8.5 * dt;

      if (!isOverPit(bo.x, bo.w) && bo.y + bo.h >= GROUND_Y) {
        bo.y = GROUND_Y - bo.h;
        bo.vy = -120; // ゴロゴロ小さく跳ねる！
      }

      if (bo.y > VIEW_H + 80 || bo.x < state.cameraX - 180) {
        state.boulders.splice(i, 1);
        continue;
      }

      if (rectsOverlap(p, { x: bo.x + 4, y: bo.y + 4, w: bo.w - 8, h: bo.h - 8 })) {
        if (p.starTimer > 0 || p.hipDropping) {
          addCombo(1);
          addSuperGauge(12);
          addScore(400, bo.x + 21, bo.y, "#ffd447");
          window.soundManager.playBoulderSmash();
          spawnParticles(bo.x + 21, bo.y + 21, "#c4a484", 18, 280, 5);
          if (p.hipDropping) { p.vy = -420; p.hipDropping = false; }
          state.boulders.splice(i, 1);
        } else {
          damagePlayer(1, bo.x + 21, "転がる大岩に押しつぶされてしまった！");
        }
      }
    }
  }

  // --- 武器・必殺技 ---
  function unlockWeapon(weaponId) {
    const p = state.player;
    if (!p) return;
    if (!p.weapons.includes(weaponId)) p.weapons.push(weaponId);
    p.weapon = weaponId;
    const wInfo = WEAPONS[weaponId];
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
    const wInfo = WEAPONS[p.weapon];
    window.soundManager.playWeaponSwitch();
    spawnFloatingText(p.x + p.w / 2, p.y - 14, `${wInfo.icon} ${wInfo.name}`, wInfo.color);
  }

  function firePlayerWeapon(p, isCharged = false) {
    const chargeLv = SAVE.getUpgradeLevel("charge");
    const bx = p.facing > 0 ? p.x + p.w + 2 : p.x - (isCharged ? 30 : 16);
    const by = p.y + (p.crouching ? 32 : 22);
    p.muzzleFlash = isCharged ? 0.14 : 0.06;

    if (isCharged) {
      state.playerBullets.push({
        x: bx, y: by - 8, w: 34, h: 24, vx: p.facing * 860, vy: 0, life: 1.25,
        damage: 4 + chargeLv, pierce: true, isCharge: true, color: "#ffd447",
      });
      window.soundManager.playChargeShot();
      addShake(4.5, 0.12);
      spawnParticles(bx + 12, by + 4, "#ffd447", 12, 220, 4.5);
      return;
    }

    if (p.weapon === "spread") {
      p.shootCooldown = p.starTimer > 0 ? 0.15 : 0.22;
      [-0.19, 0, 0.19].forEach((ang) => {
        state.playerBullets.push({
          x: bx, y: by, w: 14, h: 8, vx: Math.cos(ang) * 760 * p.facing, vy: Math.sin(ang) * 760,
          life: 0.78, damage: 1, pierce: false, color: "#ffd447",
        });
      });
      window.soundManager.playSpreadShot();
    } else if (p.weapon === "laser") {
      p.shootCooldown = p.starTimer > 0 ? 0.19 : 0.27;
      state.playerBullets.push({
        x: bx, y: by - 2, w: 38, h: 9, vx: p.facing * 980, vy: 0, life: 0.95,
        damage: 2, pierce: true, isLaser: true, color: "#d47bff",
      });
      window.soundManager.playLaser();
    } else {
      p.shootCooldown = p.starTimer > 0 ? 0.11 : 0.16;
      state.playerBullets.push({
        x: bx, y: by, w: 16, h: 7, vx: p.facing * 780, vy: 0, life: 1.05,
        damage: 1, pierce: false, color: "#38e8ff",
      });
      window.soundManager.playShoot();
    }
  }

  function triggerSuperMove() {
    const p = state.player;
    if (!p || state.superGauge < 100 || state.superBeamTimer > 0) return;
    state.superGauge = 0;
    if (touchSuper) touchSuper.classList.remove("ready");
    state.superBeamTimer = 0.95;
    state.superBeamTick = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 1.35);
    window.soundManager.playSuper();
    addShake(11, 0.55);
    triggerFlash("#ffd447", 0.22);
    triggerHitstop(0.05);
    spawnFloatingText(p.x + p.w / 2, p.y - 24, "🌟 ギャングバスター！！", "#ffd447");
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
        spawnParticles(state.enemyBullets[i].x, state.enemyBullets[i].y, "#ffd447", 4, 150, 3);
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
        addCombo(1);
        SAVE.recordEnemyDefeat();
        addScore(350, e.x + e.w / 2, e.y, "#ffd447");
        window.soundManager.playEnemyDefeat();
        spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ffd447", 16, 260, 5);
        state.enemies.splice(i, 1);
      }
    }
    const b = state.boss;
    if (b && b.active && !b.defeated && b.aiState !== "intro" && rectsOverlap(beamRect, b)) {
      damageBoss(2, b.x + b.w / 2, b.y + b.h / 2, true);
    }
  }

  // --- プレイヤー更新（氷床・スケボー・雲バウンス・4方向ソリッド衝突） ---
  function updatePlayer(dt) {
    const p = state.player;
    const diff = getDiff();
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
      state.goalTimer -= dt;
      p.vx = 0; p.vy = 160;
      p.y = Math.min(GROUND_Y - p.h, p.y + p.vy * dt);
      if (state.goalTimer <= 0) triggerStageClear(Math.max(500, Math.round((GROUND_Y - p.y) * 6 + 600)));
      return;
    }

    if (p.standingPlatform) {
      p.x += p.standingPlatform.dx || 0;
      p.y += p.standingPlatform.dy || 0;
    }

    if (dashPressedQueue) {
      dashPressedQueue = false;
      if (p.dashCooldown <= 0 && p.dashTimer <= 0) {
        p.dashTimer = 0.2; p.dashCooldown = dashCdMax;
        p.invulnTimer = Math.max(p.invulnTimer, 0.26);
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
    const skateBoost = p.hasSkateboard ? 1.28 : 1.0;
    const slippery = p.onGround && !p.standingPlatform && isOnIce(p.x, p.w);

    if (p.hipDropping) {
      p.crouching = false;
      if (p.hipDropWindup > 0) { p.hipDropWindup -= dt; p.vy = 0; p.vx = 0; }
      else {
        p.vx = 0; p.vy = 980;
        state.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, life: 0.14, maxLife: 0.14, color: "255, 212, 71" });
      }
    } else if (p.dashTimer > 0) {
      p.crouching = false; p.dashTimer -= dt; p.vx = p.facing * 700; p.vy = 0;
      state.afterimages.push({ x: p.x, y: p.y, w: p.w, h: p.h, life: 0.16, maxLife: 0.16, color: "56, 232, 255" });
    } else {
      const goLeft = keys.left || touchHold.left;
      const goRight = keys.right || touchHold.right;
      const goDown = keys.down || touchHold.down;
      p.crouching = p.onGround && goDown;

      const moveDir = (goRight ? 1 : 0) - (goLeft ? 1 : 0);
      const speedFactor = p.crouching ? 0.45 : 1.0;
      const targetVx = moveDir * 340 * starSpeedBoost * skateBoost * speedFactor;
      const accel = slippery ? 3.8 : p.hasSkateboard ? 10 : 21;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * accel);
      if (Math.abs(p.vx) < 4 && moveDir === 0 && !slippery) p.vx = 0;
      if (moveDir !== 0) p.facing = moveDir;
      if (slippery && Math.abs(p.vx) > 90 && Math.random() < 0.25) {
        spawnParticles(p.x + p.w / 2, p.y + p.h, "#c4f4ff", 1, 55, 3);
      }

      if (p.onGround) { p.coyoteTimer = 0.11; p.jumpsLeft = 2; p.stompCombo = 0; }
      else if (p.coyoteTimer > 0) p.coyoteTimer -= dt;

      if (jumpBufferTimer > 0) {
        const jumpPower = p.hasSkateboard ? -680 : -635;
        if (p.coyoteTimer > 0) {
          p.vy = jumpPower; p.onGround = false; p.standingPlatform = null; p.coyoteTimer = 0; p.jumpsLeft = 1; jumpBufferTimer = 0;
          window.soundManager.playJump();
          spawnParticles(p.x + p.w / 2, p.y + p.h, "#d4f7ff", 6, 120, 3);
        } else if (p.jumpsLeft > 0) {
          p.vy = -580; p.jumpsLeft = 0; jumpBufferTimer = 0;
          window.soundManager.playDoubleJump();
          spawnParticles(p.x + p.w / 2, p.y + p.h, "#38e8ff", 10, 170, 3.5);
        }
      }

      if (jumpJustReleased) {
        jumpJustReleased = false;
        if (p.vy < -230) p.vy *= 0.56;
      }

      p.vy = Math.min(980, p.vy + GRAVITY * dt);
    }

    const solids = getSolidRects();
    const minX = state.arenaLocked && state.stage.bossArena ? state.stage.bossArena.startX + 14 : 14;
    const maxX = state.arenaLocked && state.stage.bossArena
      ? state.stage.bossArena.startX + VIEW_W - p.w - 14
      : state.stage.worldWidth - p.w - 14;

    p.x += p.vx * dt;
    p.x = clamp(p.x, minX, maxX);

    const horizBox = { x: p.x, y: p.y + 4, w: p.w, h: p.h - 8 };
    for (const s of solids) {
      if (rectsOverlap(horizBox, s)) {
        if (p.vx > 0) { p.x = s.x - p.w; p.vx = 0; horizBox.x = p.x; }
        else if (p.vx < 0) { p.x = s.x + s.w; p.vx = 0; horizBox.x = p.x; }
      }
    }

    const prevBottom = p.y + p.h;
    const wasHipDropping = p.hipDropping && p.hipDropWindup <= 0;
    p.y += p.vy * dt;
    p.onGround = false;
    p.standingPlatform = null;

    const vertBox = { x: p.x + 3, y: p.y, w: p.w - 6, h: p.h };
    for (const s of solids) {
      if (rectsOverlap(vertBox, s)) {
        if (p.vy >= 0) {
          p.y = s.y - p.h;
          vertBox.y = p.y;
          if (s.kind === "platform" && s.ref.type === "cloud" && p.vy > 180) {
            // ☁️ マリオ風の跳ねる雲リフト！
            p.vy = -520;
            p.onGround = false;
            p.jumpsLeft = 1;
            s.ref.bounce = 1.0;
            window.soundManager.playCloudBounce();
            spawnParticles(p.x + p.w / 2, s.y, "#ffffff", 8, 150, 4);
          } else {
            p.vy = 0;
            p.onGround = true;
            if (s.kind === "platform") p.standingPlatform = s.ref;
            else if (s.kind === "falling" && s.ref.status === "idle") {
              s.ref.status = "shaking"; s.ref.timer = 0.65; window.soundManager.playBlockBump();
            }
          }
        } else if (p.vy < 0) {
          p.y = s.y + s.h; p.vy = 45; vertBox.y = p.y;
          if (s.kind === "block") hitBlockFromBelow(s.ref);
          else window.soundManager.playBlockBump();
        }
      }
    }

    if (!isOverPit(p.x, p.w) && prevBottom <= GROUND_Y + 14 && p.y + p.h >= GROUND_Y && p.vy >= 0) {
      p.y = GROUND_Y - p.h; p.vy = 0; p.onGround = true;
      if (!isOverPit(p.x - 24, p.w + 48)) { p.lastSafeX = p.x; p.lastSafeY = GROUND_Y - p.h; }
    }

    if (wasHipDropping && p.onGround) {
      p.hipDropping = false;
      window.soundManager.playHipDropImpact();
      addShake(9, 0.24); triggerHitstop(0.04);
      spawnParticles(p.x + p.w / 2, p.y + p.h, "#ffd447", 18, 280, 4.5);
      const blast = { x: p.x - 75, y: p.y - 20, w: p.w + 150, h: p.h + 26 };
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        const e = state.enemies[i];
        if (e.kind !== "fire" && rectsOverlap(blast, e)) {
          addCombo(1); addSuperGauge(10); SAVE.recordEnemyDefeat(); SAVE.unlockAchievement("hip_drop");
          addScore(320, e.x + e.w / 2, e.y, "#38ef7d");
          window.soundManager.playEnemyDefeat();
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
        window.soundManager.playSpring();
        spawnParticles(sp.x + sp.w / 2, sp.y, "#ffd447", 10, 190, 4);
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
        const fx = cx + Math.cos(fb.angle) * (k * 26);
        const fy = cy + Math.sin(fb.angle) * (k * 26);
        if (rectsOverlap(p, { x: fx - 9, y: fy - 9, w: 18, h: 18 })) {
          damagePlayer(1, fx, "要塞の回転ファイアバーに焼かれてしまった！");
          break;
        }
      }
    }

    if (p.y > VIEW_H + 35) {
      const isLava = state.stage.theme === "castle";
      p.hp = Math.max(0, p.hp - diff.pitDamage);
      p.hipDropping = false;
      p.hasSkateboard = false;
      addShake(9, 0.25);
      window.soundManager.playPlayerDamage();
      if (p.hp <= 0) {
        triggerGameOver(isLava ? "要塞の燃えるネオン溶岩に落ちてしまった！" : "谷間へ落下してしまった！");
        return;
      }
      p.x = p.lastSafeX; p.y = p.lastSafeY - 30; p.vx = 0; p.vy = -260; p.invulnTimer = 1.6;
      spawnFloatingText(p.x + p.w / 2, p.y, isLava ? "アチチ！復帰" : "復帰！", "#ff7a3e");
    }

    for (const cpX of state.stage.checkpoints || []) {
      if (!state.reachedCheckpoints.has(cpX) && p.x >= cpX) {
        state.reachedCheckpoints.add(cpX);
        state.activeCheckpointX = cpX;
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
        const ang = Math.random() * Math.PI * 2;
        const rad = 28 + Math.random() * 14;
        state.particles.push({
          x: p.x + p.w / 2 + Math.cos(ang) * rad, y: p.y + p.h / 2 + Math.sin(ang) * rad,
          vx: -Math.cos(ang) * 90, vy: -Math.sin(ang) * 90, size: 3.5,
          color: p.chargeTime >= chargeNeeded ? "#ffd447" : "#38e8ff", life: 0.22, maxLife: 0.22, gravity: 0,
        });
      }
      if (p.chargeTime >= chargeNeeded && !p.chargeReadyPlayed) {
        p.chargeReadyPlayed = true;
        window.soundManager.playChargeReady();
      }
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
    if (bl.reward === "coin") {
      window.soundManager.playCoin();
      collectCoin(bl.x + 19, bl.y - 10, 3);
      spawnParticles(bl.x + 19, bl.y, "#ffd447", 10, 180, 4);
    } else if (bl.reward === "heart") {
      window.soundManager.playPowerup();
      state.items.push({ x: bl.x + 6, y: bl.y - 34, w: 26, h: 26, kind: "heart", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, "❤ ハート出現!", "#ff5fa2");
    } else if (bl.reward === "star") {
      window.soundManager.playPowerup();
      state.items.push({ x: bl.x + 6, y: bl.y - 36, w: 28, h: 28, kind: "star", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, "⭐ 無敵スター!", "#ffd447");
    } else if (bl.reward === "skateboard") {
      window.soundManager.playSkateboard();
      state.items.push({ x: bl.x + 2, y: bl.y - 34, w: 34, h: 24, kind: "skateboard", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, "🛹 スケートボード!", "#38ef7d");
    } else if (bl.reward === "weapon_spread") {
      window.soundManager.playPowerup();
      state.items.push({ x: bl.x + 5, y: bl.y - 36, w: 28, h: 28, kind: "weapon_spread", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, "🔱 3WAY砲出現!", "#ffd447");
    } else if (bl.reward === "weapon_laser") {
      window.soundManager.playPowerup();
      state.items.push({ x: bl.x + 5, y: bl.y - 36, w: 28, h: 28, kind: "weapon_laser", bob: 0 });
      spawnFloatingText(bl.x + 19, bl.y - 16, "⚡ 貫通レーザー出現!", "#d47bff");
    }
  }

  function collectCoin(x, y, count = 1) {
    const diff = getDiff();
    state.coins += count;
    state.coinsTowardHeal += count;
    SAVE.addWalletCoins(count);
    addSuperGauge(count * 1.6);
    addScore(100 * count);
    if (state.coinsTowardHeal >= diff.coinsForHeal) {
      state.coinsTowardHeal -= diff.coinsForHeal;
      if (state.player.hp < state.player.maxHp) {
        state.player.hp++;
        window.soundManager.playHeal();
        spawnFloatingText(x, y - 16, "コイン回復 HP+1!", "#38ef7d");
      }
    }
  }

  function damagePlayer(amount, sourceX, reason) {
    const p = state.player;
    if (!p || p.invulnTimer > 0 || p.starTimer > 0 || state.superBeamTimer > 0) return;
    if (state.boss && state.boss.defeated && !state.midBossCleared) return;

    // 🛹 高橋名人の冒険島オマージュ：スケボー搭乗中は1回身代わりになってノーダメージ！
    if (p.hasSkateboard) {
      p.hasSkateboard = false;
      p.invulnTimer = 1.4;
      p.vy = -340;
      p.vx = p.x + p.w / 2 < sourceX ? -220 : 220;
      addShake(6, 0.2);
      window.soundManager.playShieldClang();
      spawnParticles(p.x + p.w / 2, p.y + p.h, "#38ef7d", 16, 260, 4.5);
      spawnFloatingText(p.x + p.w / 2, p.y - 12, "🛹 スケボーガード！", "#38ef7d");
      return;
    }

    p.hp = Math.max(0, p.hp - amount);
    p.invulnTimer = 1.25;
    p.hipDropping = false;
    p.vy = -310;
    p.vx = p.x + p.w / 2 < sourceX ? -240 : 240;
    state.combo = 0;

    addShake(8, 0.25);
    triggerFlash("#ff3e7f", 0.14);
    window.soundManager.playPlayerDamage();
    spawnParticles(p.x + p.w / 2, p.y + p.h / 2, "#ff3e7f", 14, 240, 4.5);
    spawnFloatingText(p.x + p.w / 2, p.y - 8, `-${amount}`, "#ff598c");

    if (p.hp <= 0) triggerGameOver(reason);
  }

  function activateBridgeSwitch() {
    const b = state.boss;
    state.bridgeCollapsed = true;
    state.bossClearBySwitch = true;
    state.enemyBullets = [];
    b.defeated = true; b.fallingToLava = true; b.vx = 0; b.vy = -120;
    state.bossDefeatTimer = 2.4;

    SAVE.recordBossDefeat();
    addScore(4000, b.x + b.w / 2, b.y, "#ffd447");
    setBossSpeech("うわあああ！！橋がぁぁ！！おぼえてろよぉ〜！！", 2.4);
    addShake(15, 0.75); triggerFlash("#ffd447", 0.26); triggerHitstop(0.08);
    window.soundManager.playBridgeCollapse();
    spawnParticles(state.stage.bossArena.switchX, GROUND_Y - 12, "#ff477e", 26, 280, 5);
  }

  function updateCamera(dt) {
    if (state.arenaLocked && state.stage.bossArena) {
      state.cameraX += (state.stage.bossArena.startX - state.cameraX) * Math.min(1, dt * 8);
    } else {
      const target = clamp(state.player.x - VIEW_W * 0.34, 0, Math.max(0, state.stage.worldWidth - VIEW_W));
      state.cameraX += (target - state.cameraX) * Math.min(1, dt * 7);
    }
  }

  function updateCoinsAndItems(dt) {
    const p = state.player;
    const magnetRange = SAVE.getUpgradeLevel("magnet") * 62;

    for (const c of state.coinsList) {
      if (c.collected) continue;
      c.phase += dt * 5;
      if (magnetRange > 0) {
        const dx = p.x + p.w / 2 - (c.x + 11), dy = p.y + p.h / 2 - (c.y + 11);
        const dist = Math.hypot(dx, dy);
        if (dist < magnetRange && dist > 1) { c.x += (dx / dist) * 320 * dt; c.y += (dy / dist) * 320 * dt; }
      }
      if (rectsOverlap(p, c)) {
        c.collected = true;
        window.soundManager.playCoin();
        collectCoin(c.x + 11, c.y);
        spawnParticles(c.x + 11, c.y + 11, "#ffd447", 5, 130, 3);
      }
    }

    // 🍎 冒険島風フルーツアイテム
    for (const f of state.fruitsList) {
      if (f.collected) continue;
      f.phase += dt * 4.2;
      if (magnetRange > 0) {
        const dx = p.x + p.w / 2 - (f.x + 14), dy = p.y + p.h / 2 - (f.y + 14);
        const dist = Math.hypot(dx, dy);
        if (dist < magnetRange && dist > 1) { f.x += (dx / dist) * 280 * dt; f.y += (dy / dist) * 280 * dt; }
      }
      if (rectsOverlap(p, f)) {
        f.collected = true;
        state.fruitsEaten++;
        addCombo(1);
        addSuperGauge(8);
        addScore(250, f.x + 14, f.y - 8, "#38ef7d");
        window.soundManager.playFruit();
        spawnParticles(f.x + 14, f.y + 14, "#38ef7d", 10, 170, 3.5);
        if (state.fruitsEaten % 4 === 0 && p.hp < p.maxHp) {
          p.hp++;
          window.soundManager.playHeal();
          spawnFloatingText(f.x + 14, f.y - 24, "🍎 フルーツ回復 HP+1!", "#38ef7d");
        }
      }
    }

    for (const m of state.medalsList) {
      if (m.collected) continue;
      m.phase += dt * 3.8;
      if (rectsOverlap(p, m)) {
        m.collected = true;
        const isNew = SAVE.collectMedal(state.stageNum, m.index);
        SAVE.addWalletCoins(15);
        addCombo(2); addSuperGauge(25);
        addScore(1500, m.x + 17, m.y - 10, "#ffd447");
        window.soundManager.playMedal();
        triggerFlash("#ffd447", 0.14);
        spawnParticles(m.x + 17, m.y + 17, "#ffd447", 24, 280, 5);
        spawnFloatingText(m.x + 17, m.y - 26, isNew ? "🏅 隠しメダル発見! +15🪙" : "🏅 MEDAL BONUS!", "#ffd447");
      }
    }

    for (let i = state.items.length - 1; i >= 0; i--) {
      const it = state.items[i];
      it.bob += dt * 4.5;
      if (rectsOverlap(p, it)) {
        if (it.kind === "heart") {
          const healed = p.hp < p.maxHp;
          p.hp = Math.min(p.maxHp, p.hp + 2);
          addScore(250);
          window.soundManager.playHeal();
          spawnParticles(it.x + 13, it.y + 13, "#ff5fa2", 14, 200, 4);
          spawnFloatingText(it.x + 13, it.y - 6, healed ? "HP回復!" : "+250", "#ff77b7");
        } else if (it.kind === "star") {
          p.starTimer = 8.0; addScore(500);
          window.soundManager.playPowerup();
          window.soundManager.startBgm("star");
          spawnParticles(it.x + 14, it.y + 14, "#ffd447", 20, 260, 5);
          spawnFloatingText(it.x + 14, it.y - 10, "⭐ 無敵モード!!", "#ffd447");
        } else if (it.kind === "skateboard") {
          p.hasSkateboard = true;
          addScore(400);
          SAVE.unlockAchievement("skateboard");
          window.soundManager.playSkateboard();
          spawnParticles(it.x + 17, it.y + 12, "#38ef7d", 18, 240, 4.5);
          spawnFloatingText(it.x + 17, it.y - 12, "🛹 スケボー搭乗！スピードUP！", "#38ef7d");
        } else if (it.kind === "weapon_spread") {
          unlockWeapon("spread");
        } else if (it.kind === "weapon_laser") {
          unlockWeapon("laser");
        }
        state.items.splice(i, 1);
      }
    }
  }

  function updateEnemies(dt) {
    const p = state.player;
    const diff = getDiff();

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      e.animTime += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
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
            state.enemyBullets.push({
              x: e.x + (e.facing > 0 ? e.w : -10), y: e.y + 20, w: 11, h: 11,
              vx: e.facing * 270 * diff.bulletSpeedMul, vy: 0, gravity: 0, color: "#ff9b42", life: 2.2,
            });
          }
        }
      } else if (e.kind === "shield") {
        if (e.shellMode) {
          e.x += e.shellSpeed * dt;
          for (let j = state.enemies.length - 1; j >= 0; j--) {
            if (j === i) continue;
            const other = state.enemies[j];
            if (other.kind !== "fire" && rectsOverlap(e, other)) {
              addCombo(1); addSuperGauge(8); SAVE.recordEnemyDefeat();
              addScore(300, other.x + other.w / 2, other.y, "#38e8ff");
              window.soundManager.playEnemyDefeat();
              spawnParticles(other.x + other.w / 2, other.y + other.h / 2, "#ffd447", 14, 240, 4.5);
              state.enemies.splice(j, 1);
              if (j < i) i--;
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
        e.y = e.baseY + Math.sin(e.animTime * 3.1) * 26;
        e.facing = p.x < e.x ? -1 : 1;
        if (distX < 500) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.1 * diff.shootIntervalMul;
            const dx = p.x + p.w / 2 - (e.x + e.w / 2), dy = p.y + p.h / 2 - (e.y + e.h / 2);
            const len = Math.hypot(dx, dy) || 1;
            const spd = 250 * diff.bulletSpeedMul;
            state.enemyBullets.push({
              x: e.x + e.w / 2 - 5, y: e.y + e.h / 2 - 5, w: 11, h: 11,
              vx: (dx / len) * spd, vy: (dy / len) * spd, gravity: 0, color: "#ff477e", life: 2.5,
            });
          }
        }
      } else if (e.kind === "bomber") {
        e.facing = p.x < e.x ? -1 : 1;
        if (distX < 520) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.15 * diff.shootIntervalMul;
            state.enemyBullets.push({
              x: e.x + e.w / 2 - 7, y: e.y + 6, w: 15, h: 15,
              vx: e.facing * (190 + Math.random() * 80) * diff.bulletSpeedMul,
              vy: -430, gravity: 980, isBomb: true, color: "#ff5c38", life: 2.8,
            });
          }
        }
      } else if (e.kind === "fire") {
        const cycle = (e.animTime * 0.85 * diff.enemySpeedMul) % 2.6;
        e.y = cycle < 1.35 ? GROUND_Y + 48 - Math.sin((cycle / 1.35) * Math.PI) * 240 : GROUND_Y + 60;
      }

      if (!rectsOverlap(p, e)) continue;

      if (p.starTimer > 0 && e.kind !== "fire") {
        addCombo(1); addSuperGauge(8); SAVE.recordEnemyDefeat();
        addScore(300, e.x + e.w / 2, e.y, "#ffd447");
        window.soundManager.playEnemyDefeat();
        spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ffd447", 16, 280, 5);
        state.enemies.splice(i, 1);
        continue;
      }

      const isStomp = e.kind !== "fire" && (p.hipDropping || (p.vy > 0 && p.y + p.h - e.y < 26));
      if (isStomp) {
        const wasDrop = p.hipDropping;
        p.vy = -480; p.hipDropping = false; p.jumpsLeft = 1; p.stompCombo++;
        addCombo(1); addSuperGauge(11); triggerHitstop(0.035);
        window.soundManager.playStomp();
        if (wasDrop) SAVE.unlockAchievement("hip_drop");

        if (e.kind === "shield" && !e.shellMode && !wasDrop) {
          e.shellMode = true; e.shellSpeed = (p.facing || 1) * 520; e.h = 30; e.y += 18;
          addScore(250, e.x + e.w / 2, e.y, "#38e8ff");
          spawnFloatingText(e.x + e.w / 2, e.y - 16, "SPIN SHOT!!", "#38e8ff");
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

  // =========================================================
  // ボスAI（ST3 / ST6 / ST9 / ST12 すべて「ちびっこギャング」本人！）
  // =========================================================
  function setBossSpeech(text, duration = 2.0) {
    if (!state.boss) return;
    state.boss.speechText = text;
    state.boss.speechTimer = duration;
  }

  function updateBoss(dt) {
    const b = state.boss;
    const p = state.player;
    const diff = getDiff();
    if (!b || !p || !b.active) return;

    b.animTime += dt;
    if (b.hitFlash > 0) b.hitFlash -= dt;
    if (b.muzzleFlash > 0) b.muzzleFlash -= dt;
    if (b.recoil > 0) b.recoil = Math.max(0, b.recoil - dt * 40);
    if (b.speechTimer > 0) b.speechTimer = Math.max(0, b.speechTimer - dt);

    if (b.defeated) {
      state.bossDefeatTimer -= dt;
      b.defeatSpin += dt * (b.fallingToLava ? 6 : 11);
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 680 * dt;
      if (Math.random() < 0.45) spawnParticles(b.x + Math.random() * b.w, b.y + Math.random() * b.h, "#ffd447", 6, 240, 5);
      if (state.bossDefeatTimer <= 0) {
        if (state.stage.bossArena && state.stage.bossArena.isMidBoss) {
          b.active = false;
          state.arenaLocked = false;
          state.midBossCleared = true;
          state.items.push({ x: b.x + 40, y: GROUND_Y - 40, w: 26, h: 26, kind: "heart", bob: 0 });
          window.soundManager.startBgm(state.stage.bgm);
          spawnFloatingText(p.x + p.w / 2, p.y - 28, "🏁 ボス撃退！右のゴールポールへ進め！", "#38ef7d");
        } else {
          triggerFinalClear();
        }
      }
      return;
    }

    if (b.transformTimer > 0) {
      b.transformTimer -= dt; b.vx = 0;
      if (Math.random() < 0.6) spawnParticles(b.x + Math.random() * b.w, b.y + Math.random() * b.h, "#ffd447", 4, 260, 5);
      return;
    }

    if (b.profile.hasBridgeSwitch && state.stage.bossArena.switchX && !state.switchUnlocked && b.hp <= b.maxHp * diff.switchUnlockRatio) {
      state.switchUnlocked = true;
      window.soundManager.playPowerup();
      spawnFloatingText(state.stage.bossArena.switchX - 40, GROUND_Y - 60, "⚡ スイッチ解放！橋を落とせ！", "#38ef7d");
    }

    if (!b.enraged && b.hp <= b.maxHp * 0.5) {
      b.enraged = true;
      b.name = b.profile.enragedName;
      if (b.profile.enragedSpriteKey !== b.spriteKey) {
        b.spriteKey = b.profile.enragedSpriteKey;
        b.transformed = true;
        b.transformTimer = 0.85;
        b.w = 142; b.h = 148;
        b.y = Math.min(b.y, GROUND_Y - b.h);
        window.soundManager.playBossTransform();
        triggerFlash("#ff3e7f", 0.32); triggerHitstop(0.06);
      } else {
        window.soundManager.playBossAngry();
      }
      addShake(12, 0.5);
      setBossSpeech(b.profile.angrySpeech, 2.6);
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, "#ffd447", 34, 340, 6);
    }

    const speedMul = diff.bossSpeedMul * (b.enraged ? 1.22 : 1.0);
    const arena = state.stage.bossArena;

    if (b.aiState === "intro") {
      b.x += b.vx * dt; b.vy += GRAVITY * dt; b.y += b.vy * dt;
      if (b.y + b.h >= GROUND_Y) {
        b.y = GROUND_Y - b.h; b.vy = 0;
        if (!b.onGround) {
          b.onGround = true; b.vx = 0;
          addShake(10, 0.35);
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
        b.vx *= 0.85;
        b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1;
        b.stateTimer -= dt;
        if (b.stateTimer <= 0) {
          const next = chooseNextPattern();
          if (next === "shotgun_blast") {
            b.aiState = "shotgun_blast"; b.shotsLeft = b.enraged ? 3 : 2; b.shotInterval = 0.25 / diff.bossSpeedMul;
            if (Math.random() < 0.6) setBossSpeech("散弾ショットガンをくらえ！", 1.5);
          } else if (next === "rocket_barrage") {
            b.aiState = "rocket_barrage"; b.shotsLeft = b.enraged ? 3 : 2; b.shotInterval = 0.35 / diff.bossSpeedMul;
            if (Math.random() < 0.6) setBossSpeech("バズーカ直撃だぜ！！", 1.5);
          } else if (next === "homing_missile") {
            b.aiState = "homing_missile"; b.shotsLeft = b.enraged ? 2 : 1; b.shotInterval = 0.4;
            setBossSpeech("誘導ミサイル発射！！", 1.6);
          } else if (next === "laser_charge") {
            b.aiState = "laser_charge"; b.stateTimer = 0.68;
            b.laserY = clamp(p.y + p.h / 2, 240, GROUND_Y - 32);
            b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1;
            window.soundManager.playLaserWarn();
            setBossSpeech("皇帝極太レーザー！消し飛べェ！！", 1.8);
          } else if (next === "quake_slam") {
            b.aiState = "quake_slam"; b.vy = -760; b.vx = b.facing * 240 * speedMul; b.onGround = false;
            window.soundManager.playJump();
            setBossSpeech("衝撃波ダイブだ！！", 1.5);
          } else if (next === "shoot_burst") {
            b.aiState = "shoot_burst"; b.shotsLeft = b.enraged ? 7 : 4; b.shotInterval = 0.22 / diff.bossSpeedMul;
            if (Math.random() < 0.5) setBossSpeech(b.transformed ? "ガトリングの雨だぁ！！" : "くらえ！マシンガンだ！", 1.5);
          } else if (next === "dash_prep") {
            b.aiState = "dash_prep"; b.stateTimer = (b.enraged ? 0.45 : 0.6) / diff.bossSpeedMul;
            b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1;
            setBossSpeech("どけえええ！！", 1.4);
          } else if (next === "jump_spray") {
            b.aiState = "jump_spray"; b.vy = -720; b.vx = b.facing * 220 * speedMul; b.onGround = false; b.shotsLeft = 1;
            window.soundManager.playJump();
            setBossSpeech("上からハチの巣だぜ！", 1.5);
          } else {
            b.aiState = "reposition"; b.stateTimer = 0.65;
            const center = arena.startX + VIEW_W * 0.52 - b.w / 2;
            b.vx = (b.x < center ? 1 : -1) * 200 * speedMul;
          }
        }
        break;
      }
      case "shotgun_blast": {
        b.vx *= 0.8; b.facing = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; b.shotInterval -= dt;
        if (b.shotInterval <= 0 && b.shotsLeft > 0) {
          b.shotsLeft--; b.shotInterval = (b.enraged ? 0.42 : 0.55) / diff.bossSpeedMul; b.muzzleFlash = 0.1; b.recoil = 11;
          window.soundManager.playShotgun(); addShake(4, 0.1);
          const gunX = b.facing < 0 ? b.x + 8 : b.x + b.w - 14, gunY = b.y + 52;
          const pellets = b.enraged ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.25, -0.08, 0.08, 0.25];
          pellets.forEach((ang) => {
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
          b.shotsLeft--; b.shotInterval = 0.55; b.muzzleFlash = 0.12; b.recoil = 10;
          window.soundManager.playRocket();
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
        if (b.stateTimer <= 0) {
          b.aiState = "dash_run"; b.stateTimer = 0.85; b.vx = b.facing * 560 * speedMul;
          window.soundManager.playBossDash(); addShake(5, 0.16);
        }
        break;
      }
      case "dash_run": {
        b.stateTimer -= dt;
        const hitL = b.x <= arena.bridgeStartX + 10 && b.vx < 0;
        const hitR = b.x + b.w >= arena.bridgeEndX - 10 && b.vx > 0;
        if (hitL || hitR || b.stateTimer <= 0) { b.vx = 0; b.aiState = "idle"; b.stateTimer = (b.enraged ? 0.48 : 0.75) / diff.bossSpeedMul; }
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
          const offsets = b.enraged ? [-0.38, -0.19, 0, 0.19, 0.38] : [-0.26, 0, 0.26];
          offsets.forEach((off) => {
            const ang = baseAngle + off, spd = 330 * diff.bulletSpeedMul;
            state.enemyBullets.push({
              x: gunX - 6, y: gunY - 6, w: 14, h: 14, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
              gravity: b.profileId === "rooftop" ? 280 : 0, isBomb: b.profileId === "rooftop", color: "#ff5c38", life: 2.6,
            });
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
    if (b.y + b.h >= GROUND_Y) { b.y = GROUND_Y - b.h; b.vy = 0; b.onGround = true; }
    else b.onGround = false;

    const bossHitbox = { x: b.x + 22, y: b.y + 18, w: b.w - 44, h: b.h - 24 };
    if (rectsOverlap(p, bossHitbox)) {
      if (p.hipDropping || (p.vy > 0 && p.y + p.h - bossHitbox.y < 30)) {
        const dmg = p.hipDropping ? 6 : 4;
        p.vy = -550; p.hipDropping = false; p.jumpsLeft = 1;
        addCombo(2); addSuperGauge(14); triggerHitstop(0.045);
        window.soundManager.playStomp();
        damageBoss(dmg, p.x + p.w / 2, b.y + 18, true);
        spawnFloatingText(b.x + b.w / 2, b.y - 12, dmg >= 6 ? "METEOR STOMP -6!" : "STOMP -4!", "#38ef7d");
      } else {
        damagePlayer(1, b.x + b.w / 2, `${b.name}の強烈な体当たりを受けてしまった！`);
      }
    }
  }

  function damageBoss(amount, hitX, hitY, heavy = false) {
    const b = state.boss;
    if (!b || !b.active || b.defeated || b.aiState === "intro" || b.transformTimer > 0) return;

    b.hp = Math.max(0, b.hp - amount);
    b.hitFlash = 0.1;
    addSuperGauge(amount * 2.1);
    addScore(55 * amount);
    window.soundManager.playHit();
    if (heavy) triggerHitstop(0.03);
    spawnParticles(hitX, hitY, heavy ? "#ffd447" : "#38e8ff", heavy ? 12 : 6, 200, 4);

    if (b.hp <= 0) {
      b.defeated = true;
      state.bossDefeatTimer = state.stage.bossArena && state.stage.bossArena.isMidBoss ? 1.8 : 2.2;
      state.enemyBullets = [];
      SAVE.recordBossDefeat();
      SAVE.addWalletCoins(20);
      addScore(3500);
      b.vx = b.facing * -180; b.vy = -420;
      setBossSpeech(b.profile.defeatSpeech, 2.2);
      addShake(14, 0.6); triggerFlash("#ffd447", 0.25); triggerHitstop(0.08);
      window.soundManager.playEnemyDefeat();
      spawnParticles(b.x + b.w / 2, b.y + b.h / 2, "#ffd447", 38, 360, 6);
    }
  }

  function updateBullets(dt) {
    const p = state.player;
    const b = state.boss;
    const solids = getSolidRects();

    for (let i = state.playerBullets.length - 1; i >= 0; i--) {
      const bl = state.playerBullets[i];
      bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.life -= dt;
      let remove = bl.life <= 0 || bl.x < state.cameraX - 50 || bl.x > state.cameraX + VIEW_W + 50;

      if (!remove && !bl.pierce) {
        for (const s of solids) {
          if (rectsOverlap(bl, s)) { remove = true; spawnParticles(bl.x, bl.y, bl.color || "#38e8ff", 3, 120, 2.5); break; }
        }
      }

      // 転がる大岩を撃破
      if (!remove) {
        for (let k = state.boulders.length - 1; k >= 0; k--) {
          const bo = state.boulders[k];
          if (rectsOverlap(bl, bo)) {
            if (!bl.pierce) remove = true;
            bo.hp -= bl.damage || 1;
            spawnParticles(bl.x, bl.y, "#d9c2a3", 6, 170, 3.5);
            if (bo.hp <= 0) {
              addCombo(1); addSuperGauge(10);
              addScore(400, bo.x + 21, bo.y, "#ffd447");
              window.soundManager.playBoulderSmash();
              spawnParticles(bo.x + 21, bo.y + 21, "#c4a484", 16, 260, 5);
              state.boulders.splice(k, 1);
            } else {
              window.soundManager.playHit();
            }
            if (remove) break;
          }
        }
      }

      // 土管パックンへの命中
      if (!remove) {
        for (const pipe of state.pipes) {
          if (!pipe.plantAlive || pipe.plantOffset < 12) continue;
          const plantRect = { x: pipe.x + 8, y: GROUND_Y - pipe.h - pipe.plantOffset + 4, w: pipe.w - 16, h: pipe.plantOffset };
          if (rectsOverlap(bl, plantRect)) {
            if (!bl.pierce) remove = true;
            pipe.plantAlive = false;
            addCombo(1); addSuperGauge(8); SAVE.recordEnemyDefeat();
            addScore(250, pipe.x + pipe.w / 2, plantRect.y, "#38ef7d");
            window.soundManager.playEnemyDefeat();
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
              window.soundManager.playShieldClang();
              spawnParticles(bl.x, bl.y, "#ffffff", 6, 170, 3);
              spawnFloatingText(e.x + e.w / 2, e.y - 8, "GUARD!", "#9eb0d6");
              break;
            }
            e.hp -= bl.damage || 1; e.hitFlash = 0.12;
            spawnParticles(bl.x, bl.y, bl.color || "#38e8ff", bl.isCharge ? 12 : 5, 180, 3.5);
            if (e.hp <= 0) {
              addCombo(1); addSuperGauge(7); SAVE.recordEnemyDefeat();
              addScore(e.kind === "bomber" ? 300 : e.kind === "drone" ? 250 : 150, e.x + e.w / 2, e.y);
              window.soundManager.playEnemyDefeat();
              spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ff9b42", 15, 240, 4.5);
              if (Math.random() < 0.25 && p.hp < p.maxHp) {
                state.items.push({ x: e.x + 8, y: Math.min(e.y, GROUND_Y - 34), w: 26, h: 26, kind: "heart", bob: 0 });
              }
              state.enemies.splice(j, 1);
            } else {
              window.soundManager.playHit();
            }
            if (remove) break;
          }
        }
      }

      if (!remove && b && b.active && !b.defeated && b.aiState !== "intro") {
        const bossBox = { x: b.x + 16, y: b.y + 12, w: b.w - 32, h: b.h - 16 };
        if (rectsOverlap(bl, bossBox)) {
          remove = true;
          damageBoss(bl.damage || 1, bl.x, bl.y, !!bl.isCharge);
          if (bl.isCharge) spawnFloatingText(bl.x, bl.y - 16, `CHARGE -${bl.damage}!`, "#ffd447");
        }
      }

      if (remove) state.playerBullets.splice(i, 1);
    }

    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const eb = state.enemyBullets[i];
      if (eb.homing) {
        const dx = p.x + p.w / 2 - (eb.x + eb.w / 2), dy = p.y + p.h / 2 - (eb.y + eb.h / 2);
        const len = Math.hypot(dx, dy) || 1;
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
        if ((eb.isBomb || eb.isRocket) && eb.y >= GROUND_Y - 12) {
          window.soundManager.playExplosion();
          spawnParticles(eb.x, GROUND_Y, "#ff7a3e", 14, 220, 4.5);
        }
        state.enemyBullets.splice(i, 1);
        continue;
      }

      if (rectsOverlap(eb, p)) {
        state.enemyBullets.splice(i, 1);
        if (eb.isRocket) { window.soundManager.playExplosion(); spawnParticles(eb.x, eb.y, "#ff7a3e", 16, 240, 5); }
        damagePlayer(1, eb.x, eb.isRocket ? "バズーカの爆風を受けてしまった！" : eb.isBomb ? "爆弾を受けてしまった！" : "敵の銃撃を浴びてしまった！");
      }
    }
  }

  function updateShockwaves(dt) {
    const p = state.player;
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.x += sw.vx * dt; sw.life -= dt;
      if (sw.life <= 0) { state.shockwaves.splice(i, 1); continue; }
      if (!sw.friendly && rectsOverlap(p, { x: sw.x - 16, y: sw.y - 24, w: 32, h: 28 })) {
        damagePlayer(1, sw.x, "ちびっこギャングの衝撃波に吹き飛ばされた！");
      }
    }
  }

  function updateEffects(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.gravity * dt; pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= 42 * dt; ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
    for (let i = state.afterimages.length - 1; i >= 0; i--) {
      const af = state.afterimages[i];
      af.life -= dt;
      if (af.life <= 0) state.afterimages.splice(i, 1);
    }
  }

  // =========================================================
  // 描画処理（4ワールド専用背景 ＋ マリオ＆冒険島ギミック ＋ 統一3Dキャラ）
  // =========================================================
  function render() {
    ctx.save();
    if (state.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 2 * state.shakePower, (Math.random() - 0.5) * 2 * state.shakePower);
    }

    drawBackground();

    ctx.save();
    ctx.translate(-Math.floor(state.cameraX), 0);

    drawGroundAndPits();
    drawIceZones();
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
      ctx.fillStyle = state.screenFlashColor;
      ctx.globalAlpha = clamp(state.screenFlash * 2.2, 0, 0.45);
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }

    if (state.mode !== "title" && state.mode !== "shop" && state.mode !== "records" && state.player) drawHUD();
    if (state.warningTimer > 0) drawWarningBanner();
    ctx.restore();
  }

  function drawTiledLayer(img, parallax, destY, destH) {
    const scale = destH / img.height;
    const drawW = Math.max(1, Math.round(img.width * scale));
    const offset = ((state.cameraX * parallax) % drawW + drawW) % drawW;
    for (let x = -offset; x < VIEW_W; x += drawW) {
      ctx.drawImage(img, Math.floor(x), destY, drawW + 1, destH);
    }
  }

  // 4ワールド別リッチ背景（冒険島南国 / マリオ青空屋上 / 氷の洞窟 / 火山要塞）
  function drawBackground() {
    const theme = state.stage ? state.stage.theme : "jungle";
    const t = performance.now() / 1000;

    if (theme === "jungle") {
      // 🌴 WORLD 1: 高橋名人の冒険島×ネオン海岸（夕焼け南国＋ヤシの木＋海）
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#143875");
      sky.addColorStop(0.55, "#2296b8");
      sky.addColorStop(1, "#ff9d5c");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

      // 大きな南国太陽
      const sunGrad = ctx.createRadialGradient(730, 128, 12, 730, 128, 95);
      sunGrad.addColorStop(0, "#fff8cf");
      sunGrad.addColorStop(0.45, "rgba(255, 212, 71, 0.85)");
      sunGrad.addColorStop(1, "rgba(255, 130, 60, 0)");
      ctx.fillStyle = sunGrad;
      ctx.beginPath(); ctx.arc(730, 128, 95, 0, Math.PI * 2); ctx.fill();

      // 遠景の南国山脈（パララックス）
      const mOff = (state.cameraX * 0.14) % 480;
      ctx.fillStyle = "#195c6e";
      for (let x = -mOff - 240; x < VIEW_W + 240; x += 240) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND_Y - 56);
        ctx.quadraticCurveTo(x + 120, GROUND_Y - 210, x + 240, GROUND_Y - 56);
        ctx.fill();
      }

      // キラキラ南国の海
      const seaGrad = ctx.createLinearGradient(0, GROUND_Y - 62, 0, GROUND_Y);
      seaGrad.addColorStop(0, "#178ca8");
      seaGrad.addColorStop(1, "#0d4d6e");
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, GROUND_Y - 62, VIEW_W, 62);
      ctx.fillStyle = "rgba(255, 240, 175, 0.32)";
      for (let i = 0; i < 16; i++) {
        const wx = ((i * 84 - state.cameraX * 0.25 + Math.sin(t * 2 + i) * 10) % (VIEW_W + 80) + VIEW_W + 80) % (VIEW_W + 80) - 40;
        ctx.fillRect(wx, GROUND_Y - 52 + (i % 3) * 16, 44, 3);
      }

      // 中景のヤシの木＆南国トーテムポール
      const pOff = (state.cameraX * 0.36) % 320;
      for (let x = -pOff - 80; x < VIEW_W + 160; x += 320) {
        // 幹
        ctx.strokeStyle = "#6e4226";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(x + 40, GROUND_Y);
        ctx.quadraticCurveTo(x + 25, GROUND_Y - 95, x + 52, GROUND_Y - 172);
        ctx.stroke();
        // ヤシの葉
        const sway = Math.sin(t * 2 + x * 0.02) * 5;
        ctx.fillStyle = "#1e8f4e";
        for (let a = -2; a <= 2; a++) {
          ctx.beginPath();
          ctx.ellipse(x + 52 + a * 26, GROUND_Y - 172 + Math.abs(a) * 9 + sway, 32, 10, a * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        // トーテムシルエット
        ctx.fillStyle = "#523222";
        ctx.fillRect(x + 195, GROUND_Y - 82, 26, 82);
        ctx.fillStyle = "#ffd447";
        ctx.fillRect(x + 200, GROUND_Y - 68, 5, 5);
        ctx.fillRect(x + 211, GROUND_Y - 68, 5, 5);
      }
      return;
    }

    if (theme === "sky") {
      // ☁️ WORLD 2: マリオ風青空アスレチック＆高層ビル屋上
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#1c67c9");
      sky.addColorStop(0.65, "#4fb8ff");
      sky.addColorStop(1, "#ffe0b2");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

      // ふわふわ流れるマリオ風雲
      const cOff = (state.cameraX * 0.16 + t * 14) % 340;
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      for (let x = -cOff - 120; x < VIEW_W + 160; x += 340) {
        const cy = 78 + (Math.abs(Math.floor(x / 340)) % 2) * 52;
        ctx.beginPath();
        ctx.arc(x, cy, 24, 0, Math.PI * 2);
        ctx.arc(x + 24, cy - 12, 30, 0, Math.PI * 2);
        ctx.arc(x + 54, cy, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      const bgRoof = getBlenderImg("bgRooftopMid");
      if (bgRoof) {
        ctx.save(); ctx.globalAlpha = 0.72;
        drawTiledLayer(bgRoof, 0.34, 48, GROUND_Y + 6);
        ctx.restore();
      }
      return;
    }

    if (theme === "ice") {
      // ❄️ WORLD 3: 冒険島＆マリオ風・氷の洞窟＆オーロラ遺跡
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#08142b");
      sky.addColorStop(0.5, "#123866");
      sky.addColorStop(1, "#2a6f9c");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

      // オーロラの揺らぎ
      ctx.save();
      const aur = ctx.createLinearGradient(0, 30, VIEW_W, 180);
      aur.addColorStop(0, "rgba(56, 239, 180, 0.08)");
      aur.addColorStop(0.5, "rgba(56, 232, 255, 0.25)");
      aur.addColorStop(1, "rgba(180, 110, 255, 0.14)");
      ctx.fillStyle = aur;
      ctx.beginPath();
      ctx.moveTo(0, 95);
      for (let x = 0; x <= VIEW_W; x += 48) {
        ctx.lineTo(x, 95 + Math.sin(x * 0.012 + t * 1.4) * 28);
      }
      ctx.lineTo(VIEW_W, 200); ctx.lineTo(0, 200); ctx.closePath(); ctx.fill();
      ctx.restore();

      // 天井のつらら（氷柱）
      const icOff = (state.cameraX * 0.28) % 180;
      ctx.fillStyle = "rgba(185, 240, 255, 0.34)";
      for (let x = -icOff; x < VIEW_W + 180; x += 90) {
        const h = 44 + ((Math.abs(Math.round(x)) * 13) % 48);
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x + 28, 0); ctx.lineTo(x + 14, h); ctx.closePath(); ctx.fill();
      }

      // 古代クリスタル遺跡の柱
      const colOff = (state.cameraX * 0.4) % 260;
      for (let x = -colOff; x < VIEW_W + 260; x += 260) {
        ctx.fillStyle = "rgba(130, 215, 255, 0.16)";
        ctx.fillRect(x + 40, 120, 42, GROUND_Y - 120);
        ctx.fillStyle = "rgba(210, 248, 255, 0.28)";
        ctx.fillRect(x + 48, 120, 8, GROUND_Y - 120);
      }
      return;
    }

    // 🌋 WORLD 4: 灼熱火山＆ちびっこギャング要塞
    const bgCastleFar = getBlenderImg("bgCastleFar");
    if (bgCastleFar) {
      drawTiledLayer(bgCastleFar, 0.14, -10, GROUND_Y + 42);
      ctx.fillStyle = "rgba(48, 6, 14, 0.24)";
      ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#1c050c"); sky.addColorStop(1, "#7d2014");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
    }
    const bgCastleMid = getBlenderImg("bgCastleMid");
    if (bgCastleMid) drawTiledLayer(bgCastleMid, 0.38, 36, GROUND_Y + 14);
  }

  function drawAtmosphericLighting() {
    const theme = state.stage ? state.stage.theme : "jungle";
    ctx.save();
    const fog = ctx.createLinearGradient(0, GROUND_Y - 100, 0, GROUND_Y + 20);
    if (theme === "castle") { fog.addColorStop(0, "rgba(255,80,20,0)"); fog.addColorStop(1, "rgba(255,68,28,0.16)"); }
    else if (theme === "ice") { fog.addColorStop(0, "rgba(140,235,255,0)"); fog.addColorStop(1, "rgba(140,235,255,0.14)"); }
    else if (theme === "sky") { fog.addColorStop(0, "rgba(255,255,255,0)"); fog.addColorStop(1, "rgba(255,235,190,0.12)"); }
    else { fog.addColorStop(0, "rgba(255,180,90,0)"); fog.addColorStop(1, "rgba(255,160,80,0.1)"); }
    ctx.fillStyle = fog;
    ctx.fillRect(0, GROUND_Y - 100, VIEW_W, 120);

    const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.7);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(4,6,14,0.28)");
    ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }

  function drawGroundAndPits() {
    const worldW = state.stage ? state.stage.worldWidth : VIEW_W;
    const theme = state.stage ? state.stage.theme : "jungle";
    const roadH = VIEW_H - GROUND_Y;
    const groundImg = getBlenderImg("groundTile");
    const pits = state.stage ? state.stage.pits : [];

    const sortedPits = [...pits].sort((a, b) => a.x1 - b.x1);
    const segments = [];
    let curX = 0;
    for (const pit of sortedPits) {
      if (pit.x1 > curX) segments.push({ x1: curX, x2: pit.x1 });
      curX = Math.max(curX, pit.x2);
    }
    if (curX < worldW) segments.push({ x1: curX, x2: worldW });

    for (const seg of segments) {
      if (seg.x2 < state.cameraX - 40 || seg.x1 > state.cameraX + VIEW_W + 40) continue;
      ctx.save();
      ctx.beginPath(); ctx.rect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH); ctx.clip();

      if (theme === "jungle") {
        // 南国ビーチ＆緑芝マリオ地面！
        ctx.fillStyle = "#8a5228";
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
        ctx.fillStyle = "#26b859";
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 16);
        ctx.fillStyle = "#5af07a";
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 5);
        // 土ブロック模様
        ctx.strokeStyle = "rgba(48, 24, 8, 0.35)";
        ctx.lineWidth = 2;
        for (let bx = Math.floor(seg.x1 / 48) * 48; bx < seg.x2; bx += 48) {
          ctx.strokeRect(bx, GROUND_Y + 18, 48, 28);
          ctx.strokeRect(bx + 24, GROUND_Y + 46, 48, 28);
        }
      } else if (theme === "ice") {
        ctx.fillStyle = "#1d4a75";
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
        ctx.fillStyle = "#9ae8ff";
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 14);
        ctx.fillStyle = "#e6fbff";
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, 4);
      } else if (groundImg) {
        const srcY = Math.floor(groundImg.height * 0.22);
        const srcH = Math.max(1, groundImg.height - srcY);
        const tileW = Math.round((groundImg.width / srcH) * roadH);
        const startTile = Math.floor(seg.x1 / tileW) * tileW;
        for (let x = startTile; x < seg.x2; x += tileW) {
          ctx.drawImage(groundImg, 0, srcY, groundImg.width, srcH, x, GROUND_Y, tileW + 1, roadH);
        }
        ctx.fillStyle = theme === "castle" ? "rgba(80, 12, 18, 0.42)" : "rgba(18, 24, 48, 0.22)";
        ctx.fillRect(seg.x1, GROUND_Y, seg.x2 - seg.x1, roadH);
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
        for (let x = pit.x1 + 8; x < pit.x2 - 8; x += 28) {
          ctx.beginPath(); ctx.arc(x, GROUND_Y + 22 + Math.sin(t * 5 + x * 0.05) * 4, 9, 0, Math.PI * 2); ctx.fill();
        }
      } else if (theme === "jungle") {
        ctx.fillStyle = "rgba(8, 52, 82, 0.9)";
        ctx.fillRect(pit.x1, GROUND_Y + 18, pit.x2 - pit.x1, roadH);
      } else {
        ctx.fillStyle = "rgba(4, 6, 15, 0.88)";
        ctx.fillRect(pit.x1, GROUND_Y, pit.x2 - pit.x1, roadH);
      }
    }

    // ST12 つり橋＆スイッチ
    const arena = state.stage && state.stage.bossArena;
    if (arena && arena.switchX) {
      const bridgeImg = getBlenderImg("bridgePlank");
      const plankW = 36;
      const totalPlanks = Math.ceil((arena.bridgeEndX - arena.bridgeStartX) / plankW);
      for (let i = 0; i < totalPlanks; i++) {
        const px = arena.bridgeStartX + i * plankW;
        const collapsedOffset = state.bridgeCollapsed ? Math.max(0, state.bridgeCollapseProgress * totalPlanks - i) : 0;
        if (collapsedOffset > 2.2) continue;
        const dropY = collapsedOffset * collapsedOffset * 48;
        ctx.save();
        ctx.translate(px + plankW / 2, GROUND_Y + 8 + dropY);
        ctx.rotate(collapsedOffset * 0.45);
        if (bridgeImg) ctx.drawImage(bridgeImg, -plankW / 2 - 2, -10, plankW + 4, 20);
        else { ctx.fillStyle = "#4d2b24"; ctx.fillRect(-plankW / 2 + 1, -8, plankW - 2, 15); }
        ctx.restore();
      }
      const sx = arena.switchX;
      const swImg = state.switchUnlocked && !state.bridgeCollapsed ? getBlenderImg("propSwitchReady") : getBlenderImg("propSwitchLocked");
      ctx.save();
      if (swImg) {
        ctx.drawImage(swImg, sx - 26, GROUND_Y - 46, 52, 52);
        ctx.font = "900 12px sans-serif"; ctx.textAlign = "center";
        if (!state.bridgeCollapsed) {
          ctx.fillStyle = state.switchUnlocked ? "#ffd447" : "#9eb0d6";
          ctx.fillText(state.switchUnlocked ? "⚡ 踏んで落とせ!" : "🔒 HPを削れ", sx, GROUND_Y - 48);
        }
      }
      ctx.restore();
    }
  }

  // 🧊 ツルツル氷床ハイライト
  function drawIceZones() {
    if (!state.stage || !state.stage.iceZones) return;
    for (const iz of state.stage.iceZones) {
      if (iz.x2 < state.cameraX - 40 || iz.x1 > state.cameraX + VIEW_W + 40) continue;
      ctx.save();
      ctx.fillStyle = "rgba(180, 245, 255, 0.52)";
      ctx.fillRect(iz.x1, GROUND_Y - 3, iz.x2 - iz.x1, 9);
      ctx.fillStyle = "#ffffff";
      for (let x = iz.x1 + 12; x < iz.x2 - 20; x += 54) {
        ctx.fillRect(x, GROUND_Y - 2, 24, 3);
      }
      ctx.restore();
    }
  }

  // 🟢 マリオ風土管 ＆ 飛び出しギャングパックン
  function drawPipesAndPlants() {
    const plantImg = getCharSprite("enemyPlant");
    for (const pipe of state.pipes) {
      if (pipe.x + pipe.w < state.cameraX - 60 || pipe.x > state.cameraX + VIEW_W + 60) continue;
      const py = GROUND_Y - pipe.h;

      // 土管から飛び出す3Dギャングパックン
      if (pipe.plantAlive && pipe.plantOffset > 2) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(pipe.x - 16, py - 90, pipe.w + 32, 92);
        ctx.clip();
        const drawY = py - pipe.plantOffset - 4;
        if (plantImg) {
          ctx.drawImage(plantImg, pipe.x - 6, drawY, pipe.w + 12, pipe.w + 12);
        } else {
          ctx.fillStyle = "#e62e5c";
          ctx.beginPath(); ctx.arc(pipe.x + pipe.w / 2, drawY + 24, 18, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 立体的なマリオ風グリーン土管
      ctx.save();
      const bodyGrad = ctx.createLinearGradient(pipe.x, 0, pipe.x + pipe.w, 0);
      bodyGrad.addColorStop(0, "#126b2e");
      bodyGrad.addColorStop(0.28, "#3be86c");
      bodyGrad.addColorStop(0.65, "#1ca845");
      bodyGrad.addColorStop(1, "#0b471e");
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = "#082912";
      ctx.lineWidth = 2.5;
      // 胴体
      ctx.fillRect(pipe.x + 5, py + 22, pipe.w - 10, pipe.h - 22);
      ctx.strokeRect(pipe.x + 5, py + 22, pipe.w - 10, pipe.h - 22);
      // 上部リム（縁）
      ctx.fillRect(pipe.x, py, pipe.w, 22);
      ctx.strokeRect(pipe.x, py, pipe.w, 22);
      // ハイライト反射
      ctx.fillStyle = "rgba(255,255,255,0.34)";
      ctx.fillRect(pipe.x + 11, py + 3, 7, 16);
      ctx.fillRect(pipe.x + 13, py + 25, 6, pipe.h - 28);
      ctx.restore();
    }
  }

  // 🪨 転がる大岩
  function drawBoulders() {
    const theme = state.stage ? state.stage.theme : "jungle";
    for (const bo of state.boulders) {
      ctx.save();
      ctx.translate(bo.x + bo.w / 2, bo.y + bo.h / 2);
      ctx.rotate(bo.rot);
      const r = bo.w / 2;
      const g = ctx.createRadialGradient(-5, -6, 3, 0, 0, r);
      if (theme === "ice") { g.addColorStop(0, "#d8f8ff"); g.addColorStop(1, "#3b82b5"); }
      else if (theme === "castle") { g.addColorStop(0, "#704238"); g.addColorStop(1, "#261212"); }
      else { g.addColorStop(0, "#b89c78"); g.addColorStop(1, "#4f3b26"); }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 2.5; ctx.stroke();
      // 岩の割れ目模様
      ctx.strokeStyle = theme === "castle" ? "#ff6b35" : "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(2, 0); ctx.lineTo(10, -8); ctx.moveTo(-4, 10); ctx.lineTo(8, 6); ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlatforms() {
    const stairImg = getBlenderImg("propStairBlock");
    for (const pl of state.platforms) {
      if (pl.x + pl.w < state.cameraX - 40 || pl.x > state.cameraX + VIEW_W + 40) continue;

      if (pl.type === "cloud") {
        // ☁️ ふわっと跳ねるマリオ雲足場！
        const squash = pl.bounce * 6;
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "rgba(40, 120, 220, 0.35)";
        ctx.shadowBlur = 10;
        const count = Math.max(3, Math.round(pl.w / 32));
        for (let i = 0; i < count; i++) {
          const cx = pl.x + 14 + (i * (pl.w - 28)) / Math.max(1, count - 1);
          ctx.beginPath();
          ctx.arc(cx, pl.y + 11 + squash, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#d9f0ff";
        ctx.fillRect(pl.x + 10, pl.y + 14 + squash, pl.w - 20, 8);
        ctx.restore();
        continue;
      }

      if (pl.type === "stair") {
        const rows = Math.max(1, Math.round(pl.h / 44));
        const rowH = pl.h / rows;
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
        ctx.drawImage(img, pl.x - 4, pl.y - 4, pl.w + 8, pl.h + 10);
        ctx.restore();
      } else {
        ctx.fillStyle = pl.type === "crate" ? "#8a5328" : "#2a3964";
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      }
    }
  }

  function drawFallingPlatforms() {
    const fallImg = getBlenderImg("platformFall");
    for (const fp of state.fallingPlatforms) {
      if (fp.status === "gone" || fp.x + fp.w < state.cameraX - 40 || fp.x > state.cameraX + VIEW_W + 40) continue;
      const jitterX = fp.status === "shaking" ? (Math.random() - 0.5) * 6 : 0;
      ctx.save(); ctx.translate(fp.x + jitterX, fp.y);
      if (fallImg) {
        if (fp.status === "shaking") ctx.filter = "brightness(1.35)";
        ctx.drawImage(fallImg, -4, -4, fp.w + 8, fp.h + 10);
        ctx.filter = "none";
      } else { ctx.fillStyle = "#783c24"; ctx.fillRect(0, 0, fp.w, fp.h); }
      ctx.restore();
    }
  }

  function drawElectrics() {
    const imgOff = getBlenderImg("propElectricOff"), imgOn = getBlenderImg("propElectricOn");
    const t = performance.now() / 1000;
    for (const el of state.electrics) {
      if (el.x + el.w < state.cameraX - 40 || el.x > state.cameraX + VIEW_W + 40) continue;
      ctx.save();
      const sprite = el.state === "active" ? imgOn : imgOff;
      if (sprite) ctx.drawImage(sprite, el.x - 4, el.y - 16, el.w + 8, el.h + 20);
      if (el.state === "warning" && Math.floor(t * 16) % 2 === 0) {
        ctx.strokeStyle = "#ffd447"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(el.x + 12, el.y); ctx.lineTo(el.x + el.w - 12, el.y); ctx.stroke();
      } else if (el.state === "active") {
        ctx.strokeStyle = "#38e8ff"; ctx.shadowColor = "#38e8ff"; ctx.shadowBlur = 12; ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i <= 7; i++) {
          const lx = el.x + 8 + ((el.w - 16) * i) / 7;
          const ly = el.y - 2 + (i === 0 || i === 7 ? 0 : (Math.random() - 0.5) * 14);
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
      if (!bl.used && (bl.reward === "skateboard" || bl.reward === "weapon_spread" || bl.reward === "weapon_laser")) {
        ctx.shadowColor = bl.reward === "skateboard" ? "#38ef7d" : bl.reward === "weapon_laser" ? "#d47bff" : "#ffd447";
        ctx.shadowBlur = 12;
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
      const offset = sp.compress * 8;
      if (springImg) ctx.drawImage(springImg, sp.x - 6, sp.y - 10 + offset, sp.w + 12, sp.h + 14 - offset);
    }
  }

  function drawCheckpointAndGoal() {
    if (!state.stage) return;
    for (const cx of state.stage.checkpoints || []) {
      const flagImg = state.reachedCheckpoints.has(cx) ? getBlenderImg("propFlagActive") : getBlenderImg("propFlagIdle");
      if (flagImg) ctx.drawImage(flagImg, cx - 22, GROUND_Y - 102, 74, 106);
    }
    if (state.stage.goalX) {
      const gx = state.stage.goalX, goalImg = getBlenderImg("propGoalPole");
      if (goalImg) ctx.drawImage(goalImg, gx - 42, GROUND_Y - 280, 122, 286);
    }
  }

  function drawCoinsAndItems() {
    const coinImg = getBlenderImg("itemCoin"), starImg = getBlenderImg("itemStar"), heartImg = getBlenderImg("itemHeart");
    const medalImg = getBlenderImg("itemMedal"), spreadImg = getBlenderImg("itemWeaponSpread"), laserImg = getBlenderImg("itemWeaponLaser");

    for (const c of state.coinsList) {
      if (c.collected || c.x < state.cameraX - 30 || c.x > state.cameraX + VIEW_W + 30) continue;
      const spinScale = Math.max(0.25, Math.abs(Math.cos(c.phase)));
      ctx.save(); ctx.translate(c.x + 11, c.y + 11);
      if (coinImg) { ctx.scale(spinScale, 1); ctx.drawImage(coinImg, -15, -15, 30, 30); }
      else { ctx.fillStyle = "#ffd447"; ctx.beginPath(); ctx.ellipse(0, 0, spinScale * 10, 11, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    // 🍎 冒険島風フルーツ描画
    const FRUIT_EMOJI = { banana: "🍌", pine: "🍍", melon: "🍈", apple: "🍎" };
    for (const f of state.fruitsList) {
      if (f.collected || f.x < state.cameraX - 36 || f.x > state.cameraX + VIEW_W + 36) continue;
      const by = Math.sin(f.phase) * 5;
      ctx.save();
      ctx.translate(f.x + 14, f.y + 14 + by);
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 20);
      glow.addColorStop(0, "rgba(255, 240, 140, 0.5)");
      glow.addColorStop(1, "rgba(255, 240, 140, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
      ctx.font = "24px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(FRUIT_EMOJI[f.kind] || "🍎", 0, 2);
      ctx.restore();
    }

    for (const m of state.medalsList) {
      if (m.collected || m.x < state.cameraX - 40 || m.x > state.cameraX + VIEW_W + 40) continue;
      const bobY = Math.sin(m.phase) * 6;
      const spin = Math.max(0.32, Math.abs(Math.cos(m.phase * 0.8)));
      ctx.save(); ctx.translate(m.x + 17, m.y + 17 + bobY);
      if (m.alreadyOwned) ctx.globalAlpha = 0.55;
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      glow.addColorStop(0, "rgba(255,224,96,0.65)"); glow.addColorStop(1, "rgba(255,224,96,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
      ctx.scale(spin, 1);
      if (medalImg) ctx.drawImage(medalImg, -22, -22, 44, 44);
      else {
        ctx.fillStyle = "#ffd447"; ctx.strokeStyle = "#fff4bd"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawStarShape(0, 0, 10, "#ff5c38");
      }
      ctx.restore();
    }

    for (const it of state.items) {
      const cy = it.y + Math.sin(it.bob) * 5;
      ctx.save(); ctx.translate(it.x + 14, cy + 14);
      if (it.kind === "skateboard") {
        ctx.fillStyle = "rgba(56, 239, 125, 0.35)";
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
        drawSkateboardGraphic(0, 4, 1.15);
      } else if (it.kind === "star") {
        ctx.fillStyle = "rgba(255, 212, 71, 0.35)"; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
        if (starImg) ctx.drawImage(starImg, -20, -20, 40, 40); else drawStarShape(0, 0, 14, "#ffd447");
      } else if (it.kind === "weapon_spread") {
        if (spreadImg) ctx.drawImage(spreadImg, -20, -20, 40, 40);
        else {
          ctx.fillStyle = "#ffd447"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#161d38"; ctx.font = "900 13px sans-serif"; ctx.textAlign = "center"; ctx.fillText("3W", 0, 5);
        }
      } else if (it.kind === "weapon_laser") {
        if (laserImg) ctx.drawImage(laserImg, -20, -20, 40, 40);
        else {
          ctx.fillStyle = "#d47bff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fff"; ctx.font = "900 15px sans-serif"; ctx.textAlign = "center"; ctx.fillText("⚡", 0, 6);
        }
      } else if (heartImg) ctx.drawImage(heartImg, -18, -18, 36, 36);
      else drawHeartShape(0, 2, 11, "#ff477e");
      ctx.restore();
    }
  }

  function drawSkateboardGraphic(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // ボードデッキ
    ctx.fillStyle = "#ff3e7f";
    ctx.strokeStyle = "#ffd447";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-22, -4, 44, 8, 4);
    ctx.fill(); ctx.stroke();
    // ウィール（車輪）
    ctx.fillStyle = "#38e8ff";
    ctx.beginPath(); ctx.arc(-13, 6, 4.5, 0, Math.PI * 2); ctx.arc(13, 6, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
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
      const rad = i % 2 === 0 ? r : r * 0.46;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function drawContactShadows() {
    const drawShadow = (cx, footY, baseRx) => {
      if (isOverPit(cx - baseRx, baseRx * 2)) return;
      const dist = GROUND_Y - footY;
      if (dist < -8 || dist > 230) return;
      const scale = clamp(1 - dist / 240, 0.28, 1);
      ctx.save();
      ctx.fillStyle = `rgba(4, 6, 14, ${(0.4 * scale).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(cx, GROUND_Y + 3, baseRx * scale, 5.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    if (state.player) drawShadow(state.player.x + state.player.w / 2, state.player.y + state.player.h, 22);
    for (const e of state.enemies) if (e.kind !== "fire") drawShadow(e.x + e.w / 2, e.y + e.h, 20);
    if (state.boss && state.boss.active && !state.boss.fallingToLava) drawShadow(state.boss.x + state.boss.w / 2, state.boss.y + state.boss.h, 46);
  }

  // サラリーマン風3Dちび主人公の描画（＋スケートボード搭乗対応！）
  function drawPlayer(p) {
    if (p.invulnTimer > 0 && p.dashTimer <= 0 && p.starTimer <= 0 && state.superBeamTimer <= 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) return;

    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const running = Math.abs(p.vx) > 25 && p.onGround;
    const bodyBob = running && !p.hasSkateboard ? Math.abs(Math.sin(p.animTime * 18)) * 3.5 : 0;
    const chargeNeeded = Math.max(0.36, 0.78 - SAVE.getUpgradeLevel("charge") * 0.14);
    const chargeRatio = clamp(p.chargeTime / chargeNeeded, 0, 1);

    ctx.save();
    ctx.translate(cx, cy - bodyBob + (p.crouching ? 8 : 0) - (p.hasSkateboard ? 6 : 0));

    if (p.starTimer > 0) {
      const hue = Math.floor(performance.now() * 0.5) % 360;
      ctx.fillStyle = `hsla(${hue}, 100%, 60%, 0.36)`;
      ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
    } else if (chargeRatio >= 0.3) {
      const r = 26 + chargeRatio * 14 + Math.sin(performance.now() * 0.03) * 3;
      ctx.fillStyle = chargeRatio >= 1 ? "rgba(255, 212, 71, 0.48)" : "rgba(56, 232, 255, 0.34)";
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    }

    // 🛹 スケートボード描画
    if (p.hasSkateboard) {
      drawSkateboardGraphic(0, 30, 1.0);
    }

    ctx.scale(p.facing, p.crouching ? 0.8 : 1);
    if (running && !p.hasSkateboard) {
      ctx.rotate(Math.sin(p.animTime * 18) * 0.06);
    }

    let heroSprite = null;
    if (!p.onGround || p.hipDropping) heroSprite = getCharSprite("heroJump") || getCharSprite("heroIdle");
    else if (running) heroSprite = getCharSprite(Math.floor(p.animTime * 11) % 2 === 0 ? "heroRun" : "heroIdle");
    else heroSprite = getCharSprite("heroIdle");

    if (heroSprite) {
      if (p.starTimer > 0) ctx.filter = `hue-rotate(${Math.floor(performance.now() * 0.6) % 360}deg) brightness(1.25)`;
      else if (chargeRatio >= 1 && Math.floor(performance.now() / 65) % 2 === 0) ctx.filter = "brightness(1.45) drop-shadow(0 0 8px #ffd447)";
      ctx.drawImage(heroSprite, -38, -42, 76, 76);
      ctx.filter = "none";
      if (p.muzzleFlash > 0) {
        ctx.fillStyle = "rgba(140, 248, 255, 0.92)";
        ctx.beginPath(); ctx.arc(32, -2, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = "#269dff"; ctx.fillRect(-14, -20, 28, 44);
    ctx.restore();
  }

  function drawSuperBeam() {
    if (state.superBeamTimer <= 0 || !state.player) return;
    const p = state.player;
    const bx = p.facing > 0 ? p.x + p.w : state.cameraX - 40;
    const bw = p.facing > 0 ? state.cameraX + VIEW_W + 60 - bx : p.x - bx;
    const by = p.y + p.h / 2;
    const pulse = 1 + Math.sin(performance.now() * 0.06) * 0.2;
    ctx.save();
    const grad = ctx.createLinearGradient(0, by - 44, 0, by + 44);
    grad.addColorStop(0, "rgba(56,232,255,0)"); grad.addColorStop(0.25, "rgba(56,232,255,0.85)");
    grad.addColorStop(0.5, "#fff"); grad.addColorStop(0.75, "rgba(255,212,71,0.85)"); grad.addColorStop(1, "rgba(255,62,127,0)");
    ctx.fillStyle = grad; ctx.fillRect(bx, by - 42 * pulse, bw, 84 * pulse);
    ctx.restore();
  }

  function drawAfterimages() {
    for (const af of state.afterimages) {
      ctx.fillStyle = `rgba(${af.color || "56, 232, 255"}, ${((af.life / af.maxLife) * 0.42).toFixed(2)})`;
      ctx.beginPath(); ctx.roundRect(af.x, af.y, af.w, af.h, 12); ctx.fill();
    }
  }

  // ちびっこギャング統一3Dデザインの敵キャラ描画
  function drawEnemies() {
    const gruntImg = getCharSprite("enemyGrunt") || getBlenderImg("enemyGrunt");
    const droneImg = getCharSprite("enemyDrone") || getBlenderImg("enemyDrone");
    const shieldImg = getCharSprite("enemyShield") || getBlenderImg("enemyShield");
    const shieldSpinImg = getBlenderImg("enemyShieldSpin");
    const bomberImg = getCharSprite("enemyBomber") || getBlenderImg("enemyBomber");
    const fireImg = getBlenderImg("enemyFire");

    for (const e of state.enemies) {
      if (e.x + e.w < state.cameraX - 60 || e.x > state.cameraX + VIEW_W + 60) continue;
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2);

      if (e.kind === "fire") {
        if (fireImg) ctx.drawImage(fireImg, -22, -22, 44, 44);
        else { ctx.fillStyle = "#ff7b1c"; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        continue;
      }

      ctx.scale(e.facing || 1, 1);

      if (e.kind === "grunt" && gruntImg) {
        ctx.translate(0, -Math.abs(Math.sin(e.animTime * 11) * 3));
        if (e.hitFlash > 0) ctx.filter = "brightness(2.3)";
        ctx.drawImage(gruntImg, -34, -36, 68, 68);
        ctx.filter = "none";
      } else if (e.kind === "shield") {
        if (e.shellMode) {
          ctx.rotate(e.animTime * 18);
          if (shieldSpinImg) ctx.drawImage(shieldSpinImg, -22, -22, 44, 44);
          else { ctx.fillStyle = "#2be3ff"; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); }
        } else if (shieldImg) {
          ctx.translate(0, -Math.abs(Math.sin(e.animTime * 9) * 2.5));
          if (e.hitFlash > 0) ctx.filter = "brightness(2.3)";
          ctx.drawImage(shieldImg, -35, -37, 70, 70);
          ctx.filter = "none";
        }
      } else if (e.kind === "drone" && droneImg) {
        if (e.hitFlash > 0) ctx.filter = "brightness(2.3)";
        ctx.drawImage(droneImg, -33, -33, 66, 66);
        ctx.filter = "none";
      } else if (e.kind === "bomber" && bomberImg) {
        if (e.hitFlash > 0) ctx.filter = "brightness(2.3)";
        ctx.drawImage(bomberImg, -35, -37, 70, 70);
        ctx.filter = "none";
      }
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || !b.active) return;

    const arena = state.stage.bossArena;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const isMoving = Math.abs(b.vx) > 25 && b.onGround;
    const bounce = isMoving ? Math.abs(Math.sin(b.animTime * 16)) * 8 : Math.sin(b.animTime * 4) * 2.5;
    const tilt = b.aiState === "dash_run" ? -0.12 : b.aiState === "dash_prep" ? Math.sin(b.animTime * 45) * 0.08 : 0;

    if (b.aiState === "laser_charge" && !b.defeated) {
      ctx.save();
      const bx1 = b.facing < 0 ? arena.startX : b.x + b.w - 10;
      const bx2 = b.facing < 0 ? b.x + 10 : arena.startX + VIEW_W;
      ctx.strokeStyle = Math.floor(performance.now() / 60) % 2 === 0 ? "#ff3e7f" : "#ffd447";
      ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(bx1, b.laserY); ctx.lineTo(bx2, b.laserY); ctx.stroke();
      ctx.restore();
    } else if (b.aiState === "laser_fire" && !b.defeated) {
      ctx.save();
      const bx = b.facing < 0 ? arena.startX : b.x + b.w - 16;
      const bw = b.facing < 0 ? b.x - arena.startX + 16 : arena.startX + VIEW_W - (b.x + b.w - 16);
      const grad = ctx.createLinearGradient(0, b.laserY - 22, 0, b.laserY + 22);
      grad.addColorStop(0, "rgba(255,42,95,0)"); grad.addColorStop(0.25, "rgba(255,42,95,0.92)");
      grad.addColorStop(0.5, "#fff8d6"); grad.addColorStop(0.75, "rgba(255,160,40,0.92)"); grad.addColorStop(1, "rgba(255,42,95,0)");
      ctx.fillStyle = grad; ctx.fillRect(bx, b.laserY - 22, Math.max(10, bw), 44);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx - b.facing * b.recoil, cy - bounce);
    if ((b.enraged || b.transformTimer > 0) && !b.defeated) {
      const auraR = (b.transformed ? 82 : 68) + Math.sin(b.animTime * 16) * 8;
      const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, auraR);
      grad.addColorStop(0, b.profile.auraColor || "rgba(255, 62, 127, 0.58)"); grad.addColorStop(1, "rgba(255, 62, 127, 0)");
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();
    }
    if (b.defeated) ctx.rotate(b.defeatSpin);
    else { ctx.scale(b.facing < 0 ? 1 : -1, 1); ctx.rotate(tilt); }

    const sprite = getBossSprite(b.spriteKey);
    if (sprite) {
      if (b.hitFlash > 0 || b.transformTimer > 0) ctx.filter = "brightness(2.2) saturate(1.4)";
      else if (b.enraged) ctx.filter = "drop-shadow(0 0 14px rgba(255, 70, 95, 0.85))";
      ctx.drawImage(sprite, -b.w / 2, -b.h / 2, b.w, b.h);
      ctx.filter = "none";
    }
    if (b.muzzleFlash > 0) {
      ctx.fillStyle = "rgba(255, 224, 96, 0.92)";
      ctx.beginPath(); ctx.arc(-b.w / 2 + 12, -20, 19, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    if (b.aiState === "dash_prep" && !b.defeated) {
      ctx.save(); ctx.fillStyle = "#ff3e7f"; ctx.font = "900 34px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("！", cx, b.y - 18); ctx.restore();
    }
    if (b.speechTimer > 0 && b.speechText) drawSpeechBubble(cx, b.y - 26, b.speechText);
  }

  function drawSpeechBubble(x, y, text) {
    const arena = state.stage.bossArena;
    ctx.save(); ctx.font = "bold 13px sans-serif";
    const boxW = ctx.measureText(text).width + 24, boxH = 28;
    const minBx = arena ? arena.startX + 10 : state.cameraX + 10;
    const maxBx = (arena ? arena.startX + VIEW_W : state.cameraX + VIEW_W) - boxW - 10;
    const bx = clamp(x - boxW / 2, minBx, maxBx), by = Math.max(78, y - boxH);
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)"; ctx.strokeStyle = "#161d38"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx, by, boxW, boxH, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#161d38"; ctx.textAlign = "center"; ctx.fillText(text, bx + boxW / 2, by + 18);
    ctx.restore();
  }

  function drawBullets() {
    for (const bl of state.playerBullets) {
      ctx.save();
      const col = bl.color || "#38e8ff";
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = bl.isCharge ? 18 : 10;
      if (bl.isCharge) {
        ctx.beginPath(); ctx.ellipse(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.w / 2, bl.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.ellipse(bl.x + bl.w / 2, bl.y + bl.h / 2, bl.w * 0.3, bl.h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.roundRect(bl.x, bl.y, bl.w, bl.h, 4); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(bl.x + 3, bl.y + 2, bl.w - 6, bl.h - 4);
      }
      ctx.restore();
    }
    const bombImg = getBlenderImg("bulletBomb");
    for (const eb of state.enemyBullets) {
      ctx.save();
      if (eb.isRocket) {
        ctx.translate(eb.x + eb.w / 2, eb.y + eb.h / 2);
        ctx.rotate(Math.atan2(eb.vy, eb.vx));
        ctx.fillStyle = "#2b3040"; ctx.strokeStyle = eb.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-11, -6, 22, 12, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffd447"; ctx.beginPath(); ctx.arc(-11, 0, 5, 0, Math.PI * 2); ctx.fill();
      } else if (eb.isBomb && bombImg) {
        ctx.translate(eb.x + eb.w / 2, eb.y + eb.h / 2);
        ctx.rotate(performance.now() * 0.012);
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
      ctx.beginPath(); ctx.moveTo(sw.x - 16, sw.y + 4); ctx.quadraticCurveTo(sw.x, sw.y - 32, sw.x + 16, sw.y + 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const pt of state.particles) {
      ctx.fillStyle = pt.color; ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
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
    const t = performance.now() / 1000;
    const theme = state.stage ? state.stage.theme : "jungle";
    ctx.save();
    if (theme === "castle") {
      ctx.fillStyle = "rgba(255, 165, 65, 0.58)";
      for (const r of weatherDrops) {
        const rx = ((r.x + Math.sin(t * 2 + r.len) * 20) % VIEW_W + VIEW_W) % VIEW_W;
        const ry = ((GROUND_Y - ((r.y + t * 90) % GROUND_Y)) + GROUND_Y) % GROUND_Y;
        ctx.fillRect(rx, ry, 3, 3);
      }
    } else if (theme === "ice") {
      // ❄️ 舞う雪の結晶
      ctx.fillStyle = "rgba(235, 250, 255, 0.72)";
      for (const r of weatherDrops) {
        const rx = ((r.x + Math.sin(t * 1.6 + r.phase) * 28 - state.cameraX * 0.25) % VIEW_W + VIEW_W) % VIEW_W;
        const ry = (r.y + t * 75) % GROUND_Y;
        ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHUD() {
    const p = state.player;
    const b = state.boss;
    const diff = getDiff();
    const wInfo = WEAPONS[p.weapon] || WEAPONS.normal;
    const dashCdMax = Math.max(0.38, 0.8 - SAVE.getUpgradeLevel("dash") * 0.14);

    ctx.save();
    const hpPanelW = Math.max(242, 34 + p.maxHp * 20);
    ctx.fillStyle = "rgba(11, 16, 33, 0.84)";
    ctx.strokeStyle = "rgba(214, 169, 71, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(12, 10, hpPanelW, 74, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = diff.badgeColor;
    ctx.font = "900 10.5px sans-serif";
    ctx.fillText(`サラリーマン [${diff.label}] ${wInfo.icon}${wInfo.name}${p.hasSkateboard ? " 🛹" : ""}`, 20, 25);

    for (let i = 0; i < p.maxHp; i++) {
      drawHeartShape(28 + i * 20, 41, 7.2, i < p.hp ? "#ff3e7f" : "rgba(255,255,255,0.16)");
    }

    const dashReady = clamp(1 - p.dashCooldown / dashCdMax, 0, 1);
    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(20, 56, hpPanelW - 20, 5);
    ctx.fillStyle = p.starTimer > 0 ? "#ffd447" : dashReady >= 1 ? "#38e8ff" : "#5e7aa8";
    ctx.fillRect(20, 56, (hpPanelW - 20) * (p.starTimer > 0 ? p.starTimer / 8.0 : dashReady), 5);

    ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(20, 67, hpPanelW - 20, 8);
    const superGrad = ctx.createLinearGradient(20, 0, hpPanelW, 0);
    superGrad.addColorStop(0, "#ff5c38"); superGrad.addColorStop(1, "#ffd447");
    ctx.fillStyle = state.superGauge >= 100 && Math.floor(performance.now() / 120) % 2 === 0 ? "#ffffff" : superGrad;
    ctx.fillRect(20, 67, (hpPanelW - 20) * (state.superGauge / 100), 8);

    ctx.fillStyle = state.superGauge >= 100 ? "#ffd447" : "#cfe0ff";
    ctx.font = "900 9.5px sans-serif";
    ctx.fillText(state.superGauge >= 100 ? "🌟 SUPER READY! [E]" : `SUPER ${Math.floor(state.superGauge)}%`, 22, 74);

    // 右パネル
    ctx.fillStyle = "rgba(11, 16, 33, 0.84)";
    ctx.strokeStyle = "rgba(56, 232, 255, 0.4)";
    ctx.beginPath(); ctx.roundRect(VIEW_W - 214, 10, 202, 68, 10); ctx.fill(); ctx.stroke();

    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd447"; ctx.font = "900 15px sans-serif";
    ctx.fillText(`SCORE ${state.score.toLocaleString()}`, VIEW_W - 20, 29);
    ctx.fillStyle = "#ffe58f"; ctx.font = "bold 11.5px sans-serif";
    const medalStr = `  🏅${state.medalsList.filter((m) => m.collected || m.alreadyOwned).length}/3`;
    ctx.fillText(`🪙 ${state.coins}${medalStr}  ⏱ ${formatTime(state.totalTime)}`, VIEW_W - 20, 49);

    if (state.combo >= 2) {
      ctx.fillStyle = "#38ef7d"; ctx.font = "900 12.5px sans-serif";
      ctx.fillText(`⚡ ${state.combo} COMBO!`, VIEW_W - 20, 68);
    } else {
      ctx.fillStyle = "#9eb0d6"; ctx.font = "bold 10.5px sans-serif";
      ctx.fillText(`SELECT: 武器切替 (${p.weapons.length}種)`, VIEW_W - 20, 68);
    }
    ctx.textAlign = "left";

    // 中央パネル
    if (b && b.active) {
      const barW = 350, barX = (VIEW_W - barW) / 2;
      ctx.fillStyle = "rgba(11, 16, 33, 0.9)";
      ctx.strokeStyle = b.enraged ? "#ff3e7f" : "#ffd447";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(barX - 10, 10, barW + 20, 52, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = b.enraged ? "#ff6b98" : "#ffd447";
      ctx.font = "900 12px sans-serif";
      ctx.fillText(b.name, barX, 27);
      ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.fillRect(barX, 36, barW, 13);
      const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      grad.addColorStop(0, "#ff2e63"); grad.addColorStop(1, "#ffd447");
      ctx.fillStyle = grad; ctx.fillRect(barX, 36, barW * clamp(b.hp / b.maxHp, 0, 1), 13);
    } else if (state.stage) {
      const barW = 260, barX = (VIEW_W - barW) / 2;
      const endX = state.stage.goalX || (state.stage.bossArena ? state.stage.bossArena.startX : state.stage.worldWidth);
      const prog = clamp(p.x / Math.max(1, endX), 0, 1);
      ctx.fillStyle = "rgba(11, 16, 33, 0.8)";
      ctx.strokeStyle = "rgba(56, 232, 255, 0.35)";
      ctx.beginPath(); ctx.roundRect(barX - 10, 10, barW + 20, 42, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d9e6ff"; ctx.font = "bold 11.5px sans-serif";
      ctx.fillText(`${state.stage.name}  (${state.stageNum}/${TOTAL_STAGES})`, barX, 26);
      ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(barX, 34, barW, 7);
      ctx.fillStyle = state.stage.theme === "castle" ? "#ff477e" : state.stage.theme === "jungle" ? "#38ef7d" : "#38e8ff";
      ctx.fillRect(barX, 34, barW * prog, 7);
    }
    ctx.restore();
  }

  function drawWarningBanner() {
    const pulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.02);
    ctx.save();
    ctx.fillStyle = `rgba(255, 30, 86, ${(0.84 * pulse).toFixed(2)})`;
    ctx.fillRect(0, VIEW_H / 2 - 48, VIEW_W, 96);
    ctx.fillStyle = "#ffd447";
    ctx.fillRect(0, VIEW_H / 2 - 48, VIEW_W, 6);
    ctx.fillRect(0, VIEW_H / 2 + 42, VIEW_W, 6);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "900 34px sans-serif";
    ctx.fillText("⚠ WARNING!! ⚠", VIEW_W / 2, VIEW_H / 2 - 4);
    ctx.font = "bold 17px sans-serif"; ctx.fillStyle = "#ffe58f";
    ctx.fillText(state.warningSubtext || "大ボス「ちびっこギャング」登場！！", VIEW_W / 2, VIEW_H / 2 + 26);
    ctx.restore();
  }

  // =========================================================
  // UIボタン接続
  // =========================================================
  document.querySelectorAll("#difficulty-selector .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      settings.difficulty = btn.dataset.diff;
      SAVE.updateSettings({ difficulty: settings.difficulty });
      syncSettingsUI();
    });
  });

  document.querySelectorAll("#control-selector .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      settings.controlMode = btn.dataset.ctrl;
      SAVE.updateSettings({ controlMode: settings.controlMode });
      syncSettingsUI();
    });
  });

  const handleToggleControlMode = () => {
    settings.controlMode = settings.controlMode === "dual" ? "compact" : "dual";
    SAVE.updateSettings({ controlMode: settings.controlMode });
    syncSettingsUI();
  };
  const handleTogglePause = () => {
    if (state.mode === "playing") setPaused(true);
    else if (state.mode === "paused") setPaused(false);
  };
  const handleToggleMute = () => {
    const muted = window.soundManager.toggleMute();
    SAVE.updateSettings({ muted });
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

  // =========================================================
  // メインゲームループ
  // =========================================================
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
