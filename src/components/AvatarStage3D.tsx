import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, RefreshCw } from 'lucide-react';
import { AvatarConfig, AvatarRigType } from '../types/roblox';
import {
  animateAvatarRig,
  buildAvatarRig,
  BuiltAvatarRig,
  disposeAvatarRig,
} from '../utils/avatarMeshBuilder';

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

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  [90, 165, 232].forEach((r) => {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  });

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

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e2024, 0.78);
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

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const pedestalTex = createPedestalTexture(maxAniso);
    const contactTex = createContactShadowTexture();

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
      color: 0x00b06f,
      emissive: 0x00b06f,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.85,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = -0.005;
    pedestalGroup.add(rimMesh);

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

    const avatarRoot = new THREE.Group();
    scene.add(avatarRoot);

    let rig: BuiltAvatarRig | null = null;

    const clearRig = () => {
      if (rig) {
        avatarRoot.remove(rig.root);
        disposeAvatarRig(rig);
        rig = null;
      }
    };

    const rebuildRig = () => {
      clearRig();
      rig = buildAvatarRig(configRef.current, {
        maxAniso,
        castShadow: !isSoftwareGl,
      });
      avatarRoot.add(rig.root);
    };

    const syncMaterialsAndScale = () => {
      if (!rig) return;
      const cfg = configRef.current;
      rig.headMat.color.set(cfg.skinColor);
      rig.torsoMat.color.set(cfg.shirtColor);
      rig.leftArmMat.color.set(cfg.skinColor);
      rig.rightArmMat.color.set(cfg.skinColor);
      rig.leftLegMat.color.set(cfg.pantsColor);
      rig.rightLegMat.color.set(cfg.pantsColor);
      rig.facePlane.visible = Boolean(cfg.showFace);

      rig.head.scale.setScalar(cfg.headScale || 1);
      rig.body.scale.set(
        cfg.widthScale || 1,
        cfg.heightScale || 1,
        cfg.widthScale || 1
      );
    };

    rebuildRigRef.current = rebuildRig;
    updateMaterialsRef.current = syncMaterialsAndScale;

    rebuildRig();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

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
        animateAvatarRig(rig, configRef.current.animation, elapsed, delta);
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
      clearRig();
      discGeo.dispose();
      discMat.dispose();
      baseGeo.dispose();
      baseMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      pedestalTex.dispose();
      contactTex.dispose();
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

  useEffect(() => {
    rebuildRigRef.current?.();
  }, [config.rig, config.accessory]);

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
    <div className="relative w-full h-full min-h-[300px] sm:min-h-[380px] rounded-xl overflow-hidden bg-[#131517] border border-white/[0.08]">
      <div ref={mountRef} className="w-full h-full touch-none" />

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

      <div className="absolute top-3 left-3 pointer-events-none">
        <span className="text-[12px] font-medium text-[#8a8d93]">
          {config.rig} Blocky Rig · Drag to orbit
        </span>
      </div>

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
