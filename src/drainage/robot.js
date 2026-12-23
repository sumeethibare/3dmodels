import * as THREE from 'three';

const makeMaterial = (color, metalness, roughness, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

function addMesh(parent, geometry, material, position, name = '') {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBox(parent, size, position, material, name = '') {
  return addMesh(parent, new THREE.BoxGeometry(...size), material, position, name);
}

function addCylinder(parent, radiusTop, radiusBottom, length, position, material, radialSegments = 16) {
  return addMesh(
    parent,
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegments),
    material,
    position,
  );
}

function setBarBetween(bar, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  bar.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2);
  bar.scale.x = Math.hypot(dx, dy);
  bar.rotation.z = Math.atan2(dy, dx);
}

function makeBar(parent, thickness, depth, material) {
  return addMesh(parent, new THREE.BoxGeometry(1, thickness, depth), material, [0, 0, 0]);
}

function addHubBolts(parent, x, y, z, sign, material) {
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const bolt = addCylinder(
      parent,
      0.012,
      0.012,
      0.018,
      [x + Math.cos(angle) * 0.105, y + Math.sin(angle) * 0.105, z + sign * 0.115],
      material,
      8,
    );
    bolt.rotation.x = Math.PI / 2;
  }
}

function createWheel(parent, x, z, sign, materials) {
  const wheel = new THREE.Group();
  wheel.position.set(x, 0.34, z);
  wheel.name = `${sign > 0 ? 'right' : 'left'}-${x > 0 ? 'front' : 'rear'}-wheel`;
  parent.add(wheel);

  const tire = addCylinder(wheel, 0.315, 0.315, 0.2, [0, 0, 0], materials.rubber, 28);
  tire.rotation.x = Math.PI / 2;
  const lugGeometry = new THREE.BoxGeometry(0.092, 0.078, 0.205);
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2;
    const lug = addMesh(
      wheel,
      lugGeometry,
      materials.tread,
      [Math.cos(angle) * 0.316, Math.sin(angle) * 0.316, 0],
      'deep tread block',
    );
    lug.rotation.z = angle;
  }

  const hub = addCylinder(wheel, 0.15, 0.15, 0.025, [0, 0, sign * 0.111], materials.steel, 20);
  hub.rotation.x = Math.PI / 2;
  const hubFace = addCylinder(wheel, 0.096, 0.096, 0.03, [0, 0, sign * 0.13], materials.darkSteel, 18);
  hubFace.rotation.x = Math.PI / 2;
  const axle = addCylinder(wheel, 0.04, 0.04, 0.035, [0, 0, sign * 0.15], materials.brass, 14);
  axle.rotation.x = Math.PI / 2;
  addHubBolts(wheel, 0, 0, 0, sign, materials.steel);

  const gearbox = addCylinder(
    parent,
    0.12,
    0.12,
    0.17,
    [x, 0.34, z - sign * 0.17],
    materials.darkSteel,
    18,
  );
  gearbox.rotation.x = Math.PI / 2;
  const gearboxCap = addCylinder(
    parent,
    0.075,
    0.075,
    0.025,
    [x, 0.34, z - sign * 0.265],
    materials.steel,
    14,
  );
  gearboxCap.rotation.x = Math.PI / 2;

  const suspension = makeBar(parent, 0.055, 0.07, materials.darkSteel);
  setBarBetween(suspension, { x: x * 0.7, y: 0.57, z: z - sign * 0.12 }, { x, y: 0.34, z: z - sign * 0.12 });
  return wheel;
}

function createBail(parent, materials) {
  for (const x of [-0.24, 0.02]) {
    const foot = addBox(parent, [0.08, 0.08, 0.12], [x, 0.86, 0], materials.darkSteel);
    foot.rotation.z = -0.12;
  }
  const points = [
    new THREE.Vector3(-0.25, 0.87, 0),
    new THREE.Vector3(-0.25, 1.05, 0),
    new THREE.Vector3(-0.2, 1.17, 0),
    new THREE.Vector3(-0.1, 1.21, 0),
    new THREE.Vector3(0.02, 1.21, 0),
    new THREE.Vector3(0.12, 1.16, 0),
    new THREE.Vector3(0.14, 0.87, 0),
  ];
  const bail = addMesh(
    parent,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 28, 0.018, 10, false),
    materials.steel,
    [0, 0, 0],
    'stainless lowering bail',
  );
  bail.castShadow = true;
}

function createHelix(phase, material) {
  const turns = 2.25;
  const width = 0.62;
  const steps = 110;
  const radialSteps = 4;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    for (let j = 0; j <= radialSteps; j += 1) {
      const radius = 0.045 + (j / radialSteps) * 0.17;
      positions.push(
        Math.cos(angle + phase) * radius,
        Math.sin(angle + phase) * radius,
        -width / 2 + t * width,
      );
    }
  }

  for (let i = 0; i < steps; i += 1) {
    for (let j = 0; j < radialSteps; j += 1) {
      const a = i * (radialSteps + 1) + j;
      const b = a + radialSteps + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

function createShield() {
  const segments = 28;
  const widthSegments = 2;
  const radius = 0.255;
  const width = 0.68;
  const positions = [];
  const indices = [];
  for (let i = 0; i <= segments; i += 1) {
    const angle = -Math.PI / 2 + (i / segments) * Math.PI;
    for (let j = 0; j <= widthSegments; j += 1) {
      positions.push(
        -Math.cos(angle) * radius,
        0.31 + Math.sin(angle) * radius,
        -width / 2 + (j / widthSegments) * width,
      );
    }
  }
  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < widthSegments; j += 1) {
      const a = i * (widthSegments + 1) + j;
      const b = a + widthSegments + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createCameraAssembly(parent, materials) {
  const turret = new THREE.Group();
  turret.position.set(0, 0.09, 0);
  parent.add(turret);

  const base = addCylinder(turret, 0.15, 0.17, 0.09, [0, 0, 0], materials.darkSteel, 20);
  base.rotation.x = Math.PI / 2;
  const yaw = new THREE.Group();
  yaw.position.y = 0.055;
  turret.add(yaw);
  const yokeStem = addCylinder(yaw, 0.045, 0.045, 0.12, [0, 0.08, 0], materials.steel, 14);
  yokeStem.rotation.x = Math.PI / 2;

  const tilt = new THREE.Group();
  tilt.position.set(0, 0.12, 0);
  yaw.add(tilt);
  const cameraBody = addCylinder(tilt, 0.061, 0.061, 0.12, [0.025, 0, 0], materials.darkSteel, 20);
  cameraBody.rotation.z = -Math.PI / 2;
  const lensRing = addCylinder(tilt, 0.042, 0.047, 0.025, [0.09, 0, 0], materials.brass, 16);
  lensRing.rotation.z = -Math.PI / 2;
  const lens = addMesh(
    tilt,
    new THREE.SphereGeometry(0.027, 16, 12),
    materials.lens,
    [0.107, 0, 0],
    'inspection camera lens',
  );
  lens.scale.set(0.38, 1, 1);

  const dome = addMesh(
    tilt,
    new THREE.SphereGeometry(0.155, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    materials.glass,
    [0, 0.025, 0],
    'clear acrylic camera dome',
  );
  dome.castShadow = false;
  dome.receiveShadow = false;
  dome.renderOrder = 3;

  const ledMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffbd67,
    emissiveIntensity: 3.2,
    roughness: 0.3,
  });
  const bulbs = [];
  const bulbGeometry = new THREE.SphereGeometry(0.016, 8, 6);
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const bulb = addMesh(
      tilt,
      bulbGeometry,
      ledMaterial,
      [Math.cos(angle) * 0.13, 0.045, Math.sin(angle) * 0.13],
      'camera floodlight emitter',
    );
    bulb.castShadow = false;
    bulbs.push(bulb);
  }

  const spotlights = [];
  for (const side of [-1, 1]) {
    const spotlight = new THREE.SpotLight(0xffe5bf, 23, 8, Math.PI / 6, 0.55, 1.4);
    spotlight.position.set(0.09, 0.04, side * 0.1);
    spotlight.castShadow = false;
    spotlight.target.position.set(2.6, -0.15, side * 0.1);
    tilt.add(spotlight, spotlight.target);
    spotlights.push(spotlight);
  }

  const axis = addCylinder(yaw, 0.027, 0.027, 0.39, [0, 0.2, 0], materials.brass, 12);
  axis.rotation.x = Math.PI / 2;

  return { yaw, tilt, bulbs, spotlights, ledMaterial };
}

function createMast(parent, materials) {
  const mast = {
    baseY: 0.88,
    height: 0.3 + 0.55 * 0.55,
    bars: [],
    pivots: [],
  };
  const span = 0.23;
  const layers = 2;
  for (let stage = 0; stage < layers; stage += 1) {
    const bars = [
      makeBar(parent, 0.045, 0.045, materials.steel),
      makeBar(parent, 0.045, 0.045, materials.steel),
      makeBar(parent, 0.045, 0.045, materials.steel),
      makeBar(parent, 0.045, 0.045, materials.steel),
    ];
    const zOffset = stage % 2 === 0 ? -0.18 : 0.18;
    mast.bars.push({ stage, zOffset, bars });
  }

  const pinMaterial = materials.darkSteel;
  for (let i = 0; i < 5; i += 1) {
    const pin = addCylinder(parent, 0.035, 0.035, 0.48, [0, mast.baseY, 0], pinMaterial, 12);
    pin.rotation.x = Math.PI / 2;
    mast.pivots.push(pin);
  }

  mast.baseRail = addBox(parent, [0.75, 0.07, 0.53], [0, mast.baseY, 0], materials.darkSteel);
  mast.platform = addBox(parent, [0.76, 0.075, 0.54], [0, 0, 0], materials.steel, 'elevating camera platform');
  mast.platform.position.y = mast.baseY + mast.height;
  mast.platformAccent = addBox(parent, [0.72, 0.025, 0.5], [0, 0, 0], materials.orange);
  mast.platformAccent.position.y = mast.platform.position.y + 0.05;

  mast.actuatorBody = addCylinder(parent, 0.045, 0.055, 1, [0, 0, 0], materials.steel, 14);
  mast.actuatorRod = addCylinder(parent, 0.021, 0.021, 1, [0, 0, 0], materials.darkSteel, 10);
  mast.actuatorCap = addCylinder(parent, 0.058, 0.058, 0.07, [0, 0, 0], materials.brass, 14);

  const lower = new THREE.Vector3();
  const upper = new THREE.Vector3();
  const midpoint = new THREE.Vector3();

  mast.refresh = () => {
    const stageHeight = mast.height / layers;
    for (const stage of mast.bars) {
      const y0 = mast.baseY + stage.stage * stageHeight;
      const y1 = y0 + stageHeight;
      const z = stage.zOffset;
      setBarBetween(stage.bars[0], { x: -span, y: y0, z }, { x: span, y: y1, z });
      setBarBetween(stage.bars[1], { x: span, y: y0, z }, { x: -span, y: y1, z });
      setBarBetween(stage.bars[2], { x: -span, y: y0, z: -z }, { x: span, y: y1, z: -z });
      setBarBetween(stage.bars[3], { x: span, y: y0, z: -z }, { x: -span, y: y1, z: -z });
    }

    const jointY = mast.baseY + stageHeight / 2;
    mast.pivots[0].position.set(0, jointY, -0.2);
    mast.pivots[1].position.set(0, jointY, 0.2);
    mast.pivots[2].position.set(-span, mast.baseY, 0);
    mast.pivots[3].position.set(span, mast.baseY, 0);
    mast.pivots[4].position.set(0, mast.baseY + mast.height, 0);

    mast.platform.position.y = mast.baseY + mast.height;
    mast.platformAccent.position.y = mast.platform.position.y + 0.05;

    lower.set(-0.12, mast.baseY + 0.08, 0);
    upper.set(0.06, mast.platform.position.y - 0.1, 0);
    midpoint.copy(lower).add(upper).multiplyScalar(0.5);
    const length = lower.distanceTo(upper);
    const rotZ = -Math.atan2(upper.x - lower.x, upper.y - lower.y);
    for (const actuator of [mast.actuatorBody, mast.actuatorRod]) {
      actuator.position.copy(midpoint);
      actuator.scale.y = length;
      actuator.rotation.z = rotZ;
    }
    mast.actuatorCap.position.copy(lower);
  };
  mast.camera = createCameraAssembly(mast.platform, materials);
  mast.refresh();
  return mast;
}

export function createRobot(scene) {
  const materials = {
    orange: makeMaterial(0xb86624, 0.72, 0.34),
    steel: makeMaterial(0xa6b0ae, 0.86, 0.29),
    darkSteel: makeMaterial(0x303a3b, 0.82, 0.38),
    rubber: makeMaterial(0x191d1e, 0.02, 0.91),
    tread: makeMaterial(0x252a29, 0.02, 0.84),
    brass: makeMaterial(0xc89345, 0.88, 0.26),
    lens: makeMaterial(0x12313a, 0.5, 0.15, { emissive: 0x0b3847, emissiveIntensity: 0.6 }),
    // Lightweight physical acrylic glass without triggering a full extra scene transmission render pass
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xd8f4f7,
      metalness: 0.06,
      roughness: 0.07,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    emitter: new THREE.MeshStandardMaterial({
      color: 0xbdf5d9,
      emissive: 0x56eaa9,
      emissiveIntensity: 2.4,
    }),
  };

  const robot = new THREE.Group();
  robot.name = 'DR-04 tethered drainage inspection robot';
  scene.add(robot);

  // Suspension body group pivots smoothly on pitch/roll/heave independently from world heading
  const chassis = new THREE.Group();
  chassis.name = 'suspended-chassis';
  robot.add(chassis);

  addBox(chassis, [1.48, 0.49, 0.78], [0, 0.59, 0], materials.orange, 'sealed aluminum chassis');
  addBox(chassis, [1.21, 0.09, 0.84], [-0.03, 0.31, 0], materials.darkSteel, 'heavy-duty underbody skid plate');
  addBox(chassis, [1.38, 0.035, 0.72], [0, 0.844, 0], materials.steel, 'top service deck');
  addBox(chassis, [0.52, 0.17, 0.035], [-0.03, 0.59, 0.405], materials.darkSteel, 'right-side armor panel');
  addBox(chassis, [0.52, 0.17, 0.035], [-0.03, 0.59, -0.405], materials.darkSteel, 'left-side armor panel');
  addBox(chassis, [0.1, 0.24, 0.025], [0.43, 0.59, 0.41], materials.orange);
  addBox(chassis, [0.1, 0.24, 0.025], [0.43, 0.59, -0.41], materials.orange);
  addBox(chassis, [0.035, 0.3, 0.56], [0.755, 0.59, 0], materials.darkSteel, 'front service panel');
  addBox(chassis, [0.07, 0.085, 0.82], [0.79, 0.35, 0], materials.steel, 'front impact bumper');

  for (const y of [0.48, 0.7]) {
    for (const z of [-0.23, 0.23]) {
      const bolt = addCylinder(chassis, 0.014, 0.014, 0.014, [0.78, y, z], materials.brass, 8);
      bolt.rotation.z = -Math.PI / 2;
    }
  }

  for (const side of [-1, 1]) {
    for (const x of [-0.57, -0.33, 0.29, 0.57]) {
      const bolt = addCylinder(chassis, 0.018, 0.018, 0.016, [x, 0.59, side * 0.426], materials.steel, 8);
      bolt.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 6; i += 1) {
      addBox(chassis, [0.035, 0.012, 0.014], [-0.27 + i * 0.055, 0.68, side * 0.427], materials.steel, 'cooling vent');
    }
  }

  const hatch = addBox(chassis, [0.53, 0.024, 0.38], [-0.19, 0.872, 0], materials.darkSteel, 'bolted inspection hatch');
  hatch.rotation.y = 0.025;
  for (const x of [-0.42, 0.04]) {
    for (const z of [-0.15, 0.15]) {
      const bolt = addCylinder(chassis, 0.014, 0.014, 0.012, [x, 0.89, z], materials.steel, 8);
      bolt.rotation.x = Math.PI / 2;
    }
  }

  addBox(chassis, [0.22, 0.13, 0.16], [0.48, 0.92, 0], materials.darkSteel, 'front laser profile sensor');
  const laserWindow = addBox(chassis, [0.018, 0.055, 0.09], [0.6, 0.92, 0], materials.emitter, 'laser scanner window');
  laserWindow.material = materials.emitter;
  for (const z of [-0.13, 0.13]) {
    const housing = addCylinder(chassis, 0.052, 0.052, 0.13, [0.21, 0.94, z], materials.steel, 16);
    housing.rotation.x = Math.PI / 2;
    const cap = addCylinder(chassis, 0.035, 0.035, 0.012, [0.21, 1.01, z], materials.darkSteel, 14);
    cap.rotation.x = Math.PI / 2;
    addMesh(chassis, new THREE.SphereGeometry(0.009, 8, 6), materials.brass, [0.21, 1.02, z], 'gas sensor port');
  }
  const statusLed = addMesh(chassis, new THREE.SphereGeometry(0.025, 10, 8), materials.emitter, [-0.48, 0.74, 0.428], 'green system status LED');
  const warnLed = addMesh(chassis, new THREE.SphereGeometry(0.018, 10, 8), materials.brass, [-0.4, 0.74, 0.428], 'amber warning LED');
  addMesh(chassis, new THREE.SphereGeometry(0.025, 10, 8), materials.emitter, [-0.48, 0.74, -0.428], 'green system status LED');
  statusLed.castShadow = false;
  warnLed.castShadow = false;

  createBail(chassis, materials);

  const wheels = [];
  for (const x of [-0.53, 0.53]) {
    for (const side of [-1, 1]) {
      wheels.push(createWheel(robot, x, side * 0.48, side, materials));
    }
  }

  const mast = createMast(chassis, materials);

  const toolSupport = makeBar(chassis, 0.075, 0.07, materials.darkSteel);
  setBarBetween(toolSupport, { x: 0.58, y: 0.56, z: 0 }, { x: 1.04, y: 0.34, z: 0 });
  for (const side of [-1, 1]) {
    const support = makeBar(chassis, 0.07, 0.055, materials.steel);
    setBarBetween(support, { x: 0.58, y: 0.55, z: side * 0.27 }, { x: 1.08, y: 0.34, z: side * 0.27 });
  }

  const toolMotor = addCylinder(chassis, 0.12, 0.12, 0.22, [1.12, 0.34, 0.4], materials.darkSteel, 20);
  toolMotor.rotation.x = Math.PI / 2;
  const motorCap = addCylinder(chassis, 0.08, 0.08, 0.025, [1.12, 0.34, 0.52], materials.steel, 16);
  motorCap.rotation.x = Math.PI / 2;

  const auger = new THREE.Group();
  auger.position.set(1.18, 0.28, 0);
  chassis.add(auger);
  const shaft = addCylinder(auger, 0.037, 0.037, 0.72, [0, 0, 0], materials.darkSteel, 16);
  shaft.rotation.x = Math.PI / 2;
  const flighting = makeMaterial(0xb5bfbb, 0.9, 0.26, { side: THREE.DoubleSide });
  auger.add(createHelix(0, flighting), createHelix(Math.PI, flighting));

  const bristleCurve = new THREE.CatmullRomCurve3(
    Array.from({ length: 72 }, (_, i) => {
      const t = i / 71;
      const angle = t * 2.25 * Math.PI * 2;
      return new THREE.Vector3(
        Math.cos(angle + Math.PI / 2) * 0.211,
        Math.sin(angle + Math.PI / 2) * 0.211,
        -0.31 + t * 0.62,
      );
    }),
  );
  const bristles = addMesh(
    auger,
    new THREE.TubeGeometry(bristleCurve, 84, 0.009, 5, false),
    materials.steel,
    [0, 0, 0],
    'spiral wire brush',
  );
  bristles.castShadow = false;

  const toothGeometry = new THREE.BoxGeometry(0.105, 0.045, 0.055);
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * Math.PI * 2;
    const tooth = addMesh(
      auger,
      toothGeometry,
      materials.steel,
      [Math.cos(angle) * 0.205, Math.sin(angle) * 0.205, 0.32],
      'serrated cutter tooth',
    );
    tooth.rotation.z = angle;
    const opposite = tooth.clone();
    opposite.position.z = -0.32;
    auger.add(opposite);
  }

  const shieldMaterial = makeMaterial(0x41494a, 0.76, 0.42, { side: THREE.DoubleSide });
  const shield = addMesh(chassis, createShield(), shieldMaterial, [0, 0, 0], 'curved debris deflection scoop');
  shield.castShadow = true;

  for (const side of [-1, 1]) {
    const nozzle = addMesh(
      chassis,
      new THREE.ConeGeometry(0.028, 0.09, 10),
      materials.brass,
      [1.0, 0.46, side * 0.25],
      'high-pressure jet nozzle',
    );
    nozzle.rotation.z = -Math.PI / 2;
    addCylinder(chassis, 0.015, 0.015, 0.045, [0.94, 0.46, side * 0.25], materials.darkSteel, 10).rotation.z = -Math.PI / 2;
  }

  const gland = addCylinder(chassis, 0.105, 0.105, 0.17, [-0.78, 0.61, 0], materials.darkSteel, 16);
  gland.rotation.z = Math.PI / 2;
  const glandRim = addCylinder(chassis, 0.075, 0.075, 0.035, [-0.89, 0.61, 0], materials.brass, 14);
  glandRim.rotation.z = Math.PI / 2;
  const springPoints = [];
  for (let i = 0; i <= 64; i += 1) {
    const t = i / 64;
    const angle = t * Math.PI * 2 * 7;
    springPoints.push(new THREE.Vector3(
      -0.89 - t * 0.18,
      0.61 + Math.cos(angle) * 0.052,
      Math.sin(angle) * 0.052,
    ));
  }
  const spring = addMesh(
    chassis,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPoints), 96, 0.008, 5, false),
    materials.steel,
    [0, 0, 0],
    'tether strain relief spring',
  );
  spring.castShadow = false;

  const mastMin = 0.3;
  const mastMax = 0.85;
  const pipeRadius = 2.08;
  const maxLateralZ = 1.08;

  const drive = {
    direction: 0,
    steering: 0,
    speed: 0,
    targetSpeed: 0,
    angularVelocity: 0,
    distanceTraveled: 0,
    wallImpact: 0,
    prevSpeed: 0,
    suspensionHeave: 0,
    pitch: 0,
    roll: 0,
  };
  const telemetry = { current: 2, rpm: 0, load: 0, rpmFloat: 0 };

  let mastTarget = 0.55;
  let mastNormalized = 0.55;
  let panTargetRad = 0;
  let tiltTargetRad = 0;
  let lightsTarget = true;
  let animationTime = 0;
  let heavePhase = 0;

  const api = {
    robot,
    chassis,
    wheels,
    auger,
    mast,
    drive,
    telemetry,
    tetherGland: gland,
    setMast(value, instant = false) {
      mastTarget = THREE.MathUtils.clamp(value, 0, 1);
      if (instant) {
        mastNormalized = mastTarget;
        mast.height = mastMin + mastNormalized * (mastMax - mastMin);
        mast.refresh();
      }
    },
    setCameraPan(degrees, instant = false) {
      panTargetRad = THREE.MathUtils.degToRad(degrees);
      if (instant) mast.camera.yaw.rotation.y = panTargetRad;
    },
    setCameraTilt(degrees, instant = false) {
      tiltTargetRad = THREE.MathUtils.degToRad(degrees);
      if (instant) mast.camera.tilt.rotation.z = tiltTargetRad;
    },
    setLights(enabled) {
      lightsTarget = enabled;
      for (const bulb of mast.camera.bulbs) bulb.visible = enabled;
      for (const spotlight of mast.camera.spotlights) spotlight.visible = enabled;
    },
    setDrive(direction, steering = drive.steering) {
      drive.direction = THREE.MathUtils.clamp(direction, -1, 1);
      drive.targetSpeed = drive.direction * 1.15;
      drive.steering = THREE.MathUtils.clamp(steering, -1, 1);
    },
    setSteering(steering) {
      drive.steering = THREE.MathUtils.clamp(steering, -1, 1);
    },
    resetPose() {
      robot.position.set(0, 0, 0);
      robot.rotation.set(0, 0, 0);
      chassis.position.set(0, 0, 0);
      chassis.rotation.set(0, 0, 0);
      drive.direction = 0;
      drive.steering = 0;
      drive.speed = 0;
      drive.prevSpeed = 0;
      drive.targetSpeed = 0;
      drive.angularVelocity = 0;
      drive.distanceTraveled = 0;
      drive.wallImpact = 0;
      drive.pitch = 0;
      drive.roll = 0;
      drive.suspensionHeave = 0;
      telemetry.rpm = 0;
      telemetry.rpmFloat = 0;
      telemetry.current = 2;
      telemetry.load = 0;
    },
    update(delta, augerRunning, load = 0) {
      animationTime += delta;
      telemetry.load = THREE.MathUtils.clamp(load, 0, 1);

      // Smooth mechanical mast & pan/tilt interpolation
      const prevMast = mastNormalized;
      mastNormalized = THREE.MathUtils.damp(mastNormalized, mastTarget, 8.5, delta);
      if (Math.abs(mastNormalized - prevMast) > 0.0002) {
        mast.height = mastMin + mastNormalized * (mastMax - mastMin);
        mast.refresh();
      }
      mast.camera.yaw.rotation.y = THREE.MathUtils.damp(mast.camera.yaw.rotation.y, panTargetRad, 9, delta);
      mast.camera.tilt.rotation.z = THREE.MathUtils.damp(mast.camera.tilt.rotation.z, tiltTargetRad, 9, delta);

      // Smooth auger motor spin-up / coast-down inertia
      const targetRpm = augerRunning ? 158 - telemetry.load * 32 : 0;
      telemetry.rpmFloat = THREE.MathUtils.damp(
        telemetry.rpmFloat,
        targetRpm,
        augerRunning ? 5.5 : 3.2,
        delta,
      );
      telemetry.rpm = telemetry.rpmFloat < 0.8 ? 0 : Math.round(telemetry.rpmFloat);
      const targetCurrent = augerRunning ? 5.2 + telemetry.load * 27 : 2;
      telemetry.current = THREE.MathUtils.damp(telemetry.current, targetCurrent, 6, delta);

      const vibration = augerRunning
        ? (0.001 + telemetry.load * 0.0065) * Math.sin(animationTime * 68)
        : 0;
      auger.position.set(1.18, 0.28 + vibration, 0);
      if (telemetry.rpmFloat > 0.4) {
        auger.rotation.z += delta * telemetry.rpmFloat * (Math.PI * 2 / 60);
      }

      // Momentum-based acceleration & braking
      drive.prevSpeed = drive.speed;
      const traction = 1 - telemetry.load * 0.28;
      const effectiveTarget = drive.targetSpeed * traction;
      const accelLambda = Math.abs(effectiveTarget) > Math.abs(drive.speed) ? 4.4 : 6.2;
      drive.speed = THREE.MathUtils.damp(drive.speed, effectiveTarget, accelLambda, delta);
      const acceleration = delta > 0.0001 ? (drive.speed - drive.prevSpeed) / delta : 0;

      // Skid-steer yaw inertia (allow slight pivot turn in place when steering held)
      const turnInput = Math.abs(drive.speed) > 0.05
        ? drive.steering * drive.speed * 0.78
        : drive.steering * 0.45 * (drive.direction === 0 ? 1 : drive.direction);
      const targetTurnRate = Math.abs(drive.steering) > 0.01 ? turnInput : 0;
      drive.angularVelocity = THREE.MathUtils.damp(drive.angularVelocity, targetTurnRate, 7.5, delta);

      let moved = 0;
      drive.wallImpact = Math.max(0, drive.wallImpact - delta * 4);

      if (Math.abs(drive.angularVelocity) > 0.0005) {
        robot.rotation.y += drive.angularVelocity * delta;
      }

      if (Math.abs(drive.speed) > 0.0008) {
        const distance = drive.speed * delta;
        const forwardX = Math.cos(robot.rotation.y);
        const forwardZ = -Math.sin(robot.rotation.y);
        const previousX = robot.position.x;
        const previousZ = robot.position.z;
        const nextX = robot.position.x + forwardX * distance;
        const nextZ = robot.position.z + forwardZ * distance;

        robot.position.x = THREE.MathUtils.clamp(nextX, -10, 16);
        if (Math.abs(nextZ) > maxLateralZ) {
          // Soft elastic wall bounce feedback
          robot.position.z = Math.sign(nextZ) * maxLateralZ;
          drive.wallImpact = Math.min(1, Math.abs(drive.speed) * 0.9);
          drive.speed *= -0.18;
        } else {
          robot.position.z = nextZ;
        }

        moved = Math.hypot(robot.position.x - previousX, robot.position.z - previousZ);
        const signedMoved = Math.sign(distance) * moved;
        drive.distanceTraveled += moved;

        heavePhase += moved * 6.5;
        for (const wheel of wheels) {
          const side = wheel.name.startsWith('right-') ? 1 : -1;
          wheel.rotation.z -= (signedMoved * (1 + side * drive.steering * 0.25) + side * drive.angularVelocity * delta * 0.24) / 0.315;
        }
      } else if (Math.abs(drive.angularVelocity) > 0.01) {
        // Turn wheels in opposite directions while pivot steering in place
        for (const wheel of wheels) {
          const side = wheel.name.startsWith('right-') ? 1 : -1;
          wheel.rotation.z -= side * drive.angularVelocity * delta * 0.42 / 0.315;
        }
      }

      // Ride subtly along the curved inner floor of the concrete sewer pipe
      const clampedZ = THREE.MathUtils.clamp(robot.position.z, -maxLateralZ, maxLateralZ);
      const curveY = (pipeRadius - Math.sqrt(Math.max(0.01, pipeRadius * pipeRadius - clampedZ * clampedZ))) * 0.36;
      const curveBank = Math.asin(THREE.MathUtils.clamp(clampedZ / pipeRadius, -0.5, 0.5)) * 0.22;
      robot.position.y = THREE.MathUtils.damp(robot.position.y, curveY, 10, delta);

      // Suspension pitch (squat/dive), roll (cornering + pipe curve), heave & cutting recoil
      const cuttingShudder = augerRunning ? telemetry.load * Math.sin(animationTime * 52) * 0.008 : 0;
      const targetPitch = THREE.MathUtils.clamp(acceleration * 0.022 + cuttingShudder, -0.06, 0.06);
      const targetRoll = THREE.MathUtils.clamp(
        -drive.angularVelocity * 0.045 + curveBank + Math.sin(animationTime * 39) * drive.wallImpact * 0.055,
        -0.14,
        0.14,
      );
      const targetHeave = (moved > 0.0001
        ? (Math.sin(heavePhase) * 0.008 + Math.sin(heavePhase * 2.3) * 0.004) * Math.min(1, Math.abs(drive.speed))
        : Math.sin(animationTime * 1.9) * 0.0025)
        + cuttingShudder * 0.7;

      drive.pitch = THREE.MathUtils.damp(drive.pitch, targetPitch, 8.5, delta);
      drive.roll = THREE.MathUtils.damp(drive.roll, targetRoll, 7.5, delta);
      drive.suspensionHeave = THREE.MathUtils.damp(drive.suspensionHeave, targetHeave, 11, delta);

      chassis.rotation.z = drive.pitch;
      chassis.rotation.x = drive.roll;
      chassis.position.y = drive.suspensionHeave;
      if (lightsTarget && mast.camera.ledMaterial) {
        mast.camera.ledMaterial.emissiveIntensity = 3.0 + Math.sin(animationTime * 12) * 0.08;
      }
    },
  };

  api.setMast(0.55, true);
  return api;
}
