/**
 * セーブデータ・コインショップ・実績管理モジュール（v4.0 全12ステージ・2主人公対応）
 */
(() => {
  "use strict";

  const SAVE_KEY = "chibikko_gang_v4_save";
  const TOTAL_STAGES = 12;

  const SHOP_ITEMS = [
    { id: "hp", name: "防弾スーツ＆安全装備", icon: "❤️", desc: "最大HPを +1 アップ（最大+3）", maxLevel: 3, costs: [45, 95, 160] },
    { id: "charge", name: "高速チャージコア", icon: "💥", desc: "B長押しチャージ速度 & 威力アップ", maxLevel: 3, costs: [40, 90, 150] },
    { id: "superGain", name: "必殺コンデンサ", icon: "🌟", desc: "必殺ゲージの溜まりを強化", maxLevel: 3, costs: [50, 100, 170] },
    { id: "magnet", name: "アイテムマグネット", icon: "🧲", desc: "近くのコイン・フルーツを自動で吸い寄せる", maxLevel: 3, costs: [35, 75, 130] },
    { id: "startWeapons", name: "全武器スターターパック", icon: "🔱", desc: "最初から全3種の専用武器を切替可能にする", maxLevel: 1, costs: [110] },
  ];

  const ACHIEVEMENTS = [
    { id: "first_blood", icon: "🎯", title: "初勝利！", desc: "初めてちびっこギャングを撃破した" },
    { id: "w1_clear", icon: "🏢", title: "オフィス街の救世主", desc: "W1 オフィス＆ネオン（ST3ボス）をクリアした" },
    { id: "w2_clear", icon: "🚧", title: "水道インフラ防衛完了", desc: "W2 水道工事＆天空（ST6ボス）をクリアした" },
    { id: "w3_clear", icon: "❄️", title: "南国＆氷洞制覇", desc: "W3 南国＆氷の地下水道（ST9ボス）をクリアした" },
    { id: "all_clear", icon: "👑", title: "伝説のヒーロー", desc: "全12ステージ完全制覇＆皇帝撃破！" },
    { id: "bridge_drop", icon: "🌉", title: "マリオ級の大逆転", desc: "ST12の橋落としスイッチでボスを撃退した" },
    { id: "water_heroine", icon: "👷‍♀️", title: "水道局の守護神", desc: "水道局員ミナでステージをクリアした" },
    { id: "combo_10", icon: "⚡", title: "コンボマスター", desc: "10コンボ以上を達成した" },
    { id: "super_blast", icon: "🌟", title: "必殺技フィニッシュ！", desc: "必殺技を発動した" },
    { id: "hip_drop", icon: "☄️", title: "流星ヒップドロップ", desc: "空中ヒップドロップで敵を撃破した" },
    { id: "medal_6", icon: "🏅", title: "トレジャーハンター", desc: "隠しギャングメダルを6枚以上集めた" },
    { id: "shop_buyer", icon: "🛒", title: "武装強化完了", desc: "コインショップで強化アイテムを購入した" },
  ];

  const RANK_ORDER = { "-": 0, B: 1, A: 2, S: 3, SS: 4 };

  function makeEmptyUpgrades() {
    return { hp: 0, charge: 0, superGain: 0, magnet: 0, startWeapons: 0 };
  }

  function makeEmptyStages() {
    const stages = {};
    for (let i = 1; i <= TOTAL_STAGES; i++) {
      stages[i] = { cleared: false, bestScore: 0, bestTime: null, bestRank: "-", medals: [false, false, false] };
    }
    return stages;
  }

  function createDefaultData() {
    return {
      version: 4,
      highScore: 0,
      walletCoins: 0,
      totalCoinsEarned: 0,
      totalEnemiesDefeated: 0,
      totalBossesDefeated: 0,
      maxCombo: 0,
      stages: makeEmptyStages(),
      upgrades: makeEmptyUpgrades(),
      achievements: {},
      settings: {
        difficulty: "normal",
        muted: false,
        heroId: "salaryman", // "salaryman" | "waterworks"
      },
    };
  }

  let data = createDefaultData();

  function load() {
    const def = createDefaultData();
    try {
      const raw = window.localStorage.getItem(SAVE_KEY) || window.localStorage.getItem("chibikko_gang_v3_save");
      if (!raw) { data = def; return data; }
      const parsed = JSON.parse(raw);
      const stages = makeEmptyStages();
      for (let i = 1; i <= TOTAL_STAGES; i++) {
        if (parsed.stages && parsed.stages[i]) stages[i] = { ...stages[i], ...parsed.stages[i] };
        if (!Array.isArray(stages[i].medals) || stages[i].medals.length !== 3) stages[i].medals = [false, false, false];
      }
      // コイン・ショップ強化は1プレイ限定（途中終了・再読み込みで必ずリセット）
      data = {
        ...def,
        highScore: parsed.highScore || 0,
        totalCoinsEarned: parsed.totalCoinsEarned || 0,
        totalEnemiesDefeated: parsed.totalEnemiesDefeated || 0,
        totalBossesDefeated: parsed.totalBossesDefeated || 0,
        maxCombo: parsed.maxCombo || 0,
        version: 4,
        walletCoins: 0,
        upgrades: makeEmptyUpgrades(),
        stages,
        achievements: { ...(parsed.achievements || {}) },
        settings: {
          difficulty: (parsed.settings && parsed.settings.difficulty) || def.settings.difficulty,
          muted: !!(parsed.settings && parsed.settings.muted),
          heroId: (parsed.settings && parsed.settings.heroId) === "waterworks" ? "waterworks" : "salaryman",
        },
      };
    } catch (_) {
      data = def;
    }
    return data;
  }

  function save() {
    try {
      // コインと強化状態は永続保存しない（ハイスコア・実績・クリア記録・設定のみ保存）
      const persisted = {
        ...data,
        walletCoins: 0,
        upgrades: makeEmptyUpgrades(),
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(persisted));
    } catch (_) {}
  }

  function getData() { return data; }

  function resetRunProgress() {
    data.walletCoins = 0;
    data.upgrades = makeEmptyUpgrades();
  }

  function setWalletCoins(amount) {
    data.walletCoins = Math.max(0, Math.floor(Number(amount) || 0));
  }

  function addWalletCoins(amount) {
    if (amount <= 0) return;
    data.walletCoins += amount;
    data.totalCoinsEarned += amount;
  }

  function recordScore(score) {
    if (score > data.highScore) { data.highScore = score; save(); }
  }

  function recordCombo(combo) {
    if (combo > data.maxCombo) { data.maxCombo = combo; save(); }
    if (combo >= 10) unlockAchievement("combo_10");
  }

  function recordEnemyDefeat() { data.totalEnemiesDefeated++; }

  function recordBossDefeat() {
    data.totalBossesDefeated++;
    unlockAchievement("first_blood");
    save();
  }

  function collectMedal(stageNum, medalIdx) {
    const st = data.stages[stageNum];
    if (!st || medalIdx < 0 || medalIdx > 2) return false;
    const isNew = !st.medals[medalIdx];
    st.medals[medalIdx] = true;
    if (getTotalMedals() >= 6) unlockAchievement("medal_6");
    save();
    return isNew;
  }

  function getTotalMedals() {
    let count = 0;
    for (let n = 1; n <= TOTAL_STAGES; n++) {
      data.stages[n].medals.forEach((m) => { if (m) count++; });
    }
    return count;
  }

  function recordStageClear(stageNum, score, clearTime, rank, heroId = "salaryman") {
    const st = data.stages[stageNum];
    if (!st) return;
    st.cleared = true;
    if (score > st.bestScore) st.bestScore = score;
    if (st.bestTime === null || clearTime < st.bestTime) st.bestTime = clearTime;
    if ((RANK_ORDER[rank] || 0) > (RANK_ORDER[st.bestRank] || 0)) st.bestRank = rank;
    if (score > data.highScore) data.highScore = score;

    if (stageNum === 3) unlockAchievement("w1_clear");
    if (stageNum === 6) unlockAchievement("w2_clear");
    if (stageNum === 9) unlockAchievement("w3_clear");
    if (stageNum === 12) unlockAchievement("all_clear");
    if (heroId === "waterworks") unlockAchievement("water_heroine");
    save();
  }

  function getUpgradeLevel(id) { return data.upgrades[id] || 0; }

  function getUpgradeCost(id) {
    const item = SHOP_ITEMS.find((it) => it.id === id);
    if (!item) return null;
    const lv = getUpgradeLevel(id);
    return lv >= item.maxLevel ? null : item.costs[lv];
  }

  function buyUpgrade(id) {
    const cost = getUpgradeCost(id);
    if (cost === null || data.walletCoins < cost) return false;
    data.walletCoins -= cost;
    data.upgrades[id] = (data.upgrades[id] || 0) + 1;
    unlockAchievement("shop_buyer");
    return true;
  }

  const achievementListeners = [];
  function onAchievementUnlock(fn) { achievementListeners.push(fn); }

  function unlockAchievement(id) {
    if (data.achievements[id]) return false;
    const info = ACHIEVEMENTS.find((a) => a.id === id);
    if (!info) return false;
    data.achievements[id] = true;
    save();
    achievementListeners.forEach((fn) => { try { fn(info); } catch (_) {} });
    return true;
  }

  function updateSettings(partial) {
    data.settings = { ...data.settings, ...partial };
    save();
  }

  load();

  window.SAVE_MANAGER = {
    TOTAL_STAGES, SHOP_ITEMS, ACHIEVEMENTS, load, save, getData,
    resetRunProgress, setWalletCoins, addWalletCoins, recordScore, recordCombo, recordEnemyDefeat, recordBossDefeat,
    collectMedal, getTotalMedals, recordStageClear, getUpgradeLevel, getUpgradeCost,
    buyUpgrade, unlockAchievement, onAchievementUnlock, updateSettings,
  };
})();
