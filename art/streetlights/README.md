# Strada streetlights

Original Blender models installed in Kabukichō-9. The running game loads copies of these three GLBs from public/neon/models on the first visit.

| Model | Height | Triangles | Location |
| --- | ---: | ---: | --- |
| Arco | 8.33 m | 2,652 | 38 staggered avenue posts, with a cool LED over the parking strip |
| Linea | 6.42 m | 2,252 | 20 cross-street posts, with separate road and footpath optics |
| Corte | 4.12 m | 1,924 | Five warm lanterns between the hanging lights in the alley |

## Placement

Each GLB has its own ground origin at the centre of the base plate. Units are metres. In Three.js the vertical axis is +Y and the main arm points along +X. Place the bases on the pavement at CURB. Use yaw 0 on the west side, π on the east and −π/2 for the north side of each cross street. The alley alternates local z between +1.65 and −1.65 at x = −18.75, −27.75, −41.25, −50.25 and −63.75 m. Pedestrians avoid the bases. The player and vehicle collision probes use a 20 cm plinth radius.

The district shares one geometry per design and maps Arco LED, Linea LED and Amber opal to night emission. The district light map switches with the optics at sunset and dawn. Keep these material names when editing. After export, replace the GLBs in both this directory and public/neon/models. Run node --test tests/signal-models.test.js from the repository root.

## Editing and export

Streetlights.blend holds three collections displayed side by side. Keep the display offsets of −4, 0 and +4 m along X for Arco, Linea and Corte respectively. The exporter removes these offsets. Run from this directory with Blender 4.3.2. Use a fresh output folder to avoid overwriting previous work.

Re-export your edited scene.

```sh
blender -b Streetlights.blend --python-exit-code 1 -P streetlights.py -- edited --export
```

Regenerate the original scene and models from the script.

```sh
blender -b --factory-startup --python-exit-code 1 -P streetlights.py -- generated
```

## Provenance

Created for Strada with ChatGPT assistance. The script builds the geometry from profiles, swept tubes, boxes and bevels. All materials use procedural parameters. No third-party meshes or textures are required.
