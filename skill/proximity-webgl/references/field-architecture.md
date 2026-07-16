# Proximity field architecture

Use this reference for the reusable technical pattern. Adapt values to the scene, camera, and device budget.

## GPU data model

Store per-instance base position, phase, and scale as instanced attributes. Share base geometry and material.

```glsl
vec2 delta = basePosition.xz - pointer.xz;
float distanceToPointer = length(delta);
float normalized = clamp(1.0 - distanceToPointer / radius, 0.0, 1.0);
float influence = pow(normalized, falloff);
vec2 direction = normalize(delta + vec2(0.0001));
```

Apply a behavior after calculating `influence`:

- Repel: `center.xz += direction * influence * force`
- Attract: `center.xz -= direction * influence * force`
- Wave: add `sin(distance * frequency - time * speed) * influence`
- Vortex: rotate `delta` around the pointer by an angle derived from `influence * force`

Interpolate uniforms on the render loop so slider and pointer changes remain smooth.

## Pointer mapping

Convert the DOM pointer to normalized device coordinates, cast a ray from the camera, and intersect the field plane. Clamp the hit to the usable field bounds. Move the target off-field on pointer leave so instances settle naturally.

For touch, use pointer events and `touch-action: pan-y` when the page must remain scrollable.

## Suggested density tiers

| Tier | Grid | Instances | Pixel-ratio cap |
| --- | ---: | ---: | ---: |
| Eco | 40 × 24 | 960 | 1.25 |
| Balanced | 66 × 40 | 2,640 | 1.5 |
| Ultra | 82 × 50 | 4,100 | 1.75 |

Treat these as starting points, not fixed requirements. Profile on the actual target device.

## Common failure modes

- CPU-updating every matrix each frame: move distance and displacement math to the GPU.
- Pointer coordinates feel offset: use ray-plane mapping instead of direct screen-to-world scaling.
- The whole field disappears when deformed: disable frustum culling or update bounds conservatively.
- Mobile scrolling is blocked: avoid `touch-action: none` on full-height canvases.
- Runtime reports two draw calls: check whether one is an intentional helper grid before changing the instanced field.
- Large delta after returning to a hidden tab: use the current Three.js timer and Page Visibility integration.
