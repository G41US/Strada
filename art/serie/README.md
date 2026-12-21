# Serie vehicles

These are four new body designs on existing Strada running gear. The garage lists the matching chassis. Each has its own paint and design settings, full body for driving and lighter body for city traffic and reflections.

| Garage | Model | Type | Chassis and cockpit | Traffic slot |
| --- | --- | --- | --- | --- |
| 05 | Savio | Sports sedan | Corsa 6S | 6 |
| 06 | Vetta | SUV | Falco R | 7 |
| 07 | Brenta | Pickup | Falco R | 8 |
| 08 | Lampo | GT coupe | Corsa 6S | 9 |

## Rebuilding

Use Blender 4.3.2 from the repository root. Verify the editable scenes against the four player packets without overwriting them.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P art/serie/serie.py -- verify
```

After editing the Savio body meshes in Edit Mode, re-export its driving body. Preserve the body collection, numeric part prefixes, material finish tags, pivot hierarchy and object transforms. Apply modifiers before export. The reference wheels in each scene illustrate the axle locations. In play the matching chassis supplies the wheel assemblies.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P art/serie/serie.py -- export Savio
```

To change both detail levels, edit the generator. The following command replaces all four Blender scenes and their eight model packets. Save manual edits separately first. Append `-- Brenta` to limit regeneration to one vehicle.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P art/serie/serie.py
node --test tests/serie.test.js tests/cockpit.test.js
```

## Implementation and provenance

The generator uses this project's Viaggio workshop for the continuous body pressing, trim tools, materials, wheel references and STR1 packing. The new forms, glass openings, trim, bed, spoilers and lamp layouts are generated from the source here with ChatGPT assistance. No external vehicle meshes or textures were imported.

Each gzip packet contains a STR1 header and one indexed body group. The loader checks every axle dimension against its donor before attaching the shared wheels. Cockpit geometry, instruments, handling, drivetrain, sound and performance figures are inherited from that chassis. The original private-drive protocol still sends the chassis and paint, so a second client sees the donor body. Road traffic outside the cities keeps its six original models.
