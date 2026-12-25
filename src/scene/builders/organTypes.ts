import * as THREE from 'three';
import type { AnatomyPartId } from '../anatomyData';
import { createContactShadowTexture } from '../tissueTextures';

export interface OrganUpdateContext {
  dt: number;
  elapsed: number;
  simValue: number;
  playing: boolean;
  transparency: number;
  showFlow: boolean;
  selectedPartId: AnatomyPartId | null;
  hoveredPartId: AnatomyPartId | null;
  onBeatPhase?: (beat: 'lub' | 'dub') => void;
  onEcgSample?: (value: number) => void;
}

export interface BuiltOrgan {
  root: THREE.Group;
  wallMaterials: THREE.MeshPhysicalMaterial[];
  flowGroups: THREE.Object3D[];
  hitMeshes?: THREE.Mesh[];
  setShowCoronary?: (visible: boolean) => void;
  update: (ctx: OrganUpdateContext) => void;
  dispose: () => void;
}

export interface ResourceTracker {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  trackMaps: (maps: { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }) => void;
  disposeAll: () => void;
}

export function createResourceTracker(): ResourceTracker {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  return {
    trackGeo<T extends THREE.BufferGeometry>(g: T): T {
      geos.push(g);
      return g;
    },
    trackMat<T extends THREE.Material>(m: T): T {
      mats.push(m);
      return m;
    },
    trackTex<T extends THREE.Texture>(t: T): T {
      texs.push(t);
      return t;
    },
    trackMaps(maps) {
      texs.push(maps.map, maps.normalMap, maps.roughnessMap);
    },
    disposeAll() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

// Natural matte-organic tissue hook (no artificial glowing rim light)
export function applySubsurfaceGlow(
  mat: THREE.MeshPhysicalMaterial,
  _hexColor: number,
  _strength = 0,
): THREE.MeshPhysicalMaterial {
  return mat;
}

export function bakeVertexColors(
  geo: THREE.BufferGeometry,
  colorFn: (x: number, y: number, z: number, nx: number, ny: number, nz: number, out: THREE.Color) => void,
): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    colorFn(
      pos.getX(i),
      pos.getY(i),
      pos.getZ(i),
      nrm ? nrm.getX(i) : 0,
      nrm ? nrm.getY(i) : 1,
      nrm ? nrm.getZ(i) : 0,
      col,
    );
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function deformSphere(
  radius: number,
  widthSegs: number,
  heightSegs: number,
  deformer: (v: THREE.Vector3) => void,
): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    deformer(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildTaperedTube(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radiusStart: number,
  radiusEnd: number,
  radialSegments = 24,
  bulge?: (t: number, theta: number) => number,
  uvRepeat = 2.0,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const vertexCount = (tubularSegments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    const rBase = THREE.MathUtils.lerp(radiusStart, radiusEnd, t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const r = rBase * (bulge ? bulge(t, v) : 1.0);
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const idx = i * (radialSegments + 1) + j;
      positions[idx * 3] = P.x + r * (cos * N.x + sin * B.x);
      positions[idx * 3 + 1] = P.y + r * (cos * N.y + sin * B.y);
      positions[idx * 3 + 2] = P.z + r * (cos * N.z + sin * B.z);
      uvs[idx * 2] = t * uvRepeat;
      uvs[idx * 2 + 1] = j / radialSegments;
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// True anatomical biconcave red blood cell (erythrocyte) geometry
export function buildErythrocyteGeometry(radius = 0.11): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI;
    const x = Math.sin(a) * radius;
    const rNorm = x / radius;
    // Concave dimple at center, plump donut rim near rNorm = 0.72
    const thickness = radius * (0.14 + 0.34 * Math.pow(rNorm, 2) - 0.16 * Math.pow(rNorm, 4));
    const y = Math.cos(a) * thickness * 1.45;
    pts.push(new THREE.Vector2(Math.max(0.002, x), y));
  }
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createSurgicalStage(
  tracker: ResourceTracker,
  _maxAnisotropy: number,
  y = -2.15,
  radius = 3.5,
): THREE.Group {
  const stage = new THREE.Group();
  stage.position.y = y;

  const shadowTex = tracker.trackTex(createContactShadowTexture());
  const shadowGeo = tracker.trackGeo(new THREE.PlaneGeometry(radius * 1.45, radius * 1.45));
  const shadowMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  stage.add(shadow);

  return stage;
}

export interface FlowTrack {
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
  scale: number;
}

const _flowPos = new THREE.Vector3();
const _flowTan = new THREE.Vector3();
const _flowDummy = new THREE.Object3D();

export function updateInstancedFlow(
  mesh: THREE.InstancedMesh,
  tracks: FlowTrack[],
  progress: number,
  pulseScale = 1.0,
  alignToTangent = true,
): void {
  for (let i = 0; i < tracks.length; i++) {
    const tr = tracks[i];
    const u = (((tr.offset + progress * tr.speed) % 1) + 1) % 1;
    tr.curve.getPointAt(u, _flowPos);
    _flowDummy.position.copy(_flowPos);
    if (alignToTangent) {
      tr.curve.getTangentAt(u, _flowTan);
      _flowDummy.lookAt(_flowPos.x + _flowTan.x, _flowPos.y + _flowTan.y, _flowPos.z + _flowTan.z);
    }
    _flowDummy.scale.setScalar(tr.scale * pulseScale);
    _flowDummy.updateMatrix();
    mesh.setMatrixAt(i, _flowDummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

export function applyWallTransparency(
  wallMaterials: THREE.MeshPhysicalMaterial[],
  transparency: number,
): void {
  const opacity = 1.0 - THREE.MathUtils.clamp(transparency, 0, 0.88);
  for (let i = 0; i < wallMaterials.length; i++) {
    const m = wallMaterials[i];
    m.opacity = opacity;
    m.transparent = transparency > 0.01 || m.userData.alwaysTransparent === true;
    m.depthWrite = opacity > 0.62;
  }
}
