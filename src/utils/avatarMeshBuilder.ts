import * as THREE from 'three';
import { AvatarConfig } from '../types/roblox';

export interface BuiltAvatarRig {
  root: THREE.Group;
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
  headMat: THREE.MeshStandardMaterial;
  torsoMat: THREE.MeshStandardMaterial;
  leftArmMat: THREE.MeshStandardMaterial;
  rightArmMat: THREE.MeshStandardMaterial;
  leftLegMat: THREE.MeshStandardMaterial;
  rightLegMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshBasicMaterial;
  faceTex: THREE.CanvasTexture;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

export function createBevelBlock(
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

export function createFaceTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(94, 108, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(162, 108, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(91, 103, 3, 0, Math.PI * 2);
    ctx.arc(159, 103, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128, 134, 34, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function buildAvatarRig(
  cfg: AvatarConfig,
  options: { maxAniso?: number; castShadow?: boolean } = {}
): BuiltAvatarRig {
  const maxAniso = options.maxAniso ?? 4;
  const castShadow = options.castShadow ?? true;
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const skinTone = cfg.skinColor || '#d4d4d8';
  const pantsTone = cfg.pantsColor || '#18181b';

  const headMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinTone),
    roughness: 0.48,
    metalness: 0.05,
  });
  const torsoMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.shirtColor || '#27272a'),
    roughness: 0.78,
    metalness: 0.04,
  });
  const leftArmMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinTone),
    roughness: 0.48,
    metalness: 0.05,
  });
  const rightArmMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(skinTone),
    roughness: 0.48,
    metalness: 0.05,
  });
  const leftLegMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pantsTone),
    roughness: 0.82,
    metalness: 0.04,
  });
  const rightLegMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pantsTone),
    roughness: 0.82,
    metalness: 0.04,
  });
  const jointMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.65,
    metalness: 0.2,
  });

  const faceTex = createFaceTexture(maxAniso);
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
  const accGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b800,
    roughness: 0.22,
    metalness: 0.85,
  });

  disposableMats.push(
    headMat,
    torsoMat,
    leftArmMat,
    rightArmMat,
    leftLegMat,
    rightLegMat,
    jointMat,
    faceMat,
    accPrimaryMat,
    accAccentMat,
    accMetalMat,
    accLensMat,
    accGoldMat
  );

  const root = new THREE.Group();
  const body = new THREE.Group();
  const torso = new THREE.Group();
  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();

  // Classic Roblox rounded cylinder head
  const headGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.56, 26);
  const headCapTop = new THREE.SphereGeometry(
    0.3,
    22,
    10,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2
  );
  const headCapBot = new THREE.SphereGeometry(
    0.3,
    22,
    10,
    0,
    Math.PI * 2,
    Math.PI / 2,
    Math.PI / 2
  );
  const facePlaneGeo = new THREE.PlaneGeometry(0.42, 0.42);
  disposableGeos.push(headGeo, headCapTop, headCapBot, facePlaneGeo);

  const headCyl = new THREE.Mesh(headGeo, headMat);
  headCyl.castShadow = castShadow;
  const topCap = new THREE.Mesh(headCapTop, headMat);
  topCap.scale.set(1, 0.24, 1);
  topCap.position.y = 0.275;
  topCap.castShadow = castShadow;
  const botCap = new THREE.Mesh(headCapBot, headMat);
  botCap.scale.set(1, 0.22, 1);
  botCap.position.y = -0.275;

  const facePlane = new THREE.Mesh(facePlaneGeo, faceMat);
  facePlane.position.set(0, 0, 0.306);
  facePlane.visible = Boolean(cfg.showFace);

  head.add(headCyl, topCap, botCap, facePlane);
  head.scale.setScalar(cfg.headScale || 1);

  let leftForearm: THREE.Group | undefined;
  let rightForearm: THREE.Group | undefined;
  let leftShin: THREE.Group | undefined;
  let rightShin: THREE.Group | undefined;

  if (cfg.rig === 'R6') {
    const torsoGeo = createBevelBlock(0.96, 1.0, 0.48, 0.03);
    const armGeo = createBevelBlock(0.44, 1.0, 0.44, 0.03);
    const legGeo = createBevelBlock(0.45, 1.0, 0.46, 0.03);
    disposableGeos.push(torsoGeo, armGeo, legGeo);

    const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.castShadow = castShadow;
    torsoMesh.receiveShadow = true;
    torso.position.set(0, 1.5, 0);
    torso.add(torsoMesh);

    head.position.set(0, 0.84, 0);
    torso.add(head);

    const leftArmMesh = new THREE.Mesh(armGeo, leftArmMat);
    leftArmMesh.position.y = -0.5;
    leftArmMesh.castShadow = castShadow;
    leftArm.position.set(-0.72, 0.49, 0);
    leftArm.add(leftArmMesh);
    torso.add(leftArm);

    const rightArmMesh = new THREE.Mesh(armGeo, rightArmMat);
    rightArmMesh.position.y = -0.5;
    rightArmMesh.castShadow = castShadow;
    rightArm.position.set(0.72, 0.49, 0);
    rightArm.add(rightArmMesh);
    torso.add(rightArm);

    const leftLegMesh = new THREE.Mesh(legGeo, leftLegMat);
    leftLegMesh.position.y = -0.5;
    leftLegMesh.castShadow = castShadow;
    leftLeg.position.set(-0.24, 1.0, 0);
    leftLeg.add(leftLegMesh);

    const rightLegMesh = new THREE.Mesh(legGeo, rightLegMat);
    rightLegMesh.position.y = -0.5;
    rightLegMesh.castShadow = castShadow;
    rightLeg.position.set(0.24, 1.0, 0);
    rightLeg.add(rightLegMesh);

    body.add(torso, leftLeg, rightLeg);
  } else {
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

    const lowerTorsoMesh = new THREE.Mesh(lowerTorsoGeo, torsoMat);
    lowerTorsoMesh.position.y = -0.34;
    lowerTorsoMesh.castShadow = castShadow;

    const waistSeam = new THREE.Mesh(jointGeo, jointMat);
    waistSeam.scale.set(2.4, 0.3, 1.4);
    waistSeam.position.y = -0.17;

    const upperTorsoMesh = new THREE.Mesh(upperTorsoGeo, torsoMat);
    upperTorsoMesh.position.y = 0.16;
    upperTorsoMesh.castShadow = castShadow;

    torso.position.set(0, 1.5, 0);
    torso.add(lowerTorsoMesh, waistSeam, upperTorsoMesh);

    head.position.set(0, 0.85, 0);
    torso.add(head);

    const lUpperArm = new THREE.Mesh(upperArmGeo, leftArmMat);
    lUpperArm.position.y = -0.23;
    lUpperArm.castShadow = castShadow;
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.48, 0);
    const lLowerArm = new THREE.Mesh(lowerArmGeo, leftArmMat);
    lLowerArm.position.y = -0.19;
    lLowerArm.castShadow = castShadow;
    const lHand = new THREE.Mesh(handGeo, leftArmMat);
    lHand.position.y = -0.45;
    lHand.castShadow = castShadow;
    leftForearm.add(lLowerArm, lHand);
    leftArm.position.set(-0.72, 0.48, 0);
    leftArm.add(lUpperArm, leftForearm);
    torso.add(leftArm);

    const rUpperArm = new THREE.Mesh(upperArmGeo, rightArmMat);
    rUpperArm.position.y = -0.23;
    rUpperArm.castShadow = castShadow;
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.48, 0);
    const rLowerArm = new THREE.Mesh(lowerArmGeo, rightArmMat);
    rLowerArm.position.y = -0.19;
    rLowerArm.castShadow = castShadow;
    const rHand = new THREE.Mesh(handGeo, rightArmMat);
    rHand.position.y = -0.45;
    rHand.castShadow = castShadow;
    rightForearm.add(rLowerArm, rHand);
    rightArm.position.set(0.72, 0.48, 0);
    rightArm.add(rUpperArm, rightForearm);
    torso.add(rightArm);

    const lUpperLeg = new THREE.Mesh(upperLegGeo, leftLegMat);
    lUpperLeg.position.y = -0.24;
    lUpperLeg.castShadow = castShadow;
    leftShin = new THREE.Group();
    leftShin.position.set(0, -0.49, 0);
    const lLowerLeg = new THREE.Mesh(lowerLegGeo, leftLegMat);
    lLowerLeg.position.y = -0.19;
    lLowerLeg.castShadow = castShadow;
    const lFoot = new THREE.Mesh(footGeo, leftLegMat);
    lFoot.position.set(0, -0.45, 0.02);
    lFoot.castShadow = castShadow;
    leftShin.add(lLowerLeg, lFoot);
    leftLeg.position.set(-0.24, 1.0, 0);
    leftLeg.add(lUpperLeg, leftShin);

    const rUpperLeg = new THREE.Mesh(upperLegGeo, rightLegMat);
    rUpperLeg.position.y = -0.24;
    rUpperLeg.castShadow = castShadow;
    rightShin = new THREE.Group();
    rightShin.position.set(0, -0.49, 0);
    const rLowerLeg = new THREE.Mesh(lowerLegGeo, rightLegMat);
    rLowerLeg.position.y = -0.19;
    rLowerLeg.castShadow = castShadow;
    const rFoot = new THREE.Mesh(footGeo, rightLegMat);
    rFoot.position.set(0, -0.45, 0.02);
    rFoot.castShadow = castShadow;
    rightShin.add(rLowerLeg, rFoot);
    rightLeg.position.set(0.24, 1.0, 0);
    rightLeg.add(rUpperLeg, rightShin);

    body.add(torso, leftLeg, rightLeg);
  }

  // Accessories
  const accId = cfg.accessory;
  if (accId === 'cap') {
    const crownGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.2, 20);
    const brimGeo = createBevelBlock(0.56, 0.04, 0.38, 0.015);
    const btnGeo = new THREE.SphereGeometry(0.045, 10, 10);
    disposableGeos.push(crownGeo, brimGeo, btnGeo);
    const crown = new THREE.Mesh(crownGeo, accPrimaryMat);
    crown.position.set(0, 0.32, 0);
    crown.castShadow = castShadow;
    const brim = new THREE.Mesh(brimGeo, accAccentMat);
    brim.position.set(0, 0.23, 0.24);
    brim.rotation.x = 0.08;
    const btn = new THREE.Mesh(btnGeo, accMetalMat);
    btn.position.set(0, 0.43, 0);
    head.add(crown, brim, btn);
  } else if (accId === 'shades') {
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
    const leftArmMesh = new THREE.Mesh(armGeo, accPrimaryMat);
    leftArmMesh.position.set(-0.27, 0.05, 0.07);
    const rightArmMesh = new THREE.Mesh(armGeo, accPrimaryMat);
    rightArmMesh.position.set(0.27, 0.05, 0.07);
    head.add(leftLens, rightLens, bridge, leftArmMesh, rightArmMesh);
  } else if (accId === 'headphones') {
    const bandGeo = new THREE.TorusGeometry(0.35, 0.038, 12, 28, Math.PI);
    const cupGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.09, 18);
    const ringGeo = new THREE.TorusGeometry(0.11, 0.018, 10, 20);
    disposableGeos.push(bandGeo, cupGeo, ringGeo);
    const band = new THREE.Mesh(bandGeo, accPrimaryMat);
    band.position.set(0, 0.04, 0);
    const leftCup = new THREE.Mesh(cupGeo, accPrimaryMat);
    leftCup.rotation.z = Math.PI / 2;
    leftCup.position.set(-0.34, 0.02, 0);
    const rightCup = new THREE.Mesh(cupGeo, accPrimaryMat);
    rightCup.rotation.z = Math.PI / 2;
    rightCup.position.set(0.34, 0.02, 0);
    const leftRing = new THREE.Mesh(ringGeo, accAccentMat);
    leftRing.rotation.y = Math.PI / 2;
    leftRing.position.set(-0.388, 0.02, 0);
    const rightRing = new THREE.Mesh(ringGeo, accAccentMat);
    rightRing.rotation.y = Math.PI / 2;
    rightRing.position.set(0.388, 0.02, 0);
    head.add(band, leftCup, rightCup, leftRing, rightRing);
  } else if (accId === 'backpack') {
    const mainGeo = createBevelBlock(0.68, 0.78, 0.28, 0.04);
    const pocketGeo = createBevelBlock(0.54, 0.34, 0.14, 0.03);
    const buckleGeo = new THREE.BoxGeometry(0.14, 0.06, 0.04);
    disposableGeos.push(mainGeo, pocketGeo, buckleGeo);
    const mainMesh = new THREE.Mesh(mainGeo, accPrimaryMat);
    mainMesh.position.set(0, 0.04, -0.37);
    mainMesh.castShadow = castShadow;
    const pocketMesh = new THREE.Mesh(pocketGeo, accAccentMat);
    pocketMesh.position.set(0, -0.14, -0.5);
    const buckleMesh = new THREE.Mesh(buckleGeo, accMetalMat);
    buckleMesh.position.set(0, 0.05, -0.51);
    torso.add(mainMesh, pocketMesh, buckleMesh);
  } else if (accId === 'crown') {
    const bandGeo = new THREE.CylinderGeometry(0.32, 0.3, 0.14, 16);
    const spikeGeo = new THREE.ConeGeometry(0.065, 0.16, 4);
    disposableGeos.push(bandGeo, spikeGeo);
    const band = new THREE.Mesh(bandGeo, accGoldMat);
    band.position.set(0, 0.33, 0);
    band.castShadow = castShadow;
    head.add(band);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, accGoldMat);
      spike.position.set(Math.cos(angle) * 0.25, 0.46, Math.sin(angle) * 0.25);
      spike.rotation.y = -angle;
      spike.castShadow = castShadow;
      head.add(spike);
    }
  } else if (accId === 'tophat') {
    const brimGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.04, 22);
    const bodyGeo = new THREE.CylinderGeometry(0.28, 0.26, 0.38, 22);
    const ribbonGeo = new THREE.CylinderGeometry(0.272, 0.268, 0.07, 22);
    disposableGeos.push(brimGeo, bodyGeo, ribbonGeo);
    const brim = new THREE.Mesh(brimGeo, accPrimaryMat);
    brim.position.set(0, 0.29, 0);
    const hatBody = new THREE.Mesh(bodyGeo, accPrimaryMat);
    hatBody.position.set(0, 0.49, 0);
    const ribbon = new THREE.Mesh(ribbonGeo, accMetalMat);
    ribbon.position.set(0, 0.34, 0);
    head.add(brim, hatBody, ribbon);
  }

  body.scale.set(
    cfg.widthScale || 1,
    cfg.heightScale || 1,
    cfg.widthScale || 1
  );
  root.add(body);

  return {
    root,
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
    headMat,
    torsoMat,
    leftArmMat,
    rightArmMat,
    leftLegMat,
    rightLegMat,
    faceMat,
    faceTex,
    disposableGeos,
    disposableMats,
  };
}

export function animateAvatarRig(
  rig: BuiltAvatarRig,
  anim: AvatarConfig['animation'],
  elapsed: number,
  delta: number
): void {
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

export function disposeAvatarRig(rig: BuiltAvatarRig): void {
  rig.disposableGeos.forEach((g) => g.dispose());
  rig.disposableMats.forEach((m) => m.dispose());
  rig.faceTex.dispose();
}
