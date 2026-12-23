import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;

function makeParticleMaterial(color, emissive, opacity, roughness = 0.7) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.4,
    transparent: opacity < 1,
    opacity,
    roughness,
    depthWrite: opacity >= 1,
  });
}

class ParticlePool {
  constructor(scene, capacity, geometry, material, { gravity = 0, drag = 0.2, floor = 0 } = {}) {
    this.capacity = capacity;
    this.gravity = gravity;
    this.drag = drag;
    this.floor = floor;
    this.cursor = 0;
    this.activeCount = 0;
    this.needsUpload = false;
    this.particles = Array.from({ length: capacity }, () => ({
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      age: 1,
      lifetime: 1,
      size: 0,
      active: false,
      hidden: true,
    }));
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    scene.add(this.mesh);
    this.dummy = new THREE.Object3D();
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < capacity; i += 1) {
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  emit(position, velocity, size, lifetime) {
    const index = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    const particle = this.particles[index];
    if (!particle.active) this.activeCount += 1;
    particle.position.copy(position);
    particle.velocity.copy(velocity);
    particle.age = 0;
    particle.lifetime = lifetime;
    particle.size = size;
    particle.active = true;
    particle.hidden = false;
    this.needsUpload = true;
  }

  update(delta) {
    if (this.activeCount === 0 && !this.needsUpload) return;

    let dirty = false;
    const dragFactor = Math.max(0, 1 - this.drag * delta);

    for (let i = 0; i < this.capacity; i += 1) {
      const particle = this.particles[i];
      if (!particle.active) {
        if (!particle.hidden) {
          this.dummy.scale.setScalar(0);
          this.dummy.updateMatrix();
          this.mesh.setMatrixAt(i, this.dummy.matrix);
          particle.hidden = true;
          dirty = true;
        }
        continue;
      }

      particle.age += delta;
      if (particle.age >= particle.lifetime) {
        particle.active = false;
        particle.hidden = true;
        this.activeCount = Math.max(0, this.activeCount - 1);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        dirty = true;
        continue;
      }

      particle.velocity.y -= this.gravity * delta;
      particle.velocity.multiplyScalar(dragFactor);
      particle.position.addScaledVector(particle.velocity, delta);
      if (particle.position.y < this.floor) {
        particle.position.y = this.floor;
        particle.velocity.y = Math.abs(particle.velocity.y) * 0.22;
        particle.velocity.x *= 0.45;
        particle.velocity.z *= 0.45;
      }

      const life = 1 - particle.age / particle.lifetime;
      const scale = particle.size * (0.42 + life * 0.58);
      this.dummy.position.copy(particle.position);
      this.dummy.scale.setScalar(scale);
      this.dummy.rotation.set(particle.age * 2.3, particle.age * 1.7, particle.age * 1.2);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      dirty = true;
    }

    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
    this.needsUpload = false;
  }

  clear() {
    this.activeCount = 0;
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < this.capacity; i += 1) {
      const particle = this.particles[i];
      particle.active = false;
      particle.hidden = true;
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.needsUpload = false;
  }
}

function makeObstacleMaterials() {
  return {
    sludge: new THREE.MeshStandardMaterial({ color: 0x41392b, roughness: 0.96, metalness: 0.01 }),
    sludgeHighlight: new THREE.MeshStandardMaterial({ color: 0x514b34, roughness: 0.88, metalness: 0.02 }),
    rock: new THREE.MeshStandardMaterial({ color: 0x56564c, roughness: 0.94, metalness: 0.02 }),
    root: new THREE.MeshStandardMaterial({ color: 0x332a20, roughness: 0.92, metalness: 0.02 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x6a5741, roughness: 0.44, metalness: 0.02 }),
  };
}

function addSludgeCluster(scene, record, materials) {
  const group = new THREE.Group();
  group.position.set(record.x, 0, record.z);
  group.name = 'compacted silt and sludge mound';
  const blobs = [
    { p: [0, 0.13, 0], s: [0.52, 0.18, 0.4], m: materials.sludge },
    { p: [-0.29, 0.1, 0.17], s: [0.31, 0.14, 0.25], m: materials.sludgeHighlight },
    { p: [0.25, 0.09, -0.17], s: [0.33, 0.13, 0.27], m: materials.sludge },
    { p: [0.05, 0.1, 0.29], s: [0.29, 0.12, 0.2], m: materials.sludgeHighlight },
  ];
  const geo = new THREE.IcosahedronGeometry(0.5, 1);
  for (const blob of blobs) {
    const mesh = new THREE.Mesh(geo, blob.m);
    mesh.position.set(...blob.p);
    mesh.scale.set(...blob.s);
    mesh.rotation.set(Math.random() * 0.3, Math.random() * Math.PI, Math.random() * 0.2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  scene.add(group);
  return group;
}

function addSolidCluster(scene, record, materials) {
  const group = new THREE.Group();
  group.position.set(record.x, 0, record.z);
  group.name = 'roots plastic and rock blockage';
  const rocks = [
    { p: [-0.25, 0.17, -0.22], s: [0.34, 0.28, 0.32] },
    { p: [0.2, 0.16, 0.17], s: [0.31, 0.25, 0.29] },
    { p: [0, 0.12, -0.42], s: [0.23, 0.2, 0.24] },
    { p: [0.4, 0.12, -0.14], s: [0.23, 0.18, 0.2] },
  ];
  const rockGeo = new THREE.DodecahedronGeometry(0.5, 0);
  for (const rock of rocks) {
    const mesh = new THREE.Mesh(rockGeo, materials.rock);
    mesh.position.set(...rock.p);
    mesh.scale.set(...rock.s);
    mesh.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.25);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const rootPaths = [
    [[-0.65, 0.04, -0.55], [-0.25, 0.36, -0.18], [0.05, 0.08, 0.14], [0.55, 0.29, 0.48]],
    [[-0.58, 0.12, 0.45], [-0.2, 0.43, 0.2], [0.17, 0.05, -0.12], [0.58, 0.2, -0.42]],
    [[-0.4, 0.06, -0.05], [-0.06, 0.31, 0.35], [0.25, 0.11, 0.1], [0.55, 0.06, -0.28]],
  ];
  for (const path of rootPaths) {
    const points = path.map((point) => new THREE.Vector3(...point));
    const root = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 18, 0.027, 5, false),
      materials.root,
    );
    root.castShadow = true;
    group.add(root);
  }

  const plastic = new THREE.Mesh(new THREE.TorusKnotGeometry(0.17, 0.04, 36, 6, 2, 3), materials.plastic);
  plastic.position.set(-0.02, 0.29, 0.1);
  plastic.scale.set(1.4, 0.7, 0.85);
  plastic.rotation.x = Math.PI / 2;
  plastic.castShadow = true;
  group.add(plastic);
  scene.add(group);
  return group;
}

class DynamicTube {
  constructor(scene, name, color, radius, segments = 68, radialSegments = 6) {
    this.segments = segments;
    this.radialSegments = radialSegments;
    this.curve = new THREE.CatmullRomCurve3(
      Array.from({ length: 10 }, (_, i) => new THREE.Vector3(-12 + i, 0.1, 0)),
      false,
      'centripetal',
    );
    this.geometry = new THREE.BufferGeometry();
    const vertexCount = (segments + 1) * (radialSegments + 1);
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const indices = [];
    for (let i = 0; i < segments; i += 1) {
      for (let j = 0; j < radialSegments; j += 1) {
        const a = i * (radialSegments + 1) + j;
        const b = a + radialSegments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setIndex(indices);
    const material = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.18,
      roughness: 0.44,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    scene.add(this.mesh);
    this.points = this.curve.points;
    this.length = 0;
    this._ringNormal = new THREE.Vector3();
    this._center = new THREE.Vector3();
    this._cosTable = new Float32Array(radialSegments + 1);
    this._sinTable = new Float32Array(radialSegments + 1);
    for (let j = 0; j <= radialSegments; j += 1) {
      const angle = (j / radialSegments) * Math.PI * 2;
      this._cosTable[j] = Math.cos(angle);
      this._sinTable[j] = Math.sin(angle);
    }
  }

  update(points, radius = 0.031) {
    for (let i = 0; i < this.points.length; i += 1) this.points[i].copy(points[i]);
    this.curve.updateArcLengths();
    const frames = this.curve.computeFrenetFrames(this.segments, false);
    const positions = this.geometry.attributes.position;
    const normals = this.geometry.attributes.normal;
    const ringNormal = this._ringNormal;
    const center = this._center;
    for (let i = 0; i <= this.segments; i += 1) {
      this.curve.getPointAt(i / this.segments, center);
      const normal = frames.normals[i];
      const binormal = frames.binormals[i];
      for (let j = 0; j <= this.radialSegments; j += 1) {
        ringNormal.copy(normal).multiplyScalar(this._cosTable[j])
          .addScaledVector(binormal, this._sinTable[j])
          .normalize();
        const vertex = i * (this.radialSegments + 1) + j;
        positions.setXYZ(
          vertex,
          center.x + ringNormal.x * radius,
          center.y + ringNormal.y * radius,
          center.z + ringNormal.z * radius,
        );
        normals.setXYZ(vertex, ringNormal.x, ringNormal.y, ringNormal.z);
      }
    }
    positions.needsUpdate = true;
    normals.needsUpdate = true;
    this.length = this.curve.getLength();
  }
}

export function createSewerSimulation(scene, robotApi) {
  const obstacleMaterials = makeObstacleMaterials();
  const obstacles = [
    { x: 2.4, z: 0.08, type: 'sludge', weight: 1.0 },
    { x: 4.7, z: -0.12, type: 'solid', weight: 1.5 },
    { x: 7.1, z: 0.2, type: 'sludge', weight: 1.0 },
    { x: 9.55, z: -0.15, type: 'solid', weight: 1.5 },
    { x: 12.05, z: 0.1, type: 'sludge', weight: 1.0 },
    { x: 14.2, z: -0.1, type: 'solid', weight: 1.5 },
  ].map((record) => ({
    ...record,
    remaining: 1,
    lastBurst: 0,
    gasTimer: Math.random(),
    mesh: record.type === 'sludge'
      ? addSludgeCluster(scene, record, obstacleMaterials)
      : addSolidCluster(scene, record, obstacleMaterials),
  }));
  const totalWeight = obstacles.reduce((sum, obstacle) => sum + obstacle.weight, 0);

  const waterParticles = new ParticlePool(
    scene,
    220,
    new THREE.SphereGeometry(0.5, 6, 5),
    makeParticleMaterial(0x87b8c2, 0x183a40, 0.76, 0.2),
    { gravity: 2.1, drag: 0.55, floor: 0.04 },
  );
  const debrisParticles = new ParticlePool(
    scene,
    144,
    new THREE.DodecahedronGeometry(0.5, 0),
    makeParticleMaterial(0x62563e, 0x17140c, 1, 0.91),
    { gravity: 2.8, drag: 0.28, floor: 0.04 },
  );
  const gasParticles = new ParticlePool(
    scene,
    120,
    new THREE.SphereGeometry(0.5, 6, 5),
    makeParticleMaterial(0x91aa52, 0x314018, 0.11, 1),
    { gravity: -0.1, drag: 0.16, floor: 0.16 },
  );
  const sparkParticles = new ParticlePool(
    scene,
    64,
    new THREE.SphereGeometry(0.5, 5, 4),
    new THREE.MeshBasicMaterial({ color: 0xffa04b, transparent: true, opacity: 0.92 }),
    { gravity: 3.8, drag: 0.7, floor: 0.05 },
  );

  const tetherStartX = -12;
  const tetherPointCount = 10;
  const tetherPoints = Array.from({ length: tetherPointCount }, () => new THREE.Vector3());
  const tracerPoints = Array.from({ length: tetherPointCount }, () => new THREE.Vector3());
  const tether = new DynamicTube(scene, 'dynamic blue waterproof tether', 0x1e5782, 0.032, 68, 6);
  const tracer = new DynamicTube(scene, 'yellow tether safety tracer', 0xe4b13b, 0.005, 68, 4);

  // Pre-allocated scratch vectors for zero-GC animation loops
  const _augerLocal = new THREE.Vector3(1.18, 0.28, 0);
  const _augerPos = new THREE.Vector3();
  const _glandPos = new THREE.Vector3();
  const _emitVel = new THREE.Vector3();
  const _nozzleLocal = new THREE.Vector3();
  const _nozzlePos = new THREE.Vector3();
  const _gasPos = new THREE.Vector3();
  const _gasVel = new THREE.Vector3();
  const _splashPos = new THREE.Vector3();
  const _splashVel = new THREE.Vector3();
  const _forward = new THREE.Vector3();

  let simTime = 0;
  let jetTimer = 0;
  let splashTimer = 0;
  let tetherTimer = 0;
  let cleanLoad = 0;
  let gasH2S = 0.2;
  let gasMethane = 0;
  let initialTetherLength = 0;

  function getAugerPosition() {
    _augerPos.copy(_augerLocal);
    return robotApi.robot.localToWorld(_augerPos);
  }

  function reset() {
    for (const obstacle of obstacles) {
      obstacle.remaining = 1;
      obstacle.lastBurst = 0;
      obstacle.mesh.visible = true;
      obstacle.mesh.scale.setScalar(1);
    }
    waterParticles.clear();
    debrisParticles.clear();
    gasParticles.clear();
    sparkParticles.clear();
    robotApi.resetPose();
    cleanLoad = 0;
    gasH2S = 0.2;
    gasMethane = 0;
    simTime = 0;
    jetTimer = 0;
    splashTimer = 0;
    tetherTimer = 0;
    updateTether(0);
  }

  function getMetrics() {
    const cleared = obstacles.reduce((sum, obstacle) => (
      sum + (1 - obstacle.remaining) * obstacle.weight
    ), 0);
    return {
      progress: (cleared / totalWeight) * 100,
      distance: robotApi.drive.distanceTraveled,
      tetherLength: tether.length || initialTetherLength,
      h2s: gasH2S,
      methane: gasMethane,
      load: cleanLoad,
      remaining: obstacles.filter((obstacle) => obstacle.remaining > 0.02).length,
    };
  }

  function getAutopilotInput() {
    const heading = robotApi.robot.rotation.y;
    const frontX = robotApi.robot.position.x + Math.cos(heading) * 1.18;
    let target = null;
    let nearestAhead = Infinity;
    for (const obstacle of obstacles) {
      if (obstacle.remaining <= 0.02) continue;
      const distance = obstacle.x - frontX;
      if (distance > -0.55 && distance < nearestAhead) {
        target = obstacle;
        nearestAhead = distance;
      }
    }
    if (!target || nearestAhead < 0.38) {
      return { throttle: 0, steering: clamp(robotApi.robot.position.z * 1.2, -1, 1), complete: !target };
    }
    return {
      throttle: nearestAhead > 0.52 ? 1 : 0,
      steering: clamp((robotApi.robot.position.z - target.z) * 1.25 - heading * 0.85, -1, 1),
      complete: false,
    };
  }

  function updateTether(time) {
    robotApi.tetherGland.updateWorldMatrix(true, false);
    robotApi.tetherGland.getWorldPosition(_glandPos);
    const swayBoost = 0.065 + Math.min(0.05, Math.abs(robotApi.drive.speed) * 0.035);
    for (let i = 0; i < tetherPointCount; i += 1) {
      const t = i / (tetherPointCount - 1);
      const point = tetherPoints[i];
      point.x = THREE.MathUtils.lerp(tetherStartX, _glandPos.x, t);
      const nearRobot = t > 0.8 ? (t - 0.8) / 0.2 : 0;
      const envelope = Math.sin(Math.PI * t);
      const slack = Math.sin(t * Math.PI * 5 + time * 1.15) * swayBoost * envelope;
      point.y = THREE.MathUtils.lerp(0.075 + Math.abs(slack) * 0.6, _glandPos.y, nearRobot);
      point.z = THREE.MathUtils.lerp(slack * 1.7 + _glandPos.z * t * 0.25, _glandPos.z, nearRobot);
      tracerPoints[i].set(point.x, point.y, point.z + 0.027);
    }
    tether.update(tetherPoints, 0.032);
    tracer.update(tracerPoints, 0.005);
    initialTetherLength = tether.length;
  }

  function emitBurst(position, intensity = 1) {
    const count = Math.round(5 + intensity * 7);
    for (let i = 0; i < count; i += 1) {
      _emitVel.set(
        (Math.random() - 0.3) * 1.4,
        0.55 + Math.random() * 1.5,
        (Math.random() - 0.5) * 1.4,
      );
      waterParticles.emit(
        position,
        _emitVel,
        0.025 + Math.random() * 0.035,
        0.45 + Math.random() * 0.55,
      );
      if (i % 2 === 0) {
        _emitVel.set(
          (Math.random() - 0.5) * 1.5,
          0.3 + Math.random() * 1.2,
          (Math.random() - 0.5) * 1.5,
        );
        debrisParticles.emit(
          position,
          _emitVel,
          0.035 + Math.random() * 0.055,
          0.55 + Math.random() * 0.8,
        );
      }
    }
  }

  function emitJet() {
    const heading = robotApi.robot.rotation.y;
    _forward.set(Math.cos(heading), 0, -Math.sin(heading));
    for (const side of [-1, 1]) {
      _nozzleLocal.set(1.03, 0.46, side * 0.25);
      _nozzlePos.copy(_nozzleLocal);
      robotApi.robot.localToWorld(_nozzlePos);
      _emitVel.set(
        _forward.x * (2.6 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.16,
        0.08 + Math.random() * 0.42,
        _forward.z * (2.6 + Math.random() * 0.7) + side * 0.1,
      );
      waterParticles.emit(_nozzlePos, _emitVel, 0.018 + Math.random() * 0.016, 0.68 + Math.random() * 0.32);
    }
  }

  function emitWheelSplash(delta) {
    const speed = Math.abs(robotApi.drive.speed);
    if (speed < 0.25 || Math.abs(robotApi.robot.position.z) > 0.78) {
      splashTimer = 0;
      return;
    }
    splashTimer += delta * speed;
    if (splashTimer < 0.08) return;
    splashTimer = 0;
    const heading = robotApi.robot.rotation.y;
    const backSign = robotApi.drive.speed >= 0 ? -1 : 1;
    for (const side of [-1, 1]) {
      _splashPos.set(-0.25 * backSign, 0.05, side * 0.48);
      robotApi.robot.localToWorld(_splashPos);
      _splashVel.set(
        Math.cos(heading) * backSign * (0.4 + speed * 0.35) + (Math.random() - 0.5) * 0.35,
        0.25 + Math.random() * 0.45 * speed,
        -Math.sin(heading) * backSign * (0.4 + speed * 0.35) + side * (0.28 + Math.random() * 0.22),
      );
      waterParticles.emit(_splashPos, _splashVel, 0.016 + Math.random() * 0.016, 0.35 + Math.random() * 0.25);
    }
  }

  function updateGas(delta, frontPosition) {
    let h2sTarget = 0.2;
    let methaneTarget = 0;
    for (const obstacle of obstacles) {
      if (obstacle.remaining <= 0.02) continue;
      const distance = Math.hypot(obstacle.x - frontPosition.x, obstacle.z - frontPosition.z);
      const plume = Math.exp(-distance * 0.72) * obstacle.remaining;
      h2sTarget += plume * (obstacle.type === 'solid' ? 22 : 12);
      methaneTarget += plume * (obstacle.type === 'solid' ? 52 : 24);
      if (distance < 3.2) {
        obstacle.gasTimer += delta;
        if (obstacle.gasTimer > 0.16) {
          obstacle.gasTimer = 0;
          _gasPos.set(
            obstacle.x + (Math.random() - 0.5) * 0.8,
            0.16 + Math.random() * 0.25,
            obstacle.z + (Math.random() - 0.5) * 0.65,
          );
          _gasVel.set(
            (Math.random() - 0.5) * 0.12,
            0.22 + Math.random() * 0.22,
            (Math.random() - 0.5) * 0.12,
          );
          gasParticles.emit(_gasPos, _gasVel, 0.12 + Math.random() * 0.12, 1.4 + Math.random() * 1.4);
        }
      }
    }
    gasH2S = THREE.MathUtils.damp(gasH2S, Math.min(h2sTarget, 35), 1.8, delta);
    gasMethane = THREE.MathUtils.damp(gasMethane, Math.min(methaneTarget, 85), 1.6, delta);
  }

  function update(delta, { augerRunning, jetRunning }) {
    simTime += delta;
    const augerPosition = getAugerPosition();
    let maxLoad = 0;
    for (const obstacle of obstacles) {
      if (obstacle.remaining <= 0.02) continue;
      const dx = obstacle.x - augerPosition.x;
      const dz = obstacle.z - augerPosition.z;
      const hit = Math.hypot(dx / 0.74, dz / 0.74) < 1;
      const jetHit = jetRunning && dx > 0.2 && dx < 1.85 && Math.abs(dz) < 0.88;
      if (hit && augerRunning) {
        const density = obstacle.type === 'solid' ? 1 : 0.42;
        maxLoad = Math.max(maxLoad, density * obstacle.remaining);
        const cuttingRate = obstacle.type === 'solid' ? 0.19 : 0.38;
        obstacle.remaining = Math.max(0, obstacle.remaining - delta * cuttingRate);
        obstacle.lastBurst -= delta;
        if (obstacle.lastBurst <= 0) {
          obstacle.lastBurst = obstacle.type === 'solid' ? 0.15 : 0.22;
          emitBurst(augerPosition, density);
          if (obstacle.type === 'solid') {
            for (let i = 0; i < 4; i += 1) {
              _emitVel.set(
                0.6 + Math.random() * 1.2,
                0.7 + Math.random() * 1.8,
                (Math.random() - 0.5) * 1.5,
              );
              sparkParticles.emit(augerPosition, _emitVel, 0.016 + Math.random() * 0.012, 0.2 + Math.random() * 0.24);
            }
          }
        }
      }
      if (jetHit) {
        const jetRate = obstacle.type === 'solid' ? 0.12 : 0.36;
        obstacle.remaining = Math.max(0, obstacle.remaining - delta * jetRate);
        obstacle.lastBurst -= delta * 0.5;
        if (obstacle.lastBurst <= 0) {
          obstacle.lastBurst = 0.12;
          emitBurst(augerPosition, 0.55);
        }
      }
      if (obstacle.remaining <= 0.02) {
        obstacle.remaining = 0;
        obstacle.mesh.visible = false;
      } else {
        obstacle.mesh.scale.setScalar(Math.max(0.08, Math.sqrt(obstacle.remaining)));
      }
    }
    cleanLoad = THREE.MathUtils.damp(cleanLoad, maxLoad, maxLoad > cleanLoad ? 9 : 2.8, delta);

    if (jetRunning) {
      jetTimer += delta;
      while (jetTimer >= 0.036) {
        jetTimer -= 0.036;
        emitJet();
      }
    } else {
      jetTimer = 0;
    }

    emitWheelSplash(delta);
    updateGas(delta, augerPosition);
    waterParticles.update(delta);
    debrisParticles.update(delta);
    gasParticles.update(delta);
    sparkParticles.update(delta);

    // Update tether at smooth 30Hz+ when stationary, every frame while moving
    tetherTimer += delta;
    if (Math.abs(robotApi.drive.speed) > 0.01 || tetherTimer >= 0.033) {
      tetherTimer = 0;
      updateTether(simTime);
    }
    return cleanLoad;
  }

  updateTether(0);
  return {
    obstacles,
    update,
    reset,
    getMetrics,
    getLoad: () => cleanLoad,
    getAutopilotInput,
  };
}
