import * as THREE from 'three';
import {
  createBoneMaps,
  createLiverMaps,
  createMucosaMaps,
  createMyocardiumMaps,
} from '../tissueTextures';
import {
  applySubsurfaceGlow,
  applyWallTransparency,
  bakeVertexColors,
  buildTaperedTube,
  createResourceTracker,
  createSurgicalStage,
  deformSphere,
  updateInstancedFlow,
  type BuiltOrgan,
  type FlowTrack,
} from './organTypes';

// ---------------------------------------------------------------------------
// 09. LAMBUNG (Wet muscular J-sac, gastroepiploic vessels, pyloric ring, peristaltic wave)
// ---------------------------------------------------------------------------
export function buildStomachOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.15, 3.6));

  const maps = createMyocardiumMaps(maxAnisotropy, 511, [192, 92, 86], 0.12);
  tracker.trackMaps(maps);

  const wallMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: maps.map,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(2.4, 2.4),
        roughnessMap: maps.roughnessMap,
        roughness: 0.34,
        clearcoat: 0.78,
        clearcoatRoughness: 0.16,
        sheen: 0.38,
        sheenColor: new THREE.Color(0xf6b8ae),
      }),
    ),
    0xd4524e,
    0.26,
  );
  const vesselMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x9e1822, roughness: 0.25, clearcoat: 0.85 }),
  );
  const wallMaterials = [wallMat];

  const jCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 2.08, 0.0),
    new THREE.Vector3(-0.58, 1.05, 0.05),
    new THREE.Vector3(-0.98, 0.35, 0.08),
    new THREE.Vector3(-0.58, -0.82, 0.14),
    new THREE.Vector3(0.32, -1.06, 0.12),
    new THREE.Vector3(1.18, -0.62, 0.0),
    new THREE.Vector3(1.78, -0.88, -0.14),
  ]);

  const tubSegs = 56;
  const radSegs = 28;
  const stomachGeo = tracker.trackGeo(
    buildTaperedTube(
      jCurve,
      tubSegs,
      0.24,
      0.22,
      radSegs,
      (t) => {
        if (t < 0.2) return 1.0;
        if (t < 0.72) return 1.0 + Math.sin(((t - 0.18) / 0.56) * Math.PI) * 2.65;
        return THREE.MathUtils.lerp(1.48, 0.92, (t - 0.72) / 0.28);
      },
      2.8,
    ),
  );
  const basePos = new Float32Array(stomachGeo.attributes.position.array);
  const stomachMesh = new THREE.Mesh(stomachGeo, wallMat);
  stomachMesh.castShadow = true;
  root.add(stomachMesh);

  // Fundus dome
  const fundus = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.68, 36, 26)), wallMat);
  fundus.position.set(-1.05, 0.68, 0.05);
  fundus.scale.set(1.06, 0.94, 0.9);
  root.add(fundus);

  // Gastroepiploic vessel tree draped along greater & lesser curvature
  const geVessel = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.62, 0.32, 0.24),
    new THREE.Vector3(-1.28, -0.85, 0.44),
    new THREE.Vector3(-0.22, -1.48, 0.46),
    new THREE.Vector3(0.82, -1.16, 0.34),
  ]);
  const lesserVessel = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.42, 1.48, 0.2),
    new THREE.Vector3(-0.08, 0.42, 0.42),
    new THREE.Vector3(0.45, -0.35, 0.42),
    new THREE.Vector3(1.06, -0.62, 0.28),
  ]);
  root.add(
    new THREE.Mesh(tracker.trackGeo(buildTaperedTube(geVessel, 30, 0.036, 0.024, 10)), vesselMat),
    new THREE.Mesh(tracker.trackGeo(buildTaperedTube(lesserVessel, 26, 0.028, 0.018, 10)), vesselMat),
  );

  // Thickened pyloric sphincter muscular collar
  const pylorus = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.065, 12, 24)), wallMat);
  pylorus.position.set(1.22, -0.64, 0.0);
  pylorus.rotation.set(0.25, 1.05, 0);
  root.add(pylorus);

  // Churning golden chyme particles inside
  const flowGroup = new THREE.Group();
  const chymeTracks: FlowTrack[] = [];
  for (let i = 0; i < 46; i++) {
    chymeTracks.push({ curve: jCurve, offset: i / 46, speed: 0.28 + (i % 6) * 0.035, scale: 0.75 + (i % 4) * 0.25 });
  }
  const chymeMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.082, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xffd564 })),
    chymeTracks.length,
  );
  flowGroup.add(chymeMesh);
  root.add(flowGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue * 1.15;
      const posAttr = stomachGeo.attributes.position as THREE.BufferAttribute;
      const stride = radSegs + 1;
      for (let i = 0; i <= tubSegs; i++) {
        const t = i / tubSegs;
        const center = jCurve.getPointAt(t);
        const squeeze =
          t > 0.22 && t < 0.86
            ? 1.0 - 0.15 * Math.pow(Math.max(0, Math.sin((t * 3.8 - phase * 1.2) * Math.PI)), 2)
            : 1.0;
        for (let j = 0; j <= radSegs; j++) {
          const idx = (i * stride + j) * 3;
          posAttr.setXYZ(
            i * stride + j,
            center.x + (basePos[idx] - center.x) * squeeze,
            center.y + (basePos[idx + 1] - center.y) * squeeze,
            center.z + (basePos[idx + 2] - center.z) * squeeze,
          );
        }
      }
      posAttr.needsUpdate = true;

      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) updateInstancedFlow(chymeMesh, chymeTracks, phase * 0.45, 0.95 + Math.sin(phase * 3) * 0.12, false);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 10. HATI & EMPEDU (512px wet mahogany Glisson capsule, falciform ligament, portal triad)
// ---------------------------------------------------------------------------
export function buildLiverOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -1.95, 3.8));

  const maps = createLiverMaps(maxAnisotropy);
  const gbMaps = createMucosaMaps(maxAnisotropy, 665, [56, 134, 72], 2.8, 8);
  tracker.trackMaps(maps);
  tracker.trackMaps(gbMaps);

  const liverMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: maps.map,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(2.2, 2.2),
        roughnessMap: maps.roughnessMap,
        vertexColors: true,
        roughness: 0.24,
        clearcoat: 0.92,
        clearcoatRoughness: 0.12,
        sheen: 0.22,
        sheenColor: new THREE.Color(0xc9625e),
      }),
    ),
    0x992020,
    0.26,
  );
  const ligMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe6d6c8, roughness: 0.36, clearcoat: 0.45 }),
  );
  const gbMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: gbMaps.map,
        normalMap: gbMaps.normalMap,
        roughness: 0.26,
        clearcoat: 0.85,
      }),
    ),
    0x52c46b,
    0.28,
  );
  const ductMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x4ca864, roughness: 0.28, clearcoat: 0.65 }),
  );
  const portalMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x3b60a8, roughness: 0.32, clearcoat: 0.65 }),
  );
  const artMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xb8242c, roughness: 0.28, clearcoat: 0.72 }),
  );

  const wallMaterials = [liverMat];
  const liverGroup = new THREE.Group();
  liverGroup.position.y = 0.22;

  const rightGeo = tracker.trackGeo(
    deformSphere(1.2, 52, 38, (v) => {
      v.x *= 1.18;
      v.y *= 0.92;
      v.z *= 0.84;
      if (v.x < 0 && v.y < 0) v.y *= 1.24;
      if (v.y < 0) v.z *= 0.76;
    }),
  );
  bakeVertexColors(rightGeo, (x, y, _z, _nx, _ny, _nz, out) => {
    const shade = x > 0.6 ? 0.68 : y < -0.5 ? 0.82 : 1.0;
    out.setRGB(shade, shade * 0.92, shade * 0.92);
  });
  const rightLobe = new THREE.Mesh(rightGeo, liverMat);
  rightLobe.position.set(-0.78, 0.05, 0);
  rightLobe.castShadow = true;

  const leftGeo = tracker.trackGeo(
    deformSphere(0.9, 44, 34, (v) => {
      v.x *= 1.42;
      v.y *= 0.72;
      v.z *= 0.72;
      if (v.x > 0) {
        const taper = 1.0 - (v.x / 1.28) * 0.52;
        v.y *= taper;
        v.z *= taper;
      }
    }),
  );
  bakeVertexColors(leftGeo, (x, _y, _z, _nx, _ny, _nz, out) => {
    const shade = x < -0.4 ? 0.7 : 1.0;
    out.setRGB(shade, shade * 0.94, shade * 0.94);
  });
  const leftLobe = new THREE.Mesh(leftGeo, liverMat);
  leftLobe.position.set(0.75, 0.28, 0.08);
  leftLobe.rotation.z = 0.14;
  leftLobe.castShadow = true;

  // Curved organic falciform ligament & round ligament teres
  const falCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.96, 0.52),
    new THREE.Vector3(0.08, 0.12, 0.9),
    new THREE.Vector3(0.04, -0.78, 0.78),
  ]);
  const lig = new THREE.Mesh(tracker.trackGeo(buildTaperedTube(falCurve, 22, 0.045, 0.062, 10)), ligMat);

  // Pear-shaped olive-emerald Gallbladder
  const gbGeo = tracker.trackGeo(
    deformSphere(0.32, 28, 22, (v) => {
      v.y *= 1.65;
      if (v.y > 0) v.x *= 0.55;
      if (v.y > 0) v.z *= 0.55;
    }),
  );
  const gb = new THREE.Mesh(gbGeo, gbMat);
  gb.position.set(-0.56, -0.82, 0.36);
  gb.rotation.z = -0.45;
  gb.rotation.x = 0.32;

  // Portal triad: Bile duct (green), Portal vein (blue), Hepatic artery (red)
  const bileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, -0.52, 0.28),
    new THREE.Vector3(-0.08, -0.92, 0.18),
    new THREE.Vector3(0.04, -1.5, 0.08),
    new THREE.Vector3(0.22, -1.96, -0.02),
  ]);
  const hepaticCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.85, 0.18, 0.1),
    new THREE.Vector3(-0.28, -0.25, 0.22),
    new THREE.Vector3(-0.08, -0.92, 0.18),
  ]);
  const portalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.25, -1.96, -0.18),
    new THREE.Vector3(-0.22, -0.92, -0.08),
    new THREE.Vector3(-0.18, -0.08, -0.14),
  ]);
  const artCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, -1.96, -0.08),
    new THREE.Vector3(0.08, -0.95, 0.04),
    new THREE.Vector3(0.02, -0.18, 0.06),
  ]);

  const bileDuct = new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(bileCurve, 24, 0.062, 10, false)), ductMat);
  const hepaticDuct = new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(hepaticCurve, 18, 0.052, 10, false)), ductMat);
  const portalVein = new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(portalCurve, 22, 0.125, 14, false)), portalMat);
  const hepArt = new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(artCurve, 22, 0.058, 12, false)), artMat);

  const flowGroup = new THREE.Group();
  const tracks: FlowTrack[] = [];
  for (let i = 0; i < 20; i++) {
    tracks.push({ curve: i < 10 ? hepaticCurve : bileCurve, offset: (i % 10) / 10, speed: 0.65, scale: 1.0 });
  }
  const bileMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.068, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0x7eff96 })),
    tracks.length,
  );
  flowGroup.add(bileMesh);

  liverGroup.add(rightLobe, leftLobe, lig, gb, bileDuct, hepaticDuct, portalVein, hepArt, flowGroup);
  root.add(liverGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      gb.scale.setScalar(1.0 + Math.sin(phase * 2.1) * 0.055);
      liverGroup.position.y = 0.22 + Math.sin(phase * 0.9) * 0.04;
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) updateInstancedFlow(bileMesh, tracks, phase * 0.52, 0.95 + Math.sin(phase * 4) * 0.14, false);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 11. PANKREAS & DUODENUM (True lobulated parenchyma clusters + plicated C-duodenum)
// ---------------------------------------------------------------------------
export function buildPancreasOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -1.95, 3.6));

  const pancMaps = createMucosaMaps(maxAnisotropy, 744, [224, 174, 118], 3.6, 12);
  const duoMaps = createMucosaMaps(maxAnisotropy, 755, [196, 108, 100], 2.8, 14);
  tracker.trackMaps(pancMaps);
  tracker.trackMaps(duoMaps);

  const pancMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: pancMaps.map,
        normalMap: pancMaps.normalMap,
        normalScale: new THREE.Vector2(2.8, 2.8),
        roughnessMap: pancMaps.roughnessMap,
        roughness: 0.42,
        clearcoat: 0.48,
        sheen: 0.35,
        sheenColor: new THREE.Color(0xf6dfbf),
      }),
    ),
    0xdba258,
    0.22,
  );
  const duoMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: duoMaps.map,
        normalMap: duoMaps.normalMap,
        normalScale: new THREE.Vector2(1.8, 1.8),
        roughness: 0.36,
        clearcoat: 0.65,
      }),
    ),
    0xc95a52,
    0.24,
  );
  const ductMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.85 }),
  );

  const wallMaterials = [pancMat, duoMat];

  const duoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 1.38, 0.0),
    new THREE.Vector3(-1.38, 1.12, 0.1),
    new THREE.Vector3(-1.74, -0.05, 0.12),
    new THREE.Vector3(-1.18, -1.16, 0.05),
    new THREE.Vector3(-0.08, -1.3, -0.1),
  ]);
  const duo = new THREE.Mesh(
    tracker.trackGeo(buildTaperedTube(duoCurve, 48, 0.37, 0.35, 22, (t) => 1.0 + Math.sin(t * 44) * 0.05)),
    duoMat,
  );
  duo.castShadow = true;
  root.add(duo);

  const pancCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.9, -0.35, 0.14),
    new THREE.Vector3(-0.1, 0.02, 0.12),
    new THREE.Vector3(0.95, 0.35, 0.06),
    new THREE.Vector3(1.94, 0.58, -0.08),
  ]);
  const pancBody = new THREE.Mesh(
    tracker.trackGeo(
      buildTaperedTube(
        pancCurve,
        48,
        0.58,
        0.22,
        22,
        (t, th) => 1.0 + Math.sin(t * 32.0) * 0.12 + Math.cos(th * 6.0) * 0.08,
      ),
    ),
    pancMat,
  );
  pancBody.scale.set(1, 0.92, 0.62);
  pancBody.castShadow = true;
  root.add(pancBody);

  // Glowing pancreatic main duct
  const duct = new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(pancCurve, 32, 0.055, 8, false)), ductMat);
  duct.position.z = 0.08;
  root.add(duct);

  const flowGroup = new THREE.Group();
  const revCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.88, 0.56, 0.06),
    new THREE.Vector3(0.95, 0.34, 0.14),
    new THREE.Vector3(-0.1, 0.0, 0.18),
    new THREE.Vector3(-0.98, -0.35, 0.16),
    new THREE.Vector3(-1.62, -0.25, 0.14),
  ]);
  const tracks: FlowTrack[] = [];
  for (let i = 0; i < 24; i++) tracks.push({ curve: revCurve, offset: i / 24, speed: 0.68, scale: 0.85 + (i % 3) * 0.2 });
  const enzMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.064, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xfff08a })),
    tracks.length,
  );
  flowGroup.add(enzMesh);
  root.add(flowGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      pancBody.scale.y = 0.92 + Math.sin(phase * 1.8) * 0.03;
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) updateInstancedFlow(enzMesh, tracks, phase * 0.55, 1.0, false);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 12. USUS HALUS & BESAR (Haustrated colon + taeniae coli band + glossy small coils)
// ---------------------------------------------------------------------------
export function buildIntestinesOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.25, 3.8));

  const colonMaps = createMucosaMaps(maxAnisotropy, 812, [190, 104, 96], 2.6, 16);
  const smallMaps = createMucosaMaps(maxAnisotropy, 823, [218, 146, 130], 2.2, 18);
  tracker.trackMaps(colonMaps);
  tracker.trackMaps(smallMaps);

  const colonMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: colonMaps.map,
        normalMap: colonMaps.normalMap,
        normalScale: new THREE.Vector2(2.6, 2.6),
        roughnessMap: colonMaps.roughnessMap,
        vertexColors: true,
        roughness: 0.34,
        clearcoat: 0.72,
        clearcoatRoughness: 0.24,
      }),
    ),
    0xc45850,
    0.22,
  );
  const smallMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: smallMaps.map,
        normalMap: smallMaps.normalMap,
        normalScale: new THREE.Vector2(2.3, 2.3),
        roughnessMap: smallMaps.roughnessMap,
        vertexColors: true,
        roughness: 0.32,
        clearcoat: 0.78,
        clearcoatRoughness: 0.22,
      }),
    ),
    0xd67462,
    0.24,
  );
  const taeniaMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6cbb2,
      normalMap: smallMaps.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.46,
      clearcoat: 0.28,
    }),
  );

  const wallMaterials = [colonMat, smallMat];

  const colonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, -1.25, 0.0),
    new THREE.Vector3(-1.42, -0.15, 0.04),
    new THREE.Vector3(-1.28, 1.08, 0.14),
    new THREE.Vector3(-0.35, 1.24, 0.32),
    new THREE.Vector3(0.65, 1.18, 0.25),
    new THREE.Vector3(1.36, 1.02, 0.08),
    new THREE.Vector3(1.42, -0.15, -0.02),
    new THREE.Vector3(1.02, -1.18, -0.08),
    new THREE.Vector3(0.22, -1.32, -0.15),
    new THREE.Vector3(0.0, -1.92, -0.2),
  ]);
  const colonTubSegs = 128;
  const colonRadSegs = 26;
  const colonGeo = tracker.trackGeo(
    buildTaperedTube(
      colonCurve,
      colonTubSegs,
      0.36,
      0.26,
      colonRadSegs,
      (t, th) =>
        (1.0 + Math.abs(Math.sin(t * Math.PI * 20)) * 0.26) *
        (1.0 - Math.pow(Math.abs(Math.cos(th * 1.5)), 8) * 0.15),
      3.5,
    ),
  );
  // Bake deep haustral crease occlusion so pouches pop realistically
  {
    const colAttr = new Float32Array(colonGeo.attributes.position.count * 3);
    const stride = colonRadSegs + 1;
    const c = new THREE.Color();
    for (let i = 0; i <= colonTubSegs; i++) {
      const t = i / colonTubSegs;
      const pouch = Math.abs(Math.sin(t * Math.PI * 20));
      const baseAO = 0.54 + Math.pow(pouch, 0.55) * 0.52;
      for (let j = 0; j <= colonRadSegs; j++) {
        const th = (j / colonRadSegs) * Math.PI * 2;
        const seamAO = 1.0 - Math.pow(Math.abs(Math.cos(th * 1.5)), 8) * 0.22;
        const s = baseAO * seamAO;
        c.setRGB(s, s * (0.86 + pouch * 0.14), s * (0.84 + pouch * 0.14));
        const idx = (i * stride + j) * 3;
        colAttr[idx] = c.r;
        colAttr[idx + 1] = c.g;
        colAttr[idx + 2] = c.b;
      }
    }
    colonGeo.setAttribute('color', new THREE.BufferAttribute(colAttr, 3));
  }
  const colon = new THREE.Mesh(colonGeo, colonMat);
  colon.castShadow = true;
  root.add(colon);

  // Authentic creamy longitudinal taenia coli muscle band along the colon front
  const taeniaPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const p = colonCurve.getPointAt(i / 60);
    taeniaPts.push(new THREE.Vector3(p.x, p.y, p.z + 0.34));
  }
  const taeniaCurve = new THREE.CatmullRomCurve3(taeniaPts);
  const taeniaMesh = new THREE.Mesh(
    tracker.trackGeo(buildTaperedTube(taeniaCurve, 84, 0.052, 0.036, 10)),
    taeniaMat,
  );
  taeniaMesh.castShadow = false;
  root.add(taeniaMesh);

  // Vermiform appendix (also carries vertex color attribute to match colonMat)
  const appCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.38, -1.38, 0.0),
    new THREE.Vector3(-1.12, -1.68, 0.14),
    new THREE.Vector3(-0.9, -1.86, 0.06),
  ]);
  const appGeo = tracker.trackGeo(buildTaperedTube(appCurve, 18, 0.088, 0.054, 12));
  bakeVertexColors(appGeo, (_x, y, _z, _nx, _ny, _nz, out) => {
    const s = y > -1.5 ? 0.72 : 0.96;
    out.setRGB(s, s * 0.9, s * 0.88);
  });
  root.add(new THREE.Mesh(appGeo, colonMat));

  // Coiled wet small intestine loops with deep fold shading
  const smallPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 54; i++) {
    const t = i / 54;
    smallPts.push(
      new THREE.Vector3(
        Math.sin(t * Math.PI * 7.8) * 0.88,
        THREE.MathUtils.lerp(0.72, -0.84, t),
        Math.cos(t * Math.PI * 15.6) * 0.25 + 0.08,
      ),
    );
  }
  const smallCurve = new THREE.CatmullRomCurve3(smallPts);
  const smallGeo = tracker.trackGeo(buildTaperedTube(smallCurve, 152, 0.2, 0.168, 18, undefined, 4.0));
  bakeVertexColors(smallGeo, (x, _y, z, _nx, _ny, nz, out) => {
    const front = THREE.MathUtils.clamp((z + 0.22) / 0.55, 0, 1);
    const rim = Math.abs(x) > 0.65 ? 0.82 : 1.0;
    const s = (0.64 + front * 0.36 + Math.max(0, nz) * 0.12) * rim;
    out.setRGB(s, s * 0.92, s * 0.9);
  });
  const smallInt = new THREE.Mesh(smallGeo, smallMat);
  smallInt.castShadow = true;
  root.add(smallInt);

  // Translucent fatty mesenteric connective veil uniting small intestine coils realistically
  const mesenteryGeo = tracker.trackGeo(new THREE.PlaneGeometry(1.75, 1.65, 12, 12));
  const mPos = mesenteryGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < mPos.count; i++) {
    const x = mPos.getX(i);
    const y = mPos.getY(i);
    mPos.setZ(i, Math.sin(x * 3.8 + y * 2.4) * 0.08 - 0.14);
  }
  mesenteryGeo.computeVertexNormals();
  const mesenteryMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9a88e,
      roughness: 0.62,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const mesentery = new THREE.Mesh(mesenteryGeo, mesenteryMat);
  mesentery.position.set(0, -0.04, 0.0);
  root.add(mesentery);

  const flowGroup = new THREE.Group();
  const tracks: FlowTrack[] = [];
  for (let i = 0; i < 26; i++) {
    tracks.push({ curve: i < 13 ? smallCurve : colonCurve, offset: (i % 13) / 13, speed: i < 13 ? 0.35 : 0.24, scale: i < 13 ? 0.85 : 1.15 });
  }
  const bolusMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.1, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xffd268 })),
    tracks.length,
  );
  flowGroup.add(bolusMesh);
  root.add(flowGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      smallInt.scale.set(1.0 + Math.sin(phase * 2.2) * 0.025, 1.0, 1.0 + Math.sin(phase * 2.2) * 0.025);
      colon.scale.set(1.0 + Math.sin(phase * 1.4) * 0.015, 1.0, 1.0);
      taeniaMesh.scale.copy(colon.scale);
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) updateInstancedFlow(bolusMesh, tracks, phase * 0.55, 1.0 + Math.sin(phase * 3) * 0.14, false);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 13. GINJAL & URETER (512px capsular vessels, internal renal pyramids & calyces!)
// ---------------------------------------------------------------------------
export function buildKidneyOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.35, 3.6));

  const maps = createMyocardiumMaps(maxAnisotropy, 709, [148, 42, 50], 0.08);
  const adrenalMaps = createMucosaMaps(maxAnisotropy, 718, [218, 178, 92], 3.0, 8);
  tracker.trackMaps(maps);
  tracker.trackMaps(adrenalMaps);

  const kidneyMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: maps.map,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(2.1, 2.1),
        roughnessMap: maps.roughnessMap,
        roughness: 0.26,
        clearcoat: 0.88,
        clearcoatRoughness: 0.12,
      }),
    ),
    0xaa242e,
    0.26,
  );
  const adrenalMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: adrenalMaps.map,
      normalMap: adrenalMaps.normalMap,
      roughness: 0.44,
      clearcoat: 0.35,
    }),
  );
  const pyramidMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x8f1a24, roughness: 0.38, clearcoat: 0.45 }),
  );
  const pelvisMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf2e4c4, roughness: 0.32, clearcoat: 0.5 }),
  );
  const aortaMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xc93038, roughness: 0.3, clearcoat: 0.72 }),
  );
  const ivcMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x3660a8, roughness: 0.32, clearcoat: 0.68 }),
  );
  const ureterMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe8d9c5, roughness: 0.32, transparent: true, opacity: 0.86 }),
  );

  const wallMaterials = [kidneyMat];

  const aortaMesh = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.18, 0.17, 3.2, 22)), aortaMat);
  aortaMesh.position.set(0.18, 0.1, -0.05);
  const ivcMesh = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.21, 0.2, 3.2, 22)), ivcMat);
  ivcMesh.position.set(-0.22, 0.1, -0.1);
  root.add(aortaMesh, ivcMesh);

  const makeKidney = (side: -1 | 1, yOff: number) => {
    const g = new THREE.Group();
    const geo = tracker.trackGeo(
      deformSphere(0.78, 48, 36, (v) => {
        v.x *= 0.74;
        v.y *= 1.4;
        v.z *= 0.68;
        const hilum = Math.exp(-Math.pow(v.y / 0.52, 2));
        if (v.x * side < 0) v.x *= 1.0 - hilum * 0.58;
        v.x -= side * hilum * 0.12;
      }),
    );
    const body = new THREE.Mesh(geo, kidneyMat);
    body.castShadow = true;
    g.add(body);

    // Subtle surface capsular vessel branching along outer kidney curve
    const capVeinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.18, 0.08, 0.42),
      new THREE.Vector3(side * 0.18, 0.32, 0.46),
      new THREE.Vector3(side * 0.38, 0.56, 0.32),
    ]);
    g.add(
      new THREE.Mesh(
        tracker.trackGeo(buildTaperedTube(capVeinCurve, 14, 0.022, 0.008, 8)),
        ivcMat,
      ),
    );

    // Internal Renal Medulla Pyramids & Pelvis revealed when transparent!
    for (let k = -2; k <= 2; k++) {
      const a = k * 0.48;
      const pyr = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.13, 0.28, 12)), pyramidMat);
      pyr.position.set(side * Math.cos(a) * 0.26, Math.sin(a) * 0.46, 0);
      pyr.rotation.z = side * (Math.PI / 2 - a);
      g.add(pyr);
    }
    const pelvis = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.2, 16, 14)), pelvisMat);
    pelvis.position.set(-side * 0.12, 0, 0);
    pelvis.scale.set(0.9, 1.35, 0.7);
    g.add(pelvis);

    const adrenalGeo = tracker.trackGeo(
      deformSphere(0.32, 22, 16, (v) => {
        v.y *= 0.65;
        v.z *= 0.6;
        if (v.y > 0) v.x *= 0.55;
      }),
    );
    const adrenal = new THREE.Mesh(adrenalGeo, adrenalMat);
    adrenal.position.set(-side * 0.08, 1.06, 0);
    g.add(adrenal);

    g.position.set(side * 1.32, yOff, 0.04);
    g.rotation.z = side * -0.12;
    return g;
  };

  const rKidney = makeKidney(-1, 0.32);
  const lKidney = makeKidney(1, 0.52);
  root.add(rKidney, lKidney);

  const rArt = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.25, 14)), aortaMat);
  rArt.rotation.z = Math.PI / 2;
  rArt.position.set(-0.55, 0.35, 0);
  const lArt = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 14)), aortaMat);
  lArt.rotation.z = Math.PI / 2;
  lArt.position.set(0.68, 0.52, 0);
  root.add(rArt, lArt);

  const uCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.96, 0.15, 0.05),
    new THREE.Vector3(-0.78, -0.75, 0.08),
    new THREE.Vector3(-0.46, -1.88, 0.1),
  ]);
  const uCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.96, 0.35, 0.05),
    new THREE.Vector3(0.76, -0.68, 0.08),
    new THREE.Vector3(0.46, -1.88, 0.1),
  ]);
  root.add(
    new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(uCurveR, 26, 0.075, 12, false)), ureterMat),
    new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(uCurveL, 26, 0.075, 12, false)), ureterMat),
  );

  const flowGroup = new THREE.Group();
  const tracks: FlowTrack[] = [];
  for (let i = 0; i < 22; i++) tracks.push({ curve: i % 2 === 0 ? uCurveR : uCurveL, offset: i / 22, speed: 0.72, scale: 0.9 + (i % 3) * 0.15 });
  const dropMesh = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.065, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe066 })),
    tracks.length,
  );
  flowGroup.add(dropMesh);
  root.add(flowGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      const pulse = 1.0 + Math.sin(phase * 3.0) * 0.025;
      rKidney.scale.setScalar(pulse);
      lKidney.scale.setScalar(pulse);
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) updateInstancedFlow(dropMesh, tracks, phase * 0.52, 1.0, false);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 14. KANDUNG KEMIH (Woven detrusor muscle map + rippling golden urine volume)
// ---------------------------------------------------------------------------
export function buildBladderOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.05, 3.2));

  const maps = createMucosaMaps(maxAnisotropy, 901, [212, 134, 118], 3.0, 16);
  tracker.trackMaps(maps);

  const wallMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        map: maps.map,
        normalMap: maps.normalMap,
        normalScale: new THREE.Vector2(2.4, 2.4),
        roughness: 0.36,
        clearcoat: 0.65,
        sheen: 0.35,
        transparent: true,
        opacity: 0.78,
      }),
    ),
    0xd86e5c,
    0.26,
  );
  const fluidMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffc94d,
      emissive: 0x996600,
      emissiveIntensity: 0.42,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.85,
    }),
  );
  const ureterMat = tracker.trackMat(new THREE.MeshPhysicalMaterial({ color: 0xe6d4be, roughness: 0.34, clearcoat: 0.45 }));
  const wallMaterials = [wallMat];

  const bladderGeo = tracker.trackGeo(
    deformSphere(1.08, 44, 34, (v) => {
      if (v.y < -0.4) {
        const t = Math.min(1, (-v.y - 0.4) / 0.68);
        v.x *= 1.0 - t * 0.35;
        v.z *= 1.0 - t * 0.35;
      }
    }),
  );
  const bladder = new THREE.Mesh(bladderGeo, wallMat);
  bladder.position.y = 0.05;
  bladder.castShadow = true;
  root.add(bladder);

  const fluid = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.92, 32, 24)), fluidMat);
  fluid.position.y = -0.08;
  root.add(fluid);

  const urethra = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 1.0, 20)), wallMat);
  urethra.position.y = -1.25;
  root.add(urethra);

  const uR = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.05, 1.85, -0.35), new THREE.Vector3(-0.72, 0.92, -0.45), new THREE.Vector3(-0.55, 0.15, -0.58)]);
  const uL = new THREE.CatmullRomCurve3([new THREE.Vector3(1.05, 1.85, -0.35), new THREE.Vector3(0.72, 0.92, -0.45), new THREE.Vector3(0.55, 0.15, -0.58)]);
  root.add(
    new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(uR, 22, 0.08, 12, false)), ureterMat),
    new THREE.Mesh(tracker.trackGeo(new THREE.TubeGeometry(uL, 22, 0.08, 12, false)), ureterMat),
  );

  const flowGroup = new THREE.Group();
  const tracks: FlowTrack[] = [];
  for (let i = 0; i < 16; i++) tracks.push({ curve: i % 2 === 0 ? uR : uL, offset: i / 16, speed: 0.72, scale: 1.0 });
  const drops = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.065, 10, 10)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0xffe26b })),
    tracks.length,
  );
  flowGroup.add(drops);
  root.add(flowGroup);

  let phase = 0;
  let curTrans = 0.28;

  return {
    root,
    wallMaterials,
    flowGroups: [flowGroup],
    update(ctx) {
      if (ctx.playing) phase = (phase + ctx.dt * ctx.simValue * 0.28) % 1;
      const fill = phase < 0.72 ? phase / 0.72 : Math.max(0, 1.0 - (phase - 0.72) / 0.28);
      const wallScale = 0.78 + fill * 0.34;
      bladder.scale.set(wallScale, 0.74 + fill * 0.36, wallScale);
      fluid.scale.setScalar(0.32 + fill * 0.68);
      fluid.position.y = -0.35 + fill * 0.32;
      curTrans = THREE.MathUtils.damp(curTrans, Math.max(ctx.transparency, 0.28), 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
      flowGroup.visible = ctx.showFlow;
      if (ctx.showFlow) updateInstancedFlow(drops, tracks, phase * 3.0, 1.0, false);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 15. TENGKORAK & RAHANG (Vertex-sculpted cranium, deep orbits, zygomatic arches, teeth, TMJ)
// ---------------------------------------------------------------------------
export function buildSkullOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.05, 3.4));

  const boneMaps = createBoneMaps(maxAnisotropy);
  tracker.trackMaps(boneMaps);

  const boneMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: boneMaps.map,
      normalMap: boneMaps.normalMap,
      normalScale: new THREE.Vector2(2.4, 2.4),
      roughnessMap: boneMaps.roughnessMap,
      vertexColors: true,
      roughness: 0.46,
      clearcoat: 0.24,
    }),
  );
  const boneTrimMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: boneMaps.map,
      normalMap: boneMaps.normalMap,
      normalScale: new THREE.Vector2(1.6, 1.6),
      roughnessMap: boneMaps.roughnessMap,
      roughness: 0.48,
      clearcoat: 0.22,
    }),
  );
  const darkCavityMat = tracker.trackMat(new THREE.MeshBasicMaterial({ color: 0x06080c }));
  const teethMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf4eee0, roughness: 0.16, clearcoat: 0.85 }),
  );

  const wallMaterials = [boneMat, boneTrimMat];
  const skullGroup = new THREE.Group();
  skullGroup.position.y = 0.22;

  // Vertex-sculpted human cranium with frontal brow, temporal hollows, and occipital bulge
  const craniumGeo = tracker.trackGeo(
    deformSphere(1.16, 64, 48, (v) => {
      v.x *= 0.88;
      v.y *= 1.02;
      v.z *= 1.12;
      // Temporal fossa slight inward pinch
      const temple = Math.exp(-Math.pow((v.y - 0.18) / 0.35, 2) - Math.pow((v.z - 0.28) / 0.4, 2));
      v.x *= 1.0 - temple * 0.11;
      // Supraorbital brow ridge prominence
      if (v.z > 0.72 && v.y > 0.1 && v.y < 0.42) {
        v.z += 0.1 * Math.exp(-Math.pow((v.y - 0.26) / 0.1, 2));
      }
      // Subtle coronal suture ridge across crown
      const suture = Math.exp(-Math.pow((v.z - 0.1) / 0.03, 2)) * (v.y > 0.3 ? 1 : 0);
      v.multiplyScalar(1.0 - suture * 0.015);
    }),
  );
  bakeVertexColors(craniumGeo, (x, y, z, _nx, _ny, _nz, out) => {
    const suture = Math.exp(-Math.pow((z - 0.1) / 0.04, 2)) * (y > 0.2 ? 1 : 0);
    const baseShade = y < -0.35 ? 0.76 : Math.abs(x) > 0.75 && z > 0.1 ? 0.86 : 1.0;
    const s = baseShade * (1.0 - suture * 0.28);
    out.setRGB(s, s * 0.96, s * 0.9);
  });
  const cranium = new THREE.Mesh(craniumGeo, boneMat);
  cranium.position.set(0, 0.36, -0.1);
  cranium.castShadow = true;
  skullGroup.add(cranium);

  // Sculpted Upper Facial Maxilla block
  const maxGeo = tracker.trackGeo(
    deformSphere(0.7, 36, 28, (v) => {
      v.x *= 0.98;
      v.y *= 0.72;
      v.z *= 0.82;
    }),
  );
  bakeVertexColors(maxGeo, (_x, y, _z, _nx, _ny, _nz, out) => {
    const s = y < -0.3 ? 0.82 : 0.96;
    out.setRGB(s, s * 0.95, s * 0.9);
  });
  const maxilla = new THREE.Mesh(maxGeo, boneMat);
  maxilla.position.set(0, -0.35, 0.56);
  skullGroup.add(maxilla);

  // Deep recessed Orbital Eye Sockets + brow rims
  [-1, 1].forEach((side) => {
    const orbGeo = tracker.trackGeo(new THREE.SphereGeometry(0.32, 24, 18));
    orbGeo.scale(1.08, 0.86, 0.46);
    const orb = new THREE.Mesh(orbGeo, darkCavityMat);
    orb.position.set(side * 0.42, 0.08, 1.02);
    skullGroup.add(orb);

    const rim = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.31, 0.075, 12, 26)), boneTrimMat);
    rim.position.set(side * 0.42, 0.08, 0.98);
    rim.scale.set(1.08, 0.88, 1.0);
    skullGroup.add(rim);

    // Swept curved Zygomatic cheekbone arch (zero boxes!)
    const zygCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.52, -0.18, 0.92),
      new THREE.Vector3(side * 0.88, -0.18, 0.58),
      new THREE.Vector3(side * 0.82, -0.1, 0.08),
    ]);
    skullGroup.add(new THREE.Mesh(tracker.trackGeo(buildTaperedTube(zygCurve, 18, 0.12, 0.08, 12)), boneTrimMat));
  });

  // Piriform Nasal Aperture + bony nasal septum
  const nose = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.18, 0.44, 14)), darkCavityMat);
  nose.position.set(0, -0.26, 1.08);
  nose.scale.set(1.0, 1.0, 0.36);
  const septum = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.38, 6)), boneTrimMat);
  septum.position.set(0, -0.26, 1.08);
  skullGroup.add(nose, septum);

  // Anatomically contoured rounded upper teeth arc
  const toothGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.05, 0.08, 6, 10));
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.2;
    const t = new THREE.Mesh(toothGeo, teethMat);
    t.position.set(Math.sin(a) * 0.46, -0.78, 0.56 + Math.cos(a) * 0.46);
    t.rotation.y = a;
    skullGroup.add(t);
  }

  // Swept Mandible jawbone hinging cleanly at TMJ condyles
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.22, 0.08);
  const jawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.74, -0.02, 0.0),
    new THREE.Vector3(-0.68, -0.76, 0.18),
    new THREE.Vector3(-0.34, -0.96, 0.85),
    new THREE.Vector3(0.0, -1.0, 0.98),
    new THREE.Vector3(0.34, -0.96, 0.85),
    new THREE.Vector3(0.68, -0.76, 0.18),
    new THREE.Vector3(0.74, -0.02, 0.0),
  ]);
  const jawGeo = tracker.trackGeo(
    buildTaperedTube(jawCurve, 44, 0.16, 0.16, 16, (t) => 0.85 + 0.35 * Math.sin(t * Math.PI)),
  );
  bakeVertexColors(jawGeo, (_x, y, _z, _nx, _ny, _nz, out) => {
    const s = y < -0.65 ? 0.96 : 0.82;
    out.setRGB(s, s * 0.96, s * 0.9);
  });
  jawPivot.add(new THREE.Mesh(jawGeo, boneMat));

  for (let i = -4; i <= 4; i++) {
    const a = i * 0.2;
    const t = new THREE.Mesh(toothGeo, teethMat);
    t.position.set(Math.sin(a) * 0.43, -0.74, 0.48 + Math.cos(a) * 0.45);
    t.rotation.y = a;
    jawPivot.add(t);
  }
  skullGroup.add(jawPivot);
  root.add(skullGroup);

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      jawPivot.rotation.x = Math.pow(Math.sin(phase * 1.45) * 0.5 + 0.5, 1.4) * 0.42;
      skullGroup.rotation.y = Math.sin(phase * 0.45) * 0.14;
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
    },
    dispose: () => tracker.disposeAll(),
  };
}

// ---------------------------------------------------------------------------
// 16. SENDI LUTUT (Sculpted femur condyles, tibia plateau, MCL/LCL/ACL/PCL, tendon & patella)
// ---------------------------------------------------------------------------
export function buildKneeOrgan(maxAnisotropy: number): BuiltOrgan {
  const tracker = createResourceTracker();
  const root = new THREE.Group();
  root.add(createSurgicalStage(tracker, maxAnisotropy, -2.5, 3.6));

  const boneMaps = createBoneMaps(maxAnisotropy);
  tracker.trackMaps(boneMaps);

  const boneMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      map: boneMaps.map,
      normalMap: boneMaps.normalMap,
      normalScale: new THREE.Vector2(2.2, 2.2),
      roughnessMap: boneMaps.roughnessMap,
      roughness: 0.44,
      clearcoat: 0.28,
    }),
  );
  const cartilageMat = applySubsurfaceGlow(
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x9cd0ee,
        roughness: 0.12,
        clearcoat: 0.96,
        transparent: true,
        opacity: 0.88,
      }),
    ),
    0xa8e0ff,
    0.26,
  );
  const aclMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf0d29c, roughness: 0.34, clearcoat: 0.42 }),
  );
  const pclMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xe68478, roughness: 0.34, clearcoat: 0.42 }),
  );
  const sideLigMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xdcccb8, roughness: 0.38, transparent: true, opacity: 0.72 }),
  );

  const wallMaterials = [boneMat];

  // Curved flared Distal Femur + asymmetric Condyles
  const femurCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.35, -0.04),
    new THREE.Vector3(0, 1.25, 0.06),
    new THREE.Vector3(0, 0.48, 0.0),
  ]);
  const femurShaft = new THREE.Mesh(
    tracker.trackGeo(buildTaperedTube(femurCurve, 26, 0.29, 0.46, 20)),
    boneMat,
  );
  femurShaft.castShadow = true;

  const condyleGeo = tracker.trackGeo(
    deformSphere(0.42, 32, 24, (v) => {
      v.x *= 0.86;
      v.y *= 0.92;
      v.z *= 1.18;
    }),
  );
  const condL = new THREE.Mesh(condyleGeo, boneMat);
  condL.position.set(-0.32, 0.42, -0.05);
  const condR = new THREE.Mesh(condyleGeo, boneMat);
  condR.position.set(0.32, 0.42, -0.05);
  // Glossy hyaline cartilage surface caps
  const capGeo = tracker.trackGeo(new THREE.SphereGeometry(0.39, 24, 16, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55));
  capGeo.scale(0.84, 0.82, 1.14);
  const capL = new THREE.Mesh(capGeo, cartilageMat);
  capL.position.set(-0.32, 0.4, -0.05);
  const capR = capL.clone();
  capR.position.x = 0.32;
  root.add(femurShaft, condL, condR, capL, capR);

  // Lower articulated Leg (Tibia plateau + shaft + slender Fibula + Menisci)
  const tibiaPivot = new THREE.Group();
  tibiaPivot.position.set(0, 0.08, -0.04);

  const platCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, 0.04),
    new THREE.Vector3(0, -0.58, 0.04),
    new THREE.Vector3(0, -2.25, 0.02),
  ]);
  const tibiaMesh = new THREE.Mesh(
    tracker.trackGeo(
      buildTaperedTube(platCurve, 28, 0.62, 0.24, 22, (t, th) => (t < 0.25 ? 1.0 - Math.pow(Math.sin(th), 2) * 0.22 : 1.0)),
    ),
    boneMat,
  );
  tibiaMesh.castShadow = true;
  const fibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.58, -0.46, -0.08),
    new THREE.Vector3(0.54, -2.22, -0.1),
  ]);
  const fibula = new THREE.Mesh(
    tracker.trackGeo(buildTaperedTube(fibCurve, 20, 0.14, 0.09, 14)),
    boneMat,
  );
  tibiaPivot.add(tibiaMesh, fibula);

  // C-shaped Meniscus cushion discs
  const menGeo = tracker.trackGeo(new THREE.TorusGeometry(0.25, 0.068, 12, 26, Math.PI * 1.65));
  menGeo.rotateX(Math.PI / 2);
  const menL = new THREE.Mesh(menGeo, cartilageMat);
  menL.position.set(-0.32, -0.02, 0.04);
  menL.rotation.z = -0.3;
  const menR = new THREE.Mesh(menGeo, cartilageMat);
  menR.position.set(0.32, -0.02, 0.04);
  menR.rotation.z = Math.PI - 0.3;
  tibiaPivot.add(menL, menR);
  root.add(tibiaPivot);

  // Sculpted Patella Kneecap
  const patellaGeo = tracker.trackGeo(
    deformSphere(0.29, 28, 20, (v) => {
      v.y *= 1.18;
      v.z *= 0.48;
      if (v.y < 0) v.x *= 0.78;
    }),
  );
  const patella = new THREE.Mesh(patellaGeo, boneMat);
  root.add(patella);

  // Crossed ACL / PCL + collateral MCL / LCL ligaments
  const aclCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.08, 0.46, 0.0), new THREE.Vector3(0.14, -0.05, 0.22)]);
  const pclCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.08, 0.46, 0.05), new THREE.Vector3(-0.14, -0.08, -0.2)]);
  const mclCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.62, 0.55, 0), new THREE.Vector3(-0.66, -0.42, 0.02)]);
  const lclCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.62, 0.52, -0.04), new THREE.Vector3(0.62, -0.48, -0.08)]);
  root.add(
    new THREE.Mesh(tracker.trackGeo(buildTaperedTube(aclCurve, 12, 0.068, 0.068, 10)), aclMat),
    new THREE.Mesh(tracker.trackGeo(buildTaperedTube(pclCurve, 12, 0.072, 0.072, 10)), pclMat),
    new THREE.Mesh(tracker.trackGeo(buildTaperedTube(mclCurve, 12, 0.055, 0.055, 8)), sideLigMat),
    new THREE.Mesh(tracker.trackGeo(buildTaperedTube(lclCurve, 12, 0.048, 0.048, 8)), sideLigMat),
  );

  let phase = 0;
  let curTrans = 0;

  return {
    root,
    wallMaterials,
    flowGroups: [],
    update(ctx) {
      if (ctx.playing) phase += ctx.dt * ctx.simValue;
      const flex = (Math.sin(phase * 1.15) * 0.5 + 0.5) * 1.28;
      tibiaPivot.rotation.x = flex;
      patella.position.set(0, THREE.MathUtils.lerp(0.32, -0.18, flex / 1.28), THREE.MathUtils.lerp(0.58, 0.52, flex / 1.28));
      patella.rotation.x = flex * 0.48;
      curTrans = THREE.MathUtils.damp(curTrans, ctx.transparency, 6.5, ctx.dt);
      applyWallTransparency(wallMaterials, curTrans);
    },
    dispose: () => tracker.disposeAll(),
  };
}
