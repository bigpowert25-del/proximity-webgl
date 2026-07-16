---
name: proximity-webgl
description: Build or extend browser-native WebGL proximity-field interactions with GPU instancing and shaders, including pointer/touch-driven repulsion, attraction, waves, vortices, aggregation, or grid deformation. Use when the user asks for “几何节点网页”, “接近函数”, “鼠标靠近排斥/聚合/形变”, “程序化点阵”, “实例网格”, “WebGL proximity field”, or wants a runnable browser equivalent of a Geometry Nodes interaction. Do not use for Blender-only offline node setups, ordinary 2D hover effects, or image-only design concepts.
---

# Proximity WebGL

Build a runnable, GPU-first proximity interaction instead of stopping at a concept or code sketch. Preserve the user's existing stack and scope.

## Start from the right base

1. Read the applicable `AGENTS.md`, project brief, references, and existing UI before editing.
2. Decide whether the task is browser-native or explicitly requires Blender/GLB.
3. For a new React/Vite project, copy `assets/starter/` into the requested directory and adapt it. Do not copy `node_modules`, caches, or build output.
4. For an existing project, reuse its framework and integrate only the field architecture; do not overwrite unrelated styling or behavior.
5. When visual polish is also central, combine this interaction workflow with the applicable frontend design skill.

## Implement the interaction

- Prefer `THREE.InstancedBufferGeometry`, `InstancedMesh`, WebGPU instancing, or an equivalent single-batch technique.
- Compute proximity, falloff, displacement, scale, and color in a vertex or compute shader when instance count is high.
- Map pointer or touch input into field/world coordinates with ray-plane intersection or an equivalent camera-aware method.
- Smooth input and uniform changes; avoid snapping instances directly to raw pointer positions.
- Provide at least two meaningful behaviors when the brief allows it: repel, attract, wave, twist, gather, or vortex.
- Expose useful controls such as radius, force, falloff, wave amplitude, speed, mode, density, pause, and reset.
- Keep the field itself to one draw call when practical. Count helper grids and post-processing separately.

When the user wants an organic, breathing, jellyfish-like, or “生命体” field, read `references/lifeform-recipe.md` and layer ambient motion with local proximity response instead of adding a separate scene system.

Read `references/field-architecture.md` when implementing shader math, density tiers, pointer mapping, or diagnosing performance.

## Preserve performance and accessibility

- Default coarse-pointer or narrow-screen devices to a lower instance count, lower pixel-ratio cap, and cheaper antialiasing path.
- Keep touch interaction usable without blocking normal vertical scrolling.
- Respect `prefers-reduced-motion` by lowering or pausing ambient motion.
- Provide a visible fallback if WebGL initialization fails.
- Use semantic buttons, explicit slider labels, keyboard focus states, and readable control contrast.
- Show live FPS, instance count, or draw calls when a tuning panel is part of the experience.

## Treat Blender and GLB honestly

- If Blender was not used, state that the result is a browser-equivalent implementation.
- If Blender is required, preserve the `.blend` source, document Geometry Nodes inputs, export the GLB, and include exact export settings.
- Do not imply that browser shaders reproduce Blender node graphs one-to-one.

## Validate before delivery

1. Install dependencies with a project-local lockfile.
2. Run lint/type checks and a production build.
3. Open the result in a real browser and verify the canvas, controls, at least two modes, and runtime logs.
4. Check one desktop viewport near 1280×720 and one mobile viewport near 390×844.
5. Confirm the mobile density reduction using a visible metric or code-level assertion.
6. Fix browser errors and current-library deprecation warnings.
7. Deliver a README with run commands, architecture, controls, mobile degradation, Blender/GLB status, and actual validation results.

Do not report completion when only a plan, screenshot, or static mockup exists.
