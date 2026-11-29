# Google Colab × Blender 4.2 Cycles リアル3D背景・アイテム生成ガイド (v4.0)

「ちびっこギャングをやっつけろ！ v4.0」では、Google Colab 上の GPU で Blender 4.2 Cycles（PBR金属反射・ガラス屈折・OpenImageDenoise・AgX）を回して、**リアルなステージ背景＆3Dアイテム** を一括レンダリングして差し替えられるパイプラインを搭載しています。

## 手順（3ステップ）

1. [Chibikko_Gang_Blender_Realistic_Pack.ipynb](./Chibikko_Gang_Blender_Realistic_Pack.ipynb) を Google Colab で開く。
2. メニューの **「ランタイム」→「ランタイムのタイプを変更」→「T4 GPU」** を選択。
3. セル 1 → 2 → 3 を順番に実行すると、全11種のリアル3D素材がレンダリングされ、Google Drive の **`マイドライブ/ちびっこギャング/blender_v4_out`** への保存 ＆ `chibikko_blender_v4_pack.zip` のダウンロードが自動で行われます。
4. 生成された PNG / `manifest.json` をリポジトリの `assets/blender/` に配置すると、ゲーム右上のバッジが **「💎 超リアル3D (Blender)」** に切り替わり、オフィス・水道工事現場・ジャングル・氷河のリアル背景と3Dフルーツ・安全コーンが自動適用されます！

## 生成されるリアル3D素材（v4.0パック 全11種）
### ワイド背景（960×540 Cycles PBR）
- `bg_office_far.png`：W1 高層オフィスビル室内＆窓外の超高層ビル群
- `bg_waterworks_far.png`：W2 水道局・大規模水道管工事現場（青色本管・配水塔・タワークレーン・噴き出す水柱）
- `bg_jungle_far.png`：W3 南国ジャングル＆古代石造遺跡と滝
- `bg_ice_far.png`：W3 透明クリスタル氷河洞窟（ガラス屈折PBR氷柱）

### 3Dアイテム＆小道具（512×512 RGBA Cycles PBR）
- `item_fruit_apple.png`：光沢リアル3Dリンゴ
- `item_fruit_banana.png`：光沢リアル3Dバナナ
- `prop_cone.png`：反射テープ付き工事用カラーコーン
- `item_medal.png`：立体彫刻ゴールド＆ルビーの「隠しギャングメダル」
- `item_weapon_spread.png`：3連バレル・プラズマ3WAY砲コア
- `item_weapon_laser.png`：高出力コイル・貫通レーザー／ハイドロコア
- `ground_tile.png`：濡れたアスファルト反射＋ネオン縁石タイル
