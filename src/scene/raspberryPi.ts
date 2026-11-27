import * as THREE from 'three';

export interface RaspberryPiHandle {
  readonly group: THREE.Group;
  readonly hitbox: THREE.Mesh;
  readonly update: (elapsed: number) => void;
  readonly dispose: () => void;
}

/**
 * Builds a stylized, centerpiece Raspberry Pi assembly positioned flush on top
 * of the small wooden stool (~1.42x scale), complete with a matte USB-C power
 * cable draping off the stool and 3 colorful GPIO jumper wires connected to a
 * mini-breadboard + I2C sensor module.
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
  const cableMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e222a,
      roughness: 0.82,
      metalness: 0.05,
    }),
  );
  const breadboardMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e0d8,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );
  const sensorPcbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.5,
      metalness: 0.15,
    }),
  );

  // Sub-group for the Raspberry Pi board itself (scaled ~1.42x)
  const piBoard = new THREE.Group();
  const piScale = 1.42;
  piBoard.scale.set(piScale, piScale, piScale);
  piBoard.position.set(-0.08, 0, -0.06);
  group.add(piBoard);

  const boardW = 0.54;
  const boardH = 0.024;
  const boardD = 0.36;
  const standoffH = 0.012;
  const boardCenterY = standoffH + boardH * 0.5;

  // 4 corner standoffs resting flush at local y = 0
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
    piBoard.add(standoff);
  });

  // Main PCB board
  const pcbGeo = track(new THREE.BoxGeometry(boardW, boardH, boardD));
  const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
  pcbMesh.position.set(0, boardCenterY, 0);
  piBoard.add(pcbMesh);

  const topY = standoffH + boardH;

  // Central Broadcom-style SoC / CPU package
  const socGeo = track(new THREE.BoxGeometry(0.11, 0.016, 0.11));
  const socMesh = new THREE.Mesh(socGeo, metalMat);
  socMesh.position.set(-0.04, topY + 0.008, 0.01);
  piBoard.add(socMesh);

  const socDieGeo = track(new THREE.BoxGeometry(0.085, 0.006, 0.085));
  const socDie = new THREE.Mesh(socDieGeo, chipMat);
  socDie.position.set(-0.04, topY + 0.018, 0.01);
  piBoard.add(socDie);

  // Secondary RAM / PMIC chips
  const ramGeo = track(new THREE.BoxGeometry(0.065, 0.012, 0.05));
  const ramMesh = new THREE.Mesh(ramGeo, chipMat);
  ramMesh.position.set(-0.17, topY + 0.006, -0.04);
  piBoard.add(ramMesh);

  // Ethernet RJ45 port
  const ethGeo = track(new THREE.BoxGeometry(0.115, 0.082, 0.095));
  const ethMesh = new THREE.Mesh(ethGeo, metalMat);
  ethMesh.position.set(boardW * 0.5 - 0.042, topY + 0.041, -0.105);
  piBoard.add(ethMesh);

  // Dual USB-A stacked ports
  const usbGeo = track(new THREE.BoxGeometry(0.105, 0.088, 0.085));
  const usb1 = new THREE.Mesh(usbGeo, metalMat);
  usb1.position.set(boardW * 0.5 - 0.038, topY + 0.044, 0.005);
  piBoard.add(usb1);

  const usb2 = new THREE.Mesh(usbGeo, metalMat);
  usb2.position.set(boardW * 0.5 - 0.038, topY + 0.044, 0.108);
  piBoard.add(usb2);

  // USB-C power + micro-HDMI ports along front edge
  const usbcGeo = track(new THREE.BoxGeometry(0.052, 0.022, 0.044));
  const usbcMesh = new THREE.Mesh(usbcGeo, darkMetalMat);
  usbcMesh.position.set(-0.18, topY + 0.011, boardD * 0.5 - 0.014);
  piBoard.add(usbcMesh);

  const hdmiGeo = track(new THREE.BoxGeometry(0.04, 0.018, 0.04));
  const hdmi1 = new THREE.Mesh(hdmiGeo, metalMat);
  hdmi1.position.set(-0.08, topY + 0.009, boardD * 0.5 - 0.012);
  piBoard.add(hdmi1);

  const hdmi2 = new THREE.Mesh(hdmiGeo, metalMat);
  hdmi2.position.set(0.0, topY + 0.009, boardD * 0.5 - 0.012);
  piBoard.add(hdmi2);

  // 40-pin (2x20) GPIO header along back edge
  const gpioW = 0.34;
  const gpioD = 0.038;
  const gpioBaseH = 0.016;
  const gpioBaseGeo = track(new THREE.BoxGeometry(gpioW, gpioBaseH, gpioD));
  const gpioBase = new THREE.Mesh(gpioBaseGeo, gpioBaseMat);
  gpioBase.position.set(-0.05, topY + gpioBaseH * 0.5, -boardD * 0.5 + 0.034);
  piBoard.add(gpioBase);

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
  piBoard.add(pinInstanced);

  // Status LEDs (green ACT pulsing + red PWR steady)
  const ledGeo = track(new THREE.BoxGeometry(0.018, 0.012, 0.018));
  const actLed = new THREE.Mesh(ledGeo, ledMat);
  actLed.position.set(-boardW * 0.5 + 0.036, topY + 0.006, 0.09);
  piBoard.add(actLed);

  const pwrLed = new THREE.Mesh(ledGeo, redLedMat);
  pwrLed.position.set(-boardW * 0.5 + 0.036, topY + 0.006, 0.125);
  piBoard.add(pwrLed);

  // Matte dark USB-C power cable curving from USB-C port over the back/left edge of the stool to the floor
  const usbcPortWorldLocal = new THREE.Vector3(
    -0.08 + -0.18 * piScale,
    (topY + 0.011) * piScale,
    -0.06 + (boardD * 0.5 - 0.01) * piScale,
  );
  const powerPlugGeo = track(new THREE.BoxGeometry(0.055, 0.032, 0.075));
  const powerPlug = new THREE.Mesh(powerPlugGeo, cableMat);
  powerPlug.position.set(
    usbcPortWorldLocal.x,
    usbcPortWorldLocal.y,
    usbcPortWorldLocal.z + 0.035,
  );
  group.add(powerPlug);

  // Matte dark USB-C power cable staying above the stool surface, arching cleanly
  // over the rounded rim (r > 0.69), and tucking behind the dark-gray drawer unit
  const powerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(
      usbcPortWorldLocal.x,
      usbcPortWorldLocal.y,
      usbcPortWorldLocal.z + 0.065,
    ),
    new THREE.Vector3(
      usbcPortWorldLocal.x - 0.08,
      0.04,
      usbcPortWorldLocal.z + 0.12,
    ),
    new THREE.Vector3(-0.52, 0.03, 0.12),
    new THREE.Vector3(-0.64, 0.025, -0.1),
    new THREE.Vector3(-0.72, 0.015, -0.26),
    new THREE.Vector3(-0.76, -0.26, -0.36),
    new THREE.Vector3(-0.76, -0.66, -0.46),
    new THREE.Vector3(-0.62, -0.712, -0.82),
    new THREE.Vector3(-0.6, -0.712, -1.08),
    new THREE.Vector3(-1.08, -0.712, -1.35),
  ]);
  const powerCableGeo = track(new THREE.TubeGeometry(powerCurve, 48, 0.014, 10, false));
  const powerCable = new THREE.Mesh(powerCableGeo, cableMat);
  group.add(powerCable);

  // Mini-breadboard + I2C sensor module sitting flush next to the Pi on the stool
  const bbGroup = new THREE.Group();
  bbGroup.position.set(0.18, 0, 0.34);
  bbGroup.rotation.y = -0.22;
  group.add(bbGroup);

  const bbW = 0.28;
  const bbH = 0.032;
  const bbD = 0.19;
  const bbGeo = track(new THREE.BoxGeometry(bbW, bbH, bbD));
  const bbMesh = new THREE.Mesh(bbGeo, breadboardMat);
  bbMesh.position.set(0, bbH * 0.5, 0);
  bbGroup.add(bbMesh);

  // Tiny blue I2C sensor breakout seated on the breadboard
  const sensorGeo = track(new THREE.BoxGeometry(0.085, 0.014, 0.07));
  const sensorMesh = new THREE.Mesh(sensorGeo, sensorPcbMat);
  sensorMesh.position.set(0.05, bbH + 0.007, 0);
  bbGroup.add(sensorMesh);

  const sensorCapGeo = track(new THREE.BoxGeometry(0.028, 0.012, 0.028));
  const sensorCap = new THREE.Mesh(sensorCapGeo, metalMat);
  sensorCap.position.set(0.05, bbH + 0.018, 0);
  bbGroup.add(sensorCap);

  // 3 colorful GPIO jumper wires looping from the 40-pin header to the mini-breadboard
  const wireSpecs: Array<{
    color: number;
    pinX: number;
    pinZ: number;
    targetOffset: [number, number];
    arcHeight: number;
  }> = [
    {
      color: 0xef4444, // Red (3.3V)
      pinX: -0.08 + (-0.05 - 0.14) * piScale,
      pinZ: -0.06 + (-boardD * 0.5 + 0.025) * piScale,
      targetOffset: [-0.07, -0.035],
      arcHeight: 0.24,
    },
    {
      color: 0xeab308, // Yellow (SDA)
      pinX: -0.08 + (-0.05 - 0.09) * piScale,
      pinZ: -0.06 + (-boardD * 0.5 + 0.043) * piScale,
      targetOffset: [-0.04, 0.0],
      arcHeight: 0.27,
    },
    {
      color: 0x3b82f6, // Blue (SCL)
      pinX: -0.08 + (-0.05 - 0.04) * piScale,
      pinZ: -0.06 + (-boardD * 0.5 + 0.043) * piScale,
      targetOffset: [-0.01, 0.035],
      arcHeight: 0.22,
    },
  ];

  wireSpecs.forEach((spec) => {
    const wireMat = track(
      new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.55,
        metalness: 0.08,
      }),
    );

    const start = new THREE.Vector3(
      spec.pinX,
      (topY + gpioBaseH + 0.025) * piScale,
      spec.pinZ,
    );
    const localTarget = new THREE.Vector3(
      spec.targetOffset[0],
      bbH,
      spec.targetOffset[1],
    )
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), bbGroup.rotation.y)
      .add(bbGroup.position);

    const mid1 = new THREE.Vector3().lerpVectors(start, localTarget, 0.35);
    mid1.y = spec.arcHeight;
    mid1.x += 0.04;

    const mid2 = new THREE.Vector3().lerpVectors(start, localTarget, 0.72);
    mid2.y = spec.arcHeight * 0.78;
    mid2.z += 0.06;

    const wireCurve = new THREE.CatmullRomCurve3([start, mid1, mid2, localTarget]);
    const wireGeo = track(new THREE.TubeGeometry(wireCurve, 28, 0.0085, 8, false));
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    group.add(wireMesh);
  });

  // Invisible raycast hitbox covering the scaled Pi + mini-breadboard + jumper wires
  const hitboxGeo = track(new THREE.BoxGeometry(1.02, 0.34, 0.88));
  const hitboxMat = track(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
  hitbox.name = 'Raspberry_Pi_Hitbox_Hover_Pointer';
  hitbox.position.set(position.x, position.y + 0.14, position.z + 0.06);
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
