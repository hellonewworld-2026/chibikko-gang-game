/**
 * 全12ステージ（4ワールド×3ステージ）＆ 3ステージごとボス定義モジュール（v3.0）
 * - マリオ＆高橋名人の冒険島風ギミック：スケートボード、フルーツ、転がる大岩、土管＆パックン、氷床、雲リフト
 * - 3面ごと（ST3・ST6・ST9・ST12）に服装と武器を変えた「ちびっこギャング」が登場！
 */
(() => {
  "use strict";

  const GROUND_Y = 468;
  const TOTAL_STAGES = 12;

  const DIFFICULTY_CONFIG = {
    easy: {
      key: "easy",
      label: "EASY",
      badgeColor: "#38ef7d",
      playerHp: 8,
      enemySpeedMul: 0.78,
      bulletSpeedMul: 0.75,
      shootIntervalMul: 1.35,
      bossHp: 40,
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
      bossHp: 58,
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
      enemySpeedMul: 1.25,
      bulletSpeedMul: 1.3,
      shootIntervalMul: 0.75,
      bossHp: 82,
      bossSpeedMul: 1.24,
      switchUnlockRatio: 0.35,
      pitDamage: 2,
      coinsForHeal: 40,
      scoreMul: 1.5,
    },
  };

  // =========================================================
  // ボス衣装＆武器プロファイル（3ステージごと：ST3 / ST6 / ST9 / ST12）
  // =========================================================
  const BOSS_PROFILES = {
    street: {
      id: "street",
      name: "ちびっこギャング（ストリート）",
      enragedName: "🔥 ちびっこギャング（激昂ショットガン）",
      outfitLabel: "レザー＆ショットガン",
      spriteKey: "bossStreet",
      enragedSpriteKey: "bossStreet",
      hpMul: 0.62,
      bgm: "boss",
      hasBridgeSwitch: false,
      auraColor: "rgba(255, 130, 56, 0.55)",
      introSpeech: "南国のシマは俺のものだ！ショットガンをくらえ！！",
      angrySpeech: "チッ、サラリーマンめ！散弾ブチかますぜ！！",
      defeatSpeech: "くそっ…次のワールドで待ってろよぉ！！",
      warningSub: "ST3 ボス：ストリート衣装「ちびっこギャング」登場！！",
    },
    rooftop: {
      id: "rooftop",
      name: "ちびっこギャング（屋上マフィア）",
      enragedName: "🔥 ちびっこギャング（爆撃バズーカ）",
      outfitLabel: "黄金コート＆バズーカ",
      spriteKey: "bossRooftop",
      enragedSpriteKey: "bossRooftop",
      hpMul: 0.76,
      bgm: "boss",
      hasBridgeSwitch: false,
      auraColor: "rgba(255, 212, 71, 0.55)",
      introSpeech: "天空の屋上からバズーカで吹っ飛ばしてやるぜ！！",
      angrySpeech: "ミサイル＆爆撃フルスロットルだぁ！！",
      defeatSpeech: "ぐわっ…氷の洞窟で凍らせてやるからな！！",
      warningSub: "ST6 ボス：黄金コート＆バズーカ「ちびっこギャング」登場！！",
    },
    suit_elite: {
      id: "suit_elite",
      name: "ちびっこギャング（黒スーツ親分）",
      enragedName: "🔥 ちびっこギャング（氷結マシンガン暴走）",
      outfitLabel: "黒スーツ＆マシンガン",
      spriteKey: "bossSuit",
      enragedSpriteKey: "bossSuit",
      hpMul: 0.9,
      bgm: "boss",
      hasBridgeSwitch: false,
      auraColor: "rgba(56, 232, 255, 0.58)",
      introSpeech: "ここまで来るとはな！親分直々に相手してやる！！",
      angrySpeech: "氷の神殿ごとハチの巣にしてやるぜェ！！",
      defeatSpeech: "ぐぬぬ…最終要塞で本気の姿を見せてやる！！",
      warningSub: "ST9 ボス：黒スーツ親分「ちびっこギャング」登場！！",
    },
    emperor: {
      id: "emperor",
      name: "ちびっこギャング（要塞総帥）",
      enragedName: "👑 皇帝ちびっこギャング（重装甲ガトリング）",
      outfitLabel: "黒スーツ → 皇帝アーマー",
      spriteKey: "bossSuit",
      enragedSpriteKey: "bossEmperor",
      hpMul: 1.12,
      bgm: "boss",
      hasBridgeSwitch: true,
      auraColor: "rgba(255, 42, 95, 0.64)",
      introSpeech: "道を開けろ！最終要塞の皇帝のお通りだ！！",
      angrySpeech: "いい加減にしろォォ！！皇帝アーマー装着だ！！",
      defeatSpeech: "おぼえてろよぉぉぉ〜！！",
      warningSub: "ST12 最終決戦：大ボス「ちびっこギャング」登場！！",
    },
  };

  // =========================================================
  // 全12ステージカタログ（タイトル画面・ステージ選択用メタ情報）
  // =========================================================
  const STAGE_CATALOG = [
    { id: 1,  world: 1, code: "1-1", name: "STAGE 1：南国ネオン海岸",       shortName: "1-1 海岸",   theme: "jungle", bgm: "jungle", bossProfile: null,         tag: "🌴 冒険島風・スケボー初登場" },
    { id: 2,  world: 1, code: "1-2", name: "STAGE 2：ジャングル大岩渓谷",   shortName: "1-2 渓谷",   theme: "jungle", bgm: "jungle", bossProfile: null,         tag: "🪨 転がる大岩＆土管パックン" },
    { id: 3,  world: 1, code: "1-3", name: "STAGE 3：路地裏ビーチの対決",   shortName: "1-3 ボス戦", theme: "jungle", bgm: "jungle", bossProfile: "street",     tag: "🔫 BOSS：レザー衣装" },

    { id: 4,  world: 2, code: "2-1", name: "STAGE 4：青空クラウドロード",   shortName: "2-1 天空",   theme: "sky",    bgm: "sky",    bossProfile: null,         tag: "☁️ 跳ねる雲＆青空アスレチック" },
    { id: 5,  world: 2, code: "2-2", name: "STAGE 5：高層ビル・スカイリフト", shortName: "2-2 屋上", theme: "sky",    bgm: "sky",    bossProfile: null,         tag: "🏙️ 連続リフト＆大岩ラン" },
    { id: 6,  world: 2, code: "2-3", name: "STAGE 6：夕焼け屋上の決闘",     shortName: "2-3 ボス戦", theme: "sky",    bgm: "sky",    bossProfile: "rooftop",    tag: "🚀 BOSS：黄金コート" },

    { id: 7,  world: 3, code: "3-1", name: "STAGE 7：ツルツル氷の洞窟",     shortName: "3-1 氷洞",   theme: "ice",    bgm: "ice",    bossProfile: null,         tag: "🧊 ツルツル氷床＆つらら遺跡" },
    { id: 8,  world: 3, code: "3-2", name: "STAGE 8：古代遺跡の転石回廊",   shortName: "3-2 遺跡",   theme: "ice",    bgm: "ice",    bossProfile: null,         tag: "🪨 氷の大岩＆回転ファイア" },
    { id: 9,  world: 3, code: "3-3", name: "STAGE 9：氷結神殿の強襲",       shortName: "3-3 ボス戦", theme: "ice",    bgm: "ice",    bossProfile: "suit_elite", tag: "💼 BOSS：黒スーツ親分" },

    { id: 10, world: 4, code: "4-1", name: "STAGE 10：灼熱マグマ街道",      shortName: "4-1 火山",   theme: "castle", bgm: "castle", bossProfile: null,         tag: "🌋 溶岩＆火山弾＆スケボー疾走" },
    { id: 11, world: 4, code: "4-2", name: "STAGE 11：鉄鎖の要塞回廊",      shortName: "4-2 要塞",   theme: "castle", bgm: "castle", bossProfile: null,         tag: "🔥 回転ファイア＆電流トラップ" },
    { id: 12, world: 4, code: "4-3", name: "STAGE 12：皇帝要塞・最終決戦",  shortName: "4-3 最終戦", theme: "castle", bgm: "castle", bossProfile: "emperor",    tag: "👑 FINAL：皇帝アーマー変身" },
  ];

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

  // フルーツ配置ヘルパー（冒険島風：banana / pine / melon / apple）
  const FRUIT_KINDS = ["banana", "pine", "melon", "apple"];

  // =========================================================
  // 全12ステージ ジェネレーター（手組みセクション合成で全12面が明確に異なる構成！）
  // =========================================================
  function buildStageData(stageNum) {
    const num = Math.max(1, Math.min(TOTAL_STAGES, stageNum));
    const meta = STAGE_CATALOG[num - 1];
    const world = meta.world;
    const sub = ((num - 1) % 3) + 1; // 1, 2, 3
    const hasBoss = !!meta.bossProfile;
    const isFinalBridge = num === 12;

    const platType = world === 4 ? "arena" : world === 1 ? "crate" : "steel";

    const pits = [];
    const platforms = [];
    const fallingPlatforms = [];
    const electrics = [];
    const firebars = [];
    const pipes = [];       // 🆕 マリオ風土管＆飛び出しパックン
    const iceZones = [];    // 🆕 ツルツル氷床
    const boulderSpawners = []; // 🆕 高橋名人の冒険島風・転がる大岩
    const fruits = [];      // 🆕 冒険島風フルーツ
    const blocks = [];
    const springs = [];
    const coins = [];
    const medals = [];
    const enemies = [];

    // 序盤スターターエリア（全ステージで最初にお楽しみブロック＆フルーツ）
    blocks.push(
      { x: 260, y: 336, kind: "question", reward: "coin" },
      { x: 300, y: 336, kind: "brick", reward: "coin" },
      { x: 340, y: 336, kind: "question", reward: sub === 1 ? "skateboard" : "weapon_spread" }
    );
    coins.push(...coinRow(180, 412, 3));
    fruits.push({ x: 430, y: 392, kind: FRUIT_KINDS[(num + 0) % 4] });

    // セクション構成（全5セクションで 5,600〜6,800px のテンポ良い冒険コース！）
    // セクション1: x = 520..1580
    // セクション2: x = 1660..2740  (チェックポイント1: 2780)
    // セクション3: x = 2880..3960
    // セクション4: x = 4060..5140  (チェックポイント2: 5180)
    // セクション5: x = 5280..6260 → ボスアリーナ or ゴール大階段！

    // --- SECTION 1 (520..1580) ---
    platforms.push(
      { x: 540, y: 365, w: 140, h: 22, type: world === 2 ? "cloud" : platType },
      { x: 770, y: 292, w: 150, h: 22, type: world === 2 ? "cloud" : "crate" },
      { x: 1005, y: 220, w: 150, h: 22, type: platType }
    );
    // メダル1（高空ボーナスルート）
    medals.push({ index: 0, x: 1065, y: 152 });
    blocks.push({ x: 1055, y: 112, kind: "question", reward: num % 2 === 1 ? "star" : "heart" });
    coins.push(...coinRow(1015, 178, 4));
    fruits.push({ x: 830, y: 248, kind: FRUIT_KINDS[(num + 1) % 4] });

    // マリオ風土管＆飛び出しパックン（全ワールドで活躍！）
    pipes.push({ x: 690, w: 58, h: 72, hasPlant: true, period: 3.3, phase: 0.2 });

    // 落とし穴1＋ギミック（ワールドで差別化）
    pits.push({ x1: 1210, x2: 1390 + world * 15 });
    if (world === 2) {
      platforms.push({ x: 1245, y: 348, w: 120, h: 22, type: "cloud", moveY: 42, speed: 1.8 });
    } else {
      fallingPlatforms.push({ x: 1238, y: 360, w: 118, h: 22 });
    }
    if (world === 4) enemies.push(mkFire(1300, 0.0));
    springs.push({ x: 1140, y: GROUND_Y - 22 });
    coins.push(...coinArc(1210, 305, 5, 190, 68));
    enemies.push(mkGrunt(610, 480, 675), mkShield(950, 820, 1110));

    // --- SECTION 2 (1620..2740) ---
    if (world === 3) {
      iceZones.push({ x1: 1580, x2: 2150 });
    }
    platforms.push(...makeStairs(1620, 3, 56, 42, 1));
    if (sub >= 2 || world >= 2) {
      // 転がる大岩スポーナー（高橋名人の冒険島オマージュ！）
      boulderSpawners.push({ x: 2480, triggerMinX: 1620, triggerMaxX: 2440, interval: Math.max(2.6, 3.8 - world * 0.25), speed: 235 + world * 22 });
    }
    pipes.push({ x: 1930, w: 58, h: 86, hasPlant: sub >= 2 || world >= 3, period: 3.0, phase: 1.1 });
    blocks.push(
      { x: 2060, y: 336, kind: "question", reward: "heart" },
      { x: 2100, y: 336, kind: "question", reward: sub === 2 ? "skateboard" : "coin" }
    );
    fruits.push({ x: 1840, y: 392, kind: FRUIT_KINDS[(num + 2) % 4] });
    pits.push({ x1: 2220, x2: 2440 + world * 15 });
    platforms.push({ x: 2265, y: 344, w: 122, h: 22, type: world === 2 ? "cloud" : platType, moveY: 48, speed: 1.85 + world * 0.12 });
    if (world === 4) enemies.push(mkFire(2330, 1.1));
    coins.push(...coinArc(2220, 296, 5, 220, 74));
    enemies.push(mkDrone(1810, 210), mkGrunt(2110, 2005, 2195));

    // 中間チェックポイント 1
    const cp1 = 2640;

    // --- SECTION 3 (2780..3960) ---
    if (world === 3) {
      iceZones.push({ x1: 2740, x2: 3420 });
    }
    if (world >= 2 || sub === 3) {
      electrics.push({ x: 2790, y: GROUND_Y - 16, w: 108, h: 16, period: Math.max(2.5, 3.2 - world * 0.15), phase: 0.3 });
    }
    platforms.push(
      { x: 2980, y: 356, w: 150, h: 22, type: platType },
      { x: 3210, y: 280, w: 155, h: 22, type: world === 2 ? "cloud" : "crate" }
    );
    if (world >= 3) {
      firebars.push({ x: 3270, y: 280 - 38, length: 4, speed: 1.6 + world * 0.12, phase: 0.5 });
    }
    blocks.push(
      { x: 3035, y: 242, kind: "question", reward: "weapon_laser" },
      { x: 3265, y: 168, kind: "question", reward: "star" }
    );
    fruits.push({ x: 3255, y: 234, kind: FRUIT_KINDS[(num + 3) % 4] });

    pits.push({ x1: 3480, x2: 3730 + world * 15 });
    platforms.push({ x: 3545, y: 342, w: 130, h: 22, type: world === 2 ? "cloud" : platType, moveX: 58, speed: 1.7 + world * 0.12 });
    medals.push({ index: 1, x: 3590, y: 196 }); // メダル2
    if (world === 4) enemies.push(mkFire(3605, 0.7));
    coins.push(...coinArc(3480, 286, 6, 250, 78));
    enemies.push(mkShield(3080, 2940, 3420), mkDrone(3400, 198), mkBomber(3240, 280 - 48));

    // --- SECTION 4 (3900..5080) ---
    pipes.push({ x: 3920, w: 58, h: 78, hasPlant: true, period: 2.9, phase: 0.4 });
    platforms.push(
      { x: 4080, y: 348, w: 150, h: 22, type: platType },
      { x: 4320, y: 270, w: 155, h: 22, type: world === 2 ? "cloud" : "crate" }
    );
    if (world === 1 || world === 3 || world === 4) {
      boulderSpawners.push({ x: 4860, triggerMinX: 4020, triggerMaxX: 4820, interval: Math.max(2.4, 3.5 - world * 0.2), speed: 255 + world * 20 });
    }
    if (world >= 2) {
      electrics.push({ x: 4460, y: GROUND_Y - 16, w: 112, h: 16, period: Math.max(2.4, 3.0 - world * 0.12), phase: 1.1 });
    }
    if (world === 4 || (world === 3 && sub >= 2)) {
      firebars.push({ x: 4140, y: 348 - 38, length: 4, speed: -1.8, phase: 1.4 });
    }
    blocks.push(
      { x: 4135, y: 232, kind: "question", reward: "heart" },
      { x: 4375, y: 158, kind: "question", reward: "skateboard" }
    );
    fruits.push({ x: 4360, y: 225, kind: FRUIT_KINDS[num % 4] });

    pits.push({ x1: 4650, x2: 4920 });
    fallingPlatforms.push(
      { x: 4682, y: 356, w: 108, h: 22 },
      { x: 4808, y: 320, w: 108, h: 22 }
    );
    springs.push({ x: 4585, y: GROUND_Y - 22 });
    coins.push(...coinArc(4650, 282, 6, 260, 82));
    enemies.push(mkGrunt(4200, 4010, 4430), mkBomber(4355, 270 - 48), mkDrone(4740, 190));

    // 中間チェックポイント 2
    const cp2 = 5020;

    // --- SECTION 5 (5140..6160) ---
    if (world === 3) {
      iceZones.push({ x1: 5120, x2: 5720 });
    }
    platforms.push(
      { x: 5220, y: 352, w: 150, h: 22, type: world === 2 ? "cloud" : platType },
      { x: 5450, y: 274, w: 155, h: 22, type: platType }
    );
    medals.push({ index: 2, x: 5510, y: 120 }); // メダル3
    blocks.push(
      { x: 5100, y: 336, kind: "question", reward: "heart" },
      { x: 5500, y: 162, kind: "question", reward: "star" }
    );
    fruits.push({ x: 5495, y: 230, kind: FRUIT_KINDS[(num + 1) % 4] });
    if (world === 4) {
      firebars.push({ x: 5510, y: 274 - 38, length: 4, speed: 1.95, phase: 0.8 });
    }

    pits.push({ x1: 5750, x2: 6010 });
    fallingPlatforms.push(
      { x: 5780, y: 356, w: 104, h: 22 },
      { x: 5900, y: 322, w: 104, h: 22 }
    );
    if (world === 4) enemies.push(mkFire(5880, 1.8));
    springs.push({ x: 5685, y: GROUND_Y - 22 });
    coins.push(...coinArc(5750, 278, 6, 260, 84));
    enemies.push(mkShield(5310, 5140, 5640), mkDrone(5580, 185));

    // --- クライマックス（ボス戦ステージ：ST3/6/9/12 or 通常ゴール大階段） ---
    let worldWidth = 7100;
    let goalX = 6740;
    let bossArena = null;

    if (isFinalBridge) {
      // STAGE 12：最終要塞 溶岩つり橋決戦！
      const arenaStartX = 6260;
      worldWidth = arenaStartX + 960;
      goalX = null;
      bossArena = {
        startX: arenaStartX,
        bridgeStartX: arenaStartX + 130,
        bridgeEndX: arenaStartX + 760,
        switchX: arenaStartX + 820,
        profileId: meta.bossProfile,
        isMidBoss: false,
      };
      pits.push({ x1: arenaStartX + 130, x2: arenaStartX + 760, isBridgePit: true });
      blocks.push({ x: 6140, y: 336, kind: "question", reward: "heart" });
      platforms.push(
        { x: arenaStartX + 165, y: 344, w: 135, h: 22, type: "arena" },
        { x: arenaStartX + 590, y: 344, w: 135, h: 22, type: "arena" }
      );
    } else if (hasBoss) {
      // STAGE 3 / 6 / 9：3面ごとのボス戦 → 撃破後にゴールポールへ！
      const arenaStartX = 6240;
      worldWidth = 8240;
      goalX = 7900;
      bossArena = {
        startX: arenaStartX,
        bridgeStartX: arenaStartX + 32,
        bridgeEndX: arenaStartX + 928,
        switchX: null,
        profileId: meta.bossProfile,
        isMidBoss: true,
      };
      blocks.push({ x: 6120, y: 336, kind: "question", reward: "heart" });
      platforms.push(
        { x: arenaStartX + 155, y: 342, w: 145, h: 22, type: world === 2 ? "cloud" : platType },
        { x: arenaStartX + 615, y: 342, w: 145, h: 22, type: world === 2 ? "cloud" : platType },
        ...makeStairs(7480, 4, 58, 44, 1)
      );
      coins.push(...coinArc(7680, 248, 5, 170, 65));
    } else {
      // 通常ステージ（ST1,2,4,5,7,8,10,11）：大階段＆ゴールポール！
      pipes.push({ x: 6140, w: 58, h: 74, hasPlant: true, period: 3.1, phase: 0.7 });
      platforms.push(...makeStairs(6320, 4, 58, 44, 1));
      coins.push(...coinArc(6520, 248, 5, 170, 65));
    }

    return {
      id: num,
      world,
      code: meta.code,
      name: meta.name,
      shortName: meta.shortName,
      theme: meta.theme,
      bgm: meta.bgm,
      worldWidth,
      checkpoints: [cp1, cp2],
      goalX,
      bossArena,
      medals,
      pits,
      platforms,
      fallingPlatforms,
      electrics,
      firebars,
      pipes,
      iceZones,
      boulderSpawners,
      fruits,
      blocks,
      springs,
      coins,
      enemies,
    };
  }

  window.STAGE_DEFS = {
    GROUND_Y,
    TOTAL_STAGES,
    DIFFICULTY_CONFIG,
    BOSS_PROFILES,
    STAGE_CATALOG,
    buildStageData,
  };
})();
