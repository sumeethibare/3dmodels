import * as THREE from 'three';

function createConcreteTextures() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorContext = colorCanvas.getContext('2d');
  const image = colorContext.createImageData(size, size);
  let seed = 41;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < image.data.length; i += 4) {
    const noise = Math.floor(random() * 45);
    image.data[i] = 68 + noise;
    image.data[i + 1] = 74 + noise;
    image.data[i + 2] = 69 + noise;
    image.data[i + 3] = 255;
  }
  colorContext.putImageData(image, 0, 0);
  for (let i = 0; i < 80; i += 1) {
    colorContext.beginPath();
    colorContext.ellipse(
      random() * size,
      random() * size,
      4 + random() * 20,
      3 + random() * 15,
      random() * Math.PI,
      0,
      Math.PI * 2,
    );
    colorContext.fillStyle = `rgba(${24 + random() * 22}, ${27 + random() * 20}, ${25 + random() * 18}, ${0.08 + random() * 0.18})`;
    colorContext.fill();
  }

  const texture = new THREE.CanvasTexture(colorCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(28, 4);
  texture.anisotropy = 4;

  const bump = new THREE.CanvasTexture(colorCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.copy(texture.repeat);
  bump.anisotropy = 4;
  return { texture, bump };
}

function addManholeShaft(scene, x, materials) {
  const shaft = new THREE.Group();
  shaft.position.x = x;
  scene.add(shaft);

  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.72, 4, 24, 1, true),
    materials.concrete,
  );
  wall.position.set(0, 5.35, 0);
  wall.receiveShadow = true;
  shaft.add(wall);

  const opening = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 32),
    new THREE.MeshBasicMaterial({ color: 0x111816, side: THREE.DoubleSide }),
  );
  opening.position.y = 3.33;
  opening.rotation.x = -Math.PI / 2;
  shaft.add(opening);

  const openingRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.69, 0.035, 8, 36),
    materials.rim,
  );
  openingRim.position.y = 3.34;
  openingRim.rotation.x = Math.PI / 2;
  shaft.add(openingRim);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.055, 8, 40),
    materials.rim,
  );
  rim.position.y = 7.36;
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  shaft.add(rim);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.68, 3.2, 24, 1, true),
    materials.beam,
  );
  beam.position.y = 1.73;
  shaft.add(beam);

  const openingLight = new THREE.SpotLight(0xffe6c6, 48, 12, Math.PI / 5, 0.7, 1.1);
  openingLight.position.set(0, 7.1, 0);
  openingLight.target.position.set(0, 0.1, 0);
  openingLight.castShadow = false;
  shaft.add(openingLight, openingLight.target);

  const bounce = new THREE.PointLight(0x9dcbbd, 6, 5, 2);
  bounce.position.set(0, 2.8, 0);
  shaft.add(bounce);
}

export function createEnvironment() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x151b1c);
  scene.fog = new THREE.FogExp2(0x151b1c, 0.018);

  const ambient = new THREE.HemisphereLight(0xb9c7c1, 0x343936, 1.55);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffe1c1, 3.2);
  keyLight.position.set(3.5, 6, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.00025;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x9ab8c5, 1.25);
  fillLight.position.set(-4, 3, -3);
  scene.add(fillLight);

  const { texture, bump } = createConcreteTextures();
  const concrete = new THREE.MeshPhysicalMaterial({
    color: 0x8c9188,
    map: texture,
    bumpMap: bump,
    bumpScale: 0.11,
    roughness: 0.78,
    metalness: 0.03,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
    side: THREE.BackSide,
  });
  const tunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 2.1, 42, 64, 8, true),
    concrete,
  );
  tunnel.rotation.z = Math.PI / 2;
  tunnel.position.y = 1.25;
  tunnel.receiveShadow = true;
  scene.add(tunnel);

  const seamMaterial = new THREE.MeshStandardMaterial({
    color: 0x69716b,
    map: texture,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.BackSide,
  });
  for (let x = -20; x <= 20; x += 4) {
    const seam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.075, 2.075, 0.045, 64, 1, true),
      seamMaterial,
    );
    seam.rotation.z = Math.PI / 2;
    seam.position.set(x, 1.25, 0);
    seam.receiveShadow = true;
    scene.add(seam);
  }

  const shaftMaterials = {
    concrete,
    rim: new THREE.MeshStandardMaterial({ color: 0x788079, metalness: 0.15, roughness: 0.58 }),
    beam: new THREE.MeshBasicMaterial({
      color: 0xc6e3c9,
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
  for (const x of [-10, 2, 14]) addManholeShaft(scene, x, shaftMaterials);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: 0x323837, roughness: 0.94, metalness: 0.02 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(80, 160, 0x67716c, 0x424a47);
  grid.position.y = 0.004;
  grid.material.transparent = true;
  grid.material.opacity = 0.035;
  scene.add(grid);

  const waterMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(p.x * 3.2 + uTime * 2.1 + sin(p.y * 8.0 - uTime) * 0.55)
          + sin(p.x * 7.4 - uTime * 1.6 + p.y * 13.0) * 0.32;
        p.z += wave * 0.009;
        vWave = wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        float ripple = pow(max(0.0, sin(vUv.x * 210.0 + uTime * 4.0
          + sin(vUv.y * 42.0 + uTime) * 1.2)), 18.0);
        float flow = 0.5 + 0.5 * sin(vUv.x * 35.0 - uTime * 1.8 + vUv.y * 8.0);
        vec3 murk = mix(vec3(0.018, 0.035, 0.029), vec3(0.07, 0.07, 0.042), flow * 0.55);
        vec3 color = murk + vec3(0.026, 0.03, 0.022) * ripple + vec3(0.009) * vWave;
        gl_FragColor = vec4(color, 0.94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(48, 1.5, 96, 6), waterMaterial);
  water.rotation.x = -Math.PI / 2;
  water.position.set(3, 0.024, 0);
  water.renderOrder = 1;
  water.receiveShadow = true;
  scene.add(water);

  return {
    scene,
    update(delta) {
      waterMaterial.uniforms.uTime.value += delta;
    },
  };
}
