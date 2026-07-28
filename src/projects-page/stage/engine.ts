// The WebGL half of the stage section: forge sparks drifting through a
// liquid-bronze backdrop, on a camera that orbits as you scroll.
//
// Deliberately framework-agnostic. React hands it a canvas and a scroll
// progress each frame; it hands back the *smoothed* progress so the DOM
// overlay animates off the same inertia the camera does.

import * as THREE from 'three';
import { bgFragmentShader, bgVertexShader } from './shader';
import {
  CAMERA,
  LERP,
  SMALL_SCREEN_PX,
  SPARK_COUNT,
  SPARK_COUNT_SMALL,
} from './constants';

/** Phones pay for every pixel of the fullscreen shader, so cap the buffer
 *  well below the 3x panels some of them report. */
function pixelRatioFor(width: number) {
  const cap = width <= SMALL_SCREEN_PX ? 1.5 : 2;
  return Math.min(window.devicePixelRatio, cap);
}

interface SparkDatum {
  speedX: number;
  speedY: number;
  speedZ: number;
  swaySpeed: number;
  swayRadius: number;
  phase: number;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Freezes time-driven motion; scroll-driven motion still resolves. */
  reducedMotion?: boolean;
  /** Called every rendered frame with the inertia-smoothed progress. */
  onFrame?: (smoothedProgress: number) => void;
}

export interface StageHandle {
  /** Raw section progress, 0 at the top of the section, 1 at the bottom. */
  setProgress(progress: number): void;
  /** Pointer in normalized device-ish space, both axes -1…1. */
  setPointer(x: number, y: number): void;
  resize(width: number, height: number): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

/** White core fading to transparent — one 16px texture shared by all sparks. */
function createSparkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.3)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 16);
  return new THREE.CanvasTexture(canvas);
}

export function createStage({
  canvas,
  reducedMotion = false,
  onFrame,
}: StageOptions): StageHandle {
  let width = canvas.clientWidth || window.innerWidth;
  let height = canvas.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  scene.fog = new THREE.FogExp2('#000000', 0.01);

  const camera = new THREE.PerspectiveCamera(
    CAMERA.fov,
    width / height,
    CAMERA.near,
    CAMERA.far
  );
  camera.position.set(...CAMERA.start);
  scene.add(camera);

  // --- Backdrop ------------------------------------------------------------
  const shaderUniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(width, height) },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uScroll: { value: 0 },
  };

  const bgMaterial = new THREE.ShaderMaterial({
    vertexShader: bgVertexShader,
    fragmentShader: bgFragmentShader,
    uniforms: shaderUniforms,
    depthWrite: false,
    depthTest: false,
  });
  const bgGeometry = new THREE.PlaneGeometry(30, 30);
  const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
  bgMesh.position.set(0, 0, -8);
  bgMesh.renderOrder = -10;
  camera.add(bgMesh); // parented to the camera so it always fills the frame

  // --- Renderer ------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(pixelRatioFor(width));
  // Tone mapping still matters — it shapes the shader backdrop and the sparks.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 2.2;

  // No lights and no shadow map: the only things left in the scene are the
  // backdrop (ShaderMaterial) and the sparks (PointsMaterial), both unlit. The
  // chiaroscuro rig existed solely for the statue, and a shadow pass with
  // nothing to cast was pure per-frame cost. Restore both alongside any future
  // lit geometry.

  // --- Forge sparks --------------------------------------------------------
  const sparkData: SparkDatum[] = [];
  const sparkGeometry = new THREE.BufferGeometry();
  const sparkCount =
    width <= SMALL_SCREEN_PX ? SPARK_COUNT_SMALL : SPARK_COUNT;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkColors = new Float32Array(sparkCount * 3);

  for (let i = 0; i < sparkCount; i++) {
    sparkPositions[i * 3] = (Math.random() - 0.5) * 6.5;
    sparkPositions[i * 3 + 1] = (Math.random() - 0.5) * 5.0 - 0.5;
    sparkPositions[i * 3 + 2] = (Math.random() - 0.5) * 6.5;

    if (Math.random() < 0.6) {
      // saturated fiery orange
      sparkColors[i * 3] = 1.0;
      sparkColors[i * 3 + 1] = 0.4 + Math.random() * 0.15;
      sparkColors[i * 3 + 2] = 0.05 + Math.random() * 0.1;
    } else {
      // cosmic icy light-blue, picking up the rim light
      sparkColors[i * 3] = 0.55 + Math.random() * 0.15;
      sparkColors[i * 3 + 1] = 0.82 + Math.random() * 0.12;
      sparkColors[i * 3 + 2] = 1.0;
    }

    sparkData.push({
      speedX: (Math.random() - 0.5) * 0.4,
      speedY: 0.15 + Math.random() * 0.3,
      speedZ: (Math.random() - 0.5) * 0.4,
      swaySpeed: 0.5 + Math.random() * 1.5,
      swayRadius: 0.05 + Math.random() * 0.15,
      phase: Math.random() * Math.PI * 2,
    });
  }

  sparkGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(sparkPositions, 3)
  );
  sparkGeometry.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));

  const sparkTexture = createSparkTexture();
  const sparkMaterial = new THREE.PointsMaterial({
    size: 0.025,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    map: sparkTexture,
  });
  const sparkParticles = new THREE.Points(sparkGeometry, sparkMaterial);
  scene.add(sparkParticles);

  let disposed = false;

  // --- Frame loop ----------------------------------------------------------
  const clock = new THREE.Clock();
  let targetProgress = 0;
  let smoothedProgress = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let running = false;

  const targetPos = new THREE.Vector3();
  const targetLookAt = new THREE.Vector3();

  function frame() {
    const deltaTime = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    smoothedProgress += (targetProgress - smoothedProgress) * LERP.scroll;
    pointerX += (targetPointerX - pointerX) * LERP.mouse;
    pointerY += (targetPointerY - pointerY) * LERP.mouse;

    // Sparks rise, sway, and get whipped up when you scroll fast.
    if (!reducedMotion) {
      const positions = sparkGeometry.attributes.position.array as Float32Array;
      const scrollVelocity = Math.abs(targetProgress - smoothedProgress);
      const speedMultiplier = 1.0 + scrollVelocity * 9.0;
      const turbulence = scrollVelocity * 0.8;

      for (let i = 0; i < sparkCount; i++) {
        const idx = i * 3;
        const data = sparkData[i];
        positions[idx] += data.speedX * deltaTime * speedMultiplier;
        positions[idx + 1] += data.speedY * deltaTime * speedMultiplier;
        positions[idx + 2] += data.speedZ * deltaTime * speedMultiplier;

        const currentSway = data.swayRadius * (1.0 + turbulence * 4.0);
        positions[idx] +=
          Math.sin(elapsed * data.swaySpeed + data.phase) * currentSway * deltaTime;
        positions[idx + 2] +=
          Math.cos(elapsed * data.swaySpeed + data.phase) * currentSway * deltaTime;

        if (
          positions[idx + 1] > 3.0 ||
          Math.abs(positions[idx]) > 3.5 ||
          Math.abs(positions[idx + 2]) > 3.5
        ) {
          positions[idx + 1] = -2.5;
          positions[idx] = (Math.random() - 0.5) * 3.0;
          positions[idx + 2] = (Math.random() - 0.5) * 3.0;
        }
      }
      sparkGeometry.attributes.position.needsUpdate = true;
    }

    // A full 360° orbit across the section, rising and closing in at the
    // halfway point.
    const phi = smoothedProgress * Math.PI * 2.0;
    const orbitY =
      CAMERA.baseHeight + Math.sin(smoothedProgress * Math.PI) * CAMERA.heightRise;
    const radius =
      CAMERA.baseRadius - Math.sin(smoothedProgress * Math.PI) * CAMERA.radiusDip;

    // Framing sits left of centre at the top so the opening copy has room,
    // then eases back to centre.
    const transitionProgress = Math.min(1.0, smoothedProgress / CAMERA.framingEase);
    const easeFactor = (Math.cos(transitionProgress * Math.PI) + 1.0) * 0.5;

    targetPos.set(radius * Math.sin(phi), orbitY, radius * Math.cos(phi));
    targetLookAt.set(CAMERA.lookAtXOffset * easeFactor, CAMERA.lookAtY, 0);
    camera.position.lerp(targetPos, CAMERA.followLerp);
    camera.lookAt(targetLookAt);

    if (!reducedMotion) shaderUniforms.uTime.value = elapsed;
    shaderUniforms.uMouse.value.set(pointerX, -pointerY);
    shaderUniforms.uScroll.value = smoothedProgress;

    onFrame?.(smoothedProgress);
    renderer.render(scene, camera);
  }

  return {
    setProgress(progress) {
      targetProgress = progress;
    },
    setPointer(x, y) {
      targetPointerX = x;
      targetPointerY = y;
    },
    resize(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(pixelRatioFor(width));
      shaderUniforms.uResolution.value.set(width, height);
    },
    start() {
      if (running || disposed) return;
      running = true;
      clock.getDelta(); // drop the gap accrued while paused
      renderer.setAnimationLoop(frame);
    },
    stop() {
      if (!running) return;
      running = false;
      renderer.setAnimationLoop(null);
    },
    dispose() {
      disposed = true;
      running = false;
      renderer.setAnimationLoop(null);

      bgGeometry.dispose();
      bgMaterial.dispose();
      sparkGeometry.dispose();
      sparkMaterial.dispose();
      sparkTexture.dispose();
      renderer.dispose();
    },
  };
}
