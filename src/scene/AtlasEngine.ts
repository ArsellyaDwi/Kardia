import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getAnatomyPart, type AnatomyPartId } from './anatomyData';
import type { BuiltOrgan } from './builders/organTypes';
import {
  buildBloodVesselOrgan,
  buildBrainOrgan,
  buildEarOrgan,
  buildEyeOrgan,
  buildHeartOrgan,
  buildLarynxOrgan,
  buildLungsOrgan,
  buildSpineOrgan,
} from './builders/organsCore';
import {
  buildBladderOrgan,
  buildIntestinesOrgan,
  buildKidneyOrgan,
  buildKneeOrgan,
  buildLiverOrgan,
  buildPancreasOrgan,
  buildSkullOrgan,
  buildStomachOrgan,
} from './builders/organsVisceral';
import { getOrganMeta, type OrganId } from './organsData';
import { getOrganParts, type OrganPartInfo } from './organPartsData';
import type { ProjectedPin } from '../components/OrganCalloutOverlay';

const _pointerNdc = new THREE.Vector2();
const _projVec = new THREE.Vector3();
const _localHit = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Preserves natural moist biological contours while keeping zero emissive glow
export function normalizeOrganMaterials(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (mat instanceof THREE.MeshPhysicalMaterial) {
        if (mat.userData.alwaysTransparent !== true) {
          mat.clearcoat = Math.min(mat.clearcoat, 0.38);
          mat.clearcoatRoughness = Math.max(mat.clearcoatRoughness, 0.28);
          mat.roughness = Math.max(mat.roughness, 0.38);
        }
        mat.emissiveIntensity = 0;
        mat.needsUpdate = true;
      } else if (mat instanceof THREE.MeshStandardMaterial) {
        mat.roughness = Math.max(mat.roughness, 0.42);
        mat.emissiveIntensity = 0;
        mat.needsUpdate = true;
      }
    }
  });
}

export function buildOrganById(id: OrganId, maxAnisotropy: number): BuiltOrgan {
  switch (id) {
    case 'heart':
      return buildHeartOrgan(maxAnisotropy);
    case 'blood-vessel':
      return buildBloodVesselOrgan(maxAnisotropy);
    case 'brain':
      return buildBrainOrgan(maxAnisotropy);
    case 'eye':
      return buildEyeOrgan(maxAnisotropy);
    case 'ear':
      return buildEarOrgan(maxAnisotropy);
    case 'spine':
      return buildSpineOrgan(maxAnisotropy);
    case 'lungs':
      return buildLungsOrgan(maxAnisotropy);
    case 'larynx':
      return buildLarynxOrgan(maxAnisotropy);
    case 'stomach':
      return buildStomachOrgan(maxAnisotropy);
    case 'liver':
      return buildLiverOrgan(maxAnisotropy);
    case 'pancreas':
      return buildPancreasOrgan(maxAnisotropy);
    case 'intestines':
      return buildIntestinesOrgan(maxAnisotropy);
    case 'kidney':
      return buildKidneyOrgan(maxAnisotropy);
    case 'bladder':
      return buildBladderOrgan(maxAnisotropy);
    case 'skull':
      return buildSkullOrgan(maxAnisotropy);
    case 'knee':
      return buildKneeOrgan(maxAnisotropy);
  }
}

export interface AtlasEngineCallbacks {
  onSelectHeartPart: (partId: AnatomyPartId | null) => void;
  onSelectOrganPart?: (part: OrganPartInfo | null) => void;
  onProjectPins?: (pins: ProjectedPin[], width: number, height: number) => void;
  onBeatPhase?: (beat: 'lub' | 'dub') => void;
  onEcgSample?: (value: number) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export class AtlasEngine {
  private container: HTMLElement;
  private callbacks: AtlasEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  private activeOrganId: OrganId = 'heart';
  private activeOrgan: BuiltOrgan;

  private raycaster = new THREE.Raycaster();
  private surfaceRaycaster = new THREE.Raycaster();
  private hoveredPartId: AnatomyPartId | null = null;
  private selectedPartId: AnatomyPartId | null = null;
  private selectedOrganPartId: string | null = null;
  private customAnchorLocal: THREE.Vector3 | null = null;
  private lastRaycastTime = 0;
  private pointerDownPos = { x: 0, y: 0 };

  // Simulation controls
  private playing = true;
  private simValue = 72;
  private transparency = 0;
  private showFlow = true;
  private showCoronary = true;

  private activeTransition: {
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } | null = null;

  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  constructor(container: HTMLElement, initialOrgan: OrganId, callbacks: AtlasEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.activeOrganId = initialOrgan;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // Soft calm medical blue backdrop for crisp organic contrast
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x18304b);
    this.scene.fog = new THREE.FogExp2(0x18304b, 0.024);

    // Essential RoomEnvironment PMREM for realistic moist tissue clearcoat reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    const initMeta = getOrganMeta(initialOrgan);
    this.simValue = initMeta.simDefault;
    const distScale = this.computeDistanceScale(aspect);
    this.camera = new THREE.PerspectiveCamera(this.computeResponsiveFov(aspect), aspect, 0.2, 80);
    this.camera.position.set(
      initMeta.defaultCamPos[0] * distScale,
      initMeta.defaultCamPos[1] * distScale,
      initMeta.defaultCamPos[2] * distScale,
    );

    // Mobile touch-friendly OrbitControls (1 finger orbit, 2 finger pinch zoom)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...initMeta.defaultTarget);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 18;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.rotateSpeed = 0.8;
    this.controls.zoomSpeed = 0.92;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.activeTransition = null;
    });

    this.raycaster.layers.set(1);

    // Balanced museum-grade anatomy lighting for lifelike fold & crevice depth (no glowing lights)
    const hemi = new THREE.HemisphereLight(0xf4f7fc, 0x20232a, 0.86);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.08);
    keyLight.position.set(5.4, 7.8, 6.2);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      const d = 4.8;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdce8f5, 0.56);
    fillLight.position.set(-5.2, 1.0, 4.4);
    this.scene.add(fillLight);

    const backLight = new THREE.DirectionalLight(0xd0e2f6, 0.72);
    backLight.position.set(-2.0, 3.8, -6.2);
    this.scene.add(backLight);

    // Build initial organ & normalize materials so nothing glows artificially
    this.activeOrgan = buildOrganById(initialOrgan, this.maxAnisotropy);
    normalizeOrganMaterials(this.activeOrgan.root);
    this.scene.add(this.activeOrgan.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost, false);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.lastTime = performance.now();
    this.tick();
  }

  private computeResponsiveFov(aspect: number): number {
    if (aspect < 0.72) return 48;
    if (aspect < 1.0) return 44;
    return 38;
  }

  private computeDistanceScale(aspect: number): number {
    if (aspect < 0.62) return 1.42;
    if (aspect < 0.85) return 1.26;
    if (aspect < 1.1) return 1.12;
    return 1.0;
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    this.camera.fov = this.computeResponsiveFov(aspect);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updatePointer(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private getClickableMeshes(): THREE.Mesh[] {
    const meshes: THREE.Mesh[] = [];
    this.activeOrgan.root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh) return;
      const mat = m.material as THREE.Material;
      if (mat instanceof THREE.MeshBasicMaterial) return; // skip contact shadow & subtle flow guides
      meshes.push(m);
    });
    return meshes;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const now = performance.now();
    if (now - this.lastRaycastTime < 55) return;
    this.lastRaycastTime = now;

    this.updatePointer(e);
    if (this.activeOrgan.hitMeshes?.length) {
      this.raycaster.setFromCamera(_pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.activeOrgan.hitMeshes, false);
      const nextHover = hits.length > 0 ? (hits[0].object.userData.partId as AnatomyPartId) : null;
      if (nextHover !== this.hoveredPartId) {
        this.hoveredPartId = nextHover;
        this.renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      }
      return;
    }

    this.surfaceRaycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.surfaceRaycaster.intersectObjects(this.getClickableMeshes(), false);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 144) return;

    this.updatePointer(e);

    // Heart uses precise anatomical part hit meshes
    if (this.activeOrganId === 'heart' && this.activeOrgan.hitMeshes?.length) {
      this.raycaster.setFromCamera(_pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.activeOrgan.hitMeshes, false);
      if (hits.length > 0) {
        const partId = hits[0].object.userData.partId as AnatomyPartId;
        this.selectHeartPart(partId, true);
        const parts = getOrganParts('heart');
        const matched = parts.find((p) => p.id === partId) ?? parts[0];
        if (matched) {
          this.selectedOrganPartId = matched.id;
          this.customAnchorLocal = this.activeOrgan.root.worldToLocal(hits[0].point.clone());
          this.callbacks.onSelectOrganPart?.(matched);
        }
        return;
      }
    }

    // All other 15 organs: raycast real 3D mesh surface and point arrow right where user clicked!
    const parts = getOrganParts(this.activeOrganId);
    if (!parts.length) return;
    this.surfaceRaycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.surfaceRaycaster.intersectObjects(this.getClickableMeshes(), false);
    if (hits.length > 0) {
      _localHit.copy(hits[0].point);
      this.activeOrgan.root.worldToLocal(_localHit);

      let nearest = parts[0];
      let bestDistSq = Infinity;
      for (let i = 0; i < parts.length; i++) {
        const a = parts[i].anchor;
        const ddx = _localHit.x - a[0];
        const ddy = _localHit.y - a[1];
        const ddz = _localHit.z - a[2];
        const distSq = ddx * ddx + ddy * ddy + ddz * ddz;
        if (distSq < bestDistSq) {
          bestDistSq = distSq;
          nearest = parts[i];
        }
      }
      this.selectOrganPart(nearest, _localHit.clone());
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.callbacks.onContextLost();
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextRestored();
    this.lastTime = performance.now();
    this.tick();
  };

  public loadOrgan(organId: OrganId): void {
    if (organId === this.activeOrganId || this.disposed) return;

    // Cleanly remove and dispose previous organ GPU resources
    this.scene.remove(this.activeOrgan.root);
    this.activeOrgan.dispose();

    this.activeOrganId = organId;
    this.hoveredPartId = null;
    this.selectedPartId = null;
    this.selectedOrganPartId = null;
    this.customAnchorLocal = null;
    this.renderer.domElement.style.cursor = 'grab';
    this.callbacks.onSelectHeartPart(null);
    this.callbacks.onSelectOrganPart?.(null);

    const meta = getOrganMeta(organId);
    this.simValue = meta.simDefault;
    this.activeOrgan = buildOrganById(organId, this.maxAnisotropy);
    normalizeOrganMaterials(this.activeOrgan.root);
    this.activeOrgan.setShowCoronary?.(this.showCoronary);
    this.scene.add(this.activeOrgan.root);

    this.resetCamera();
  }

  public setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  public setSimValue(value: number): void {
    const meta = getOrganMeta(this.activeOrganId);
    this.simValue = THREE.MathUtils.clamp(value, meta.simMin, meta.simMax);
  }

  public setTransparency(value: number): void {
    this.transparency = THREE.MathUtils.clamp(value, 0, 0.85);
  }

  public setShowFlow(visible: boolean): void {
    this.showFlow = visible;
  }

  public setShowCoronary(visible: boolean): void {
    this.showCoronary = visible;
    this.activeOrgan.setShowCoronary?.(visible);
  }

  public resetCamera(): void {
    const meta = getOrganMeta(this.activeOrganId);
    const aspect =
      Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    const distScale = this.computeDistanceScale(aspect);

    this.activeTransition = {
      pos: new THREE.Vector3(
        meta.defaultCamPos[0] * distScale,
        meta.defaultCamPos[1] * distScale,
        meta.defaultCamPos[2] * distScale,
      ),
      target: new THREE.Vector3(...meta.defaultTarget),
    };
  }

  public selectOrganPart(part: OrganPartInfo | null, customLocal?: THREE.Vector3): void {
    this.selectedOrganPartId = part?.id ?? null;
    this.customAnchorLocal = customLocal ?? null;
    this.callbacks.onSelectOrganPart?.(part);

    if (part && this.activeOrganId === 'heart') {
      const heartIds: AnatomyPartId[] = [
        'left-ventricle',
        'right-ventricle',
        'left-atrium',
        'right-atrium',
        'aorta',
        'pulmonary-artery',
        'superior-vena-cava',
        'inferior-vena-cava',
        'pulmonary-veins',
        'coronary-arteries',
      ];
      if (heartIds.includes(part.id as AnatomyPartId)) {
        this.selectedPartId = part.id as AnatomyPartId;
      }
    }

    if (part) {
      const anchor = customLocal ?? new THREE.Vector3(...part.anchor);
      const camDir = this.camera.position.clone().sub(this.controls.target).normalize();
      const aspect =
        Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
      const dist = 4.9 * Math.min(1.32, this.computeDistanceScale(aspect));
      this.activeTransition = {
        target: anchor.clone().multiplyScalar(0.55),
        pos: anchor.clone().multiplyScalar(0.42).add(camDir.multiplyScalar(dist)),
      };
    } else if (this.activeOrganId === 'heart') {
      this.selectedPartId = null;
      this.callbacks.onSelectHeartPart(null);
    }
  }

  public selectHeartPart(id: AnatomyPartId | null, moveCamera = true): void {
    if (this.activeOrganId !== 'heart') return;
    this.selectedPartId = id;
    this.callbacks.onSelectHeartPart(id);

    if (id && moveCamera) {
      const info = getAnatomyPart(id);
      if (info) {
        const aspect =
          Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
        const distScale = Math.min(1.3, this.computeDistanceScale(aspect));
        this.activeTransition = {
          pos: new THREE.Vector3(
            info.focusPos[0] * distScale,
            info.focusPos[1] * distScale,
            info.focusPos[2] * distScale,
          ),
          target: new THREE.Vector3(...info.focusTarget),
        };
      }
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    if (this.playing) this.elapsed += dt;

    this.activeOrgan.update({
      dt,
      elapsed: this.elapsed,
      simValue: this.simValue,
      playing: this.playing,
      transparency: this.transparency,
      showFlow: this.showFlow,
      selectedPartId: this.selectedPartId,
      hoveredPartId: this.hoveredPartId,
      onBeatPhase: this.callbacks.onBeatPhase,
      onEcgSample: this.callbacks.onEcgSample,
    });

    if (this.activeTransition) {
      const lambda = this.isSoftwareGl ? 18 : 5.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.activeTransition.pos.x, lambda, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.activeTransition.pos.y, lambda, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.activeTransition.pos.z, lambda, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.activeTransition.target.x, lambda, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.activeTransition.target.y, lambda, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.activeTransition.target.z, lambda, dt);

      if (
        this.camera.position.distanceTo(this.activeTransition.pos) < 0.035 &&
        this.controls.target.distanceTo(this.activeTransition.target) < 0.035
      ) {
        this.activeTransition = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // Project 3D organ anchors into crisp live 2D pointer arrows
    if (this.callbacks.onProjectPins) {
      const width = Math.max(1, this.container.clientWidth);
      const height = Math.max(1, this.container.clientHeight);
      const parts = getOrganParts(this.activeOrganId);
      const pins: ProjectedPin[] = new Array(parts.length);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (this.selectedOrganPartId === p.id && this.customAnchorLocal) {
          _projVec.copy(this.customAnchorLocal);
        } else {
          _projVec.set(p.anchor[0], p.anchor[1], p.anchor[2]);
        }
        this.activeOrgan.root.localToWorld(_projVec);
        _projVec.project(this.camera);
        pins[i] = {
          id: p.id,
          sx: (_projVec.x * 0.5 + 0.5) * width,
          sy: (-_projVec.y * 0.5 + 0.5) * height,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        };
      }
      this.callbacks.onProjectPins(pins, width, height);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.activeOrgan.dispose();
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
