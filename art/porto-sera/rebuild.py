"""Rebuild the road cone, three signal models and both levels of Hotel Stella.

Default: compare exports from editable scenes with tracked game files.
Use --generate to start from Python. Files are written in a temporary
directory unless --write is given.
"""
import argparse
from hashlib import sha256
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory


ART = Path(__file__).resolve().parent
ROOT = ART.parents[1]
OUTPUTS = (
    'public/neon/models/road_cone.glb',
    'public/neon/models/porto_signal.glb',
    'public/neon/models/traffic_signal.glb',
    'public/neon/models/ped_signal.glb',
    'public/models/hotel-stella.bin',
)
SCENES = ('RoadCone', 'PortoSignal', 'TrafficSignal', 'PedSignal', 'HotelStella', 'HotelStellaFar')


def blender(script, *args):
    subprocess.run([
        os.environ.get('BLENDER', 'blender'), '--background', '--factory-startup',
        '--disable-autoexec', '--threads', '1', '--python-exit-code', '1',
        '--python', ART / script, '--', *args,
    ], cwd=ROOT, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--generate', action='store_true',
                        help='Create fresh scenes from the Python generators before export.')
    parser.add_argument('--write', action='store_true',
                        help='Replace the five public models and, with --generate, the six scenes.')
    options = parser.parse_args()
    with TemporaryDirectory(prefix='strada-porto-') as temporary:
        stage = Path(temporary)
        source = ART
        if options.generate:
            source = stage / 'scenes'
            blender('cone.py', source)
            blender('signals.py', source)
            blender('hotel.py', source)
            blender('hotel.py', source, '--far')
        blender('export.py', source, stage)
        subprocess.run(['node', ART / 'pack-hotel.mjs', stage], cwd=ROOT, check=True)

        pairs = [(stage / Path(path).name, ROOT / path) for path in OUTPUTS]
        if options.generate and options.write:
            pairs.extend((source / (name + '.blend'), ART / (name + '.blend')) for name in SCENES)
        for new, _ in pairs:
            if not new.is_file() or not new.stat().st_size:
                raise SystemExit(f'Missing output {new.name}')
        failed = False
        for new, target in pairs:
            if options.write:
                target.parent.mkdir(exist_ok=True, parents=True)
                shutil.copyfile(new, target)
            payload = new.read_bytes()
            equal = target.is_file() and payload == target.read_bytes()
            failed |= not equal
            print('MATCH' if equal else 'DIFF', sha256(payload).hexdigest(), target.relative_to(ROOT))
        if failed:
            raise SystemExit('Rebuild differs. Check tool versions and edits before using --write.')


if __name__ == '__main__':
    main()
