# Porto Sera model sources

These six editable Blender scenes produce the five runtime assets below. Each scene uses metres. The signal meshes are grouped by component. The hotel has separate facade levels, shop entrances, lettering and roof pieces.

| Scene | Generator | Runtime file |
| --- | --- | --- |
| [RoadCone.blend](RoadCone.blend) | [cone.py](cone.py) | `public/neon/models/road_cone.glb` |
| [PortoSignal.blend](PortoSignal.blend) | [signals.py](signals.py) | `public/neon/models/porto_signal.glb` |
| [TrafficSignal.blend](TrafficSignal.blend) | [signals.py](signals.py) | `public/neon/models/traffic_signal.glb` |
| [PedSignal.blend](PedSignal.blend) | [signals.py](signals.py) | `public/neon/models/ped_signal.glb` |
| [HotelStella.blend](HotelStella.blend) | [hotel.py](hotel.py) | `public/models/hotel-stella.bin`, near |
| [HotelStellaFar.blend](HotelStellaFar.blend) | [hotel.py](hotel.py) | `public/models/hotel-stella.bin`, far |

The separate [Punta Stella scene](../Stella.blend) belongs to the coastal route.

## Check the source

Run from the repository root with the project dependencies installed. The reference build used Blender 4.3.2 with NumPy and the bundled glTF exporter, Node 24.24.0, Three.js 0.180.0 and Python 3.12. Set the environment variable `BLENDER` to the executable path if needed.

```sh
npm ci
python art/porto-sera/rebuild.py
python art/porto-sera/rebuild.py --generate
node --test tests/signal-models.test.js tests/architecture.test.js tests/city-lanes.test.js tests/city-repairs.test.js
```

The first check opens the saved scenes. The second builds fresh scenes from Python in a temporary directory and needs the font below. Both compare the five exports byte for byte against the files under `public/`, print SHA-256 digests and exit unsuccessfully on differences. Neither check changes the checkout. Different Blender, exporter, font or compression versions can change bytes. Blender project files themselves can also vary between saves.

## Edit and export

- **Hand edits** — Save changes in Blender, then run `python art/porto-sera/rebuild.py --write`. This replaces the five runtime files from the saved scenes. Run the first check and the Node tests again.
- **Procedural edits** — Modify the generators, then run `python art/porto-sera/rebuild.py --generate --write`. This replaces **all six Blender scenes and all five runtime assets**. Commit or back up manual edits first. Port those edits into the generators to keep both checks passing.

[export.py](export.py) joins hotel components in memory and bakes material colours. [pack-hotel.mjs](pack-hotel.mjs) converts the two temporary GLBs into the compressed SER1 mesh pair loaded by [city-kit.js](../../src/city-kit.js). The reference near mesh has 37,302 triangles and the distance mesh has 2,088. Keep each level within 16-bit indexing. Relief and sign placement are specific to the original lot.

## Geometry conventions

- The 750 mm cone stands on a 448 mm rubber foot. Its origin is the centre of the foot at grade. Keep the pale reflective material on the two bands. [city-repairs.js](../../src/city-repairs.js) places eight instances around each curbside excavation. It builds the depressions and asphalt patches in the street mesh so the road renderer and tyres can share a single height profile. Edit the `works` array there to move the sites.
- The Porto signal has a 9.15 m arm. Its two heads sit 5.05 and 8.55 m from the post over the 3.5 m lanes. Preserve the post origin and approach direction. The neon district uses the horizontal signal and pedestrian button.
- Keep the lens materials `M_lensR`, `M_lensY`, `M_lensG`, `M_pedR` and `M_pedG`. [neon-props.js](../../src/neon-props.js) maps those names to the live signal phases.
- Hotel Stella occupies the southeast corner of block (3, 2) in seed 77. Its 25 × 24 m footprint is centred on the scene origin at sidewalk level. The main frontage faces Blender −Y and the arcade faces +X. Keep the two silhouettes aligned. Preserve the far scene's `Facade` object and the `Glazing` material prefix. Other mid-rise and tower facades are assembled by [city-kit.js](../../src/city-kit.js) with the existing [village kit](../villages.py).

## Provenance

The procedural geometry was authored for Strada with ChatGPT assistance. The consolidated generators preserve the construction steps of the signal and hotel prototypes. They create the meshes from coordinates, profiles and seeded variations. The walk and stop pictograms use mathematical stroke masks. No existing signal GLBs or hotel binaries are used as generator inputs. The editable scenes were regenerated for this source release. The cone was added later using independent ring profiles and four solid materials, without imported meshes or textures. Both export paths reproduced the original signal and hotel files at commit `7b047932597dfbb9881037a5d09332ed40849002`.

Hotel lettering uses **Liberation Serif Regular** from [Liberation Fonts](https://github.com/liberationfonts), identified as SIL Open Font License 1.1 in the installed font package. The scenes store the signs as meshes. No font file is bundled. For a procedural rebuild set `STRADA_SERIF` to the full path of `LiberationSerif-Regular.ttf`. The Linux default is `/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf`. The reference font SHA-256 is `9caef765d2e891c10dd73658894f01e660fe0c1c83e0bda7d6edf561d8f623d4`.

See the existing [project license](../../LICENSE) and [Three.js notice](../../THREE-LICENSE.txt). This record covers only the five assets listed here. It makes no claim about the origin of unrelated game assets or separate character studies.
