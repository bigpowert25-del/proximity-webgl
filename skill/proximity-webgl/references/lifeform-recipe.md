# Organic lifeform field recipe

Use one instanced field and combine three motion layers:

1. Ambient breathing: low-frequency radial scale driven by time, radius, and a per-instance phase.
2. Membrane wave: small vertical sine displacement that travels across the field.
3. Local response: pointer influence adds repulsion, lift, attraction, or vortex without replacing the ambient motion.

Example vertex-shader structure:

```glsl
float radial = length(basePosition.xz);
float breath = 0.5 + 0.5 * sin(time * 1.35 + radial * 0.52 + phase * 0.22);
float membrane = sin(radial * 1.75 - time * 2.1 + phase) * waveAmount;

center.xz *= 1.0 + breath * 0.035;
center.y += membrane * motion;
center.xz += direction * influence * force * 0.82;
center.y += influence * (0.4 + breath * 0.8);
```

Keep the effect readable:

- Use a restrained base color and a brighter response color; purple/cyan or dark neutral/acid work well.
- Make ambient displacement smaller than pointer displacement.
- Smooth pointer uniforms so the organism appears to react rather than snap.
- Preserve a visible rest state when the pointer leaves.
- Do not allocate colors, vectors, or materials inside the render loop.

Validation:

- Confirm the ambient field moves before pointer input.
- Confirm pointer movement changes local geometry, not only color.
- Switch to at least one non-organic mode to prove the shared field architecture still works.
- Verify the mobile density tier and reduced-motion behavior.
