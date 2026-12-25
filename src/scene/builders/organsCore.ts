import * as THREE from 'three';
import { buildHeartAssembly } from '../buildHeart';
import {
  createBoneMaps,
  createBrainCortexMaps,
  createIrisTexture,
  createLungMaps,
  createMucosaMaps,
  createScleraMaps,
  createVesselMaps,
} from '../tissueTextures';
import {
  applySubsurfaceGlow,
  applyWallTransparency,
  bakeVertexColors,
  buildErythrocyteGeometry,
  buildTaperedTube,
  createResourceTracker,
  createSurgicalStage,
  deformSphere,
  updateInstancedFlow,
  type BuiltOrgan,
  type FlowTrack,
} from './organTypes';

// ---------------------------------------------------------------------------
// 01. JANTUNG (High-detail beating heart + enhanced wet SSS glow on wall materials)
// ---------------------------------------------------------------------------
export function buildHeartOrgan(maxAnisotropy: number): BuiltOrgan {
  const heart = buildHeartAssembly(maxAnisotropy);
  heart.wallMaterials.forEach((m) => {
    m.clearcoat = 0.28;
    m.clearcoatRoughness = 0.38;
    m.roughness = Math.max(m.roughness, 0.42);
    m.emissiveIntensity = 0;
  });

  let cyclePhase = 0;
  let lastLub = false;
  let lastDub = false;
  let flowProgress = 0;
  let lastEcgTime = 0;
  let curTrans = 0;

  const sampleEcg = (p: number): number => {
    const g = (x: number, c: number, w: number, a: number) => a * Math.exp(-Math.pow((x - c) / w, 2));
    return (
      g(p, 0.14, 0.032, 0.22) +
      g(p, 0.24, 0.012, -0.18) +
      g(p, 0.275, 0.014, 1.0) +
      g(p, 0.31, 0.014, -0.32) +
      g(p, 0.56, 0.055, 0.32)
    );
  };

  return {
    root: heart.root,
    wallMaterials: heart.wallMaterials,
    flowGroups: [heart.bloodFlowGroup],
    hitMeshes: heart.hitMeshes,
    setShowCoronary: (visible: boolean) => {
      heart.coronaryGroup.visible = visible;
    },
    update(ctx) {
      const bps = ctx.simValue / 60;
      let atrial = 0;
      let ventric = 0;

      if (ctx.playing) {
        const prev = cyclePhase;
        cyclePhase = (cyclePhase + ctx.dt * bps) % 1;
        if (cyclePhase < prev) {
          lastLub = false;
          lastDub = false;
        }
        if (cyclePhase >= 0.25 && !lastLub) {
          lastLub = true;
          ctx.onBeatPhase?.('lub');
        }
        if (cyclePhase >= 0.52 && !lastDub) {
          lastDub = true;
          ctx.onBeatPhase?.('dub');
        }
        if (ctx.elapsed - lastEcgTime > 0.032) {
          lastEcgTime = ctx.elapsed;
          ctx.onEcgSample?.(sampleEcg(cyclePhase));
        }

        atrial = Math.exp(-Math.pow((cyclePhase - 0.16) / 0.075, 2));
        const vMain = Math.exp(-Math.pow((cyclePhase - 0.31) / 0.085, 2));
        const vRecoil = 0.28 * Math.exp(-Math.pow((cyclePhase - 0.54) / 0.06, 2));
        ventric = Math.min(1.0, vMain + vRecoil);
        flowProgress += ctx.dt * bps * 0.55 * (1.0 + ventric * 1.45);
      }

      const aScale = 1.0 - atrial * 0.048;
      heart.atriumGroup.scale.set(aScale, 1.0 + atrial * 0.02, aScale);
      const vXZ = 1.0 - ventric * 0.062;
      const vY = 1.0 + ventric * 0.032;
      heart.ventricleGroup.scale.set(vXZ, vY, vXZ);
      heart.coronaryGroup.scale.set(vXZ, vY, vXZ);
      heart.heartGroup.position.y = 0.2 + Math.sin(ctx.elapsed * 1.2) * 0.045 - ventric * 0.03;

      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(heart.wallMaterials, curTrans);

      heart.bloodFlowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) {
        updateInstancedFlow(
          heart.redBloodMesh,
          heart.redTracks.map((t) => ({ curve: t.curve, offset: t.offset, speed: t.speed / 0.22, scale: t.scale })),
          flowProgress,
          0.9 + ventric * 0.22,
          true,
        );
        updateInstancedFlow(
          heart.blueBloodMesh,
          heart.blueTracks.map((t) => ({ curve: t.curve, offset: t.offset, speed: t.speed / 0.22, scale: t.scale })),
          flowProgress,
          0.9 + ventric * 0.18,
          true,
        );
      }

      heart.partMaterials.forEach((mats, id) => {
        const targetEm = id === ctx.selectedPartId ? 0.35 : id === ctx.hoveredPartId ? 0.16 : 0;
        mats.forEach((mat) => {
          mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, targetEm, 9, ctx.dt);
        });
      });
    },
    dispose: () => heart.dispose(),
  };
}

// ---------------------------------------------------------------------------
// 02. PEMBULUH & KATUP (3-layer histological cutaway, biconcave erythrocytes, cupped valve)
// ---------------------------------------------------------------------------
export function buildBloodVesselOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.1, 3.6));

  const artMaps = createVesselMaps(maxAnisotropy, 101, [172, 42, 46]);
  const veinMaps = createVesselMaps(maxAnisotropy, 202, [52, 78, 142]);
  const mediaMaps = createMucosaMaps(maxAnisotropy, 319, [196, 86, 82], 3.4, 4);
  tracker.trackMaps(artMaps);
  tracker.trackMaps(veinMaps);
  tracker.trackMaps(mediaMaps);

  const wallMaterials: THREE.MeshPhysicalMaterial[] = [];
  const artOuterMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: artMaps.map,
        normalMap: artMaps.normalMap,
        normalScale: new THREE.Vector2(1.4, 1.4),
        roughnessMap: artMaps.roughnessMap,
        roughness: 0.36,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18,
        sheen: 0.38,
        sheenColor: new THREE.Color(0xff9b9b),
        side: THREE.DoubleSide,
      }),
    ),
    0xc92832,
    0.28,
  );
  const veinOuterMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: veinMaps.map,
        normalMap: veinMaps.normalMap,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughnessMap: veinMaps.roughnessMap,
        roughness: 0.4,
        clearcoat: 0.65,
        clearcoatRoughness: 0.22,
        sheen: 0.32,
        sheenColor: new THREE.Color(0x9bc4ff),
        side: THREE.DoubleSide,
      }),
    ),
    0x3b6cb8,
    0.22,
  );
  wallMaterials.push(artOuterMat, veinOuterMat);

  const muscleMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: mediaMaps.map,
      normalMap: mediaMaps.normalMap,
      roughnessMap: mediaMaps.roughnessMap,
      roughness: 0.46,
      clearcoat: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  const intimaMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8a8a4,
      normalMap: artMaps.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.22,
      clearcoat: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  const veinInnerMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x8aaee2,
      normalMap: veinMaps.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.26,
      clearcoat: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  const valveMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf2f6ff,
        roughness: 0.16,
        clearcoat: 0.92,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
      }),
    ),
    0x9bc8ff,
    0.35,
  );

  // Subtle curved organic cutaway artery & vein with concentric tunica layers
  const arteryGroup = new THREE.Group();
  arteryGroup.position.set(-1.32, 0, 0);
  arteryGroup.rotation.z = -0.05;
  const thetaLen = Math.PI * 1.44;
  const thetaStart = Math.PI * 0.78;
  const artLen = 3.35;

  const makeCutawayWall = (r: number, len: number, mat: THREE.Material) =>
    new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(r, r * 1.03, len, 48, 20, true, thetaStart, thetaLen)),
      mat,
    );
  const artExt = makeCutawayWall(0.8, artLen, artOuterMat);
  const artMid = makeCutawayWall(0.67, artLen + 0.02, muscleMat);
  const artInt = makeCutawayWall(0.54, artLen + 0.04, intimaMat);

  const artCapTop = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(0.54, 0.8, 42, 1, thetaStart, thetaLen)),
    muscleMat,
  );
  artCapTop.rotation.x = -Math.PI / 2;
  artCapTop.position.y = artLen / 2;
  const artCapBot = artCapTop.clone();
  artCapBot.position.y = -artLen / 2;
  artCapBot.scale.setScalar(1.03);
  arteryGroup.add(artExt, artMid, artInt, artCapTop, artCapBot);
  root.add(arteryGroup);

  // Cutaway Vein with sculpted cupped bicuspid valve pockets
  const veinGroup = new THREE.Group();
  veinGroup.position.set(1.32, 0, 0);
  veinGroup.rotation.z = 0.05;
  const veinExt = makeCutawayWall(0.88, artLen, veinOuterMat);
  const veinInt = makeCutawayWall(0.76, artLen + 0.03, veinInnerMat);
  const veinCapTop = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(0.76, 0.88, 42, 1, thetaStart, thetaLen)),
    veinInnerMat,
  );
  veinCapTop.rotation.x = -Math.PI / 2;
  veinCapTop.position.y = artLen / 2;
  const veinCapBot = veinCapTop.clone();
  veinCapBot.position.y = -artLen / 2;
  veinCapBot.scale.setScalar(1.03);
  veinGroup.add(veinExt, veinInt, veinCapTop, veinCapBot);

  // Cupped semilunar pocket leaflets
  const cuspGeo = tracker.trackGeo(
    deformSphere(0.42, 28, 18, (v) => {
      v.y *= 1.48;
      v.z *= 0.42;
      v.x *= 1.02;
      // Cup inner pocket face outward toward wall
      v.z -= (1.0 - Math.abs(v.x) / 0.45) * 0.14 * (v.y < 0.3 ? 1 : 0.3);
    }),
  );
  const leftCuspPivot = new THREE.Group();
  leftCuspPivot.position.set(-0.68, -0.15, 0);
  const leftCusp = new THREE.Mesh(cuspGeo, valveMat);
  leftCusp.position.set(0.32, 0.48, 0);
  leftCuspPivot.add(leftCusp);

  const rightCuspPivot = new THREE.Group();
  rightCuspPivot.position.set(0.68, -0.15, 0);
  const rightCusp = new THREE.Mesh(cuspGeo, valveMat);
  rightCusp.position.set(-0.32, 0.48, 0);
  rightCuspPivot.add(rightCusp);
  veinGroup.add(leftCuspPivot, rightCuspPivot);
  root.add(veinGroup);

  // Realistic biconcave Erythrocytes (donuts with dimple!)
  const flowGroup = new THREE.Group();
  const rbcGeo = tracker.trackGeo(buildErythrocyteGeometry(0.115));
  const redMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd91c24,
        emissive: 0x6b0810,
        emissiveIntensity: 0.42,
        roughness: 0.2,
        clearcoat: 0.92,
      }),
    ),
    0xff4248,
    0.45,
  );
  const blueMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b6db8,
        emissive: 0x162f6b,
        emissiveIntensity: 0.38,
        roughness: 0.22,
        clearcoat: 0.9,
      }),
    ),
    0x6aa8ff,
    0.38,
  );

  const redTracks: FlowTrack[] = [];
  const blueTracks: FlowTrack[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i * 2.3999) % (Math.PI * 2);
    const rad = 0.06 + ((i * 7) % 10) * 0.036;
    redTracks.push({
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.32 + Math.cos(a) * rad, -1.78, Math.sin(a) * rad),
        new THREE.Vector3(-1.32 + Math.cos(a + 0.35) * rad * 0.92, 0, Math.sin(a + 0.35) * rad * 0.92),
        new THREE.Vector3(-1.32 + Math.cos(a + 0.7) * rad, 1.78, Math.sin(a + 0.7) * rad),
      ]),
      offset: i / 48,
      speed: 0.56 + (i % 5) * 0.06,
      scale: 0.8 + (i % 4) * 0.12,
    });
    const radV = 0.08 + ((i * 5) % 10) * 0.044;
    blueTracks.push({
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.32 + Math.cos(a) * radV, -1.78, Math.sin(a) * radV),
        new THREE.Vector3(1.32 + Math.cos(a) * radV * 0.44, 0.0, Math.sin(a) * radV * 0.44),
        new THREE.Vector3(1.32 + Math.cos(a) * radV, 1.78, Math.sin(a) * radV),
      ]),
      offset: i / 48,
      speed: 0.38 + (i % 4) * 0.04,
      scale: 0.8 + (i % 4) * 0.12,
    });
  }
  const redMesh = new THREE.InstancedMesh(rbcGeo, redMat, redTracks.length);
  const blueMesh = new THREE.InstancedMesh(rbcGeo, blueMat, blueTracks.length);
  flowGroup.add(redMesh, blueMesh);
  root.add(flowGroup);

  let phase = 0;
  let artFlow = 0;
  let veinFlow = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      const bps = ctx.simValue / 60;
      if (ctx.playing) phase = (phase + ctx.dt * bps) % 1;
      const pulse = Math.exp(-Math.pow((phase - 0.28) / 0.11, 2));
      const valveOpen = Math.sin(Math.min(1, Math.max(0, (phase - 0.1) / 0.58)) * Math.PI);

      arteryGroup.scale.set(1.0 + pulse * 0.095, 1.0, 1.0 + pulse * 0.095);
      const flapAngle = THREE.MathUtils.lerp(0.66, 0.05, valveOpen);
      leftCuspPivot.rotation.z = -flapAngle;
      rightCuspPivot.rotation.z = flapAngle;

      if (ctx.playing) {
        artFlow += ctx.dt * bps * (0.45 + pulse * 1.15);
        veinFlow += ctx.dt * bps * (0.1 + valveOpen * 0.88);
      }

      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);

      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) {
        updateInstancedFlow(redMesh, redTracks, artFlow, 1.0 + pulse * 0.12, true);
        updateInstancedFlow(blueMesh, blueTracks, veinFlow, 1.0, true);
      }
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 03. OTAK (64x48 deeply folded gyri/sulci with vertex-color AO, pial vessels, brainstem)
// ---------------------------------------------------------------------------
export function buildBrainOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.15, 3.6));

  const brainMaps = createBrainCortexMaps(maxAnisotropy);
  tracker.trackMaps(brainMaps);

  const cortexMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: brainMaps.map,
        normalMap: brainMaps.normalMap,
        normalScale: new THREE.Vector2(2.8, 2.8),
        roughnessMap: brainMaps.roughnessMap,
        vertexColors: true,
        roughness: 0.34,
        clearcoat: 0.82,
        clearcoatRoughness: 0.18,
        sheen: 0.4,
        sheenColor: new THREE.Color(0xf4bcc4),
      }),
    ),
    0xd45b68,
    0.26,
  );

  const cerebellumMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: brainMaps.map,
        normalMap: brainMaps.normalMap,
        normalScale: new THREE.Vector2(2.4, 0.7),
        color: 0xc28a82,
        roughness: 0.48,
        clearcoat: 0.38,
      }),
    ),
    0xa84852,
    0.2,
  );

  const stemMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdccac0,
      normalMap: brainMaps.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.42,
      clearcoat: 0.35,
    }),
  );

  const pialArtMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xa81c28, roughness: 0.25, clearcoat: 0.8 }),
  );
  const pialVeinMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x2f3b80, roughness: 0.28, clearcoat: 0.75 }),
  );

  const wallMaterials = [cortexMat];
  const brainGroup = new THREE.Group();
  brainGroup.position.y = 0.25;

  const makeHemisphere = (side: -1 | 1) => {
    const geo = tracker.trackGeo(
      deformSphere(1.0, 64, 48, (v) => {
        v.x *= 0.88;
        v.y *= 1.04;
        v.z *= 1.48;

        // Sharp medial longitudinal fissure wall
        const medial = v.x * side;
        if (medial < 0) v.x *= 0.14;

        // Prominent temporal lobe & Sylvian lateral fissure groove
        const temporal = Math.exp(-Math.pow((v.z + 0.08) / 0.56, 2) - Math.pow((v.y + 0.38) / 0.44, 2));
        if (medial > 0.08) v.x += side * temporal * 0.24;
        v.y -= temporal * 0.12;
        const sylvian = Math.exp(-Math.pow((v.y + 0.04 - v.z * 0.26) / 0.09, 2)) * (v.z > -0.25 && v.z < 0.78 ? 1 : 0);
        if (medial > 0.28) v.x -= side * sylvian * 0.14;

        if (v.z > 0.42) v.x *= 1.0 - (v.z - 0.42) * 0.2;
        if (v.y < -0.25) v.y *= 0.7;

        // High-frequency sculpted cortical gyri ridges & deep sulci valleys
        const g1 = Math.sin(v.z * 11.5 + Math.sin(v.y * 7.2 + v.x * 4.5) * 1.45);
        const g2 = Math.cos(v.x * 9.5 + v.y * 8.2 + Math.sin(v.z * 6.0) * 1.3);
        const fold = Math.abs(g1 * g2);
        const disp = -0.055 + Math.pow(fold, 0.52) * 0.088;
        v.multiplyScalar(1.0 + disp);
      }),
    );

    // Bake realistic dark plum-crimson crevice AO directly into sulci!
    bakeVertexColors(geo, (x, y, z, _nx, _ny, _nz, out) => {
      const g1 = Math.sin(z * 11.5 + Math.sin(y * 7.2 + x * 4.5) * 1.45);
      const g2 = Math.cos(x * 9.5 + y * 8.2 + Math.sin(z * 6.0) * 1.3);
      const ridge = Math.pow(Math.abs(g1 * g2), 0.5);
      const medDark = Math.abs(x) < 0.18 ? 0.62 : 1.0;
      const shade = (0.58 + ridge * 0.48) * medDark;
      out.setRGB(shade, shade * 0.88, shade * 0.88);
    });

    const mesh = new THREE.Mesh(geo, cortexMat);
    mesh.position.set(side * 0.12, 0.24, 0);
    mesh.castShadow = true;
    return mesh;
  };

  brainGroup.add(makeHemisphere(-1), makeHemisphere(1));

  // Raised branching Middle Cerebral Artery & sagittal pial vein wrapped around cortex
  [-1, 1].forEach((side) => {
    const mca = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.45, -0.15, 0.55),
      new THREE.Vector3(side * 0.96, 0.12, 0.25),
      new THREE.Vector3(side * 1.02, 0.45, -0.18),
      new THREE.Vector3(side * 0.84, 0.72, -0.68),
    ]);
    brainGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(mca, 24, 0.028, 0.01, 8)), pialArtMat));

    const branch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.96, 0.12, 0.25),
      new THREE.Vector3(side * 0.86, 0.68, 0.35),
      new THREE.Vector3(side * 0.52, 1.08, 0.22),
    ]);
    brainGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(branch, 18, 0.02, 0.008, 8)), pialArtMat));
  });
  const sssVein = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.58, 1.28),
    new THREE.Vector3(0, 1.28, 0.32),
    new THREE.Vector3(0, 1.18, -0.68),
    new THREE.Vector3(0, 0.32, -1.35),
  ]);
  brainGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(sssVein, 28, 0.022, 0.032, 8)), pialVeinMat));

  // Cerebellum with horizontal folia & vermis notch
  const cbGeo = tracker.trackGeo(
    deformSphere(0.58, 44, 34, (v) => {
      v.x *= 1.48;
      v.y *= 0.74;
      v.z *= 0.88;
      const vermis = 1.0 - 0.16 * Math.exp(-Math.pow(v.x / 0.18, 2));
      v.y *= vermis;
      v.multiplyScalar(1.0 + Math.sin(v.y * 38.0) * 0.035);
    }),
  );
  const cb = new THREE.Mesh(cbGeo, cerebellumMat);
  cb.position.set(0, -0.78, -0.82);
  brainGroup.add(cb);

  // Brainstem: Pons + Medulla + Olive bulges + optic chiasm stubs
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.35, -0.05),
    new THREE.Vector3(0, -0.78, -0.18),
    new THREE.Vector3(0, -1.32, -0.35),
    new THREE.Vector3(0, -1.92, -0.44),
  ]);
  const stem = new THREE.Mesh(
    tracker.trackGeo(
      buildTaperedTube(
        stemCurve,
        32,
        0.34,
        0.18,
        24,
        (t, th) =>
          (1 + 0.38 * Math.exp(-Math.pow((t - 0.3) / 0.18, 2)) * (0.8 + Math.cos(th) * 0.25)),
      ),
    ),
    stemMat,
  );
  brainGroup.add(stem);

  // Glowing internal white-matter neural pathways
  const flowGroup = new THREE.Group();
  const neuralPaths = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.75, 1.05),
      new THREE.Vector3(-0.82, 1.18, 0.2),
      new THREE.Vector3(-0.62, 0.65, -0.95),
      new THREE.Vector3(-0.22, -0.65, -0.25),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.35, 0.75, 1.05),
      new THREE.Vector3(0.82, 1.18, 0.2),
      new THREE.Vector3(0.62, 0.65, -0.95),
      new THREE.Vector3(0.22, -0.65, -0.25),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.95, 0.12, 0.45),
      new THREE.Vector3(-0.45, 0.46, 0.0),
      new THREE.Vector3(0.45, 0.46, 0.0),
      new THREE.Vector3(0.95, 0.12, 0.45),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.2, 0.1),
      new THREE.Vector3(0, -0.82, -0.2),
      new THREE.Vector3(0, -1.8, -0.42),
    ]),
  ];
  const pathMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0x62d8ff, transparent: true, opacity: 0.42 }),
  );
  neuralPaths.forEach((curve) => {
    flowGroup.add(new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(curve, 36, 0.014, 8, false)), pathMat));
  });
  const tracks: FlowTrack[] = [];
  neuralPaths.forEach((curve, pIdx) => {
    for (let k = 0; k < 6; k++) {
      tracks.push({ curve, offset: (k / 6 + pIdx * 0.17) % 1, speed: 0.44 + (pIdx % 3) * 0.12, scale: 0.8 + (k % 2) * 0.35 });
    }
  });
  const sparks = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.052, 12, 12)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xaef4ff })),
    tracks.length,
  );
  flowGroup.add(sparks);
  brainGroup.add(flowGroup);

  root.add(brainGroup);

  let progress = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) progress += ctx.dt * ctx.simValue * 0.85;
      brainGroup.position.y = 0.25 + Math.sin(ctx.elapsed * 1.1) * 0.04;
      brainGroup.scale.setScalar(1.0 + Math.sin(ctx.elapsed * 1.8 * ctx.simValue) * 0.012);

      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);

      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) {
        updateInstancedFlow(sparks, tracks, progress, 0.9 + Math.sin(ctx.elapsed * 7) * 0.22, false);
      }
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 04. BOLA MATA (Veined sclera, layered cornea + iris + crypts, retinal fundus, ribbon muscles)
// ---------------------------------------------------------------------------
export function buildEyeOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.05, 3.4));

  const scleraMaps = createScleraMaps(maxAnisotropy);
  const muscleMaps = createMucosaMaps(maxAnisotropy, 405, [172, 42, 48], 2.8, 10);
  tracker.trackMaps(scleraMaps);
  tracker.trackMaps(muscleMaps);

  const scleraMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: scleraMaps.map,
        normalMap: scleraMaps.normalMap,
        roughnessMap: scleraMaps.roughnessMap,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      }),
    ),
    0xd66868,
    0.22,
  );
  const irisTex = tracker.trackTex(createIrisTexture(maxAnisotropy));
  const irisMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      roughness: 0.28,
      clearcoat: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  const corneaMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6f4ff,
      roughness: 0.03,
      metalness: 0.02,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  corneaMat.userData.alwaysTransparent = true;

  const lensMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff0ff,
      emissive: 0x3b86c9,
      emissiveIntensity: 0.2,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
    }),
  );
  const muscleMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: muscleMaps.map,
        normalMap: muscleMaps.normalMap,
        roughness: 0.42,
        clearcoat: 0.45,
      }),
    ),
    0xc42832,
    0.24,
  );
  const tendonMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe8e0d8, roughness: 0.45, clearcoat: 0.3 }),
  );
  const nerveMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe8d0a2, normalMap: muscleMaps.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.46 }),
  );
  const retinaMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xd65e38, emissive: 0x5c1a08, emissiveIntensity: 0.35, roughness: 0.35, side: THREE.BackSide }),
  );

  const wallMaterials = [scleraMat];
  const globePivot = new THREE.Group();
  globePivot.position.y = 0.2;

  const sclera = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1.18, 56, 40)), scleraMat);
  sclera.rotation.y = Math.PI * 0.5;
  globePivot.add(sclera);

  // Inner warm amber-crimson retina fundus revealed with transparency
  const retina = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1.1, 36, 28)), retinaMat);
  globePivot.add(retina);

  // Posterior vascularized Optic Nerve
  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -1.08),
    new THREE.Vector3(-0.18, -0.06, -1.68),
    new THREE.Vector3(-0.38, -0.18, -2.35),
  ]);
  globePivot.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(nerveCurve, 22, 0.23, 0.19, 18)), nerveMat));

  // Concave radial Iris ring & dynamic Pupil
  const irisGeo = tracker.trackGeo(new THREE.RingGeometry(0.18, 0.54, 48, 2));
  const iris = new THREE.Mesh(irisGeo, irisMat);
  iris.position.z = 1.075;
  globePivot.add(iris);

  const pupil = new THREE.Mesh(
    tracker.trackGeo(new THREE.CircleGeometry(0.24, 36)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0x040507 })),
  );
  pupil.position.z = 1.068;
  globePivot.add(pupil);

  // Crystalline biconvex Lens behind pupil
  const lensGeo = tracker.trackGeo(new THREE.SphereGeometry(0.36, 32, 24));
  lensGeo.scale(1.0, 1.0, 0.42);
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.z = 0.72;
  globePivot.add(lens);

  // Glossy convex Cornea cap
  const cornea = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.64, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.46)),
    corneaMat,
  );
  cornea.rotation.x = Math.PI / 2;
  cornea.position.z = 0.82;
  globePivot.add(cornea);

  // 4 ribbon Rectus muscles + pearly tendon insertions
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((ang) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.78, Math.sin(ang) * 0.78, 0.86),
      new THREE.Vector3(Math.cos(ang) * 1.24, Math.sin(ang) * 1.24, 0.02),
      new THREE.Vector3(Math.cos(ang) * 0.92, Math.sin(ang) * 0.92, -0.95),
      new THREE.Vector3(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, -1.78),
    ]);
    const tube = tracker.trackGeo(
      buildTaperedTube(c, 28, 0.13, 0.1, 14, (_t, th) => 1.0 - Math.abs(Math.sin(th)) * 0.42),
    );
    const m = new THREE.Mesh(tube, muscleMat);
    m.castShadow = true;
    globePivot.add(m);

    const tendon = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.11, 14, 10)), tendonMat);
    tendon.scale.set(1.3, 0.45, 1.3);
    tendon.position.set(Math.cos(ang) * 0.82, Math.sin(ang) * 0.82, 0.84);
    tendon.rotation.z = ang + Math.PI / 2;
    globePivot.add(tendon);
  });

  // Light refraction signal rays into optic nerve
  const flowGroup = new THREE.Group();
  const rayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 2.35),
    new THREE.Vector3(0, 0, 0.72),
    new THREE.Vector3(0, 0, -1.04),
    new THREE.Vector3(-0.34, -0.16, -2.3),
  ]);
  const rayTracks: FlowTrack[] = [];
  for (let i = 0; i < 16; i++) rayTracks.push({ curve: rayCurve, offset: i / 16, speed: 0.72, scale: 1.0 });
  const rayMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.052, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0x7de4ff })),
    rayTracks.length,
  );
  flowGroup.add(rayMesh);
  globePivot.add(flowGroup);

  root.add(globePivot);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      const pupilScale = 0.62 + (Math.sin(phase * 1.45) * 0.5 + 0.5) * 0.82;
      pupil.scale.set(pupilScale, pupilScale, 1);
      lens.scale.z = 0.36 + (1.0 - (pupilScale - 0.62) / 0.82) * 0.24;
      globePivot.rotation.y = Math.sin(phase * 0.65) * 0.22;
      globePivot.rotation.x = Math.sin(phase * 0.92 + 1.2) * 0.1;

      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) {
        updateInstancedFlow(rayMesh, rayTracks, phase * 0.7, 0.85 + (1 - pupilScale * 0.25) * 0.3, false);
      }
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 05. TELINGA DALAM (Organic auricle, S-canal, conical eardrum, sculpted ossicles, cochlea)
// ---------------------------------------------------------------------------
export function buildEarOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.05, 3.6));

  const boneMaps = createBoneMaps(maxAnisotropy);
  const skinMaps = createMucosaMaps(maxAnisotropy, 512, [212, 152, 130], 1.8, 12);
  tracker.trackMaps(boneMaps);
  tracker.trackMaps(skinMaps);

  const skinMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: skinMaps.map,
        normalMap: skinMaps.normalMap,
        roughness: 0.48,
        clearcoat: 0.28,
        sheen: 0.38,
        sheenColor: new THREE.Color(0xf6b8a2),
        side: THREE.DoubleSide,
      }),
    ),
    0xdc6858,
    0.26,
  );
  const tympMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6d6dc,
      normalMap: skinMaps.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.22,
      clearcoat: 0.72,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  const ossicleMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: boneMaps.map,
      normalMap: boneMaps.normalMap,
      roughness: 0.36,
      clearcoat: 0.42,
    }),
  );
  const innerEarMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x6ea6d9,
        emissive: 0x164272,
        emissiveIntensity: 0.24,
        roughness: 0.2,
        clearcoat: 0.88,
        transparent: true,
        opacity: 0.88,
      }),
    ),
    0x70c8ff,
    0.32,
  );

  const wallMaterials = [skinMat];
  const earGroup = new THREE.Group();
  earGroup.position.set(0, 0.15, 0);

  // S-curved auditory canal
  const canalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.15, 0, 0),
    new THREE.Vector3(-1.35, 0.08, 0.08),
    new THREE.Vector3(-0.62, 0.02, 0),
  ]);
  earGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(canalCurve, 28, 0.54, 0.34, 28)), skinMat));

  // Sculpted helical pinna rim + lobe
  const helixCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.12, -0.95, 0.18),
    new THREE.Vector3(-2.35, -0.45, -0.22),
    new THREE.Vector3(-2.32, 0.45, -0.28),
    new THREE.Vector3(-2.18, 0.98, 0.08),
    new THREE.Vector3(-2.05, 0.72, 0.42),
  ]);
  earGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(helixCurve, 32, 0.24, 0.14, 16)), skinMat));

  // Conical Tympanic Membrane
  const eardrumGeo = tracker.trackGeo(new THREE.ConeGeometry(0.38, 0.14, 36, 1, true));
  eardrumGeo.rotateZ(-Math.PI / 2);
  const eardrum = new THREE.Mesh(eardrumGeo, tympMat);
  eardrum.position.set(-0.58, 0.02, 0);
  earGroup.add(eardrum);

  // Organic curved Ossicles (Malleus, Incus, true stirrup Stapes)
  const ossiclePivot = new THREE.Group();
  ossiclePivot.position.set(-0.54, 0.02, 0);
  const malCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.12, 0.2, 0.04),
    new THREE.Vector3(0.24, 0.36, 0),
  ]);
  const malleus = new THREE.Mesh(tracker.trackGeo(buildTaperedTube(malCurve, 14, 0.036, 0.082, 12)), ossicleMat);
  const incCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.34, 0),
    new THREE.Vector3(0.38, 0.26, -0.02),
    new THREE.Vector3(0.46, 0.06, 0),
  ]);
  const incus = new THREE.Mesh(tracker.trackGeo(buildTaperedTube(incCurve, 14, 0.09, 0.045, 12)), ossicleMat);
  const stapes = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.11, 0.03, 12, 20)), ossicleMat);
  stapes.position.set(0.56, 0.06, 0);
  stapes.rotation.y = Math.PI / 2;
  ossiclePivot.add(malleus, incus, stapes);
  earGroup.add(ossiclePivot);

  // Labyrinth: 3 orthogonal semicircular canals with swollen ampullae
  const labyrinth = new THREE.Group();
  labyrinth.position.set(0.65, 0.1, 0);
  const c1 = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.42, 0.072, 18, 40)), innerEarMat);
  c1.position.set(0.0, 0.48, 0);
  const c2 = c1.clone();
  c2.rotation.y = Math.PI / 2;
  c2.position.set(-0.18, 0.42, 0.12);
  const c3 = c1.clone();
  c3.rotation.x = Math.PI / 2;
  c3.position.set(-0.08, 0.22, 0.22);
  const vestibule = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.26, 24, 18)), innerEarMat);
  vestibule.position.set(-0.06, 0.08, 0.04);
  labyrinth.add(c1, c2, c3, vestibule);

  // Smooth multi-turn spiral Cochlea
  const cochleaPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const angle = t * Math.PI * 5.0;
    const rad = THREE.MathUtils.lerp(0.62, 0.07, t);
    cochleaPts.push(new THREE.Vector3(0.48 + Math.cos(angle) * rad, -0.35 + t * 0.36, Math.sin(angle) * rad));
  }
  const cochleaCurve = new THREE.CatmullRomCurve3(cochleaPts);
  labyrinth.add(
    new THREE.Mesh(tracker.trackGeo(buildTaperedTube(cochleaCurve, 80, 0.17, 0.048, 18)), innerEarMat),
  );

  // Vestibulocochlear cranial nerve exit
  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, -0.18, 0),
    new THREE.Vector3(1.18, -0.32, -0.12),
    new THREE.Vector3(1.75, -0.45, -0.2),
  ]);
  labyrinth.add(
    new THREE.Mesh(
      tracker.trackGeo(buildTaperedTube(nerveCurve, 18, 0.14, 0.12, 12)),
      tracker.trackMat(new THREE.MeshPhysicalMaterial({ color: 0xebd398, roughness: 0.42 })),
    ),
  );

  // Cochlear neural pulse beads (kept inside labyrinth local space!)
  const pulseTracks: FlowTrack[] = [];
  for (let i = 0; i < 20; i++) pulseTracks.push({ curve: cochleaCurve, offset: i / 20, speed: 0.56, scale: 1.0 });
  const pulseMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.052, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0x6cf4ff })),
    pulseTracks.length,
  );
  labyrinth.add(pulseMesh);
  earGroup.add(labyrinth);

  // Sound wave rings entering ear canal
  const flowGroup = new THREE.Group();
  const waveRingGeo = tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.018, 8, 32));
  waveRingGeo.rotateY(Math.PI / 2);
  const waveMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffd17a, transparent: true, opacity: 0.72 }),
  );
  const waveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(waveRingGeo, waveMat);
    waveRings.push(r);
    flowGroup.add(r);
  }
  earGroup.add(flowGroup);
  root.add(earGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup, pulseMesh],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      const vib = Math.sin(phase * 14.0);
      eardrum.position.x = -0.58 + vib * 0.04;
      ossiclePivot.rotation.z = vib * 0.14;
      waveRings.forEach((ring, i) => {
        const u = (phase * 0.85 + i / waveRings.length) % 1;
        ring.position.set(THREE.MathUtils.lerp(-2.6, -0.64, u), 0.02, 0);
        ring.scale.setScalar(THREE.MathUtils.lerp(1.45, 0.72, u));
      });

      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      pulseMesh.visible = ctx.showFlow;
      if (ctx.showFlow) {
        updateInstancedFlow(pulseMesh, pulseTracks, phase * 0.65, 1.0 + Math.abs(vib) * 0.25, false);
      }
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 06. SUMSUM TULANG BELAKANG (Sculpted organic vertebrae, zero boxes, ganglia & impulses)
// ---------------------------------------------------------------------------
export function buildSpineOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.25, 3.4));

  const boneMaps = createBoneMaps(maxAnisotropy);
  const cordMaps = createMucosaMaps(maxAnisotropy, 622, [232, 206, 152], 1.6, 12);
  tracker.trackMaps(boneMaps);
  tracker.trackMaps(cordMaps);

  const boneMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: boneMaps.map,
      normalMap: boneMaps.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughnessMap: boneMaps.roughnessMap,
      roughness: 0.48,
      clearcoat: 0.22,
    }),
  );
  const discMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x5caed4,
        roughness: 0.26,
        clearcoat: 0.65,
        transparent: true,
        opacity: 0.82,
      }),
    ),
    0x7ad4ff,
    0.26,
  );
  const cordMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: cordMaps.map,
      normalMap: cordMaps.normalMap,
      roughness: 0.34,
      clearcoat: 0.48,
    }),
  );
  const nerveMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4c868,
      emissive: 0x6b4600,
      emissiveIntensity: 0.14,
      roughness: 0.34,
      clearcoat: 0.35,
    }),
  );

  const wallMaterials = [boneMat];
  const spineGroup = new THREE.Group();

  // Organic concave-waist kidney-bean vertebral body
  const vBodyGeo = tracker.trackGeo(
    deformSphere(0.68, 32, 22, (v) => {
      v.y *= 0.38;
      v.z *= 0.86;
      const waist = 1.0 - 0.14 * Math.exp(-Math.pow(v.y / 0.16, 2));
      v.x *= waist;
      if (v.z < 0) v.z *= 0.68; // Flattened posterior wall facing canal
    }),
  );
  const discGeo = tracker.trackGeo(
    deformSphere(0.66, 28, 16, (v) => {
      v.y *= 0.14;
      v.z *= 0.84;
      if (v.z < 0) v.z *= 0.72;
    }),
  );

  const levels = 6;
  for (let i = 0; i < levels; i++) {
    const y = (i - (levels - 1) / 2) * 0.68;
    const body = new THREE.Mesh(vBodyGeo, boneMat);
    body.position.set(0, y, 0.34);
    body.castShadow = true;
    spineGroup.add(body);

    // Sculpted curved neural arch lamina & spinous process (zero boxes!)
    const spinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, y + 0.04, -0.44),
      new THREE.Vector3(0, y - 0.08, -0.78),
      new THREE.Vector3(0, y - 0.24, -1.08),
    ]);
    spineGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(spinCurve, 14, 0.14, 0.068, 12)), boneMat));

    [-1, 1].forEach((side) => {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.42, y, 0.12),
        new THREE.Vector3(side * 0.56, y, -0.25),
        new THREE.Vector3(side * 0.12, y, -0.48),
      ]);
      spineGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(archCurve, 14, 0.11, 0.1, 10)), boneMat));

      const transCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.48, y + 0.04, -0.24),
        new THREE.Vector3(side * 0.96, y + 0.02, -0.34),
      ]);
      spineGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(transCurve, 10, 0.1, 0.055, 10)), boneMat));

      // Paired branching spinal nerve root + dorsal root ganglion swell
      const nc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.16, y, -0.22),
        new THREE.Vector3(side * 0.72, y - 0.08, -0.14),
        new THREE.Vector3(side * 1.48, y - 0.36, 0.16),
      ]);
      spineGroup.add(
        new THREE.Mesh(
          tracker.trackGeo(
            buildTaperedTube(nc, 18, 0.058, 0.042, 10, (t) => 1.0 + 0.65 * Math.exp(-Math.pow((t - 0.45) / 0.15, 2))),
          ),
          nerveMat,
        ),
      );
    });

    if (i < levels - 1) {
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.set(0, y + 0.34, 0.34);
      spineGroup.add(disc);
    }
  }

  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -2.08, -0.22),
    new THREE.Vector3(0, 0, -0.22),
    new THREE.Vector3(0, 2.08, -0.22),
  ]);
  spineGroup.add(new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(cordCurve, 32, 0.2, 18, false)), cordMat));

  const flowGroup = new THREE.Group();
  const sensoryCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -2.08, -0.18),
    new THREE.Vector3(-0.18, 0, -0.18),
    new THREE.Vector3(-0.18, 2.08, -0.18),
  ]);
  const motorCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 2.08, -0.18),
    new THREE.Vector3(0.18, 0, -0.18),
    new THREE.Vector3(0.18, -2.08, -0.18),
  ]);
  const sensTracks: FlowTrack[] = [];
  const motTracks: FlowTrack[] = [];
  for (let i = 0; i < 16; i++) {
    sensTracks.push({ curve: sensoryCurve, offset: i / 16, speed: 0.78, scale: 1.0 });
    motTracks.push({ curve: motorCurve, offset: i / 16, speed: 0.78, scale: 1.0 });
  }
  const impGeo = tracker.trackGeo(new THREE.SphereGeometry(0.064, 12, 12));
  const sensMesh = new THREE.InstancedMesh(impGeo, tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0x52dcff })), sensTracks.length);
  const motMesh = new THREE.InstancedMesh(impGeo, tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xffc642 })), motTracks.length);
  flowGroup.add(sensMesh, motMesh);
  spineGroup.add(flowGroup);
  root.add(spineGroup);

  let progress = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) progress += ctx.dt * ctx.simValue * 0.9;
      spineGroup.rotation.y = Math.sin(ctx.elapsed * 0.35) * 0.14;
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) {
        updateInstancedFlow(sensMesh, sensTracks, progress, 1.0, false);
        updateInstancedFlow(motMesh, motTracks, progress, 1.0, false);
      }
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 07. PARU-PARU (Polygonal Voronoi lobules, sculpted oblique/horizontal fissures, bronchial tree)
// ---------------------------------------------------------------------------
export function buildLungsOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.35, 3.8));

  const lungMaps = createLungMaps(maxAnisotropy);
  const diaphMaps = createMucosaMaps(maxAnisotropy, 771, [168, 56, 62], 2.5, 10);
  tracker.trackMaps(lungMaps);
  tracker.trackMaps(diaphMaps);

  const lungMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: lungMaps.map,
        normalMap: lungMaps.normalMap,
        normalScale: new THREE.Vector2(2.4, 2.4),
        roughnessMap: lungMaps.roughnessMap,
        vertexColors: true,
        roughness: 0.38,
        clearcoat: 0.65,
        clearcoatRoughness: 0.24,
        sheen: 0.42,
        sheenColor: new THREE.Color(0xf6bbc4),
      }),
    ),
    0xd45a68,
    0.26,
  );
  const tracheaMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe6d4ce, normalMap: diaphMaps.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.42, clearcoat: 0.3 }),
  );
  const ringMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xc2d8ea, roughness: 0.32, clearcoat: 0.48 }),
  );
  const diaphragmMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: diaphMaps.map,
        normalMap: diaphMaps.normalMap,
        roughness: 0.46,
        clearcoat: 0.45,
        side: THREE.DoubleSide,
      }),
    ),
    0xb03a42,
    0.22,
  );

  const wallMaterials = [lungMat];
  const airwayGroup = new THREE.Group();

  // Trachea & open C-shaped cartilaginous rings
  const trachea = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 2.05, 24)), tracheaMat);
  trachea.position.y = 1.48;
  airwayGroup.add(trachea);
  for (let i = 0; i < 9; i++) {
    const r = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.255, 0.036, 10, 26, Math.PI * 1.6)), ringMat);
    r.rotation.x = Math.PI / 2;
    r.rotation.z = -Math.PI * 0.3;
    r.position.y = 0.68 + i * 0.19;
    airwayGroup.add(r);
  }

  // Primary & Secondary Bronchial Tree visible inside transparent lungs
  const branches: THREE.CatmullRomCurve3[] = [
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.56, 0), new THREE.Vector3(-0.62, 0.22, 0), new THREE.Vector3(-1.18, -0.35, 0.08)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-0.62, 0.22, 0), new THREE.Vector3(-1.05, 0.68, 0.1)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-0.98, -0.15, 0.04), new THREE.Vector3(-1.38, -0.82, 0.14)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.56, 0), new THREE.Vector3(0.68, 0.2, 0), new THREE.Vector3(1.22, -0.38, 0.05)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0.68, 0.2, 0), new THREE.Vector3(1.08, 0.68, 0.12)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0.98, -0.18, 0.04), new THREE.Vector3(1.38, -0.88, 0.08)]),
  ];
  branches.forEach((b, idx) => {
    airwayGroup.add(
      new THREE.Mesh(
        tracker.trackGeo(buildTaperedTube(b, 20, idx % 3 === 0 ? 0.18 : 0.1, 0.05, 12)),
        tracheaMat,
      ),
    );
  });
  root.add(airwayGroup);

  const makeLung = (side: -1 | 1) => {
    const geo = tracker.trackGeo(
      deformSphere(1.0, 56, 42, (v) => {
        v.x *= 0.88;
        v.y *= 1.62;
        v.z *= 0.94;
        if (v.y > 0) {
          const t = v.y / 1.62;
          v.x *= 1.0 - t * 0.48;
          v.z *= 1.0 - t * 0.42;
        }
        if (v.y < -0.9) v.y = -0.9 - (v.y + 0.9) * 0.22;
        if (v.x * side < 0) v.x *= 0.52;
        // Cardiac notch on left lung (+X screen side)
        if (side === 1 && v.x < 0.0 && v.y < 0.22 && v.y > -0.98) {
          v.x += 0.38 * Math.exp(-Math.pow((v.y + 0.42) / 0.5, 2));
        }
        // Deep anatomical oblique fissure groove
        const obliqueDist = Math.abs(v.y - (-0.15 + v.z * 0.72));
        const oblique = Math.exp(-Math.pow(obliqueDist / 0.08, 2));
        v.multiplyScalar(1.0 - oblique * 0.085);
        // Horizontal fissure on right lung only (-X)
        if (side === -1 && v.z > -0.1) {
          const horiz = Math.exp(-Math.pow((v.y - 0.12) / 0.065, 2));
          v.multiplyScalar(1.0 - horiz * 0.075);
        }
      }),
    );

    bakeVertexColors(geo, (x, y, z, _nx, _ny, _nz, out) => {
      const oblique = Math.exp(-Math.pow(Math.abs(y - (-0.15 + z * 0.72)) / 0.1, 2));
      const horiz = side === -1 && z > -0.1 ? Math.exp(-Math.pow((y - 0.12) / 0.08, 2)) : 0;
      const crease = Math.max(oblique, horiz);
      const shade = 1.0 - crease * 0.42;
      out.setRGB(shade, shade * (1.0 - crease * 0.15), shade * (1.0 - crease * 0.12));
    });

    const mesh = new THREE.Mesh(geo, lungMat);
    mesh.position.set(side * 1.15, -0.15, 0);
    mesh.castShadow = true;
    return mesh;
  };
  const rightLung = makeLung(-1);
  const leftLung = makeLung(1);
  root.add(rightLung, leftLung);

  const diaphragm = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(2.18, 42, 20, 0, Math.PI * 2, 0, Math.PI * 0.35)),
    diaphragmMat,
  );
  diaphragm.scale.set(1.02, 0.42, 0.62);
  diaphragm.position.y = -2.02;
  root.add(diaphragm);

  const flowGroup = new THREE.Group();
  const trackR = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 2.55, 0), new THREE.Vector3(0, 0.65, 0), new THREE.Vector3(-0.62, 0.2, 0), new THREE.Vector3(-1.18, -0.75, 0.08)]);
  const trackL = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 2.55, 0), new THREE.Vector3(0, 0.65, 0), new THREE.Vector3(0.68, 0.18, 0), new THREE.Vector3(1.22, -0.78, 0.05)]);
  const tracks: FlowTrack[] = [];
  for (let i = 0; i < 40; i++) {
    tracks.push({ curve: i % 2 === 0 ? trackR : trackL, offset: i / 40, speed: 0.72 + (i % 4) * 0.06, scale: 0.8 + (i % 3) * 0.15 });
  }
  const airMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.052, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0x74ecff })),
    tracks.length,
  );
  flowGroup.add(airMesh);
  root.add(flowGroup);

  let breathPhase = 0;
  let flowProg = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      const bps = ctx.simValue / 60;
      if (ctx.playing) breathPhase = (breathPhase + ctx.dt * bps) % 1;
      const inhale = Math.pow(Math.sin(breathPhase * Math.PI), 1.35);
      rightLung.scale.set(0.94 + inhale * 0.16, 0.96 + inhale * 0.1, 0.94 + inhale * 0.16);
      leftLung.scale.set(0.94 + inhale * 0.16, 0.96 + inhale * 0.1, 0.94 + inhale * 0.16);
      diaphragm.position.y = -1.96 - inhale * 0.28;
      if (ctx.playing) flowProg += ctx.dt * bps * (breathPhase < 0.48 ? 1.55 : -1.1);

      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) updateInstancedFlow(airMesh, tracks, flowProg, 0.8 + inhale * 0.32, false);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 08. LARING & PITA SUARA (Hyoid bone, notched thyroid shield, epiglottis, glistening vocal folds)
// ---------------------------------------------------------------------------
export function buildLarynxOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.05, 3.2));

  const cartMaps = createBoneMaps(maxAnisotropy);
  const mucMaps = createMucosaMaps(maxAnisotropy, 811, [202, 114, 118], 2.2, 10);
  tracker.trackMaps(cartMaps);
  tracker.trackMaps(mucMaps);

  const cartilageMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: cartMaps.map,
        normalMap: cartMaps.normalMap,
        color: 0xc2d8eb,
        roughness: 0.3,
        clearcoat: 0.56,
        side: THREE.DoubleSide,
      }),
    ),
    0x7ab8e8,
    0.2,
  );
  const epiglottisMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: mucMaps.map,
        normalMap: mucMaps.normalMap,
        roughness: 0.38,
        clearcoat: 0.48,
        side: THREE.DoubleSide,
      }),
    ),
    0xd45862,
    0.24,
  );
  const vocalMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9f5f0,
      emissive: 0x422026,
      emissiveIntensity: 0.14,
      roughness: 0.14,
      clearcoat: 0.92,
    }),
  );

  const wallMaterials = [cartilageMat];
  const larynxGroup = new THREE.Group();
  larynxGroup.position.y = 0.05;

  // Thyroid cartilage V-shield with laryngeal prominence
  const thyroid = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.88, 0.78, 1.06, 36, 6, true, -Math.PI * 0.65, Math.PI * 1.3)),
    cartilageMat,
  );
  thyroid.position.y = 0.35;
  larynxGroup.add(thyroid);

  // U-shaped Hyoid bone floating above thyroid cartilage
  const hyoidCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 1.25, -0.35),
    new THREE.Vector3(-0.62, 1.25, 0.42),
    new THREE.Vector3(0, 1.26, 0.78),
    new THREE.Vector3(0.62, 1.25, 0.42),
    new THREE.Vector3(0.78, 1.25, -0.35),
  ]);
  larynxGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(hyoidCurve, 26, 0.085, 0.085, 12)), cartilageMat));

  const cricoid = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.68, 0.14, 16, 36)), cartilageMat);
  cricoid.rotation.x = Math.PI / 2;
  cricoid.position.y = -0.35;
  larynxGroup.add(cricoid);

  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.62, 0.085, 12, 32, Math.PI * 1.65)), cartilageMat);
    r.rotation.x = Math.PI / 2;
    r.rotation.z = -Math.PI * 0.32;
    r.position.y = -0.68 - i * 0.26;
    larynxGroup.add(r);
  }

  const epiPivot = new THREE.Group();
  epiPivot.position.set(0, 0.92, 0.56);
  const epiGeo = tracker.trackGeo(
    deformSphere(0.56, 28, 22, (v) => {
      v.x *= 0.84;
      v.y *= 1.18;
      v.z *= 0.18;
      v.z -= Math.pow(v.x, 2) * 0.4;
    }),
  );
  const epi = new THREE.Mesh(epiGeo, epiglottisMat);
  epi.position.set(0, 0.42, -0.18);
  epiPivot.add(epi);
  larynxGroup.add(epiPivot);

  const foldGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.11, 0.95, 12, 20));
  foldGeo.rotateX(Math.PI / 2);
  const leftFold = new THREE.Mesh(foldGeo, vocalMat);
  leftFold.position.set(-0.22, 0.24, 0);
  const rightFold = new THREE.Mesh(foldGeo, vocalMat);
  rightFold.position.set(0.22, 0.24, 0);
  larynxGroup.add(leftFold, rightFold);

  const flowGroup = new THREE.Group();
  const ringGeo = tracker.trackGeo(new THREE.TorusGeometry(0.38, 0.022, 8, 32));
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0x62f2ff, transparent: true, opacity: 0.72 }),
  );
  const waves: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const w = new THREE.Mesh(ringGeo, ringMat);
    waves.push(w);
    flowGroup.add(w);
  }
  larynxGroup.add(flowGroup);
  root.add(larynxGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      const phonate = Math.sin(phase * 0.9) > -0.1;
      const gap = phonate ? 0.14 + Math.abs(Math.sin(phase * 28.0)) * 0.09 : 0.42;
      leftFold.position.x = -gap;
      rightFold.position.x = gap;
      epiPivot.rotation.x = phonate ? 0.15 : -0.25;
      waves.forEach((w, i) => {
        const u = (phase * 0.75 + i / waves.length) % 1;
        w.position.y = THREE.MathUtils.lerp(-1.55, 2.05, u);
        w.scale.setScalar(THREE.MathUtils.lerp(0.65, 1.45, u));
      });
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
    },
    dispose: () => tracker.disposeAll(),
  };
}
