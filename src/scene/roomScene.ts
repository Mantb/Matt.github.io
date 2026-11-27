import gsap from 'gsap';
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import smokeFragmentShader from '../shaders/smoke/fragment.glsl';
import smokeVertexShader from '../shaders/smoke/vertex.glsl';
import type { SectionId } from '../ui/modals';
import { OrbitControls } from '../utils/OrbitControls.js';
import { createFrameArtTextures } from './frameArt';
import { createRaspberryPiModel } from './raspberryPi';
import {
  createDioramaGroundBase,
  createKeyboardKeys,
  createShelfEmbeddedProps,
} from './roomProps';
import { createTerminalScreenTexture } from './screenTexture';

export type ThemeMode = 'dark' | 'light';

export interface RoomSceneOptions {
  canvas: HTMLCanvasElement;
  onProgress?: (progress: number) => void;
  onLoaded?: () => void;
  onWebGLError?: () => void;
  onOpenSection?: (section: SectionId, projectId?: string) => void;
  onThemeChange?: (mode: ThemeMode) => void;
}

export interface RoomSceneController {
  playIntro: () => void;
  focusSection: (section: SectionId | 'overview') => void;
  resetView: () => void;
  setTheme: (mode: ThemeMode) => void;
  getTheme: () => ThemeMode;
  setInteractionPaused: (paused: boolean) => void;
  setRenderPaused: (paused: boolean) => void;
  dispose: () => void;
}

interface CameraPose {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
}

interface HotspotDescriptor {
  label: string;
  section?: SectionId;
  projectId?: string;
}

const BASE = import.meta.env.BASE_URL;

const DARK_BG_HEX = '#0e1014';
const LIGHT_BG_HEX = '#d6d3cd';

const SECTION_CAMERA_POSES: Record<SectionId, CameraPose> = {
  projects: {
    position: { x: 8.6, y: 5.2, z: 9.2 },
    target: { x: -0.6, y: 2.3, z: -1.4 },
  },
  skills: {
    position: { x: 11.2, y: 6.4, z: 10.6 },
    target: { x: -1.2, y: 3.4, z: -1.8 },
  },
  about: {
    position: { x: 13.5, y: 7.4, z: 13.8 },
    target: { x: 0.2, y: 2.1, z: -0.8 },
  },
  contact: {
    position: { x: 10.6, y: 5.8, z: 12.0 },
    target: { x: 0.8, y: 2.0, z: -0.4 },
  },
};

function getDefaultCameraPose(viewportWidth: number): CameraPose {
  if (viewportWidth < 768) {
    return {
      position: {
        x: 29.567116827654726,
        y: 14.018476147584705,
        z: 31.37040363900147,
      },
      target: {
        x: -0.08206262548844094,
        y: 3.3119233527087255,
        z: -0.7433922282864018,
      },
    };
  }
  return {
    position: {
      x: 17.49173098423395,
      y: 9.108969527553887,
      z: 17.850992894238058,
    },
    target: {
      x: 0.4624746759408973,
      y: 1.9719940043010387,
      z: -0.8300979125494505,
    },
  };
}

export function isWebGLAvailable(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext('webgl2') ||
          testCanvas.getContext('webgl') ||
          testCanvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

function createNoopController(): RoomSceneController {
  return {
    playIntro: () => undefined,
    focusSection: () => undefined,
    resetView: () => undefined,
    setTheme: () => undefined,
    getTheme: () => 'dark',
    setInteractionPaused: () => undefined,
    setRenderPaused: () => undefined,
    dispose: () => undefined,
  };
}

function isPictureFrameName(name: string): boolean {
  return (
    name.startsWith('Plane042') ||
    name.startsWith('Plane045') ||
    name.startsWith('Plane047') ||
    name.startsWith('Plane.042') ||
    name.startsWith('Plane.045') ||
    name.startsWith('Plane.047') ||
    name.includes('Photo Frame')
  );
}

function resolveHotspot(objectName: string): HotspotDescriptor | null {
  if (objectName.includes('Raspberry_Pi')) {
    return {
      label: '[2] Raspberry Pi Node — In Progress',
      section: 'projects',
      projectId: 'rpi-embedded-node',
    };
  }
  if (objectName === 'Screen' || objectName === 'Computer') {
    return {
      label: '[2] Projects — Embedded, Kernel & Systems',
      section: 'projects',
    };
  }
  if (
    objectName === 'Box_1' ||
    objectName === 'Box_2' ||
    objectName === 'Box_3' ||
    objectName === 'Clock'
  ) {
    return { label: '[1] About Matthaios', section: 'about' };
  }
  if (isPictureFrameName(objectName)) {
    return { label: '[1] About / Linux', section: 'about' };
  }
  if (objectName === 'Microphone' || objectName === 'Plane.007') {
    return { label: '[4] Contact', section: 'contact' };
  }
  return null;
}

function getHotspotForObject(
  object: THREE.Object3D | undefined,
): HotspotDescriptor | null {
  if (!object) return null;
  return (
    resolveHotspot(object.name) ??
    (object.userData.hotspot as HotspotDescriptor | undefined) ??
    null
  );
}

function saveInitialTransform(mesh: THREE.Object3D): void {
  if (!mesh.userData.initialScale) {
    mesh.userData.initialScale = mesh.scale.clone();
  }
  if (!mesh.userData.initialPosition) {
    mesh.userData.initialPosition = mesh.position.clone();
  }
  if (!mesh.userData.initialRotation) {
    mesh.userData.initialRotation = mesh.rotation.clone();
  }
}

/**
 * Initializes the Three.js developer studio scene with real-time PBR lighting,
 * soft PCF shadows, procedural Raspberry Pi, interactive hotspots, and
 * smooth GSAP camera transitions.
 */
export function createRoomScene(
  options: RoomSceneOptions,
): RoomSceneController {
  if (!isWebGLAvailable()) {
    options.onWebGLError?.();
    return createNoopController();
  }

  const sizes = {
    width: window.innerWidth,
    height: window.innerHeight,
  };

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: options.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    options.onWebGLError?.();
    return createNoopController();
  }

  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const darkBgColor = new THREE.Color(DARK_BG_HEX);
  const lightBgColor = new THREE.Color(LIGHT_BG_HEX);
  const sceneBgColor = darkBgColor.clone();
  scene.background = sceneBgColor;

  const camera = new THREE.PerspectiveCamera(
    35,
    sizes.width / sizes.height,
    0.1,
    200,
  );
  const defaultPose = getDefaultCameraPose(sizes.width);
  camera.position.set(
    defaultPose.position.x,
    defaultPose.position.y,
    defaultPose.position.z,
  );

  const controls = new OrbitControls(
    camera,
    renderer.domElement as unknown as undefined,
  );
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 5;
  controls.maxDistance = 45;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI / 2;
  controls.minAzimuthAngle = 0;
  controls.maxAzimuthAngle = Math.PI / 2;
  controls.target.set(
    defaultPose.target.x,
    defaultPose.target.y,
    defaultPose.target.z,
  );
  controls.update();

  /** -------------------------- Studio PBR Lighting -------------------------- */
  const hemiLight = new THREE.HemisphereLight(0x94a3b8, 0x26201a, 0.75);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfef3c7, 1.35);
  keyLight.position.set(8, 14, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -7.5;
  keyLight.shadow.camera.right = 7.5;
  keyLight.shadow.camera.top = 7.5;
  keyLight.shadow.camera.bottom = -7.5;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.4);
  fillLight.position.set(-7, 6, 8);
  scene.add(fillLight);

  // Subtle warm studio accents (under-desk lamp & string lights)
  const lampLight = new THREE.PointLight(0xfbbf24, 1.4, 6, 1.6);
  lampLight.position.set(-0.8, 1.6, -2.9);
  scene.add(lampLight);

  const stringLight = new THREE.PointLight(0xfde68a, 1.1, 7, 1.6);
  stringLight.position.set(-2.5, 5.5, -1.6);
  scene.add(stringLight);

  const stringBulbNightColor = new THREE.Color(0xfde68a);
  const stringBulbDayColor = new THREE.Color(0xe2e8f0);
  const stringBulbMat = new THREE.MeshStandardMaterial({
    color: stringBulbNightColor.clone(),
    emissive: new THREE.Color(0xfbbf24),
    emissiveIntensity: 1.2,
    roughness: 0.3,
    transparent: true,
    opacity: 1.0,
  });

  /** -------------------------- Loading & Textures -------------------------- */
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, itemsLoaded, itemsTotal) => {
    if (itemsTotal > 0) {
      const pct = Math.min(100, Math.round((itemsLoaded / itemsTotal) * 100));
      options.onProgress?.(pct);
    }
  };
  manager.onLoad = () => {
    options.onProgress?.(100);
    options.onLoaded?.();
  };

  const textureLoader = new THREE.TextureLoader(manager);
  const terminalScreen = createTerminalScreenTexture();
  const frameArt = createFrameArtTextures();
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: terminalScreen.texture,
  });

  // Coffee smoke shader
  const perlinTexture = textureLoader.load(`${BASE}shaders/perlin.png`);
  perlinTexture.wrapS = THREE.RepeatWrapping;
  perlinTexture.wrapT = THREE.RepeatWrapping;

  const smokeGeometry = new THREE.PlaneGeometry(1, 1, 16, 64);
  smokeGeometry.translate(0, 0.5, 0);
  smokeGeometry.scale(0.15, 0.85, 0.15);

  const smokeMaterial = new THREE.ShaderMaterial({
    vertexShader: smokeVertexShader,
    fragmentShader: smokeFragmentShader,
    uniforms: {
      uTime: new THREE.Uniform(0),
      uPerlinTexture: new THREE.Uniform(perlinTexture),
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  });

  const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial);
  smoke.position.set(-1.59, 3.35, -0.27);
  scene.add(smoke);

  /** -------------------------- Room Model & Meshes -------------------------- */
  let chairTop: THREE.Object3D | null = null;
  let roomRoot: THREE.Group | null = null;
  let keyboardKeysDispose: (() => void) | null = null;
  let shelfPropsDispose: (() => void) | null = null;

  const dioramaBase = createDioramaGroundBase();
  scene.add(dioramaBase.group);

  const raycasterObjects: THREE.Object3D[] = [];
  const hitboxToObjectMap = new Map<THREE.Object3D, THREE.Object3D>();
  let currentIntersects: THREE.Intersection[] = [];
  let currentHoveredHitbox: THREE.Object3D | null = null;

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(`${BASE}draco/`);

  const gltfLoader = new GLTFLoader(manager);
  gltfLoader.setDRACOLoader(dracoLoader);

  gltfLoader.load(`${BASE}models/Room_Studio.glb`, (glb) => {
    roomRoot = glb.scene;
    glb.scene.updateMatrixWorld(true);

    let keyboardMesh: THREE.Mesh | null = null;
    let shelfMesh: THREE.Mesh | null = null;

    const hangingPlantMat = new THREE.MeshStandardMaterial({
      color: 0x3b6e4c,
      roughness: 0.78,
      metalness: 0.0,
    });
    const hangingPotMat = new THREE.MeshStandardMaterial({
      color: 0x9c5a3c,
      roughness: 0.82,
      metalness: 0.0,
    });
    const cactusMat = new THREE.MeshStandardMaterial({
      color: 0x4b7f52,
      roughness: 0.74,
      metalness: 0.0,
    });
    const stoneRockMat = new THREE.MeshStandardMaterial({
      color: 0x6b7280,
      roughness: 0.88,
      metalness: 0.02,
    });
    const keyboardFrameMat = new THREE.MeshStandardMaterial({
      color: 0x1b1f27,
      roughness: 0.55,
      metalness: 0.12,
    });

    glb.scene.traverse((child) => {
      if (child.name === 'Chair Top') {
        chairTop = child;
        child.userData.initialRotation = child.rotation.clone();
      }

      if (!(child instanceof THREE.Mesh)) return;

      const matName =
        child.material instanceof THREE.Material ? child.material.name : '';

      // Hide giant white studio cyclorama backdrop so the diorama island & rocks read cleanly
      if (
        child.name === 'Plane016' ||
        child.name === 'Plane.016' ||
        matName === 'Backdrop'
      ) {
        child.visible = false;
        return;
      }

      // Hide leftover fishbowl glass & bubbles sitting above the wooden stool (Y > 1.22)
      const worldBox = new THREE.Box3().setFromObject(child);
      const center = worldBox.getCenter(new THREE.Vector3());
      if (
        center.x >= -1.35 &&
        center.x <= -0.05 &&
        center.y >= 1.22 &&
        center.y <= 2.2 &&
        center.z >= 0.55 &&
        center.z <= 1.75
      ) {
        child.visible = false;
        return;
      }

      // Enable soft shadows and restore natural PBR colors on plants, rocks, and keyboard
      const materialList = Array.isArray(child.material)
        ? child.material
        : child.material instanceof THREE.Material
          ? [child.material]
          : [];
      const hasFrameArtMaterial = materialList.some(
        (m) => m.name in frameArt.byMaterialName,
      );

      if (hasFrameArtMaterial) {
        const mapFrameMat = (mat: THREE.Material): THREE.Material => {
          const artTexture = frameArt.byMaterialName[mat.name];
          if (!artTexture) return mat;
          return new THREE.MeshStandardMaterial({
            map: artTexture,
            roughness: 0.45,
            metalness: 0.04,
          });
        };
        child.material = Array.isArray(child.material)
          ? child.material.map(mapFrameMat)
          : mapFrameMat(child.material);
        child.castShadow = true;
        child.receiveShadow = true;
      } else if (child.name === 'Screen') {
        child.material = screenMaterial;
        child.castShadow = false;
        child.receiveShadow = false;
      } else if (matName === 'Glass') {
        child.material = new THREE.MeshPhysicalMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.25,
          roughness: 0.08,
          metalness: 0.1,
          depthWrite: false,
        });
        child.castShadow = false;
        child.receiveShadow = false;
      } else if (matName === 'Lightbulb top') {
        child.material = stringBulbMat;
      } else if (matName === 'Hanging Plant') {
        child.material = hangingPlantMat;
        child.castShadow = true;
        child.receiveShadow = true;
      } else if (child.name === 'Cylinder009' || child.name === 'Cylinder.009') {
        child.material = hangingPotMat;
        child.castShadow = true;
        child.receiveShadow = true;
      } else if (matName === 'Cactus') {
        child.material = cactusMat;
        child.castShadow = true;
        child.receiveShadow = true;
      } else if (matName === 'Moss on stone') {
        child.material = stoneRockMat;
        child.castShadow = true;
        child.receiveShadow = true;
      } else if (
        child.name === 'Cube003' ||
        child.name === 'Cube.003' ||
        matName === 'Keyboard'
      ) {
        child.material = keyboardFrameMat;
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.name === 'Cube003' || child.name === 'Cube.003') {
          keyboardMesh = child;
        }
      } else {
        if (child.name === 'Cube027' || child.name === 'Cube.027') {
          shelfMesh = child;
        }
        child.castShadow = true;
        child.receiveShadow = true;
      }

      if (child.name === 'Plane.007') {
        // Coffee mug world position for steam
        const worldPos = new THREE.Vector3();
        child.getWorldPosition(worldPos);
        smoke.position.set(worldPos.x, worldPos.y + 0.2, worldPos.z);
      }

      const isFrameChild =
        isPictureFrameName(child.name) ||
        materialList.some((m) => m.name.includes('Photo Frame'));
      const hotspot =
        resolveHotspot(child.name) ??
        (isFrameChild ? { label: '[1] About / Linux', section: 'about' as SectionId } : null);
      if (hotspot) {
        const targetObj =
          isFrameChild && child.parent && isPictureFrameName(child.parent.name)
            ? child.parent
            : child;
        saveInitialTransform(targetObj);
        targetObj.userData.hotspot = hotspot;
        raycasterObjects.push(child);
        hitboxToObjectMap.set(child, targetObj);
      }
    });

    if (keyboardMesh) {
      const kbBox = new THREE.Box3().setFromObject(keyboardMesh);
      const keys = createKeyboardKeys(kbBox);
      glb.scene.add(keys.group);
      keyboardKeysDispose = keys.dispose;
    }

    if (shelfMesh) {
      const shelfBox = new THREE.Box3().setFromObject(shelfMesh);
      const shelfProps = createShelfEmbeddedProps(shelfBox);
      glb.scene.add(shelfProps.group);
      shelfPropsDispose = shelfProps.dispose;
    }

    roomRoot.scale.set(0.96, 0.96, 0.96);
    scene.add(glb.scene);
  });

  // Procedural 3D Raspberry Pi sitting flush on top of the wooden stool (-0.71, 1.252, 1.14)
  const raspberryPi = createRaspberryPiModel(new THREE.Vector3(-0.71, 1.252, 1.14));
  raspberryPi.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  scene.add(raspberryPi.group);
  scene.add(raspberryPi.hitbox);
  raycasterObjects.push(raspberryPi.hitbox);
  hitboxToObjectMap.set(raspberryPi.hitbox, raspberryPi.group);

  const playIntro = (): void => {
    if (!roomRoot) return;
    gsap.to(roomRoot.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.85,
      ease: 'power3.out',
    });
  };

  /** -------------------------- Tooltip & Hover -------------------------- */
  const tooltipEl = document.getElementById('hotspot-tooltip');
  const tooltipLabelEl = document.getElementById('hotspot-tooltip-label');

  const updateTooltip = (label: string | null, x = 0, y = 0): void => {
    if (!tooltipEl || !tooltipLabelEl) return;
    if (!label) {
      tooltipEl.hidden = true;
      return;
    }
    tooltipLabelEl.textContent = label;
    tooltipEl.hidden = false;
    const tx = Math.min(x + 14, window.innerWidth - 240);
    const ty = Math.max(y - 36, 16);
    tooltipEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  };

  const playHoverAnimation = (
    hitbox: THREE.Object3D,
    isHovering: boolean,
  ): void => {
    const object = hitboxToObjectMap.get(hitbox);
    if (!object) return;

    const initialScale = object.userData.initialScale as
      | THREE.Vector3
      | undefined;
    const initialPosition = object.userData.initialPosition as
      | THREE.Vector3
      | undefined;
    if (!initialScale || !initialPosition) return;

    if (object.name.includes('Raspberry_Pi')) {
      gsap.to(object.scale, {
        x: initialScale.x * (isHovering ? 1.08 : 1),
        y: initialScale.y * (isHovering ? 1.08 : 1),
        z: initialScale.z * (isHovering ? 1.08 : 1),
        duration: 0.3,
        ease: 'back.out(2)',
      });
      gsap.to(object.position, {
        y: initialPosition.y + (isHovering ? 0.04 : 0),
        duration: 0.3,
        ease: 'back.out(2)',
      });
    } else if (object.name !== 'Screen' && object.name !== 'Computer') {
      const hoverScale = isHovering ? 1.08 : 1;
      gsap.to(object.scale, {
        x: initialScale.x * hoverScale,
        y: initialScale.y * hoverScale,
        z: initialScale.z * hoverScale,
        duration: 0.3,
        ease: 'back.out(2)',
      });
    }
  };

  /** -------------------------- Raycasting & Input -------------------------- */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-99, -99);
  const lastPointerClient = { x: 0, y: 0 };
  let interactionPaused = true;
  let renderPaused = false;
  let touchHappened = false;

  const clearHoverState = (): void => {
    if (currentHoveredHitbox) {
      playHoverAnimation(currentHoveredHitbox, false);
      currentHoveredHitbox = null;
    }
    currentIntersects = [];
    document.body.style.cursor = 'default';
    updateTooltip(null);
  };

  const handleRaycasterInteraction = (): void => {
    if (interactionPaused || currentIntersects.length === 0) return;

    const hitbox = currentIntersects[0].object;
    const object = hitboxToObjectMap.get(hitbox);
    if (!object) return;

    const hotspot = getHotspotForObject(object);
    if (!hotspot) return;

    if (hotspot.section) {
      options.onOpenSection?.(hotspot.section, hotspot.projectId);
    }
  };

  const handlePointerMove = (e: MouseEvent): void => {
    touchHappened = false;
    lastPointerClient.x = e.clientX;
    lastPointerClient.y = e.clientY;
    pointer.x = (e.clientX / sizes.width) * 2 - 1;
    pointer.y = -(e.clientY / sizes.height) * 2 + 1;

    if (!interactionPaused && currentHoveredHitbox) {
      const hoveredObj = hitboxToObjectMap.get(currentHoveredHitbox);
      const hotspot = getHotspotForObject(hoveredObj);
      if (hotspot) {
        updateTooltip(hotspot.label, e.clientX, e.clientY);
      }
    }
  };

  const handleTouchStart = (e: TouchEvent): void => {
    if (interactionPaused || e.touches.length === 0) return;
    touchHappened = true;
    const touch = e.touches[0];
    lastPointerClient.x = touch.clientX;
    lastPointerClient.y = touch.clientY;
    pointer.x = (touch.clientX / sizes.width) * 2 - 1;
    pointer.y = -(touch.clientY / sizes.height) * 2 + 1;
  };

  const handleTouchEnd = (): void => {
    if (interactionPaused) return;
    raycaster.setFromCamera(pointer, camera);
    currentIntersects = raycaster.intersectObjects(raycasterObjects);
    handleRaycasterInteraction();
  };

  const handleClick = (e: MouseEvent): void => {
    if (touchHappened || interactionPaused) return;
    if (e.target !== renderer.domElement) return;
    handleRaycasterInteraction();
  };

  const handleResize = (): void => {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;
    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();
    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };

  window.addEventListener('mousemove', handlePointerMove);
  renderer.domElement.addEventListener('touchstart', handleTouchStart, {
    passive: true,
  });
  renderer.domElement.addEventListener('touchend', handleTouchEnd);
  renderer.domElement.addEventListener('click', handleClick);
  window.addEventListener('resize', handleResize);

  /** -------------------------- Theme, Camera & State -------------------------- */
  let currentTheme: ThemeMode = 'dark';

  const setTheme = (mode: ThemeMode): void => {
    currentTheme = mode;
    const isDark = mode === 'dark';
    const targetBg = isDark ? darkBgColor : lightBgColor;

    gsap.to(sceneBgColor, {
      r: targetBg.r,
      g: targetBg.g,
      b: targetBg.b,
      duration: 1.0,
      ease: 'power2.inOut',
    });

    gsap.to(hemiLight, {
      intensity: isDark ? 0.75 : 1.35,
      duration: 1.0,
      ease: 'power2.inOut',
    });

    gsap.to(keyLight, {
      intensity: isDark ? 1.35 : 2.15,
      duration: 1.0,
      ease: 'power2.inOut',
    });

    gsap.to(lampLight, {
      intensity: isDark ? 1.4 : 0,
      duration: 1.0,
      ease: 'power2.inOut',
    });

    gsap.to(stringLight, {
      intensity: isDark ? 1.1 : 0,
      duration: 1.0,
      ease: 'power2.inOut',
    });

    const targetBulbColor = isDark ? stringBulbNightColor : stringBulbDayColor;
    gsap.to(stringBulbMat.color, {
      r: targetBulbColor.r,
      g: targetBulbColor.g,
      b: targetBulbColor.b,
      duration: 1.0,
      ease: 'power2.inOut',
    });

    gsap.to(stringBulbMat, {
      emissiveIntensity: isDark ? 1.2 : 0,
      opacity: isDark ? 1.0 : 0.65,
      roughness: isDark ? 0.3 : 0.22,
      duration: 1.0,
      ease: 'power2.inOut',
    });

    options.onThemeChange?.(mode);
  };

  const focusSection = (section: SectionId | 'overview'): void => {
    const pose =
      section === 'overview'
        ? getDefaultCameraPose(sizes.width)
        : SECTION_CAMERA_POSES[section];

    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);

    gsap.to(camera.position, {
      x: pose.position.x,
      y: pose.position.y,
      z: pose.position.z,
      duration: 0.9,
      ease: 'power3.inOut',
    });

    gsap.to(controls.target, {
      x: pose.target.x,
      y: pose.target.y,
      z: pose.target.z,
      duration: 0.9,
      ease: 'power3.inOut',
      onUpdate: () => {
        controls.update();
      },
    });
  };

  /** -------------------------- Render Loop -------------------------- */
  const clock = new THREE.Clock();
  let rafId = 0;
  let disposed = false;

  const renderFrame = (timestamp: number): void => {
    if (disposed) return;
    rafId = window.requestAnimationFrame(renderFrame);
    if (renderPaused) return;

    const elapsedTime = clock.getElapsedTime();

    smokeMaterial.uniforms.uTime.value = elapsedTime;
    terminalScreen.update(elapsedTime);
    raspberryPi.update(elapsedTime);
    controls.update();

    if (chairTop && chairTop.userData.initialRotation instanceof THREE.Euler) {
      const t = timestamp * 0.001;
      const offset =
        (Math.PI / 14) * Math.sin(t * 0.5) * (1 - Math.abs(Math.sin(t * 0.5)) * 0.3);
      chairTop.rotation.y = chairTop.userData.initialRotation.y + offset;
    }

    if (!interactionPaused) {
      raycaster.setFromCamera(pointer, camera);
      currentIntersects = raycaster.intersectObjects(raycasterObjects);

      if (currentIntersects.length > 0) {
        const hitObject = currentIntersects[0].object;
        const originalObj = hitboxToObjectMap.get(hitObject);

        if (hitObject !== currentHoveredHitbox) {
          if (currentHoveredHitbox) {
            playHoverAnimation(currentHoveredHitbox, false);
          }
          currentHoveredHitbox = hitObject;
          playHoverAnimation(hitObject, true);
        }

        const hotspot = getHotspotForObject(originalObj);
        if (hotspot) {
          document.body.style.cursor = 'pointer';
          updateTooltip(
            hotspot.label,
            lastPointerClient.x,
            lastPointerClient.y,
          );
        } else {
          document.body.style.cursor = 'default';
          updateTooltip(null);
        }
      } else {
        clearHoverState();
      }
    }

    renderer.render(scene, camera);
  };

  rafId = window.requestAnimationFrame(renderFrame);

  return {
    playIntro,
    focusSection,
    resetView: () => focusSection('overview'),
    setTheme,
    getTheme: () => currentTheme,
    setInteractionPaused: (paused: boolean) => {
      interactionPaused = paused;
      controls.enabled = !paused;
      if (paused) {
        clearHoverState();
      }
    },
    setRenderPaused: (paused: boolean) => {
      renderPaused = paused;
      if (paused) {
        clearHoverState();
      }
    },
    dispose: () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handlePointerMove);
      renderer.domElement.removeEventListener('touchstart', handleTouchStart);
      renderer.domElement.removeEventListener('touchend', handleTouchEnd);
      renderer.domElement.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
      dioramaBase.dispose();
      keyboardKeysDispose?.();
      shelfPropsDispose?.();
      raspberryPi.dispose();
      terminalScreen.texture.dispose();
      frameArt.dispose();
      stringBulbMat.dispose();
      renderer.dispose();
    },
  };
}
