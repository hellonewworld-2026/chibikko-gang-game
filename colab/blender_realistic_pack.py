"""
ちびっこギャングをやっつけろ！ v4.0
Google Colab × Blender 4.2 Cycles リアル3D背景・アイテムアセット一括レンダリングスクリプト

使い方（Google Colab上）:
    blender --background --python colab/blender_realistic_pack.py -- --output ./out_blender_v4 --samples 64

特徴:
- Cycles GPU (OPTIX / CUDA) 自動有効化 + OpenImageDenoise + AgXカラーマネジメント
- オフィス背景 / 水道工事現場背景 / ジャングル背景 / 氷河洞窟背景 の4種リアルPBRワイド背景 (960x540)
- リンゴ・バナナ・安全コーン・黄金メダル・武器コア・濡れアスファルト路面のリアルPBRスプライト
- 生成されたPNG一式を assets/blender/ へ配置するとゲームが自動で「💎 超リアル3D (Blender)」モードに切り替わります。
"""

import os
import sys
import json
import math
import argparse
import bpy
from mathutils import Vector


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", default="./out_blender_v4", help="出力フォルダ")
    parser.add_argument("--samples", type=int, default=64, help="Cyclesサンプル数（推奨48〜96）")
    parser.add_argument("--res", type=int, default=512, help="アイテム解像度")
    parser.add_argument("--bg-w", type=int, default=960, help="背景横解像度")
    parser.add_argument("--bg-h", type=int, default=540, help="背景縦解像度")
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

    # Colab GPU (OPTIX / CUDA) 自動検出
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
    vt_items = [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    scene.view_settings.view_transform = "AgX" if "AgX" in vt_items else "Filmic"
    scene.view_settings.look = "Medium High Contrast" if scene.view_settings.view_transform == "Filmic" else "None"


def setup_world(color=(0.04, 0.06, 0.12), strength=0.75):
    world = bpy.data.worlds.new("StudioWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (*color, 1.0)
        bg.inputs[1].default_value = strength
    return world


def setup_studio_lighting(rim_color=(0.22, 0.9, 1.0), key_energy=950, world_color=(0.04, 0.05, 0.1)):
    bpy.ops.object.light_add(type="AREA", location=(4.5, -5.0, 5.2))
    key = bpy.context.active_object
    key.data.energy = key_energy
    key.data.size = 4.0
    key.data.color = (1.0, 0.96, 0.9)
    key.rotation_euler = (math.radians(52), 0, math.radians(38))

    bpy.ops.object.light_add(type="AREA", location=(-5.0, -3.5, 2.8))
    fill = bpy.context.active_object
    fill.data.energy = 280
    fill.data.size = 5.0
    fill.data.color = (0.68, 0.84, 1.0)
    fill.rotation_euler = (math.radians(68), 0, math.radians(-52))

    bpy.ops.object.light_add(type="AREA", location=(-1.5, 4.5, 3.8))
    rim = bpy.context.active_object
    rim.data.energy = 680
    rim.data.size = 3.2
    rim.data.color = rim_color
    rim.rotation_euler = (math.radians(-55), 0, math.radians(160))

    setup_world(world_color, 0.65)


def setup_camera(loc=(0, -6.5, 0.3), target=(0, 0, 0.0), ortho=False, ortho_scale=3.4, lens=50):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.active_object
    cam.data.type = "ORTHO" if ortho else "PERSP"
    if ortho:
        cam.data.ortho_scale = ortho_scale
    else:
        cam.data.lens = lens
    direction = Vector((target[0] - loc[0], target[1] - loc[1], target[2] - loc[2]))
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    return cam


def make_pbr_mat(
    name,
    base_color,
    metallic=0.2,
    roughness=0.28,
    emission=None,
    emission_strength=0.0,
    bump_scale=28.0,
    bump_strength=0.06,
    coat=0.35,
    transmission=0.0,
):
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

    if transmission > 0:
        if "Transmission Weight" in bsdf.inputs:
            bsdf.inputs["Transmission Weight"].default_value = transmission
        elif "Transmission" in bsdf.inputs:
            bsdf.inputs["Transmission"].default_value = transmission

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
# A. リアルPBRワイド背景 4種 (960x540)
# =========================================================
def render_bg_office(out_path, samples, w, h):
    """W1: モダン高層オフィスビル遠景＆ガラス張り室内"""
    reset_scene()
    setup_cycles(samples=samples, res_x=w, res_y=h, transparent=False)
    setup_world((0.06, 0.14, 0.28), 1.1)
    setup_camera(loc=(0, -10.5, 2.2), target=(0, 6.0, 2.0), lens=28)

    # 太陽光＋蛍光天井パネル
    bpy.ops.object.light_add(type="SUN", location=(6, -6, 12))
    sun = bpy.context.active_object
    sun.data.energy = 3.2
    sun.data.color = (1.0, 0.92, 0.8)
    sun.rotation_euler = (math.radians(52), math.radians(-18), math.radians(24))

    mat_floor = make_pbr_mat("OfficeFloor", (0.14, 0.18, 0.25), metallic=0.1, roughness=0.16, coat=0.6, bump_scale=40, bump_strength=0.02)
    mat_wall = make_pbr_mat("OfficeWall", (0.82, 0.86, 0.92), metallic=0.05, roughness=0.42, bump_strength=0.02)
    mat_pillar = make_pbr_mat("SteelPillar", (0.18, 0.23, 0.31), metallic=0.75, roughness=0.25)
    mat_glass = make_pbr_mat("SkyTowerGlass", (0.12, 0.35, 0.56), metallic=0.45, roughness=0.08, coat=0.9, bump_strength=0.0)
    mat_led = make_pbr_mat("OfficeLED", (0.92, 0.97, 1.0), metallic=0.0, roughness=0.1, emission=(0.88, 0.96, 1.0), emission_strength=6.0, bump_strength=0.0)
    mat_win_glow = make_pbr_mat("CityWinGlow", (1.0, 0.86, 0.52), metallic=0.0, roughness=0.1, emission=(1.0, 0.84, 0.45), emission_strength=4.5, bump_strength=0.0)
    mat_desk = make_pbr_mat("OfficeDesk", (0.58, 0.44, 0.30), metallic=0.05, roughness=0.32, coat=0.4)
    mat_screen = make_pbr_mat("MonitorGlow", (0.2, 0.78, 1.0), metallic=0.1, roughness=0.08, emission=(0.22, 0.78, 1.0), emission_strength=3.8, bump_strength=0.0)

    # 反射するオフィス床＆天井
    bpy.ops.mesh.primitive_plane_add(size=32, location=(0, 2, 0))
    assign_mat(bpy.context.active_object, mat_floor)

    bpy.ops.mesh.primitive_plane_add(size=32, location=(0, 2, 6.2), rotation=(math.radians(180), 0, 0))
    assign_mat(bpy.context.active_object, mat_wall)

    # 天井LED照明バー
    for x in (-6.0, -2.0, 2.0, 6.0):
        for y in (-2.0, 3.0):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, 6.08))
            led = bpy.context.active_object
            led.scale = (1.6, 0.32, 0.06)
            assign_mat(led, mat_led)

    # 窓枠の鋼鉄柱
    for x in (-7.5, -3.75, 0.0, 3.75, 7.5):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, 6.5, 3.1))
        p = bpy.context.active_object
        p.scale = (0.28, 0.36, 6.2)
        assign_mat(p, mat_pillar)

    # 窓外の超高層ビル群（PBRガラス＋オフィス窓発光）
    towers = [(-11, 20, 6.5, 3.2), (-6.5, 24, 9.5, 3.8), (-2.0, 22, 12.0, 3.6), (3.2, 26, 10.5, 4.2), (8.0, 21, 8.2, 3.4), (12.5, 25, 11.2, 3.8)]
    for tx, ty, th, tw in towers:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(tx, ty, th * 0.5 - 2.0))
        b = bpy.context.active_object
        b.scale = (tw, 2.6, th)
        assign_mat(b, mat_glass)
        for row in range(3):
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(tx, ty - 1.32, 1.2 + row * 1.9))
            band = bpy.context.active_object
            band.scale = (tw * 0.78, 0.05, 0.38)
            assign_mat(band, mat_win_glow)

    # オフィスデスク＆デュアルモニター
    for dx in (-4.8, -1.6, 1.6, 4.8):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(dx, 1.8, 0.9))
        d = bpy.context.active_object
        d.scale = (2.1, 1.0, 0.1)
        assign_mat(d, mat_desk)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(dx, 2.05, 1.48))
        m = bpy.context.active_object
        m.scale = (0.92, 0.06, 0.55)
        assign_mat(m, mat_screen)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def render_bg_waterworks(out_path, samples, w, h):
    """W2: 水道局・大規模水道管工事現場 リアルPBR背景"""
    reset_scene()
    setup_cycles(samples=samples, res_x=w, res_y=h, transparent=False)
    setup_world((0.12, 0.32, 0.58), 1.35)
    setup_camera(loc=(0, -11.5, 2.6), target=(0, 6.0, 2.4), lens=28)

    bpy.ops.object.light_add(type="SUN", location=(-6, -8, 14))
    sun = bpy.context.active_object
    sun.data.energy = 4.2
    sun.data.color = (1.0, 0.95, 0.85)
    sun.rotation_euler = (math.radians(46), math.radians(20), math.radians(-22))

    mat_concrete = make_pbr_mat("WetConcrete", (0.34, 0.38, 0.43), metallic=0.06, roughness=0.45, bump_scale=65, bump_strength=0.14)
    mat_blue_pipe = make_pbr_mat("WaterMainPipe", (0.04, 0.42, 0.78), metallic=0.72, roughness=0.22, coat=0.65, bump_scale=40, bump_strength=0.04)
    mat_steel = make_pbr_mat("FlangeSteel", (0.68, 0.74, 0.82), metallic=0.92, roughness=0.2)
    mat_crane = make_pbr_mat("SafetyYellow", (0.98, 0.76, 0.08), metallic=0.35, roughness=0.26, coat=0.5)
    mat_water = make_pbr_mat("SprayWater", (0.35, 0.88, 1.0), metallic=0.0, roughness=0.05, emission=(0.28, 0.82, 1.0), emission_strength=1.4, transmission=0.65, bump_strength=0.02)
    mat_cone_orange = make_pbr_mat("WorkOrange", (1.0, 0.28, 0.04), metallic=0.05, roughness=0.3, coat=0.4)

    # コンクリート掘削現場地面
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 6, 0))
    assign_mat(bpy.context.active_object, mat_concrete)

    # 巨大青色ダクタイル鋳鉄水道本管（横通し＋フランジリング）
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1.05, depth=22.0, location=(0, 5.5, 1.4), rotation=(0, math.radians(90), 0))
    pipe = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(pipe, mat_blue_pipe)

    for fx in (-7.5, -4.5, -1.5, 1.5, 4.5, 7.5):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.14, minor_radius=0.14, location=(fx, 5.5, 1.4), rotation=(0, math.radians(90), 0))
        fl = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(fl, mat_steel)

    # 遠景の配水塔（給水タンク）
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=2.3, depth=3.6, location=(5.5, 16.0, 7.2))
    tank = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(tank, mat_steel)
    for lx in (4.2, 5.5, 6.8):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.22, depth=5.6, location=(lx, 16.0, 2.8))
        assign_mat(bpy.context.active_object, mat_concrete)

    # 工事用タワークレーン（安全イエロー）
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-6.8, 13.0, 5.0))
    mast = bpy.context.active_object
    mast.scale = (0.7, 0.7, 10.0)
    assign_mat(mast, mat_crane)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-2.2, 13.0, 9.6))
    boom = bpy.context.active_object
    boom.scale = (11.5, 0.55, 0.55)
    assign_mat(boom, mat_crane)

    # 噴き出す清流水柱エフェクト
    for wx in (-2.5, 3.2):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.28, depth=4.6, location=(wx, 7.2, 2.4))
        sp = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(sp, mat_water)

    # 工事バリケード＆カラーコーン
    for cx in (-5.2, -0.8, 4.6):
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.32, radius2=0.07, depth=0.85, location=(cx, 1.2, 0.43))
        assign_mat(bpy.context.active_object, mat_cone_orange)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def render_bg_jungle(out_path, samples, w, h):
    """W3: 南国ジャングル＆古代石造遺跡 リアルPBR背景"""
    reset_scene()
    setup_cycles(samples=samples, res_x=w, res_y=h, transparent=False)
    setup_world((0.18, 0.52, 0.85), 1.4)
    setup_camera(loc=(0, -11.0, 2.6), target=(0, 6.0, 2.6), lens=28)

    bpy.ops.object.light_add(type="SUN", location=(8, -6, 14))
    sun = bpy.context.active_object
    sun.data.energy = 4.5
    sun.data.color = (1.0, 0.94, 0.76)
    sun.rotation_euler = (math.radians(42), math.radians(-22), math.radians(26))

    mat_moss = make_pbr_mat("MossGround", (0.09, 0.34, 0.14), metallic=0.0, roughness=0.65, bump_scale=35, bump_strength=0.18)
    mat_trunk = make_pbr_mat("PalmTrunk", (0.34, 0.21, 0.11), metallic=0.0, roughness=0.72, bump_scale=50, bump_strength=0.2)
    mat_leaf = make_pbr_mat("TropicalLeaf", (0.10, 0.52, 0.18), metallic=0.02, roughness=0.32, coat=0.35, bump_strength=0.05)
    mat_stone = make_pbr_mat("AncientRuin", (0.42, 0.44, 0.39), metallic=0.04, roughness=0.68, bump_scale=42, bump_strength=0.22)
    mat_waterfall = make_pbr_mat("Waterfall", (0.38, 0.9, 1.0), metallic=0.0, roughness=0.08, emission=(0.25, 0.78, 0.95), emission_strength=1.2, transmission=0.6)

    bpy.ops.mesh.primitive_plane_add(size=45, location=(0, 6, 0))
    assign_mat(bpy.context.active_object, mat_moss)

    # 古代石造ピラミッド遺跡＆滝
    for lv in range(4):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(3.8, 15.0, 0.9 + lv * 1.45))
        tier = bpy.context.active_object
        tier.scale = (8.5 - lv * 1.7, 5.5 - lv * 1.0, 1.45)
        assign_mat(tier, mat_stone)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(3.8, 11.8, 3.0))
    wf = bpy.context.active_object
    wf.scale = (1.6, 0.3, 6.2)
    assign_mat(wf, mat_waterfall)

    # ヤシの木群
    for px, py, ph in [(-6.5, 4.5, 5.8), (-3.2, 8.2, 7.0), (0.6, 9.5, 6.4), (7.2, 5.5, 6.2)]:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.26, depth=ph, location=(px, py, ph * 0.5), rotation=(0, math.radians(6 if px < 0 else -6), 0))
        assign_mat(bpy.context.active_object, mat_trunk)
        for i in range(6):
            ang = math.radians(i * 60)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.8, location=(px + math.cos(ang) * 1.1, py + math.sin(ang) * 0.6, ph + 0.1))
            frond = bpy.context.active_object
            frond.scale = (1.7, 0.45, 0.18)
            frond.rotation_euler = (0, math.radians(18), ang)
            bpy.ops.object.shade_smooth()
            assign_mat(frond, mat_leaf)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def render_bg_ice(out_path, samples, w, h):
    """W3: 透明クリスタル氷河洞窟 リアルPBR背景"""
    reset_scene()
    setup_cycles(samples=samples, res_x=w, res_y=h, transparent=False)
    setup_world((0.03, 0.12, 0.28), 1.0)
    setup_camera(loc=(0, -10.5, 2.4), target=(0, 6.0, 2.3), lens=28)

    bpy.ops.object.light_add(type="AREA", location=(-4, 2, 7))
    l1 = bpy.context.active_object
    l1.data.energy = 1200
    l1.data.size = 5.0
    l1.data.color = (0.35, 0.88, 1.0)
    bpy.ops.object.light_add(type="AREA", location=(5, 8, 5))
    l2 = bpy.context.active_object
    l2.data.energy = 900
    l2.data.size = 4.0
    l2.data.color = (0.65, 0.45, 1.0)

    mat_ice_floor = make_pbr_mat("GlacierFloor", (0.58, 0.88, 1.0), metallic=0.05, roughness=0.06, coat=1.0, bump_scale=30, bump_strength=0.03)
    mat_crystal = make_pbr_mat("IceCrystal", (0.45, 0.90, 1.0), metallic=0.05, roughness=0.05, emission=(0.15, 0.65, 0.95), emission_strength=0.8, transmission=0.82, coat=1.0, bump_strength=0.02)

    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 6, 0))
    assign_mat(bpy.context.active_object, mat_ice_floor)

    # 巨大氷柱＆クリスタル群
    crystals = [(-6.5, 7, 4.6, 0.9), (-3.8, 11, 6.2, 1.2), (-0.8, 14, 7.5, 1.4), (2.5, 12, 5.8, 1.1), (5.8, 8, 5.0, 1.0)]
    for cx, cy, ch, cr in crystals:
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=cr, radius2=0.08, depth=ch, location=(cx, cy, ch * 0.5))
        c = bpy.context.active_object
        c.rotation_euler = (0, math.radians((cx * 2) % 9), math.radians(cx * 17))
        assign_mat(c, mat_crystal)
        # 天井つらら
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=cr * 0.65, radius2=0.04, depth=ch * 0.55, location=(cx * 0.85, cy - 2.0, 7.4))
        ic = bpy.context.active_object
        ic.rotation_euler = (math.radians(180), 0, 0)
        assign_mat(ic, mat_crystal)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


# =========================================================
# B. リアルPBRアイテム＆小道具スプライト (512x512 RGBA)
# =========================================================
def render_fruit_apple(out_path, samples, res):
    """リアル3Dリンゴ（高橋名人の冒険島風フルーツ）"""
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    setup_studio_lighting(rim_color=(1.0, 0.85, 0.45), key_energy=1050)
    setup_camera(loc=(0.3, -4.3, 0.45), target=(0, 0, 0.05), lens=55)

    mat_apple = make_pbr_mat("AppleSkin", (0.86, 0.07, 0.09), metallic=0.02, roughness=0.14, coat=0.95, bump_scale=80, bump_strength=0.02)
    mat_stem = make_pbr_mat("AppleStem", (0.28, 0.16, 0.07), metallic=0.0, roughness=0.7, bump_strength=0.12)
    mat_leaf = make_pbr_mat("AppleLeaf", (0.14, 0.66, 0.18), metallic=0.0, roughness=0.28, coat=0.45, bump_strength=0.04)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1.0, location=(0, 0, -0.05))
    body = bpy.context.active_object
    body.scale = (1.06, 1.02, 0.96)
    bpy.ops.object.shade_smooth()
    assign_mat(body, mat_apple)

    bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=0.52, location=(0.04, 0, 1.02), rotation=(0, math.radians(-14), 0))
    stem = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(stem, mat_stem)

    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.38, location=(0.45, -0.05, 1.05))
    leaf = bpy.context.active_object
    leaf.scale = (1.35, 0.52, 0.12)
    leaf.rotation_euler = (math.radians(18), math.radians(-22), math.radians(15))
    bpy.ops.object.shade_smooth()
    assign_mat(leaf, mat_leaf)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def render_fruit_banana(out_path, samples, res):
    """リアル3Dバナナ"""
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    setup_studio_lighting(rim_color=(1.0, 0.92, 0.4), key_energy=1050)
    setup_camera(loc=(0.0, -4.6, 0.35), target=(0, 0, 0), lens=55)

    mat_banana = make_pbr_mat("BananaPeel", (0.98, 0.80, 0.10), metallic=0.02, roughness=0.22, coat=0.65, bump_scale=65, bump_strength=0.03)
    mat_tip = make_pbr_mat("BananaTip", (0.22, 0.13, 0.06), metallic=0.0, roughness=0.75)

    # 三日月状に曲げたバナナ本体（7セグメントの滑らかなメタボール風連結球）
    for i in range(11):
        t = (i - 5) / 5.0
        x = t * 1.18
        z = -0.52 + (t * t) * 0.92
        rad = 0.34 * (1.0 - 0.62 * (t * t))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=rad, location=(x, 0, z))
        seg = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(seg, mat_tip if abs(t) > 0.88 else mat_banana)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def render_prop_cone(out_path, samples, res):
    """リアル3D水道工事用カラーコーン（反射テープ付き）"""
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    setup_studio_lighting(rim_color=(1.0, 0.65, 0.25), key_energy=1000)
    setup_camera(loc=(0.8, -4.6, 0.7), target=(0, 0, 0.1), lens=54)

    mat_orange = make_pbr_mat("ConeOrange", (1.0, 0.26, 0.03), metallic=0.04, roughness=0.24, coat=0.55, bump_strength=0.03)
    mat_reflect = make_pbr_mat("ReflectTape", (0.96, 0.98, 1.0), metallic=0.25, roughness=0.14, emission=(0.9, 0.95, 1.0), emission_strength=0.55, coat=0.9)
    mat_rubber = make_pbr_mat("HeavyBase", (0.06, 0.07, 0.09), metallic=0.05, roughness=0.68, bump_scale=70, bump_strength=0.12)

    bpy.ops.mesh.primitive_cube_add(size=1.45, location=(0, 0, -0.82))
    base = bpy.context.active_object
    base.scale = (1.0, 1.0, 0.14)
    smooth_bevel(base, 0.05, 3)
    assign_mat(base, mat_rubber)

    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.58, radius2=0.13, depth=1.95, location=(0, 0, 0.16))
    cone = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(cone, mat_orange)

    for z_off, r1, r2 in [(0.42, 0.37, 0.29), (-0.08, 0.49, 0.41)]:
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r1 + 0.012, radius2=r2 + 0.012, depth=0.28, location=(0, 0, z_off))
        band = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        assign_mat(band, mat_reflect)

    bpy.context.scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def render_medal(out_path, samples, res):
    """隠しギャングメダル（黄金彫刻メダリオン）"""
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    setup_studio_lighting(rim_color=(1.0, 0.78, 0.2), key_energy=1100)
    setup_camera(loc=(0.6, -4.6, 0.35), target=(0, 0, 0), lens=55)

    mat_gold = make_pbr_mat("GoldMedal", (1.0, 0.76, 0.16), metallic=0.96, roughness=0.16, bump_scale=60, bump_strength=0.04, coat=0.7)
    mat_ruby = make_pbr_mat("RubyCore", (1.0, 0.12, 0.25), metallic=0.15, roughness=0.08, emission=(1.0, 0.18, 0.28), emission_strength=3.2, bump_strength=0.0, coat=1.0)
    mat_rim = make_pbr_mat("PlatinumRim", (0.92, 0.94, 0.98), metallic=0.98, roughness=0.12, bump_strength=0.02)

    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.05, depth=0.22, rotation=(math.radians(90), 0, 0))
    disc = bpy.context.active_object
    smooth_bevel(disc, 0.04, 4)
    assign_mat(disc, mat_gold)

    bpy.ops.mesh.primitive_torus_add(major_radius=1.08, minor_radius=0.11, major_segments=64, minor_segments=24, rotation=(math.radians(90), 0, 0))
    ring = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(ring, mat_rim)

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


def render_weapon_core(out_path, kind, samples, res):
    """武器パワーアップコア（3WAY砲 / 貫通レーザー・ハイドロ）"""
    reset_scene()
    setup_cycles(samples=samples, res_x=res, res_y=res, transparent=True)
    is_laser = kind == "laser"
    glow_col = (0.28, 0.82, 1.0) if is_laser else (1.0, 0.78, 0.16)
    setup_studio_lighting(rim_color=glow_col, key_energy=950)
    setup_camera(loc=(1.1, -4.8, 0.8), target=(0, 0, 0), lens=50)

    mat_body = make_pbr_mat("GunMetal", (0.12, 0.15, 0.22), metallic=0.92, roughness=0.22, bump_scale=45, bump_strength=0.05)
    mat_glow = make_pbr_mat("PlasmaGlow", glow_col, metallic=0.1, roughness=0.08, emission=glow_col, emission_strength=6.5, bump_strength=0.0)
    mat_trim = make_pbr_mat("ChromeTrim", (0.85, 0.9, 0.98), metallic=0.96, roughness=0.14, bump_strength=0.02)

    bpy.ops.mesh.primitive_cube_add(size=1.55)
    frame = bpy.context.active_object
    smooth_bevel(frame, 0.18, 4)
    assign_mat(frame, mat_body)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.68, location=(0, -0.42, 0))
    core = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    assign_mat(core, mat_glow)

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


def render_realistic_ground(out_path, samples):
    """濡れアスファルト路面タイル（PBR反射＋ネオン縁石）"""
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

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.75, 0.62))
    curb = bpy.context.active_object
    curb.scale = (5.0, 0.18, 0.08)
    assign_mat(curb, mat_neon)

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

    print(f"[Blender Realistic Pack v4] Output: {out_dir} (samples={args.samples})")
    # 1. リアルPBRワイド背景 (960x540)
    render_bg_office(os.path.join(out_dir, "bg_office_far.png"), args.samples, args.bg_w, args.bg_h)
    render_bg_waterworks(os.path.join(out_dir, "bg_waterworks_far.png"), args.samples, args.bg_w, args.bg_h)
    render_bg_jungle(os.path.join(out_dir, "bg_jungle_far.png"), args.samples, args.bg_w, args.bg_h)
    render_bg_ice(os.path.join(out_dir, "bg_ice_far.png"), args.samples, args.bg_w, args.bg_h)

    # 2. リアルPBRアイテム＆小道具 (512x512 RGBA)
    render_fruit_apple(os.path.join(out_dir, "item_fruit_apple.png"), args.samples, args.res)
    render_fruit_banana(os.path.join(out_dir, "item_fruit_banana.png"), args.samples, args.res)
    render_prop_cone(os.path.join(out_dir, "prop_cone.png"), args.samples, args.res)
    render_medal(os.path.join(out_dir, "item_medal.png"), args.samples, args.res)
    render_weapon_core(os.path.join(out_dir, "item_weapon_spread.png"), "spread", args.samples, args.res)
    render_weapon_core(os.path.join(out_dir, "item_weapon_laser.png"), "laser", args.samples, args.res)
    render_realistic_ground(os.path.join(out_dir, "ground_tile.png"), args.samples)

    manifest = {
        "version": 4,
        "generator": "Blender 4.2 Cycles Realistic PBR Pack v4 (Google Colab)",
        "category": "REALISTIC_PBR_V4",
        "samples": args.samples,
        "files": [
            "bg_office_far.png",
            "bg_waterworks_far.png",
            "bg_jungle_far.png",
            "bg_ice_far.png",
            "item_fruit_apple.png",
            "item_fruit_banana.png",
            "prop_cone.png",
            "item_medal.png",
            "item_weapon_spread.png",
            "item_weapon_laser.png",
            "ground_tile.png",
        ],
    }
    with open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print("✅ v4.0 リアル3D背景・アイテム全11種のレンダリングが完了しました！")


if __name__ == "__main__":
    main()
