import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type StageLightingPreset = 'festive' | 'spotlight' | 'comedy';

interface TheaterStage3DProps {
  curtainsOpen: boolean;
  penguinDancing: boolean;
  snowEnabled: boolean;
  lightingPreset: StageLightingPreset;
  beatPulse: number;
}

// Reusable math helpers outside render loop (zero GC)
const _dummy = new THREE.Object3D();
const _targetColor = new THREE.Color();

function createWoodStageTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(0, 0, 512, 512);

    const plankCount = 8;
    const plankH = 512 / plankCount;
    for (let i = 0; i < plankCount; i += 1) {
      const y = i * plankH;
      const shade = 48 + (i % 3) * 10;
      ctx.fillStyle = `rgb(${shade + 18}, ${shade - 4}, ${shade - 22})`;
      ctx.fillRect(0, y, 512, plankH - 2);

      // Subtle wood grain streaks
      ctx.strokeStyle = 'rgba(20, 10, 5, 0.22)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 6; g += 1) {
        const gy = y + 6 + g * 9;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(160, gy + ((i + g) % 2 === 0 ? 3 : -3), 340, gy - 2, 512, gy);
        ctx.stroke();
      }

      // Plank seam
      ctx.fillStyle = 'rgba(12, 6, 3, 0.65)';
      ctx.fillRect(0, y + plankH - 2, 512, 2);

      // Vertical butt joint
      const jointX = ((i * 173 + 90) % 440) + 36;
      ctx.fillRect(jointX, y, 2, plankH);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarGeometry(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
}

interface PenguinRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftFlipper: THREE.Object3D;
  rightFlipper: THREE.Object3D;
  phaseOffset: number;
  baseY: number;
  baseRotY: number;
}

function buildDancingPenguin(shadowTex: THREE.CanvasTexture, phaseOffset: number, baseRotY: number): PenguinRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const navyMat = new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.55, metalness: 0.05 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.72, metalness: 0.0 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf08c24, roughness: 0.35, metalness: 0.08 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.12, metalness: 0.2 });
  const redHatMat = new THREE.MeshStandardMaterial({ color: 0xb82433, roughness: 0.78, metalness: 0.0 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.9, metalness: 0.0 });

  // Soft contact shadow directly on stage floor
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Feet (grounded at y=0)
  const footGeo = new THREE.BoxGeometry(0.24, 0.08, 0.36);
  const footL = new THREE.Mesh(footGeo, orangeMat);
  footL.position.set(-0.18, 0.04, 0.14);
  footL.rotation.y = 0.25;
  footL.castShadow = true;
  const footR = new THREE.Mesh(footGeo, orangeMat);
  footR.position.set(0.18, 0.04, 0.14);
  footR.rotation.y = -0.25;
  footR.castShadow = true;
  bodyGroup.add(footL, footR);

  // Main plump torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.56, 8, 18), navyMat);
  torso.position.y = 0.6;
  torso.scale.set(1, 1, 0.92);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // White belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 16), bellyMat);
  belly.position.set(0, 0.55, 0.19);
  belly.scale.set(0.92, 1.25, 0.65);
  bodyGroup.add(belly);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 18), navyMat);
  head.position.set(0, 1.16, 0.03);
  head.castShadow = true;
  bodyGroup.add(head);

  // Glossy eyes + tiny eye highlight
  const eyeGeo = new THREE.SphereGeometry(0.048, 12, 12);
  const glintGeo = new THREE.SphereGeometry(0.016, 8, 8);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.1, 0.1].forEach((xPos) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(xPos, 1.21, 0.26);
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(xPos + 0.015, 1.225, 0.302);
    bodyGroup.add(eye, glint);
  });

  // Beak
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 12), orangeMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 1.11, 0.34);
  beak.castShadow = true;
  bodyGroup.add(beak);

  // Festive Santa hat!
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0.03, 1.38, 0.01);
  hatGroup.rotation.z = -0.18;
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 10, 20), trimMat);
  brim.rotation.x = Math.PI / 2;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.44, 16), redHatMat);
  cone.position.y = 0.21;
  cone.castShadow = true;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), trimMat);
  pom.position.set(0, 0.44, 0);
  hatGroup.add(brim, cone, pom);
  bodyGroup.add(hatGroup);

  // Hinged flippers
  const flipperGeo = new THREE.BoxGeometry(0.11, 0.46, 0.22);
  flipperGeo.translate(0, -0.18, 0);
  const leftFlipper = new THREE.Group();
  leftFlipper.position.set(-0.37, 0.86, 0);
  const leftFlipMesh = new THREE.Mesh(flipperGeo, navyMat);
  leftFlipMesh.rotation.z = 0.35;
  leftFlipMesh.castShadow = true;
  leftFlipper.add(leftFlipMesh);

  const rightFlipper = new THREE.Group();
  rightFlipper.position.set(0.37, 0.86, 0);
  const rightFlipMesh = new THREE.Mesh(flipperGeo, navyMat);
  rightFlipMesh.rotation.z = -0.35;
  rightFlipMesh.castShadow = true;
  rightFlipper.add(rightFlipMesh);

  bodyGroup.add(leftFlipper, rightFlipper);

  // Tiny festive scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 20), redHatMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.96, 0.03);
  bodyGroup.add(scarf);

  root.rotation.y = baseRotY;

  return {
    root,
    bodyGroup,
    leftFlipper,
    rightFlipper,
    phaseOffset,
    baseY: 0,
    baseRotY,
  };
}

function buildChristmasTree(shadowTex: THREE.CanvasTexture): { group: THREE.Group; star: THREE.Mesh; bulbs: THREE.Mesh[] } {
  const group = new THREE.Group();
  const bulbs: THREE.Mesh[] = [];

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.3, 0.9, 12),
    new THREE.MeshStandardMaterial({ color: 0x4e301d, roughness: 0.92, metalness: 0.0 }),
  );
  trunk.position.y = 0.45;
  trunk.castShadow = true;
  group.add(trunk);

  // Layered pine cones with subtle roughness variation
  const tiers = [
    { y: 1.55, r: 1.55, h: 1.7, color: 0x164a36 },
    { y: 2.65, r: 1.22, h: 1.55, color: 0x1b5a42 },
    { y: 3.6, r: 0.9, h: 1.35, color: 0x216b4f },
    { y: 4.4, r: 0.56, h: 1.05, color: 0x287c5c },
  ];

  const goldOrnamentMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3b149,
    metalness: 0.9,
    roughness: 0.16,
    clearcoat: 0.8,
  });
  const redOrnamentMat = new THREE.MeshPhysicalMaterial({
    color: 0xc22a38,
    metalness: 0.72,
    roughness: 0.2,
    clearcoat: 0.9,
  });
  const ornamentGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const bulbGeo = new THREE.SphereGeometry(0.06, 10, 10);

  tiers.forEach((t, ti) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(t.r, t.h, 16),
      new THREE.MeshStandardMaterial({ color: t.color, roughness: 0.86, metalness: 0.02 }),
    );
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    // Ring of glossy ornaments & warm bulbs
    const count = 8 - ti;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + ti * 0.5;
      const rad = t.r * 0.72;
      const oy = t.y - t.h * 0.3;

      const orn = new THREE.Mesh(ornamentGeo, (i + ti) % 2 === 0 ? goldOrnamentMat : redOrnamentMat);
      orn.position.set(Math.cos(angle) * rad, oy, Math.sin(angle) * rad);
      group.add(orn);

      const bulbAngle = angle + Math.PI / count;
      const bulbMat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xffe699 : 0xff9b7a,
        emissive: i % 2 === 0 ? 0xffc84d : 0xff5e4d,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(Math.cos(bulbAngle) * (rad * 0.96), oy + 0.22, Math.sin(bulbAngle) * (rad * 0.96));
      group.add(bulb);
      bulbs.push(bulb);
    }
  });

  // Star topper
  const starGeo = createStarGeometry(0.42, 0.18, 0.1);
  starGeo.center();
  const star = new THREE.Mesh(
    starGeo,
    new THREE.MeshPhysicalMaterial({
      color: 0xffd76a,
      emissive: 0xd99b26,
      emissiveIntensity: 0.65,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 1.0,
    }),
  );
  star.position.y = 5.15;
  group.add(star);

  return { group, star, bulbs };
}

function buildGiftBox(width: number, height: number, depth: number, boxColor: number, ribbonColor: number): THREE.Group {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.55, metalness: 0.08 });
  const ribMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.25, metalness: 0.78 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), boxMat);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(width * 1.06, height * 0.22, depth * 1.06), boxMat);
  lid.position.y = height * 0.96;
  lid.castShadow = true;
  g.add(lid);

  // Cross ribbons
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(width * 0.18, height * 1.08, depth * 1.09), ribMat);
  r1.position.y = height * 0.54;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(width * 1.09, height * 1.08, depth * 0.18), ribMat);
  r2.position.y = height * 0.54;
  g.add(r1, r2);

  // Bow loops
  const bowGeo = new THREE.TorusGeometry(width * 0.14, width * 0.035, 8, 16);
  const bowL = new THREE.Mesh(bowGeo, ribMat);
  bowL.position.set(-width * 0.13, height * 1.15, 0);
  bowL.rotation.set(0.4, 0.3, 0.6);
  const bowR = new THREE.Mesh(bowGeo, ribMat);
  bowR.position.set(width * 0.13, height * 1.15, 0);
  bowR.rotation.set(0.4, -0.3, -0.6);
  g.add(bowL, bowR);

  return g;
}

export function TheaterStage3D({
  curtainsOpen,
  penguinDancing,
  snowEnabled,
  lightingPreset,
  beatPulse,
}: TheaterStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Keep reactive props in refs so React updates never tear down WebGL
  const stateRef = useRef({
    curtainsOpen,
    penguinDancing,
    snowEnabled,
    lightingPreset,
    beatPulse,
  });

  useEffect(() => {
    stateRef.current = {
      curtainsOpen,
      penguinDancing,
      snowEnabled,
      lightingPreset,
      beatPulse,
    };
  }, [curtainsOpen, penguinDancing, snowEnabled, lightingPreset, beatPulse]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0f1a);
    scene.fog = new THREE.FogExp2(0x0c0f1a, 0.036);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      80,
    );
    const computeResponsiveCamZ = (aspect: number) => {
      if (aspect >= 1.25) return 12.2;
      // Pull back smoothly on tablets & portrait phones so full stage fits horizontally
      return Math.min(25, 12.2 + (1.25 - aspect) * 16);
    };
    let baseCamZ = computeResponsiveCamZ(camera.aspect);
    camera.position.set(0, 3.6, baseCamZ);
    camera.lookAt(0, 2.1, 0);

    // Three-point warm/cool theatrical lighting rig
    const hemiLight = new THREE.HemisphereLight(0x88a8e8, 0x2f1e14, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.4);
    keyLight.position.set(5, 11, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const crimsonRim = new THREE.PointLight(0xe63946, 18, 22, 1.5);
    crimsonRim.position.set(-7, 5, -2.5);
    scene.add(crimsonRim);

    const pineRim = new THREE.PointLight(0x36b37e, 16, 22, 1.5);
    pineRim.position.set(7, 5, -2.5);
    scene.add(pineRim);

    const goldSpot = new THREE.PointLight(0xffd066, 24, 24, 1.4);
    goldSpot.position.set(0, 7.2, 4.5);
    scene.add(goldSpot);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const woodTex = createWoodStageTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    // Wooden Theater Stage Platform
    const stageDeck = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.8, 11),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.08 }),
    );
    stageDeck.position.set(0, -0.4, 0);
    stageDeck.receiveShadow = true;
    scene.add(stageDeck);

    // Brass stage lip trim
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9a441,
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.7,
    });
    const stageLip = new THREE.Mesh(new THREE.BoxGeometry(22.1, 0.14, 0.26), brassMat);
    stageLip.position.set(0, -0.02, 5.45);
    scene.add(stageLip);

    // Row of glowing footlights along the front lip
    const footLightGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const footLightMat = new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xffb833,
      emissiveIntensity: 1.9,
      roughness: 0.18,
    });
    for (let i = -5; i <= 5; i += 1) {
      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 10), brassMat);
      hood.position.set(i * 1.4, 0.05, 5.25);
      const bulb = new THREE.Mesh(footLightGeo, footLightMat);
      bulb.position.set(i * 1.4, 0.14, 5.25);
      scene.add(hood, bulb);
    }

    // Distant night theater backdrop wall with subtle arched stars
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 18),
      new THREE.MeshStandardMaterial({ color: 0x101528, roughness: 0.95, metalness: 0.05 }),
    );
    backdrop.position.set(0, 6.2, -5.6);
    scene.add(backdrop);

    // Christmas Trees framing the stage
    const leftTree = buildChristmasTree(shadowTex);
    leftTree.group.position.set(-5.2, 0, -1.6);
    leftTree.group.scale.setScalar(1.08);
    scene.add(leftTree.group);

    const rightTree = buildChristmasTree(shadowTex);
    rightTree.group.position.set(5.2, 0, -1.6);
    rightTree.group.scale.setScalar(0.95);
    scene.add(rightTree.group);

    // Cute 3D Dancing Penguins!
    const penguins: PenguinRig[] = [
      buildDancingPenguin(shadowTex, 0.0, 0.25),
      buildDancingPenguin(shadowTex, Math.PI * 0.66, 0.0),
      buildDancingPenguin(shadowTex, Math.PI * 1.33, -0.25),
    ];
    penguins[0].root.position.set(-2.3, 0, 1.35);
    penguins[1].root.position.set(0.0, 0, 1.9);
    penguins[2].root.position.set(2.3, 0, 1.35);
    penguins.forEach((p) => scene.add(p.root));

    // Wrapped Christmas Gifts resting flush on stage
    const gifts = [
      { pos: [-3.9, 0, 0.8], w: 0.9, h: 0.72, d: 0.9, c: 0xb82433, r: 0xf2c94c, rot: 0.25 },
      { pos: [-4.6, 0, 1.6], w: 0.68, h: 0.52, d: 0.68, c: 0x1e6b4c, r: 0xe63946, rot: -0.3 },
      { pos: [-3.5, 0, -0.2], w: 0.75, h: 0.92, d: 0.75, c: 0xd9a441, r: 0x9e242f, rot: 0.1 },
      { pos: [3.9, 0, 0.8], w: 0.95, h: 0.68, d: 0.85, c: 0x22668d, r: 0xf2c94c, rot: -0.22 },
      { pos: [4.6, 0, 1.55], w: 0.65, h: 0.82, d: 0.65, c: 0xb82433, r: 0xfaf5eb, rot: 0.35 },
      { pos: [3.4, 0, -0.15], w: 0.72, h: 0.55, d: 0.72, c: 0x1e6b4c, r: 0xf2c94c, rot: -0.15 },
    ];
    gifts.forEach((g) => {
      const mesh = buildGiftBox(g.w, g.h, g.d, g.c, g.r);
      mesh.position.set(g.pos[0], g.pos[1], g.pos[2]);
      mesh.rotation.y = g.rot;
      scene.add(mesh);
    });

    // Velvet Crimson Side Curtains (pleated cylinder panels that glide open!)
    const velvetMat = new THREE.MeshStandardMaterial({
      color: 0x7e1824,
      roughness: 0.84,
      metalness: 0.06,
    });
    const buildCurtainPanel = () => {
      const panel = new THREE.Group();
      const pleatCount = 13;
      const pleatGeo = new THREE.CylinderGeometry(0.48, 0.54, 11.2, 12);
      for (let i = 0; i < pleatCount; i += 1) {
        const pleat = new THREE.Mesh(pleatGeo, velvetMat);
        pleat.position.set((i - (pleatCount - 1) / 2) * 0.72, 4.9, (i % 2) * 0.16);
        pleat.scale.set(1, 1, 0.58);
        pleat.castShadow = true;
        panel.add(pleat);
      }
      // Gold horizontal trim tassel band near bottom
      const trim = new THREE.Mesh(new THREE.BoxGeometry(pleatCount * 0.74, 0.18, 0.62), brassMat);
      trim.position.set(0, 0.25, 0.18);
      panel.add(trim);
      return panel;
    };

    const leftCurtain = buildCurtainPanel();
    leftCurtain.position.set(-9.2, 0, 4.2);
    const rightCurtain = buildCurtainPanel();
    rightCurtain.position.set(9.2, 0, 4.2);
    scene.add(leftCurtain, rightCurtain);

    // Top velvet valance header
    const valance = new THREE.Group();
    for (let i = -8; i <= 8; i += 1) {
      const swag = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), velvetMat);
      swag.scale.set(1.05, 0.75, 0.45);
      swag.position.set(i * 1.15, 7.65, 4.65);
      valance.add(swag);
    }
    const valanceTrim = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 0.35), brassMat);
    valanceTrim.position.set(0, 7.02, 4.82);
    valance.add(valanceTrim);
    scene.add(valance);

    // Instanced falling snowflakes / festive gold sparkles
    const snowCount = 220;
    const snowGeo = new THREE.OctahedronGeometry(0.065, 0);
    const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    const snowMesh = new THREE.InstancedMesh(snowGeo, snowMat, snowCount);
    snowMesh.frustumCulled = false;

    const snowData = Array.from({ length: snowCount }, (_, idx) => ({
      x: (Math.random() - 0.5) * 20,
      y: Math.random() * 10.5,
      z: (Math.random() - 0.5) * 11,
      speed: 0.55 + Math.random() * 0.9,
      drift: Math.random() * Math.PI * 2,
      scale: 0.65 + Math.random() * 0.9,
      isGold: idx % 5 === 0,
    }));

    snowData.forEach((s, i) => {
      _targetColor.setHex(s.isGold ? 0xf5c85b : 0xeef5ff);
      snowMesh.setColorAt(i, _targetColor);
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      snowMesh.setMatrixAt(i, _dummy.matrix);
    });
    if (snowMesh.instanceColor) snowMesh.instanceColor.needsUpdate = true;
    snowMesh.instanceMatrix.needsUpdate = true;
    snowMesh.computeBoundingSphere();
    scene.add(snowMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mouse parallax tracking
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      baseCamZ = computeResponsiveCamZ(camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop (paced properly on software WebGL via afterDraw)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let lastBeatSeen = 0;
    let beatKick = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;

      if (s.beatPulse !== lastBeatSeen) {
        lastBeatSeen = s.beatPulse;
        beatKick = 1.0;
      }
      beatKick = THREE.MathUtils.damp(beatKick, 0, 8, dt);

      // Smooth curtains glide open/closed
      const leftTargetX = s.curtainsOpen ? -9.2 : -4.25;
      const rightTargetX = s.curtainsOpen ? 9.2 : 4.25;
      leftCurtain.position.x = THREE.MathUtils.damp(leftCurtain.position.x, leftTargetX, 3.0, dt);
      rightCurtain.position.x = THREE.MathUtils.damp(rightCurtain.position.x, rightTargetX, 3.0, dt);

      // Camera smooth parallax sway + responsive zoom distance
      const camTargetX = prefersReduced ? 0 : pointer.x * (camera.aspect < 0.8 ? 0.45 : 1.1);
      const camTargetY = prefersReduced ? 3.5 : 3.5 - pointer.y * 0.4;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetX, 2.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetY, 2.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, baseCamZ, 3.0, dt);
      camera.lookAt(0, 2.05, 0);

      // Rotate golden star toppers & twinkle fairy bulbs
      leftTree.star.rotation.y = elapsed * 0.85;
      rightTree.star.rotation.y = -elapsed * 0.78;

      leftTree.bulbs.forEach((b, idx) => {
        const mat = b.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 1.0 + 0.9 * Math.abs(Math.sin(elapsed * 2.4 + idx * 0.7));
      });
      rightTree.bulbs.forEach((b, idx) => {
        const mat = b.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 1.0 + 0.9 * Math.abs(Math.sin(elapsed * 2.2 + idx * 0.9 + 1));
      });

      // Dancing penguins synced to beat or gentle groove!
      penguins.forEach((p) => {
        if (s.penguinDancing && !prefersReduced) {
          const w = elapsed * 6.8 + p.phaseOffset;
          p.bodyGroup.rotation.z = Math.sin(w) * 0.22;
          p.bodyGroup.position.y = Math.abs(Math.sin(w)) * 0.28 + beatKick * 0.22;
          p.root.rotation.y = p.baseRotY + Math.sin(w * 0.5) * 0.35;
          p.leftFlipper.rotation.z = -0.35 - Math.abs(Math.sin(w)) * 0.85;
          p.rightFlipper.rotation.z = 0.35 + Math.abs(Math.sin(w)) * 0.85;
        } else {
          p.bodyGroup.rotation.z = THREE.MathUtils.damp(p.bodyGroup.rotation.z, 0, 5, dt);
          p.bodyGroup.position.y = THREE.MathUtils.damp(p.bodyGroup.position.y, 0, 5, dt);
          p.root.rotation.y = THREE.MathUtils.damp(p.root.rotation.y, p.baseRotY, 4, dt);
          p.leftFlipper.rotation.z = THREE.MathUtils.damp(p.leftFlipper.rotation.z, 0, 5, dt);
          p.rightFlipper.rotation.z = THREE.MathUtils.damp(p.rightFlipper.rotation.z, 0, 5, dt);
        }
      });

      // Stage lighting presets
      if (s.lightingPreset === 'festive') {
        crimsonRim.intensity = THREE.MathUtils.damp(crimsonRim.intensity, 18, 3, dt);
        pineRim.intensity = THREE.MathUtils.damp(pineRim.intensity, 16, 3, dt);
        goldSpot.intensity = THREE.MathUtils.damp(goldSpot.intensity, 24 + beatKick * 10, 4, dt);
        crimsonRim.color.setHex(0xe63946);
        pineRim.color.setHex(0x36b37e);
      } else if (s.lightingPreset === 'spotlight') {
        crimsonRim.intensity = THREE.MathUtils.damp(crimsonRim.intensity, 6, 3, dt);
        pineRim.intensity = THREE.MathUtils.damp(pineRim.intensity, 6, 3, dt);
        goldSpot.intensity = THREE.MathUtils.damp(goldSpot.intensity, 38, 3, dt);
      } else {
        // Comedy disco-warm shift
        crimsonRim.intensity = THREE.MathUtils.damp(crimsonRim.intensity, 26, 4, dt);
        pineRim.intensity = THREE.MathUtils.damp(pineRim.intensity, 26, 4, dt);
        goldSpot.intensity = THREE.MathUtils.damp(goldSpot.intensity, 28 + beatKick * 16, 5, dt);
        crimsonRim.color.setHSL((elapsed * 0.25) % 1, 0.85, 0.56);
        pineRim.color.setHSL((elapsed * 0.25 + 0.5) % 1, 0.85, 0.56);
      }

      // Snowflakes / festive sparkles
      snowMesh.visible = s.snowEnabled;
      if (s.snowEnabled && !prefersReduced) {
        for (let i = 0; i < snowCount; i += 1) {
          const fl = snowData[i];
          fl.y -= fl.speed * dt;
          if (fl.y < 0.05) {
            fl.y = 10.2;
          }
          const swayX = fl.x + Math.sin(elapsed * 0.9 + fl.drift) * 0.45;
          _dummy.position.set(swayX, fl.y, fl.z);
          _dummy.rotation.set(elapsed * 0.6 + fl.drift, elapsed * 0.8, 0);
          _dummy.scale.setScalar(fl.scale);
          _dummy.updateMatrix();
          snowMesh.setMatrixAt(i, _dummy.matrix);
        }
        snowMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      woodTex.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  if (contextLost) {
    return (
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#1a0d14] via-[#101627] to-[#0b0d14]"
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
      aria-label="خشبة مسرح الكريسماس ثلاثية الأبعاد مع شجر الكريسماس وطيور البطريق الراقصة"
    />
  );
}
