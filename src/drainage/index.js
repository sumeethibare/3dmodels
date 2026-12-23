import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createEnvironment } from './environment.js';
import { createRobot } from './robot.js';
import { createSewerSimulation } from './sewerSimulation.js';

export function createDrainageView(root) {
  const mount = root.querySelector('#scene');
  const loadingScreen = root.querySelector('#loading-screen');
  const controlPanel = root.querySelector('.control-panel');
  const sceneHint = root.querySelector('.scene-hint');
  const environment = createEnvironment();
  const scene = environment.scene;

  const initialWidth = mount.clientWidth || window.innerWidth;
  const initialHeight = mount.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(42, initialWidth / initialHeight, 0.1, 120);
  camera.position.set(-4.2, 1.85, 1.9);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(initialWidth, initialHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  mount.appendChild(renderer.domElement);

  const orbitControls = new OrbitControls(camera, renderer.domElement);
  orbitControls.target.set(0, 0.75, 0);
  orbitControls.enableDamping = true;
  orbitControls.dampingFactor = 0.065;
  orbitControls.rotateSpeed = 0.78;
  orbitControls.zoomSpeed = 0.9;
  orbitControls.enablePan = true;
  orbitControls.enableZoom = true;
  orbitControls.minDistance = 1.4;
  orbitControls.maxDistance = 16;
  orbitControls.maxPolarAngle = Math.PI * 0.49;
  orbitControls.enabled = false;

  const robot = createRobot(scene);
  const simulation = createSewerSimulation(scene, robot);

  let isActive = false;
  let rafId = null;
  let hasRendered = false;
  let augerRunning = false;
  let jetRunning = false;
  let autoClean = false;
  let lightsEnabled = true;
  let nightVision = false;
  let cameraMode = 'chase';
  let manualThrottle = 0;
  let hudTimer = 0;
  let camShakeTime = 0;

  const pressedKeys = new Set();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const _followTarget = new THREE.Vector3();
  const _smoothedLookAt = new THREE.Vector3(0.55, 0.82, 0);
  const _desiredCameraPos = new THREE.Vector3();
  const _cameraOffset = new THREE.Vector3();
  const _cameraForward = new THREE.Vector3();
  const _targetQuaternion = new THREE.Quaternion();
  const _turretLocal = new THREE.Vector3(0.19, 0, 0);
  const _turretPos = new THREE.Vector3();
  const _turretLook = new THREE.Vector3();
  const _orbitGoal = new THREE.Vector3();

  let lastHudCache = {
    progress: '',
    distance: '',
    tether: '',
    amps: '',
    rpm: '',
    h2s: '',
    methane: '',
  };

  function setToggle(button, enabled) {
    button.setAttribute('aria-pressed', String(enabled));
    button.classList.toggle('is-on', enabled);
    button.querySelector('.toggle-text').textContent = enabled ? 'ON' : 'OFF';
  }

  const augerToggle = root.querySelector('#auger-toggle');
  const jetToggle = root.querySelector('#jet-toggle');
  const autoToggle = root.querySelector('#auto-toggle');
  const lightsToggle = root.querySelector('#lights-toggle');
  const nightVisionToggle = root.querySelector('#night-vision-toggle');

  function syncControls() {
    setToggle(augerToggle, augerRunning || autoClean);
    setToggle(jetToggle, jetRunning || autoClean);
    setToggle(autoToggle, autoClean);
    setToggle(lightsToggle, lightsEnabled);
    setToggle(nightVisionToggle, nightVision);
  }

  augerToggle.addEventListener('click', () => {
    augerRunning = !augerRunning;
    syncControls();
  });
  jetToggle.addEventListener('click', () => {
    jetRunning = !jetRunning;
    syncControls();
  });
  autoToggle.addEventListener('click', () => {
    autoClean = !autoClean;
    syncControls();
  });
  lightsToggle.addEventListener('click', () => {
    lightsEnabled = !lightsEnabled;
    robot.setLights(lightsEnabled);
    syncControls();
  });
  nightVisionToggle.addEventListener('click', () => {
    nightVision = !nightVision;
    renderer.domElement.classList.toggle('night-vision', nightVision);
    syncControls();
  });

  const mastInput = root.querySelector('#mast-height');
  const mastOutput = root.querySelector('#mast-output');
  mastInput.addEventListener('input', () => {
    const value = Number(mastInput.value);
    robot.setMast(value / 100);
    mastOutput.value = `${value}%`;
  });

  const panInput = root.querySelector('#camera-pan');
  const panOutput = root.querySelector('#pan-output');
  panInput.addEventListener('input', () => {
    const value = Number(panInput.value);
    robot.setCameraPan(value);
    panOutput.value = `${value}°`;
  });

  const tiltInput = root.querySelector('#camera-tilt');
  const tiltOutput = root.querySelector('#tilt-output');
  tiltInput.addEventListener('input', () => {
    const value = Number(tiltInput.value);
    robot.setCameraTilt(value);
    tiltOutput.value = `${value}°`;
  });

  function setCameraMode(mode) {
    cameraMode = mode;
    orbitControls.enabled = mode === 'orbit';
    root.querySelectorAll('[data-camera-mode]').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.cameraMode === mode);
    });
    if (mode === 'orbit') {
      _orbitGoal.copy(robot.robot.position);
      _orbitGoal.y += 0.72;
      orbitControls.target.copy(_orbitGoal);
    }
    sceneHint.innerHTML = mode === 'orbit'
      ? '<span class="mouse-icon" aria-hidden="true"></span> ORBIT CAMERA <b>·</b> DOUBLE-CLICK TO RECENTER'
      : mode === 'turret'
        ? '<span class="mouse-icon" aria-hidden="true"></span> PAN &amp; TILT CAMERA FROM CONSOLE'
        : '<span class="mouse-icon" aria-hidden="true"></span> PIPE CHASE CAMERA <b>·</b> PRESS 3 FOR ORBIT';
  }

  root.querySelectorAll('[data-camera-mode]').forEach((button) => {
    button.addEventListener('click', () => setCameraMode(button.dataset.cameraMode));
  });

  // Double-click canvas in Free Orbit to smoothly re-center on robot
  renderer.domElement.addEventListener('dblclick', () => {
    if (cameraMode === 'orbit') {
      _orbitGoal.copy(robot.robot.position);
      _orbitGoal.y += 0.72;
      orbitControls.target.lerp(_orbitGoal, 0.85);
    }
  });

  const driveButtons = [
    { button: root.querySelector('#reverse-button'), direction: -1 },
    { button: root.querySelector('#forward-button'), direction: 1 },
  ];

  function stopDrive() {
    manualThrottle = 0;
    for (const { button } of driveButtons) button.classList.remove('is-active');
  }

  for (const { button, direction } of driveButtons) {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      manualThrottle = direction;
      button.classList.add('is-active');
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointerup', stopDrive);
    button.addEventListener('pointercancel', stopDrive);
    button.addEventListener('lostpointercapture', stopDrive);
  }

  root.querySelector('#stop-button').addEventListener('click', () => {
    stopDrive();
    pressedKeys.clear();
    autoClean = false;
    syncControls();
  });

  function isTextControl(target) {
    return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
  }

  function onKeyDown(event) {
    if (!isActive) return;
    const key = event.key.toLowerCase();
    if (isTextControl(event.target)) return;
    if (event.target instanceof HTMLButtonElement && (key === ' ' || key === 'enter')) return;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    if (key === ' ') {
      augerRunning = !augerRunning;
      syncControls();
    } else if (key === 'j') {
      jetRunning = !jetRunning;
      syncControls();
    } else if (key === '1') {
      setCameraMode('chase');
    } else if (key === '2') {
      setCameraMode('turret');
    } else if (key === '3') {
      setCameraMode('orbit');
    } else {
      pressedKeys.add(key);
    }
  }

  function onKeyUp(event) {
    pressedKeys.delete(event.key.toLowerCase());
  }

  function onBlur() {
    pressedKeys.clear();
    stopDrive();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  function getKeyboardInput() {
    const forward = pressedKeys.has('w') || pressedKeys.has('arrowup');
    const reverse = pressedKeys.has('s') || pressedKeys.has('arrowdown');
    const left = pressedKeys.has('a') || pressedKeys.has('arrowleft');
    const right = pressedKeys.has('d') || pressedKeys.has('arrowright');
    return {
      throttle: (forward ? 1 : 0) - (reverse ? 1 : 0) || manualThrottle,
      steering: (right ? 1 : 0) - (left ? 1 : 0),
    };
  }

  function updateCamera(delta) {
    camShakeTime += delta;
    const speedFactor = Math.min(1, Math.abs(robot.drive.speed) / 1.15);
    const loadShake = (robot.telemetry.load * 0.018 + robot.drive.wallImpact * 0.045)
      * (cameraMode === 'turret' ? 1.35 : 0.7);
    const shakeX = loadShake > 0.0005 ? Math.sin(camShakeTime * 57) * loadShake : 0;
    const shakeY = loadShake > 0.0005 ? Math.cos(camShakeTime * 71) * loadShake * 0.75 : 0;

    // Subtle dynamic FOV kick based on velocity and jetting
    const targetFov = cameraMode === 'turret'
      ? 52 + (jetRunning || autoClean ? 1.5 : 0)
      : 42 + speedFactor * 2.6 + (jetRunning || autoClean ? 0.8 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5.5, delta);
      camera.updateProjectionMatrix();
    }

    if (cameraMode === 'orbit') {
      // Gently track robot translation only if robot is moving so user orbit never fights
      if (Math.abs(robot.drive.speed) > 0.02) {
        _orbitGoal.copy(robot.robot.position);
        _orbitGoal.y += 0.72;
        orbitControls.target.lerp(_orbitGoal, 1 - Math.exp(-2.2 * delta));
      }
      orbitControls.update();
      return;
    }

    if (cameraMode === 'turret') {
      const cameraHead = robot.mast.camera.tilt;
      cameraHead.updateWorldMatrix(true, false);
      _targetQuaternion.setFromRotationMatrix(cameraHead.matrixWorld);
      _cameraForward.set(1, 0, 0).applyQuaternion(_targetQuaternion).normalize();
      _turretPos.copy(_turretLocal);
      cameraHead.localToWorld(_turretPos);
      _turretPos.y += shakeY;
      _turretPos.z += shakeX;
      camera.position.lerp(_turretPos, 1 - Math.exp(-16 * delta));
      _turretLook.copy(_turretPos).add(_cameraForward);
      _smoothedLookAt.lerp(_turretLook, 1 - Math.exp(-18 * delta));
      camera.up.copy(worldUp);
      camera.lookAt(_smoothedLookAt);
      return;
    }

    // Spring-damped cinematic chase camera with steering lead
    const yawLead = robot.robot.rotation.y - robot.drive.steering * 0.08 * speedFactor;
    _cameraOffset.set(-4.65 - speedFactor * 0.35, 1.26, 1.62).applyAxisAngle(worldUp, yawLead);
    _desiredCameraPos.copy(robot.robot.position).add(_cameraOffset);
    _desiredCameraPos.y = Math.max(0.45, _desiredCameraPos.y + shakeY);
    _desiredCameraPos.z = THREE.MathUtils.clamp(_desiredCameraPos.z + shakeX, -1.65, 1.65);

    const posAlpha = 1 - Math.exp(-5.4 * delta);
    camera.position.lerp(_desiredCameraPos, posAlpha);

    _followTarget.set(0.65 + speedFactor * 0.28, 0.8 + robot.drive.pitch * 0.6, 0)
      .applyAxisAngle(worldUp, robot.robot.rotation.y)
      .add(robot.robot.position);
    const lookAlpha = 1 - Math.exp(-7.5 * delta);
    _smoothedLookAt.lerp(_followTarget, lookAlpha);

    camera.up.copy(worldUp);
    camera.lookAt(_smoothedLookAt);
  }

  const hud = {
    progress: root.querySelector('#progress-value'),
    progressBar: root.querySelector('#progress-bar'),
    distance: root.querySelector('#distance-value'),
    tether: root.querySelector('#tether-value'),
    amps: root.querySelector('#amps-value'),
    rpm: root.querySelector('#rpm-value'),
    h2s: root.querySelector('#h2s-value'),
    methane: root.querySelector('#methane-value'),
  };

  function updateHud() {
    const metrics = simulation.getMetrics();
    const progressText = `${Math.round(metrics.progress)}%`;
    if (progressText !== lastHudCache.progress) {
      lastHudCache.progress = progressText;
      hud.progress.textContent = progressText;
      hud.progressBar.style.width = `${metrics.progress}%`;
    }
    const distanceText = metrics.distance.toFixed(1);
    if (distanceText !== lastHudCache.distance) {
      lastHudCache.distance = distanceText;
      hud.distance.innerHTML = `${distanceText} <small>m</small>`;
    }
    const tetherText = metrics.tetherLength.toFixed(1);
    if (tetherText !== lastHudCache.tether) {
      lastHudCache.tether = tetherText;
      hud.tether.innerHTML = `${tetherText} <small>m</small>`;
    }
    const ampsText = robot.telemetry.current.toFixed(1);
    if (ampsText !== lastHudCache.amps) {
      lastHudCache.amps = ampsText;
      hud.amps.innerHTML = `${ampsText} <small>A</small>`;
    }
    const rpmText = String(robot.telemetry.rpm);
    if (rpmText !== lastHudCache.rpm) {
      lastHudCache.rpm = rpmText;
      hud.rpm.innerHTML = `${rpmText} <small>RPM</small>`;
    }
    const h2sText = metrics.h2s.toFixed(1);
    if (h2sText !== lastHudCache.h2s) {
      lastHudCache.h2s = h2sText;
      hud.h2s.innerHTML = `${h2sText} <small>ppm</small>`;
    }
    const methaneText = metrics.methane.toFixed(1);
    if (methaneText !== lastHudCache.methane) {
      lastHudCache.methane = methaneText;
      hud.methane.innerHTML = `${methaneText} <small>% LEL</small>`;
    }
  }

  function resetSimulation() {
    simulation.reset();
    augerRunning = false;
    jetRunning = false;
    autoClean = false;
    manualThrottle = 0;
    pressedKeys.clear();
    robot.setMast(0.55);
    robot.setCameraPan(0);
    robot.setCameraTilt(0);
    robot.setLights(true);
    lightsEnabled = true;
    mastInput.value = '55';
    mastOutput.value = '55%';
    panInput.value = '0';
    panOutput.value = '0°';
    tiltInput.value = '0';
    tiltOutput.value = '0°';
    nightVision = false;
    renderer.domElement.classList.remove('night-vision');
    syncControls();
    setCameraMode('chase');
    controlPanel.scrollTop = 0;
    lastHudCache = { progress: '', distance: '', tether: '', amps: '', rpm: '', h2s: '', methane: '' };
    updateHud();
  }

  root.querySelector('#reset-button').addEventListener('click', resetSimulation);

  const clock = new THREE.Clock();

  function animate() {
    if (!isActive) return;
    rafId = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.04);
    let input = getKeyboardInput();
    if (autoClean) {
      input = simulation.getAutopilotInput();
      if (input.complete) {
        autoClean = false;
        syncControls();
      }
    }
    robot.setDrive(input.throttle, input.steering);
    const activeAuger = augerRunning || autoClean;
    const activeJet = jetRunning || autoClean;
    robot.update(delta, activeAuger, simulation.getLoad());
    simulation.update(delta, { augerRunning: activeAuger, jetRunning: activeJet });
    environment.update(delta);
    updateCamera(delta);
    renderer.render(scene, camera);

    hudTimer += delta;
    if (hudTimer >= 0.1) {
      hudTimer = 0;
      updateHud();
    }
    if (!hasRendered) {
      hasRendered = true;
      loadingScreen.classList.add('is-hidden');
    }
  }

  function resize() {
    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  window.addEventListener('resize', resize);

  setCameraMode('chase');
  syncControls();
  updateHud();

  return {
    activate() {
      if (isActive) return;
      isActive = true;
      resize();
      clock.getDelta();
      animate();
    },
    deactivate() {
      isActive = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      pressedKeys.clear();
      stopDrive();
    },
    resize,
    dispose() {
      this.deactivate();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', resize);
      orbitControls.dispose();
      renderer.dispose();
    },
  };
}
