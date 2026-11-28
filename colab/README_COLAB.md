# Google Colab × Blender 4.2 Cycles リアル3Dアセット生成ガイド

「ちびっこギャングをやっつけろ！ v2.0 DX」では、Google Colab 上の GPU で Blender 4.2 Cycles（PBR金属反射・ネオン発光・OpenImageDenoise）を回してリアルな3D素材を生成・差し替えできるパイプラインを搭載しています。

## 手順（3ステップ）

1. [Chibikko_Gang_Blender_Realistic_Pack.ipynb](./Chibikko_Gang_Blender_Realistic_Pack.ipynb) を Google Colab で開く（または GitHub から直接開く）。
2. メニューの **「ランタイム」→「ランタイムのタイプを変更」→「T4 GPU」** を選択。
3. セル 1 → 2 → 3 を順番に実行すると、`chibikko_blender_v3_pack.zip` が自動ダウンロードされます。
4. ZIP を解凍して中の PNG / `manifest.json` をリポジトリの `assets/blender/` に上書き配置すると、ゲーム右上のバッジが **「💎 超リアル3D (v3)」** に切り替わり、自動的に適用されます！

## 生成されるリアル3D素材（v3パック）
- `item_medal.png`：立体彫刻ゴールド＆ルビーの「隠しギャングメダル」
- `item_weapon_spread.png`：3連バレル・プラズマ3WAY砲コア
- `item_weapon_laser.png`：高出力コイル・貫通レーザーコア
- `hero_charge.png`：チャージエネルギー球を構えるリアル調ヒーロー
- `hero_drop.png`：流星ヒップドロップ衝撃リング状態のヒーロー
- `ground_tile.png`：濡れたアスファルト反射＋ネオン縁石タイル
