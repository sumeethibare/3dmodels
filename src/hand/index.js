import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GESTURES, buildGestureQueue } from './gestures.js';

export function createHandView(root) {
  const container = root.querySelector('#scene-container');
  const phraseOutput = root.querySelector('#lcd-phrase');
  const screenLabel = root.querySelector('#lcd-label');
  const statusText = root.querySelector('#lcd-status-text');
  const gestureButtons = [...root.querySelectorAll('.gesture-button')];
  const voiceToggle = root.querySelector('#voice-toggle');
  const textForm = root.querySelector('#text-sign-form');
  const textInput = root.querySelector('#text-sign-input');
  const queueHint = root.querySelector('#sequence-status');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(3.4, 2.25, 6.85);

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xfff8ea, 0x7d8171, 2.05));
  const keyLight = new THREE.DirectionalLight(0xfff4df, 3.1);
  keyLight.position.set(-3.8, 7, 5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -2.8;
  keyLight.shadow.camera.right = 2.8;
  keyLight.shadow.camera.top = 3.6;
  keyLight.shadow.camera.bottom = -2.8;
  keyLight.shadow.bias = -0.0007;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xdce9e5, 1.45);
  fillLight.position.set(5, 2.5, -4);
  scene.add(fillLight);

  const knitCanvas = document.createElement('canvas');
  knitCanvas.width = 128;
  knitCanvas.height = 128;
  const knitContext = knitCanvas.getContext('2d');
  knitContext.fillStyle = '#4b524e';
  knitContext.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const alternate = ((x + y) / 8) % 2 === 0;
      knitContext.strokeStyle = alternate ? '#69706b' : '#363c39';
      knitContext.lineWidth = 2;
      knitContext.beginPath();
      knitContext.moveTo(x + 2, y + 1);
      knitContext.bezierCurveTo(x + 5, y + 1, x + 5, y + 7, x + 2, y + 7);
      knitContext.stroke();
      knitContext.strokeStyle = alternate ? '#343a37' : '#626964';
      knitContext.beginPath();
      knitContext.moveTo(x + 6, y + 2);
      knitContext.bezierCurveTo(x + 1, y + 2, x + 1, y + 6, x + 6, y + 6);
      knitContext.stroke();
    }
  }
  const knitTexture = new THREE.CanvasTexture(knitCanvas);
  knitTexture.colorSpace = THREE.SRGBColorSpace;
  knitTexture.wrapS = THREE.RepeatWrapping;
  knitTexture.wrapT = THREE.RepeatWrapping;
  knitTexture.repeat.set(3, 3);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0xe9e5d8, roughness: 0.92 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.72;
  floor.receiveShadow = true;
  scene.add(floor);

  const sensorMaterials = Array.from({ length: 4 }, () => new THREE.MeshStandardMaterial({
    color: 0xd9804f,
    emissive: 0xd9682f,
    emissiveIntensity: 0,
    roughness: 0.52,
    metalness: 0.14,
  }));

  const materials = {
    glove: new THREE.MeshStandardMaterial({ color: 0xb3b8b4, map: knitTexture, roughness: 0.97 }),
    gloveLight: new THREE.MeshStandardMaterial({ color: 0x373d3b, roughness: 0.92 }),
    cuff: new THREE.MeshStandardMaterial({ color: 0x343a38, roughness: 0.97 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x525854, roughness: 0.9 }),
    sensorThumb: new THREE.MeshStandardMaterial({
      color: 0xd9804f,
      emissive: 0xd9682f,
      emissiveIntensity: 0,
      roughness: 0.52,
      metalness: 0.14,
    }),
    sensorDark: new THREE.MeshStandardMaterial({ color: 0x202725, roughness: 0.46, metalness: 0.2 }),
    board: new THREE.MeshStandardMaterial({ color: 0x24795d, roughness: 0.56, metalness: 0.16 }),
    boardDark: new THREE.MeshStandardMaterial({ color: 0x153f34, roughness: 0.5, metalness: 0.2 }),
    component: new THREE.MeshStandardMaterial({ color: 0x303b37, roughness: 0.42, metalness: 0.35 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd1a95e, roughness: 0.35, metalness: 0.65 }),
    battery: new THREE.MeshStandardMaterial({ color: 0x282c2c, roughness: 0.5, metalness: 0.12 }),
    redWire: new THREE.MeshStandardMaterial({ color: 0xd77960, roughness: 0.46, metalness: 0.1 }),
    blueWire: new THREE.MeshStandardMaterial({ color: 0x648ea0, roughness: 0.46, metalness: 0.1 }),
    yellowWire: new THREE.MeshStandardMaterial({ color: 0xd7b45d, roughness: 0.46, metalness: 0.1 }),
    blackWire: new THREE.MeshStandardMaterial({ color: 0x414844, roughness: 0.46, metalness: 0.1 }),
  };

  // Wrist pivot wraps the whole glove for expressive tilts, waves, nods, circles & idle breathing
  const wristPivot = new THREE.Group();
  wristPivot.position.set(0, -0.3, 0);
  scene.add(wristPivot);

  const glove = new THREE.Group();
  glove.position.set(0, 0.3, 0);
  wristPivot.add(glove);

  const handShape = new THREE.Shape();
  handShape.moveTo(-0.43, -0.83);
  handShape.quadraticCurveTo(-0.62, -0.8, -0.66, -0.56);
  handShape.lineTo(-0.7, 0.15);
  handShape.quadraticCurveTo(-0.7, 0.58, -0.43, 0.66);
  handShape.quadraticCurveTo(0, 0.77, 0.43, 0.65);
  handShape.quadraticCurveTo(0.7, 0.58, 0.68, 0.16);
  handShape.lineTo(0.64, -0.57);
  handShape.quadraticCurveTo(0.61, -0.82, 0.4, -0.84);
  handShape.quadraticCurveTo(0, -0.91, -0.43, -0.83);
  const palmGeometry = new THREE.ExtrudeGeometry(handShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.045,
    curveSegments: 12,
  });
  const palm = new THREE.Mesh(palmGeometry, materials.glove);
  palm.position.z = -0.08;
  palm.castShadow = true;
  palm.receiveShadow = true;
  glove.add(palm);

  const capsuleGeometry = (length, radius) => new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 5, 10);
  const fingers = [];
  const fingerSpecs = [
    { name: 'index', x: -0.49, y: 0.52, lengths: [0.57, 0.48, 0.39], radius: 0.115, baseSplay: 0.04 },
    { name: 'middle', x: -0.17, y: 0.57, lengths: [0.69, 0.52, 0.4], radius: 0.12, baseSplay: 0.01 },
    { name: 'ring', x: 0.17, y: 0.56, lengths: [0.63, 0.49, 0.38], radius: 0.117, baseSplay: -0.01 },
    { name: 'pinky', x: 0.48, y: 0.49, lengths: [0.49, 0.4, 0.33], radius: 0.105, baseSplay: -0.05 },
  ];

  function makeSensorSegment(parent, length, depthOffset, sensorMat) {
    const orange = new THREE.Mesh(new THREE.BoxGeometry(0.077, length - 0.1, 0.032), sensorMat);
    orange.position.set(0, length / 2, depthOffset + 0.024);
    orange.castShadow = true;
    parent.add(orange);

    const darkStrip = new THREE.Mesh(new THREE.BoxGeometry(0.034, Math.max(0.1, length - 0.2), 0.012), materials.sensorDark);
    darkStrip.position.set(0, length / 2, depthOffset + 0.047);
    parent.add(darkStrip);

    for (const y of [0.09, length - 0.09]) {
      const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.018), materials.gloveLight);
      stitch.position.set(0, y, depthOffset + 0.055);
      parent.add(stitch);
    }
  }

  function makeFinger(spec, sensorMat, isThumb = false) {
    const fingerRoot = new THREE.Group();
    fingerRoot.position.set(spec.x, spec.y, 0.05);
    if (isThumb) fingerRoot.rotation.z = 0.92;
    else fingerRoot.rotation.z = spec.baseSplay;
    glove.add(fingerRoot);

    let joint = fingerRoot;
    const segments = [];

    spec.lengths.forEach((length, index) => {
      const segment = new THREE.Group();
      joint.add(segment);

      const radius = spec.radius * (index === spec.lengths.length - 1 ? 0.86 : 1);
      const mesh = new THREE.Mesh(capsuleGeometry(length, radius), materials.glove);
      mesh.position.y = length / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      segment.add(mesh);

      makeSensorSegment(segment, length, radius * 0.68, sensorMat);
      segment.userData.springPos = 0;
      segment.userData.springVel = 0;
      segment.userData.targetX = 0;
      segments.push(segment);

      if (index < spec.lengths.length - 1) {
        const jointBall = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.87, 10, 8), materials.gloveLight);
        jointBall.position.y = length;
        joint.add(jointBall);

        const childJoint = new THREE.Group();
        childJoint.position.y = length;
        segment.add(childJoint);
        joint = childJoint;
      }
    });

    fingers.push({
      name: spec.name,
      root: fingerRoot,
      segments,
      sensorMat,
      splayPos: fingerRoot.rotation.z,
      splayVel: 0,
      targetSplay: fingerRoot.rotation.z,
      flexLevel: 0,
    });
    return fingerRoot;
  }

  fingerSpecs.forEach((spec, idx) => makeFinger(spec, sensorMaterials[idx]));
  makeFinger({ name: 'thumb', x: -0.62, y: -0.2, lengths: [0.48, 0.37, 0.28], radius: 0.13 }, materials.sensorThumb, true);

  function addRoundedBlock(parent, size, position, material, radius = 0.04) {
    const geometry = new THREE.BoxGeometry(...size);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (radius > 0) {
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(size[0] * 0.94, size[1] * 0.94, size[2] * 0.92)),
        new THREE.LineBasicMaterial({ color: 0x667069, transparent: true, opacity: 0.23 }),
      );
      edge.position.copy(mesh.position);
      parent.add(edge);
    }
    return mesh;
  }

  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.43, 0.29), materials.cuff);
  cuff.position.set(0, -0.81, 0.065);
  cuff.castShadow = true;
  glove.add(cuff);
  for (let index = 0; index < 9; index += 1) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.36, 0.012), materials.seam);
    rib.position.set(-0.39 + index * 0.097, -0.81, 0.22);
    glove.add(rib);
  }

  const boardGroup = new THREE.Group();
  boardGroup.position.set(0.31, 0.2, 0.25);
  glove.add(boardGroup);
  addRoundedBlock(boardGroup, [0.58, 0.43, 0.075], [0, 0, 0], materials.board);
  addRoundedBlock(boardGroup, [0.23, 0.21, 0.035], [0.02, 0.015, 0.054], materials.boardDark);
  addRoundedBlock(boardGroup, [0.13, 0.1, 0.035], [-0.19, 0.02, 0.055], materials.component);
  addRoundedBlock(boardGroup, [0.11, 0.055, 0.024], [0.19, -0.1, 0.052], materials.component);
  for (let index = 0; index < 6; index += 1) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, 0.045), materials.gold);
    pin.position.set(-0.21 + index * 0.084, 0.239, 0.005);
    boardGroup.add(pin);
    const lowerPin = pin.clone();
    lowerPin.position.y = -0.239;
    boardGroup.add(lowerPin);
  }
  for (let index = 0; index < 3; index += 1) {
    const smallPart = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.022), materials.gold);
    smallPart.position.set(-0.14 + index * 0.09, -0.13, 0.053);
    boardGroup.add(smallPart);
  }

  // Arduino Nano status LED pulses softly during active signing / voice output
  const boardLedMat = new THREE.MeshBasicMaterial({ color: 0x7ef2b8 });
  const boardLed = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), boardLedMat);
  boardLed.position.set(-0.19, -0.12, 0.068);
  boardGroup.add(boardLed);

  const lcdGroup = new THREE.Group();
  lcdGroup.position.set(0.02, -0.43, 0.24);
  glove.add(lcdGroup);
  const lcdCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.43, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x29302d, roughness: 0.44, metalness: 0.18 }),
  );
  lcdCase.castShadow = true;
  lcdCase.receiveShadow = true;
  lcdGroup.add(lcdCase);
  const displayCanvas = document.createElement('canvas');
  displayCanvas.width = 512;
  displayCanvas.height = 192;
  const displayContext = displayCanvas.getContext('2d');
  const displayTexture = new THREE.CanvasTexture(displayCanvas);
  displayTexture.colorSpace = THREE.SRGBColorSpace;
  const displaySurface = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.28),
    new THREE.MeshBasicMaterial({ map: displayTexture, toneMapped: false }),
  );
  displaySurface.position.z = 0.066;
  lcdGroup.add(displaySurface);

  const battery = new THREE.Group();
  battery.position.set(-0.29, -1.07, 0.19);
  glove.add(battery);
  const batteryBody = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.47, 0.2), materials.battery);
  batteryBody.castShadow = true;
  battery.add(batteryBody);
  const batteryLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xc3b99d, toneMapped: false }),
  );
  batteryLabel.position.z = 0.103;
  battery.add(batteryLabel);
  const batteryMark = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.008), materials.redWire);
  batteryMark.position.set(0, -0.06, 0.11);
  battery.add(batteryMark);
  for (const x of [-0.07, 0.07]) {
    const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.035, 10), materials.gold);
    terminal.rotation.x = Math.PI / 2;
    terminal.position.set(x, 0.25, 0.01);
    battery.add(terminal);
  }

  function addWire(points, material, radius = 0.012, parent = glove) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, radius, 6, false), material);
    wire.castShadow = true;
    parent.add(wire);
    return wire;
  }

  const fingerWireData = [
    { x: -0.49, top: 0.53, color: materials.yellowWire, endX: 0.1 },
    { x: -0.17, top: 0.58, color: materials.blueWire, endX: 0.22 },
    { x: 0.17, top: 0.57, color: materials.redWire, endX: 0.34 },
    { x: 0.48, top: 0.5, color: materials.blackWire, endX: 0.43 },
  ];
  fingerWireData.forEach(({ x, top, color, endX }, index) => {
    addWire([
      [x, top, 0.19],
      [x + 0.03, 0.42, 0.31],
      [x + (index - 1.5) * 0.06, 0.13, 0.36],
      [endX, -0.02, 0.34],
    ], color, 0.011);

    const resistor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.042, 0.03), materials.component);
    resistor.position.set(x * 0.42, 0.15, 0.37);
    resistor.rotation.z = 0.12 * (index - 1);
    resistor.castShadow = true;
    glove.add(resistor);
    for (const side of [-1, 1]) {
      addWire([
        [x * 0.42 + side * 0.06, 0.15, 0.37],
        [x * 0.42 + side * 0.11, 0.13, 0.34],
      ], color, 0.007);
    }
  });

  addWire([[-0.22, -0.82, 0.28], [-0.22, -0.91, 0.33], [-0.2, -1.02, 0.29]], materials.redWire, 0.013);
  addWire([[-0.35, -0.82, 0.28], [-0.38, -0.93, 0.32], [-0.34, -1.03, 0.29]], materials.blackWire, 0.013);

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.3, 40),
    new THREE.MeshBasicMaterial({ color: 0x827b68, transparent: true, opacity: 0.12, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.scale.set(1, 0.52, 1);
  shadowDisc.position.set(0, -1.705, 0);
  scene.add(shadowDisc);

  function paintLcd(phrase, sublabel = 'SIGN LANGUAGE') {
    displayContext.fillStyle = '#a4b58b';
    displayContext.fillRect(0, 0, displayCanvas.width, displayCanvas.height);
    displayContext.fillStyle = 'rgba(38, 63, 42, .12)';
    for (let y = 0; y < displayCanvas.height; y += 6) displayContext.fillRect(0, y, displayCanvas.width, 1);
    displayContext.fillStyle = '#27452e';
    displayContext.shadowColor = 'rgba(34, 66, 42, .28)';
    displayContext.shadowBlur = 7;
    displayContext.font = '500 32px monospace';
    displayContext.fillText(sublabel.slice(0, 18), 23, 66);
    const trimmed = phrase.length > 14 ? `${phrase.slice(0, 13)}…` : phrase;
    displayContext.font = trimmed.length > 11 ? '600 37px monospace' : '600 45px monospace';
    displayContext.fillText(trimmed, 23, 136);
    displayContext.shadowBlur = 0;
    displayTexture.needsUpdate = true;
  }

  // --- Voice Synthesis (Web Speech API) ---
  let voiceEnabled = true;
  let preferredVoice = null;
  let isSpeaking = false;

  function pickVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    preferredVoice = voices.find((v) => /en[-_](US|GB)/i.test(v.lang) && /natural|neural|google|samantha|aria|david/i.test(v.name))
      || voices.find((v) => /^en/i.test(v.lang))
      || voices[0];
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    pickVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
  }

  function speakText(text) {
    if (!voiceEnabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.lang = preferredVoice?.lang || 'en-US';
      utterance.rate = 0.96;
      utterance.pitch = 1.02;
      utterance.volume = 1;
      utterance.onstart = () => {
        isSpeaking = true;
        if (statusText) statusText.textContent = 'SPEAKING';
      };
      const done = () => {
        isSpeaking = false;
        if (statusText) statusText.textContent = 'TRANSLATED';
      };
      utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);
    } catch {
      isSpeaking = false;
    }
  }

  function syncVoiceButton() {
    if (!voiceToggle) return;
    voiceToggle.setAttribute('aria-pressed', String(voiceEnabled));
    voiceToggle.classList.toggle('is-muted', !voiceEnabled);
    voiceToggle.innerHTML = voiceEnabled
      ? '<span aria-hidden="true">🔊</span><span>VOICE ON</span>'
      : '<span aria-hidden="true">🔇</span><span>MUTED</span>';
  }

  voiceToggle?.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    if (!voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      isSpeaking = false;
      if (statusText) statusText.textContent = 'TRANSLATED';
    }
    syncVoiceButton();
  });

  // --- Spring-damper physics targets ---
  let isActive = false;
  let activeGesture = 'hello';
  let activeAnim = 'wave';
  let animTime = 0;
  let poseAge = 0;

  const wristTarget = [0, -0.12, 0];
  const wristPos = [0, -0.12, 0];
  const wristVel = [0, 0, 0];

  let sequenceQueue = [];
  let sequenceIndex = -1;
  let sequenceTimer = 0;

  // Natural anatomical curl ratios across [MCP, PIP, DIP] joints (negative X bends forward into palm)
  const JOINT_WEIGHTS = [0.92, 1.18, 0.85];

  function applyPose(pose, displayLabel, sublabel, matchedGestureId = null) {
    phraseOutput.textContent = displayLabel;
    if (screenLabel) screenLabel.textContent = sublabel;
    paintLcd(displayLabel, sublabel);

    gestureButtons.forEach((button) => {
      const selected = matchedGestureId !== null && button.dataset.gesture === matchedGestureId;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    activeAnim = pose.anim || 'idle';
    poseAge = 0;

    // 4 main fingers curl naturally around -X into the palm, splay around Z
    for (let f = 0; f < 4; f += 1) {
      const finger = fingers[f];
      const curl = THREE.MathUtils.clamp(pose.fingers[f] ?? 0, 0, 1);
      finger.flexLevel = curl;
      for (let s = 0; s < 3; s += 1) {
        finger.segments[s].userData.targetX = -curl * JOINT_WEIGHTS[s] * 1.02;
      }
      finger.targetSplay = pose.splay?.[f] ?? 0;
    }

    // Thumb curl + tuck across palm
    const thumb = fingers[4];
    const thumbCurl = THREE.MathUtils.clamp(pose.thumb?.[0] ?? 0, 0, 1);
    const thumbTuck = pose.thumb?.[1] ?? 0;
    thumb.flexLevel = thumbCurl;
    thumb.segments[0].userData.targetX = -thumbCurl * 0.65;
    thumb.segments[1].userData.targetX = -thumbCurl * 0.82;
    thumb.segments[2].userData.targetX = -thumbCurl * 0.65;
    thumb.targetSplay = 0.92 - thumbTuck * 1.38;

    const w = pose.wrist || [0, -0.1, 0];
    wristTarget[0] = w[0];
    wristTarget[1] = w[1];
    wristTarget[2] = w[2];
  }

  function selectGesture(name, { speak = true } = {}) {
    const gesture = GESTURES[name];
    if (!gesture) return;
    sequenceQueue = [];
    sequenceIndex = -1;
    sequenceTimer = 0;
    activeGesture = name;
    if (queueHint) queueHint.textContent = '';
    applyPose(gesture, gesture.phrase, 'SIGN LANGUAGE', name);
    if (speak) speakText(gesture.speech || gesture.phrase);
  }

  function playTextInput(rawText) {
    const text = rawText.trim();
    if (!text) return;

    const queue = buildGestureQueue(text);
    if (!queue.length) return;

    speakText(text);
    sequenceQueue = queue;
    sequenceIndex = 0;
    sequenceTimer = 0;

    const first = sequenceQueue[0];
    if (queueHint) {
      queueHint.textContent = sequenceQueue.length > 1
        ? `Playing 1 / ${sequenceQueue.length}: "${first.display}"`
        : `Signed: "${first.display}"`;
    }
    applyPose(first.pose, first.display, first.sublabel, first.gestureId);
  }

  gestureButtons.forEach((button) => {
    button.addEventListener('click', () => selectGesture(button.dataset.gesture, { speak: true }));
  });

  textForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const val = textInput?.value ?? '';
    playTextInput(val);
    textInput?.blur();
  });

  function onKeyDown(event) {
    if (!isActive) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const keyMap = {
      '1': 'hello',
      '2': 'food',
      '3': 'water',
      '4': 'washroom',
      '5': 'thankyou',
      '6': 'please',
      '7': 'yes',
      '8': 'no',
      '9': 'help',
    };
    if (keyMap[event.key]) selectGesture(keyMap[event.key], { speak: true });
  }

  window.addEventListener('keydown', onKeyDown);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.35, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.85;
  controls.minDistance = 4.6;
  controls.maxDistance = 10.2;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 2.25;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.5;

  // Pause auto-rotate briefly while user drags so camera feels silky and cooperative
  let userDragging = false;
  controls.addEventListener('start', () => {
    userDragging = true;
    controls.autoRotate = false;
  });
  controls.addEventListener('end', () => {
    userDragging = false;
  });

  // Double-click scene to smoothly reset camera framing
  const _homeCamera = new THREE.Vector3(3.4, 2.25, 6.85);
  let recentering = false;
  renderer.domElement.addEventListener('dblclick', () => {
    recentering = true;
    controls.autoRotate = true;
  });

  function resizeRenderer() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  const resizeObserver = new ResizeObserver(resizeRenderer);
  resizeObserver.observe(container);
  resizeRenderer();
  syncVoiceButton();
  selectGesture(activeGesture, { speak: false });

  function stepSpring(pos, vel, target, stiffness, damping, dt) {
    const force = (target - pos) * stiffness;
    const nextVel = (vel + force * dt) * Math.exp(-damping * dt);
    return [pos + nextVel * dt, nextVel];
  }

  const clock = new THREE.Clock();

  function animate() {
    const delta = Math.min(clock.getDelta(), 0.04);
    animTime += delta;
    poseAge += delta;

    // Advance text-to-gesture queue smoothly
    if (sequenceQueue.length > 0 && sequenceIndex >= 0) {
      const step = sequenceQueue[sequenceIndex];
      sequenceTimer += delta;
      if (sequenceTimer >= step.duration) {
        sequenceTimer = 0;
        sequenceIndex += 1;
        if (sequenceIndex < sequenceQueue.length) {
          const nextStep = sequenceQueue[sequenceIndex];
          if (queueHint) {
            queueHint.textContent = `Playing ${sequenceIndex + 1} / ${sequenceQueue.length}: "${nextStep.display}"`;
          }
          applyPose(nextStep.pose, nextStep.display, nextStep.sublabel, nextStep.gestureId);
        } else {
          if (queueHint) queueHint.textContent = `Completed ${sequenceQueue.length} sign${sequenceQueue.length === 1 ? '' : 's'}.`;
          sequenceQueue = [];
          sequenceIndex = -1;
        }
      }
    }

    // Gesture-specific living wrist motion offsets
    let animX = 0;
    let animY = 0;
    let animZ = 0;
    let animPosX = 0;
    let animPosY = Math.sin(animTime * 1.55) * 0.045;
    let animPosZ = 0;

    if (activeAnim === 'wave') {
      animZ = Math.sin(animTime * 4.4) * 0.22;
      animY = Math.sin(animTime * 2.2) * 0.06;
    } else if (activeAnim === 'nod') {
      animX = Math.sin(animTime * 5.2) * 0.22;
    } else if (activeAnim === 'shake') {
      animY = Math.sin(animTime * 6.4) * 0.22;
      animZ = Math.sin(animTime * 6.4) * 0.08;
    } else if (activeAnim === 'circle') {
      animPosX = Math.cos(animTime * 3.2) * 0.09;
      animPosY += Math.sin(animTime * 3.2) * 0.09;
      animZ = Math.sin(animTime * 3.2) * 0.07;
    } else if (activeAnim === 'bounce') {
      animPosY += Math.abs(Math.sin(animTime * 3.6)) * 0.08;
      animX = Math.sin(animTime * 3.6) * 0.08;
    } else if (activeAnim === 'tilt') {
      animZ = Math.sin(animTime * 2.8) * 0.14 - 0.08;
      animX = Math.sin(animTime * 2.8) * 0.08;
    } else if (activeAnim === 'lift') {
      animPosY += Math.sin(animTime * 3.1) * 0.09;
    } else if (activeAnim === 'bow') {
      animX = Math.sin(animTime * 2.6) * 0.14;
      animPosZ = Math.sin(animTime * 2.6) * 0.06;
    } else if (activeAnim === 'push') {
      animPosZ = Math.sin(animTime * 2.8) * 0.08;
    } else if (activeAnim === 'rock') {
      animZ = Math.sin(animTime * 3.4) * 0.16;
    }

    // Smooth wrist spring-damper physics
    for (let axis = 0; axis < 3; axis += 1) {
      const offset = axis === 0 ? animX : axis === 1 ? animY : animZ;
      [wristPos[axis], wristVel[axis]] = stepSpring(
        wristPos[axis],
        wristVel[axis],
        wristTarget[axis] + offset,
        52,
        10.5,
        delta,
      );
    }
    wristPivot.rotation.set(wristPos[0], wristPos[1], wristPos[2]);
    wristPivot.position.x = THREE.MathUtils.damp(wristPivot.position.x, animPosX, 6, delta);
    wristPivot.position.y = THREE.MathUtils.damp(wristPivot.position.y, -0.3 + animPosY, 6, delta);
    wristPivot.position.z = THREE.MathUtils.damp(wristPivot.position.z, animPosZ, 6, delta);

    // Subtle organic staggered finger spring-damper curl + live flex sensor glow
    for (let f = 0; f < fingers.length; f += 1) {
      const finger = fingers[f];
      const stiffness = 92 - f * 5.5;
      const damping = 13.5 - f * 0.4;
      const idleMicro = Math.sin(animTime * 1.9 + f * 0.7) * 0.025;

      for (let s = 0; s < finger.segments.length; s += 1) {
        const seg = finger.segments[s];
        const targetX = seg.userData.targetX + (s === 0 ? idleMicro : idleMicro * 0.5);
        const [p, v] = stepSpring(seg.userData.springPos, seg.userData.springVel, targetX, stiffness, damping, delta);
        seg.userData.springPos = p;
        seg.userData.springVel = v;
        seg.rotation.x = p;
      }

      const [sp, sv] = stepSpring(finger.splayPos, finger.splayVel, finger.targetSplay, 65, 11.5, delta);
      finger.splayPos = sp;
      finger.splayVel = sv;
      finger.root.rotation.z = sp;

      const targetEmissive = finger.flexLevel * 0.55;
      finger.sensorMat.emissiveIntensity = THREE.MathUtils.damp(
        finger.sensorMat.emissiveIntensity,
        targetEmissive,
        7,
        delta,
      );
    }

    // Subtle Arduino Nano LED blink / speaking pulse
    boardLedMat.color.setHex(
      isSpeaking
        ? (Math.sin(animTime * 18) > 0 ? 0xffb36b : 0x7ef2b8)
        : (Math.sin(animTime * 4.5) > 0.3 ? 0x7ef2b8 : 0x2c6b4d),
    );

    if (recentering && !userDragging) {
      camera.position.lerp(_homeCamera, 1 - Math.exp(-5.5 * delta));
      if (camera.position.distanceTo(_homeCamera) < 0.04) {
        recentering = false;
      }
    }

    controls.update(delta);
    renderer.render(scene, camera);
  }

  return {
    activate() {
      if (isActive) return;
      isActive = true;
      resizeRenderer();
      clock.getDelta();
      renderer.setAnimationLoop(animate);
    },
    deactivate() {
      isActive = false;
      renderer.setAnimationLoop(null);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    },
    resize: resizeRenderer,
    dispose() {
      this.deactivate();
      window.removeEventListener('keydown', onKeyDown);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', pickVoice);
      }
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
