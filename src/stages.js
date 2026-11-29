/**
 * 全12ステージ（4ワールド×3面：オフィス／水道工事現場／南国＆氷洞／火山要塞）＆ 3面ごとボス定義（v4.0）
 * - スケボー完全廃止、新敵3種（exec / plumber / skater）、高圧水柱ギミック（geysers）追加
 * - ファイアバーとブロックの間隔バグを修正済み
 */
(() => {
  "use strict";

  const GROUND_Y = 468;
  const TOTAL_STAGES = 12;

  const DIFFICULTY_CONFIG = {
    easy: {
      key: "easy", label: "EASY", badgeColor: "#38ef7d",
      playerHp: 8, enemySpeedMul: 0.78, bulletSpeedMul: 0.75, shootIntervalMul: 1.35,
      bossHp: 40, bossSpeedMul: 0.82, switchUnlockRatio: 0.65, pitDamage: 1, coinsForHeal: 20, scoreMul: 0.8,
    },
    normal: {
      key: "normal", label: "NORMAL", badgeColor: "#ffd447",
      playerHp: 6, enemySpeedMul: 1.0, bulletSpeedMul: 1.0, shootIntervalMul: 1.0,
      bossHp: 58, bossSpeedMul: 1.0, switchUnlockRatio: 0.5, pitDamage: 1, coinsForHeal: 30, scoreMul: 1.0,
    },
    hard: {
      key: "hard", label: "HARD", badgeColor: "#ff3e7f",
      playerHp: 4, enemySpeedMul: 1.25, bulletSpeedMul: 1.3, shootIntervalMul: 0.75,
      bossHp: 82, bossSpeedMul: 1.24, switchUnlockRatio: 0.35, pitDamage: 2, coinsForHeal: 40, scoreMul: 1.5,
    },
  };

  const BOSS_PROFILES = {
    street: {
      id: "street",
      name: "ちびっこギャング（ストリート）",
      enragedName: "🔥 ちびっこギャング（激昂ショットガン）",
      outfitLabel: "レザー＆ショットガン",
      spriteKey: "bossStreet", enragedSpriteKey: "bossStreet",
      hpMul: 0.62, bgm: "boss", hasBridgeSwitch: false, auraColor: "rgba(255, 130, 56, 0.55)",
      introSpeech: "オフィス街は俺のシマだ！ショットガンをくらえ！！",
      angrySpeech: "チッ、やりやがる！散弾ブチかますぜ！！",
      defeatSpeech: "くそっ…水道工事現場で待ってろよぉ！！",
      warningSub: "ST3 ボス：ストリート衣装「ちびっこギャング」登場！！",
    },
    rooftop: {
      id: "rooftop",
      name: "ちびっこギャング（屋上マフィア）",
      enragedName: "🔥 ちびっこギャング（爆撃バズーカ）",
      outfitLabel: "黄金コート＆バズーカ",
      spriteKey: "bossRooftop", enragedSpriteKey: "bossRooftop",
      hpMul: 0.76, bgm: "boss", hasBridgeSwitch: false, auraColor: "rgba(255, 212, 71, 0.55)",
      introSpeech: "貯水タンクの屋上からバズーカで吹っ飛ばしてやるぜ！！",
      angrySpeech: "ミサイル＆爆撃フルスロットルだぁ！！",
      defeatSpeech: "ぐわっ…南国と氷の洞窟で返り討ちにしてやる！！",
      warningSub: "ST6 ボス：黄金コート＆バズーカ「ちびっこギャング」登場！！",
    },
    suit_elite: {
      id: "suit_elite",
      name: "ちびっこギャング（黒スーツ親分）",
      enragedName: "🔥 ちびっこギャング（氷結マシンガン暴走）",
      outfitLabel: "黒スーツ＆マシンガン",
      spriteKey: "bossSuit", enragedSpriteKey: "bossSuit",
      hpMul: 0.9, bgm: "boss", hasBridgeSwitch: false, auraColor: "rgba(56, 232, 255, 0.58)",
      introSpeech: "ここまで来るとはな！親分直々に相手してやる！！",
      angrySpeech: "氷の地下水道ごとハチの巣にしてやるぜェ！！",
      defeatSpeech: "ぐぬぬ…最終要塞で本気の姿を見せてやる！！",
      warningSub: "ST9 ボス：黒スーツ親分「ちびっこギャング」登場！！",
    },
    emperor: {
      id: "emperor",
      name: "ちびっこギャング（要塞総帥）",
      enragedName: "👑 皇帝ちびっこギャング（重装甲ガトリング）",
      outfitLabel: "黒スーツ → 皇帝アーマー",
      spriteKey: "bossSuit", enragedSpriteKey: "bossEmperor",
      hpMul: 1.12, bgm: "boss", hasBridgeSwitch: true, auraColor: "rgba(255, 42, 95, 0.64)",
      introSpeech: "道を開けろ！最終要塞の皇帝のお通りだ！！",
      angrySpeech: "いい加減にしろォォ！！皇帝アーマー装着だ！！",
      defeatSpeech: "おぼえてろよぉぉぉ〜！！",
      warningSub: "ST12 最終決戦：大ボス「ちびっこギャング」登場！！",
    },
  };

  const STAGE_CATALOG = [
    { id: 1,  world: 1, code: "1-1", name: "STAGE 1：高層オフィスフロア",     shortName: "1-1 オフィス", theme: "office",     bgm: "office",     bossProfile: null,         tag: "🏢 オフィス＆クレーマー幹部" },
    { id: 2,  world: 1, code: "1-2", name: "STAGE 2：残業サーバー＆連絡通路", shortName: "1-2 サーバー", theme: "office",     bgm: "office",     bossProfile: null,         tag: "⚡ 電流＆高速スケーター兵" },
    { id: 3,  world: 1, code: "1-3", name: "STAGE 3：オフィス最上階フロント", shortName: "1-3 ボス戦",   theme: "office",     bgm: "office",     bossProfile: "street",     tag: "🔫 BOSS：レザー衣装" },

    { id: 4,  world: 2, code: "2-1", name: "STAGE 4：水道工事現場パイプライン", shortName: "2-1 水道工事", theme: "waterworks", bgm: "waterworks", bossProfile: null,         tag: "🚧 高圧水柱＆配管ギャング" },
    { id: 5,  world: 2, code: "2-2", name: "STAGE 5：青空クラウド高架水道橋", shortName: "2-2 天空橋",   theme: "sky",        bgm: "sky",        bossProfile: null,         tag: "☁️ 跳ねる雲＆青空アスレチック" },
    { id: 6,  world: 2, code: "2-3", name: "STAGE 6：夕焼け貯水タンク屋上",   shortName: "2-3 ボス戦",   theme: "waterworks", bgm: "waterworks", bossProfile: "rooftop",    tag: "🚀 BOSS：黄金コート" },

    { id: 7,  world: 3, code: "3-1", name: "STAGE 7：南国ジャングル海岸",     shortName: "3-1 南国",     theme: "jungle",     bgm: "jungle",     bossProfile: null,         tag: "🌴 冒険島フルーツ＆転がる大岩" },
    { id: 8,  world: 3, code: "3-2", name: "STAGE 8：氷の地下貯水洞窟",       shortName: "3-2 氷洞",     theme: "ice",        bgm: "ice",        bossProfile: null,         tag: "🧊 ツルツル氷床＆配管敵" },
    { id: 9,  world: 3, code: "3-3", name: "STAGE 9：氷結地下神殿の強襲",     shortName: "3-3 ボス戦",   theme: "ice",        bgm: "ice",        bossProfile: "suit_elite", tag: "💼 BOSS：黒スーツ親分" },

    { id: 10, world: 4, code: "4-1", name: "STAGE 10：灼熱マグマ工事区域",    shortName: "4-1 火山",     theme: "castle",     bgm: "castle",     bossProfile: null,         tag: "🌋 溶岩＆火山弾＆強敵総出演" },
    { id: 11, world: 4, code: "4-2", name: "STAGE 11：鉄鎖の要塞回廊",        shortName: "4-2 要塞",     theme: "castle",     bgm: "castle",     bossProfile: null,         tag: "🔥 回転ファイア＆電流トラップ" },
    { id: 12, world: 4, code: "4-3", name: "STAGE 12：皇帝要塞・最終決戦",    shortName: "4-3 最終戦",   theme: "castle",     bgm: "castle",     bossProfile: "emperor",    tag: "👑 FINAL：皇帝アーマー変身" },
  ];

  function coinRow(startX, y, count, spacing = 36) {
    const arr = [];
    for (let i = 0; i < count; i++) arr.push({ x: startX + i * spacing, y });
    return arr;
  }

  function coinArc(startX, baseY, count, width, height) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      arr.push({ x: Math.round(startX + t * width), y: Math.round(baseY - Math.sin(t * Math.PI) * height) });
    }
    return arr;
  }

  function makeStairs(startX, steps, stepW = 56, stepH = 42, dir = 1) {
    const arr = [];
    for (let i = 0; i < steps; i++) {
      const idx = dir > 0 ? i : steps - 1 - i;
      const h = (idx + 1) * stepH;
      arr.push({ x: startX + i * stepW, y: GROUND_Y - h, w: stepW, h, type: "stair" });
    }
    return arr;
  }

  const mkGrunt = (x, minX, maxX) => ({ kind: "grunt", x, y: GROUND_Y - 48, patrolMin: minX, patrolMax: maxX });
  const mkShield = (x, minX, maxX) => ({ kind: "shield", x, y: GROUND_Y - 50, patrolMin: minX, patrolMax: maxX });
  const mkDrone = (x, y) => ({ kind: "drone", x, y });
  const mkBomber = (x, y) => ({ kind: "bomber", x, y });
  const mkFire = (x, phase = 0) => ({ kind: "fire", x, y: GROUND_Y + 45, phase });
  // 🆕 新敵3種
  const mkExec = (x, minX, maxX) => ({ kind: "exec", x, y: GROUND_Y - 50, patrolMin: minX, patrolMax: maxX });
  const mkPlumber = (x, minX, maxX) => ({ kind: "plumber", x, y: GROUND_Y - 50, patrolMin: minX, patrolMax: maxX });
  const mkSkater = (x, minX, maxX) => ({ kind: "skater", x, y: GROUND_Y - 48, patrolMin: minX, patrolMax: maxX });

  const FRUIT_KINDS = ["banana", "pine", "melon", "apple"];

  function buildStageData(stageNum) {
    const num = Math.max(1, Math.min(TOTAL_STAGES, stageNum));
    const meta = STAGE_CATALOG[num - 1];
    const world = meta.world;
    const theme = meta.theme;
    const sub = ((num - 1) % 3) + 1;
    const hasBoss = !!meta.bossProfile;
    const isFinalBridge = num === 12;

    const platType = theme === "castle" ? "arena" : theme === "office" ? "desk" : theme === "waterworks" ? "steel" : theme === "jungle" ? "crate" : "steel";

    const pits = [];
    const platforms = [];
    const fallingPlatforms = [];
    const electrics = [];
    const firebars = [];
    const pipes = [];
    const geysers = []; // 🆕 水道工事現場の高圧水柱ギミック（乗ると高く吹き上がる！）
    const iceZones = [];
    const boulderSpawners = [];
    const fruits = [];
    const blocks = [];
    const springs = [];
    const coins = [];
    const medals = [];
    const enemies = [];

    // 序盤スターターエリア（スケボーなし・武器／コイン／フルーツ）
    blocks.push(
      { x: 260, y: 336, kind: "question", reward: "coin" },
      { x: 300, y: 336, kind: "brick", reward: "coin" },
      { x: 340, y: 336, kind: "question", reward: "weapon_spread" }
    );
    coins.push(...coinRow(180, 412, 3));
    fruits.push({ x: 430, y: 392, kind: FRUIT_KINDS[(num + 0) % 4] });

    // --- SECTION 1 (520..1580) ---
    platforms.push(
      { x: 540, y: 365, w: 140, h: 22, type: theme === "sky" ? "cloud" : platType },
      { x: 770, y: 292, w: 150, h: 22, type: theme === "sky" ? "cloud" : platType },
      { x: 1005, y: 220, w: 150, h: 22, type: platType }
    );
    medals.push({ index: 0, x: 1065, y: 152 });
    blocks.push({ x: 1055, y: 112, kind: "question", reward: num % 2 === 1 ? "star" : "heart" });
    coins.push(...coinRow(1015, 178, 4));
    fruits.push({ x: 830, y: 248, kind: FRUIT_KINDS[(num + 1) % 4] });

    pipes.push({ x: 690, w: 58, h: 72, hasPlant: theme !== "office" || sub >= 2, period: 3.3, phase: 0.2 });

    // 水道工事現場ステージ名物：吹き上がる高圧水柱！
    if (theme === "waterworks") {
      geysers.push({ x: 910, w: 36, maxH: 175, period: 3.4, phase: 0.0 });
    }

    pits.push({ x1: 1210, x2: 1390 + world * 14 });
    if (theme === "sky") {
      platforms.push({ x: 1245, y: 348, w: 124, h: 22, type: "cloud", moveY: 42, speed: 1.75 });
    } else {
      fallingPlatforms.push({ x: 1238, y: 360, w: 118, h: 22 });
    }
    if (theme === "castle") enemies.push(mkFire(1300, 0.0));
    springs.push({ x: 1140, y: GROUND_Y - 22 });
    coins.push(...coinArc(1210, 305, 5, 190, 68));

    // テーマに合わせた敵バリエーション
    if (theme === "office") enemies.push(mkExec(600, 480, 670), mkShield(950, 820, 1110));
    else if (theme === "waterworks") enemies.push(mkPlumber(600, 480, 670), mkShield(960, 830, 1110));
    else enemies.push(mkGrunt(610, 480, 675), mkShield(950, 820, 1110));

    // --- SECTION 2 (1620..2740) ---
    if (theme === "ice") iceZones.push({ x1: 1580, x2: 2150 });
    platforms.push(...makeStairs(1620, 3, 56, 42, 1));
    if (theme === "jungle" || theme === "ice" || theme === "castle") {
      boulderSpawners.push({ x: 2480, triggerMinX: 1620, triggerMaxX: 2440, interval: Math.max(2.7, 3.8 - world * 0.2), speed: 235 + world * 20 });
    }
    pipes.push({ x: 1930, w: 58, h: 84, hasPlant: sub >= 2 || world >= 2, period: 3.0, phase: 1.1 });
    blocks.push(
      { x: 2060, y: 336, kind: "question", reward: "heart" },
      { x: 2100, y: 336, kind: "question", reward: "coin" }
    );
    fruits.push({ x: 1840, y: 392, kind: FRUIT_KINDS[(num + 2) % 4] });
    pits.push({ x1: 2220, x2: 2440 + world * 14 });
    platforms.push({ x: 2265, y: 344, w: 124, h: 22, type: theme === "sky" ? "cloud" : platType, moveY: 46, speed: 1.8 + world * 0.1 });
    if (theme === "castle") enemies.push(mkFire(2330, 1.1));
    coins.push(...coinArc(2220, 296, 5, 220, 74));
    enemies.push(mkDrone(1810, 210), theme === "office" || theme === "sky" ? mkSkater(2080, 2000, 2200) : mkGrunt(2110, 2005, 2195));

    const cp1 = 2640;

    // --- SECTION 3 (2780..3960) ---
    if (theme === "ice") iceZones.push({ x1: 2740, x2: 3420 });
    if (theme === "office" || theme === "waterworks" || world >= 3) {
      electrics.push({ x: 2790, y: GROUND_Y - 16, w: 108, h: 16, period: Math.max(2.5, 3.2 - world * 0.14), phase: 0.3 });
    }
    if (theme === "waterworks") {
      geysers.push({ x: 3110, w: 36, maxH: 185, period: 3.1, phase: 1.2 });
    }
    platforms.push(
      { x: 2980, y: 356, w: 150, h: 22, type: platType },
      { x: 3210, y: 280, w: 165, h: 22, type: theme === "sky" ? "cloud" : platType }
    );
    // バグ修正済み：ファイアバーはブロック(x:3265)と干渉しない離れた位置(x:3400地上)に配置！
    if (theme === "ice" || theme === "castle") {
      firebars.push({ x: 3395, y: GROUND_Y - 38, length: 4, speed: 1.65 + world * 0.1, phase: 0.5 });
    }
    blocks.push(
      { x: 3035, y: 242, kind: "question", reward: "weapon_laser" },
      { x: 3265, y: 166, kind: "question", reward: "star" }
    );
    fruits.push({ x: 3255, y: 234, kind: FRUIT_KINDS[(num + 3) % 4] });

    pits.push({ x1: 3500, x2: 3740 + world * 14 });
    platforms.push({ x: 3555, y: 342, w: 132, h: 22, type: theme === "sky" ? "cloud" : platType, moveX: 56, speed: 1.65 + world * 0.1 });
    medals.push({ index: 1, x: 3600, y: 196 });
    if (theme === "castle") enemies.push(mkFire(3615, 0.7));
    coins.push(...coinArc(3500, 286, 6, 250, 78));
    enemies.push(
      theme === "waterworks" || theme === "ice" ? mkPlumber(3080, 2940, 3360) : mkExec(3080, 2940, 3360),
      mkDrone(3420, 198),
      mkBomber(3240, 280 - 48)
    );

    // --- SECTION 4 (3900..5080) ---
    pipes.push({ x: 3920, w: 58, h: 78, hasPlant: true, period: 2.9, phase: 0.4 });
    platforms.push(
      { x: 4080, y: 348, w: 150, h: 22, type: platType },
      { x: 4320, y: 270, w: 155, h: 22, type: theme === "sky" ? "cloud" : platType }
    );
    if (theme === "jungle" || theme === "ice" || theme === "castle") {
      boulderSpawners.push({ x: 4860, triggerMinX: 4020, triggerMaxX: 4820, interval: Math.max(2.5, 3.5 - world * 0.18), speed: 255 + world * 18 });
    }
    if (theme === "waterworks") {
      geysers.push({ x: 4510, w: 36, maxH: 195, period: 2.9, phase: 0.6 });
    } else if (world >= 2 || sub >= 2) {
      electrics.push({ x: 4460, y: GROUND_Y - 16, w: 112, h: 16, period: Math.max(2.4, 3.0 - world * 0.12), phase: 1.1 });
    }
    if (theme === "castle") {
      firebars.push({ x: 4240, y: GROUND_Y - 38, length: 4, speed: -1.8, phase: 1.4 });
    }
    blocks.push(
      { x: 4135, y: 232, kind: "question", reward: "heart" },
      { x: 4375, y: 156, kind: "question", reward: "coin" }
    );
    fruits.push({ x: 4360, y: 225, kind: FRUIT_KINDS[num % 4] });

    pits.push({ x1: 4650, x2: 4920 });
    fallingPlatforms.push(
      { x: 4682, y: 356, w: 108, h: 22 },
      { x: 4808, y: 320, w: 108, h: 22 }
    );
    springs.push({ x: 4585, y: GROUND_Y - 22 });
    coins.push(...coinArc(4650, 282, 6, 260, 82));
    enemies.push(mkSkater(4180, 4010, 4430), mkBomber(4355, 270 - 48), mkDrone(4740, 190));

    const cp2 = 5020;

    // --- SECTION 5 (5140..6160) ---
    if (theme === "ice") iceZones.push({ x1: 5120, x2: 5720 });
    platforms.push(
      { x: 5220, y: 352, w: 150, h: 22, type: theme === "sky" ? "cloud" : platType },
      { x: 5450, y: 274, w: 155, h: 22, type: platType }
    );
    medals.push({ index: 2, x: 5510, y: 120 });
    blocks.push(
      { x: 5100, y: 336, kind: "question", reward: "heart" },
      { x: 5500, y: 160, kind: "question", reward: "star" }
    );
    fruits.push({ x: 5495, y: 230, kind: FRUIT_KINDS[(num + 1) % 4] });
    if (theme === "castle") {
      firebars.push({ x: 5620, y: GROUND_Y - 38, length: 4, speed: 1.9, phase: 0.8 });
    }

    pits.push({ x1: 5750, x2: 6010 });
    fallingPlatforms.push(
      { x: 5780, y: 356, w: 104, h: 22 },
      { x: 5900, y: 322, w: 104, h: 22 }
    );
    if (theme === "castle") enemies.push(mkFire(5880, 1.8));
    springs.push({ x: 5685, y: GROUND_Y - 22 });
    coins.push(...coinArc(5750, 278, 6, 260, 84));
    enemies.push(
      theme === "office" ? mkExec(5310, 5140, 5600) : theme === "waterworks" ? mkPlumber(5310, 5140, 5600) : mkShield(5310, 5140, 5600),
      mkDrone(5580, 185)
    );

    // --- クライマックス（ST3/6/9/12 ボス戦 or ゴール大階段） ---
    let worldWidth = 7100, goalX = 6740, bossArena = null;

    if (isFinalBridge) {
      const arenaStartX = 6260;
      worldWidth = arenaStartX + 960;
      goalX = null;
      bossArena = {
        startX: arenaStartX, bridgeStartX: arenaStartX + 130, bridgeEndX: arenaStartX + 760,
        switchX: arenaStartX + 820, profileId: meta.bossProfile, isMidBoss: false,
      };
      pits.push({ x1: arenaStartX + 130, x2: arenaStartX + 760, isBridgePit: true });
      blocks.push({ x: 6140, y: 336, kind: "question", reward: "heart" });
      platforms.push(
        { x: arenaStartX + 165, y: 344, w: 135, h: 22, type: "arena" },
        { x: arenaStartX + 590, y: 344, w: 135, h: 22, type: "arena" }
      );
    } else if (hasBoss) {
      const arenaStartX = 6240;
      worldWidth = 8240;
      goalX = 7900;
      bossArena = {
        startX: arenaStartX, bridgeStartX: arenaStartX + 32, bridgeEndX: arenaStartX + 928,
        switchX: null, profileId: meta.bossProfile, isMidBoss: true,
      };
      blocks.push({ x: 6120, y: 336, kind: "question", reward: "heart" });
      platforms.push(
        { x: arenaStartX + 155, y: 342, w: 145, h: 22, type: theme === "sky" ? "cloud" : platType },
        { x: arenaStartX + 615, y: 342, w: 145, h: 22, type: theme === "sky" ? "cloud" : platType },
        ...makeStairs(7480, 4, 58, 44, 1)
      );
      coins.push(...coinArc(7680, 248, 5, 170, 65));
    } else {
      pipes.push({ x: 6140, w: 58, h: 74, hasPlant: true, period: 3.1, phase: 0.7 });
      platforms.push(...makeStairs(6320, 4, 58, 44, 1));
      coins.push(...coinArc(6520, 248, 5, 170, 65));
    }

    return {
      id: num, world, code: meta.code, name: meta.name, shortName: meta.shortName,
      theme, bgm: meta.bgm, worldWidth, checkpoints: [cp1, cp2], goalX, bossArena,
      medals, pits, platforms, fallingPlatforms, electrics, firebars, pipes, geysers,
      iceZones, boulderSpawners, fruits, blocks, springs, coins, enemies,
    };
  }

  window.STAGE_DEFS = {
    GROUND_Y, TOTAL_STAGES, DIFFICULTY_CONFIG, BOSS_PROFILES, STAGE_CATALOG, buildStageData,
  };
})();
