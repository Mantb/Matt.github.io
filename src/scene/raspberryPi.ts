import * as THREE from 'three';

export interface RaspberryPiHandle {
  readonly group: THREE.Group;
  readonly hitbox: THREE.Mesh;
  readonly update: (elapsed: number) => void;
  readonly dispose: () => void;
}

/**
 * Builds a stylized, low-poly Raspberry Pi board positioned flush on top of
 * the small wooden stool where the aquarium previously sat.
 */
export function createRaspberryPiModel(
  position: THREE.Vector3,
): RaspberryPiHandle {
  const group = new THREE.Group();
  group.name = 'Raspberry_Pi_Board_Raycaster_Hover_Pointer';
  group.position.copy(position);
  group.rotation.y = Math.PI * 0.14;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Materials
  const pcbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x14532d,
      roughness: 0.55,
      metalness: 0.12,
    }),
  );
  const metalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.4,
      metalness: 0.65,
    }),
  );
  const chipMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.45,
      metalness: 0.2,
    }),
  );
  const gpioBaseMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.7,
      metalness: 0.1,
    }),
  );
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.25,
      metalness: 0.9,
    }),
  );
  const ledMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  const redLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );

  // Dimensions (fits neatly on the ~0.7m wide wooden stool)
  const boardW = 0.54;
  const boardH = 0.024;
  const boardD = 0.36;
  const standoffH = 0.012;
  const boardCenterY = standoffH + boardH * 0.5;

  // 4 corner brass/dark standoffs resting flush at local y = 0
  const standoffGeo = track(new THREE.CylinderGeometry(0.014, 0.014, standoffH, 10));
  const cornerOffsets: [number, number][] = [
    [-boardW * 0.43, -boardD * 0.41],
    [boardW * 0.43, -boardD * 0.41],
    [-boardW * 0.43, boardD * 0.41],
    [boardW * 0.43, boardD * 0.41],
  ];
  cornerOffsets.forEach(([cx, cz]) => {
    const standoff = new THREE.Mesh(standoffGeo, goldMat);
    standoff.position.set(cx, standoffH * 0.5, cz);
    group.add(standoff);
  });

  // Main PCB board
  const pcbGeo = track(new THREE.BoxGeometry(boardW, boardH, boardD));
  const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
  pcbMesh.position.set(0, boardCenterY, 0);
  group.add(pcbMesh);

  const topY = standoffH + boardH;

  // Central Broadcom-style SoC / CPU package
  const socGeo = track(new THREE.BoxGeometry(0.11, 0.016, 0.11));
  const socMesh = new THREE.Mesh(socGeo, metalMat);
  socMesh.position.set(-0.04, topY + 0.008, 0.01);
  group.add(socMesh);

  const socDieGeo = track(new THREE.BoxGeometry(0.085, 0.006, 0.085));
  const socDie = new THREE.Mesh(socDieGeo, chipMat);
  socDie.position.set(-0.04, topY + 0.018, 0.01);
  group.add(socDie);

  // Secondary RAM / PMIC chips
  const ramGeo = track(new THREE.BoxGeometry(0.065, 0.012, 0.05));
  const ramMesh = new THREE.Mesh(ramGeo, chipMat);
  ramMesh.position.set(-0.17, topY + 0.006, -0.04);
  group.add(ramMesh);

  // Ethernet RJ45 port (silver block on right edge)
  const ethGeo = track(new THREE.BoxGeometry(0.115, 0.082, 0.095));
  const ethMesh = new THREE.Mesh(ethGeo, metalMat);
  ethMesh.position.set(boardW * 0.5 - 0.042, topY + 0.041, -0.105);
  group.add(ethMesh);

  // Dual USB-A stacked ports (silver blocks on right edge)
  const usbGeo = track(new THREE.BoxGeometry(0.105, 0.088, 0.085));
  const usb1 = new THREE.Mesh(usbGeo, metalMat);
  usb1.position.set(boardW * 0.5 - 0.038, topY + 0.044, 0.005);
  group.add(usb1);

  const usb2 = new THREE.Mesh(usbGeo, metalMat);
  usb2.position.set(boardW * 0.5 - 0.038, topY + 0.044, 0.108);
  group.add(usb2);

  // USB-C power + micro-HDMI ports along front edge
  const usbcGeo = track(new THREE.BoxGeometry(0.052, 0.022, 0.044));
  const usbcMesh = new THREE.Mesh(usbcGeo, darkMetalMat);
  usbcMesh.position.set(-0.18, topY + 0.011, boardD * 0.5 - 0.014);
  group.add(usbcMesh);

  const hdmiGeo = track(new THREE.BoxGeometry(0.04, 0.018, 0.04));
  const hdmi1 = new THREE.Mesh(hdmiGeo, metalMat);
  hdmi1.position.set(-0.08, topY + 0.009, boardD * 0.5 - 0.012);
  group.add(hdmi1);

  const hdmi2 = new THREE.Mesh(hdmiGeo, metalMat);
  hdmi2.position.set(0.0, topY + 0.009, boardD * 0.5 - 0.012);
  group.add(hdmi2);

  // 40-pin (2x20) GPIO header along back edge
  const gpioW = 0.34;
  const gpioD = 0.038;
  const gpioBaseH = 0.016;
  const gpioBaseGeo = track(new THREE.BoxGeometry(gpioW, gpioBaseH, gpioD));
  const gpioBase = new THREE.Mesh(gpioBaseGeo, gpioBaseMat);
  gpioBase.position.set(-0.05, topY + gpioBaseH * 0.5, -boardD * 0.5 + 0.034);
  group.add(gpioBase);

  const pinGeo = track(new THREE.BoxGeometry(0.005, 0.028, 0.005));
  const pinCountPerRow = 20;
  const pinInstanced = new THREE.InstancedMesh(
    pinGeo,
    goldMat,
    pinCountPerRow * 2,
  );
  const dummy = new THREE.Object3D();
  let instanceIdx = 0;
  for (let col = 0; col < pinCountPerRow; col++) {
    const px = -0.05 - gpioW * 0.45 + (col / (pinCountPerRow - 1)) * (gpioW * 0.9);
    for (let row = 0; row < 2; row++) {
      const pz = -boardD * 0.5 + 0.025 + row * 0.018;
      dummy.position.set(px, topY + gpioBaseH + 0.012, pz);
      dummy.updateMatrix();
      pinInstanced.setMatrixAt(instanceIdx++, dummy.matrix);
    }
  }
  pinInstanced.instanceMatrix.needsUpdate = true;
  group.add(pinInstanced);

  // Status LEDs (green ACT pulsing + red PWR steady)
  const ledGeo = track(new THREE.BoxGeometry(0.018, 0.012, 0.018));
  const actLed = new THREE.Mesh(ledGeo, ledMat);
  actLed.position.set(-boardW * 0.5 + 0.036, topY + 0.006, 0.09);
  group.add(actLed);

  const pwrLed = new THREE.Mesh(ledGeo, redLedMat);
  pwrLed.position.set(-boardW * 0.5 + 0.036, topY + 0.006, 0.125);
  group.add(pwrLed);

  // Invisible raycast hitbox covering the whole board comfortably
  const hitboxGeo = track(new THREE.BoxGeometry(0.64, 0.24, 0.46));
  const hitboxMat = track(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
  hitbox.name = 'Raspberry_Pi_Hitbox_Hover_Pointer';
  hitbox.position.set(position.x, position.y + 0.08, position.z);
  hitbox.rotation.y = group.rotation.y;

  // Save initial transforms for hover animation
  group.userData.initialScale = group.scale.clone();
  group.userData.initialPosition = group.position.clone();
  group.userData.initialRotation = group.rotation.clone();

  const update = (elapsed: number): void => {
    const pulse = 0.65 + 0.95 * (0.5 + 0.5 * Math.sin(elapsed * 4.2));
    ledMat.emissiveIntensity = pulse;
  };

  const dispose = (): void => {
    disposables.forEach((item) => item.dispose());
  };

  return { group, hitbox, update, dispose };
}
