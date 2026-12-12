import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, RefreshCw } from 'lucide-react';
import { AvatarConfig, AvatarRigType } from '../types/roblox';

interface AvatarStage3DProps {
  config: AvatarConfig;
  onToggleRig: (rig: AvatarRigType) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/** Create a subtly bevelled Roblox-style block geometry centered at (0,0,0) */
function createBevelBlock(
  w: number,
  h: number,
  d: number,
  bevel = 0.035
): THREE.ExtrudeGeometry {
  const innerW = Math.max(0.02, w - bevel * 2);
  const innerH = Math.max(0.02, h - bevel * 2);
  const innerD = Math.max(0.02, d - bevel * 2);

  const shape = new THREE.Shape();
  const hw = innerW / 2;
  const hh = innerH / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  return geo;
}

/** Generate a procedural classic Roblox face texture */
function createFaceCanvasTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Subtle classic eyes
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(94, 108, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(162, 108, 10, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle eye highlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(91, 103, 3, 0, Math.PI * 2);
  ctx.arc(159, 103, 3, 0, Math.PI * 2);
  ctx.fill();

  // Classic curved smile
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 134, 34, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Generate a procedural radial studio floor grid texture for the pedestal */
function createPedestalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, '#2a2d32');
  grad.addColorStop(0.75, '#1e2024');
  grad.addColorStop(1, '#15171a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concentric rings
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  [90, 165, 232].forEach((r) => {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Crosshair axis lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(256, 24);
  ctx.lineTo(256, 488);
  ctx.moveTo(24, 256);
  ctx.lineTo(488, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Generate a soft radial contact shadow texture */
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export const AvatarStage3D: React.FC<AvatarStage3DProps> = ({
  config,
  onToggleRig,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const configRef = useRef<AvatarConfig>(config);
  configRef.current = config;

  const [autoSpin, setAutoSpin] = useState(false);
  const autoSpinRef = useRef(false);
  autoSpinRef.current = autoSpin;

  const [contextLost, setContextLost] = useState(false);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rebuildRigRef = useRef<(() => void) | null>(null);
  const updateMaterialsRef = useRef<(() => void) | null>(null);

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(2.4, 2.25, 3.85);
      controlsRef.current.target.set(0, 1.38, 0);
      controlsRef.current.update();
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 360);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x131517);
    scene.fog = new THREE.FogExp2(0x131517, 0.045);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(2.4, 2.25, 3.85);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored
    );

    // Studio Environment Map (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Three-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e2024, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.55);
    keyLight.position.set(3.6, 5.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    rimLight.position.set(-3.2, 3.6, -3.5);
    scene.add(rimLight);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.38, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 7.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.enablePan = false;
    controls.update();
    controlsRef.current = controls;

    // Shared tracked disposables
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const faceTex = createFaceCanvasTexture(maxAniso);
    const pedestalTex = createPedestalTexture(maxAniso);
    const contactTex = createContactShadowTexture();

    // Pedestal Group (sits so top disc is at y = 0)
    const pedestalGroup = new THREE.Group();
    const discGeo = new THREE.CylinderGeometry(1.42, 1.48, 0.14, 48);
    const discMat = new THREE.MeshStandardMaterial({
      map: pedestalTex,
      roughness: 0.55,
      metalness: 0.25,
    });
    const discMesh = new THREE.Mesh(discGeo, discMat);
    discMesh.position.y = -0.07;
    discMesh.receiveShadow = true;
    pedestalGroup.add(discMesh);

    const baseGeo = new THREE.CylinderGeometry(1.56, 1.66, 0.12, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1b1d20,
      roughness: 0.35,
      metalness: 0.72,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.2;
    baseMesh.receiveShadow = true;
    pedestalGroup.add(baseMesh);

    const rimGeo = new THREE.TorusGeometry(1.43, 0.022, 12, 64);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x3f434a,
      roughness: 0.25,
      metalness: 0.85,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = -0.005;
    pedestalGroup.add(rimMesh);

    // Contact shadow grounding plane
    const shadowGeo = new THREE.PlaneGeometry(1.9, 1.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.003;
    pedestalGroup.add(shadowPlane);

    scene.add(pedestalGroup);

    // Materials for Avatar
    const skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(configRef.current.skinColor),
      roughness: 0.48,
      metalness: 0.05,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(configRef.current.shirtColor),
      roughness: 0.78,
      metalness: 0.04,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(configRef.current.pantsColor),
      roughness: 0.84,
      metalness: 0.04,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: 0x1e2024,
      roughness: 0.65,
      metalness: 0.2,
    });
    const faceMat = new THREE.MeshBasicMaterial({
      map: faceTex,
      transparent: true,
      depthWrite: false,
    });
    const accPrimaryMat = new THREE.MeshStandardMaterial({
      color: 0x26292e,
      roughness: 0.38,
      metalness: 0.15,
    });
    const accAccentMat = new THREE.MeshStandardMaterial({
      color: 0x00b06f,
      roughness: 0.3,
      metalness: 0.45,
    });
    const accMetalMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      roughness: 0.2,
      metalness: 0.88,
    });
    const accLensMat = new THREE.MeshStandardMaterial({
      color: 0x090a0c,
      roughness: 0.12,
      metalness: 0.75,
    });

    // Avatar Root & Animatable Pivots
    const avatarRoot = new THREE.Group();
    scene.add(avatarRoot);

    interface RigPivots {
      body: THREE.Group;
      torso: THREE.Group;
      head: THREE.Group;
      leftArm: THREE.Group;
      rightArm: THREE.Group;
      leftForearm?: THREE.Group;
      rightForearm?: THREE.Group;
      leftLeg: THREE.Group;
      rightLeg: THREE.Group;
      leftShin?: THREE.Group;
      rightShin?: THREE.Group;
      facePlane: THREE.Mesh;
      accessoryGroup: THREE.Group;
      disposableGeos: THREE.BufferGeometry[];
    }

    let rig: RigPivots | null = null;

    const clearAvatarRig = () => {
      if (rig) {
        rig.disposableGeos.forEach((g) => g.dispose());
      }
      while (avatarRoot.children.length > 0) {
        avatarRoot.remove(avatarRoot.children[0]);
      }
      rig = null;
    };

    const buildAccessoryMeshes = (
      accId: AvatarConfig['accessory'],
      headGroup: THREE.Group,
      torsoGroup: THREE.Group,
      disposableGeos: THREE.BufferGeometry[]
    ) => {
      if (accId === 'cap') {
        const capGroup = new THREE.Group();
        const crownGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.2, 24);
        const brimGeo = createBevelBlock(0.56, 0.04, 0.38, 0.015);
        const btnGeo = new THREE.SphereGeometry(0.045, 12, 12);
        disposableGeos.push(crownGeo, brimGeo, btnGeo);

        const crown = new THREE.Mesh(crownGeo, accPrimaryMat);
        crown.position.set(0, 0.32, 0);
        crown.castShadow = true;

        const brim = new THREE.Mesh(brimGeo, accAccentMat);
        brim.position.set(0, 0.23, 0.24);
        brim.rotation.x = 0.08;
        brim.castShadow = true;

        const btn = new THREE.Mesh(btnGeo, accMetalMat);
        btn.position.set(0, 0.43, 0);

        capGroup.add(crown, brim, btn);
        headGroup.add(capGroup);
      } else if (accId === 'shades') {
        const shadesGroup = new THREE.Group();
        const lensGeo = createBevelBlock(0.22, 0.13, 0.04, 0.012);
        const bridgeGeo = new THREE.BoxGeometry(0.1, 0.035, 0.035);
        const armGeo = new THREE.BoxGeometry(0.03, 0.035, 0.48);
        disposableGeos.push(lensGeo, bridgeGeo, armGeo);

        const leftLens = new THREE.Mesh(lensGeo, accLensMat);
        leftLens.position.set(-0.14, 0.04, 0.3);
        const rightLens = new THREE.Mesh(lensGeo, accLensMat);
        rightLens.position.set(0.14, 0.04, 0.3);
        const bridge = new THREE.Mesh(bridgeGeo, accMetalMat);
        bridge.position.set(0, 0.06, 0.3);

        const leftArm = new THREE.Mesh(armGeo, accPrimaryMat);
        leftArm.position.set(-0.27, 0.05, 0.07);
        const rightArm = new THREE.Mesh(armGeo, accPrimaryMat);
        rightArm.position.set(0.27, 0.05, 0.07);

        shadesGroup.add(leftLens, rightLens, bridge, leftArm, rightArm);
        headGroup.add(shadesGroup);
      } else if (accId === 'headphones') {
        const hpGroup = new THREE.Group();
        const bandGeo = new THREE.TorusGeometry(0.35, 0.038, 12, 32, Math.PI);
        const cupGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.09, 20);
        const ringGeo = new THREE.TorusGeometry(0.11, 0.018, 10, 24);
        disposableGeos.push(bandGeo, cupGeo, ringGeo);

        const band = new THREE.Mesh(bandGeo, accPrimaryMat);
        band.position.set(0, 0.04, 0);
        band.castShadow = true;

        const leftCup = new THREE.Mesh(cupGeo, accPrimaryMat);
        leftCup.rotation.z = Math.PI / 2;
        leftCup.position.set(-0.34, 0.02, 0);
        leftCup.castShadow = true;

        const rightCup = new THREE.Mesh(cupGeo, accPrimaryMat);
        rightCup.rotation.z = Math.PI / 2;
        rightCup.position.set(0.34, 0.02, 0);
        rightCup.castShadow = true;

        const leftRing = new THREE.Mesh(ringGeo, accAccentMat);
        leftRing.rotation.y = Math.PI / 2;
        leftRing.position.set(-0.388, 0.02, 0);

        const rightRing = new THREE.Mesh(ringGeo, accAccentMat);
        rightRing.rotation.y = Math.PI / 2;
        rightRing.position.set(0.388, 0.02, 0);

        hpGroup.add(band, leftCup, rightCup, leftRing, rightRing);
        headGroup.add(hpGroup);
      } else if (accId === 'backpack') {
        const bpGroup = new THREE.Group();
        const mainGeo = createBevelBlock(0.68, 0.78, 0.28, 0.04);
        const pocketGeo = createBevelBlock(0.54, 0.34, 0.14, 0.03);
        const buckleGeo = new THREE.BoxGeometry(0.14, 0.06, 0.04);
        disposableGeos.push(mainGeo, pocketGeo, buckleGeo);

        const mainMesh = new THREE.Mesh(mainGeo, accPrimaryMat);
        mainMesh.position.set(0, 0.04, -0.37);
        mainMesh.castShadow = true;

        const pocketMesh = new THREE.Mesh(pocketGeo, accAccentMat);
        pocketMesh.position.set(0, -0.14, -0.5);
        pocketMesh.castShadow = true;

        const buckleMesh = new THREE.Mesh(buckleGeo, accMetalMat);
        buckleMesh.position.set(0, 0.05, -0.51);

        bpGroup.add(mainMesh, pocketMesh, buckleMesh);
        torsoGroup.add(bpGroup);
      }
    };

    const buildAvatarRig = () => {
      clearAvatarRig();
      const cfg = configRef.current;
      const disposableGeos: THREE.BufferGeometry[] = [];

      const body = new THREE.Group();
      const torso = new THREE.Group();
      const head = new THREE.Group();
      const leftArm = new THREE.Group();
      const rightArm = new THREE.Group();
      const leftLeg = new THREE.Group();
      const rightLeg = new THREE.Group();
      const accessoryGroup = new THREE.Group();

      // Classic rounded Roblox cylinder-block head
      const headGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.56, 28);
      const headCapTop = new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      const headCapBot = new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      const facePlaneGeo = new THREE.PlaneGeometry(0.42, 0.42);
      disposableGeos.push(headGeo, headCapTop, headCapBot, facePlaneGeo);

      const headCyl = new THREE.Mesh(headGeo, skinMat);
      headCyl.castShadow = true;
      const topCap = new THREE.Mesh(headCapTop, skinMat);
      topCap.scale.set(1, 0.24, 1);
      topCap.position.y = 0.275;
      topCap.castShadow = true;
      const botCap = new THREE.Mesh(headCapBot, skinMat);
      botCap.scale.set(1, 0.22, 1);
      botCap.position.y = -0.275;

      const facePlane = new THREE.Mesh(facePlaneGeo, faceMat);
      facePlane.position.set(0, 0.0, 0.305);
      facePlane.visible = cfg.showFace;

      head.add(headCyl, topCap, botCap, facePlane);
      head.scale.setScalar(cfg.headScale);

      let leftForearm: THREE.Group | undefined;
      let rightForearm: THREE.Group | undefined;
      let leftShin: THREE.Group | undefined;
      let rightShin: THREE.Group | undefined;

      if (cfg.rig === 'R6') {
        // R6 Proportions: Legs height 1.0, Torso height 1.0, Head center at 2.34
        const torsoGeo = createBevelBlock(0.96, 1.0, 0.48, 0.03);
        const armGeo = createBevelBlock(0.44, 1.0, 0.44, 0.03);
        const legGeo = createBevelBlock(0.45, 1.0, 0.46, 0.03);
        disposableGeos.push(torsoGeo, armGeo, legGeo);

        const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
        torsoMesh.castShadow = true;
        torsoMesh.receiveShadow = true;
        torso.position.set(0, 1.5, 0);
        torso.add(torsoMesh);

        head.position.set(0, 0.84, 0);
        torso.add(head);

        // Arms pivoted at shoulder (top)
        const leftArmMesh = new THREE.Mesh(armGeo, skinMat);
        leftArmMesh.position.y = -0.5;
        leftArmMesh.castShadow = true;
        leftArm.position.set(-0.72, 0.49, 0);
        leftArm.add(leftArmMesh);
        torso.add(leftArm);

        const rightArmMesh = new THREE.Mesh(armGeo, skinMat);
        rightArmMesh.position.y = -0.5;
        rightArmMesh.castShadow = true;
        rightArm.position.set(0.72, 0.49, 0);
        rightArm.add(rightArmMesh);
        torso.add(rightArm);

        // Legs pivoted at hip (top)
        const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
        leftLegMesh.position.y = -0.5;
        leftLegMesh.castShadow = true;
        leftLeg.position.set(-0.24, 1.0, 0);
        leftLeg.add(leftLegMesh);

        const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
        rightLegMesh.position.y = -0.5;
        rightLegMesh.castShadow = true;
        rightLeg.position.set(0.24, 1.0, 0);
        rightLeg.add(rightLegMesh);

        body.add(torso, leftLeg, rightLeg);
      } else {
        // R15 Articulated Rig: Upper/Lower Torso, Upper/Lower Arms & Hands, Upper/Lower Legs & Feet
        const upperTorsoGeo = createBevelBlock(0.98, 0.66, 0.49, 0.035);
        const lowerTorsoGeo = createBevelBlock(0.92, 0.3, 0.46, 0.03);
        const upperArmGeo = createBevelBlock(0.42, 0.46, 0.42, 0.03);
        const lowerArmGeo = createBevelBlock(0.4, 0.38, 0.4, 0.028);
        const handGeo = createBevelBlock(0.36, 0.14, 0.36, 0.025);
        const upperLegGeo = createBevelBlock(0.44, 0.48, 0.45, 0.03);
        const lowerLegGeo = createBevelBlock(0.42, 0.38, 0.43, 0.028);
        const footGeo = createBevelBlock(0.42, 0.12, 0.47, 0.022);
        const jointGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12);
        disposableGeos.push(
          upperTorsoGeo,
          lowerTorsoGeo,
          upperArmGeo,
          lowerArmGeo,
          handGeo,
          upperLegGeo,
          lowerLegGeo,
          footGeo,
          jointGeo
        );

        const lowerTorsoMesh = new THREE.Mesh(lowerTorsoGeo, shirtMat);
        lowerTorsoMesh.position.y = -0.34;
        lowerTorsoMesh.castShadow = true;

        const waistSeam = new THREE.Mesh(jointGeo, jointMat);
        waistSeam.scale.set(2.4, 0.3, 1.4);
        waistSeam.position.y = -0.17;

        const upperTorsoMesh = new THREE.Mesh(upperTorsoGeo, shirtMat);
        upperTorsoMesh.position.y = 0.16;
        upperTorsoMesh.castShadow = true;

        torso.position.set(0, 1.5, 0);
        torso.add(lowerTorsoMesh, waistSeam, upperTorsoMesh);

        head.position.set(0, 0.85, 0);
        torso.add(head);

        // Left Arm (Upper + Elbow + Lower + Hand)
        const lUpperArm = new THREE.Mesh(upperArmGeo, skinMat);
        lUpperArm.position.y = -0.23;
        lUpperArm.castShadow = true;
        leftForearm = new THREE.Group();
        leftForearm.position.set(0, -0.48, 0);
        const lLowerArm = new THREE.Mesh(lowerArmGeo, skinMat);
        lLowerArm.position.y = -0.19;
        lLowerArm.castShadow = true;
        const lHand = new THREE.Mesh(handGeo, skinMat);
        lHand.position.y = -0.45;
        lHand.castShadow = true;
        leftForearm.add(lLowerArm, lHand);
        leftArm.position.set(-0.72, 0.48, 0);
        leftArm.add(lUpperArm, leftForearm);
        torso.add(leftArm);

        // Right Arm
        const rUpperArm = new THREE.Mesh(upperArmGeo, skinMat);
        rUpperArm.position.y = -0.23;
        rUpperArm.castShadow = true;
        rightForearm = new THREE.Group();
        rightForearm.position.set(0, -0.48, 0);
        const rLowerArm = new THREE.Mesh(lowerArmGeo, skinMat);
        rLowerArm.position.y = -0.19;
        rLowerArm.castShadow = true;
        const rHand = new THREE.Mesh(handGeo, skinMat);
        rHand.position.y = -0.45;
        rHand.castShadow = true;
        rightForearm.add(rLowerArm, rHand);
        rightArm.position.set(0.72, 0.48, 0);
        rightArm.add(rUpperArm, rightForearm);
        torso.add(rightArm);

        // Left Leg (Upper + Knee + Lower + Foot)
        const lUpperLeg = new THREE.Mesh(upperLegGeo, pantsMat);
        lUpperLeg.position.y = -0.24;
        lUpperLeg.castShadow = true;
        leftShin = new THREE.Group();
        leftShin.position.set(0, -0.49, 0);
        const lLowerLeg = new THREE.Mesh(lowerLegGeo, pantsMat);
        lLowerLeg.position.y = -0.19;
        lLowerLeg.castShadow = true;
        const lFoot = new THREE.Mesh(footGeo, pantsMat);
        lFoot.position.set(0, -0.45, 0.02);
        lFoot.castShadow = true;
        leftShin.add(lLowerLeg, lFoot);
        leftLeg.position.set(-0.24, 1.0, 0);
        leftLeg.add(lUpperLeg, leftShin);

        // Right Leg
        const rUpperLeg = new THREE.Mesh(upperLegGeo, pantsMat);
        rUpperLeg.position.y = -0.24;
        rUpperLeg.castShadow = true;
        rightShin = new THREE.Group();
        rightShin.position.set(0, -0.49, 0);
        const rLowerLeg = new THREE.Mesh(lowerLegGeo, pantsMat);
        rLowerLeg.position.y = -0.19;
        rLowerLeg.castShadow = true;
        const rFoot = new THREE.Mesh(footGeo, pantsMat);
        rFoot.position.set(0, -0.45, 0.02);
        rFoot.castShadow = true;
        rightShin.add(rLowerLeg, rFoot);
        rightLeg.position.set(0.24, 1.0, 0);
        rightLeg.add(rUpperLeg, rightShin);

        body.add(torso, leftLeg, rightLeg);
      }

      buildAccessoryMeshes(cfg.accessory, head, torso, disposableGeos);

      body.scale.set(cfg.widthScale, cfg.heightScale, cfg.widthScale);
      avatarRoot.add(body);

      rig = {
        body,
        torso,
        head,
        leftArm,
        rightArm,
        leftForearm,
        rightForearm,
        leftLeg,
        rightLeg,
        leftShin,
        rightShin,
        facePlane,
        accessoryGroup,
        disposableGeos,
      };
    };

    const syncMaterialsAndScale = () => {
      const cfg = configRef.current;
      skinMat.color.set(cfg.skinColor);
      shirtMat.color.set(cfg.shirtColor);
      pantsMat.color.set(cfg.pantsColor);
      if (rig) {
        rig.facePlane.visible = cfg.showFace;
        rig.head.scale.setScalar(cfg.headScale);
        rig.body.scale.set(cfg.widthScale, cfg.heightScale, cfg.widthScale);
      }
    };

    rebuildRigRef.current = buildAvatarRig;
    updateMaterialsRef.current = syncMaterialsAndScale;

    buildAvatarRig();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer for split-panel responsiveness
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop with software WebGL afterDraw pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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
    };

    let elapsed = 0;
    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      elapsed += delta;

      if (autoSpinRef.current) {
        avatarRoot.rotation.y += delta * 0.7;
      }

      if (rig) {
        const anim = configRef.current.animation;
        // Reset joints smoothly before applying pose
        let targetLArmX = 0;
        let targetRArmX = 0;
        let targetLArmZ = 0.04;
        let targetRArmZ = -0.04;
        let targetLLegX = 0;
        let targetRLegX = 0;
        let targetBodyY = 0;
        let targetTorsoX = 0;
        let targetHeadY = 0;
        let targetLForearmX = -0.08;
        let targetRForearmX = -0.08;
        let targetLShinX = 0;
        let targetRShinX = 0;

        if (anim === 'idle') {
          targetLArmX = Math.sin(elapsed * 1.6) * 0.04;
          targetRArmX = -Math.sin(elapsed * 1.6) * 0.04;
          targetLArmZ = 0.05 + Math.sin(elapsed * 1.6) * 0.015;
          targetRArmZ = -0.05 - Math.sin(elapsed * 1.6) * 0.015;
          targetHeadY = Math.sin(elapsed * 0.8) * 0.08;
        } else if (anim === 'wave') {
          targetRArmZ = -2.55;
          targetRArmX = Math.sin(elapsed * 6.5) * 0.25;
          targetRForearmX = -0.35 + Math.sin(elapsed * 6.5) * 0.25;
          targetLArmZ = 0.08;
          targetHeadY = -0.12;
        } else if (anim === 'run') {
          const stride = elapsed * 8.5;
          targetLArmX = Math.sin(stride) * 0.85;
          targetRArmX = -Math.sin(stride) * 0.85;
          targetLLegX = -Math.sin(stride) * 0.85;
          targetRLegX = Math.sin(stride) * 0.85;
          targetLForearmX = -0.65;
          targetRForearmX = -0.65;
          targetLShinX = Math.max(0, Math.sin(stride) * 0.75);
          targetRShinX = Math.max(0, -Math.sin(stride) * 0.75);
          targetBodyY = Math.abs(Math.cos(stride)) * 0.08;
          targetTorsoX = 0.1;
        } else if (anim === 'jump') {
          const jumpPhase = (elapsed * 2.2) % (Math.PI * 2);
          const air = Math.max(0, Math.sin(jumpPhase));
          targetBodyY = air * 0.55;
          targetLArmZ = 0.2 + air * 1.85;
          targetRArmZ = -0.2 - air * 1.85;
          targetLLegX = -air * 0.25;
          targetRLegX = air * 0.18;
          targetLShinX = air * 0.45;
        }

        const dampRate = 10;
        rig.leftArm.rotation.x = THREE.MathUtils.damp(
          rig.leftArm.rotation.x,
          targetLArmX,
          dampRate,
          delta
        );
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          targetRArmX,
          dampRate,
          delta
        );
        rig.leftArm.rotation.z = THREE.MathUtils.damp(
          rig.leftArm.rotation.z,
          targetLArmZ,
          dampRate,
          delta
        );
        rig.rightArm.rotation.z = THREE.MathUtils.damp(
          rig.rightArm.rotation.z,
          targetRArmZ,
          dampRate,
          delta
        );
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(
          rig.leftLeg.rotation.x,
          targetLLegX,
          dampRate,
          delta
        );
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(
          rig.rightLeg.rotation.x,
          targetRLegX,
          dampRate,
          delta
        );
        rig.body.position.y = THREE.MathUtils.damp(
          rig.body.position.y,
          targetBodyY,
          dampRate,
          delta
        );
        rig.torso.rotation.x = THREE.MathUtils.damp(
          rig.torso.rotation.x,
          targetTorsoX,
          dampRate,
          delta
        );
        rig.head.rotation.y = THREE.MathUtils.damp(
          rig.head.rotation.y,
          targetHeadY,
          dampRate,
          delta
        );

        if (rig.leftForearm) {
          rig.leftForearm.rotation.x = THREE.MathUtils.damp(
            rig.leftForearm.rotation.x,
            targetLForearmX,
            dampRate,
            delta
          );
        }
        if (rig.rightForearm) {
          rig.rightForearm.rotation.x = THREE.MathUtils.damp(
            rig.rightForearm.rotation.x,
            targetRForearmX,
            dampRate,
            delta
          );
        }
        if (rig.leftShin) {
          rig.leftShin.rotation.x = THREE.MathUtils.damp(
            rig.leftShin.rotation.x,
            targetLShinX,
            dampRate,
            delta
          );
        }
        if (rig.rightShin) {
          rig.rightShin.rotation.x = THREE.MathUtils.damp(
            rig.rightShin.rotation.x,
            targetRShinX,
            dampRate,
            delta
          );
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      clearAvatarRig();
      discGeo.dispose();
      discMat.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      faceTex.dispose();
      pedestalTex.dispose();
      contactTex.dispose();
      skinMat.dispose();
      shirtMat.dispose();
      pantsMat.dispose();
      jointMat.dispose();
      faceMat.dispose();
      accPrimaryMat.dispose();
      accAccentMat.dispose();
      accMetalMat.dispose();
      accLensMat.dispose();
      envRT.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild rig when structural config changes (R6/R15 or accessory)
  useEffect(() => {
    rebuildRigRef.current?.();
  }, [config.rig, config.accessory]);

  // Update colors, face visibility, and body scales immediately without rebuild
  useEffect(() => {
    updateMaterialsRef.current?.();
  }, [
    config.skinColor,
    config.shirtColor,
    config.pantsColor,
    config.showFace,
    config.heightScale,
    config.widthScale,
    config.headScale,
  ]);

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-xl overflow-hidden bg-[#131517] border border-white/[0.08]">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#131517] text-center p-6">
          <div>
            <p className="text-[14px] font-semibold text-white">
              3D Viewport paused
            </p>
            <p className="text-[12px] text-[#8a8d93] mt-1">
              WebGL context was temporarily interrupted.
            </p>
          </div>
        </div>
      )}

      {/* Top-left subtle rig badge */}
      <div className="absolute top-3 left-3 pointer-events-none">
        <span className="text-[12px] font-medium text-[#8a8d93]">
          {config.rig} Blocky Rig · Drag to orbit
        </span>
      </div>

      {/* Bottom-center viewport control bar (solid rgba, no backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 p-1 rounded-lg bg-[#191b1d]/95 border border-white/[0.1] shadow-lg">
        <button
          type="button"
          onClick={() => onToggleRig(config.rig === 'R6' ? 'R15' : 'R6')}
          className="h-7 px-3 rounded-md text-[12px] font-semibold text-white bg-[#232527] hover:bg-[#2c2e31] transition-colors cursor-pointer whitespace-nowrap"
        >
          Rig: {config.rig}
        </button>

        <button
          type="button"
          onClick={() => setAutoSpin((prev) => !prev)}
          className={`h-7 px-3 rounded-md text-[12px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
            autoSpin
              ? 'bg-white text-[#111214]'
              : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Spin</span>
        </button>

        <button
          type="button"
          onClick={handleResetCamera}
          aria-label="Reset camera view"
          className="h-7 px-2.5 rounded-md text-[12px] font-medium text-[#bdbebf] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
};
