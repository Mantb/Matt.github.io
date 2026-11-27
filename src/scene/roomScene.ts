import gsap from 'gsap';
import { Howl } from 'howler';
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PROFILE } from '../data/portfolio';
import smokeFragmentShader from '../shaders/smoke/fragment.glsl';
import smokeVertexShader from '../shaders/smoke/vertex.glsl';
import themeFragmentShader from '../shaders/theme/fragment.glsl';
import themeVertexShader from '../shaders/theme/vertex.glsl';
import type { SectionId } from '../ui/modals';
import { OrbitControls } from '../utils/OrbitControls.js';
import { createTerminalScreenTexture } from './screenTexture';

export type ThemeMode = 'dark' | 'light';

export interface RoomSceneOptions {
  canvas: HTMLCanvasElement;
  onProgress?: (progress: number) => void;
  onLoaded?: () => void;
  onWebGLError?: () => void;
  onOpenSection?: (section: SectionId) => void;
  onThemeChange?: (mode: ThemeMode) => void;
  onMuteChange?: (muted: boolean) => void;
}

export interface RoomSceneController {
  playIntro: () => void;
  startMusic: () => void;
  focusSection: (section: SectionId | 'overview') => void;
  resetView: () => void;
  setTheme: (mode: ThemeMode) => void;
  getTheme: () => ThemeMode;
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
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
  externalUrl?: string;
}

const BASE = import.meta.env.BASE_URL;

const DARK_BG_HEX = '#0b0f14';
const LIGHT_BG_HEX = '#d9cad1';

const BACKGROUND_MUSIC_VOLUME = 0.25;
const MUSIC_FADE_TIME = 500;
const PIANO_TIMEOUT = 2000;

const PIANO_KEY_MAP: Record<string, string> = {
  C1_Key: 'Key_24',
  'C#1_Key': 'Key_23',
  D1_Key: 'Key_22',
  'D#1_Key': 'Key_21',
  E1_Key: 'Key_20',
  F1_Key: 'Key_19',
  'F#1_Key': 'Key_18',
  G1_Key: 'Key_17',
  'G#1_Key': 'Key_16',
  A1_Key: 'Key_15',
  'A#1_Key': 'Key_14',
  B1_Key: 'Key_13',
  C2_Key: 'Key_12',
  'C#2_Key': 'Key_11',
  D2_Key: 'Key_10',
  'D#2_Key': 'Key_9',
  E2_Key: 'Key_8',
  F2_Key: 'Key_7',
  'F#2_Key': 'Key_6',
  G2_Key: 'Key_5',
  'G#2_Key': 'Key_4',
  A2_Key: 'Key_3',
  'A#2_Key': 'Key_2',
  B2_Key: 'Key_1',
};

const PIANO_KEY_ORDER = Object.keys(PIANO_KEY_MAP);

const INTRO_OBJECT_NAMES = [
  'Hanging_Plank_1',
  'Hanging_Plank_2',
  'My_Work_Button',
  'About_Button',
  'Contact_Button',
  'Boba',
  'GitHub',
  'YouTube',
  'Twitter',
  'Name_Letter_1',
  'Name_Letter_2',
  'Name_Letter_3',
  'Name_Letter_4',
  'Name_Letter_5',
  'Name_Letter_6',
  'Name_Letter_7',
  'Name_Letter_8',
  'Flower_1',
  'Flower_2',
  'Flower_3',
  'Flower_4',
  'Flower_5',
  'Box_1',
  'Box_2',
  'Box_3',
  'Lamp',
  'Slipper_1',
  'Slipper_2',
  'Fish_Fourth',
  'Egg_1',
  'Egg_2',
  'Egg_3',
  'Frame_1',
  'Frame_2',
  'Frame_3',
  ...PIANO_KEY_ORDER,
];

const ORIGINAL_MESH_HITBOXES = ['Bulb', 'Cactus', 'Kirby'];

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
    startMusic: () => undefined,
    focusSection: () => undefined,
    resetView: () => undefined,
    setTheme: () => undefined,
    getTheme: () => 'dark',
    setMuted: () => undefined,
    isMuted: () => true,
    setInteractionPaused: () => undefined,
    setRenderPaused: () => undefined,
    dispose: () => undefined,
  };
}

function resolveHotspot(objectName: string): HotspotDescriptor | null {
  if (objectName.includes('My_Work_Button') || objectName.includes('Screen')) {
    return {
      label: '[2] Projects — Kernel, Compilers & Systems',
      section: 'projects',
    };
  }
  if (objectName.includes('About_Button')) {
    return { label: '[1] About Matthaios', section: 'about' };
  }
  if (objectName.includes('Contact_Button')) {
    return { label: '[4] Contact', section: 'contact' };
  }
  if (
    objectName.includes('Frame_1') ||
    objectName.includes('Frame_2') ||
    objectName.includes('Frame_3')
  ) {
    return { label: '[3] Stack & Skills', section: 'skills' };
  }
  if (objectName.includes('GitHub')) {
    return { label: 'GitHub @Mantb', externalUrl: PROFILE.github };
  }
  if (PIANO_KEY_ORDER.some((key) => objectName.includes(key))) {
    return { label: 'Play Synth Key' };
  }
  return null;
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

function createStaticHitbox(originalObject: THREE.Object3D): THREE.Object3D {
  saveInitialTransform(originalObject);

  if (ORIGINAL_MESH_HITBOXES.some((name) => originalObject.name.includes(name))) {
    originalObject.userData.originalObject = originalObject;
    return originalObject;
  }

  const currentScale = originalObject.scale.clone();
  const hasZeroScale =
    currentScale.x === 0 || currentScale.y === 0 || currentScale.z === 0;

  if (hasZeroScale && originalObject.userData.originalScale instanceof THREE.Vector3) {
    originalObject.scale.copy(originalObject.userData.originalScale);
  }

  const box = new THREE.Box3().setFromObject(originalObject);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  if (hasZeroScale) {
    originalObject.scale.copy(currentScale);
  }

  const hitboxGeometry = new THREE.BoxGeometry(
    Math.max(size.x * 1.1, 0.15),
    Math.max(size.y * 1.75, 0.15),
    Math.max(size.z * 1.1, 0.15),
  );

  const hitboxMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    visible: false,
  });

  const hitbox = new THREE.Mesh(hitboxGeometry, hitboxMaterial);
  hitbox.position.copy(center);
  hitbox.name = `${originalObject.name}_Hitbox`;
  hitbox.userData.originalObject = originalObject;

  if (originalObject.name.includes('Headphones')) {
    hitbox.rotation.set(0, Math.PI / 4, 0);
  }

  return hitbox;
}

/**
 * Initializes the interactive 3D developer room scene, loaders, shaders,
 * ambient animations, audio, raycasting hotspots, and camera transitions.
 */
export function createRoomScene(options: RoomSceneOptions): RoomSceneController {
  if (!isWebGLAvailable()) {
    options.onWebGLError?.();
    return createNoopController();
  }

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

  const sizes = {
    width: window.innerWidth,
    height: window.innerHeight,
  };

  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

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

  const OrbitControlsCtor = OrbitControls as unknown as new (
    object: THREE.Camera,
    domElement: HTMLElement,
  ) => OrbitControls;
  const controls = new OrbitControlsCtor(camera, renderer.domElement);
  controls.minDistance = 5;
  controls.maxDistance = 45;
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI / 2;
  controls.minAzimuthAngle = 0;
  controls.maxAzimuthAngle = Math.PI / 2;
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;

  const initialPose = getDefaultCameraPose(sizes.width);
  camera.position.set(
    initialPose.position.x,
    initialPose.position.y,
    initialPose.position.z,
  );
  controls.target.set(
    initialPose.target.x,
    initialPose.target.y,
    initialPose.target.z,
  );
  controls.update();

  /** -------------------------- Audio Setup -------------------------- */
  let mutedState = false;
  let isMusicFaded = false;
  let pianoDebounceTimer: number | null = null;

  const backgroundMusic = new Howl({
    src: [`${BASE}audio/music/cosmic_candy.ogg`],
    loop: true,
    volume: BACKGROUND_MUSIC_VOLUME,
  });

  const clickSound = new Howl({
    src: [`${BASE}audio/sfx/click/bubble.ogg`],
    preload: true,
    volume: 0.5,
  });

  const pianoSounds: Record<string, Howl> = {};
  Object.values(PIANO_KEY_MAP).forEach((soundKey) => {
    pianoSounds[soundKey] = new Howl({
      src: [`${BASE}audio/sfx/piano/${soundKey}.ogg`],
      preload: true,
      volume: 0.5,
    });
  });

  const fadeOutBackgroundMusic = (): void => {
    if (!mutedState && !isMusicFaded) {
      backgroundMusic.fade(backgroundMusic.volume(), 0, MUSIC_FADE_TIME);
      isMusicFaded = true;
    }
  };

  const fadeInBackgroundMusic = (): void => {
    if (!mutedState && isMusicFaded) {
      backgroundMusic.fade(0, BACKGROUND_MUSIC_VOLUME, MUSIC_FADE_TIME);
      isMusicFaded = false;
    }
  };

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
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(`${BASE}draco/`);

  const gltfLoader = new GLTFLoader(manager);
  gltfLoader.setDRACOLoader(dracoLoader);

  const environmentMap = new THREE.CubeTextureLoader(manager)
    .setPath(`${BASE}textures/skybox/`)
    .load(['px.webp', 'nx.webp', 'py.webp', 'ny.webp', 'pz.webp', 'nz.webp']);

  const textureSetPaths = {
    First: {
      day: `${BASE}textures/room/day/first_texture_set_day.webp`,
      night: `${BASE}textures/room/night/first_texture_set_night.webp`,
    },
    Second: {
      day: `${BASE}textures/room/day/second_texture_set_day.webp`,
      night: `${BASE}textures/room/night/second_texture_set_night.webp`,
    },
    Third: {
      day: `${BASE}textures/room/day/third_texture_set_day.webp`,
      night: `${BASE}textures/room/night/third_texture_set_night.webp`,
    },
    Fourth: {
      day: `${BASE}textures/room/day/fourth_texture_set_day.webp`,
      night: `${BASE}textures/room/night/fourth_texture_set_night.webp`,
    },
  } as const;

  type TextureSetKey = keyof typeof textureSetPaths;

  const configureRoomTexture = (path: string): THREE.Texture => {
    const tex = textureLoader.load(path);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  };

  const loadedTextures = {
    day: {} as Record<TextureSetKey, THREE.Texture>,
    night: {} as Record<TextureSetKey, THREE.Texture>,
  };

  (Object.keys(textureSetPaths) as TextureSetKey[]).forEach((key) => {
    loadedTextures.day[key] = configureRoomTexture(textureSetPaths[key].day);
    loadedTextures.night[key] = configureRoomTexture(textureSetPaths[key].night);
  });

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    transmission: 1,
    opacity: 1,
    color: 0xfbfbfb,
    metalness: 0,
    roughness: 0,
    ior: 3,
    thickness: 0.01,
    specularIntensity: 1,
    envMap: environmentMap,
    envMapIntensity: 1,
    depthWrite: false,
    specularColor: 0xfbfbfb,
  });

  const waterMaterial = new THREE.MeshBasicMaterial({
    color: 0x558bc8,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });

  const whiteMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });

  const createMaterialForTextureSet = (
    textureSetIndex: number,
  ): THREE.ShaderMaterial => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uDayTexture1: { value: loadedTextures.day.First },
        uNightTexture1: { value: loadedTextures.night.First },
        uDayTexture2: { value: loadedTextures.day.Second },
        uNightTexture2: { value: loadedTextures.night.Second },
        uDayTexture3: { value: loadedTextures.day.Third },
        uNightTexture3: { value: loadedTextures.night.Third },
        uDayTexture4: { value: loadedTextures.day.Fourth },
        uNightTexture4: { value: loadedTextures.night.Fourth },
        uMixRatio: { value: 1.0 },
        uTextureSet: { value: textureSetIndex },
      },
      vertexShader: themeVertexShader,
      fragmentShader: themeFragmentShader,
    });
  };

  const roomMaterials: Record<TextureSetKey, THREE.ShaderMaterial> = {
    First: createMaterialForTextureSet(1),
    Second: createMaterialForTextureSet(2),
    Third: createMaterialForTextureSet(3),
    Fourth: createMaterialForTextureSet(4),
  };

  // Coffee smoke shader
  const smokeGeometry = new THREE.PlaneGeometry(1, 1, 16, 64);
  smokeGeometry.translate(0, 0.5, 0);
  smokeGeometry.scale(0.33, 1, 0.33);

  const perlinTexture = textureLoader.load(`${BASE}shaders/perlin.png`);
  perlinTexture.wrapS = THREE.RepeatWrapping;
  perlinTexture.wrapT = THREE.RepeatWrapping;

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
  smoke.position.y = 1.83;
  scene.add(smoke);

  // Live kernel terminal screen texture
  const terminalScreen = createTerminalScreenTexture();
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: terminalScreen.texture,
  });

  /** -------------------------- Room Model & Meshes -------------------------- */
  let fish: THREE.Mesh | null = null;
  let hourHand: THREE.Mesh | null = null;
  let minuteHand: THREE.Mesh | null = null;
  let chairTop: THREE.Mesh | null = null;
  const xAxisFans: THREE.Mesh[] = [];
  const yAxisFans: THREE.Mesh[] = [];

  const namedMeshes = new Map<string, THREE.Mesh>();
  const pianoKeyMeshes = new Map<string, THREE.Mesh>();
  const objectsNeedingHitboxes: THREE.Mesh[] = [];

  const raycasterObjects: THREE.Object3D[] = [];
  const hitboxToObjectMap = new Map<THREE.Object3D, THREE.Object3D>();
  let currentIntersects: THREE.Intersection[] = [];
  let currentHoveredHitbox: THREE.Object3D | null = null;

  const hasIntroAnimation = (objectName: string): boolean =>
    INTRO_OBJECT_NAMES.some((name) => objectName.includes(name));

  gltfLoader.load(`${BASE}models/Room_Portfolio.glb`, (glb) => {
    let coffeePosition: THREE.Vector3 | null = null;

    glb.scene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      if (child.name.includes('Fish_Fourth')) {
        fish = child;
        child.position.x += 0.04;
        child.position.z -= 0.03;
        child.userData.initialPosition = child.position.clone();
      }

      if (child.name.includes('Chair_Top')) {
        chairTop = child;
        child.userData.initialRotation = child.rotation.clone();
      }

      if (child.name.includes('Hour_Hand')) {
        hourHand = child;
        child.userData.initialRotation = child.rotation.clone();
      }

      if (child.name.includes('Minute_Hand')) {
        minuteHand = child;
        child.userData.initialRotation = child.rotation.clone();
      }

      if (child.name.includes('Coffee')) {
        coffeePosition = child.position.clone();
      }

      if (child.name.includes('Hover') || child.name.includes('Key')) {
        saveInitialTransform(child);
      }

      // Store intro-animated objects and zero their initial scale
      for (const introName of INTRO_OBJECT_NAMES) {
        if (child.name.includes(introName)) {
          namedMeshes.set(introName, child);
          if (introName === 'Hanging_Plank_1') {
            child.scale.set(0, 0, 1);
          } else {
            child.scale.set(0, 0, 0);
          }
          if (introName.startsWith('Name_Letter_')) {
            child.userData.initialPosition = child.position.clone();
          }
          break;
        }
      }

      for (const keyName of PIANO_KEY_ORDER) {
        if (child.name.includes(keyName)) {
          pianoKeyMeshes.set(keyName, child);
          child.scale.set(0, 0, 0);
          child.userData.initialPosition = child.position.clone();
          break;
        }
      }

      // Assign materials
      if (child.name.includes('Water')) {
        child.material = waterMaterial;
      } else if (child.name.includes('Glass')) {
        child.material = glassMaterial;
      } else if (child.name.includes('Bubble')) {
        child.material = whiteMaterial;
      } else if (child.name.includes('Screen')) {
        child.material = screenMaterial;
        saveInitialTransform(child);
      } else {
        (Object.keys(textureSetPaths) as TextureSetKey[]).forEach((key) => {
          if (child.name.includes(key)) {
            child.material = roomMaterials[key];
            if (child.name.includes('Fan')) {
              if (child.name.includes('Fan_2') || child.name.includes('Fan_4')) {
                xAxisFans.push(child);
              } else {
                yAxisFans.push(child);
              }
            }
          }
        });
      }

      // Register raycaster hitboxes (including Screen)
      if (child.name.includes('Raycaster') || child.name.includes('Screen')) {
        if (hasIntroAnimation(child.name)) {
          child.userData.originalScale = new THREE.Vector3(1, 1, 1);
          objectsNeedingHitboxes.push(child);
        } else {
          const raycastObject = createStaticHitbox(child);
          if (raycastObject !== child) {
            scene.add(raycastObject);
          }
          raycasterObjects.push(raycastObject);
          hitboxToObjectMap.set(raycastObject, child);
        }
      }
    });

    if (coffeePosition) {
      const pos = coffeePosition as THREE.Vector3;
      smoke.position.set(pos.x, pos.y + 0.2, pos.z);
    }

    scene.add(glb.scene);
  });

  const createDelayedHitboxes = (): void => {
    objectsNeedingHitboxes.forEach((child) => {
      const raycastObject = createStaticHitbox(child);
      if (raycastObject !== child) {
        scene.add(raycastObject);
      }
      raycasterObjects.push(raycastObject);
      hitboxToObjectMap.set(raycastObject, child);
    });
    objectsNeedingHitboxes.length = 0;
  };

  /** -------------------------- Intro Animation -------------------------- */
  const animateMeshGroup = (
    names: string[],
    overlap: string,
    delay = 0,
  ): void => {
    const tl = gsap.timeline({
      defaults: { duration: 0.8, ease: 'back.out(1.8)' },
    });
    tl.timeScale(0.8);

    names.forEach((name, idx) => {
      const mesh = namedMeshes.get(name);
      if (!mesh) return;
      const posParam = idx === 0 ? undefined : overlap;
      tl.to(
        mesh.scale,
        {
          x: 1,
          y: 1,
          z: 1,
          delay: idx === 0 ? delay : 0,
        },
        posParam,
      );
    });
  };

  const playIntro = (): void => {
    animateMeshGroup(
      [
        'Hanging_Plank_1',
        'Hanging_Plank_2',
        'My_Work_Button',
        'About_Button',
        'Contact_Button',
      ],
      '-=0.55',
    );
    animateMeshGroup(['Frame_1', 'Frame_2', 'Frame_3'], '-=0.5');
    animateMeshGroup(['Boba', 'GitHub', 'YouTube', 'Twitter'], '-=0.55', 0.4);
    animateMeshGroup(
      ['Flower_5', 'Flower_4', 'Flower_3', 'Flower_2', 'Flower_1'],
      '-=0.5',
    );
    animateMeshGroup(['Box_1', 'Box_2', 'Box_3'], '-=0.5');
    animateMeshGroup(['Lamp'], '-=0.5', 0.2);
    animateMeshGroup(['Slipper_1', 'Slipper_2'], '-=0.5', 0.5);
    animateMeshGroup(['Egg_1', 'Egg_2', 'Egg_3'], '-=0.5');
    animateMeshGroup(['Fish_Fourth'], '-=0.5', 0.8);

    // Name letters bounce
    const lettersTl = gsap.timeline({
      defaults: { duration: 0.4, ease: 'back.out(1.8)' },
    });
    lettersTl.timeScale(0.8);
    for (let i = 1; i <= 8; i++) {
      const letter = namedMeshes.get(`Name_Letter_${i}`);
      if (!letter || !(letter.userData.initialPosition instanceof THREE.Vector3)) {
        continue;
      }
      const baseY = letter.userData.initialPosition.y;
      lettersTl
        .to(
          letter.position,
          { y: baseY + 0.3, delay: i === 1 ? 0.25 : 0 },
          i === 1 ? undefined : '-=0.5',
        )
        .to(letter.scale, { x: 1, y: 1, z: 1 }, '<')
        .to(letter.position, { y: baseY }, '>-0.2');
    }

    // Piano keys cascade + delayed hitboxes
    const pianoTl = gsap.timeline({
      defaults: { duration: 0.4, ease: 'back.out(1.8)' },
      onComplete: () => {
        window.setTimeout(createDelayedHitboxes, 1950);
      },
    });
    pianoTl.timeScale(1.2);

    PIANO_KEY_ORDER.forEach((keyName, index) => {
      const keyMesh = pianoKeyMeshes.get(keyName);
      if (
        !keyMesh ||
        !(keyMesh.userData.initialPosition instanceof THREE.Vector3)
      ) {
        return;
      }
      const baseY = keyMesh.userData.initialPosition.y;
      pianoTl
        .to(keyMesh.position, { y: baseY + 0.2 }, index * 0.1)
        .to(keyMesh.scale, { x: 1, y: 1, z: 1 }, '<')
        .to(keyMesh.position, { y: baseY }, '>-0.2');
    });
  };

  /** -------------------------- Tooltip & Hover -------------------------- */
  const tooltipEl = document.getElementById('hotspot-tooltip');
  const tooltipLabelEl = document.getElementById('hotspot-tooltip-label');

  const updateTooltip = (
    label: string | null,
    clientX?: number,
    clientY?: number,
  ): void => {
    if (!tooltipEl || !tooltipLabelEl) return;
    if (!label) {
      tooltipEl.hidden = true;
      return;
    }

    tooltipLabelEl.textContent = label;
    tooltipEl.hidden = false;

    if (clientX !== undefined && clientY !== undefined) {
      const margin = 16;
      const maxLeft = Math.max(margin, window.innerWidth - 280);
      const maxTop = Math.max(margin, window.innerHeight - 60);
      const left = Math.min(maxLeft, Math.max(margin, clientX + 16));
      const top = Math.min(maxTop, Math.max(margin, clientY - 14));
      tooltipEl.style.left = `${left}px`;
      tooltipEl.style.top = `${top}px`;
    }
  };

  const playHoverAnimation = (
    objectHitbox: THREE.Object3D,
    isHovering: boolean,
  ): void => {
    const object = hitboxToObjectMap.get(objectHitbox);
    if (!object) return;

    saveInitialTransform(object);
    const initialScale = object.userData.initialScale as THREE.Vector3;
    const initialPosition = object.userData.initialPosition as THREE.Vector3;
    const initialRotation = object.userData.initialRotation as THREE.Euler;

    gsap.killTweensOf(object.scale);
    gsap.killTweensOf(object.rotation);
    gsap.killTweensOf(object.position);

    if (object.name.includes('Coffee')) {
      gsap.killTweensOf(smoke.scale);
      gsap.to(smoke.scale, {
        x: isHovering ? 1.4 : 1,
        y: isHovering ? 1.4 : 1,
        z: isHovering ? 1.4 : 1,
        duration: isHovering ? 0.5 : 0.3,
        ease: 'back.out(2)',
      });
    }

    let hoverScale = 1.4;
    if (object.name.includes('Fish')) hoverScale = 1.2;
    if (object.name.includes('Screen')) hoverScale = 1.03;

    if (isHovering) {
      gsap.to(object.scale, {
        x: initialScale.x * hoverScale,
        y: initialScale.y * hoverScale,
        z: initialScale.z * hoverScale,
        duration: 0.5,
        ease: 'back.out(2)',
      });

      if (object.name.includes('About_Button')) {
        gsap.to(object.rotation, {
          x: initialRotation.x - Math.PI / 10,
          duration: 0.5,
          ease: 'back.out(2)',
        });
      } else if (
        object.name.includes('Contact_Button') ||
        object.name.includes('My_Work_Button') ||
        object.name.includes('GitHub') ||
        object.name.includes('YouTube') ||
        object.name.includes('Twitter')
      ) {
        gsap.to(object.rotation, {
          x: initialRotation.x + Math.PI / 10,
          duration: 0.5,
          ease: 'back.out(2)',
        });
      }

      if (object.name.includes('Boba') || object.name.includes('Name_Letter')) {
        gsap.to(object.position, {
          y: initialPosition.y + 0.2,
          duration: 0.5,
          ease: 'back.out(2)',
        });
      }
    } else {
      gsap.to(object.scale, {
        x: initialScale.x,
        y: initialScale.y,
        z: initialScale.z,
        duration: 0.3,
        ease: 'back.out(2)',
      });

      if (
        object.name.includes('About_Button') ||
        object.name.includes('Contact_Button') ||
        object.name.includes('My_Work_Button') ||
        object.name.includes('GitHub') ||
        object.name.includes('YouTube') ||
        object.name.includes('Twitter')
      ) {
        gsap.to(object.rotation, {
          x: initialRotation.x,
          duration: 0.3,
          ease: 'back.out(2)',
        });
      }

      if (object.name.includes('Boba') || object.name.includes('Name_Letter')) {
        gsap.to(object.position, {
          y: initialPosition.y,
          duration: 0.3,
          ease: 'back.out(2)',
        });
      }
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

    // Piano key interaction
    for (const [keyName, soundKey] of Object.entries(PIANO_KEY_MAP)) {
      if (object.name.includes(keyName)) {
        if (pianoDebounceTimer !== null) {
          window.clearTimeout(pianoDebounceTimer);
        }
        fadeOutBackgroundMusic();
        pianoSounds[soundKey]?.play();
        pianoDebounceTimer = window.setTimeout(() => {
          fadeInBackgroundMusic();
        }, PIANO_TIMEOUT);

        const initialRotation = object.userData.initialRotation as
          | THREE.Euler
          | undefined;
        if (initialRotation) {
          gsap.to(object.rotation, {
            x: initialRotation.x + Math.PI / 42,
            duration: 0.4,
            ease: 'back.out(2)',
            onComplete: () => {
              gsap.to(object.rotation, {
                x: initialRotation.x,
                duration: 0.25,
                ease: 'back.out(2)',
              });
            },
          });
        }
        return;
      }
    }

    const hotspot = resolveHotspot(object.name);
    if (!hotspot) return;

    clickSound.play();

    if (hotspot.section) {
      options.onOpenSection?.(hotspot.section);
    } else if (hotspot.externalUrl) {
      window.open(hotspot.externalUrl, '_blank', 'noopener,noreferrer');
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
      const hotspot = hoveredObj ? resolveHotspot(hoveredObj.name) : null;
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
    const targetMix = mode === 'dark' ? 1 : 0;
    const targetBg = mode === 'dark' ? darkBgColor : lightBgColor;

    Object.values(roomMaterials).forEach((material) => {
      gsap.to(material.uniforms.uMixRatio, {
        value: targetMix,
        duration: 1.5,
        ease: 'power2.inOut',
      });
    });

    gsap.to(sceneBgColor, {
      r: targetBg.r,
      g: targetBg.g,
      b: targetBg.b,
      duration: 1.5,
      ease: 'power2.inOut',
    });

    options.onThemeChange?.(mode);
  };

  const setMuted = (muted: boolean): void => {
    mutedState = muted;
    backgroundMusic.volume(muted ? 0 : BACKGROUND_MUSIC_VOLUME);
    clickSound.mute(muted);
    Object.values(pianoSounds).forEach((sound) => sound.mute(muted));
    options.onMuteChange?.(muted);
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

  const updateClockHands = (): void => {
    if (!hourHand || !minuteHand) return;
    const now = new Date();
    const hours = now.getHours() % 12;
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    minuteHand.rotation.x = -((minutes + seconds / 60) * ((Math.PI * 2) / 60));
    hourHand.rotation.x = -((hours + minutes / 60) * ((Math.PI * 2) / 12));
  };

  const renderFrame = (timestamp: number): void => {
    if (disposed) return;
    rafId = window.requestAnimationFrame(renderFrame);
    if (renderPaused) return;

    const elapsedTime = clock.getElapsedTime();

    smokeMaterial.uniforms.uTime.value = elapsedTime;
    terminalScreen.update(elapsedTime);
    controls.update();
    updateClockHands();

    xAxisFans.forEach((fan) => {
      fan.rotation.x -= 0.04;
    });
    yAxisFans.forEach((fan) => {
      fan.rotation.y -= 0.04;
    });

    if (chairTop && chairTop.userData.initialRotation instanceof THREE.Euler) {
      const t = timestamp * 0.001;
      const offset =
        (Math.PI / 8) * Math.sin(t * 0.5) * (1 - Math.abs(Math.sin(t * 0.5)) * 0.3);
      chairTop.rotation.y = chairTop.userData.initialRotation.y + offset;
    }

    if (fish && fish.userData.initialPosition instanceof THREE.Vector3) {
      const t = timestamp * 0.0015;
      const offset = 0.12 * Math.sin(t) * (1 - Math.abs(Math.sin(t)) * 0.1);
      fish.position.y = fish.userData.initialPosition.y + offset;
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
          if (
            hitObject.name.includes('Hover') ||
            originalObj?.name.includes('Hover') ||
            originalObj?.name.includes('Screen')
          ) {
            playHoverAnimation(hitObject, true);
          }
        }

        const hotspot = originalObj ? resolveHotspot(originalObj.name) : null;
        if (hotspot) {
          document.body.style.cursor = 'pointer';
          updateTooltip(
            hotspot.label,
            lastPointerClient.x,
            lastPointerClient.y,
          );
        } else if (hitObject.name.includes('Pointer')) {
          document.body.style.cursor = 'pointer';
          updateTooltip(null);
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
    startMusic: () => {
      if (!backgroundMusic.playing()) {
        backgroundMusic.play();
      }
    },
    focusSection,
    resetView: () => focusSection('overview'),
    setTheme,
    getTheme: () => currentTheme,
    setMuted,
    isMuted: () => mutedState,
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
      if (pianoDebounceTimer !== null) {
        window.clearTimeout(pianoDebounceTimer);
      }
      backgroundMusic.unload();
      clickSound.unload();
      Object.values(pianoSounds).forEach((s) => s.unload());
      terminalScreen.texture.dispose();
      renderer.dispose();
    },
  };
}
