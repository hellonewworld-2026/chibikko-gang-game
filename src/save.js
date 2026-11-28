/**
 * セーブデータ・コインショップ・実績管理モジュール（localStorage永続化）
 * ハイスコア・ステージ別ベスト記録・隠しギャングメダル・ショップ強化・実績12種・設定を保存します。
 */
(() => {
  "use strict";

  const SAVE_KEY = "chibikko_gang_v2_save";

  const SHOP_ITEMS = [
    {
      id: "hp",
      name: "アーマー強化",
      icon: "❤️",
      desc: "最大HPを +1 アップ（最大+3）",
      maxLevel: 3,
      costs: [40, 80, 140],
    },
    {
      id: "charge",
      name: "高速チャージコア",
      icon: "💥",
      desc: "B長押しチャージ速度 & 威力アップ",
      maxLevel: 3,
      costs: [35, 75, 130],
    },
    {
      id: "dash",
      name: "ブースター冷却",
      icon: "⚡",
      desc: "無敵ダッシュのクールタイムを短縮",
      maxLevel: 3,
      costs: [30, 65, 120],
    },
    {
      id: "superGain",
      name: "必殺コンデンサ",
      icon: "🌟",
      desc: "必殺ゲージ（ギャングバスター）の溜まりを強化",
      maxLevel: 3,
      costs: [45, 90, 150],
    },
    {
      id: "magnet",
      name: "コインマグネット",
      icon: "🧲",
      desc: "近くのコインやアイテムを自動で吸い寄せる",
      maxLevel: 3,
      costs: [30, 60, 110],
    },
    {
      id: "startWeapons",
      name: "全武器スターターパック",
      icon: "🔱",
      desc: "最初から3WAY＆貫通レーザーを切替可能にする",
      maxLevel: 1,
      costs: [100],
    },
  ];

  const ACHIEVEMENTS = [
    { id: "first_blood", icon: "🎯", title: "初勝利！", desc: "初めてちびっこギャングを撃破した" },
    { id: "st1_clear", icon: "🌃", title: "ネオン街の制覇者", desc: "STAGE 1（ストリート衣装）をクリアした" },
    { id: "st2_clear", icon: "🏙️", title: "屋上の決闘者", desc: "STAGE 2（バズーカ衣装）をクリアした" },
    { id: "all_clear", icon: "👑", title: "伝説のヒーロー", desc: "STAGE 3の皇帝ちびっこギャングを撃破した" },
    { id: "bridge_drop", icon: "🌉", title: "マリオ級の大逆転", desc: "要塞の橋落としスイッチでボスを撃退した" },
    { id: "boss_rush", icon: "🔥", title: "ボスラッシュ完全制覇", desc: "ボスラッシュモードをクリアした" },
    { id: "combo_10", icon: "⚡", title: "コンボマスター", desc: "10コンボ以上を達成した" },
    { id: "super_blast", icon: "🌟", title: "ギャングバスター！", desc: "必殺技「ギャングバスター」を発動した" },
    { id: "hip_drop", icon: "☄️", title: "流星ヒップドロップ", desc: "空中ヒップドロップで敵を撃破した" },
    { id: "medal_3", icon: "🏅", title: "トレジャーハンター", desc: "隠しギャングメダルを3枚以上集めた" },
    { id: "medal_all", icon: "🏆", title: "メダルコンプリート", desc: "全9枚の隠しギャングメダルを集めた" },
    { id: "shop_buyer", icon: "🛒", title: "武装強化完了", desc: "コインショップで強化アイテムを購入した" },
  ];

  const RANK_ORDER = { "-": 0, B: 1, A: 2, S: 3, SS: 4 };

  function createDefaultData() {
    return {
      version: 2,
      highScore: 0,
      walletCoins: 0,
      totalCoinsEarned: 0,
      totalEnemiesDefeated: 0,
      totalBossesDefeated: 0,
      maxCombo: 0,
      stages: {
        1: { cleared: false, bestScore: 0, bestTime: null, bestRank: "-", medals: [false, false, false] },
        2: { cleared: false, bestScore: 0, bestTime: null, bestRank: "-", medals: [false, false, false] },
        3: { cleared: false, bestScore: 0, bestTime: null, bestRank: "-", medals: [false, false, false] },
      },
      bossRush: {
        cleared: false,
        bestScore: 0,
        bestTime: null,
        bestRank: "-",
      },
      upgrades: {
        hp: 0,
        charge: 0,
        dash: 0,
        superGain: 0,
        magnet: 0,
        startWeapons: 0,
      },
      achievements: {},
      settings: {
        difficulty: "normal",
        controlMode: "dual",
        leftHanded: false,
        muted: false,
      },
    };
  }

  let data = createDefaultData();

  function load() {
    const def = createDefaultData();
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) {
        data = def;
        return data;
      }
      const parsed = JSON.parse(raw);
      data = {
        ...def,
        ...parsed,
        stages: {
          1: { ...def.stages[1], ...(parsed.stages && parsed.stages[1]) },
          2: { ...def.stages[2], ...(parsed.stages && parsed.stages[2]) },
          3: { ...def.stages[3], ...(parsed.stages && parsed.stages[3]) },
        },
        bossRush: { ...def.bossRush, ...(parsed.bossRush || {}) },
        upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
        achievements: { ...(parsed.achievements || {}) },
        settings: { ...def.settings, ...(parsed.settings || {}) },
      };
      [1, 2, 3].forEach((n) => {
        if (!Array.isArray(data.stages[n].medals) || data.stages[n].medals.length !== 3) {
          data.stages[n].medals = [false, false, false];
        }
      });
    } catch (_) {
      data = def;
    }
    return data;
  }

  function save() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function getData() {
    return data;
  }

  function addWalletCoins(amount) {
    if (amount <= 0) return;
    data.walletCoins += amount;
    data.totalCoinsEarned += amount;
    save();
  }

  function recordScore(score) {
    if (score > data.highScore) {
      data.highScore = score;
      save();
    }
  }

  function recordCombo(combo) {
    if (combo > data.maxCombo) {
      data.maxCombo = combo;
      save();
    }
    if (combo >= 10) unlockAchievement("combo_10");
  }

  function recordEnemyDefeat() {
    data.totalEnemiesDefeated++;
  }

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
    const total = getTotalMedals();
    if (total >= 3) unlockAchievement("medal_3");
    if (total >= 9) unlockAchievement("medal_all");
    save();
    return isNew;
  }

  function getTotalMedals() {
    let count = 0;
    [1, 2, 3].forEach((n) => {
      data.stages[n].medals.forEach((m) => {
        if (m) count++;
      });
    });
    return count;
  }

  function recordStageClear(stageNum, score, clearTime, rank) {
    const st = data.stages[stageNum];
    if (!st) return;
    st.cleared = true;
    if (score > st.bestScore) st.bestScore = score;
    if (st.bestTime === null || clearTime < st.bestTime) st.bestTime = clearTime;
    if ((RANK_ORDER[rank] || 0) > (RANK_ORDER[st.bestRank] || 0)) st.bestRank = rank;
    if (score > data.highScore) data.highScore = score;

    if (stageNum === 1) unlockAchievement("st1_clear");
    if (stageNum === 2) unlockAchievement("st2_clear");
    if (stageNum === 3) unlockAchievement("all_clear");
    save();
  }

  function recordBossRushClear(score, clearTime, rank) {
    const br = data.bossRush;
    br.cleared = true;
    if (score > br.bestScore) br.bestScore = score;
    if (br.bestTime === null || clearTime < br.bestTime) br.bestTime = clearTime;
    if ((RANK_ORDER[rank] || 0) > (RANK_ORDER[br.bestRank] || 0)) br.bestRank = rank;
    if (score > data.highScore) data.highScore = score;
    unlockAchievement("boss_rush");
    save();
  }

  function getUpgradeLevel(id) {
    return data.upgrades[id] || 0;
  }

  function getUpgradeCost(id) {
    const item = SHOP_ITEMS.find((it) => it.id === id);
    if (!item) return null;
    const lv = getUpgradeLevel(id);
    if (lv >= item.maxLevel) return null;
    return item.costs[lv];
  }

  function buyUpgrade(id) {
    const cost = getUpgradeCost(id);
    if (cost === null || data.walletCoins < cost) return false;
    data.walletCoins -= cost;
    data.upgrades[id] = (data.upgrades[id] || 0) + 1;
    unlockAchievement("shop_buyer");
    save();
    return true;
  }

  const achievementListeners = [];

  function onAchievementUnlock(fn) {
    achievementListeners.push(fn);
  }

  function unlockAchievement(id) {
    if (data.achievements[id]) return false;
    const info = ACHIEVEMENTS.find((a) => a.id === id);
    if (!info) return false;
    data.achievements[id] = true;
    save();
    achievementListeners.forEach((fn) => {
      try {
        fn(info);
      } catch (_) {}
    });
    return true;
  }

  function updateSettings(partial) {
    data.settings = { ...data.settings, ...partial };
    save();
  }

  function resetAll() {
    data = createDefaultData();
    save();
  }

  load();

  window.SAVE_MANAGER = {
    SHOP_ITEMS,
    ACHIEVEMENTS,
    load,
    save,
    getData,
    addWalletCoins,
    recordScore,
    recordCombo,
    recordEnemyDefeat,
    recordBossDefeat,
    collectMedal,
    getTotalMedals,
    recordStageClear,
    recordBossRushClear,
    getUpgradeLevel,
    getUpgradeCost,
    buyUpgrade,
    unlockAchievement,
    onAchievementUnlock,
    updateSettings,
    resetAll,
  };
})();
