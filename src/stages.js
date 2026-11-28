/**
 * ステージデータ ＆ 難易度バランス定義モジュール（ロングステージ＆新ギミック版）
 * 全3ステージ（各7,400〜7,800px）＋ 4方向ソリッド階段・落ちる足場・周期電流トラップ・回転ファイアバー・中間旗×2
 */
(() => {
  "use strict";

  const GROUND_Y = 468;

  // =========================================================
  // 難易度モード設定（EASY / NORMAL / HARD）
  // =========================================================
  const DIFFICULTY_CONFIG = {
    easy: {
      key: "easy",
      label: "EASY",
      badgeColor: "#38ef7d",
      playerHp: 8,
      enemySpeedMul: 0.78,
      bulletSpeedMul: 0.75,
      shootIntervalMul: 1.35,
      bossHp: 42,
      bossSpeedMul: 0.82,
      switchUnlockRatio: 0.65,
      pitDamage: 1,
      coinsForHeal: 20,
      scoreMul: 0.8,
    },
    normal: {
      key: "normal",
      label: "NORMAL",
      badgeColor: "#ffd447",
      playerHp: 6,
      enemySpeedMul: 1.0,
      bulletSpeedMul: 1.0,
      shootIntervalMul: 1.0,
      bossHp: 60,
      bossSpeedMul: 1.0,
      switchUnlockRatio: 0.5,
      pitDamage: 1,
      coinsForHeal: 30,
      scoreMul: 1.0,
    },
    hard: {
      key: "hard",
      label: "HARD",
      badgeColor: "#ff3e7f",
      playerHp: 4,
      enemySpeedMul: 1.26,
      bulletSpeedMul: 1.32,
      shootIntervalMul: 0.74,
      bossHp: 84,
      bossSpeedMul: 1.24,
      switchUnlockRatio: 0.35,
      pitDamage: 2,
      coinsForHeal: 40,
      scoreMul: 1.5,
    },
  };

  // --- 配置ヘルパー ---
  function coinRow(startX, y, count, spacing = 36) {
    const arr = [];
    for (let i = 0; i < count; i++) arr.push({ x: startX + i * spacing, y });
    return arr;
  }

  function coinArc(startX, baseY, count, width, height) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      arr.push({
        x: Math.round(startX + t * width),
        y: Math.round(baseY - Math.sin(t * Math.PI) * height),
      });
    }
    return arr;
  }

  // マリオ風の階段（ソリッド壁・一段ずつジャンプして登る！）を生成
  function makeStairs(startX, steps, stepW = 58, stepH = 44, dir = 1) {
    const arr = [];
    for (let i = 0; i < steps; i++) {
      const idx = dir > 0 ? i : steps - 1 - i;
      const h = (idx + 1) * stepH;
      arr.push({
        x: startX + i * stepW,
        y: GROUND_Y - h,
        w: stepW,
        h,
        type: "stair",
      });
    }
    return arr;
  }

  const mkGrunt = (x, minX, maxX) => ({ kind: "grunt", x, y: GROUND_Y - 46, patrolMin: minX, patrolMax: maxX });
  const mkShield = (x, minX, maxX) => ({ kind: "shield", x, y: GROUND_Y - 48, patrolMin: minX, patrolMax: maxX });
  const mkDrone = (x, y) => ({ kind: "drone", x, y });
  const mkBomber = (x, y) => ({ kind: "bomber", x, y });
  const mkFire = (x, phase = 0) => ({ kind: "fire", x, y: GROUND_Y + 45, phase });

  // =========================================================
  // 全3ロングステージ定義（各 7,400〜7,800px）
  // =========================================================
  function buildStageData(stageNum) {
    // -------------------------------------------------------
    // STAGE 1: ネオン路地裏（全長 7,400px・中間旗×2・ゴールポール）
    // -------------------------------------------------------
    if (stageNum === 1) {
      return {
        id: 1,
        name: "STAGE 1：ネオン路地裏",
        shortName: "ST1 路地裏",
        theme: "city",
        bgm: "stage",
        worldWidth: 7400,
        checkpoints: [2480, 4920],
        goalX: 7060,
        bossArena: null,
        pits: [
          { x1: 1220, x2: 1370 },
          { x1: 2140, x2: 2320 },
          { x1: 3440, x2: 3640 },
          { x1: 4540, x2: 4760 },
          { x1: 5780, x2: 6040 },
        ],
        platforms: [
          // 序盤アスレチック＆高空ルート
          { x: 540, y: 370, w: 140, h: 22, type: "steel" },
          { x: 780, y: 295, w: 150, h: 22, type: "crate" },
          { x: 1020, y: 225, w: 150, h: 22, type: "steel" }, // 高空ボーナスルート
          // 階段登り＆降り（ソリッド衝突で一段ずつジャンプ！）
          ...makeStairs(1520, 3, 56, 42, 1),
          ...makeStairs(1740, 3, 56, 42, -1),
          // 動く上下リフト（穴の上）
          { x: 2170, y: 348, w: 120, h: 22, type: "steel", moveY: 46, speed: 1.8 },
          // 中盤：段差＆横移動リフト
          { x: 2820, y: 362, w: 150, h: 22, type: "steel" },
          { x: 3060, y: 286, w: 150, h: 22, type: "crate" },
          { x: 3480, y: 350, w: 130, h: 22, type: "steel", moveX: 55, speed: 1.6 },
          { x: 3880, y: 355, w: 145, h: 22, type: "steel" },
          { x: 4120, y: 275, w: 155, h: 22, type: "crate" },
          // 終盤：連続足場＆階段
          { x: 5180, y: 360, w: 145, h: 22, type: "steel" },
          { x: 5420, y: 285, w: 150, h: 22, type: "steel" },
          { x: 6220, y: 355, w: 150, h: 22, type: "crate" },
          // ゴール前の名物・大階段（4段）
          ...makeStairs(6640, 4, 58, 44, 1),
        ],
        // 🆕 落ちる足場（乗ると震えて0.65秒後に落下→復活）
        fallingPlatforms: [
          { x: 1235, y: 366, w: 118, h: 22 },
          { x: 4585, y: 362, w: 122, h: 22 },
          { x: 5810, y: 360, w: 105, h: 22 },
          { x: 5935, y: 325, w: 105, h: 22 },
        ],
        // 🆕 周期電流トラップ（一定リズムで放電）
        electrics: [
          { x: 2660, y: GROUND_Y - 16, w: 104, h: 16, period: 3.2, phase: 0.0 },
          { x: 4320, y: GROUND_Y - 16, w: 112, h: 16, period: 3.0, phase: 1.2 },
          { x: 6380, y: GROUND_Y - 16, w: 110, h: 16, period: 2.8, phase: 0.6 },
        ],
        firebars: [],
        blocks: [
          { x: 320, y: 336, kind: "question", reward: "coin" },
          { x: 360, y: 336, kind: "brick", reward: "coin" },
          { x: 400, y: 336, kind: "question", reward: "coin" },
          { x: 1075, y: 118, kind: "question", reward: "star" }, // 高空ご褒美スター！
          { x: 1970, y: 336, kind: "question", reward: "heart" },
          { x: 2900, y: 245, kind: "question", reward: "coin" },
          { x: 3115, y: 175, kind: "question", reward: "star" },
          { x: 3930, y: 240, kind: "question", reward: "heart" },
          { x: 5020, y: 336, kind: "question", reward: "heart" },
          { x: 5470, y: 172, kind: "question", reward: "star" },
          { x: 6275, y: 240, kind: "question", reward: "coin" },
        ],
        springs: [
          { x: 1145, y: GROUND_Y - 22 },
          { x: 2070, y: GROUND_Y - 22 },
          { x: 4475, y: GROUND_Y - 22 },
          { x: 5710, y: GROUND_Y - 22 },
        ],
        coins: [
          ...coinRow(200, 412, 4),
          ...coinRow(1030, 180, 4),
          ...coinArc(1220, 315, 5, 160, 62),
          ...coinArc(2140, 305, 5, 190, 74),
          ...coinRow(3075, 240, 4),
          ...coinArc(3450, 295, 5, 190, 72),
          ...coinRow(4135, 230, 4),
          ...coinArc(4550, 300, 5, 200, 74),
          ...coinRow(5435, 240, 4),
          ...coinArc(5790, 280, 6, 250, 80),
          ...coinArc(6840, 250, 5, 170, 65),
        ],
        enemies: [
          mkGrunt(640, 500, 920),
          mkShield(1020, 900, 1130),
          mkDrone(1680, 215),
          mkGrunt(2010, 1920, 2060),
          mkShield(2960, 2810, 3360),
          mkDrone(3320, 210),
          mkBomber(3920, 355 - 48),
          mkGrunt(4160, 3700, 4280),
          mkShield(5280, 5080, 5660),
          mkDrone(5540, 195),
          mkBomber(6260, 355 - 48),
          mkGrunt(6540, 6490, 6620),
        ],
      };
    }

    // -------------------------------------------------------
    // STAGE 2: 高層ビル屋上（全長 7,800px・中間旗×2・ゴールポール）
    // -------------------------------------------------------
    if (stageNum === 2) {
      return {
        id: 2,
        name: "STAGE 2：高層ビル屋上",
        shortName: "ST2 屋上",
        theme: "rooftop",
        bgm: "stage",
        worldWidth: 7800,
        checkpoints: [2660, 5240],
        goalX: 7460,
        bossArena: null,
        pits: [
          { x1: 680, x2: 860 },
          { x1: 1320, x2: 1580 },
          { x1: 2120, x2: 2400 },
          { x1: 3120, x2: 3440 },
          { x1: 4060, x2: 4320 },
          { x1: 4820, x2: 5060 },
          { x1: 5860, x2: 6220 },
          { x1: 6680, x2: 6880 },
        ],
        platforms: [
          { x: 420, y: 362, w: 140, h: 22, type: "steel" },
          { x: 700, y: 356, w: 120, h: 22, type: "steel", moveY: 50, speed: 1.9 },
          { x: 1020, y: 318, w: 145, h: 22, type: "crate" },
          { x: 1400, y: 345, w: 125, h: 22, type: "steel", moveX: 60, speed: 1.8 },
          ...makeStairs(1700, 3, 56, 42, 1),
          { x: 2160, y: 350, w: 120, h: 22, type: "steel", moveY: 54, speed: 2.0 },
          // 中盤：連続スカイリフト＆屋上ボム地帯
          { x: 2880, y: 340, w: 140, h: 22, type: "steel" },
          { x: 3180, y: 345, w: 120, h: 22, type: "steel", moveX: 65, speed: 1.9 },
          { x: 3640, y: 295, w: 155, h: 22, type: "crate" },
          { x: 4120, y: 350, w: 130, h: 22, type: "steel", moveY: 52, speed: 2.1 },
          { x: 4520, y: 310, w: 150, h: 22, type: "steel" },
          // 終盤：高空アスレチック＆大階段
          { x: 5480, y: 350, w: 150, h: 22, type: "steel" },
          { x: 5680, y: 270, w: 150, h: 22, type: "crate" },
          { x: 6060, y: 335, w: 120, h: 22, type: "steel", moveY: 55, speed: 2.2 },
          { x: 6380, y: 330, w: 160, h: 22, type: "steel" },
          ...makeStairs(7040, 4, 58, 44, 1),
        ],
        fallingPlatforms: [
          { x: 1335, y: 360, w: 105, h: 22 },
          { x: 2290, y: 330, w: 105, h: 22 },
          { x: 3330, y: 320, w: 105, h: 22 },
          { x: 4860, y: 356, w: 115, h: 22 },
          { x: 5895, y: 355, w: 110, h: 22 },
          { x: 6725, y: 356, w: 115, h: 22 },
        ],
        electrics: [
          { x: 1040, y: GROUND_Y - 16, w: 110, h: 16, period: 3.0, phase: 0.0 },
          { x: 2740, y: GROUND_Y - 16, w: 108, h: 16, period: 2.9, phase: 0.8 },
          { x: 3740, y: GROUND_Y - 16, w: 116, h: 16, period: 2.8, phase: 1.5 },
          { x: 5340, y: GROUND_Y - 16, w: 110, h: 16, period: 2.7, phase: 0.4 },
        ],
        firebars: [],
        blocks: [
          { x: 260, y: 336, kind: "question", reward: "coin" },
          { x: 300, y: 336, kind: "question", reward: "coin" },
          { x: 1070, y: 205, kind: "question", reward: "heart" },
          { x: 1960, y: 336, kind: "question", reward: "star" },
          { x: 2930, y: 228, kind: "question", reward: "heart" },
          { x: 3695, y: 182, kind: "question", reward: "star" },
          { x: 4570, y: 198, kind: "question", reward: "heart" },
          { x: 5730, y: 158, kind: "question", reward: "star" },
          { x: 6435, y: 215, kind: "question", reward: "heart" },
        ],
        springs: [
          { x: 615, y: GROUND_Y - 22 },
          { x: 2050, y: GROUND_Y - 22 },
          { x: 3055, y: GROUND_Y - 22 },
          { x: 4755, y: GROUND_Y - 22 },
          { x: 5795, y: GROUND_Y - 22 },
        ],
        coins: [
          ...coinArc(660, 300, 5, 200, 76),
          ...coinArc(1330, 290, 6, 250, 80),
          ...coinArc(2130, 290, 6, 260, 82),
          ...coinArc(3130, 285, 6, 280, 84),
          ...coinRow(3655, 250, 4),
          ...coinArc(4070, 295, 5, 220, 78),
          ...coinRow(5695, 225, 4),
          ...coinArc(5880, 280, 6, 310, 85),
          ...coinArc(6690, 295, 5, 190, 72),
        ],
        enemies: [
          mkGrunt(500, 350, 600),
          mkDrone(940, 210),
          mkShield(1180, 880, 1290),
          mkBomber(1780, GROUND_Y - 126 - 48),
          mkDrone(2240, 190),
          mkGrunt(2540, 2430, 2640),
          mkDrone(3040, 205),
          mkBomber(3675, 295 - 48),
          mkShield(3920, 3480, 4030),
          mkDrone(4220, 185),
          mkBomber(4555, 310 - 48),
          mkShield(5540, 5460, 5780),
          mkDrone(6040, 185),
          mkBomber(6415, 330 - 48),
          mkGrunt(6950, 6900, 7020),
        ],
      };
    }

    // -------------------------------------------------------
    // STAGE 3: ちびっこギャング要塞（クッパ城・全長 7,460px・回転ファイアバー＆溶岩つり橋）
    // -------------------------------------------------------
    const arenaStartX = 6500;
    return {
      id: 3,
      name: "STAGE 3：ちびっこギャング要塞",
      shortName: "ST3 要塞城",
      theme: "castle",
      bgm: "castle",
      worldWidth: arenaStartX + 960, // 7460
      checkpoints: [2260, 4560],
      goalX: null,
      bossArena: {
        startX: arenaStartX,
        bridgeStartX: arenaStartX + 130,
        bridgeEndX: arenaStartX + 760,
        switchX: arenaStartX + 820,
      },
      pits: [
        { x1: 680, x2: 860 },
        { x1: 1460, x2: 1680 },
        { x1: 2560, x2: 2820 },
        { x1: 3560, x2: 3820 },
        { x1: 4860, x2: 5140 },
        { x1: 5720, x2: 5980 },
        { x1: arenaStartX + 130, x2: arenaStartX + 760, isBridgePit: true },
      ],
      platforms: [
        { x: 440, y: 358, w: 140, h: 22, type: "arena" },
        { x: 1020, y: 325, w: 150, h: 22, type: "arena" },
        { x: 1500, y: 352, w: 125, h: 22, type: "arena", moveY: 48, speed: 2.0 },
        ...makeStairs(1820, 3, 56, 42, 1),
        { x: 2620, y: 350, w: 125, h: 22, type: "arena", moveX: 60, speed: 2.0 },
        { x: 3060, y: 315, w: 155, h: 22, type: "arena" },
        { x: 3620, y: 345, w: 125, h: 22, type: "arena", moveY: 54, speed: 2.1 },
        { x: 4060, y: 305, w: 160, h: 22, type: "arena" },
        { x: 4920, y: 345, w: 125, h: 22, type: "arena", moveX: 65, speed: 2.1 },
        { x: 5340, y: 310, w: 155, h: 22, type: "arena" },
        ...makeStairs(6080, 3, 56, 42, 1),
        // クッパ城ボスアリーナの空中足場（2つ）
        { x: arenaStartX + 165, y: 344, w: 135, h: 22, type: "arena" },
        { x: arenaStartX + 590, y: 344, w: 135, h: 22, type: "arena" },
      ],
      fallingPlatforms: [
        { x: 715, y: 360, w: 110, h: 22 },
        { x: 2710, y: 330, w: 100, h: 22 },
        { x: 5755, y: 355, w: 105, h: 22 },
        { x: 5875, y: 320, w: 105, h: 22 },
      ],
      electrics: [
        { x: 1220, y: GROUND_Y - 16, w: 112, h: 16, period: 2.8, phase: 0.0 },
        { x: 3320, y: GROUND_Y - 16, w: 114, h: 16, period: 2.7, phase: 1.0 },
        { x: 5520, y: GROUND_Y - 16, w: 112, h: 16, period: 2.6, phase: 0.5 },
      ],
      // 🆕 クッパ城名物・回転ファイアバー！
      firebars: [
        { x: 1075, y: 325 - 38, length: 4, speed: 1.65, phase: 0.0 },
        { x: 2400, y: GROUND_Y - 38, length: 4, speed: -1.75, phase: 1.2 },
        { x: 3120, y: 315 - 38, length: 4, speed: 1.85, phase: 0.6 },
        { x: 4340, y: GROUND_Y - 38, length: 5, speed: -1.9, phase: 2.1 },
        { x: 5400, y: 310 - 38, length: 4, speed: 2.0, phase: 0.9 },
      ],
      blocks: [
        { x: 280, y: 336, kind: "question", reward: "coin" },
        { x: 1060, y: 195, kind: "question", reward: "heart" },
        { x: 2100, y: 336, kind: "question", reward: "star" },
        { x: 2940, y: 336, kind: "question", reward: "heart" },
        { x: 4110, y: 192, kind: "question", reward: "star" },
        { x: 4680, y: 336, kind: "question", reward: "heart" },
        { x: 6320, y: 336, kind: "question", reward: "heart" }, // ボス直前の最終回復！
      ],
      springs: [
        { x: 615, y: GROUND_Y - 22 },
        { x: 2495, y: GROUND_Y - 22 },
        { x: 4795, y: GROUND_Y - 22 },
        { x: 5655, y: GROUND_Y - 22 },
      ],
      coins: [
        ...coinArc(680, 300, 5, 190, 74),
        ...coinArc(1460, 290, 5, 220, 78),
        ...coinArc(2560, 285, 6, 260, 82),
        ...coinRow(3080, 270, 4),
        ...coinArc(3560, 285, 6, 260, 84),
        ...coinRow(4080, 260, 4),
        ...coinArc(4860, 285, 6, 280, 84),
        ...coinArc(5730, 275, 6, 260, 84),
      ],
      enemies: [
        mkShield(540, 360, 600),
        mkFire(770, 0.0),
        mkBomber(1040, 325 - 48),
        mkFire(1570, 1.1),
        mkDrone(1740, 200),
        mkShield(2060, 2000, 2220),
        mkFire(2690, 2.0),
        mkBomber(3095, 315 - 48),
        mkFire(3690, 0.5),
        mkDrone(3920, 195),
        mkShield(4220, 3860, 4300),
        mkFire(5000, 1.6),
        mkBomber(5375, 310 - 48),
        mkFire(5850, 2.4),
        mkDrone(6020, 195),
        mkShield(6270, 6250, 6420),
      ],
    };
  }

  window.STAGE_DEFS = {
    GROUND_Y,
    DIFFICULTY_CONFIG,
    buildStageData,
  };
})();
