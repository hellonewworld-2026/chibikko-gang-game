"""
ちびっこギャングをやっつけろ！ v2.0 DX
Google Colab × Blender 4.2 Cycles リアル3Dアセット一括レンダリングスクリプト

使い方（Google Colab上）:
    blender --background --python colab/blender_realistic_pack.py -- --output ./out_blender_v3 --samples 64

特徴:
- Cycles GPU (OPTIX / CUDA) 自動有効化 + OpenImageDenoise
- リアルPBRシェーダー（金属反射・マイクロノイズ凹凸・クリアコート・ネオン発光）
- 生成されたPNG一式を assets/blender/ へ配置するとゲームが自動で「💎 超リアル3D (v3)」モードへ切り替わります。
"""

import os
import sys
import json
import math
import argparse
import bpy


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="./out_blender_v3", help="出力フォルダ")
    parser.add_argument("--samples", type=int, default=64, help="Cyclesサンプル数（推奨48〜96）")
    parser.add_argument("--res", type=int, default=512, help="スプライト解像度")
    return parser.parse_args(argv)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=64, res_x=512, res_y=512, transparent=True):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass

    # Colab GPU (CUDA / OPTIX) 自動検出
    prefs = bpy.context.preferences.addons.get("cycles")
    gpu_enabled = False
    if prefs:
        cprefs = prefs.preferences
        for compute_type in ("OPTIX", "CUDA"):
            try:
                cprefs.compute_device_type = compute_type
                cprefs.get_devices()
                for dev in cprefs.devices:
                    if dev.type in ("CUDA", "OPTIX"):
                        dev.use = True
                        gpu_enabled = True
                if gpu_enabled:
                    break
            except Exception:
                continue
    scene.cycles.device = "GPU" if gpu_enabled else "CPU"

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.render.film_transparent = transparent
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    scene.view_settings.look = "Medium High Contrast" if scene.view_settings.view_transform == "Filmic" else "None"


def setup_studio_lighting(rim_color=(0.22, 0.9, 1.0), key_energy=900):
    # キーライト
    bpy.ops.object.light_add(type="AREA", location=(4.5, -5.0, 5.2))
    key = bpy.context.active_object
    key.data.energy = key_energy
    key.data.size = 4.0
    key.data.color = (1.0, 0.96, 0.9)
    key.rotation_euler = (math.radians(52), 0, math.radians(38))

    # フィルライト
    bpy.ops.object.light_add(type="AREA", location=(-5.0, -3.5, 2.8))
    fill = bpy.context.active_object
    fill.data.energy = 260
    fill.data.size = 5.0
    fill.data.color = (0.68, 0.82, 1.0)
    fill.rotation_euler = (math.radians(68), 0, math.radians(-52))

    # ネオンリムライト（立体感とリアルな縁光）
    bpy.ops.object.light_add(type="AREA", location=(-1.5, 4.5, 3.8))
    rim = bpy.context.active_object
    rim.data.energy = 650
    rim.data.size = 3.2
    rim.data.color = rim_color
    rim.rotation_euler = (math.radians(-55), 0, math.radians(160))

    # ワールド環境光
    world = bpy.data.worlds.new("StudioWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.04, 0.05, 0.1, 1.0)
        bg.inputs[1].default_value = 0.65


def setup_camera(loc=(0, -6.5, 0.3), target=(0, 0, 0.0), ortho=False, ortho_scale=3.4, lens=50):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.active_object
    cam.data.type = "ORTHO" if ortho else "PERSP"
    if ortho:
        cam.data.ortho_scale = ortho_scale
    else:
        cam.data.lens = lens
    direction = (
        target[0] - loc[0],
        target[1] - loc[1],
        target[2] - loc[2],
    )
    rot_quat = bpy.mathutils.Vector(direction).to_track_quat("-Z", "Y") if hasattr(bpy, "mathutils") else None
    if rot_quat is None:
        from mathutils import Vector
        rot_quat = Vector(direction).to_track_quat("-Z", "Y")
    cam.rotation_euler = rot_quat.to_euler()
    bpy.context.scene.camera = cam
    return cam


def make_pbr_mat(name, base_color, metallic=0.2, roughness=0.28, emission=None, emission_strength=0.0, bump_scale=28.0, bump_strength=0.08, coat=0.35):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    elif "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = coat

    if emission and emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)

    if bump_strength > 0:
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 6.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def smooth_bevel(obj, width=0.03, segments=3):
    mod = obj.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()


# =========================================================
# 1. 隠しギャングメダル（超リアル黄金彫刻メダリオン）
# =========================================================
def render_medal(out_path, samples, res):
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    setup_studio_lighting(rim_color=(1.0, 0.78, 0.2), key_energy=1100)
    setup_camera(loc=(0.6, -4.6, 0.35), target=(0, 0, 0), lens=55)

    mat_gold = make_pbr_mat("GoldMedal", (1.0, 0.76, 0.16), metallic=0.96, roughness=0.16, bump_scale=60, bump_strength=0.04, coat=0.7)
    mat_ruby = make_pbr_mat("RubyCore", (1.0, 0.12, 0.25), metallic=0.15, roughness=0.08, emission=(1.0, 0.18, 0.28), emission_strength=3.2, bump_strength=0.0, coat=1.0)
    mat_rim = make_pbr_mat("PlatinumRim", (0.92, 0.94, 0.98), metallic=0.98, roughness=0.12, bump_strength=0.02)

    # メダル本体ディスク
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.05, depth=0.22, rotation=(math.radians(90), 0, 0))
    disc = bpy.context.active_object
    smooth_bevel(disc, 0.04, 4)
    assign_mat(disc, mat_gold)

    # 外周リング
    bpy.ops.mesh.primitive_torus_add(major_radius=1.08, minor_radius=0.11, major_segments=64, minor_segments=24, rotation=(math.radians(90), 0, 0))
    ring = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(ring, mat_rim)

    # 中央スターエンブレム（5角星を立体配置）
    for i in range(5):
        ang = math.radians(90 + i * 72)
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.24, radius2=0.02, depth=0.62, location=(math.cos(ang) * 0.32, -0.14, math.sin(ang) * 0.32))
        spike = bpy.context.active_object
        spike.rotation_euler = (0, math.radians(90) - ang, 0)
        bpy.ops.object.shade_smooth()
        assign_mat(spike, mat_ruby)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.28, location=(0, -0.13, 0))
    core = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(core, mat_ruby)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


# =========================================================
# 2. 武器パワーアップアイテム（3WAY砲コア / 貫通レーザーコア）
# =========================================================
def render_weapon_core(out_path, kind, samples, res):
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    is_laser = kind == "laser"
    glow_col = (0.76, 0.32, 1.0) if is_laser else (1.0, 0.78, 0.16)
    setup_studio_lighting(rim_color=glow_col, key_energy=950)
    setup_camera(loc=(1.1, -4.8, 0.8), target=(0, 0, 0), lens=50)

    mat_body = make_pbr_mat("GunMetal", (0.12, 0.15, 0.22), metallic=0.92, roughness=0.22, bump_scale=45, bump_strength=0.05)
    mat_glow = make_pbr_mat("PlasmaGlow", glow_col, metallic=0.1, roughness=0.08, emission=glow_col, emission_strength=6.5, bump_strength=0.0)
    mat_trim = make_pbr_mat("ChromeTrim", (0.85, 0.9, 0.98), metallic=0.96, roughness=0.14, bump_strength=0.02)

    # 外殻フレーム
    bpy.ops.mesh.primitive_cube_add(size=1.55)
    frame = bpy.context.active_object
    smooth_bevel(frame, 0.18, 4)
    assign_mat(frame, mat_body)

    # 中央エネルギーコア
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.68, location=(0, -0.42, 0))
    core = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(core, mat_glow)

    # バレル装飾（3WAYは3連銃口、レーザーは大型コイル）
    if is_laser:
        for z in (-0.42, 0.0, 0.42):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.86, minor_radius=0.07, location=(0, 0, z))
            coil = bpy.context.active_object
            bpy.ops.object.shade_smooth()
            assign_mat(coil, mat_trim)
    else:
        for ang in (-24, 0, 24):
            rad = math.radians(ang)
            bpy.ops.mesh.primitive_cylinder_add(radius=0.16, depth=1.1, location=(math.sin(rad) * 0.65, -0.5, math.cos(rad) * 0.25))
            barrel = bpy.context.active_object
            barrel.rotation_euler = (math.radians(90), 0, -rad)
            bpy.ops.object.shade_smooth()
            assign_mat(barrel, mat_trim)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


# =========================================================
# 3. リアル調ヒーロー新ポーズ（チャージ砲 / 流星ヒップドロップ）
# =========================================================
def render_hero_pose(out_path, pose, samples, res):
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    rim = (1.0, 0.82, 0.22) if pose == "charge" else (0.2, 0.92, 1.0)
    setup_studio_lighting(rim_color=rim, key_energy=1000)
    setup_camera(loc=(0.4, -6.2, 0.2), target=(0, 0, 0.1), lens=52)

    mat_helmet = make_pbr_mat("HeroHelmet", (0.14, 0.68, 0.92), metallic=0.68, roughness=0.14, coat=0.9, bump_strength=0.02)
    mat_visor = make_pbr_mat("HeroVisor", (0.22, 0.95, 1.0), metallic=0.1, roughness=0.05, emission=(0.25, 0.95, 1.0), emission_strength=4.8, bump_strength=0.0)
    mat_scarf = make_pbr_mat("HeroScarf", (0.95, 0.28, 0.56), metallic=0.05, roughness=0.45, bump_scale=35, bump_strength=0.08)
    mat_gold = make_pbr_mat("HeroGold", (1.0, 0.78, 0.18), metallic=0.95, roughness=0.18, bump_strength=0.03)
    mat_gun = make_pbr_mat("HeroGun", (0.2, 0.24, 0.34), metallic=0.9, roughness=0.22, bump_strength=0.04)
    mat_energy = make_pbr_mat("ChargeOrb", rim, metallic=0.0, roughness=0.05, emission=rim, emission_strength=9.5, bump_strength=0.0)

    # ヘルメット頭部
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.82, location=(0, 0, 0.82))
    head = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(head, mat_helmet)

    # 耳パーツ
    for y_off in (-0.78, 0.78):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.26, depth=0.18, location=(0.0, y_off, 0.82), rotation=(math.radians(90), 0, 0))
        ear = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(ear, mat_gold)

    # 発光ゴーグルバイザー
    bpy.ops.mesh.primitive_cube_add(size=0.55, location=(0.62, 0, 0.84))
    visor = bpy.context.active_object
    visor.scale = (0.65, 1.45, 0.52)
    smooth_bevel(visor, 0.08, 3)
    assign_mat(visor, mat_visor)

    # マフラー
    bpy.ops.mesh.primitive_torus_add(major_radius=0.55, minor_radius=0.17, location=(0, 0, 0.18))
    scarf = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(scarf, mat_scarf)

    # 胴体
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.56, location=(0, 0, -0.34))
    body = bpy.context.active_object
    body.scale = (0.9, 0.85, 1.15)
    bpy.ops.object.shade_smooth()
    assign_mat(body, mat_helmet)

    if pose == "charge":
        # キャノン構え＋極大チャージエネルギー球
        bpy.ops.mesh.primitive_cylinder_add(radius=0.2, depth=1.05, location=(0.75, -0.22, -0.15), rotation=(0, math.radians(90), 0))
        gun = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(gun, mat_gun)

        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.38, location=(1.42, -0.22, -0.15))
        orb = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(orb, mat_energy)
    else:
        # 空中ヒップドロップ（急降下衝撃リング）
        bpy.ops.mesh.primitive_torus_add(major_radius=1.05, minor_radius=0.09, location=(0, 0, -0.82))
        ring = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(ring, mat_energy)

    # ブーツ
    for bx in (-0.24, 0.28):
        bpy.ops.mesh.primitive_cube_add(size=0.44, location=(bx, 0, -1.08 if pose == "charge" else -0.86))
        boot = bpy.context.active_object
        boot.scale = (1.15, 0.8, 0.72)
        smooth_bevel(boot, 0.08, 3)
        assign_mat(boot, mat_scarf)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


# =========================================================
# 4. リアル濡れアスファルト路面タイル（PBR反射＋ネオン縁石）
# =========================================================
def render_realistic_ground(out_path, samples):
    reset_scene()
    setup_cycles(samples=samples, res_x=512, res_y=256, transparent=False)
    setup_studio_lighting(rim_color=(0.22, 0.9, 1.0), key_energy=750)
    setup_camera(loc=(0, -4.4, 0.45), target=(0, 0, 0.0), ortho=True, ortho_scale=4.0)

    mat_asphalt = make_pbr_mat("WetAsphalt", (0.06, 0.08, 0.14), metallic=0.12, roughness=0.18, bump_scale=95.0, bump_strength=0.18, coat=0.85)
    mat_neon = make_pbr_mat("NeonCurb", (0.2, 0.92, 1.0), metallic=0.1, roughness=0.05, emission=(0.2, 0.92, 1.0), emission_strength=6.0, bump_strength=0.0)
    mat_stripe = make_pbr_mat("GoldStripe", (1.0, 0.76, 0.18), metallic=0.4, roughness=0.25, emission=(1.0, 0.7, 0.15), emission_strength=1.2)

    bpy.ops.mesh.primitive_cube_add(size=4.4, location=(0, 0, -0.5))
    road = bpy.context.active_object
    road.scale = (1.2, 0.4, 0.55)
    assign_mat(road, mat_asphalt)

    # 上端ネオンライン
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.75, 0.62))
    curb = bpy.context.active_object
    curb.scale = (5.0, 0.18, 0.08)
    assign_mat(curb, mat_neon)

    # 中央破線
    for x in (-1.3, 0.0, 1.3):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, -0.78, 0.05))
        st = bpy.context.active_object
        st.scale = (0.72, 0.12, 0.08)
        assign_mat(st, mat_stripe)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def main():
    args = parse_args()
    out_dir = os.path.abspath(args.output)
    os.makedirs(out_dir, exist_ok=True)

    print(f"[Blender Realistic Pack v3] Output: {out_dir} (samples={args.samples})")
    render_medal(os.path.join(out_dir, "item_medal.png"), args.samples, args.res)
    render_weapon_core(os.path.join(out_dir, "item_weapon_spread.png"), "spread", args.samples, args.res)
    render_weapon_core(os.path.join(out_dir, "item_weapon_laser.png"), "laser", args.samples, args.res)
    render_hero_pose(os.path.join(out_dir, "hero_charge.png"), "charge", args.samples, args.res)
    render_hero_pose(os.path.join(out_dir, "hero_drop.png"), "drop", args.samples, args.res)
    render_realistic_ground(os.path.join(out_dir, "ground_tile.png"), args.samples)

    manifest = {
        "version": 3,
        "generator": "Blender 4.2 Cycles Realistic PBR Pack v3 (Google Colab)",
        "category": "REALISTIC_PBR_V3",
        "samples": args.samples,
        "files": [
            "item_medal.png",
            "item_weapon_spread.png",
            "item_weapon_laser.png",
            "hero_charge.png",
            "hero_drop.png",
            "ground_tile.png",
        ],
    }
    with open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print("✅ すべてのリアル3Dアセットのレンダリングが完了しました！")


if __name__ == "__main__":
    main()
