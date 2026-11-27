import * as THREE from 'three';

/**
 * Creates a sleek two-tier matte slate-gray circular diorama island base
 * positioned beneath the room foundation and surrounding rocks.
 */
export function createDioramaGroundBase(): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'Diorama_Ground_Base';

  const topGeo = new THREE.CylinderGeometry(8.3, 8.6, 0.45, 72);
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x2b303a,
    roughness: 0.9,
    metalness: 0.04,
  });
  const topSlab = new THREE.Mesh(topGeo, topMat);
  topSlab.position.set(-0.5, -1.2, -1.4);
  topSlab.receiveShadow = true;
  topSlab.castShadow = false;
  group.add(topSlab);

  const rimGeo = new THREE.CylinderGeometry(8.65, 8.85, 0.25, 72);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x1f242c,
    roughness: 0.92,
    metalness: 0.05,
  });
  const rimSlab = new THREE.Mesh(rimGeo, rimMat);
  rimSlab.position.set(-0.5, -1.53, -1.4);
  rimSlab.receiveShadow = true;
  rimSlab.castShadow = false;
  group.add(rimSlab);

  return {
    group,
    dispose: () => {
      topGeo.dispose();
      topMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
    },
  };
}

/**
 * Builds crisp mechanical keycap rows sitting flush on top of the desk keyboard
 * (`Cube.003`), avoiding overlap with the existing front spacebar (`Plane.005`).
 */
export function createKeyboardKeys(kbBox: THREE.Box3): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'Keyboard_Keycaps';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const keyMat = new THREE.MeshStandardMaterial({
    color: 0x7c8798,
    roughness: 0.42,
    metalness: 0.06,
  });
  const modMat = new THREE.MeshStandardMaterial({
    color: 0x525d6e,
    roughness: 0.45,
    metalness: 0.08,
  });
  const escMat = new THREE.MeshStandardMaterial({
    color: 0xe06c4f,
    roughness: 0.42,
    metalness: 0.06,
  });
  const enterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.4,
    metalness: 0.08,
  });
  materials.push(keyMat, modMat, escMat, enterMat);

  const baseY = kbBox.max.y;
  const keyH = 0.032;
  const keyGeo = new THREE.BoxGeometry(0.064, keyH, 0.064);
  const wideKeyGeo = new THREE.BoxGeometry(0.064, keyH, 0.105);
  geometries.push(keyGeo, wideKeyGeo);

  // Back-to-front X positions (monitor is at -X, user sits at +X)
  const rowXs = [-2.09, -1.99, -1.89, -1.79, -1.69];
  const minZ = kbBox.min.z + 0.055;
  const maxZ = kbBox.max.z - 0.055;
  const cols = 14;
  const stepZ = (maxZ - minZ) / (cols - 1);

  rowXs.forEach((x, r) => {
    for (let c = 0; c < cols; c += 1) {
      const z = minZ + c * stepZ;

      let mat = keyMat;
      if (r === 0 && c === 0) {
        mat = escMat;
      } else if (r === 2 && c === cols - 1) {
        mat = enterMat;
      } else if (c === 0 || c === cols - 1 || r === 0) {
        mat = modMat;
      }

      const mesh = new THREE.Mesh(keyGeo, mat);
      mesh.position.set(x, baseY + keyH * 0.5, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  });

  // Front row flanking modifiers around existing Plane.005 spacebar (z in [-1.86, -1.18])
  const frontX = -1.56;
  const leftModZs = [-2.09, -1.98];
  const rightModZs = [-1.09, -0.98];
  [...leftModZs, ...rightModZs].forEach((z) => {
    const mesh = new THREE.Mesh(wideKeyGeo, modMat);
    mesh.position.set(frontX, baseY + keyH * 0.5, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

function createOscilloscopeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#071318';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle graticule grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1;
    for (let x = 16; x < canvas.width; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 16; y < canvas.height; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Channel 1: cyan square-wave / SPI clock trace
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 2) {
      const high = Math.floor(x / 14) % 2 === 0;
      const y = high ? 24 : 42;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Channel 2: green analog sine trace
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 2) {
      const y = 68 + Math.sin(x * 0.14) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Builds stylized low-poly Embedded Systems / IT props sitting flush on the
 * upper-right wall shelf (`Cube.019`):
 *  1. Miniature digital oscilloscope / logic analyzer
 *  2. Mini server / NAS cube with status LEDs
 *  3. Neat stack of dark engineering books + solder wire spool
 */
export function createShelfEmbeddedProps(shelfBox: THREE.Box3): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'Shelf_Embedded_Props';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const shelfTopY = shelfBox.max.y;
  const shelfCenterZ = (shelfBox.min.z + shelfBox.max.z) * 0.5 + 0.04;

  // 1. Miniature Digital Oscilloscope / Logic Analyzer
  const scopeGroup = new THREE.Group();
  const scopeBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262c36,
      roughness: 0.6,
      metalness: 0.18,
    }),
  );
  const scopeBezelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15181e,
      roughness: 0.5,
      metalness: 0.2,
    }),
  );
  const knobMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.7,
    }),
  );

  const scopeW = 0.52;
  const scopeH = 0.31;
  const scopeD = 0.3;
  const scopeBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(scopeW, scopeH, scopeD)),
    scopeBodyMat,
  );
  scopeBody.position.y = scopeH * 0.5;
  scopeBody.castShadow = true;
  scopeBody.receiveShadow = true;
  scopeGroup.add(scopeBody);

  const scopeTex = createOscilloscopeTexture();
  textures.push(scopeTex);
  const screenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: scopeTex,
      emissiveMap: scopeTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.9,
      roughness: 0.25,
    }),
  );
  const scopeScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.28, 0.19)),
    screenMat,
  );
  scopeScreen.position.set(-0.08, scopeH * 0.53, scopeD * 0.5 + 0.002);
  scopeGroup.add(scopeScreen);

  const bezel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.31, 0.22, 0.01)),
    scopeBezelMat,
  );
  bezel.position.set(-0.08, scopeH * 0.53, scopeD * 0.5 - 0.003);
  scopeGroup.add(bezel);

  // Rotary knobs on right panel
  const knobGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 12));
  [0.21, 0.13, 0.06].forEach((ky, idx) => {
    const knob = new THREE.Mesh(knobGeo, knobMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.16 + (idx === 2 ? 0.03 : 0), ky, scopeD * 0.5 + 0.01);
    scopeGroup.add(knob);
  });

  scopeGroup.position.set(shelfBox.max.x - 1.25, shelfTopY, shelfCenterZ);
  scopeGroup.rotation.y = 0.08;
  group.add(scopeGroup);

  // 2. Mini Server / NAS Cube
  const nasGroup = new THREE.Group();
  const nasCaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e242d,
      roughness: 0.55,
      metalness: 0.28,
    }),
  );
  const nasBayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.65,
      metalness: 0.2,
    }),
  );
  const greenLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  const cyanLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );

  const nasW = 0.32;
  const nasH = 0.34;
  const nasD = 0.3;
  const nasBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(nasW, nasH, nasD)),
    nasCaseMat,
  );
  nasBody.position.y = nasH * 0.5;
  nasBody.castShadow = true;
  nasBody.receiveShadow = true;
  nasGroup.add(nasBody);

  const bayGeo = trackGeo(new THREE.BoxGeometry(0.065, 0.22, 0.014));
  [-0.085, 0, 0.085].forEach((bx) => {
    const bay = new THREE.Mesh(bayGeo, nasBayMat);
    bay.position.set(bx, nasH * 0.45, nasD * 0.5 + 0.004);
    nasGroup.add(bay);
  });

  const ledGeo = trackGeo(new THREE.SphereGeometry(0.011, 8, 8));
  const led1 = new THREE.Mesh(ledGeo, greenLedMat);
  led1.position.set(-0.1, nasH * 0.85, nasD * 0.5 + 0.005);
  const led2 = new THREE.Mesh(ledGeo, cyanLedMat);
  led2.position.set(-0.065, nasH * 0.85, nasD * 0.5 + 0.005);
  nasGroup.add(led1, led2);

  nasGroup.position.set(shelfBox.max.x - 0.72, shelfTopY, shelfCenterZ);
  nasGroup.rotation.y = -0.05;
  group.add(nasGroup);

  // 3. Neat Stack of Dark Engineering Books + Small Solder Wire Spool
  const booksGroup = new THREE.Group();
  const bookColors = [0x222938, 0x2f3b4c, 0x3b2d2d];
  const pageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d0c4, roughness: 0.85 }),
  );
  let curY = 0;
  bookColors.forEach((hex, idx) => {
    const bH = 0.055;
    const bW = 0.36 - idx * 0.02;
    const bD = 0.25 - idx * 0.01;
    const coverMat = trackMat(
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 }),
    );
    const book = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bW, bH, bD)),
      coverMat,
    );
    book.position.set(idx * 0.01, curY + bH * 0.5, 0);
    book.rotation.y = (idx - 1) * 0.04;
    book.castShadow = true;
    book.receiveShadow = true;
    booksGroup.add(book);

    const pages = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bW - 0.02, bH - 0.014, bD - 0.015)),
      pageMat,
    );
    pages.position.set(idx * 0.01 + 0.008, curY + bH * 0.5, 0.006);
    pages.rotation.y = (idx - 1) * 0.04;
    booksGroup.add(pages);

    curY += bH;
  });

  // Small solder wire spool on top of the book stack
  const spoolGroup = new THREE.Group();
  const flangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
  );
  const solderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.78,
    }),
  );
  const flangeGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.01, 18));
  const coreGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.07, 18));
  const bottomFlange = new THREE.Mesh(flangeGeo, flangeMat);
  bottomFlange.position.y = 0.005;
  const solderCore = new THREE.Mesh(coreGeo, solderMat);
  solderCore.position.y = 0.045;
  const topFlange = new THREE.Mesh(flangeGeo, flangeMat);
  topFlange.position.y = 0.085;
  [bottomFlange, solderCore, topFlange].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    spoolGroup.add(m);
  });
  spoolGroup.position.set(0.02, curY, 0);
  booksGroup.add(spoolGroup);

  booksGroup.position.set(shelfBox.max.x - 0.26, shelfTopY, shelfCenterZ);
  group.add(booksGroup);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
