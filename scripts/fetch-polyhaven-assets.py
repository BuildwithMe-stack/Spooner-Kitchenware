# Downloads the Poly Haven (CC0) models, textures and HDRI used by scripts/render-kitchen.py into $PH_DIR (default /tmp/ph).
import json, os, sys, urllib.request
o = urllib.request.build_opener(); o.addheaders = [('User-Agent', 'spooner-render/1.0')]; urllib.request.install_opener(o)
OUT = os.environ.get('PH_DIR', '/tmp/ph')
def get(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.exists(path): return
    urllib.request.urlretrieve(url, path)
def files(i): return json.load(urllib.request.urlopen('https://api.polyhaven.com/files/' + i))
# Everything scripts/render-kitchen.py uses (all CC0 from polyhaven.com).
models = ['pot_enamel_01', 'wooden_cutting_board', 'wooden_spoon', 'food_apple_01', 'food_lime_01', 'lemon',
          'potted_plant_04', 'wooden_bowl_01', 'jug_01', 'croissant', 'yellow_onion', 'brass_pan_01']
texs = ['herringbone_parquet', 'marble_01', 'white_plaster_02', 'oak_veneer_01', 'fine_grained_wood']
hdris = ['garden_nook']
for m in models:
    f = files(m)['gltf']; res = '1k' if '1k' in f else sorted(f)[0]
    g = f[res]['gltf']; d = f'{OUT}/models/{m}'
    get(g['url'], f'{d}/{m}.gltf')
    for p, v in g.get('include', {}).items(): get(v['url'], f'{d}/{p}')
    print('model', m, res)
for t in texs:
    f = files(t); d = f'{OUT}/tex/{t}'
    for key, name in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough'), ('AO', 'ao')):
        if key in f and '2k' in f[key]:
            get(f[key]['2k']['jpg']['url'], f'{d}/{name}.jpg')
    print('tex', t, os.listdir(d))
for h in hdris:
    f = files(h)['hdri']; get(f['2k']['hdr']['url'], f'{OUT}/hdri/{h}.hdr'); print('hdri', h)
