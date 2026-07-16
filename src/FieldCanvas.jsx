import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPointer;
  uniform float uRadius;
  uniform float uForce;
  uniform float uFalloff;
  uniform float uWave;
  uniform float uMode;
  uniform float uMotion;

  attribute vec3 aOffset;
  attribute float aPhase;
  attribute float aScale;

  varying float vInfluence;
  varying float vHeight;
  varying vec3 vNormal;
  varying float vDepth;

  mat2 rotate2d(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c);
  }

  void main() {
    vec3 center = aOffset;
    vec2 fromPointer = center.xz - uPointer.xz;
    float distanceToPointer = length(fromPointer);
    vec2 direction = normalize(fromPointer + vec2(0.0001));
    float normalizedDistance = clamp(1.0 - distanceToPointer / max(uRadius, 0.001), 0.0, 1.0);
    float influence = pow(normalizedDistance, uFalloff) * uMotion;

    if (uMode < 0.5) {
      center.xz += direction * influence * uForce;
      center.y += influence * (0.35 + uForce * 0.42);
    } else if (uMode < 1.5) {
      center.xz -= direction * influence * uForce * 0.62;
      center.y += sin(distanceToPointer * 3.2 - uTime * 3.0 + aPhase) * influence * uWave;
    } else if (uMode < 2.5) {
      vec2 orbit = rotate2d(influence * uForce * 0.95) * fromPointer;
      center.xz = uPointer.xz + orbit;
      center.y += influence * uForce * (0.28 + 0.42 * sin(uTime * 2.4 + aPhase));
    } else {
      float radial = length(aOffset.xz);
      float breath = 0.5 + 0.5 * sin(uTime * 1.35 + radial * 0.52 + aPhase * 0.22);
      float membrane = sin(radial * 1.75 - uTime * 2.1 + aPhase) * (0.12 + uWave * 0.12);
      center.xz *= 1.0 + breath * 0.035;
      center.y += membrane * uMotion;
      center.xz += direction * influence * uForce * 0.82;
      center.y += influence * (0.4 + breath * 0.8);
    }

    float ambientWave = sin(length(aOffset.xz) * 0.82 - uTime * 0.72 + aPhase) * 0.045 * uWave * uMotion;
    center.y += ambientWave;

    float lifeHeight = uMode > 2.5 ? 0.2 * (0.5 + 0.5 * sin(uTime * 1.7 + aPhase)) : 0.0;
    float instanceHeight = 0.48 + lifeHeight + influence * (0.9 + uForce * 0.28);
    vec3 transformed = position;
    transformed.xz *= aScale * mix(0.72, 1.28, influence);
    transformed.y *= instanceHeight;
    transformed += center;

    vec4 viewPosition = modelViewMatrix * vec4(transformed, 1.0);
    gl_Position = projectionMatrix * viewPosition;

    vInfluence = influence;
    vHeight = center.y;
    vNormal = normalize(normalMatrix * normal);
    vDepth = -viewPosition.z;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform vec3 uBaseColor;
  uniform vec3 uHotColor;
  uniform vec3 uFogColor;

  varying float vInfluence;
  varying float vHeight;
  varying vec3 vNormal;
  varying float vDepth;

  void main() {
    vec3 lightDirection = normalize(vec3(-0.35, 0.85, 0.45));
    float diffuse = 0.36 + max(dot(vNormal, lightDirection), 0.0) * 0.74;
    float edge = pow(1.0 - abs(vNormal.z), 2.0) * 0.12;
    vec3 fieldColor = mix(uBaseColor, uHotColor, smoothstep(0.04, 0.92, vInfluence));
    fieldColor += vec3(0.06, 0.08, 0.11) * max(vHeight, 0.0);
    vec3 litColor = fieldColor * diffuse + edge;
    float fogFactor = smoothstep(8.5, 18.0, vDepth);
    gl_FragColor = vec4(mix(litColor, uFogColor, fogFactor), 1.0);
  }
`;

function buildFieldGeometry(columns, rows) {
  const source = new THREE.BoxGeometry(0.105, 0.62, 0.105, 1, 1, 1);
  source.translate(0, 0.31, 0);

  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = source.index;
  geometry.setAttribute('position', source.attributes.position.clone());
  geometry.setAttribute('normal', source.attributes.normal.clone());
  geometry.setAttribute('uv', source.attributes.uv.clone());

  const count = columns * rows;
  const offsets = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const scales = new Float32Array(count);
  const spacingX = 13.2 / Math.max(columns - 1, 1);
  const spacingZ = 8.2 / Math.max(rows - 1, 1);
  let index = 0;

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x = column * spacingX - 6.6;
      const z = row * spacingZ - 4.1;
      const deterministicNoise = Math.sin(column * 12.9898 + row * 78.233) * 43758.5453;
      const fractNoise = deterministicNoise - Math.floor(deterministicNoise);

      offsets[index * 3] = x;
      offsets[index * 3 + 1] = 0;
      offsets[index * 3 + 2] = z;
      phases[index] = fractNoise * Math.PI * 2;
      scales[index] = 0.72 + fractNoise * 0.58;
      index += 1;
    }
  }

  geometry.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  geometry.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
  geometry.instanceCount = count;
  geometry.computeBoundingSphere();
  source.dispose();
  return { geometry, count };
}

function getGridSize(quality, compact) {
  if (quality === 'eco' || compact) return { columns: 40, rows: 24 };
  if (quality === 'ultra') return { columns: 82, rows: 50 };
  return { columns: 66, rows: 40 };
}

export default function FieldCanvas({ settings, paused, quality, onPerformance, onWebGLError }) {
  const mountRef = useRef(null);
  const settingsRef = useRef(settings);
  const pausedRef = useRef(paused);
  const performanceRef = useRef(onPerformance);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    performanceRef.current = onPerformance;
  }, [onPerformance]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const compact = window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { columns, rows } = getGridSize(quality, compact);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b0c0c');
    scene.fog = new THREE.Fog('#0b0c0c', 10, 19);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(compact ? 0 : 0.35, compact ? 9.2 : 8.1, compact ? 13.8 : 13.2);
    camera.lookAt(0, 0.2, 0);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !compact, powerPreference: 'high-performance' });
    } catch (error) {
      onWebGLError?.(error);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.25 : quality === 'ultra' ? 1.75 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-label', 'GPU 实例化近场几何交互画布');
    mount.appendChild(renderer.domElement);

    const { geometry, count } = buildFieldGeometry(columns, rows);
    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector3(100, 0, 100) },
      uRadius: { value: settingsRef.current.radius },
      uForce: { value: settingsRef.current.force },
      uFalloff: { value: settingsRef.current.falloff },
      uWave: { value: settingsRef.current.wave },
      uMode: { value: settingsRef.current.mode },
      uMotion: { value: reducedMotion ? 0.45 : 1 },
      uBaseColor: { value: new THREE.Color('#53616f') },
      uHotColor: { value: new THREE.Color('#e7ff53') },
      uFogColor: { value: new THREE.Color('#0b0c0c') },
    };
    const normalBaseColor = new THREE.Color('#53616f');
    const lifeBaseColor = new THREE.Color('#4b2f73');
    const normalHotColor = new THREE.Color('#e7ff53');
    const lifeHotColor = new THREE.Color('#68f3ff');

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const grid = new THREE.GridHelper(18, 44, '#303638', '#191d1e');
    grid.position.y = -0.012;
    grid.material.transparent = true;
    grid.material.opacity = compact ? 0.16 : 0.28;
    scene.add(grid);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(2, 2);
    const interactionPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pointerTarget = { x: 100, z: 100 };
    const pointerXTo = gsap.quickTo(pointerTarget, 'x', { duration: 0.34, ease: 'power3.out' });
    const pointerZTo = gsap.quickTo(pointerTarget, 'z', { duration: 0.34, ease: 'power3.out' });

    const updatePointer = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(interactionPlane, hit)) {
        pointerXTo(THREE.MathUtils.clamp(hit.x, -7, 7));
        pointerZTo(THREE.MathUtils.clamp(hit.z, -4.6, 4.6));
      }
    };

    const clearPointer = () => {
      pointerXTo(100);
      pointerZTo(100);
    };

    renderer.domElement.addEventListener('pointerdown', updatePointer, { passive: true });
    renderer.domElement.addEventListener('pointermove', updatePointer, { passive: true });
    renderer.domElement.addEventListener('pointerleave', clearPointer, { passive: true });

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();

    const timer = new THREE.Timer();
    timer.connect(document);
    let animationFrame = 0;
    let frames = 0;
    let lastReport = performance.now();

    const render = (now) => {
      timer.update(now);
      const delta = Math.min(timer.getDelta(), 0.05);
      const current = settingsRef.current;
      const motion = pausedRef.current ? 0 : reducedMotion ? 0.45 : 1;

      uniforms.uTime.value += delta * current.speed * motion;
      uniforms.uPointer.value.x = THREE.MathUtils.lerp(uniforms.uPointer.value.x, pointerTarget.x, 0.16);
      uniforms.uPointer.value.z = THREE.MathUtils.lerp(uniforms.uPointer.value.z, pointerTarget.z, 0.16);
      uniforms.uRadius.value = THREE.MathUtils.lerp(uniforms.uRadius.value, current.radius, 0.1);
      uniforms.uForce.value = THREE.MathUtils.lerp(uniforms.uForce.value, current.force, 0.1);
      uniforms.uFalloff.value = THREE.MathUtils.lerp(uniforms.uFalloff.value, current.falloff, 0.1);
      uniforms.uWave.value = THREE.MathUtils.lerp(uniforms.uWave.value, current.wave, 0.1);
      uniforms.uMode.value = current.mode;
      uniforms.uMotion.value = THREE.MathUtils.lerp(uniforms.uMotion.value, motion, 0.1);
      const targetBase = current.mode === 3 ? lifeBaseColor : normalBaseColor;
      const targetHot = current.mode === 3 ? lifeHotColor : normalHotColor;
      uniforms.uBaseColor.value.lerp(targetBase, 0.06);
      uniforms.uHotColor.value.lerp(targetHot, 0.06);

      camera.position.x = Math.sin(uniforms.uTime.value * 0.08) * 0.32 * motion;
      camera.lookAt(0, 0.18, 0);
      renderer.render(scene, camera);

      frames += 1;
      if (now - lastReport > 900) {
        const fps = Math.round((frames * 1000) / (now - lastReport));
        performanceRef.current?.({ fps, instances: count, drawCalls: renderer.info.render.calls });
        frames = 0;
        lastReport = now;
      }
      animationFrame = requestAnimationFrame(render);
    };

    animationFrame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', updatePointer);
      renderer.domElement.removeEventListener('pointermove', updatePointer);
      renderer.domElement.removeEventListener('pointerleave', clearPointer);
      gsap.killTweensOf(pointerTarget);
      geometry.dispose();
      material.dispose();
      grid.geometry.dispose();
      grid.material.dispose();
      timer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [quality, onWebGLError]);

  return <div className="field-canvas" ref={mountRef} />;
}
