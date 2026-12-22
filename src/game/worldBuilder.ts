import * as THREE from 'three';
import { addSeatedBenchPerson, buildPedestrianMesh } from './characters';
import type { SharedAssets } from './materials';
import { createSignTexture } from './textures';
import type {
  Biome,
  Butterfly,
  CityPigeon,
  ChimneySource,
  ChunkRecord,
  ColliderBox,
  HomeResident,
  HomeResidentActivity,
  LawnSprinkler,
  PerchSpot,
  PorchFlag,
  SeatedBenchNpc,
  SpeedBumpRecord,
  SuburbEventKind,
  SuburbEventRecord,
  SwayingTree,
  SwingingSeat,
  TrafficSignalRecord,
  WorldInteractable,
} from './types';
import { buildTrafficMesh } from './vehicles';
import {
  BLOCK_SIZE,
  LOT_HALF,
  ROAD_WIDTH,
  SIDEWALK_WIDTH,
  CITY_GATEWAY_GX,
  blockHash,
  getCellRoadMask,
  getCityBorderGz,
  getEdgePresence,
} from './worldLogic';

export interface WorldBuilderContext {
  assets: SharedAssets;
  sharedMats?: Set<THREE.Material>;
  swayingTrees: SwayingTree[];
  seatedBenchNpcs: SeatedBenchNpc[];
  citySignalMeshes: TrafficSignalRecord[];
  swingingSeats: SwingingSeat[];
  interactables?: WorldInteractable[];
  sprinklers: LawnSprinkler[];
  porchFlags: PorchFlag[];
  chimneys: ChimneySource[];
  butterflies: Butterfly[];
  pigeons?: CityPigeon[];
  speedBumps: SpeedBumpRecord[];
  perchSpots?: PerchSpot[];
  homeResidents?: HomeResident[];
  suburbEvents?: SuburbEventRecord[];
  resolvedEventIds?: Set<string>;
}

export function createChunk(
  ctx: WorldBuilderContext,
  gx: number,
  gz: number,
  biome: Biome,
): ChunkRecord {
  const {
    assets,
    swayingTrees,
    seatedBenchNpcs,
    citySignalMeshes,
    swingingSeats,
    interactables,
    sprinklers,
    porchFlags,
    chimneys,
    butterflies,
    pigeons,
    speedBumps,
    perchSpots,
    homeResidents,
    suburbEvents,
    resolvedEventIds,
  } = ctx;
  const {
    boxGeo,
    cylGeo,
    coneGeo,
    sphereGeo,
    octagonGeo,
    matAsphalt,
    matSidewalk,
    matCurb,
    matGrass,
    matCityPlaza,
    matYellowLine,
    matWhiteLine,
    matWood,
    matFoliage1,
    matFoliage2,
    matBrickRed,
    matBrickBrown,
    matStone,
    matSlateRoof,
    matGlassLit,
    matNeonPink,
    matNeonCyan,
    matNeonGold,
    matHydrant,
    matPole,
    matLampBulb,
    matPorchLight,
    matShopWindowGlow,
    matWater,
    matDriveway,
    matSoil,
    matMulch,
    matLeafDark,
    matLeafAutumn,
    matRoofBrown,
    matRoofTerracotta,
    matStopFace,
    matSignBack,
    matSpeedLimit,
    matPedCross,
    matSignalRedOn,
    matSignalRedOff,
    matSignalGreenOn,
    matSignalGreenOff,
    matSignalAmberOn,
    matSignalAmberOff,
    wheelMat,
    polBlack,
    matLampPool,
    matStringLight,
    matSprinklerWater,
    matSolarPanel,
    maxAnisotropy,
  } = assets;

  const startTrees = swayingTrees.length;
  const startNpcs = seatedBenchNpcs.length;
  const startSignals = citySignalMeshes.length;
  const startSwings = swingingSeats.length;
  const startSprinklers = sprinklers.length;
  const startFlags = porchFlags.length;
  const startButterflies = butterflies.length;
  const startChimneys = chimneys.length;
  const startSpeedBumps = speedBumps.length;
  const startPerchSpots = perchSpots ? perchSpots.length : 0;
  const startResidents = homeResidents ? homeResidents.length : 0;
  const startEvents = suburbEvents ? suburbEvents.length : 0;
  const chunkWorldX = gx * BLOCK_SIZE;
  const chunkWorldZ = gz * BLOCK_SIZE;

  function addTree(parent: THREE.Group, x: number, z: number, scale: number, variant: number) {
    const treeKind = variant % 3;
    const trunk = new THREE.Mesh(cylGeo, matWood);
    trunk.scale.set(0.45 * scale, 2.4 * scale, 0.45 * scale);
    trunk.position.set(x, 1.2 * scale, z);
    trunk.userData.solid = { halfW: 0.34 * scale, halfD: 0.34 * scale, walkThru: true };
    parent.add(trunk);
    // Low soil pit under the trunk
    const pit = new THREE.Mesh(boxGeo, matMulch);
    pit.scale.set(1.3 * scale, 0.3, 1.3 * scale);
    pit.position.set(x, 0.14, z);
    parent.add(pit);

    const foliageGroup = new THREE.Group();
    foliageGroup.position.set(x, 2.2 * scale, z);
    if (treeKind === 0) {
      const canopyMat = variant % 2 === 0 ? matFoliage1 : matLeafDark;
      const crown1 = new THREE.Mesh(coneGeo, canopyMat);
      crown1.scale.set(2.8 * scale, 3.4 * scale, 2.8 * scale);
      crown1.position.set(0, 1.3 * scale, 0);
      foliageGroup.add(crown1);
      const crown2 = new THREE.Mesh(coneGeo, canopyMat);
      crown2.scale.set(2.1 * scale, 2.6 * scale, 2.1 * scale);
      crown2.position.set(0, 2.9 * scale, 0);
      foliageGroup.add(crown2);
    } else if (treeKind === 1) {
      const canopyMat = variant % 4 === 1 ? matFoliage2 : matLeafDark;
      const mainCrown = new THREE.Mesh(sphereGeo, canopyMat);
      mainCrown.scale.set(3.4 * scale, 2.7 * scale, 3.4 * scale);
      mainCrown.position.set(0, 1.4 * scale, 0);
      foliageGroup.add(mainCrown);
      const subCrown1 = new THREE.Mesh(sphereGeo, matFoliage1);
      subCrown1.scale.set(2.3 * scale, 2 * scale, 2.3 * scale);
      subCrown1.position.set(0.85 * scale, 1 * scale, 0.55 * scale);
      foliageGroup.add(subCrown1);
      const subCrown2 = new THREE.Mesh(sphereGeo, canopyMat);
      subCrown2.scale.set(2.1 * scale, 1.9 * scale, 2.1 * scale);
      subCrown2.position.set(-0.8 * scale, 1.15 * scale, -0.5 * scale);
      foliageGroup.add(subCrown2);
    } else {
      const blossomMat =
        variant % 2 === 0
          ? matLeafAutumn
          : new THREE.MeshStandardMaterial({ color: 16020150, roughness: 0.88 });
      const crown = new THREE.Mesh(sphereGeo, blossomMat);
      crown.scale.set(2.7 * scale, 2.3 * scale, 2.7 * scale);
      crown.position.set(0, 1 * scale, 0);
      foliageGroup.add(crown);
    }
    parent.add(foliageGroup);
    swayingTrees.push({
      crown: foliageGroup,
      baseX: x,
      baseZ: z,
      phase: (x * 0.37 + z * 0.53 + variant) % (Math.PI * 2),
    });
  }

  function addGrassTuft(parent: THREE.Group, x: number, z: number) {
    const patch = new THREE.Group();
    patch.position.set(x, 0.2, z);
    const blades: readonly [number, number, number, number][] = [
      [0, 0, 0.42, 0.52],
      [0.24, 0.14, 0.34, 0.42],
      [-0.22, 0.18, 0.36, 0.46],
      [0.12, -0.22, 0.32, 0.38],
    ];
    blades.forEach(([bx, bz, bw, bh], i) => {
      const blade = new THREE.Mesh(coneGeo, i % 2 === 0 ? matFoliage2 : matFoliage1);
      blade.scale.set(bw, bh, bw);
      blade.position.set(bx, bh * 0.5, bz);
      patch.add(blade);
    });
    parent.add(patch);
  }

  function addFlowerBed(parent: THREE.Group, x: number, z: number, w: number, d: number, seed: number) {
    const bed = new THREE.Group();
    bed.position.set(x, 0.21, z);
    const border = new THREE.Mesh(boxGeo, matStone);
    border.scale.set(w + 0.28, 0.18, d + 0.28);
    border.position.set(0, 0.08, 0);
    bed.add(border);
    const soil = new THREE.Mesh(boxGeo, matMulch);
    soil.scale.set(w, 0.22, d);
    soil.position.set(0, 0.1, 0);
    bed.add(soil);
    const palette = [16007006, 16436245, 11032055, 16347926, 3718648, 15485081];
    const cols = Math.max(2, Math.floor(w / 0.55));
    const rows = Math.max(2, Math.floor(d / 0.55));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const fx = -w * 0.4 + (c / Math.max(1, cols - 1)) * w * 0.8;
        const fz = -d * 0.4 + (r / Math.max(1, rows - 1)) * d * 0.8;
        const stem = new THREE.Mesh(cylGeo, matFoliage1);
        stem.scale.set(0.08, 0.28, 0.08);
        stem.position.set(fx, 0.28, fz);
        bed.add(stem);
        const colorHex = palette[Math.floor((seed * 19 + r * 3 + c * 5) % palette.length)];
        const bloom = new THREE.Mesh(
          sphereGeo,
          new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8 }),
        );
        bloom.scale.set(0.26, 0.2, 0.26);
        bloom.position.set(fx, 0.44, fz);
        bed.add(bloom);
      }
    }
    // Occasional fluttering butterflies drifting above suburban flower beds
    if (seed > 0.35) {
      const bfColors = [16766720, 16748544, 16777215, 11788031, 16750016];
      const bfCount = seed > 0.72 ? 2 : 1;
      for (let bi = 0; bi < bfCount; bi++) {
        const bfGroup = new THREE.Group();
        const wingMat = new THREE.MeshBasicMaterial({
          color: bfColors[Math.floor((seed * 13 + bi * 3) % bfColors.length)],
          side: THREE.DoubleSide,
        });
        const lWing = new THREE.Mesh(boxGeo, wingMat);
        lWing.scale.set(0.16, 0.01, 0.12);
        lWing.position.set(-0.08, 0, 0);
        bfGroup.add(lWing);
        const rWing = new THREE.Mesh(boxGeo, wingMat);
        rWing.scale.set(0.16, 0.01, 0.12);
        rWing.position.set(0.08, 0, 0);
        bfGroup.add(rWing);
        const bx = (bi === 0 ? -0.25 : 0.35) * Math.min(1, w * 0.5);
        const bz = (bi === 0 ? 0.15 : -0.2) * Math.min(1, d * 0.5);
        const by = 0.85 + bi * 0.22;
        bfGroup.position.set(bx, by, bz);
        bed.add(bfGroup);
        butterflies.push({
          group: bfGroup,
          leftWing: lWing,
          rightWing: rWing,
          baseX: bx,
          baseY: by,
          baseZ: bz,
          phase: seed * 10 + bi * 2.4,
          speed: 1.5 + bi * 0.35,
        });
      }
    }
    parent.add(bed);
  }

  function addVegetableGarden(parent: THREE.Group, x: number, z: number, seed: number) {
    const garden = new THREE.Group();
    garden.position.set(x, 0.21, z);
    garden.userData.solid = { halfW: 1.7, halfD: 1.2, top: 0.85, walkThru: true };
    const frame = new THREE.Mesh(boxGeo, matWood);
    frame.scale.set(3.4, 0.32, 2.4);
    frame.position.set(0, 0.14, 0);
    garden.add(frame);
    const dirt = new THREE.Mesh(boxGeo, matSoil);
    dirt.scale.set(3.15, 0.34, 2.15);
    dirt.position.set(0, 0.15, 0);
    garden.add(dirt);
    const cropColors = [4906624, 16347926, 15680580];
    for (let row = -1; row <= 1; row++) {
      for (let col = -2; col <= 2; col++) {
        const px = col * 0.55;
        const pz = row * 0.62;
        const leaf = new THREE.Mesh(sphereGeo, matFoliage2);
        leaf.scale.set(0.36, 0.28, 0.36);
        leaf.position.set(px, 0.38, pz);
        garden.add(leaf);
        if (row === 1 || (seed > 0.5 && row === 0)) {
          const stake = new THREE.Mesh(cylGeo, matWood);
          stake.scale.set(0.05, 0.85, 0.05);
          stake.position.set(px, 0.62, pz);
          garden.add(stake);
          const fruit = new THREE.Mesh(
            sphereGeo,
            new THREE.MeshStandardMaterial({
              color: cropColors[(row + 1) % cropColors.length],
              roughness: 0.75,
            }),
          );
          fruit.scale.set(0.16, 0.16, 0.16);
          fruit.position.set(px + 0.08, 0.56, pz);
          garden.add(fruit);
        }
      }
    }
    parent.add(garden);
  }

  function addLawnStatue(parent: THREE.Group, x: number, z: number, variant: number) {
    const statue = new THREE.Group();
    statue.position.set(x, 0.21, z);
    statue.userData.solid = { halfW: 0.62, halfD: 0.62, walkThru: true };
    if (variant % 3 === 0) {
      const base = new THREE.Mesh(cylGeo, matStone);
      base.scale.set(0.65, 0.18, 0.65);
      base.position.set(0, 0.09, 0);
      statue.add(base);
      const pedestal = new THREE.Mesh(cylGeo, matStone);
      pedestal.scale.set(0.24, 0.82, 0.24);
      pedestal.position.set(0, 0.52, 0);
      statue.add(pedestal);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.32, 0.22, 12), matStone);
      bowl.position.set(0, 0.98, 0);
      statue.add(bowl);
      const bathWater = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 12), matWater);
      bathWater.position.set(0, 1.08, 0);
      statue.add(bathWater);
    } else if (variant % 3 === 1) {
      const plinth = new THREE.Mesh(cylGeo, matStone);
      plinth.scale.set(0.5, 0.16, 0.5);
      plinth.position.set(0, 0.08, 0);
      statue.add(plinth);
      const coat = new THREE.Mesh(cylGeo, new THREE.MeshStandardMaterial({ color: 2450411, roughness: 0.8 }));
      coat.scale.set(0.34, 0.45, 0.34);
      coat.position.set(0, 0.38, 0);
      statue.add(coat);
      const beard = new THREE.Mesh(sphereGeo, matWhiteLine);
      beard.scale.set(0.28, 0.26, 0.26);
      beard.position.set(0, 0.64, 0.04);
      statue.add(beard);
      const hat = new THREE.Mesh(coneGeo, matHydrant);
      hat.scale.set(0.32, 0.48, 0.32);
      hat.position.set(0, 0.94, 0);
      statue.add(hat);
    } else {
      const pedestal = new THREE.Mesh(boxGeo, matStone);
      pedestal.scale.set(0.52, 0.78, 0.52);
      pedestal.position.set(0, 0.39, 0);
      statue.add(pedestal);
      const globe = new THREE.Mesh(
        sphereGeo,
        new THREE.MeshStandardMaterial({
          color: 3718648,
          emissive: 165063,
          emissiveIntensity: 0.25,
          roughness: 0.3,
        }),
      );
      globe.scale.set(0.46, 0.46, 0.46);
      globe.position.set(0, 0.98, 0);
      statue.add(globe);
    }
    parent.add(statue);
  }

  function addParkedDrivewayCar(parent: THREE.Group, x: number, z: number, rotY: number, seed: number) {
    const parkedColors = [2450411, 16317180, 4674921, 366185, 14251782, 8141549, 959977];
    const col = parkedColors[Math.floor(seed * parkedColors.length) % parkedColors.length];
    const car = buildTrafficMesh(assets, seed > 0.55 ? 'pickup' : 'sedan', col, Math.floor(seed * 10)).group;
    car.scale.setScalar(0.92);
    car.position.set(x, 0.21, z);
    car.rotation.y = rotY;
    car.userData.solid = { halfW: 1.2, halfD: 2.35 };
    parent.add(car);
  }

  function addSuburbanPond(parent: THREE.Group, x: number, z: number, rx: number, rz: number) {
    const pond = new THREE.Group();
    pond.position.set(x, 0.2, z);
    pond.userData.solid = { halfW: rx + 0.45, halfD: rz + 0.45 };
    const bank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 18), matStone);
    bank.scale.set(rx + 0.55, 1, rz + 0.55);
    bank.position.set(0, 0.06, 0);
    pond.add(bank);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 18), matWater);
    water.scale.set(rx, 1, rz);
    water.position.set(0, 0.08, 0);
    pond.add(water);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      const boulder = new THREE.Mesh(sphereGeo, matStone);
      boulder.scale.set(0.75 + (i % 2) * 0.35, 0.45, 0.65);
      boulder.position.set(Math.cos(ang) * (rx + 0.25), 0.2, Math.sin(ang) * (rz + 0.25));
      pond.add(boulder);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 10), matFoliage2);
      pad.position.set(Math.cos(ang + 0.4) * (rx * 0.55), 0.18, Math.sin(ang + 0.4) * (rz * 0.55));
      pond.add(pad);
    }
    parent.add(pond);
  }

  function addParkBench(parent: THREE.Group, x: number, z: number, rotY: number, withNpc = true, seed = 0.5) {
    const bench = new THREE.Group();
    bench.position.set(x, 0.2, z);
    bench.rotation.y = rotY;
    bench.userData.solid = { halfW: 1.1, halfD: 0.42, top: 0.95, walkThru: true };
    if (interactables) {
      const marker = new THREE.Group();
      marker.userData.keep = true;
      // Sit on the free side of the bench, away from the NPC
      marker.position.set(withNpc ? (seed > 0.5 ? -0.62 : 0.62) : 0, 0.48, 0.02);
      bench.add(marker);
      interactables.push({ kind: 'bench', marker, label: 'Sit on bench' });
    }
    const seat = new THREE.Mesh(boxGeo, matWood);
    seat.scale.set(2.1, 0.12, 0.62);
    seat.position.set(0, 0.48, 0);
    bench.add(seat);
    const back = new THREE.Mesh(boxGeo, matWood);
    back.scale.set(2.1, 0.45, 0.1);
    back.position.set(0, 0.78, -0.26);
    back.rotation.x = -0.18;
    bench.add(back);
    for (const lx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(boxGeo, matPole);
      leg.scale.set(0.12, 0.48, 0.56);
      leg.position.set(lx, 0.24, 0);
      bench.add(leg);
    }
    parent.add(bench);
    if (withNpc) {
      const seatShift = seed > 0.5 ? 0.42 : -0.42;
      addSeatedBenchPerson(
        assets,
        seatedBenchNpcs,
        parent,
        x + Math.cos(rotY) * seatShift,
        z - Math.sin(rotY) * seatShift,
        rotY,
        seed,
      );
    }
  }

  function addBushCluster(parent: THREE.Group, x: number, z: number, seed: number) {
    const bush = new THREE.Group();
    bush.position.set(x, 0.2, z);
    bush.userData.solid = { halfW: 0.95, halfD: 0.85, top: 1.05, walkThru: true };
    const offsets: readonly [number, number, number][] = [
      [0, 0, 1.15],
      [0.65, 0.25, 0.88],
      [-0.58, 0.32, 0.92],
      [0.15, -0.52, 0.82],
    ];
    offsets.forEach(([bx, bz, sc], idx) => {
      const shrub = new THREE.Mesh(sphereGeo, idx % 2 === 0 ? matFoliage1 : matFoliage2);
      shrub.scale.set(sc * 1.25, sc * 0.95, sc * 1.25);
      shrub.position.set(bx, sc * 0.42, bz);
      bush.add(shrub);
    });
    if (seed > 0.55) {
      addFlowerBed(parent, x + 1.4, z + 0.8, 1.6, 0.9, seed);
    }
    parent.add(bush);
  }

  const swingXConst = -2.2;

  function addSuburbanPlayground(parent: THREE.Group, x: number, z: number, seed: number) {
    const pg = new THREE.Group();
    pg.position.set(x, 0.2, z);
    // Only the swing frames and the tower block you; the pad and slide stay open
    for (const [sx, sz, hw, hd, wt] of [
      [swingXConst - 1.7, -1.2, 0.3, 0.85, true],
      [swingXConst + 1.7, -1.2, 0.3, 0.85, true],
      [2.1, 0.6, 0.95, 0.95, false],
    ] as const) {
      const marker = new THREE.Group();
      marker.position.set(sx, 0, sz);
      marker.userData.solid = { halfW: hw, halfD: hd, walkThru: wt };
      pg.add(marker);
    }
    const pad = new THREE.Mesh(boxGeo, matMulch);
    pad.scale.set(9.2, 0.08, 7.6);
    pad.position.set(0, 0.04, 0);
    pg.add(pad);
    const swingX = -2.2;
    const topBar = new THREE.Mesh(cylGeo, matHydrant);
    topBar.rotation.z = Math.PI / 2;
    topBar.scale.set(0.14, 3.6, 0.14);
    topBar.position.set(swingX, 2.75, -1.2);
    pg.add(topBar);
    for (const endX of [swingX - 1.7, swingX + 1.7]) {
      for (const sZ of [-0.65, 0.65]) {
        const leg = new THREE.Mesh(cylGeo, matPole);
        leg.scale.set(0.11, 2.9, 0.11);
        leg.position.set(endX, 1.4, -1.2 + sZ);
        leg.rotation.x = sZ > 0 ? -0.22 : 0.22;
        pg.add(leg);
      }
    }
    for (let si = 0; si < 2; si++) {
      const seatOff = si === 0 ? -0.7 : 0.7;
      const swingPivot = new THREE.Group();
      swingPivot.position.set(swingX + seatOff, 2.75, -1.2);
      const chain1 = new THREE.Mesh(cylGeo, matPole);
      chain1.scale.set(0.03, 1.95, 0.03);
      chain1.position.set(-0.22, -1.0, 0);
      swingPivot.add(chain1);
      const chain2 = new THREE.Mesh(cylGeo, matPole);
      chain2.scale.set(0.03, 1.95, 0.03);
      chain2.position.set(0.22, -1.0, 0);
      swingPivot.add(chain2);
      const seat = new THREE.Mesh(boxGeo, matNeonGold);
      seat.scale.set(0.55, 0.08, 0.26);
      seat.position.set(0, -1.97, 0);
      swingPivot.add(seat);
      pg.add(swingPivot);
      const seatRec: SwingingSeat = {
        pivot: swingPivot,
        phase: seed * Math.PI * 2 + si * 1.9,
        amp: 0.22 + (si % 2) * 0.08,
        speed: 1.65 + (si % 2) * 0.22,
      };
      swingingSeats.push(seatRec);
      if (interactables) {
        const seatMarker = new THREE.Group();
        seatMarker.userData.keep = true;
        seatMarker.position.set(swingX + seatOff, 0.95, -1.2);
        pg.add(seatMarker);
        interactables.push({ kind: 'swing', marker: seatMarker, swing: seatRec, label: 'Ride the swing' });
      }
    }
    const towerX = 2.1;
    const towerZ = 0.6;
    const platform = new THREE.Mesh(boxGeo, matWood);
    platform.scale.set(1.8, 0.16, 1.8);
    platform.position.set(towerX, 1.65, towerZ);
    pg.add(platform);
    for (const px of [-0.8, 0.8]) {
      for (const pz of [-0.8, 0.8]) {
        const post = new THREE.Mesh(boxGeo, matWood);
        post.scale.set(0.16, 2.9, 0.16);
        post.position.set(towerX + px, 1.45, towerZ + pz);
        pg.add(post);
      }
    }
    const canopy = new THREE.Mesh(coneGeo, seed > 0.5 ? matHydrant : matNeonCyan);
    canopy.scale.set(2.4, 1.05, 2.4);
    canopy.position.set(towerX, 3.35, towerZ);
    pg.add(canopy);
    const chute = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: 16436245, roughness: 0.45 }));
    chute.scale.set(0.85, 0.14, 2.65);
    chute.position.set(towerX, 0.92, towerZ + 1.85);
    chute.rotation.x = 0.56;
    pg.add(chute);
    parent.add(pg);
  }

  function fillSuburbanGreenSpace(
    parent: THREE.Group,
    colliders: ColliderBox[],
    cx: number,
    cz: number,
    lx: number,
    lz: number,
    seed: number,
    variantIdx: number,
  ) {
    const featureType = variantIdx % 3;
    if (featureType === 0) {
      addSuburbanPond(parent, lx - 1.5, lz - 1, 4.4, 3.3);
      addParkBench(parent, lx + 4.4, lz + 2.2, -0.5, true, seed);
      addBushCluster(parent, lx + 4.8, lz - 3.6, seed);
      addTree(parent, lx - 6.8, lz + 4.6, 1.15, variantIdx);
      addTree(parent, lx + 6.4, lz - 5.2, 1.05, variantIdx + 1);
      addGrassTuft(parent, lx - 5.2, lz - 5.5);
      addGrassTuft(parent, lx + 2.4, lz + 5.6);
      colliders.push({
        minX: cx + lx - 5.6,
        maxX: cx + lx + 2.8,
        minZ: cz + lz - 4.2,
        maxZ: cz + lz + 2.4,
      });
    } else if (featureType === 1) {
      addSuburbanPlayground(parent, lx, lz, seed);
      addParkBench(parent, lx - 5.8, lz + 3.4, 0.45, true, 1 - seed);
      addBushCluster(parent, lx + 5.8, lz - 3.4, seed);
      addTree(parent, lx - 6.4, lz - 4.8, 1.1, variantIdx + 2);
      addTree(parent, lx + 6.2, lz + 4.8, 0.98, variantIdx);
      addGrassTuft(parent, lx + 0.5, lz - 5.6);
      colliders.push({
        minX: cx + lx - 4.4,
        maxX: cx + lx + 4.4,
        minZ: cz + lz - 3.6,
        maxZ: cz + lz + 3.6,
      });
    } else {
      const groveOffsets: readonly [number, number, number][] = [
        [-5.2, -4.5, 1.25],
        [4.8, -4.2, 1.15],
        [-4.6, 4.6, 1.05],
        [5.1, 4.4, 1.2],
        [0.2, -1.2, 1.3],
        [-1.8, 2.4, 0.95],
      ];
      groveOffsets.forEach(([ox, oz, sc], idx) => {
        addTree(parent, lx + ox, lz + oz, sc, variantIdx + idx);
      });
      addBushCluster(parent, lx + 2.6, lz + 1.4, seed);
      addBushCluster(parent, lx - 2.8, lz - 2.2, 1 - seed);
      addFlowerBed(parent, lx + 0.8, lz + 5.2, 3, 1.2, seed);
      addPicnicTable(parent, lx - 0.4, lz + 2.6, (seed - 0.5) * 0.8, seed > 0.45);
      addGrassTuft(parent, lx - 5.8, lz + 0.4);
      addGrassTuft(parent, lx + 5.8, lz - 0.6);
    }
  }

  function addBackyardPool(parent: THREE.Group, x: number, z: number) {
    const pool = new THREE.Group();
    pool.position.set(x, 0.21, z);
    pool.userData.solid = { halfW: 2.4, halfD: 1.55 };
    const coping = new THREE.Mesh(boxGeo, matStone);
    coping.scale.set(4.8, 0.14, 3.1);
    coping.position.set(0, 0.05, 0);
    pool.add(coping);
    const water = new THREE.Mesh(boxGeo, matWater);
    water.scale.set(4.1, 0.16, 2.4);
    water.position.set(0, 0.06, 0);
    pool.add(water);
    // Two little poolside lounge chairs
    const chairMat = new THREE.MeshStandardMaterial({ color: 16119285, roughness: 0.7 });
    const towelMat = new THREE.MeshStandardMaterial({ color: 16347926, roughness: 0.85 });
    for (const cx of [-1.2, 0.9]) {
      const chair = new THREE.Mesh(boxGeo, chairMat);
      chair.scale.set(0.75, 0.18, 1.45);
      chair.position.set(cx, 0.22, -2.15);
      pool.add(chair);
      const back = new THREE.Mesh(boxGeo, towelMat);
      back.scale.set(0.68, 0.12, 0.58);
      back.position.set(cx, 0.42, -2.6);
      back.rotation.x = 0.62;
      pool.add(back);
    }
    parent.add(pool);
  }

  function addPatioDeckPergola(parent: THREE.Group, x: number, z: number) {
    const deck = new THREE.Group();
    deck.position.set(x, 0.21, z);
    deck.userData.solid = { halfW: 2.35, halfD: 1.65 };
    const floor = new THREE.Mesh(boxGeo, matWood);
    floor.scale.set(4.6, 0.18, 3.2);
    floor.position.set(0, 0.08, 0);
    deck.add(floor);
    for (const px of [-2.0, 2.0]) {
      for (const pz of [-1.3, 1.3]) {
        const post = new THREE.Mesh(boxGeo, matWood);
        post.scale.set(0.16, 2.45, 0.16);
        post.position.set(px, 1.3, pz);
        deck.add(post);
      }
    }
    for (const bz of [-1.3, 1.3]) {
      const beam = new THREE.Mesh(boxGeo, matWood);
      beam.scale.set(4.6, 0.16, 0.18);
      beam.position.set(0, 2.55, bz);
      deck.add(beam);
    }
    for (let s = -1.8; s <= 1.8; s += 0.6) {
      const slat = new THREE.Mesh(boxGeo, matWood);
      slat.scale.set(0.12, 0.1, 3.0);
      slat.position.set(s, 2.68, 0);
      deck.add(slat);
    }
    const table = new THREE.Mesh(boxGeo, matStone);
    table.scale.set(1.4, 0.12, 0.9);
    table.position.set(0, 0.78, 0);
    deck.add(table);
    const tLeg = new THREE.Mesh(cylGeo, matPole);
    tLeg.scale.set(0.16, 0.66, 0.16);
    tLeg.position.set(0, 0.44, 0);
    deck.add(tLeg);
    // Warm string lights draped overhead across the pergola (glows at sunset & night)
    for (const sz of [-1.05, -0.35, 0.35, 1.05]) {
      const wire = new THREE.Mesh(cylGeo, polBlack);
      wire.rotation.z = Math.PI / 2;
      wire.scale.set(0.018, 4.0, 0.018);
      wire.position.set(0, 2.48, sz);
      deck.add(wire);
      for (let bx = -1.6; bx <= 1.6; bx += 0.8) {
        const sag = (1 - (bx * bx) / 3.2) * 0.18;
        const bulb = new THREE.Mesh(sphereGeo, matStringLight);
        bulb.scale.set(0.1, 0.12, 0.1);
        bulb.position.set(bx, 2.44 - sag, sz);
        deck.add(bulb);
      }
    }
    // Classic backyard dome kettle grill beside the patio deck
    const grill = new THREE.Group();
    grill.position.set(2.05, 0.18, 0.95);
    for (let li = 0; li < 3; li++) {
      const ang = (li * Math.PI * 2) / 3;
      const gLeg = new THREE.Mesh(cylGeo, matPole);
      gLeg.scale.set(0.04, 0.65, 0.04);
      gLeg.position.set(Math.cos(ang) * 0.22, 0.32, Math.sin(ang) * 0.22);
      gLeg.rotation.z = -Math.cos(ang) * 0.18;
      gLeg.rotation.x = Math.sin(ang) * 0.18;
      grill.add(gLeg);
    }
    const kettle = new THREE.Mesh(sphereGeo, polBlack);
    kettle.scale.set(0.62, 0.56, 0.62);
    kettle.position.set(0, 0.72, 0);
    grill.add(kettle);
    const rimRing = new THREE.Mesh(cylGeo, matStone);
    rimRing.scale.set(0.64, 0.04, 0.64);
    rimRing.position.set(0, 0.72, 0);
    grill.add(rimRing);
    const handle = new THREE.Mesh(boxGeo, matWood);
    handle.scale.set(0.24, 0.05, 0.06);
    handle.position.set(0, 1.02, 0);
    grill.add(handle);
    deck.add(grill);
    parent.add(deck);
  }

  function addLawnSprinkler(parent: THREE.Group, x: number, z: number, seed: number) {
    const sp = new THREE.Group();
    sp.position.set(x, 0.21, z);
    const base = new THREE.Mesh(cylGeo, matFoliage1);
    base.scale.set(0.28, 0.06, 0.28);
    base.position.set(0, 0.03, 0);
    sp.add(base);
    const head = new THREE.Group();
    head.position.set(0, 0.14, 0);
    const riser = new THREE.Mesh(cylGeo, matNeonGold);
    riser.scale.set(0.06, 0.18, 0.06);
    head.add(riser);
    const jetGroup = new THREE.Group();
    for (const side of [-1, 1]) {
      const nozzle = new THREE.Mesh(boxGeo, matNeonGold);
      nozzle.scale.set(0.18, 0.05, 0.05);
      nozzle.position.set(side * 0.08, 0.06, 0);
      head.add(nozzle);
      // Translucent arcing water spray droplets
      for (let d = 1; d <= 5; d++) {
        const drop = new THREE.Mesh(sphereGeo, matSprinklerWater);
        const t = d / 5;
        drop.scale.set(0.09 + t * 0.12, 0.06 + t * 0.06, 0.09 + t * 0.12);
        drop.position.set(side * (0.28 + t * 2.15), 0.1 + Math.sin(t * Math.PI) * 0.92, 0);
        jetGroup.add(drop);
      }
    }
    head.add(jetGroup);
    sp.add(head);
    parent.add(sp);
    sprinklers.push({
      head,
      jetGroup,
      phase: seed * Math.PI * 2,
      speed: 2.3 + (seed % 0.4) * 1.6,
    });
  }

  function addPicnicTable(parent: THREE.Group, x: number, z: number, rotY: number, withUmbrella: boolean) {
    const pt = new THREE.Group();
    pt.position.set(x, 0.21, z);
    pt.rotation.y = rotY;
    pt.userData.solid = { halfW: 1.15, halfD: 1.05, top: 0.95, walkThru: true };
    const top = new THREE.Mesh(boxGeo, matWood);
    top.scale.set(2.2, 0.09, 0.95);
    top.position.set(0, 0.72, 0);
    pt.add(top);
    const cloth = new THREE.Mesh(
      boxGeo,
      new THREE.MeshStandardMaterial({ color: 14427686, roughness: 0.85 }),
    );
    cloth.scale.set(1.5, 0.11, 1.0);
    cloth.position.set(0, 0.72, 0);
    pt.add(cloth);
    for (const bz of [-0.72, 0.72]) {
      const bench = new THREE.Mesh(boxGeo, matWood);
      bench.scale.set(2.15, 0.08, 0.34);
      bench.position.set(0, 0.42, bz);
      pt.add(bench);
    }
    for (const lx of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(boxGeo, matWood);
      leg.scale.set(0.12, 0.72, 1.18);
      leg.position.set(lx, 0.36, 0);
      pt.add(leg);
    }
    if (withUmbrella) {
      const uPole = new THREE.Mesh(cylGeo, matPole);
      uPole.scale.set(0.06, 2.2, 0.06);
      uPole.position.set(0, 1.15, 0);
      pt.add(uPole);
      const canopy = new THREE.Mesh(
        coneGeo,
        new THREE.MeshStandardMaterial({ color: 16436245, roughness: 0.75 }),
      );
      canopy.scale.set(2.8, 0.65, 2.8);
      canopy.position.set(0, 2.35, 0);
      pt.add(canopy);
    }
    parent.add(pt);
  }

  function addGarageSaleTable(parent: THREE.Group, x: number, z: number, rotY: number, seed: number) {
    const gs = new THREE.Group();
    gs.position.set(x, 0.21, z);
    gs.rotation.y = rotY;
    gs.userData.solid = { halfW: 1.1, halfD: 0.6, top: 0.9, walkThru: true };
    const clothColors = [16436245, 3900150, 15485081, 16317180];
    const tCloth = new THREE.Mesh(
      boxGeo,
      new THREE.MeshStandardMaterial({
        color: clothColors[Math.floor(seed * clothColors.length) % clothColors.length],
        roughness: 0.85,
      }),
    );
    tCloth.scale.set(2.1, 0.08, 0.9);
    tCloth.position.set(0, 0.76, 0);
    gs.add(tCloth);
    for (const [lx, lz] of [
      [-0.92, -0.34],
      [0.92, -0.34],
      [-0.92, 0.34],
      [0.92, 0.34],
    ] as const) {
      const leg = new THREE.Mesh(cylGeo, matPole);
      leg.scale.set(0.04, 0.74, 0.04);
      leg.position.set(lx, 0.37, lz);
      gs.add(leg);
    }
    // Cardboard box, stack of books, and vintage lamp on table
    const boxMat = new THREE.MeshStandardMaterial({ color: 13275743, roughness: 0.92 });
    const cBox = new THREE.Mesh(boxGeo, boxMat);
    cBox.scale.set(0.5, 0.3, 0.42);
    cBox.position.set(-0.62, 0.95, 0.04);
    gs.add(cBox);
    const books = new THREE.Mesh(
      boxGeo,
      new THREE.MeshStandardMaterial({ color: 2450411, roughness: 0.85 }),
    );
    books.scale.set(0.32, 0.16, 0.24);
    books.position.set(0.06, 0.88, -0.05);
    gs.add(books);
    const lampBase = new THREE.Mesh(cylGeo, matNeonGold);
    lampBase.scale.set(0.14, 0.32, 0.14);
    lampBase.position.set(0.65, 0.96, 0);
    gs.add(lampBase);
    const lampShade = new THREE.Mesh(
      coneGeo,
      new THREE.MeshStandardMaterial({ color: 16708551, roughness: 0.75 }),
    );
    lampShade.scale.set(0.36, 0.24, 0.36);
    lampShade.position.set(0.65, 1.2, 0);
    gs.add(lampShade);
    parent.add(gs);
  }

  function addPorchCat(parent: THREE.Group, x: number, y: number, z: number, seed: number) {
    const catColors = [14842178, 2236962, 10256734, 15263976];
    const catMat = new THREE.MeshStandardMaterial({
      color: catColors[Math.floor(seed * catColors.length) % catColors.length],
      roughness: 0.9,
    });
    const cat = new THREE.Group();
    cat.position.set(x, y, z);
    cat.rotation.y = (seed - 0.5) * 2.2;
    const body = new THREE.Mesh(sphereGeo, catMat);
    body.scale.set(0.36, 0.2, 0.28);
    body.position.set(0, 0.08, 0);
    cat.add(body);
    const cHead = new THREE.Mesh(sphereGeo, catMat);
    cHead.scale.set(0.18, 0.16, 0.18);
    cHead.position.set(0.18, 0.16, 0.04);
    cat.add(cHead);
    for (const ez of [-0.04, 0.1]) {
      const ear = new THREE.Mesh(coneGeo, catMat);
      ear.scale.set(0.06, 0.09, 0.05);
      ear.position.set(0.18, 0.26, ez);
      cat.add(ear);
    }
    const tail = new THREE.Mesh(cylGeo, catMat);
    tail.scale.set(0.05, 0.26, 0.05);
    tail.rotation.z = Math.PI / 2;
    tail.rotation.y = 0.5;
    tail.position.set(-0.22, 0.08, -0.06);
    cat.add(tail);
    parent.add(cat);
  }

  function addTrampoline(parent: THREE.Group, x: number, z: number) {
    const tramp = new THREE.Group();
    tramp.position.set(x, 0.21, z);
    tramp.userData.solid = { halfW: 1.6, halfD: 1.6, top: 0.85, walkThru: true };
    const padMat = new THREE.MeshStandardMaterial({ color: 2450411, roughness: 0.75 });
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.08, 16), polBlack);
    mat.position.set(0, 0.72, 0);
    tramp.add(mat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.14, 6, 18), padMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.72, 0);
    tramp.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leg = new THREE.Mesh(cylGeo, matPole);
      leg.scale.set(0.08, 0.72, 0.08);
      leg.position.set(Math.cos(a) * 1.38, 0.36, Math.sin(a) * 1.38);
      tramp.add(leg);
    }
    parent.add(tramp);
  }

  function addCurbBins(parent: THREE.Group, x: number, z: number) {
    const bins = new THREE.Group();
    bins.position.set(x, 0.2, z);
    bins.userData.solid = { halfW: 0.68, halfD: 0.42, top: 0.95, walkThru: true };
    const binConfigs: readonly [number, number, number][] = [
      [0, 0, 2962235], // charcoal trash
      [0.62, 0.06, 2450411], // blue recycling
    ];
    for (const [bx, bz, col] of binConfigs) {
      const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 });
      const body = new THREE.Mesh(boxGeo, bMat);
      body.scale.set(0.46, 0.78, 0.48);
      body.position.set(bx, 0.39, bz);
      bins.add(body);
      const lid = new THREE.Mesh(boxGeo, bMat);
      lid.scale.set(0.5, 0.09, 0.52);
      lid.position.set(bx, 0.82, bz);
      bins.add(lid);
    }
    parent.add(bins);
  }

  function addPicketFenceRun(
    parent: THREE.Group,
    x: number,
    z: number,
    length: number,
    rotY: number,
    fenceMat: THREE.MeshStandardMaterial,
  ) {
    const run = new THREE.Group();
    run.position.set(x, 0.2, z);
    run.rotation.y = rotY;
    run.userData.solid = { halfW: length / 2 + 0.05, halfD: 0.16, top: 0.95 };
    const postCount = Math.max(2, Math.round(length / 1.4) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = -length / 2 + (i / (postCount - 1)) * length;
      const post = new THREE.Mesh(boxGeo, fenceMat);
      post.scale.set(0.14, 1.05, 0.14);
      post.position.set(px, 0.52, 0);
      run.add(post);
    }
    for (const ry of [0.34, 0.78]) {
      const rail = new THREE.Mesh(boxGeo, fenceMat);
      rail.scale.set(length, 0.1, 0.07);
      rail.position.set(0, ry, 0);
      run.add(rail);
    }
    const picketCount = Math.max(4, Math.floor(length / 0.45));
    for (let p = 0; p < picketCount; p++) {
      const px = -length / 2 + ((p + 0.5) / picketCount) * length;
      const picket = new THREE.Mesh(boxGeo, fenceMat);
      picket.scale.set(0.11, 0.88, 0.05);
      picket.position.set(px, 0.48, 0.04);
      run.add(picket);
    }
    parent.add(run);
  }

  function addLeafPatch(parent: THREE.Group, x: number, z: number, seed: number) {
    const palette = [14251782, 16096779, 12802079, 15246874];
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + seed * 4;
      const rad = 0.25 + ((i * 37) % 10) * 0.14;
      const leaf = new THREE.Mesh(
        boxGeo,
        new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.92 }),
      );
      leaf.scale.set(0.26, 0.03, 0.18);
      leaf.position.set(x + Math.cos(ang) * rad, 0.175, z + Math.sin(ang) * rad);
      leaf.rotation.y = ang;
      parent.add(leaf);
    }
  }

  function addLemonadeStand(parent: THREE.Group, x: number, z: number, rotY: number) {
    const stand = new THREE.Group();
    stand.position.set(x, 0.2, z);
    stand.rotation.y = rotY;
    stand.userData.solid = { halfW: 1.05, halfD: 0.55 };
    if (interactables) {
      const marker = new THREE.Group();
      marker.userData.keep = true;
      marker.position.set(0, 0.25, 0.95);
      stand.add(marker);
      interactables.push({ kind: 'stand', marker, label: 'Buy lemonade ($2)' });
    }
    // Kid running the stand, standing behind the counter and waving
    const kid = buildPedestrianMesh(assets, 3 + (Math.abs(Math.floor(x * 7 + z * 13)) % 6), { isChild: true });
    kid.group.position.set(0, 0, -0.78);
    kid.group.userData.keep = true;
    stand.add(kid.group);
    if (seatedBenchNpcs) {
      seatedBenchNpcs.push({
        mesh: kid.group,
        head: kid.head,
        rightArm: kid.rightArm,
        offsetX: 0,
        offsetZ: 0,
        rotY: 0,
        phase: 0.4 + (Math.abs(x + z) % 3),
      });
    }
    const base = new THREE.Mesh(boxGeo, matWood);
    base.scale.set(1.9, 0.9, 0.85);
    base.position.set(0, 0.45, 0);
    stand.add(base);
    const counter = new THREE.Mesh(boxGeo, matWhiteLine);
    counter.scale.set(2.05, 0.09, 0.95);
    counter.position.set(0, 0.94, 0);
    stand.add(counter);
    const signTex = createSignTexture((ctx, s) => {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, s - 16, s - 16);
      ctx.fillStyle = '#713f12';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LEMONADE', s / 2, s * 0.38);
      ctx.font = 'bold 52px sans-serif';
      ctx.fillStyle = '#b45309';
      ctx.fillText('$2', s / 2, s * 0.72);
    }, maxAnisotropy);
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 });
    const frontSign = new THREE.Mesh(boxGeo, signMat);
    frontSign.scale.set(1.65, 0.45, 0.05);
    frontSign.position.set(0, 0.52, 0.44);
    stand.add(frontSign);
    for (const px of [-0.88, 0.88]) {
      const post = new THREE.Mesh(boxGeo, matWood);
      post.scale.set(0.1, 2.05, 0.1);
      post.position.set(px, 1.05, -0.32);
      stand.add(post);
    }
    const awningMat = new THREE.MeshStandardMaterial({ color: 16498468, roughness: 0.72 });
    const awning = new THREE.Mesh(boxGeo, awningMat);
    awning.scale.set(2.1, 0.14, 1.15);
    awning.position.set(0, 2.05, 0.08);
    awning.rotation.x = 0.22;
    stand.add(awning);
    const pitcher = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 16769024, roughness: 0.25 }),
    );
    pitcher.position.set(-0.32, 1.12, 0.05);
    stand.add(pitcher);
    for (const cx of [0.15, 0.42]) {
      const cup = new THREE.Mesh(cylGeo, matWhiteLine);
      cup.scale.set(0.12, 0.14, 0.12);
      cup.position.set(cx, 1.05, 0.12);
      stand.add(cup);
    }
    parent.add(stand);
  }

  function addLittleLibrary(parent: THREE.Group, x: number, z: number, rotY: number) {
    const lib = new THREE.Group();
    lib.position.set(x, 0.2, z);
    lib.rotation.y = rotY;
    lib.userData.solid = { halfW: 0.42, halfD: 0.42, walkThru: true };
    if (interactables) {
      const marker = new THREE.Group();
      marker.userData.keep = true;
      marker.position.set(0, 0.25, 0.85);
      lib.add(marker);
      interactables.push({ kind: 'library', marker, label: 'Read a free book' });
    }
    const post = new THREE.Mesh(boxGeo, matWood);
    post.scale.set(0.14, 1.15, 0.14);
    post.position.set(0, 0.58, 0);
    lib.add(post);
    const boxMat = new THREE.MeshStandardMaterial({ color: 3718648, roughness: 0.75 });
    const cab = new THREE.Mesh(boxGeo, boxMat);
    cab.scale.set(0.72, 0.62, 0.48);
    cab.position.set(0, 1.42, 0);
    lib.add(cab);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.34, 4), matRoofBrown);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.1, 1, 0.85);
    roof.position.set(0, 1.88, 0);
    lib.add(roof);
    const booksColors = [15680580, 16498468, 2278750, 14870768];
    for (let i = 0; i < 4; i++) {
      const book = new THREE.Mesh(
        boxGeo,
        new THREE.MeshStandardMaterial({ color: booksColors[i], roughness: 0.8 }),
      );
      book.scale.set(0.11, 0.32, 0.28);
      book.position.set(-0.2 + i * 0.13, 1.38, 0.14);
      lib.add(book);
    }
    parent.add(lib);
  }

  function addStreetNameSign(parent: THREE.Group, x: number, z: number, nsName: string, ewName: string) {
    const post = new THREE.Mesh(cylGeo, matPole);
    post.scale.set(0.1, 3.1, 0.1);
    post.position.set(x, 1.55, z);
    post.userData.solid = { halfW: 0.24, halfD: 0.24, walkThru: true };
    parent.add(post);
    const makeStreetTex = (label: string) =>
      createSignTexture((ctx, s) => {
        ctx.fillStyle = '#14532d';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 10;
        ctx.strokeRect(10, 56, s - 20, s - 112);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 42px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, s / 2, s / 2);
      }, maxAnisotropy);
    const nsTex = makeStreetTex(nsName);
    const ewTex = makeStreetTex(ewName);
    const nsMat = new THREE.MeshStandardMaterial({ map: nsTex, roughness: 0.5 });
    const ewMat = new THREE.MeshStandardMaterial({ map: ewTex, roughness: 0.5 });
    const blade1 = new THREE.Mesh(boxGeo, nsMat);
    blade1.scale.set(1.75, 0.36, 0.06);
    blade1.position.set(x, 3.05, z);
    parent.add(blade1);
    const blade2 = new THREE.Mesh(boxGeo, ewMat);
    blade2.scale.set(0.06, 0.36, 1.75);
    blade2.position.set(x, 2.68, z);
    parent.add(blade2);
    if (perchSpots && biome === 'suburbs') {
      perchSpots.push({
        owner: parent,
        x: chunkWorldX + x,
        y: 3.31,
        z: chunkWorldZ + z,
        rotY: 0,
      });
    }
  }

  function addUtilityPoleRun(
    parent: THREE.Group,
    x: number,
    zStart: number,
    zEnd: number,
    alongZ: boolean,
  ) {
    const span = 26;
    const steps = Math.max(1, Math.round(Math.abs(zEnd - zStart) / span));
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const coord = zStart + ((zEnd - zStart) * i) / steps;
      const px = alongZ ? x : coord;
      const pz = alongZ ? coord : x;
      pts.push([px, pz]);
      const pole = new THREE.Mesh(cylGeo, matWood);
      pole.scale.set(0.24, 7.6, 0.24);
      pole.position.set(px, 3.8, pz);
      pole.userData.solid = { halfW: 0.36, halfD: 0.36, walkThru: true };
      parent.add(pole);
      const crossbar = new THREE.Mesh(boxGeo, matWood);
      crossbar.scale.set(alongZ ? 2.1 : 0.16, 0.16, alongZ ? 0.16 : 2.1);
      crossbar.position.set(px, 7.05, pz);
      parent.add(crossbar);
      if (perchSpots && biome === 'suburbs' && i % 2 === 0) {
        perchSpots.push({
          owner: parent,
          x: chunkWorldX + px + (alongZ ? 0.65 : 0),
          y: 7.21,
          z: chunkWorldZ + pz + (alongZ ? 0 : 0.65),
          rotY: alongZ ? Math.PI / 2 : 0,
        });
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      for (const off of [-0.75, 0.75]) {
        const ax = alongZ ? x1 + off : x1;
        const az = alongZ ? z1 : z1 + off;
        const bx = alongZ ? x2 + off : x2;
        const bz = alongZ ? z2 : z2 + off;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(ax, 7.05, az),
          new THREE.Vector3((ax + bx) * 0.5, 6.2, (az + bz) * 0.5),
          new THREE.Vector3(bx, 7.05, bz),
        );
        const wireGeo = new THREE.TubeGeometry(curve, 8, 0.032, 4, false);
        const wire = new THREE.Mesh(wireGeo, polBlack);
        parent.add(wire);
      }
    }
  }

  function addSpeedBump(parent: THREE.Group, x: number, z: number, acrossZ: boolean) {
    const bump = new THREE.Mesh(boxGeo, matAsphalt);
    bump.scale.set(acrossZ ? ROAD_WIDTH - 1.2 : 1.35, 0.1, acrossZ ? 1.35 : ROAD_WIDTH - 1.2);
    bump.position.set(x, 0.03, z);
    parent.add(bump);
    for (let s = -4.2; s <= 4.2; s += 2.1) {
      const stripe = new THREE.Mesh(boxGeo, matYellowLine);
      stripe.scale.set(acrossZ ? 0.65 : 1.2, 0.025, acrossZ ? 1.2 : 0.65);
      stripe.position.set(acrossZ ? x + s : x, 0.088, acrossZ ? z : z + s);
      parent.add(stripe);
    }
    speedBumps.push({
      owner: parent,
      x: gx * BLOCK_SIZE + x,
      z: gz * BLOCK_SIZE + z,
      acrossZ,
      halfWidth: (acrossZ ? ROAD_WIDTH - 1.2 : 1.35) * 0.5,
      halfDepth: (acrossZ ? 1.35 : ROAD_WIDTH - 1.2) * 0.5,
    });
  }

  function buildSuburbanHouse(
    parent: THREE.Group,
    colliders: ColliderBox[],
    worldX: number,
    worldZ: number,
    localX: number,
    localZ: number,
    facingRotY: number,
    seed: number,
    variantIdx: number,
  ) {
    const style = variantIdx % 4;
    const sidingPalettes = [
      [14870768, 16708551, 14412542, 15857145],
      [13761253, 16639626, 14739455, 16574451],
      [16701354, 14870768, 13358561, 16707722],
      [10371896, 8014650, 11817737, 8917815],
    ];
    const palette = sidingPalettes[style];
    const wallColor = palette[Math.floor(seed * palette.length) % palette.length];
    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 });
    const roofMats = [matSlateRoof, matRoofBrown, matSlateRoof, matRoofTerracotta];
    const roofMat = roofMats[style];
    const trimMat = new THREE.MeshStandardMaterial({ color: 16317180, roughness: 0.85 });

    const houseGroup = new THREE.Group();
    houseGroup.position.set(localX, 0, localZ);
    houseGroup.rotation.y = facingRotY;

    let w = 9;
    let d = 7.4;
    let h = 3.8;
    const garageSide = seed > 0.5 ? 1 : -1;

    if (style === 0) {
      w = 8.6 + (seed % 0.2) * 5;
      d = 7.2;
      h = 6.2;
      const body = new THREE.Mesh(boxGeo, wallMat);
      body.scale.set(w, h, d);
      body.position.set(-garageSide * 1.1, h / 2 + 0.16, -0.4);
      houseGroup.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, 2.5, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.set(-garageSide * 1.1, h + 1.35, -0.4);
      houseGroup.add(roof);
      const chimney = new THREE.Mesh(boxGeo, matBrickRed);
      chimney.scale.set(0.85, h + 2.8, 0.85);
      const chX = -garageSide * (1.1 + w * 0.44);
      chimney.position.set(chX, (h + 2.8) / 2 + 0.16, -0.6);
      houseGroup.add(chimney);
      const chCos = Math.cos(facingRotY);
      const chSin = Math.sin(facingRotY);
      chimneys.push({
        owner: houseGroup,
        x: worldX + chX * chCos + -0.6 * chSin,
        y: h + 3.05,
        z: worldZ - chX * chSin + -0.6 * chCos,
        phase: seed * Math.PI * 2,
      });
      for (const floorY of [2, 4.5]) {
        for (const wx of [-w * 0.3, 0, w * 0.3]) {
          if (floorY < 3 && Math.abs(wx) < 0.5) continue;
          const win = new THREE.Mesh(boxGeo, matGlassLit);
          win.scale.set(1.15, 1.15, 0.15);
          win.position.set(-garageSide * 1.1 + wx, floorY, d / 2 - 0.34);
          houseGroup.add(win);
        }
      }
      const porchDeck = new THREE.Mesh(boxGeo, matStone);
      porchDeck.scale.set(3.2, 0.24, 1.6);
      porchDeck.position.set(-garageSide * 1.1, 0.28, d / 2 + 0.35);
      houseGroup.add(porchDeck);
      const porticoRoof = new THREE.Mesh(coneGeo, roofMat);
      porticoRoof.scale.set(2.4, 0.9, 1.5);
      porticoRoof.position.set(-garageSide * 1.1, 3.15, d / 2 + 0.35);
      houseGroup.add(porticoRoof);
      for (const colX of [-1.25, 1.25]) {
        const col = new THREE.Mesh(cylGeo, trimMat);
        col.scale.set(0.16, 2.4, 0.16);
        col.position.set(-garageSide * 1.1 + colX, 1.55, d / 2 + 0.9);
        houseGroup.add(col);
      }
      const door = new THREE.Mesh(boxGeo, matHydrant);
      door.scale.set(1.05, 2.1, 0.16);
      door.position.set(-garageSide * 1.1, 1.35, d / 2 - 0.34);
      houseGroup.add(door);
    } else if (style === 1) {
      w = 11.2;
      d = 6.8;
      h = 3.5;
      const body = new THREE.Mesh(boxGeo, wallMat);
      body.scale.set(w, h, d);
      body.position.set(-garageSide * 0.8, h / 2 + 0.16, -0.5);
      houseGroup.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 2.1, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.set(-garageSide * 0.8, h + 1.15, -0.5);
      houseGroup.add(roof);
      const veranda = new THREE.Mesh(boxGeo, matWood);
      veranda.scale.set(w * 0.65, 0.22, 1.7);
      veranda.position.set(-garageSide * 1.5, 0.27, d / 2 + 0.3);
      houseGroup.add(veranda);
      const awning = new THREE.Mesh(boxGeo, roofMat);
      awning.scale.set(w * 0.66, 0.18, 1.85);
      awning.position.set(-garageSide * 1.5, 2.85, d / 2 + 0.35);
      awning.rotation.x = 0.12;
      houseGroup.add(awning);
      for (let p = -2; p <= 2; p++) {
        const post = new THREE.Mesh(boxGeo, trimMat);
        post.scale.set(0.14, 2.5, 0.14);
        post.position.set(-garageSide * 1.5 + p * 1.55, 1.55, d / 2 + 1);
        houseGroup.add(post);
      }
      const door = new THREE.Mesh(boxGeo, matWood);
      door.scale.set(1.05, 2.05, 0.15);
      door.position.set(-garageSide * 1.5, 1.32, d / 2 - 0.44);
      houseGroup.add(door);
      for (const wx of [-2.4, 2.2]) {
        const bayWin = new THREE.Mesh(boxGeo, matGlassLit);
        bayWin.scale.set(2.1, 1.35, 0.24);
        bayWin.position.set(-garageSide * 1.5 + wx, 1.85, d / 2 - 0.42);
        houseGroup.add(bayWin);
      }
    } else if (style === 2) {
      w = 10.4;
      d = 7.4;
      h = 5.4;
      const tallWing = new THREE.Mesh(boxGeo, wallMat);
      tallWing.scale.set(5.4, h, d);
      tallWing.position.set(-garageSide * 2.4, h / 2 + 0.16, -0.4);
      houseGroup.add(tallWing);
      const tallRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.1, 4), roofMat);
      tallRoof.rotation.y = Math.PI / 4;
      tallRoof.scale.set(0.95, 1, 1.25);
      tallRoof.position.set(-garageSide * 2.4, h + 1.15, -0.4);
      houseGroup.add(tallRoof);
      const midWing = new THREE.Mesh(boxGeo, wallMat);
      midWing.scale.set(5.2, 4.1, d * 0.94);
      midWing.position.set(garageSide * 2.3, 2.2, -0.5);
      houseGroup.add(midWing);
      const midRoof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 1.8, 4), roofMat);
      midRoof.rotation.y = Math.PI / 4;
      midRoof.scale.set(0.95, 1, 1.2);
      midRoof.position.set(garageSide * 2.3, 5.05, -0.5);
      houseGroup.add(midRoof);
      const door = new THREE.Mesh(boxGeo, matWood);
      door.scale.set(1.05, 2.05, 0.15);
      door.position.set(-garageSide * 1.15, 1.25, d / 2 - 0.34);
      houseGroup.add(door);
      const midFrontZ = -0.5 + (d * 0.94) / 2;
      for (const [wx, wy, wz] of [
        [-garageSide * 3.05, 4.1, d / 2 - 0.34],
        [-garageSide * 1.55, 4.1, d / 2 - 0.34],
        [-garageSide * 3.05, 1.85, d / 2 - 0.34],
        [garageSide * 1.8, 2.8, midFrontZ + 0.06],
      ]) {
        const win = new THREE.Mesh(boxGeo, matGlassLit);
        win.scale.set(1.35, 1.1, 0.16);
        win.position.set(wx, wy, wz);
        houseGroup.add(win);
      }
    } else {
      w = 8.4;
      d = 7;
      h = 4.2;
      const body = new THREE.Mesh(boxGeo, wallMat);
      body.scale.set(w, h, d);
      body.position.set(-garageSide * 1.1, h / 2 + 0.16, -0.4);
      houseGroup.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 3.1, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.set(-garageSide * 1.1, h + 1.65, -0.4);
      houseGroup.add(roof);
      for (const dx of [-1.8, 1.8]) {
        const dormer = new THREE.Mesh(boxGeo, trimMat);
        dormer.scale.set(1.3, 1.35, 1.6);
        dormer.position.set(-garageSide * 1.1 + dx, h + 1, d * 0.25);
        houseGroup.add(dormer);
        const dWin = new THREE.Mesh(boxGeo, matGlassLit);
        dWin.scale.set(0.85, 0.85, 0.1);
        dWin.position.set(-garageSide * 1.1 + dx, h + 1, d * 0.25 + 0.82);
        houseGroup.add(dWin);
      }
      const door = new THREE.Mesh(boxGeo, matWood);
      door.scale.set(1.05, 2.1, 0.16);
      door.position.set(-garageSide * 1.1, 1.25, d / 2 - 0.34);
      houseGroup.add(door);
      for (const wx of [-2.4, 2.4]) {
        const win = new THREE.Mesh(boxGeo, matGlassLit);
        win.scale.set(1.35, 1.2, 0.15);
        win.position.set(-garageSide * 1.1 + wx, 2.05, d / 2 - 0.34);
        houseGroup.add(win);
        const wBox = new THREE.Mesh(boxGeo, matWood);
        wBox.scale.set(1.45, 0.25, 0.34);
        wBox.position.set(-garageSide * 1.1 + wx, 1.35, d / 2 - 0.2);
        houseGroup.add(wBox);
        const wBlooms = new THREE.Mesh(
          boxGeo,
          new THREE.MeshStandardMaterial({ color: 16007006, roughness: 0.85 }),
        );
        wBlooms.scale.set(1.35, 0.22, 0.28);
        wBlooms.position.set(-garageSide * 1.1 + wx, 1.54, d / 2 - 0.2);
        houseGroup.add(wBlooms);
      }
    }

    const garageX = garageSide * (w * 0.36 + 1.45);
    const garageZ = -0.3;

    // Stone/brick foundation skirt under house and garage
    const foundation = new THREE.Mesh(boxGeo, matBrickRed);
    foundation.scale.set(w + 0.22, 0.46, d + 0.22);
    foundation.position.set(-garageSide * (style === 1 ? 0.8 : 1.1), 0.34, -0.45);
    houseGroup.add(foundation);
    const shutterColors = [2450411, 4674921, 2976302, 10371896];
    const shutterMat = new THREE.MeshStandardMaterial({
      color: shutterColors[variantIdx % shutterColors.length],
      roughness: 0.82,
    });
    const wallFrontZ = style === 1 ? d / 2 - 0.5 : d / 2 - 0.4;
    if (style === 0) {
      for (const wx of [-w * 0.3, w * 0.3]) {
        for (const side of [-0.74, 0.74]) {
          const shutter = new THREE.Mesh(boxGeo, shutterMat);
          shutter.scale.set(0.28, 1.18, 0.08);
          shutter.position.set(-garageSide * 1.1 + wx + side, 2.0, wallFrontZ + 0.06);
          houseGroup.add(shutter);
        }
      }
    } else if (style === 1) {
      for (const wx of [-2.4, 2.2]) {
        for (const side of [-1.22, 1.22]) {
          const shutter = new THREE.Mesh(boxGeo, shutterMat);
          shutter.scale.set(0.28, 1.32, 0.08);
          shutter.position.set(-garageSide * 1.5 + wx + side, 1.85, wallFrontZ + 0.06);
          houseGroup.add(shutter);
        }
      }
    } else if (style === 2) {
      for (const side of [-0.82, 0.82]) {
        const shutter = new THREE.Mesh(boxGeo, shutterMat);
        shutter.scale.set(0.28, 1.16, 0.08);
        shutter.position.set(-garageSide * 3.05 + side, 1.85, wallFrontZ + 0.06);
        houseGroup.add(shutter);
      }
    } else {
      for (const wx of [-2.4, 2.4]) {
        for (const side of [-0.82, 0.82]) {
          const shutter = new THREE.Mesh(boxGeo, shutterMat);
          shutter.scale.set(0.28, 1.22, 0.08);
          shutter.position.set(-garageSide * 1.1 + wx + side, 2.05, wallFrontZ + 0.06);
          houseGroup.add(shutter);
        }
      }
    }
    // Rooftop skylight & vent pipe detail
    if (seed > 0.38) {
      const vent = new THREE.Mesh(cylGeo, matPole);
      vent.scale.set(0.18, 0.75, 0.18);
      vent.position.set(-garageSide * 0.6, h + 1.85, -1.6);
      houseGroup.add(vent);
    }
    if (seed < 0.62) {
      const skylight = new THREE.Mesh(boxGeo, matGlassLit);
      skylight.scale.set(1.25, 0.12, 1.05);
      skylight.position.set(-garageSide * 1.3, h + 1.55, 0.9);
      skylight.rotation.x = 0.42;
      houseGroup.add(skylight);
    }
    // Cozy brick chimneys on additional house styles for curling smoke
    if (style !== 0 && seed > 0.28) {
      const chX = garageSide * (style === 1 ? 2.4 : 1.9);
      const chZ = -1.4;
      const chTopY = h + 2.6;
      const chimneyExtra = new THREE.Mesh(boxGeo, matBrickRed);
      chimneyExtra.scale.set(0.75, chTopY, 0.75);
      chimneyExtra.position.set(chX, chTopY / 2 + 0.16, chZ);
      houseGroup.add(chimneyExtra);
      const chCos = Math.cos(facingRotY);
      const chSin = Math.sin(facingRotY);
      chimneys.push({
        owner: houseGroup,
        x: worldX + chX * chCos + chZ * chSin,
        y: chTopY + 0.28,
        z: worldZ - chX * chSin + chZ * chCos,
        phase: seed * Math.PI * 2 + style,
      });
    }
    // Rooftop solar panel array on ~35% of suburban homes
    if ((variantIdx + Math.floor(seed * 10)) % 3 === 0) {
      const solarGroup = new THREE.Group();
      solarGroup.position.set(-garageSide * (style === 1 ? 1.8 : 0.9), h + 1.62, 0.55);
      solarGroup.rotation.x = 0.36;
      for (const sx of [-0.75, 0.75]) {
        const panel = new THREE.Mesh(boxGeo, matSolarPanel);
        panel.scale.set(1.32, 0.06, 0.92);
        panel.position.set(sx, 0, 0);
        solarGroup.add(panel);
        const frame = new THREE.Mesh(boxGeo, matStone);
        frame.scale.set(1.38, 0.04, 0.98);
        frame.position.set(sx, -0.02, 0);
        solarGroup.add(frame);
      }
      houseGroup.add(solarGroup);
    }
    // Rooftop satellite dish on ~40% of suburban homes
    if (seed > 0.6) {
      const dishGroup = new THREE.Group();
      dishGroup.position.set(garageSide * (style === 1 ? 1.6 : 0.8), h + 1.55, -1.35);
      const dMast = new THREE.Mesh(cylGeo, matPole);
      dMast.scale.set(0.06, 0.55, 0.06);
      dishGroup.add(dMast);
      const dish = new THREE.Mesh(cylGeo, matStone);
      dish.scale.set(0.68, 0.08, 0.68);
      dish.position.set(0, 0.34, 0.08);
      dish.rotation.x = Math.PI * 0.34;
      dishGroup.add(dish);
      houseGroup.add(dishGroup);
    }

    const garage = new THREE.Mesh(boxGeo, wallMat);
    garage.scale.set(3.6, 3.2, 5.4);
    garage.position.set(garageX, 1.76, garageZ);
    houseGroup.add(garage);
    const garageRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.35, 4), roofMat);
    garageRoof.rotation.y = Math.PI / 4;
    garageRoof.scale.set(0.85, 1, 1.2);
    garageRoof.position.set(garageX, 3.98, garageZ);
    houseGroup.add(garageRoof);
    const gDoor = new THREE.Mesh(boxGeo, trimMat);
    gDoor.scale.set(2.85, 2.35, 0.14);
    gDoor.position.set(garageX, 1.35, garageZ + 2.72);
    houseGroup.add(gDoor);
    // Framed garage door panel seams & frosted top windows
    for (const py of [0.75, 1.35, 1.9]) {
      const seam = new THREE.Mesh(boxGeo, matCurb);
      seam.scale.set(2.75, 0.045, 0.04);
      seam.position.set(garageX, py, garageZ + 2.8);
      houseGroup.add(seam);
    }
    for (const gxOff of [-0.9, -0.3, 0.3, 0.9]) {
      const pane = new THREE.Mesh(boxGeo, matGlassLit);
      pane.scale.set(0.45, 0.28, 0.04);
      pane.position.set(garageX + gxOff, 2.22, garageZ + 2.8);
      houseGroup.add(pane);
    }

    const driveLen = 6.2;
    const driveway = new THREE.Mesh(boxGeo, matDriveway);
    driveway.scale.set(3.2, 0.06, driveLen);
    driveway.position.set(garageX, 0.22, garageZ + 2.7 + driveLen / 2);
    houseGroup.add(driveway);

    // Alternating solid or stepping-stone front walkway
    if (variantIdx % 2 === 0) {
      const walkPath = new THREE.Mesh(boxGeo, matDriveway);
      walkPath.scale.set(1.25, 0.06, 4.4);
      walkPath.position.set(-garageSide * 1.1, 0.22, d / 2 + 2.1);
      houseGroup.add(walkPath);
    } else {
      for (let step = 0; step < 5; step++) {
        const stone = new THREE.Mesh(boxGeo, matStone);
        stone.scale.set(1.05, 0.07, 0.58);
        stone.position.set(-garageSide * 1.1, 0.22, d / 2 + 0.8 + step * 0.85);
        houseGroup.add(stone);
      }
    }

    // Trimmed front-yard hedges flanking walkway
    for (const hSide of [-1.25, 1.25]) {
      const hedge = new THREE.Mesh(boxGeo, matLeafDark);
      hedge.scale.set(1.6, 0.72, 0.68);
      hedge.position.set(-garageSide * 1.1 + hSide * 1.55, 0.52, d / 2 + 0.55);
      houseGroup.add(hedge);
    }

    if (seed > 0.22) {
      addParkedDrivewayCar(
        houseGroup,
        garageX,
        garageZ + 4.9,
        seed > 0.6 ? 0 : Math.PI,
        seed + variantIdx * 0.17,
      );
    }

    if (seed > 0.45) {
      addCurbBins(houseGroup, garageX - garageSide * 2.05, garageZ + 6.9);
    }

    if ((variantIdx + Math.floor(seed * 10)) % 2 === 0) {
      const hoopX = garageX + garageSide * 1.85;
      const hoopZ = garageZ + 4.4;
      const bPole = new THREE.Mesh(cylGeo, matPole);
      bPole.scale.set(0.11, 3.3, 0.11);
      bPole.position.set(hoopX, 1.8, hoopZ);
      houseGroup.add(bPole);
      const backboard = new THREE.Mesh(boxGeo, trimMat);
      backboard.scale.set(0.12, 0.85, 1.15);
      backboard.position.set(hoopX - garageSide * 0.22, 3.25, hoopZ);
      houseGroup.add(backboard);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.03, 6, 12),
        new THREE.MeshStandardMaterial({ color: 16347926, roughness: 0.6 }),
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(hoopX - garageSide * 0.5, 2.95, hoopZ);
      houseGroup.add(rim);
    }

    addFlowerBed(houseGroup, -garageSide * 2.6, d / 2 + 1.25, 2.5, 1, seed);
    if (seed > 0.35) {
      addLawnStatue(houseGroup, -garageSide * 3.8, d / 2 + 2.8, variantIdx + Math.floor(seed * 5));
    }

    const doorX =
      style === 1 ? -garageSide * 1.5 : style === 2 ? -garageSide * 1.15 : -garageSide * 1.1;
    const midWingFrontZ = -0.5 + (d * 0.94) / 2;
    const porchTopY = style === 0 ? 0.4 : style === 1 ? 0.38 : 0.39;
    // Neat front stoop/step under the front door on styles 2 & 3 so door & cat are grounded
    if (style === 2 || style === 3) {
      const stoop = new THREE.Mesh(boxGeo, matStone);
      stoop.scale.set(2.2, 0.22, 0.95);
      stoop.position.set(doorX, 0.28, wallFrontZ + 0.45);
      houseGroup.add(stoop);
    }

    const porchLampX =
      style === 2
        ? -garageSide * 0.25
        : style === 1
          ? doorX + garageSide * 0.86
          : doorX + garageSide * 0.92;
    const porchLampZ = wallFrontZ;
    const lampBracket = new THREE.Mesh(boxGeo, polBlack);
    lampBracket.scale.set(0.14, 0.24, 0.18);
    lampBracket.position.set(porchLampX, 2.15, porchLampZ + 0.09);
    houseGroup.add(lampBracket);
    const porchLantern = new THREE.Mesh(sphereGeo, matPorchLight);
    porchLantern.scale.set(0.24, 0.28, 0.24);
    porchLantern.position.set(porchLampX, 2.0, porchLampZ + 0.15);
    houseGroup.add(porchLantern);
    // Warm porch light pool glowing on front steps at sunset/night
    const porchPoolGeo = new THREE.PlaneGeometry(4.2, 4.2);
    porchPoolGeo.rotateX(-Math.PI / 2);
    const porchPool = new THREE.Mesh(porchPoolGeo, matLampPool);
    porchPool.position.set(porchLampX - 0.3, 0.26, porchLampZ + 1.45);
    houseGroup.add(porchPool);

    // Breezy porch flag mounted with a flush wall bracket & hinged onto the pole tip
    if (seed > 0.4) {
      const flagColors = [14427686, 2450411, 16436245, 2976302];
      const flagX =
        style === 2
          ? -garageSide * 4.45
          : style === 1
            ? doorX - garageSide * 0.86
            : doorX - garageSide * 0.92;
      const flagY = style === 1 ? 2.24 : 2.38;
      const flagMount = new THREE.Group();
      flagMount.position.set(flagX, flagY, wallFrontZ);
      const fBracket = new THREE.Mesh(boxGeo, polBlack);
      fBracket.scale.set(0.14, 0.22, 0.08);
      fBracket.position.set(0, 0, 0.04);
      flagMount.add(fBracket);
      const poleGroup = new THREE.Group();
      poleGroup.position.set(0, 0.02, 0.07);
      poleGroup.rotation.x = 0.62;
      const fPole = new THREE.Mesh(cylGeo, matWood);
      fPole.scale.set(0.036, 1.25, 0.036);
      fPole.position.set(0, 0.625, 0);
      poleGroup.add(fPole);
      const finial = new THREE.Mesh(sphereGeo, matNeonGold);
      finial.scale.set(0.085, 0.085, 0.085);
      finial.position.set(0, 1.26, 0);
      poleGroup.add(finial);
      const flagPivot = new THREE.Group();
      flagPivot.position.set(0, 0.96, 0);
      const fCloth = new THREE.Mesh(
        boxGeo,
        new THREE.MeshStandardMaterial({
          color: flagColors[variantIdx % flagColors.length],
          roughness: 0.85,
        }),
      );
      // Hoist edge sits right against the pole while fluttering around flagPivot.y
      fCloth.scale.set(0.028, 0.44, 0.62);
      fCloth.position.set(0, 0, 0.32);
      flagPivot.add(fCloth);
      poleGroup.add(flagPivot);
      flagMount.add(poleGroup);
      houseGroup.add(flagMount);
      porchFlags.push({
        cloth: flagPivot,
        baseRotY: 0,
        phase: seed * Math.PI * 2 + variantIdx,
      });
    }
    // Swaying hanging flower basket attached via a wall iron bracket & chain
    if (variantIdx % 2 === 1) {
      const bX =
        style === 2
          ? garageSide * 3.85
          : style === 3
            ? doorX + garageSide * 3.7
            : doorX + garageSide * 0.95;
      const bZ = style === 2 ? midWingFrontZ : wallFrontZ;
      const bY = style === 1 ? 2.66 : 2.74;
      const bMount = new THREE.Group();
      bMount.position.set(bX, bY, bZ);
      const armBar = new THREE.Mesh(boxGeo, polBlack);
      armBar.scale.set(0.06, 0.06, 0.56);
      armBar.position.set(0, 0, 0.28);
      bMount.add(armBar);
      const brace = new THREE.Mesh(boxGeo, polBlack);
      brace.scale.set(0.05, 0.05, 0.36);
      brace.position.set(0, -0.11, 0.14);
      brace.rotation.x = -0.68;
      bMount.add(brace);
      const basketPivot = new THREE.Group();
      basketPivot.position.set(0, 0, 0.5);
      const chain = new THREE.Mesh(cylGeo, polBlack);
      chain.scale.set(0.024, 0.42, 0.024);
      chain.position.set(0, -0.21, 0);
      basketPivot.add(chain);
      const basket = new THREE.Mesh(sphereGeo, matFoliage2);
      basket.scale.set(0.42, 0.32, 0.42);
      basket.position.set(0, -0.44, 0);
      basketPivot.add(basket);
      const bloomDot = new THREE.Mesh(sphereGeo, matNeonPink);
      bloomDot.scale.set(0.18, 0.14, 0.18);
      bloomDot.position.set(0.08, 0.08, 0.12);
      basket.add(bloomDot);
      bMount.add(basketPivot);
      houseGroup.add(bMount);
      porchFlags.push({
        cloth: basketPivot,
        baseRotY: 0,
        phase: seed * Math.PI * 2 + 1.4,
        isBasket: true,
      });
    }
    // Sunbathing cat curled up on the front porch/stoop beside the door
    if (seed > 0.62) {
      const catX =
        style === 2
          ? doorX + garageSide * 0.68
          : doorX - garageSide * 0.72;
      addPorchCat(houseGroup, catX, porchTopY, wallFrontZ + 0.48, seed);
    }
    // Animated rotating lawn sprinkler in select front yards
    if (seed < 0.32) {
      addLawnSprinkler(houseGroup, -garageSide * 2.8, d / 2 + 3.4, seed);
    }
    // Occasional weekend garage-sale table near the front driveway edge
    if ((variantIdx + Math.floor(seed * 17)) % 8 === 0) {
      addGarageSaleTable(houseGroup, -garageSide * 3.1, d / 2 + 3.9, (seed - 0.5) * 0.35, seed);
    }

    if ((variantIdx + Math.floor(seed * 7)) % 3 !== 0) {
      const kidBike = new THREE.Group();
      kidBike.position.set(-garageSide * 3.1, 0.2, d / 2 + 1.85);
      kidBike.rotation.y = (seed - 0.5) * 1.4;
      kidBike.rotation.z = 0.22;
      const kbColor = [15680580, 3900150, 2278750, 16096779, 15485081][variantIdx % 5];
      const kbFrameMat = new THREE.MeshStandardMaterial({ color: kbColor, roughness: 0.45 });
      const kbWheelGeo = new THREE.TorusGeometry(0.22, 0.04, 6, 12);
      kbWheelGeo.rotateY(Math.PI / 2);
      for (const wz of [-0.36, 0.36]) {
        const kw = new THREE.Mesh(kbWheelGeo, wheelMat);
        kw.position.set(0, 0.24, wz);
        kidBike.add(kw);
      }
      const bar1 = new THREE.Mesh(cylGeo, kbFrameMat);
      bar1.scale.set(0.05, 0.62, 0.05);
      bar1.position.set(0, 0.36, 0);
      bar1.rotation.x = Math.PI / 2.4;
      kidBike.add(bar1);
      const seatPost = new THREE.Mesh(cylGeo, kbFrameMat);
      seatPost.scale.set(0.045, 0.36, 0.045);
      seatPost.position.set(0, 0.42, -0.14);
      kidBike.add(seatPost);
      const saddle = new THREE.Mesh(boxGeo, polBlack);
      saddle.scale.set(0.14, 0.06, 0.22);
      saddle.position.set(0, 0.6, -0.15);
      kidBike.add(saddle);
      const handleStem = new THREE.Mesh(cylGeo, matPole);
      handleStem.scale.set(0.045, 0.42, 0.045);
      handleStem.position.set(0, 0.46, 0.28);
      kidBike.add(handleStem);
      const handleBar = new THREE.Mesh(boxGeo, matPole);
      handleBar.scale.set(0.42, 0.04, 0.04);
      handleBar.position.set(0, 0.66, 0.28);
      kidBike.add(handleBar);
      houseGroup.add(kidBike);
    }

    // Varied lived-in backyard feature
    const backyardKind = (variantIdx + Math.floor(seed * 4)) % 4;
    if (backyardKind === 0) {
      addBackyardPool(houseGroup, -garageSide * 0.4, -d / 2 - 2.3);
    } else if (backyardKind === 1) {
      addPatioDeckPergola(houseGroup, -garageSide * 0.6, -d / 2 - 2.1);
    } else if (backyardKind === 2) {
      addTrampoline(houseGroup, -garageSide * 1.1, -d / 2 - 2.3);
    } else {
      addVegetableGarden(houseGroup, -garageSide * 1.4, -d / 2 - 2.3, seed);
    }

    const mbPost = new THREE.Mesh(boxGeo, matWood);
    mbPost.scale.set(0.14, 1.1, 0.14);
    mbPost.position.set(garageX + garageSide * 1.9, 0.72, garageZ + 7.6);
    houseGroup.add(mbPost);
    const mbBox = new THREE.Mesh(boxGeo, matHydrant);
    mbBox.scale.set(0.28, 0.26, 0.52);
    mbBox.position.set(garageX + garageSide * 1.9, 1.32, garageZ + 7.6);
    houseGroup.add(mbBox);
    if (perchSpots && seed > 0.35) {
      const mbLocalX = garageX + garageSide * 1.9;
      const mbLocalZ = garageZ + 7.6;
      const mbCos = Math.cos(facingRotY);
      const mbSin = Math.sin(facingRotY);
      perchSpots.push({
        owner: houseGroup,
        x: worldX + mbLocalX * mbCos + mbLocalZ * mbSin,
        y: 1.56,
        z: worldZ - mbLocalX * mbSin + mbLocalZ * mbCos,
        rotY: facingRotY,
      });
    }

    // Rare (~5%) interactive suburban neighbor event on this house's front yard
    const eventId = `${gx},${gz},${variantIdx}`;
    const eventRoll = blockHash(gx * 73 + variantIdx * 19, gz * 59 + variantIdx * 31, 913);
    const hasActiveOrResolvedEvent = Boolean(suburbEvents && eventRoll < 0.015);
    if (suburbEvents && eventRoll < 0.015 && !resolvedEventIds?.has(eventId)) {
      const evSeedIdx = Math.abs(Math.imul(gx * 43 + gz * 29 + variantIdx * 13, 1597334677)) % 97;
      const evKindIdx = (variantIdx + Math.floor(eventRoll * 1000)) % 4;
      const kind: SuburbEventKind =
        evKindIdx === 0
          ? 'cat_tree'
          : evKindIdx === 1
            ? 'dropped_groceries'
            : evKindIdx === 2
              ? 'lost_dog'
              : 'blown_mail';
      const evBuilt = buildPedestrianMesh(assets, evSeedIdx);
      const evLocalX = -garageSide * 2.7;
      const evLocalZ = d / 2 + 4.2;
      const evCos = Math.cos(facingRotY);
      const evSin = Math.sin(facingRotY);
      const evWorldX = worldX + evLocalX * evCos + evLocalZ * evSin;
      const evWorldZ = worldZ - evLocalX * evSin + evLocalZ * evCos;

      // Bold glowing 3D exclamation mark ("!") badge floating right over the neighbor's head
      const beacon = new THREE.Group();
      const rimMat = new THREE.MeshStandardMaterial({
        color: 16498490,
        emissive: 16498490,
        emissiveIntensity: 0.78,
        roughness: 0.3,
      });
      const discMat = new THREE.MeshStandardMaterial({
        color: 1054250,
        emissive: 1054250,
        emissiveIntensity: 0.2,
        roughness: 0.65,
      });
      const exclMat = new THREE.MeshStandardMaterial({
        color: 16766564,
        emissive: 16766564,
        emissiveIntensity: 0.92,
        roughness: 0.2,
      });
      const rim = new THREE.Mesh(cylGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(0.64, 0.06, 0.64);
      rim.position.set(0, 0, -0.02);
      beacon.add(rim);
      const disc = new THREE.Mesh(cylGeo, discMat);
      disc.rotation.x = Math.PI / 2;
      disc.scale.set(0.54, 0.07, 0.54);
      disc.position.set(0, 0, 0.01);
      beacon.add(disc);
      const bar = new THREE.Mesh(boxGeo, exclMat);
      bar.scale.set(0.2, 0.54, 0.1);
      bar.position.set(0, 0.14, 0.07);
      beacon.add(bar);
      const dot = new THREE.Mesh(sphereGeo, exclMat);
      dot.scale.set(0.13, 0.13, 0.09);
      dot.position.set(0, -0.28, 0.07);
      beacon.add(dot);
      beacon.position.set(evLocalX, 3.15, evLocalZ);
      houseGroup.add(beacon);

      let title = 'Cat stuck in a tree';
      let prompt = 'Rescue cat';
      let doneMessage = 'Cat rescued! +$25';
      let reward = 25;
      let resX = evLocalX;
      let resZ = evLocalZ;
      let baseRotY = 0;
      const subject = new THREE.Group();
      let subStartX = evLocalX;
      let subStartY = 0.2;
      let subStartZ = evLocalZ;
      let subEndX = evLocalX;
      let subEndY = 0.2;
      let subEndZ = evLocalZ;

      let goal = 1;
      let pickupItems: SuburbEventRecord['pickupItems'];
      let coaxBar: SuburbEventRecord['coaxBar'];
      let homeRing: THREE.Mesh | undefined;
      const toWorld = (lx: number, lz: number) => ({
        x: worldX + lx * evCos + lz * evSin,
        z: worldZ - lx * evSin + lz * evCos,
      });

      if (kind === 'cat_tree') {
        goal = 3;
        // Older lady with soft grey hair bun beneath a front-yard tree looking up at her cat
        const hairMat = new THREE.MeshStandardMaterial({ color: 13882323, roughness: 0.92 });
        const hairCap = new THREE.Mesh(sphereGeo, hairMat);
        hairCap.scale.set(0.34, 0.2, 0.34);
        hairCap.position.set(0, 0.14, -0.02);
        evBuilt.head.add(hairCap);
        const bun = new THREE.Mesh(sphereGeo, hairMat);
        bun.scale.set(0.14, 0.14, 0.14);
        bun.position.set(0, 0.18, -0.2);
        evBuilt.head.add(bun);

        const treeX = -garageSide * 4.35;
        const treeZ = d / 2 + 4.95;
        addTree(houseGroup, treeX, treeZ, 0.96, variantIdx + 1);
        // Sturdy branch sticking out toward the resident so the cat is clearly perched on wood
        const branch = new THREE.Mesh(cylGeo, matWood);
        branch.scale.set(0.11, 1.35, 0.11);
        branch.rotation.z = garageSide > 0 ? -Math.PI / 2.3 : Math.PI / 2.3;
        branch.position.set(treeX + garageSide * 0.58, 2.52, treeZ);
        houseGroup.add(branch);

        // Bright orange tabby cat perched nervously on the branch
        const catMat = new THREE.MeshStandardMaterial({ color: 15568955, roughness: 0.85 });
        const whiteMat = new THREE.MeshStandardMaterial({ color: 16250871, roughness: 0.85 });
        const cBody = new THREE.Mesh(sphereGeo, catMat);
        cBody.scale.set(0.26, 0.22, 0.42);
        cBody.position.set(0, 0.16, 0);
        subject.add(cBody);
        const cHead = new THREE.Mesh(sphereGeo, catMat);
        cHead.scale.set(0.19, 0.17, 0.19);
        cHead.position.set(0, 0.3, 0.24);
        subject.add(cHead);
        const cChest = new THREE.Mesh(sphereGeo, whiteMat);
        cChest.scale.set(0.14, 0.12, 0.1);
        cChest.position.set(0, 0.16, 0.25);
        subject.add(cChest);
        for (const ex of [-0.07, 0.07]) {
          const ear = new THREE.Mesh(coneGeo, catMat);
          ear.scale.set(0.06, 0.1, 0.05);
          ear.position.set(ex, 0.42, 0.24);
          subject.add(ear);
        }
        const cTail = new THREE.Mesh(cylGeo, catMat);
        cTail.scale.set(0.045, 0.36, 0.045);
        cTail.position.set(0, 0.28, -0.26);
        cTail.rotation.x = -0.55;
        subject.add(cTail);

        subStartX = treeX + garageSide * 0.92;
        subStartY = 2.62;
        subStartZ = treeZ;
        resX = evLocalX;
        resZ = evLocalZ;
        baseRotY = Math.atan2(subStartX - resX, subStartZ - resZ);
        subEndX = resX + Math.sin(baseRotY) * 0.65;
        subEndY = 0.22;
        subEndZ = resZ + Math.cos(baseRotY) * 0.65;

        // Diegetic 3D coax timing bar floating right above the neighbor & cat (billboarded in engine)
        const barGroup = new THREE.Group();
        const barBgMat = new THREE.MeshStandardMaterial({
          color: 1054250,
          emissive: 1054250,
          emissiveIntensity: 0.2,
          roughness: 0.6,
        });
        const barBorderMat = new THREE.MeshStandardMaterial({
          color: 14805486,
          emissive: 14805486,
          emissiveIntensity: 0.22,
          roughness: 0.4,
        });
        const zoneMat = new THREE.MeshStandardMaterial({
          color: 3463065,
          emissive: 3463065,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        });
        const cursorMat = new THREE.MeshStandardMaterial({
          color: 16766564,
          emissive: 16766564,
          emissiveIntensity: 1.0,
          roughness: 0.15,
        });
        const barBorder = new THREE.Mesh(boxGeo, barBorderMat);
        barBorder.scale.set(2.38, 0.36, 0.08);
        barBorder.position.set(0, 0, -0.02);
        barGroup.add(barBorder);
        const barBg = new THREE.Mesh(boxGeo, barBgMat);
        barBg.scale.set(2.24, 0.26, 0.09);
        barGroup.add(barBg);
        const zone = new THREE.Mesh(boxGeo, zoneMat);
        zone.scale.set(2.24 * 0.34, 0.26, 0.11);
        zone.position.set(0, 0, 0.02);
        barGroup.add(zone);
        const cursor = new THREE.Mesh(boxGeo, cursorMat);
        cursor.scale.set(0.14, 0.46, 0.14);
        cursor.position.set(0, 0, 0.06);
        barGroup.add(cursor);
        barGroup.position.set((resX + subStartX) * 0.5, 3.85, (resZ + subStartZ) * 0.5);
        barGroup.visible = false;
        houseGroup.add(barGroup);
        coaxBar = {
          group: barGroup,
          cursor,
          zone,
          pos: 0.5,
          dir: 1,
          zoneCenter: 0.5,
          zoneHalf: 0.17,
        };
      } else if (kind === 'dropped_groceries') {
        title = 'Spilled groceries';
        prompt = 'Pick up groceries';
        doneMessage = 'Groceries gathered! +$15';
        reward = 15;
        const bagMat = new THREE.MeshStandardMaterial({ color: 12095092, roughness: 0.92 });
        const orangeMat = new THREE.MeshStandardMaterial({ color: 16288035, roughness: 0.65 });
        const appleMat = new THREE.MeshStandardMaterial({ color: 14826554, roughness: 0.55 });
        const lettuceMat = new THREE.MeshStandardMaterial({ color: 6008132, roughness: 0.8 });
        const milkMat = new THREE.MeshStandardMaterial({ color: 15857145, roughness: 0.4 });
        const ringMat = new THREE.MeshStandardMaterial({
          color: 16498490,
          emissive: 16498490,
          emissiveIntensity: 0.65,
          roughness: 0.35,
          transparent: true,
          opacity: 0.72,
        });
        resX = evLocalX + garageSide * 0.45;
        resZ = evLocalZ - 0.55;
        subStartX = evLocalX - garageSide * 0.55;
        subStartY = 0.2;
        subStartZ = evLocalZ + 0.35;
        baseRotY = Math.atan2(subStartX - resX, subStartZ - resZ);
        subEndX = resX;
        subEndY = 0.2;
        subEndZ = resZ;

        // 6 individual spread-out 3D items right on the neighbor's front lawn
        const defs: [number, number, string, THREE.Material][] = [
          [-1.35, 0.55, 'bag', bagMat],
          [-0.55, 1.55, 'orange', orangeMat],
          [0.45, 1.65, 'apple', appleMat],
          [1.25, 0.95, 'milk', milkMat],
          [-0.1, 0.75, 'lettuce', lettuceMat],
          [0.65, -0.1, 'orange', orangeMat],
        ];
        pickupItems = [];
        goal = defs.length;
        defs.forEach(([ox, oz, shape, mat], idx) => {
          const itemGrp = new THREE.Group();
          const ix = subStartX + ox;
          const iz = subStartZ + oz;
          itemGrp.position.set(ix, 0.2, iz);
          if (shape === 'bag') {
            const b = new THREE.Mesh(boxGeo, mat);
            b.scale.set(0.42, 0.52, 0.28);
            b.position.set(0, 0.26, 0);
            itemGrp.add(b);
          } else if (shape === 'milk') {
            const m = new THREE.Mesh(boxGeo, mat);
            m.scale.set(0.28, 0.44, 0.28);
            m.position.set(0, 0.22, 0);
            itemGrp.add(m);
            const cap = new THREE.Mesh(cylGeo, matHydrant);
            cap.scale.set(0.08, 0.08, 0.08);
            cap.position.set(0, 0.47, 0);
            itemGrp.add(cap);
          } else {
            const s = new THREE.Mesh(sphereGeo, mat);
            s.scale.set(0.24, 0.22, 0.24);
            s.position.set(0, 0.2, 0);
            itemGrp.add(s);
          }
          const glowRing = new THREE.Mesh(assets.cylGeo, ringMat);
          glowRing.scale.set(0.44, 0.02, 0.44);
          glowRing.position.set(0, 0.03, 0);
          itemGrp.add(glowRing);
          houseGroup.add(itemGrp);
          const wp = toWorld(ix, iz);
          pickupItems!.push({
            mesh: itemGrp,
            collected: false,
            baseX: ix,
            baseY: 0.2,
            baseZ: iz,
            phase: idx * 1.1,
            worldX: wp.x,
            worldZ: wp.z,
          });
        });
      } else if (kind === 'lost_dog') {
        title = 'Lost puppy';
        prompt = 'Call puppy over';
        doneMessage = 'Pup reunited! +$20';
        reward = 20;
        goal = 1;
        const furMat = new THREE.MeshStandardMaterial({ color: 14132086, roughness: 0.88 });
        const earMat = new THREE.MeshStandardMaterial({ color: 9855552, roughness: 0.9 });
        const dBody = new THREE.Mesh(boxGeo, furMat);
        dBody.scale.set(0.28, 0.24, 0.48);
        dBody.position.set(0, 0.24, 0);
        subject.add(dBody);
        const dHead = new THREE.Mesh(boxGeo, furMat);
        dHead.scale.set(0.22, 0.2, 0.22);
        dHead.position.set(0, 0.36, 0.26);
        subject.add(dHead);
        for (const ex of [-0.11, 0.11]) {
          const ear = new THREE.Mesh(boxGeo, earMat);
          ear.scale.set(0.06, 0.14, 0.1);
          ear.position.set(ex, 0.34, 0.24);
          subject.add(ear);
        }
        const collar = new THREE.Mesh(boxGeo, matHydrant);
        collar.scale.set(0.24, 0.05, 0.24);
        collar.position.set(0, 0.31, 0.2);
        subject.add(collar);
        for (const lx of [-0.09, 0.09]) {
          for (const lz of [-0.15, 0.15]) {
            const leg = new THREE.Mesh(cylGeo, furMat);
            leg.scale.set(0.055, 0.2, 0.055);
            leg.position.set(lx, 0.1, lz);
            subject.add(leg);
          }
        }
        const tail = new THREE.Mesh(cylGeo, furMat);
        tail.scale.set(0.045, 0.24, 0.045);
        tail.position.set(0, 0.34, -0.26);
        tail.rotation.x = -0.7;
        subject.add(tail);

        resX = evLocalX + garageSide * 0.45;
        resZ = evLocalZ - 0.55;
        subStartX = -garageSide * 5.2;
        subStartY = 0.2;
        subStartZ = d / 2 + 6.4;
        baseRotY = Math.atan2(subStartX - resX, subStartZ - resZ);
        subEndX = resX + Math.sin(baseRotY) * 0.72;
        subEndY = 0.2;
        subEndZ = resZ + Math.cos(baseRotY) * 0.72;

        // Soft glowing ground ring at the owner's feet showing where to guide the puppy
        const ringMat = new THREE.MeshStandardMaterial({
          color: 3463065,
          emissive: 3463065,
          emissiveIntensity: 0.75,
          roughness: 0.3,
          transparent: true,
          opacity: 0.62,
        });
        homeRing = new THREE.Mesh(cylGeo, ringMat);
        homeRing.scale.set(1.65, 0.03, 1.65);
        homeRing.position.set(resX, 0.22, resZ);
        homeRing.visible = false;
        houseGroup.add(homeRing);
      } else {
        title = 'Blown-away mail';
        prompt = 'Catch the mail';
        doneMessage = 'Mail returned! +$10';
        reward = 10;
        const parcelMat = new THREE.MeshStandardMaterial({ color: 12947548, roughness: 0.9 });
        const stripeMat = new THREE.MeshStandardMaterial({ color: 3900150, roughness: 0.6 });
        resX = evLocalX + garageSide * 0.42;
        resZ = evLocalZ - 0.6;
        subStartX = evLocalX - garageSide * 0.68;
        subStartY = 0.2;
        subStartZ = evLocalZ + 0.42;
        baseRotY = Math.atan2(subStartX - resX, subStartZ - resZ);
        subEndX = resX;
        subEndY = 0.2;
        subEndZ = resZ;

        // 5 individual fluttering 3D envelopes/parcel swirling over the neighbor's lawn
        const mailDefs: [number, number, boolean][] = [
          [-1.6, 0.9, false],
          [0.2, 2.0, false],
          [1.4, 0.6, false],
          [-0.9, 2.2, false],
          [0.8, 1.4, true],
        ];
        pickupItems = [];
        goal = mailDefs.length;
        mailDefs.forEach(([ox, oz, isParcel], idx) => {
          const itemGrp = new THREE.Group();
          const ix = subStartX + ox;
          const iz = subStartZ + oz;
          itemGrp.position.set(ix, 0.85, iz);
          if (isParcel) {
            const p = new THREE.Mesh(boxGeo, parcelMat);
            p.scale.set(0.46, 0.34, 0.36);
            itemGrp.add(p);
          } else {
            const env = new THREE.Mesh(boxGeo, matWhiteLine);
            env.scale.set(0.48, 0.05, 0.32);
            itemGrp.add(env);
            const strip = new THREE.Mesh(boxGeo, stripeMat);
            strip.scale.set(0.14, 0.06, 0.1);
            strip.position.set(0.14, 0.02, -0.08);
            itemGrp.add(strip);
          }
          houseGroup.add(itemGrp);
          const wp = toWorld(ix, iz);
          pickupItems!.push({
            mesh: itemGrp,
            collected: false,
            baseX: ix,
            baseY: isParcel ? 0.78 : 0.92,
            baseZ: iz,
            phase: idx * 1.35,
            worldX: wp.x,
            worldZ: wp.z,
          });
        });
      }

      evBuilt.group.position.set(resX, 0.2, resZ);
      evBuilt.group.rotation.y = baseRotY;
      houseGroup.add(evBuilt.group);

      subject.position.set(subStartX, subStartY, subStartZ);
      subject.rotation.y = kind === 'lost_dog' ? baseRotY + Math.PI : 0;
      houseGroup.add(subject);

      beacon.position.set(resX, 3.15, resZ);
      const resWorld = toWorld(resX, resZ);
      const pupWorld = kind === 'lost_dog' ? toWorld(subStartX, subStartZ) : undefined;

      suburbEvents.push({
        id: eventId,
        owner: houseGroup,
        kind,
        title,
        prompt,
        doneMessage,
        reward,
        worldX: resWorld.x,
        worldZ: resWorld.z,
        resolved: false,
        resolveAnim: 0,
        resident: evBuilt.group,
        head: evBuilt.head,
        leftArm: evBuilt.leftArm,
        rightArm: evBuilt.rightArm,
        leftLeg: evBuilt.leftLeg,
        rightLeg: evBuilt.rightLeg,
        baseRotY,
        phase: eventRoll * Math.PI * 20,
        subject,
        subjectStartX: subStartX,
        subjectStartY: subStartY,
        subjectStartZ: subStartZ,
        subjectEndX: subEndX,
        subjectEndY: subEndY,
        subjectEndZ: subEndZ,
        beacon,
        active: false,
        progress: 0,
        goal,
        pickupItems,
        coaxBar,
        homeRing,
        pupWorldX: pupWorld?.x,
        pupWorldZ: pupWorld?.z,
        houseWorldX: worldX,
        houseWorldZ: worldZ,
        houseCos: evCos,
        houseSin: evSin,
      });
    }

    // Homeowner performing a chore strictly on their own property (skip when a rare event is here)
    if (homeResidents && seed > 0.34 && !hasActiveOrResolvedEvent) {
      const resSeedIdx = Math.abs(Math.imul(gx * 37 + gz * 17 + variantIdx * 7, 1597334677)) % 97;
      const resBuilt = buildPedestrianMesh(assets, resSeedIdx);
      const mbLocalX = garageX + garageSide * 1.9;
      const mbLocalZ = garageZ + 7.6;
      const hasGrill = backyardKind === 1;
      const actPick = (variantIdx + Math.floor(seed * 19)) % (hasGrill ? 5 : 4);
      const activity: HomeResidentActivity =
        actPick === 0
          ? 'water_flowers'
          : actPick === 1
            ? 'mailbox'
            : actPick === 2
              ? 'sweep_drive'
              : actPick === 3
                ? 'porch_wave'
                : 'backyard_grill';

      let startX = doorX;
      let startY = porchTopY;
      let startZ = wallFrontZ + 0.52;
      let targetX = startX;
      let targetY = startY;
      let targetZ = startZ;
      let faceX = startX;
      let faceZ = startZ + 1;
      let baseRotY = 0;
      let prop: THREE.Object3D | undefined;

      if (activity === 'water_flowers') {
        startX = -garageSide * 2.6;
        startY = 0.2;
        startZ = d / 2 + 2.18;
        targetX = startX;
        targetY = startY;
        targetZ = startZ;
        baseRotY = Math.PI;
        faceX = startX;
        faceZ = d / 2 + 1.25;
        // Little watering can attached to their right hand
        const can = new THREE.Group();
        const canMat = new THREE.MeshStandardMaterial({ color: 2278750, roughness: 0.45 });
        const body = new THREE.Mesh(cylGeo, canMat);
        body.scale.set(0.18, 0.22, 0.18);
        can.add(body);
        const spout = new THREE.Mesh(cylGeo, canMat);
        spout.scale.set(0.04, 0.28, 0.04);
        spout.position.set(0, 0.06, 0.18);
        spout.rotation.x = 1.05;
        can.add(spout);
        can.position.set(0, -0.58, 0.12);
        resBuilt.rightArm.add(can);
        prop = can;
      } else if (activity === 'mailbox') {
        startX = mbLocalX - garageSide * 0.62;
        startY = 0.2;
        startZ = mbLocalZ - 1.95;
        targetX = mbLocalX - garageSide * 0.62;
        targetY = 0.2;
        targetZ = mbLocalZ;
        faceX = mbLocalX;
        faceZ = mbLocalZ;
        baseRotY = 0;
        const env = new THREE.Mesh(boxGeo, matWhiteLine);
        env.scale.set(0.18, 0.12, 0.02);
        env.position.set(0, -0.54, 0.08);
        env.visible = false;
        resBuilt.rightArm.add(env);
        prop = env;
      } else if (activity === 'sweep_drive') {
        startX = garageX - 0.95;
        startY = 0.22;
        startZ = garageZ + 7.9;
        targetX = garageX + 0.95;
        targetY = 0.22;
        targetZ = garageZ + 7.9;
        faceX = garageX;
        faceZ = garageZ + 6.5;
        baseRotY = Math.PI;
        // Wooden broom attached to their right hand
        const broom = new THREE.Group();
        const handle = new THREE.Mesh(cylGeo, matWood);
        handle.scale.set(0.036, 1.15, 0.036);
        handle.position.set(0, -0.25, 0.14);
        handle.rotation.x = 0.28;
        broom.add(handle);
        const bristles = new THREE.Mesh(boxGeo, matNeonGold);
        bristles.scale.set(0.32, 0.18, 0.08);
        bristles.position.set(0, -0.82, 0.3);
        broom.add(bristles);
        broom.position.set(-0.08, -0.35, 0.05);
        resBuilt.rightArm.add(broom);
        prop = broom;
      } else if (activity === 'porch_wave') {
        startX = doorX + (style === 2 ? -garageSide * 0.5 : garageSide * 0.68);
        startY = porchTopY;
        startZ = wallFrontZ + 0.52;
        targetX = startX;
        targetY = startY;
        targetZ = startZ;
        baseRotY = 0;
        faceX = startX;
        faceZ = startZ + 1;
      } else {
        // Backyard grilling right beside their own kettle grill
        const grillX = -garageSide * 0.6 + 2.05;
        const grillZ = -d / 2 - 1.15;
        startX = grillX - 0.72;
        startY = 0.38;
        startZ = grillZ;
        targetX = startX;
        targetY = startY;
        targetZ = startZ;
        baseRotY = Math.PI / 2;
        faceX = grillX;
        faceZ = grillZ;
        const spatula = new THREE.Mesh(boxGeo, matPole);
        spatula.scale.set(0.04, 0.03, 0.36);
        spatula.position.set(0, -0.54, 0.18);
        resBuilt.rightArm.add(spatula);
        prop = spatula;
      }

      resBuilt.group.position.set(startX, startY, startZ);
      resBuilt.group.rotation.y = baseRotY;
      houseGroup.add(resBuilt.group);

      homeResidents.push({
        owner: houseGroup,
        mesh: resBuilt.group,
        head: resBuilt.head,
        leftArm: resBuilt.leftArm,
        rightArm: resBuilt.rightArm,
        leftLeg: resBuilt.leftLeg,
        rightLeg: resBuilt.rightLeg,
        activity,
        homeWorldX: worldX,
        homeWorldZ: worldZ,
        baseRotY,
        phase: seed * Math.PI * 2 + variantIdx * 1.1,
        startX,
        startY,
        startZ,
        targetX,
        targetY,
        targetZ,
        faceX,
        faceZ,
        prop,
        waterTimer: seed * 0.4,
      });
    }

    // Post-and-rail picket fence replacing flat solid slabs
    const fenceMat = new THREE.MeshStandardMaterial({
      color: variantIdx % 2 === 0 ? 15857145 : 11969407,
      roughness: 0.9,
    });
    addPicketFenceRun(houseGroup, 0, -d / 2 - 3.9, w + 3.6, 0, fenceMat);
    for (const side of [-1, 1]) {
      addPicketFenceRun(houseGroup, side * (w / 2 + 1.8), -2.0, d + 3.2, Math.PI / 2, fenceMat);
    }

    parent.add(houseGroup);
    const padX = (w + 3.2) * 0.5;
    const padZ = (d + 1.2) * 0.5;
    colliders.push({
      minX: worldX - padX,
      maxX: worldX + padX,
      minZ: worldZ - padZ,
      maxZ: worldZ + padZ,
    });
  }

  function addStreetFurniture(
    parent: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    withHydrant: boolean,
    withBanner = false,
  ) {
    const pole = new THREE.Mesh(cylGeo, matPole);
    pole.scale.set(0.18, 6.2, 0.18);
    pole.position.set(x, 3.1, z);
    pole.userData.solid = { halfW: 0.3, halfD: 0.3, walkThru: true };
    parent.add(pole);
    if (withBanner) {
      // Horizontal arm reaches out from the pole so the banner hangs under it
      const bannerArm = new THREE.Mesh(boxGeo, matPole);
      bannerArm.scale.set(0.88, 0.12, 0.14);
      bannerArm.position.set(x + 0.36, 5.56, z);
      parent.add(bannerArm);
      for (const strapZ of [-0.28, 0.28]) {
        const strap = new THREE.Mesh(boxGeo, matPole);
        strap.scale.set(0.08, 0.14, 0.08);
        strap.position.set(x + 0.62, 5.49, z + strapZ);
        parent.add(strap);
      }
      const bannerCols = [13051432, 16358053, 1920728, 1402608];
      const bannerMat = new THREE.MeshStandardMaterial({
        color: bannerCols[Math.abs(Math.round(x * 3 + z * 7)) % bannerCols.length],
        roughness: 0.85,
        side: THREE.DoubleSide,
      });
      const cloth = new THREE.Mesh(boxGeo, bannerMat);
      cloth.scale.set(0.05, 1.0, 0.74);
      cloth.position.set(x + 0.62, 4.98, z);
      parent.add(cloth);
      porchFlags.push({ cloth, baseRotY: 0, phase: x * 0.7 + z * 0.3 });
    }
    const arm = new THREE.Mesh(boxGeo, matPole);
    arm.scale.set(0.14, 0.14, 1.8);
    arm.position.set(x + Math.sin(rotY) * 0.8, 6.1, z + Math.cos(rotY) * 0.8);
    arm.rotation.y = rotY;
    parent.add(arm);
    const bulb = new THREE.Mesh(boxGeo, matLampBulb);
    bulb.scale.set(0.32, 0.12, 0.48);
    bulb.position.set(x + Math.sin(rotY) * 1.45, 6.02, z + Math.cos(rotY) * 1.45);
    bulb.rotation.y = rotY;
    if (perchSpots && biome === 'suburbs') {
      perchSpots.push({
        owner: parent,
        x: chunkWorldX + x + Math.sin(rotY) * 1.25,
        y: 6.26,
        z: chunkWorldZ + z + Math.cos(rotY) * 1.25,
        rotY,
      });
    }
    parent.add(bulb);
    const poolGeo = new THREE.PlaneGeometry(11.5, 11.5);
    poolGeo.rotateX(-Math.PI / 2);
    const pool = new THREE.Mesh(poolGeo, matLampPool);
    pool.position.set(x + Math.sin(rotY) * 1.85, 0.06, z + Math.cos(rotY) * 1.85);
    parent.add(pool);
    if (withHydrant) {
      const hyd = new THREE.Mesh(cylGeo, matHydrant);
      hyd.scale.set(0.34, 0.78, 0.34);
      hyd.position.set(x + 1.4, 0.52, z);
      hyd.userData.solid = { halfW: 0.34, halfD: 0.34, walkThru: true };
      parent.add(hyd);
    }
  }

  function addSuburbanSign(
    parent: THREE.Group,
    x: number,
    z: number,
    laneDirX: number,
    laneDirZ: number,
    kind: 'stop' | 'speed' | 'ped',
  ) {
    const signGroup = new THREE.Group();
    signGroup.position.set(x, 0.16, z);
    signGroup.rotation.y = Math.atan2(-laneDirX, -laneDirZ);
    signGroup.userData.solid = { halfW: 0.26, halfD: 0.26, walkThru: true };
    const post = new THREE.Mesh(cylGeo, matPole);
    post.scale.set(0.1, 3.1, 0.1);
    post.position.set(0, 1.55, 0);
    signGroup.add(post);
    if (kind === 'stop') {
      const octMesh = new THREE.Mesh(octagonGeo, [matSignBack, matStopFace, matSignBack]);
      octMesh.position.set(0, 2.75, 0.06);
      signGroup.add(octMesh);
      const stopBar = new THREE.Mesh(boxGeo, matWhiteLine);
      stopBar.scale.set(5.2, 0.03, 0.48);
      stopBar.position.set(-4.45, -0.14, 0.5);
      signGroup.add(stopBar);
    } else if (kind === 'speed') {
      const plate = new THREE.Mesh(boxGeo, [
        matSignBack,
        matSignBack,
        matSignBack,
        matSignBack,
        matSpeedLimit,
        matSignBack,
      ]);
      plate.scale.set(0.86, 1.08, 0.07);
      plate.position.set(0, 2.65, 0.06);
      signGroup.add(plate);
    } else {
      const diamond = new THREE.Mesh(boxGeo, [
        matSignBack,
        matSignBack,
        matSignBack,
        matSignBack,
        matPedCross,
        matSignBack,
      ]);
      diamond.scale.set(0.84, 0.84, 0.07);
      diamond.rotation.z = Math.PI / 4;
      diamond.position.set(0, 2.68, 0.06);
      signGroup.add(diamond);
    }
    parent.add(signGroup);
  }

  function buildSmallCityBlock(
    parent: THREE.Group,
    colliders: ColliderBox[],
    cx: number,
    cz: number,
    signalCorners: { sx: 1 | -1; sz: 1 | -1 }[] = [],
  ) {
    const h0 = blockHash(gx, gz, 11);
    const h1 = blockHash(gx, gz, 29);
    const h2 = blockHash(gx, gz, 47);

    const urbanLot = new THREE.Mesh(boxGeo, matCityPlaza);
    urbanLot.scale.set(LOT_HALF * 2, 0.18, LOT_HALF * 2);
    urbanLot.position.set(0, 0.09, 0);
    parent.add(urbanLot);

    const archetype = Math.floor(h0 * 7);
    // Buildings grow taller toward downtown and step down toward the city edges
    const centerGz = getCityBorderGz(CITY_GATEWAY_GX) - 7;
    const downtownDist = Math.sqrt((gx - CITY_GATEWAY_GX) ** 2 + (gz - centerGz) ** 2);
    const heightBonus = downtownDist < 8 ? 2 : downtownDist < 15 ? 1 : 0;

    const addShopSignBoard = (
      label: string,
      bgHex: string,
      fgHex: string,
      borderHex: string,
      w: number,
      h: number,
      x: number,
      y: number,
      z: number,
      rotY = 0,
    ) => {
      const tex = createSignTexture((c, s) => {
        c.fillStyle = bgHex;
        c.fillRect(0, 0, s, s);
        c.strokeStyle = borderHex;
        c.lineWidth = 16;
        c.strokeRect(12, 12, s - 24, s - 24);
        c.fillStyle = fgHex;
        c.font = 'bold 44px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const lines = label.split('\n');
        if (lines.length === 1) {
          c.fillText(lines[0], s / 2, s / 2);
        } else {
          c.fillText(lines[0], s / 2, s / 2 - 28);
          c.fillText(lines[1], s / 2, s / 2 + 28);
        }
      }, maxAnisotropy);
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(bgHex),
        emissiveIntensity: 0.25,
        roughness: 0.5,
      });
      const board = new THREE.Mesh(boxGeo, [
        matSignBack,
        matSignBack,
        matSignBack,
        matSignBack,
        faceMat,
        faceMat,
      ]);
      board.scale.set(w, h, 0.28);
      board.position.set(x, y, z);
      board.rotation.y = rotY;
      parent.add(board);
    };

    const addShopFrontDetails = (
      bx: number,
      bz: number,
      bw: number,
      bd: number,
      facingSouth: boolean,
      awningColor1: number,
      awningColor2: number,
      windowItemColors: number[],
    ) => {
      const frontZ = facingSouth ? bz + bd / 2 : bz - bd / 2;
      const outDir = facingSouth ? 1 : -1;
      const dispGlass = new THREE.Mesh(boxGeo, matShopWindowGlow);
      dispGlass.scale.set(bw * 0.68, 2.1, 0.16);
      dispGlass.position.set(bx, 1.55, frontZ + outDir * 0.08);
      parent.add(dispGlass);
      const doorFrame = new THREE.Mesh(boxGeo, matWood);
      doorFrame.scale.set(1.25, 2.3, 0.2);
      doorFrame.position.set(bx + bw * 0.28, 1.35, frontZ + outDir * 0.1);
      parent.add(doorFrame);
      // Welcome mat in front of the shop door
      const doorMat = new THREE.Mesh(boxGeo, matBrickBrown);
      doorMat.scale.set(1.5, 0.05, 0.9);
      doorMat.position.set(bx + bw * 0.28, 0.23, frontZ + outDir * 0.75);
      parent.add(doorMat);
      windowItemColors.forEach((col, idx) => {
        const itemMat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.22,
          roughness: 0.6,
        });
        const item = new THREE.Mesh(boxGeo, itemMat);
        item.scale.set(0.65, 0.55 + (idx % 2) * 0.25, 0.45);
        item.position.set(bx - bw * 0.22 + idx * 1.15, 1.15, frontZ + outDir * 0.24);
        parent.add(item);
      });
      const stripeCount = 6;
      const stripeW = (bw * 0.86) / stripeCount;
      for (let s = 0; s < stripeCount; s++) {
        const stripeMat = new THREE.MeshStandardMaterial({
          color: s % 2 === 0 ? awningColor1 : awningColor2,
          roughness: 0.85,
        });
        const seg = new THREE.Mesh(boxGeo, stripeMat);
        seg.scale.set(stripeW, 0.35, 1.65);
        seg.position.set(bx - (bw * 0.86) / 2 + stripeW * (s + 0.5), 3.15, frontZ + outDir * 0.8);
        seg.rotation.x = outDir * 0.22;
        parent.add(seg);
      }
    };

    const addPatioTableUmbrella = (tx: number, tz: number, umbrellaHex: number) => {
      const tablePole = new THREE.Mesh(cylGeo, matPole);
      tablePole.scale.set(0.1, 2.3, 0.1);
      tablePole.position.set(tx, 1.35, tz);
      parent.add(tablePole);
      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 12), matWhiteLine);
      tableTop.position.set(tx, 0.92, tz);
      tableTop.userData.solid = { halfW: 1.05, halfD: 0.8 };
      parent.add(tableTop);
      const umbMat = new THREE.MeshStandardMaterial({ color: umbrellaHex, roughness: 0.85 });
      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.75, 10), umbMat);
      umbrella.position.set(tx, 2.55, tz);
      parent.add(umbrella);
      for (const cOff of [-0.95, 0.95]) {
        const chair = new THREE.Mesh(boxGeo, matWood);
        chair.scale.set(0.45, 0.55, 0.45);
        chair.position.set(tx + cOff, 0.48, tz);
        parent.add(chair);
      }
    };

    // Shared city materials for richer facades, roofs and parked cars
    const matGlassDark = new THREE.MeshStandardMaterial({ color: 1974575, roughness: 0.25, metalness: 0.45 });
    const matRoofTrim = new THREE.MeshStandardMaterial({ color: 11125666, roughness: 0.85 });
    const parkedPalette = [2450411, 16317180, 4674921, 366185, 14251782, 8141549, 959977, 14079954, 3245739];

    // Rows of framed lit and dark windows on the front and side walls of a building
    const addFacadeWindows = (
      bx: number,
      bz: number,
      bw: number,
      bd: number,
      baseY: number,
      topY: number,
      facingSouth: boolean,
      seed: number,
    ) => {
      const cols = Math.max(2, Math.floor(bw / 3.1));
      const gap = 1.9;
      const winW = 1.5;
      const winH = 1.55;
      const startX = bx - ((cols - 1) * (winW + gap)) / 2;
      const frontZ = facingSouth ? bz + bd / 2 : bz - bd / 2;
      const out = facingSouth ? 0.1 : -0.1;
      for (let y = baseY; y <= topY - 1.0; y += 3.1) {
        for (let c = 0; c < cols; c++) {
          const wx = startX + c * (winW + gap);
          const lit = blockHash(gx * 3 + c, gz * 5 + Math.round(y * 2), 401 + Math.round(seed * 100)) > 0.42;
          const frame = new THREE.Mesh(boxGeo, matRoofTrim);
          frame.scale.set(winW + 0.3, winH + 0.3, 0.12);
          frame.position.set(wx, y, frontZ + out);
          parent.add(frame);
          const win = new THREE.Mesh(boxGeo, lit ? matGlassLit : matGlassDark);
          win.scale.set(winW, winH, 0.14);
          win.position.set(wx, y, frontZ + out * 1.6);
          parent.add(win);
          const sill = new THREE.Mesh(boxGeo, matStone);
          sill.scale.set(winW + 0.5, 0.14, 0.34);
          sill.position.set(wx, y - winH / 2 - 0.18, frontZ + out * 2.2);
          parent.add(sill);
          // Flower box on the lowest row of front windows
          if (y === baseY) {
            const flowerBox = new THREE.Mesh(boxGeo, matWood);
            flowerBox.scale.set(winW + 0.1, 0.24, 0.36);
            flowerBox.position.set(wx, y - winH / 2 - 0.02, frontZ + out * 2.35);
            parent.add(flowerBox);
            const leaves = new THREE.Mesh(boxGeo, matFoliage1);
            leaves.scale.set(winW - 0.05, 0.16, 0.28);
            leaves.position.set(wx, y - winH / 2 + 0.14, frontZ + out * 2.35);
            parent.add(leaves);
            for (const bxo of [-winW * 0.28, 0, winW * 0.28]) {
              const bloom = new THREE.Mesh(sphereGeo, c % 2 === 0 ? matNeonPink : matNeonGold);
              bloom.scale.set(0.2, 0.2, 0.2);
              bloom.position.set(wx + bxo, y - winH / 2 + 0.26, frontZ + out * 2.5);
              parent.add(bloom);
            }
          }
        }
      }
      const sideCols = Math.max(1, Math.floor(bd / 4.2));
      const startZ = bz - ((sideCols - 1) * 2.9) / 2;
      for (let y = baseY; y <= topY - 1.0; y += 3.1) {
        for (let c = 0; c < sideCols; c++) {
          const wz = startZ + c * 2.9;
          const lit = blockHash(gx * 7 + c, gz * 3 + Math.round(y * 2), 457) > 0.5;
          for (const side of [-1, 1]) {
            const frame = new THREE.Mesh(boxGeo, matRoofTrim);
            frame.scale.set(0.12, winH + 0.3, winW + 0.2);
            frame.position.set(bx + side * (bw / 2 + 0.08), y, wz);
            parent.add(frame);
            const win = new THREE.Mesh(boxGeo, lit ? matGlassLit : matGlassDark);
            win.scale.set(0.14, winH, winW);
            win.position.set(bx + side * (bw / 2 + 0.16), y, wz);
            parent.add(win);
          }
        }
      }
    };

    // Rooftop parapet, AC units, antenna, and an optional water tank
    const addRooftop = (bx: number, bz: number, topY: number, bw: number, bd: number, seed: number) => {
      const rimH = 0.7;
      for (const side of [-1, 1]) {
        const rimX = new THREE.Mesh(boxGeo, matRoofTrim);
        rimX.scale.set(0.35, rimH, bd + 0.3);
        rimX.position.set(bx + side * (bw / 2 - 0.1), topY + rimH / 2, bz);
        parent.add(rimX);
        const rimZ = new THREE.Mesh(boxGeo, matRoofTrim);
        rimZ.scale.set(bw + 0.3, rimH, 0.35);
        rimZ.position.set(bx, topY + rimH / 2, bz + side * (bd / 2 - 0.1));
        parent.add(rimZ);
      }
      const acCount = 1 + Math.floor(blockHash(gx, gz, 500 + Math.round(seed * 50)) * 2);
      for (let i = 0; i < acCount; i++) {
        const ax = bx - bw * 0.25 + i * Math.min(3.2, bw * 0.35);
        const az = bz - bd * 0.2 + (i % 2) * bd * 0.25;
        const ac = new THREE.Mesh(boxGeo, matStone);
        ac.scale.set(1.7, 0.95, 1.25);
        ac.position.set(ax, topY + 0.48, az);
        parent.add(ac);
        const fan = new THREE.Mesh(cylGeo, polBlack);
        fan.scale.set(0.38, 0.1, 0.38);
        fan.position.set(ax, topY + 0.98, az);
        parent.add(fan);
      }
      if (bw >= 13 && seed > 0.35) {
        const tx = bx + bw * 0.28;
        const tz = bz + bd * 0.18;
        for (const [lx, lz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]] as const) {
          const leg = new THREE.Mesh(boxGeo, matPole);
          leg.scale.set(0.14, 1.5, 0.14);
          leg.position.set(tx + lx, topY + 0.75, tz + lz);
          parent.add(leg);
        }
        const tank = new THREE.Mesh(cylGeo, matWood);
        tank.scale.set(1.35, 2.2, 1.35);
        tank.position.set(tx, topY + 2.6, tz);
        parent.add(tank);
        const tankRoof = new THREE.Mesh(coneGeo, matSlateRoof);
        tankRoof.scale.set(1.6, 0.9, 1.6);
        tankRoof.position.set(tx, topY + 4.1, tz);
        parent.add(tankRoof);
      }
      if (seed < 0.75) {
        const axx = bx - bw * 0.3;
        const azz = bz + bd * 0.25;
        const mast = new THREE.Mesh(cylGeo, matPole);
        mast.scale.set(0.07, 2.8, 0.07);
        mast.position.set(axx, topY + 1.4, azz);
        parent.add(mast);
        for (let b = 0; b < 3; b++) {
          const bar = new THREE.Mesh(boxGeo, matPole);
          bar.scale.set(1.1 - b * 0.22, 0.06, 0.06);
          bar.position.set(axx, topY + 1.3 + b * 0.55, azz);
          parent.add(bar);
        }
      }
    };

    // Rows of painted parking bays with parked cars
    const addParkingRows = (
      lotX: number,
      padW: number,
      rows: { z: number; facing: 1 | -1 }[],
      seed: number,
      fillRate = 0.45,
    ) => {
      const stallW = 2.9;
      const stallD = 5.2;
      const stallCount = Math.floor(padW / stallW);
      const startX = lotX - ((stallCount - 1) * stallW) / 2;
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        for (let i = 0; i <= stallCount; i++) {
          const line = new THREE.Mesh(boxGeo, matWhiteLine);
          line.scale.set(0.12, 0.03, stallD);
          line.position.set(lotX - (stallCount * stallW) / 2 + i * stallW, 0.265, row.z);
          parent.add(line);
        }
        for (let i = 0; i < stallCount; i++) {
          const h = blockHash(gx * 13 + i, gz * 11 + r, 601 + Math.round(seed * 40));
          if (h > fillRate + 0.12) continue;
          const px = startX + i * stallW;
          const col = parkedPalette[Math.floor(blockHash(gx + i, gz + r, 613) * parkedPalette.length)];
          const kind = h < fillRate * 0.35 ? 'pickup' : 'sedan';
          const car = buildTrafficMesh(assets, kind, col, Math.floor(h * 20)).group;
          car.scale.setScalar(0.9);
          car.position.set(px, 0.25, row.z + (row.facing > 0 ? 0.2 : -0.2));
          car.rotation.y = row.facing > 0 ? 0 : Math.PI;
          car.userData.solid = { halfW: 1.18, halfD: 2.3 };
          parent.add(car);
        }
      }
    };

    // Back alley clutter: dumpster, boxes and trash bags
    const matDumpster = new THREE.MeshStandardMaterial({ color: 2574139, roughness: 0.7, metalness: 0.15 });
    const addAlleyProps = (ax: number, az: number, rotY: number) => {
      const dumpster = new THREE.Mesh(boxGeo, matDumpster);
      dumpster.scale.set(2.5, 1.3, 1.3);
      dumpster.position.set(ax, 0.9, az);
      dumpster.rotation.y = rotY;
      dumpster.userData.solid = { halfW: 1.3, halfD: 0.72 };
      parent.add(dumpster);
      const lid = new THREE.Mesh(boxGeo, polBlack);
      lid.scale.set(2.6, 0.12, 1.42);
      lid.position.set(ax, 1.62, az);
      lid.rotation.y = rotY;
      lid.rotation.x = 0.12;
      parent.add(lid);
      for (const [ox, oz, s, hg] of [[1.8, 0.5, 0.65, 0.55], [2.2, -0.4, 0.5, 0.42]] as const) {
        const box2 = new THREE.Mesh(boxGeo, matWood);
        box2.scale.set(s, hg, s);
        box2.position.set(ax + ox, hg / 2 + 0.22, az + oz);
        box2.rotation.y = (ox + oz) * 0.6;
        parent.add(box2);
      }
      for (const [bx3, bz3, bs] of [[1.5, 1.6, 0.55], [2.3, 1.3, 0.45]] as const) {
        const bag = new THREE.Mesh(sphereGeo, polBlack);
        bag.scale.set(bs, bs * 0.9, bs);
        bag.position.set(ax + bx3, bs * 0.45 + 0.22, az + bz3);
        parent.add(bag);
      }
    };

    // Neighbourhood folk standing around the block
    const addStaticPerson = (px: number, pz: number, rotY: number, idx: number, isChild = false) => {
      const built = buildPedestrianMesh(assets, idx, { isChild });
      built.group.position.set(px, 0.22, pz);
      built.group.rotation.y = rotY;
      parent.add(built.group);
    };

    // Curb-side details: parking meters, mailbox, newsstand, bike rack, trash bags
    const addCurbDetails = () => {
      const zS = LOT_HALF + 2.9;
      for (const mx of [-14, -10.5, 1.0, 8.5, 12]) {
        const meterPole = new THREE.Mesh(cylGeo, matPole);
        meterPole.scale.set(0.09, 1.15, 0.09);
        meterPole.position.set(mx, 0.78, zS);
        meterPole.userData.solid = { halfW: 0.16, halfD: 0.16, walkThru: true };
        parent.add(meterPole);
        const meterHead = new THREE.Mesh(boxGeo, matRoofTrim);
        meterHead.scale.set(0.34, 0.46, 0.24);
        meterHead.position.set(mx, 1.48, zS);
        parent.add(meterHead);
      }
      // Blue mailbox on two legs
      const matMail = new THREE.MeshStandardMaterial({ color: 2372583, roughness: 0.6, metalness: 0.1 });
      const mailPost = new THREE.Mesh(boxGeo, matPole);
      mailPost.scale.set(0.16, 0.75, 0.16);
      mailPost.position.set(-16.6, 0.57, zS);
      parent.add(mailPost);
      const mailBox = new THREE.Mesh(boxGeo, matMail);
      mailBox.scale.set(0.72, 0.78, 0.58);
      mailBox.position.set(-16.6, 1.32, zS);
      mailBox.userData.solid = { halfW: 0.4, halfD: 0.34, walkThru: true };
      parent.add(mailBox);
      // Tiny corner newsstand
      const stand = new THREE.Group();
      stand.position.set(16.2, 0.22, LOT_HALF + 2.3);
      const standBody = new THREE.Mesh(boxGeo, matWood);
      standBody.scale.set(2.4, 1.15, 1.1);
      standBody.position.set(0, 0.58, 0);
      stand.add(standBody);
      const standRoof = new THREE.Mesh(boxGeo, matNeonCyan);
      standRoof.scale.set(2.8, 0.16, 1.5);
      standRoof.position.set(0, 2.15, 0);
      stand.add(standRoof);
      for (const sp of [-1.15, 1.15]) {
        const sPost = new THREE.Mesh(cylGeo, matPole);
        sPost.scale.set(0.1, 1.9, 0.1);
        sPost.position.set(sp, 1.2, -0.5);
        stand.add(sPost);
      }
      const magCols = [16007006, 2450411, 165063, 16358053];
      magCols.forEach((mc, mi) => {
        const mag = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: mc, roughness: 0.85 }));
        mag.scale.set(0.42, 0.56, 0.1);
        mag.position.set(-0.78 + mi * 0.52, 1.3, 0.5);
        stand.add(mag);
      });
      stand.userData.solid = { halfW: 1.35, halfD: 0.7, walkThru: true };
      parent.add(stand);
      // Bike rack hoops near the corner
      for (let hr = 0; hr < 3; hr++) {
        const hx = 19.6 + hr * 0.7;
        for (const s2 of [-0.34, 0.34]) {
          const postB = new THREE.Mesh(cylGeo, matPole);
          postB.scale.set(0.07, 0.85, 0.07);
          postB.position.set(hx, 0.63, zS + s2 * 0.55);
          parent.add(postB);
        }
        const topBar = new THREE.Mesh(cylGeo, matPole);
        topBar.scale.set(0.07, 0.74, 0.07);
        topBar.rotation.x = Math.PI / 2;
        topBar.position.set(hx, 1.05, zS);
        parent.add(topBar);
      }
      // Trash bags beside a bin
      for (const [txx, tzz, tss] of [[2.4, zS + 0.15, 0.5], [3.2, zS - 0.2, 0.42]] as const) {
        const tbag = new THREE.Mesh(sphereGeo, polBlack);
        tbag.scale.set(tss, tss * 0.95, tss);
        tbag.position.set(txx, tss * 0.48 + 0.22, tzz);
        parent.add(tbag);
      }
    };

    // Pecking city pigeons (they flutter away when you get close)
    const addCityPigeon = (px: number, pz: number, phase: number) => {
      if (!pigeons) return;
      const group = new THREE.Group();
      const greyMat = new THREE.MeshStandardMaterial({ color: 9539985, roughness: 0.85 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 5592405, roughness: 0.85 });
      const body = new THREE.Mesh(sphereGeo, greyMat);
      body.scale.set(0.2, 0.19, 0.3);
      body.position.set(0, 0.19, 0);
      group.add(body);
      const head = new THREE.Mesh(sphereGeo, darkMat);
      head.scale.set(0.13, 0.13, 0.13);
      head.position.set(0, 0.35, 0.13);
      group.add(head);
      const beak = new THREE.Mesh(coneGeo, matNeonGold);
      beak.scale.set(0.06, 0.14, 0.06);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.34, 0.24);
      group.add(beak);
      const tail = new THREE.Mesh(boxGeo, darkMat);
      tail.scale.set(0.14, 0.05, 0.22);
      tail.position.set(0, 0.2, -0.22);
      group.add(tail);
      group.position.set(px, 0.24, pz);
      parent.add(group);
      pigeons.push({ group, baseX: px, baseY: 0.24, baseZ: pz, phase, flying: false, flyT: 0, dirX: 0, dirZ: 0 });
    };

    if (archetype === 0) {
      const parkGrass = new THREE.Mesh(boxGeo, matGrass);
      parkGrass.scale.set(LOT_HALF * 1.9, 0.22, LOT_HALF * 1.9);
      parkGrass.position.set(0, 0.12, 0);
      parent.add(parkGrass);
      const pathX = new THREE.Mesh(boxGeo, matSidewalk);
      pathX.scale.set(LOT_HALF * 1.9, 0.25, 3.6);
      pathX.position.set(0, 0.13, 0);
      parent.add(pathX);
      const pathZ = new THREE.Mesh(boxGeo, matSidewalk);
      pathZ.scale.set(3.6, 0.25, LOT_HALF * 1.9);
      pathZ.position.set(0, 0.142, 0);
      parent.add(pathZ);
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 0.85, 16), matStone);
      basin.position.set(0, 0.55, 0);
      parent.add(basin);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.9, 16), matWater);
      pool.position.set(0, 0.58, 0);
      parent.add(pool);
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 1.8, 12), matStone);
      tier1.position.set(0, 1.3, 0);
      parent.add(tier1);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 2.8, 10), matWater);
      spout.position.set(0, 2.2, 0);
      parent.add(spout);
      // Rotating ring of water jets on top of the fountain
      const sprayHead = new THREE.Group();
      sprayHead.position.set(0, 3.55, 0);
      const jetGroup = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const ja = (j * Math.PI) / 2;
        const jet = new THREE.Mesh(cylGeo, matWater);
        jet.scale.set(0.12, 2.1, 0.12);
        jet.position.set(Math.cos(ja) * 0.65, 0.35, Math.sin(ja) * 0.65);
        jet.rotation.z = Math.cos(ja) * -0.42;
        jet.rotation.x = Math.sin(ja) * 0.42;
        jetGroup.add(jet);
      }
      sprayHead.add(jetGroup);
      parent.add(sprayHead);
      sprinklers.push({ head: sprayHead, jetGroup, phase: 0.7, speed: 1.1 });
      const flowerColors = [16007006, 16436245, 11032055, 16347926];
      for (let fi = 0; fi < 4; fi++) {
        const ang = (fi * Math.PI) / 2 + Math.PI / 4;
        const fx = Math.cos(ang) * 5.6;
        const fz = Math.sin(ang) * 5.6;
        const planter = new THREE.Mesh(boxGeo, matBrickRed);
        planter.scale.set(1.8, 0.45, 1.8);
        planter.position.set(fx, 0.42, fz);
        parent.add(planter);
        const blooms = new THREE.Mesh(
          boxGeo,
          new THREE.MeshStandardMaterial({ color: flowerColors[fi], roughness: 0.85 }),
        );
        blooms.scale.set(1.5, 0.35, 1.5);
        blooms.position.set(fx, 0.72, fz);
        parent.add(blooms);
      }
      for (const [bx, bz, rot] of [
        [-6.5, 3.2, 0],
        [6.5, -3.2, 0],
        [3.2, 6.5, Math.PI / 2],
        [-3.2, -6.5, Math.PI / 2],
      ]) {
        addParkBench(parent, bx, bz, rot, true, Math.abs(bx + bz) * 0.13);
      }
      for (const qx of [-13, 13]) {
        for (const qz of [-13, 13]) {
          addTree(parent, qx, qz, 1.15, Math.abs(qx + qz));
          addTree(parent, qx * 0.65, qz * 1.25, 0.9, Math.abs(qx));
        }
      }
      // Park lamps, cafe tables and a few more trees around the fountain plaza
      for (const [lx, lz, rot] of [
        [-16, 12, 0],
        [16, -12, Math.PI],
        [12, 17, Math.PI / 2],
        [-12, -17, -Math.PI / 2],
      ] as const) {
        addStreetFurniture(parent, lx, lz, rot, false);
      }
      addPatioTableUmbrella(-10, 11, 14753096);
      addPatioTableUmbrella(11, -11, 165063);
      addTree(parent, -19, -3, 1.02, 7);
      addTree(parent, 19, 3, 1.05, 8);
      // Flower beds along the park paths
      addFlowerBed(parent, -16, 16, 3.2, 1.6, 0.42);
      addFlowerBed(parent, 16, -16, 3.2, 1.6, 0.77);
      addFlowerBed(parent, 17, 9, 1.6, 3.2, 0.31);
      // A small flock of pigeons pecks near the fountain
      for (let pg = 0; pg < 4; pg++) addCityPigeon(-2.6 + pg * 1.7, 6.2 + (pg % 2) * 1.3, pg * 1.7 + 0.4);
      colliders.push({ minX: cx - 5.2, maxX: cx + 5.2, minZ: cz - 5.2, maxZ: cz + 5.2 });
    } else if (archetype === 1) {
      const hallW = 24;
      const hallD = 18;
      const hallH = 11;
      const hall = new THREE.Mesh(boxGeo, matStone);
      hall.scale.set(hallW, hallH, hallD);
      hall.position.set(0, hallH / 2 + 0.15, -2);
      parent.add(hall);
      for (let i = -3; i <= 3; i++) {
        const col = new THREE.Mesh(cylGeo, matWhiteLine);
        col.scale.set(0.65, 7.5, 0.65);
        col.position.set(i * 2.6, 4, hallD / 2 - 1.6);
        parent.add(col);
      }
      const ped = new THREE.Mesh(boxGeo, matSlateRoof);
      ped.scale.set(hallW + 1.2, 1.4, hallD + 1.2);
      ped.position.set(0, hallH + 0.8, -2);
      parent.add(ped);
      const tower = new THREE.Mesh(boxGeo, matStone);
      tower.scale.set(6.2, 11, 6.2);
      tower.position.set(0, hallH + 6.5, -2);
      parent.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 5.5, 4), matSlateRoof);
      spire.rotation.y = Math.PI / 4;
      spire.position.set(0, hallH + 14.5, -2);
      parent.add(spire);
      for (const zOff of [3.15, -3.15]) {
        const clockDial = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.25, 16), matNeonGold);
        clockDial.rotation.x = Math.PI / 2;
        clockDial.position.set(0, hallH + 8.5, -2 + zOff);
        parent.add(clockDial);
      }
      const bbPole = new THREE.Mesh(cylGeo, matPole);
      bbPole.scale.set(0.45, 7.5, 0.45);
      bbPole.position.set(16, 3.8, 15);
      bbPole.userData.solid = { halfW: 0.42, halfD: 0.42 };
      parent.add(bbPole);
      addShopSignBoard('WELCOME TO\nSMALL CITY', '#0284c7', '#fef08a', '#38bdf8', 8.5, 3.8, 16, 7.2, 15, -0.35);
      // Wide stone steps up to the columns (low enough to walk up)
      for (const [sw, st, sy, sz] of [
        [15.6, 0.16, 0.23, 9.35],
        [13.8, 0.32, 0.31, 8.6],
        [12.0, 0.46, 0.41, 7.85],
      ] as const) {
        const step = new THREE.Mesh(boxGeo, matStone);
        step.scale.set(sw, st, 0.86);
        step.position.set(0, sy, sz);
        step.userData.solid = { halfW: sw / 2, halfD: 0.43, top: sy + st / 2 };
        parent.add(step);
      }
      // Tall glowing entrance windows behind the columns
      for (const wx of [-10, -5, 0, 5, 10]) {
        const tallWin = new THREE.Mesh(boxGeo, matGlassLit);
        tallWin.scale.set(1.7, 3.4, 0.2);
        tallWin.position.set(wx, 4.7, 7.05);
        parent.add(tallWin);
      }
      // Banners on the front wall
      for (const bx2 of [-10.5, 10.5]) {
        const banner = new THREE.Mesh(boxGeo, matNeonPink);
        banner.scale.set(1.2, 3.2, 0.14);
        banner.position.set(bx2, 6.3, 7.28);
        parent.add(banner);
      }
      // Roof parapet around the stone hall
      addRooftop(0, -2, 12.5, hallW + 1.2, hallD + 1.2, 0.95);
      // Trees and benches on the front plaza
      addTree(parent, -11.5, 11.5, 1.05, 3);
      addTree(parent, 11.5, 11.5, 1.0, 4);
      addParkBench(parent, -7.5, 13, 0, true, 0.3);
      addParkBench(parent, 7.5, 13, 0, true, 0.7);
      // Painted community mural strips on the west side wall
      const muralCols = [2377084, 15574740, 2450411, 16007006, 16436245];
      muralCols.forEach((mc, mi) => {
        const strip = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: mc, roughness: 0.9 }));
        strip.scale.set(0.16, 3.4, 2.6);
        strip.position.set(-hallW / 2 - 0.08, 7.4, -9 + mi * 3);
        parent.add(strip);
      });
      const sunDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 16), new THREE.MeshStandardMaterial({ color: 16574475, roughness: 0.85 }));
      sunDisk.rotation.z = Math.PI / 2;
      sunDisk.position.set(-hallW / 2 - 0.16, 5.6, 1.5);
      parent.add(sunDisk);
      // Folk on the front plaza
      addStaticPerson(-2.5, 10.3, 0.2, 4, true);
      addStaticPerson(3.1, 10.8, -0.4, 5);
      colliders.push({ minX: cx - 13, maxX: cx + 13, minZ: cz - 12, maxZ: cz + 8 });
    } else if (archetype === 2) {
      const hosp = new THREE.Mesh(boxGeo, matWhiteLine);
      hosp.scale.set(22, 16, 16);
      hosp.position.set(-6, 8.15, -4);
      parent.add(hosp);
      for (let floor = 0; floor < 3; floor++) {
        for (let col = -2; col <= 2; col++) {
          const win = new THREE.Mesh(boxGeo, matGlassLit);
          win.scale.set(2.4, 1.8, 0.2);
          win.position.set(-6 + col * 3.8, 4.2 + floor * 4.2, 4.1);
          parent.add(win);
        }
      }
      const crossV = new THREE.Mesh(boxGeo, matNeonPink);
      crossV.scale.set(1.1, 3.6, 0.3);
      crossV.position.set(-6, 13.5, 4.2);
      parent.add(crossV);
      const crossH = new THREE.Mesh(boxGeo, matNeonPink);
      crossH.scale.set(3.6, 1.1, 0.3);
      crossH.position.set(-6, 13.5, 4.2);
      parent.add(crossH);
      // Hospital entrance canopy and sign
      const hospCanopy = new THREE.Mesh(boxGeo, matNeonCyan);
      hospCanopy.scale.set(8.2, 0.35, 3.4);
      hospCanopy.position.set(-6, 3.7, 5.4);
      parent.add(hospCanopy);
      for (const px of [-9.4, -2.6]) {
        const post = new THREE.Mesh(cylGeo, matWhiteLine);
        post.scale.set(0.16, 3.6, 0.16);
        post.position.set(px, 1.85, 6.6);
        parent.add(post);
      }
      addShopSignBoard('CITY HOSPITAL', '#0f172a', '#f8fafc', '#ef4444', 7.6, 1.3, -6, 4.35, 6.4);
      // Side windows on the hospital
      for (let floor = 0; floor < 3; floor++) {
        for (const side of [-1, 1]) {
          for (let k = -1; k <= 1; k++) {
            const sw = new THREE.Mesh(boxGeo, matGlassDark);
            sw.scale.set(0.2, 1.7, 2.6);
            sw.position.set(-6 + side * 11.08, 4.4 + floor * 4.2, -4 + k * 4.4);
            parent.add(sw);
          }
        }
      }
      // Roof helipad with a bright H
      const heliPad = new THREE.Mesh(cylGeo, matWhiteLine);
      heliPad.scale.set(3.4, 0.08, 3.4);
      heliPad.position.set(-10.5, 16.22, -9);
      parent.add(heliPad);
      for (const hx of [-0.6, 0.6]) {
        const hBar = new THREE.Mesh(boxGeo, matNeonPink);
        hBar.scale.set(0.42, 0.06, 2.6);
        hBar.position.set(-10.5 + hx, 16.3, -9);
        parent.add(hBar);
      }
      const hMid = new THREE.Mesh(boxGeo, matNeonPink);
      hMid.scale.set(0.8, 0.06, 0.42);
      hMid.position.set(-10.5, 16.3, -9);
      parent.add(hMid);
      addRooftop(-6, -4, 16.15, 22, 16, 0.9);
      // Bank: classic columns, pediment and a glass tower on top
      const bank = new THREE.Mesh(boxGeo, matStone);
      bank.scale.set(14, 9.5, 15);
      bank.position.set(14.5, 4.9, -4.5);
      parent.add(bank);
      const bankTower = new THREE.Mesh(boxGeo, matGlassDark);
      bankTower.scale.set(10.5, 6.5, 11);
      bankTower.position.set(14.5, 13.2, -4.5);
      parent.add(bankTower);
      for (let k = -2; k <= 2; k++) {
        const mullion = new THREE.Mesh(boxGeo, matStone);
        mullion.scale.set(0.35, 6.5, 0.35);
        mullion.position.set(14.5 + k * 2.5, 13.2, 1.03);
        parent.add(mullion);
        const mullionSide = new THREE.Mesh(boxGeo, matStone);
        mullionSide.scale.set(0.35, 6.5, 0.35);
        mullionSide.position.set(9.22, 13.2, -4.5 + k * 2.6);
        parent.add(mullionSide);
      }
      const towerCap = new THREE.Mesh(boxGeo, matWhiteLine);
      towerCap.scale.set(11.2, 0.5, 11.6);
      towerCap.position.set(14.5, 16.7, -4.5);
      parent.add(towerCap);
      for (const colX of [8.4, 12.4, 16.6, 20.6]) {
        const col = new THREE.Mesh(cylGeo, matWhiteLine);
        col.scale.set(0.55, 8.2, 0.55);
        col.position.set(colX, 4.3, 3.4);
        parent.add(col);
      }
      const pediment = new THREE.Mesh(boxGeo, matStone);
      pediment.scale.set(15, 1.1, 2.2);
      pediment.position.set(14.5, 8.85, 3.2);
      parent.add(pediment);
      for (const wx of [10.4, 14.5, 18.6]) {
        const bankWin = new THREE.Mesh(boxGeo, matGlassLit);
        bankWin.scale.set(2.3, 3.6, 0.2);
        bankWin.position.set(wx, 2.6, 3.12);
        parent.add(bankWin);
      }
      addShopSignBoard('CITY BANK', '#1e293b', '#fbbf24', '#f59e0b', 9.5, 1.6, 14.5, 7.45, 4.45);
      // Asphalt parking lot in front of the bank and beside the hospital
      const bankLot = new THREE.Mesh(boxGeo, matAsphalt);
      bankLot.scale.set(23, 0.1, 12.4);
      bankLot.position.set(8.5, 0.2, 13.6);
      parent.add(bankLot);
      addParkingRows(8.5, 22.6, [{ z: 9.9, facing: 1 }, { z: 15.2, facing: -1 }], h2);
      // Keep the south edge of the lot clear as a driving aisle to its entrances
      addStreetFurniture(parent, -2.2, 8.4, 0, false);
      addStreetFurniture(parent, 19.2, 8.4, 0, false);
      addTree(parent, 22.6, 6.6, 0.9, 7);
      addTree(parent, -12, 12, 1.0, 5);
      // People by the hospital entrance and a few pigeons on the bank lot
      addStaticPerson(-6, 7.4, 0, 3);
      addStaticPerson(-8.3, 6.9, -0.3, 6, true);
      for (let pg = 0; pg < 3; pg++) addCityPigeon(0.8 + pg * 1.5, 13.4 + (pg % 2) * 0.9, pg * 2.1 + 0.5);
      colliders.push({ minX: cx - 18, maxX: cx + 22, minZ: cz - 13, maxZ: cz + 5 });
    } else if (archetype === 3) {
      // ---- Starlight Diner (west side) ----
      const diner = new THREE.Mesh(boxGeo, matWhiteLine);
      diner.scale.set(17, 5.2, 11);
      diner.position.set(-11, 2.75, -10);
      parent.add(diner);
      const neonStrip = new THREE.Mesh(boxGeo, matNeonPink);
      neonStrip.scale.set(17.4, 0.45, 11.4);
      neonStrip.position.set(-11, 5.1, -10);
      parent.add(neonStrip);
      addShopSignBoard('STARLIGHT\nDINER', '#be123c', '#fef08a', '#06b6d4', 7.8, 2.1, -11, 6.6, -4.3);
      for (const sx of [-13.6, -8.4]) {
        const strut = new THREE.Mesh(cylGeo, matPole);
        strut.scale.set(0.18, 1.45, 0.18);
        strut.position.set(sx, 5.55, -4.3);
        parent.add(strut);
      }
      addShopFrontDetails(-11, -10, 17, 11, true, 14753096, 16317180, [16498468, 3718648, 16007006, 16436245]);
      addPatioTableUmbrella(-15.5, -1.5, 14753096);
      addPatioTableUmbrella(-7.5, -1.5, 165063);
      // ---- Gas station & Quick Mart (east side) ----
      const matStationBlue = new THREE.MeshStandardMaterial({ color: 2450411, roughness: 0.7 });
      const matStationDark = new THREE.MeshStandardMaterial({ color: 2368817, roughness: 0.8 });
      // Store building
      const mart = new THREE.Mesh(boxGeo, matStone);
      mart.scale.set(15, 4.8, 8);
      mart.position.set(11, 2.55, -12);
      parent.add(mart);
      // Storefront: glass door, windows, striped awning and goods
      addShopFrontDetails(11, -12, 15, 8, true, 2278750, 16777215, [16007006, 3718648, 16498468, 15680580]);
      for (const mullX of [4.6, 8.2, 14.2, 17.4]) {
        const mull = new THREE.Mesh(boxGeo, matPole);
        mull.scale.set(0.18, 2.6, 0.24);
        mull.position.set(mullX, 2.05, -7.86);
        parent.add(mull);
      }
      const martBand = new THREE.Mesh(boxGeo, matNeonCyan);
      martBand.scale.set(15.2, 0.4, 0.2);
      martBand.position.set(11, 5.05, -7.96);
      parent.add(martBand);
      addShopSignBoard('QUICK MART', '#15803d', '#fef08a', '#22c55e', 8, 1.4, 11, 4.4, -7.8);
      addRooftop(11, -12, 4.95, 15, 8, 0.6);
      // Concrete forecourt with white lane guide lines
      const stationPad = new THREE.Mesh(boxGeo, matSidewalk);
      stationPad.scale.set(17.6, 0.1, 13.6);
      stationPad.position.set(11, 0.205, 7);
      parent.add(stationPad);
      for (const lx of [9.2, 12.8]) {
        const laneLine = new THREE.Mesh(boxGeo, matWhiteLine);
        laneLine.scale.set(0.16, 0.03, 8.8);
        laneLine.position.set(lx, 0.275, 7);
        parent.add(laneLine);
      }
      for (const corner of [[3.4, 13.2], [18.6, 13.2]] as const) {
        const cornerPost = new THREE.Mesh(cylGeo, matHydrant);
        cornerPost.scale.set(0.3, 1.0, 0.3);
        cornerPost.position.set(corner[0], 0.72, corner[1]);
        cornerPost.userData.solid = { halfW: 0.34, halfD: 0.34 };
        parent.add(cornerPost);
        const cornerBand = new THREE.Mesh(cylGeo, matWhiteLine);
        cornerBand.scale.set(0.32, 0.18, 0.32);
        cornerBand.position.set(corner[0], 0.98, corner[1]);
        parent.add(cornerBand);
      }
      // Modern canopy: white roof, red fascia, gold pinstripe and glowing LED panels
      const canopy = new THREE.Mesh(boxGeo, matWhiteLine);
      canopy.scale.set(18, 0.8, 12);
      canopy.position.set(11, 5.75, 7);
      parent.add(canopy);
      const canopyFascia = new THREE.Mesh(boxGeo, matBrickRed);
      canopyFascia.scale.set(18.4, 0.5, 12.4);
      canopyFascia.position.set(11, 5.62, 7);
      parent.add(canopyFascia);
      const canopyTrim = new THREE.Mesh(boxGeo, matNeonGold);
      canopyTrim.scale.set(18.5, 0.12, 12.5);
      canopyTrim.position.set(11, 5.34, 7);
      parent.add(canopyTrim);
      addShopSignBoard('SMALL CITY FUEL', '#b91c1c', '#fff7ed', '#facc15', 10, 1.3, 11, 5.62, 13.24);
      addShopSignBoard('GAS · SNACKS · ICE', '#0f172a', '#fef08a', '#facc15', 8, 1.1, 11, 5.62, 0.76, Math.PI);
      for (const lz of [4.2, 7, 9.8]) {
        for (const lx of [8.0, 14.0]) {
          const led = new THREE.Mesh(boxGeo, matLampBulb);
          led.scale.set(1.7, 0.12, 0.9);
          led.position.set(lx, 5.29, lz);
          parent.add(led);
        }
      }
      // Four columns with concrete plinths and red collars
      for (const cx2 of [4.2, 17.8]) {
        for (const cz2 of [2.2, 11.8]) {
          const plinth = new THREE.Mesh(boxGeo, matStone);
          plinth.scale.set(0.95, 0.5, 0.95);
          plinth.position.set(cx2, 0.45, cz2);
          plinth.userData.solid = { halfW: 0.5, halfD: 0.5 };
          parent.add(plinth);
          const col = new THREE.Mesh(cylGeo, matWhiteLine);
          col.scale.set(0.4, 4.9, 0.4);
          col.position.set(cx2, 3.0, cz2);
          col.userData.solid = { halfW: 0.34, halfD: 0.34 };
          parent.add(col);
          const collar = new THREE.Mesh(cylGeo, matBrickRed);
          collar.scale.set(0.46, 0.5, 0.46);
          collar.position.set(cx2, 4.6, cz2);
          parent.add(collar);
        }
      }
      // Two raised pump islands with detailed dispensers
      const pumpSpecs: readonly [number, number, string][] = [[7, 1, '1'], [15, -1, '2']];
      for (const [pumpX, markerSide, pumpName] of pumpSpecs) {
        const island = new THREE.Mesh(boxGeo, matStone);
        island.scale.set(1.9, 0.24, 5.2);
        island.position.set(pumpX, 0.34, 7);
        island.userData.solid = { halfW: 0.95, halfD: 2.6, top: 0.46 };
        parent.add(island);
        for (const edgeX of [-0.82, 0.82]) {
          const edgeStripe = new THREE.Mesh(boxGeo, matYellowLine);
          edgeStripe.scale.set(0.14, 0.04, 5.0);
          edgeStripe.position.set(pumpX + edgeX, 0.46, 7);
          parent.add(edgeStripe);
        }
        for (const bz of [4.55, 9.45]) {
          const bollard = new THREE.Mesh(cylGeo, matHydrant);
          bollard.scale.set(0.2, 0.95, 0.2);
          bollard.position.set(pumpX, 0.82, bz);
          bollard.userData.solid = { halfW: 0.24, halfD: 0.24, walkThru: true };
          parent.add(bollard);
          const bollardBand = new THREE.Mesh(cylGeo, matWhiteLine);
          bollardBand.scale.set(0.22, 0.16, 0.22);
          bollardBand.position.set(pumpX, 1.08, bz);
          parent.add(bollardBand);
        }
        // Dispenser base, body, red header and vent cap
        const dispBase = new THREE.Mesh(boxGeo, matStationDark);
        dispBase.scale.set(1.45, 0.22, 1.05);
        dispBase.position.set(pumpX, 0.57, 7);
        parent.add(dispBase);
        const dispBody = new THREE.Mesh(boxGeo, matWhiteLine);
        dispBody.scale.set(1.25, 1.9, 0.9);
        dispBody.position.set(pumpX, 1.63, 7);
        dispBody.userData.solid = { halfW: 0.68, halfD: 0.52 };
        parent.add(dispBody);
        const dispHeader = new THREE.Mesh(boxGeo, matBrickRed);
        dispHeader.scale.set(1.3, 0.42, 0.95);
        dispHeader.position.set(pumpX, 2.72, 7);
        parent.add(dispHeader);
        const dispCap = new THREE.Mesh(boxGeo, matStationDark);
        dispCap.scale.set(1.0, 0.12, 0.7);
        dispCap.position.set(pumpX, 2.99, 7);
        parent.add(dispCap);
        // Lit screens and grade buttons on both car-facing sides
        for (const sz of [-1, 1]) {
          const screenFrame = new THREE.Mesh(boxGeo, matStationDark);
          screenFrame.scale.set(0.92, 0.64, 0.06);
          screenFrame.position.set(pumpX, 2.06, 7 + sz * 0.455);
          parent.add(screenFrame);
          const screen = new THREE.Mesh(boxGeo, matGlassLit);
          screen.scale.set(0.78, 0.5, 0.06);
          screen.position.set(pumpX, 2.06, 7 + sz * 0.47);
          parent.add(screen);
          for (let gi = 0; gi < 3; gi++) {
            const grade = new THREE.Mesh(
              boxGeo,
              gi === 0 ? matNeonGold : gi === 1 ? matNeonCyan : matBrickRed,
            );
            grade.scale.set(0.2, 0.14, 0.05);
            grade.position.set(pumpX - 0.32 + gi * 0.32, 1.5, 7 + sz * 0.47);
            parent.add(grade);
          }
        }
        // Holster, coiled hose and hanging nozzle on the lane side
        const holsterX = pumpX + markerSide * 0.68;
        const holster = new THREE.Mesh(boxGeo, matStationDark);
        holster.scale.set(0.16, 0.62, 0.44);
        holster.position.set(holsterX, 1.82, 7);
        parent.add(holster);
        const hoseCoil = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 12, Math.PI), matStationDark);
        hoseCoil.rotation.y = Math.PI / 2;
        hoseCoil.position.set(holsterX + markerSide * 0.1, 1.12, 7);
        parent.add(hoseCoil);
        const hungNozzle = new THREE.Mesh(boxGeo, matStationDark);
        hungNozzle.scale.set(0.16, 0.52, 0.2);
        hungNozzle.position.set(holsterX + markerSide * 0.12, 1.98, 7);
        parent.add(hungNozzle);
        const hungSpout = new THREE.Mesh(cylGeo, matWhiteLine);
        hungSpout.scale.set(0.07, 0.3, 0.07);
        hungSpout.position.set(holsterX + markerSide * 0.12, 1.68, 9.0);
        hungSpout.position.z = 7.16;
        parent.add(hungSpout);
        // Pump number sign hanging under the canopy
        const signRod = new THREE.Mesh(boxGeo, matStationDark);
        signRod.scale.set(0.06, 0.8, 0.06);
        signRod.position.set(pumpX, 4.95, 7);
        parent.add(signRod);
        addShopSignBoard(pumpName, '#1d4ed8', '#ffffff', '#93c5fd', 1.0, 1.0, pumpX, 4.55, 7);
        // Squeegee bucket on the island corner
        const bucket = new THREE.Mesh(boxGeo, matStationBlue);
        bucket.scale.set(0.34, 0.36, 0.34);
        bucket.position.set(pumpX, 0.64, 4.95);
        parent.add(bucket);
        const squeegee = new THREE.Mesh(cylGeo, matNeonGold);
        squeegee.scale.set(0.05, 0.9, 0.05);
        squeegee.position.set(pumpX + 0.07, 0.95, 4.95);
        squeegee.rotation.z = 0.2;
        parent.add(squeegee);
        // Marker where the player grabs the gas pump
        if (interactables) {
          const pumpMarker = new THREE.Group();
          pumpMarker.userData.keep = true;
          pumpMarker.position.set(pumpX + markerSide * 1.15, 1.15, 7);
          parent.add(pumpMarker);
          interactables.push({ kind: 'pump', marker: pumpMarker, label: 'Grab gas pump' });
        }
      }
      // Red trash bins beside the columns
      for (const [binX, binZ] of [[5.3, 2.2], [16.7, 11.8]] as const) {
        const bin = new THREE.Mesh(cylGeo, matHydrant);
        bin.scale.set(0.55, 0.95, 0.55);
        bin.position.set(binX, 0.68, binZ);
        bin.userData.solid = { halfW: 0.32, halfD: 0.32, walkThru: true };
        parent.add(bin);
        const binLid = new THREE.Mesh(cylGeo, matStationDark);
        binLid.scale.set(0.6, 0.12, 0.6);
        binLid.position.set(binX, 1.2, binZ);
        parent.add(binLid);
      }
      // Air & water machine on the east side
      const airBox = new THREE.Mesh(boxGeo, matStationBlue);
      airBox.scale.set(0.8, 1.5, 0.65);
      airBox.position.set(19.1, 0.96, 4.2);
      airBox.userData.solid = { halfW: 0.45, halfD: 0.38 };
      parent.add(airBox);
      const airTop = new THREE.Mesh(boxGeo, matWhiteLine);
      airTop.scale.set(0.9, 0.16, 0.75);
      airTop.position.set(19.1, 1.78, 4.2);
      parent.add(airTop);
      const airHose = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 10, Math.PI), matStationDark);
      airHose.position.set(19.1, 0.95, 4.58);
      parent.add(airHose);
      addShopSignBoard('AIR', '#1d4ed8', '#ffffff', '#93c5fd', 0.7, 0.45, 19.1, 1.62, 4.55);
      // Ice cooler box beside the store corner
      const iceBox = new THREE.Mesh(boxGeo, matWhiteLine);
      iceBox.scale.set(2.4, 1.1, 1.0);
      iceBox.position.set(2.7, 0.78, -6.4);
      iceBox.userData.solid = { halfW: 1.25, halfD: 0.55 };
      parent.add(iceBox);
      const iceLid = new THREE.Mesh(boxGeo, matStationBlue);
      iceLid.scale.set(2.5, 0.16, 1.08);
      iceLid.position.set(2.7, 1.4, -6.4);
      parent.add(iceLid);
      addShopSignBoard('ICE', '#0369a1', '#ffffff', '#7dd3fc', 1.5, 0.7, 2.7, 0.86, -5.88);
      // Oil & additive shelf in front of the store
      const rack = new THREE.Mesh(boxGeo, matStationDark);
      rack.scale.set(2.7, 1.5, 0.55);
      rack.position.set(15.6, 0.95, -7.4);
      rack.userData.solid = { halfW: 1.35, halfD: 0.32 };
      parent.add(rack);
      const oilCols = [16007006, 15680580, 16498468, 2450411, 2278750];
      oilCols.forEach((oc, oi) => {
        const oilMat = new THREE.MeshStandardMaterial({ color: oc, roughness: 0.75 });
        for (const shelfY of [1.18, 1.62]) {
          const can = new THREE.Mesh(cylGeo, oilMat);
          can.scale.set(0.2, 0.32, 0.2);
          can.position.set(14.55 + oi * 0.52, shelfY, -7.08);
          parent.add(can);
        }
      });
      // Stacked tires at the store corner
      for (let ti = 0; ti < 3; ti++) {
        const tire = new THREE.Mesh(cylGeo, matStationDark);
        tire.scale.set(1.05, 0.26, 1.05);
        tire.position.set(19.6, 0.42 + ti * 0.27, -6.2);
        parent.add(tire);
      }
      const tireSolid = new THREE.Mesh(boxGeo, matStationDark);
      tireSolid.scale.set(1.05, 0.8, 1.05);
      tireSolid.position.set(19.6, 0.62, -6.2);
      tireSolid.visible = false;
      tireSolid.userData.solid = { halfW: 0.56, halfD: 0.56, walkThru: true };
      parent.add(tireSolid);
      // Tall roadside price pylon with base
      const signBase = new THREE.Mesh(boxGeo, matStone);
      signBase.scale.set(1.7, 0.5, 1.7);
      signBase.position.set(21.5, 0.45, 19.5);
      parent.add(signBase);
      const signPost = new THREE.Mesh(cylGeo, matPole);
      signPost.scale.set(0.32, 7.8, 0.32);
      signPost.position.set(21.5, 3.9, 19.5);
      signPost.userData.solid = { halfW: 0.38, halfD: 0.38 };
      parent.add(signPost);
      addShopSignBoard('GAS\n24 HRS', '#b91c1c', '#fef08a', '#facc15', 3.4, 3.8, 21.5, 6.4, 19.5);
      addShopSignBoard('SELF\nSERVE', '#0f172a', '#ffffff', '#facc15', 2.8, 1.25, 21.5, 3.45, 19.5);
      // Rooftop details on the diner
      addRooftop(-11, -10, 5.35, 17, 11, 0.9);
      // Customer parking beside the diner
      const dinerLot = new THREE.Mesh(boxGeo, matAsphalt);
      dinerLot.scale.set(16, 0.1, 13);
      dinerLot.position.set(-11, 0.2, 10.5);
      parent.add(dinerLot);
      addParkingRows(-11, 15.4, [{ z: 7.9, facing: 1 }, { z: 13.3, facing: -1 }], h1);
      addStreetFurniture(parent, -19.5, 17.4, 0, false, true);
      addStreetFurniture(parent, -2.5, 17.4, 0, false, true);
      addTree(parent, -21.5, 4.5, 0.95, 6);
      addTree(parent, 21.8, 8.5, 0.95, 3);
      // Diner customer, store visitors and a couple of pigeons
      addStaticPerson(-9.6, 16.9, 0, 2);
      addStaticPerson(9.4, -6.4, 0.2, 3);
      addStaticPerson(12.4, -6.7, -0.25, 5);
      for (let pg = 0; pg < 2; pg++) addCityPigeon(-13.5 + pg * 1.6, 17.3 + (pg % 2) * 0.8, pg * 1.4 + 0.9);
      colliders.push({ minX: cx - 20, maxX: cx + 19, minZ: cz - 17, maxZ: cz - 4 });
    } else if (archetype === 4) {
      const shops = [
        {
          name: 'SUNRISE\nBAKERY',
          x: -13,
          z: -12,
          w: 16,
          d: 13,
          h: 8.5 + h1 * 4,
          mat: new THREE.MeshStandardMaterial({ color: 16708551, roughness: 0.88 }),
          signBg: '#b45309',
          signFg: '#fef9c3',
          signBorder: '#f59e0b',
          awn1: 16096779,
          awn2: 16708551,
          items: [14251782, 16498468, 16007006, 16639626],
          facingSouth: true,
        },
        {
          name: 'BEAN &\nBREW CAFE',
          x: 12,
          z: -12,
          w: 16,
          d: 13,
          h: 9.5 + h2 * 5,
          mat: matBrickBrown,
          signBg: '#14532d',
          signFg: '#dcfce7',
          signBorder: '#4ade80',
          awn1: 1409085,
          awn2: 16317180,
          items: [7877903, 2278750, 16436245, 16347926],
          facingSouth: true,
        },
        {
          name: 'PIXEL\nARCADE',
          x: -13,
          z: 11,
          w: 16,
          d: 12,
          h: 8 + h2 * 4,
          mat: new THREE.MeshStandardMaterial({ color: 3223169, roughness: 0.85 }),
          signBg: '#701a75',
          signFg: '#38bdf8',
          signBorder: '#f43f5e',
          awn1: 15485081,
          awn2: 440020,
          items: [3718648, 16007006, 11032055, 16436245],
          facingSouth: false,
        },
        {
          name: 'ACE\nHARDWARE',
          x: 12,
          z: 11,
          w: 16,
          d: 12,
          h: 9 + h1 * 4,
          mat: matBrickRed,
          signBg: '#991b1b',
          signFg: '#ffffff',
          signBorder: '#facc15',
          awn1: 14427686,
          awn2: 16436245,
          items: [16347926, 3900150, 16436245, 9741240],
          facingSouth: false,
        },
      ];
      shops.forEach((s, si) => {
        const extraFloors = Math.min(
          4,
          (blockHash(gx * 3 + si, gz * 5 + si, 701) > 0.45 ? 1 : 0) +
            heightBonus +
            (blockHash(gx + si * 7, gz + si * 3, 733) > 0.6 ? 1 : 0),
        );
        const bH = s.h + extraFloors * 3.6;
        const bldg = new THREE.Mesh(boxGeo, s.mat);
        bldg.scale.set(s.w, bH, s.d);
        bldg.position.set(s.x, bH / 2 + 0.15, s.z);
        parent.add(bldg);
        // Roof cornice and stone base band
        const cornice = new THREE.Mesh(boxGeo, matRoofTrim);
        cornice.scale.set(s.w + 0.5, 0.5, s.d + 0.5);
        cornice.position.set(s.x, bH + 0.15, s.z);
        parent.add(cornice);
        const baseTrim = new THREE.Mesh(boxGeo, matStone);
        baseTrim.scale.set(s.w + 0.25, 0.6, s.d + 0.25);
        baseTrim.position.set(s.x, 0.45, s.z);
        parent.add(baseTrim);
        const frontZ = s.facingSouth ? s.z + s.d / 2 + 0.25 : s.z - s.d / 2 - 0.25;
        addShopSignBoard(s.name, s.signBg, s.signFg, s.signBorder, s.w * 0.62, 1.85, s.x, 4.75, frontZ);
        addShopFrontDetails(s.x, s.z, s.w, s.d, s.facingSouth, s.awn1, s.awn2, s.items);
        // Small hanging sign that sticks out so you can read the shop down the street
        const hangSide = si % 2 === 0 ? 1 : -1;
        addShopSignBoard(
          s.name,
          s.signBg,
          s.signFg,
          s.signBorder,
          2.3,
          1.15,
          s.x + hangSide * (s.w / 2 - 1.0),
          5.75,
          frontZ + (s.facingSouth ? 1.15 : -1.15),
          Math.PI / 2,
        );
        // Framed lit and dark windows with flower boxes on upper floors and side walls
        addFacadeWindows(s.x, s.z, s.w, s.d, 6.3, bH, s.facingSouth, blockHash(gx + si, gz, 709));
        // A few shops get a sloped hip roof, the rest get rooftop clutter
        const roofPick = blockHash(gx + si * 5, gz + si * 7, 727);
        if (roofPick < 0.26) {
          const hip = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), s.mat);
          hip.scale.set((s.w + 0.6) / Math.SQRT2, 2.4, (s.d + 0.6) / Math.SQRT2);
          hip.rotation.y = Math.PI / 4;
          hip.position.set(s.x, bH + 0.4 + 1.2, s.z);
          parent.add(hip);
        } else {
          addRooftop(s.x, s.z, bH + 0.4, s.w, s.d, blockHash(gx + si * 2, gz + si, 719));
        }
        // Faded painted ghost sign on the side wall of the first shop
        if (si === 0) {
          const ghostLabels = ['SODA\n5\u00a2', 'OLD MILL\nFLOUR', 'CITY\nPRINT CO', 'FRESH\nBREAD', 'PAINT\n& TOOLS'];
          const ghost = ghostLabels[Math.floor(blockHash(gx, gz, 739) * ghostLabels.length)];
          const sideDir = s.x < 0 ? 1 : -1;
          addShopSignBoard(
            ghost,
            '#6b4f3a',
            '#e7d9c4',
            '#8a6a4f',
            4.6,
            2.3,
            s.x + sideDir * (s.w / 2 + 0.09),
            6.6 + heightBonus * 1.4,
            s.z,
            sideDir > 0 ? Math.PI / 2 : -Math.PI / 2,
          );
          addStaticPerson(
            s.x + s.w * 0.28,
            frontZ + (s.facingSouth ? 1.3 : -1.3),
            s.facingSouth ? 0 : Math.PI,
            Math.floor(blockHash(gx, gz, 761) * 7),
          );
        }
        colliders.push({
          minX: cx + s.x - s.w / 2 - 0.4,
          maxX: cx + s.x + s.w / 2 + 0.4,
          minZ: cz + s.z - s.d / 2 - 0.4,
          maxZ: cz + s.z + s.d / 2 + 0.4,
        });
      });
      const breadCart = new THREE.Mesh(boxGeo, matWood);
      breadCart.scale.set(2.4, 0.95, 1.2);
      breadCart.position.set(-13, 0.65, -2.5);
      breadCart.userData.solid = { halfW: 1.25, halfD: 0.65 };
      parent.add(breadCart);
      for (let b = -0.7; b <= 0.7; b += 0.45) {
        const loaf = new THREE.Mesh(
          boxGeo,
          new THREE.MeshStandardMaterial({ color: 14251782, roughness: 0.85 }),
        );
        loaf.scale.set(0.32, 0.22, 0.55);
        loaf.position.set(-13 + b, 1.22, -2.5);
        parent.add(loaf);
      }
      addPatioTableUmbrella(8.5, -2.2, 1483594);
      addPatioTableUmbrella(14.5, -2.2, 15357964);
      const toolRack = new THREE.Mesh(boxGeo, matHydrant);
      toolRack.scale.set(2.6, 1.1, 1);
      toolRack.position.set(12, 0.72, 2.8);
      toolRack.userData.solid = { halfW: 1.35, halfD: 0.55 };
      parent.add(toolRack);
      // Front parking bays with a clear driving aisle along the south sidewalk
      const frontLot = new THREE.Mesh(boxGeo, matAsphalt);
      frontLot.scale.set(34, 0.1, 7.4);
      frontLot.position.set(0, 0.2, 21.0);
      parent.add(frontLot);
      addParkingRows(0, 33.4, [{ z: 19.9, facing: 1 }], h2, 0.42);
      addStreetFurniture(parent, -18.2, 16.0, 0, false);
      addStreetFurniture(parent, 18.2, 16.0, 0, false);
    } else if (archetype === 5) {
      const shops = [
        {
          name: 'FRESH\nMARKET',
          x: -13,
          z: -12,
          w: 16,
          d: 13,
          h: 8.5 + h1 * 4,
          mat: new THREE.MeshStandardMaterial({ color: 14482663, roughness: 0.88 }),
          signBg: '#166534',
          signFg: '#fef08a',
          signBorder: '#4ade80',
          awn1: 1483594,
          awn2: 16777215,
          items: [15680580, 16347926, 2278750, 16436245],
          facingSouth: true,
        },
        {
          name: 'CHAPTER\nBOOKS',
          x: 12,
          z: -12,
          w: 16,
          d: 13,
          h: 10.5 + h2 * 5,
          mat: matBrickRed,
          signBg: '#1e3a8a',
          signFg: '#fef3c7',
          signBorder: '#60a5fa',
          awn1: 1920728,
          awn2: 16708551,
          items: [3900150, 15680580, 16096779, 1096065],
          facingSouth: true,
        },
        {
          name: 'CLASSIC\nBARBER',
          x: -13,
          z: 11,
          w: 16,
          d: 12,
          h: 8 + h2 * 3,
          mat: matStone,
          signBg: '#0f172a',
          signFg: '#f8fafc',
          signBorder: '#ef4444',
          awn1: 14427686,
          awn2: 2450411,
          items: [15680580, 16777215, 3900150, 16436245],
          facingSouth: false,
        },
        {
          name: 'VINYL &\nMUSIC',
          x: 12,
          z: 11,
          w: 16,
          d: 12,
          h: 9 + h1 * 4,
          mat: matBrickBrown,
          signBg: '#581c87',
          signFg: '#fde047',
          signBorder: '#e879f9',
          awn1: 9647082,
          awn2: 16436245,
          items: [11032055, 440020, 16007006, 16436245],
          facingSouth: false,
        },
      ];
      shops.forEach((s, si) => {
        const extraFloors = Math.min(
          4,
          (blockHash(gx * 3 + si, gz * 5 + si, 701) > 0.45 ? 1 : 0) +
            heightBonus +
            (blockHash(gx + si * 7, gz + si * 3, 733) > 0.6 ? 1 : 0),
        );
        const bH = s.h + extraFloors * 3.6;
        const bldg = new THREE.Mesh(boxGeo, s.mat);
        bldg.scale.set(s.w, bH, s.d);
        bldg.position.set(s.x, bH / 2 + 0.15, s.z);
        parent.add(bldg);
        // Roof cornice and stone base band
        const cornice = new THREE.Mesh(boxGeo, matRoofTrim);
        cornice.scale.set(s.w + 0.5, 0.5, s.d + 0.5);
        cornice.position.set(s.x, bH + 0.15, s.z);
        parent.add(cornice);
        const baseTrim = new THREE.Mesh(boxGeo, matStone);
        baseTrim.scale.set(s.w + 0.25, 0.6, s.d + 0.25);
        baseTrim.position.set(s.x, 0.45, s.z);
        parent.add(baseTrim);
        const frontZ = s.facingSouth ? s.z + s.d / 2 + 0.25 : s.z - s.d / 2 - 0.25;
        addShopSignBoard(s.name, s.signBg, s.signFg, s.signBorder, s.w * 0.62, 1.85, s.x, 4.75, frontZ);
        addShopFrontDetails(s.x, s.z, s.w, s.d, s.facingSouth, s.awn1, s.awn2, s.items);
        // Small hanging sign that sticks out so you can read the shop down the street
        const hangSide = si % 2 === 0 ? 1 : -1;
        addShopSignBoard(
          s.name,
          s.signBg,
          s.signFg,
          s.signBorder,
          2.3,
          1.15,
          s.x + hangSide * (s.w / 2 - 1.0),
          5.75,
          frontZ + (s.facingSouth ? 1.15 : -1.15),
          Math.PI / 2,
        );
        // Framed lit and dark windows with flower boxes on upper floors and side walls
        addFacadeWindows(s.x, s.z, s.w, s.d, 6.3, bH, s.facingSouth, blockHash(gx + si, gz, 709));
        // A few shops get a sloped hip roof, the rest get rooftop clutter
        const roofPick = blockHash(gx + si * 5, gz + si * 7, 727);
        if (roofPick < 0.26) {
          const hip = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), s.mat);
          hip.scale.set((s.w + 0.6) / Math.SQRT2, 2.4, (s.d + 0.6) / Math.SQRT2);
          hip.rotation.y = Math.PI / 4;
          hip.position.set(s.x, bH + 0.4 + 1.2, s.z);
          parent.add(hip);
        } else {
          addRooftop(s.x, s.z, bH + 0.4, s.w, s.d, blockHash(gx + si * 2, gz + si, 719));
        }
        // Faded painted ghost sign on the side wall of the first shop
        if (si === 0) {
          const ghostLabels = ['SODA\n5\u00a2', 'OLD MILL\nFLOUR', 'CITY\nPRINT CO', 'FRESH\nBREAD', 'PAINT\n& TOOLS'];
          const ghost = ghostLabels[Math.floor(blockHash(gx, gz, 739) * ghostLabels.length)];
          const sideDir = s.x < 0 ? 1 : -1;
          addShopSignBoard(
            ghost,
            '#6b4f3a',
            '#e7d9c4',
            '#8a6a4f',
            4.6,
            2.3,
            s.x + sideDir * (s.w / 2 + 0.09),
            6.6 + heightBonus * 1.4,
            s.z,
            sideDir > 0 ? Math.PI / 2 : -Math.PI / 2,
          );
          addStaticPerson(
            s.x + s.w * 0.28,
            frontZ + (s.facingSouth ? 1.3 : -1.3),
            s.facingSouth ? 0 : Math.PI,
            Math.floor(blockHash(gx, gz, 761) * 7),
          );
        }
        colliders.push({
          minX: cx + s.x - s.w / 2 - 0.4,
          maxX: cx + s.x + s.w / 2 + 0.4,
          minZ: cz + s.z - s.d / 2 - 0.4,
          maxZ: cz + s.z + s.d / 2 + 0.4,
        });
      });
      const crateColors = [14427686, 16347926, 1483594, 15381256];
      crateColors.forEach((col, idx) => {
        const crate = new THREE.Mesh(boxGeo, matWood);
        crate.scale.set(1.35, 0.75, 1.1);
        crate.position.set(-16.5 + idx * 1.65, 0.55, -3.2);
        crate.userData.solid = { halfW: 0.7, halfD: 0.58 };
        parent.add(crate);
        const produce = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }));
        produce.scale.set(1.15, 0.28, 0.9);
        produce.position.set(-16.5 + idx * 1.65, 1, -3.2);
        parent.add(produce);
      });
      const barberPoleColors = [15680580, 16777215, 2450411, 16777215, 15680580];
      barberPoleColors.forEach((col, idx) => {
        const ring = new THREE.Mesh(
          cylGeo,
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.2 }),
        );
        ring.scale.set(0.32, 0.34, 0.32);
        ring.position.set(-18.5, 1.1 + idx * 0.34, 4.2);
        parent.add(ring);
      });
      const bookCart = new THREE.Mesh(boxGeo, matWood);
      bookCart.scale.set(2.4, 0.95, 1.1);
      bookCart.position.set(12, 0.65, -3.2);
      bookCart.userData.solid = { halfW: 1.25, halfD: 0.6 };
      parent.add(bookCart);
      addPatioTableUmbrella(11.5, 2.2, 8141549);
      // Front parking bays with a clear driving aisle along the south sidewalk
      const frontLot = new THREE.Mesh(boxGeo, matAsphalt);
      frontLot.scale.set(34, 0.1, 7.4);
      frontLot.position.set(0, 0.2, 21.0);
      parent.add(frontLot);
      addParkingRows(0, 33.4, [{ z: 19.9, facing: 1 }], h2, 0.42);
      addStreetFurniture(parent, -18.2, 16.0, 0, false);
      addStreetFurniture(parent, 18.2, 16.0, 0, false);
    } else {
      // Archetype 6: public parking plaza with a corner cafe kiosk
      const lotPad = new THREE.Mesh(boxGeo, matAsphalt);
      lotPad.scale.set(44, 0.1, 36);
      lotPad.position.set(0, 0.2, 3);
      parent.add(lotPad);
      for (const bz2 of [-15, 21]) {
        const edge = new THREE.Mesh(boxGeo, matWhiteLine);
        edge.scale.set(43, 0.03, 0.18);
        edge.position.set(0, 0.265, bz2);
        parent.add(edge);
      }
      addParkingRows(0, 39, [{ z: -7.5, facing: -1 }, { z: -2, facing: 1 }, { z: 8.6, facing: -1 }], h1, 0.5);
      // Cafe kiosk at the north edge of the lot
      const kiosk = new THREE.Mesh(boxGeo, matBrickRed);
      kiosk.scale.set(11, 4.6, 7);
      kiosk.position.set(-11, 2.45, -21.5);
      parent.add(kiosk);
      const kioskTrim = new THREE.Mesh(boxGeo, matRoofTrim);
      kioskTrim.scale.set(11.6, 0.5, 7.6);
      kioskTrim.position.set(-11, 4.95, -21.5);
      parent.add(kioskTrim);
      addShopSignBoard('PARK & GO\nCAFE', '#78350f', '#fef3c7', '#f59e0b', 6.8, 1.7, -11, 3.9, -17.9);
      addShopFrontDetails(-11, -21.5, 11, 7, true, 1483594, 16777215, [16498468, 16007006, 2278750, 16436245]);
      addRooftop(-11, -21.5, 4.95, 11, 7, 0.55);
      colliders.push({ minX: cx - 17, maxX: cx - 5, minZ: cz - 25.5, maxZ: cz - 17.6 });
      // Blue P parking sign and pay station
      const pPole = new THREE.Mesh(cylGeo, matPole);
      pPole.scale.set(0.22, 5.2, 0.22);
      pPole.position.set(17, 2.75, 20.5);
      pPole.userData.solid = { halfW: 0.34, halfD: 0.34, walkThru: true };
      parent.add(pPole);
      addShopSignBoard('P', '#1d4ed8', '#ffffff', '#93c5fd', 1.9, 1.9, 17, 5.6, 20.5);
      const payStation = new THREE.Mesh(boxGeo, matStone);
      payStation.scale.set(0.9, 1.4, 0.6);
      payStation.position.set(17, 0.9, 17.4);
      payStation.userData.solid = { halfW: 0.5, halfD: 0.35 };
      parent.add(payStation);
      for (const [tx2, tz2, sc2, va2] of [
        [21, -20, 1.05, 5],
        [22, 22, 1.0, 6],
        [-22, 22, 1.08, 2],
        [6, -21, 0.95, 1],
      ] as const) {
        addTree(parent, tx2, tz2, sc2, va2);
      }
      addParkBench(parent, -21.5, -1, Math.PI / 2, true, 0.4);
      addStreetFurniture(parent, 20.5, 4, 0, true, true);
      addStreetFurniture(parent, -20.5, 12, 0, false, true);
      addStreetFurniture(parent, 0.5, 18.5, 0, false, true);
      addStaticPerson(-8.2, -17.2, 0, 1);
      addStaticPerson(17.3, 17.8, Math.PI, 5);
      for (let pg = 0; pg < 4; pg++) addCityPigeon(-14 + pg * 1.7, -16.4 + (pg % 2) * 1.1, pg * 1.9 + 0.3);
    }

    addAlleyProps(21.8, -20.8, 0.2);

    const shelter = new THREE.Group();
    shelter.position.set(-6, 0.2, LOT_HALF + 1.2);
    shelter.userData.solid = { halfW: 2.1, halfD: 0.9, walkThru: true };
    const shRoof = new THREE.Mesh(boxGeo, matNeonCyan);
    shRoof.scale.set(4.2, 0.22, 1.8);
    shRoof.position.set(0, 2.6, 0);
    shelter.add(shRoof);
    const shBack = new THREE.Mesh(boxGeo, matGlassLit);
    shBack.scale.set(4, 2.4, 0.14);
    shBack.position.set(0, 1.3, -0.75);
    shelter.add(shBack);
    parent.add(shelter);
    // Sidewalk benches face out to the street (south benches face south, north benches face north)
    addParkBench(parent, 5, 27.1, 0, true, 0.35);
    addParkBench(parent, -12, -27.1, Math.PI, true, 0.65);
    addCurbDetails();
    const folkBase = Math.floor(blockHash(gx, gz, 771) * 7);
    addStaticPerson(-5.5, 26.9, 0, folkBase);
    addStaticPerson(-7.6, 26.5, 0.4, (folkBase + 3) % 7);
    addStaticPerson(-12.4, -26.2, Math.PI, (folkBase + 5) % 7);

    const swEdge = LOT_HALF + 0.8;
    addStreetFurniture(parent, -swEdge, swEdge, 0, true, true);
    addStreetFurniture(parent, swEdge, -swEdge, Math.PI, false, true);
    addStreetFurniture(parent, swEdge, swEdge, Math.PI / 2, true, true);
    addStreetFurniture(parent, -swEdge, -swEdge, -Math.PI / 2, false, true);

    // Real driveways link every parking lot and the gas station to the street
    const addCityDriveway = (
      dir: 'N' | 'S' | 'E' | 'W',
      cross: number,
      padEdge: number,
      padTop: number,
      width = 6.4,
    ) => {
      const isZ = dir === 'N' || dir === 'S';
      const sign = dir === 'S' || dir === 'E' ? 1 : -1;
      const roadEdge = halfBlock - roadHalf;
      const lotStart = padEdge - sign * 0.05;
      const lotEnd = sign * (LOT_HALF + 0.05);
      const lotLen = Math.abs(lotEnd - lotStart);
      if (lotLen < 0.6) return;
      const lotMid = (lotStart + lotEnd) / 2;
      const strip = new THREE.Mesh(boxGeo, matAsphalt);
      strip.scale.set(isZ ? width : lotLen, 0.08, isZ ? lotLen : width);
      strip.position.set(isZ ? cross : lotMid, padTop - 0.028, isZ ? lotMid : cross);
      parent.add(strip);
      // White painted edge lines along the access lane
      for (const lside of [-1, 1]) {
        const line = new THREE.Mesh(boxGeo, matWhiteLine);
        line.scale.set(isZ ? 0.16 : lotLen - 0.3, 0.02, isZ ? lotLen - 0.3 : 0.16);
        const off = cross + lside * (width / 2 - 0.32);
        line.position.set(isZ ? off : lotMid, padTop + 0.028, isZ ? lotMid : off);
        parent.add(line);
      }
      // Apron across the sidewalk and curb cut
      const apronStart = sign * (LOT_HALF - 0.02);
      const apronEnd = sign * (roadEdge + 0.15);
      const apronLen = Math.abs(apronEnd - apronStart);
      const apronMid = (apronStart + apronEnd) / 2;
      const apron = new THREE.Mesh(boxGeo, matAsphalt);
      apron.scale.set(isZ ? width : apronLen, 0.08, isZ ? apronLen : width);
      apron.position.set(isZ ? cross : apronMid, 0.1, isZ ? apronMid : cross);
      parent.add(apron);
      // Short ramp down to the street surface
      const rampStart = roadEdge + 0.15;
      const rampLen = 1.8;
      const drop = 0.14 - 0.047;
      const angle = Math.atan2(drop, rampLen);
      const rampThick = 0.07;
      const rampMid = sign * (rampStart + rampLen / 2);
      const rampY = (0.14 + 0.047) / 2 - (rampThick / 2) * Math.cos(angle);
      const ramp = new THREE.Mesh(boxGeo, matAsphalt);
      const rampGeoLen = rampLen / Math.cos(angle);
      ramp.scale.set(isZ ? width : rampGeoLen, rampThick, isZ ? rampGeoLen : width);
      if (isZ) ramp.rotation.x = sign * angle;
      else ramp.rotation.z = -sign * angle;
      ramp.position.set(isZ ? cross : rampMid, rampY, isZ ? rampMid : cross);
      parent.add(ramp);
    };
    const cityRoads = {
      N: mask.hasWestEdge,
      S: bottomEwActive,
      E: rightNsActive,
      W: mask.hasNorthEdge,
    };
    const addLotEntrances = (
      list: readonly ['N' | 'S' | 'E' | 'W', number, number, number?][],
      maxCount = 2,
    ) => {
      let built = 0;
      for (const [dir, cross, padEdge, top] of list) {
        if (built >= maxCount) break;
        if (!cityRoads[dir]) continue;
        addCityDriveway(dir, cross, padEdge, top ?? 0.25);
        built++;
      }
    };
    if (archetype === 2) {
      // Hospital and bank parking lot: entrances off the south, east or west street
      addLotEntrances([
        ['S', 8.5, 19.8, 0.25],
        ['E', 18.8, 20, 0.25],
        ['W', 18.8, -3, 0.25],
      ]);
    } else if (archetype === 3) {
      // Gas station forecourt: drive in from the south, leave to the east, or use the west street
      addLotEntrances([
        ['S', 11, 13.8, 0.255],
        ['E', 10.5, 19.8, 0.255],
        ['W', 10.5, 2.2, 0.255],
      ]);
    } else if (archetype === 4 || archetype === 5) {
      // Shop front parking: south aisle entrance plus side entrances
      addLotEntrances([
        ['S', 0, 24.7, 0.25],
        ['E', 23.6, 17, 0.25],
        ['W', 23.6, -17, 0.25],
      ]);
    } else if (archetype === 6) {
      // Public parking plaza: entrances straight into its driving aisles
      addLotEntrances([
        ['S', 0, 21, 0.25],
        ['E', 3.3, 22, 0.25],
        ['W', 3.3, -22, 0.25],
        ['N', 0, -15, 0.25],
      ]);
    }

    // Traffic signals stand on every corner of an intersection where two city roads cross
    for (const { sx: csx, sz: csz } of signalCorners) {
      const spX = csx * (swEdge - 0.5);
      const spZ = csz * (swEdge - 0.5);
      const armY = 6.9;
      const sigPole = new THREE.Mesh(cylGeo, matPole);
      sigPole.scale.set(0.18, 7.4, 0.18);
      sigPole.position.set(spX, 3.7, spZ);
      sigPole.userData.solid = { halfW: 0.34, halfD: 0.34, walkThru: true };
      parent.add(sigPole);
      // Long mast arms reach out over the traffic lanes on both roads
      const sigArmX = new THREE.Mesh(boxGeo, matPole);
      sigArmX.scale.set(7.4, 0.15, 0.15);
      sigArmX.position.set(spX + csx * 3.7, armY, spZ);
      parent.add(sigArmX);
      const sigArmZ = new THREE.Mesh(boxGeo, matPole);
      sigArmZ.scale.set(0.15, 0.15, 7.4);
      sigArmZ.position.set(spX, armY, spZ + csz * 3.7);
      parent.add(sigArmZ);
      // Support brace from the pole top to each arm
      const strutX = new THREE.Mesh(cylGeo, matPole);
      strutX.scale.set(0.07, 2.3, 0.07);
      strutX.rotation.z = -csx * (Math.PI / 4);
      strutX.position.set(spX + csx * 0.8, armY - 0.8, spZ);
      parent.add(strutX);
      const strutZ = new THREE.Mesh(cylGeo, matPole);
      strutZ.scale.set(0.07, 2.3, 0.07);
      strutZ.rotation.x = csz * (Math.PI / 4);
      strutZ.position.set(spX, armY - 0.8, spZ + csz * 0.8);
      parent.add(strutZ);
      // Tall three-lens signal heads hanging over each road
      const headY = 6.0;
      const nsHeadX = spX + csx * 6.3;
      const ewHeadZ = spZ + csz * 6.0;
      const sigBoxNs = new THREE.Mesh(boxGeo, polBlack);
      sigBoxNs.scale.set(0.5, 1.75, 0.36);
      sigBoxNs.position.set(nsHeadX, headY, spZ);
      parent.add(sigBoxNs);
      const nsRed = new THREE.Mesh(boxGeo, matSignalRedOff);
      nsRed.scale.set(0.28, 0.3, 0.4);
      nsRed.position.set(nsHeadX, headY + 0.55, spZ);
      parent.add(nsRed);
      const nsAmber = new THREE.Mesh(boxGeo, matSignalAmberOff);
      nsAmber.scale.set(0.28, 0.3, 0.4);
      nsAmber.position.set(nsHeadX, headY, spZ);
      parent.add(nsAmber);
      const nsGreen = new THREE.Mesh(boxGeo, matSignalGreenOn);
      nsGreen.scale.set(0.28, 0.3, 0.4);
      nsGreen.position.set(nsHeadX, headY - 0.55, spZ);
      parent.add(nsGreen);
      const sigBoxEw = new THREE.Mesh(boxGeo, polBlack);
      sigBoxEw.scale.set(0.36, 1.75, 0.5);
      sigBoxEw.position.set(spX, headY, ewHeadZ);
      parent.add(sigBoxEw);
      const ewRed = new THREE.Mesh(boxGeo, matSignalRedOn);
      ewRed.scale.set(0.4, 0.3, 0.28);
      ewRed.position.set(spX, headY + 0.55, ewHeadZ);
      parent.add(ewRed);
      const ewAmber = new THREE.Mesh(boxGeo, matSignalAmberOff);
      ewAmber.scale.set(0.4, 0.3, 0.28);
      ewAmber.position.set(spX, headY, ewHeadZ);
      parent.add(ewAmber);
      const ewGreen = new THREE.Mesh(boxGeo, matSignalGreenOff);
      ewGreen.scale.set(0.4, 0.3, 0.28);
      ewGreen.position.set(spX, headY - 0.55, ewHeadZ);
      parent.add(ewGreen);
      citySignalMeshes.push({ nsRed, nsAmber, nsGreen, ewRed, ewAmber, ewGreen });
    }
  }

  // ---- Build Chunk ----
  const key = `${gx},${gz}`;
  const group = new THREE.Group();
  const cx = gx * BLOCK_SIZE;
  const cz = gz * BLOCK_SIZE;
  group.position.set(cx, 0, cz);
  const borderGz = getCityBorderGz(gx);
  const isSuburbBorder = biome === 'suburbs' && gz === borderGz + 1;
  const isCityBorder = biome === 'city' && gz === borderGz;
  const colliders: ColliderBox[] = [];
  const mask = getCellRoadMask(gx, gz);
  const halfBlock = BLOCK_SIZE / 2;
  const roadHalf = ROAD_WIDTH / 2;
  const straightLen = BLOCK_SIZE - ROAD_WIDTH - 3.6;

  const groundLotMat = biome === 'suburbs' ? matGrass : matCityPlaza;
  const baseGround = new THREE.Mesh(boxGeo, groundLotMat);
  baseGround.scale.set(BLOCK_SIZE, 0.16, BLOCK_SIZE);
  baseGround.position.set(0, -0.08, 0);
  group.add(baseGround);

  const addAsphaltSegment = (x: number, z: number, w: number, d: number) => {
    const road = new THREE.Mesh(boxGeo, matAsphalt);
    road.scale.set(w, 0.08, d);
    road.position.set(x, 0, z);
    group.add(road);
  };

  const swInner = roadHalf;
  const swOuter = roadHalf + SIDEWALK_WIDTH;
  const swMid = (swInner + swOuter) / 2;
  const rightNsActive = getEdgePresence(gx + 1, gz, 'ns');
  const bottomEwActive = getEdgePresence(gx, gz + 1, 'ew');
  const topNodeMask = mask;
  const rightNodeMask = getCellRoadMask(gx + 1, gz);
  const bottomNodeMask = getCellRoadMask(gx, gz + 1);
  const bottomRightNodeMask = getCellRoadMask(gx + 1, gz + 1);

  const addSidewalkWithCurb = (
    swX: number,
    swZ: number,
    swW: number,
    swD: number,
    curbX: number,
    curbZ: number,
    curbW: number,
    curbD: number,
  ) => {
    const swMesh = new THREE.Mesh(boxGeo, matSidewalk);
    swMesh.scale.set(swW, 0.16, swD);
    swMesh.position.set(swX, 0.04, swZ);
    group.add(swMesh);
    const curbMesh = new THREE.Mesh(boxGeo, matCurb);
    curbMesh.scale.set(curbW, 0.165, curbD);
    curbMesh.position.set(curbX, 0.042, curbZ);
    group.add(curbMesh);
  };

  const createHorizontalArcGeo = (
    innerR: number,
    outerR: number,
    startAngle: number,
    endAngle: number,
    height: number,
    curveSegments: number,
  ) => {
    const shape = new THREE.Shape();
    if (innerR > 0.001) {
      shape.moveTo(Math.cos(startAngle) * outerR, Math.sin(startAngle) * outerR);
      shape.absarc(0, 0, outerR, startAngle, endAngle, false);
      shape.lineTo(Math.cos(endAngle) * innerR, Math.sin(endAngle) * innerR);
      shape.absarc(0, 0, innerR, endAngle, startAngle, true);
      shape.closePath();
    } else {
      shape.moveTo(0, 0);
      shape.lineTo(Math.cos(startAngle) * outerR, Math.sin(startAngle) * outerR);
      shape.absarc(0, 0, outerR, startAngle, endAngle, false);
      shape.closePath();
    }
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments,
    });
    // Maps local (x, y, z in [0, height]) -> world (x, -z, y) so shape (x, y) lies on XZ and top sits at y = 0
    geo.rotateX(Math.PI / 2);
    return geo;
  };

  const getCulDeSacArmAngle = (nMask: typeof mask) => {
    if (nMask.nodeE) return 0;
    if (nMask.nodeS) return Math.PI / 2;
    if (nMask.nodeW) return Math.PI;
    return -Math.PI / 2;
  };

  const getCurveStartAngle = (signX: number, signZ: number) => {
    // Matches the outer quadrant where (wx - pivotX) * signX <= 0 and (wz - pivotZ) * signZ <= 0
    if (signX === 1 && signZ === 1) return Math.PI;
    if (signX === -1 && signZ === 1) return -Math.PI / 2;
    if (signX === 1 && signZ === -1) return Math.PI / 2;
    return 0;
  };

  const isNodePerpCurve = (nMask: typeof mask) =>
    nMask.armCount === 2 &&
    ((nMask.nodeN && nMask.nodeE) ||
      (nMask.nodeN && nMask.nodeW) ||
      (nMask.nodeS && nMask.nodeE) ||
      (nMask.nodeS && nMask.nodeW));

  const CURVE_CENTER_R = roadHalf + 4.5; // 11.5
  const CURVE_INNER_R = CURVE_CENTER_R - roadHalf; // 4.5
  const CURVE_OUTER_R = CURVE_CENTER_R + roadHalf; // 18.5

  const renderNodeSidewalkEnclosure = (nodeX: number, nodeZ: number, nMask: typeof mask) => {
    if (nMask.armCount === 0) return;
    if (nMask.armCount === 1) {
      const culOuterR = 12.2 + SIDEWALK_WIDTH;
      const armAngle = getCulDeSacArmAngle(nMask);
      const gapHalf = Math.asin(Math.min(0.95, roadHalf / 12.2));
      const arcStart = armAngle + gapHalf;
      const arcEnd = armAngle + Math.PI * 2 - gapHalf;
      const culSidewalk = new THREE.Mesh(
        createHorizontalArcGeo(12.2, culOuterR, arcStart, arcEnd, 0.16, 32),
        matSidewalk,
      );
      culSidewalk.position.set(nodeX, 0.12, nodeZ);
      group.add(culSidewalk);
      const culCurbRing = new THREE.Mesh(
        createHorizontalArcGeo(12.14, 12.38, arcStart, arcEnd, 0.165, 32),
        matCurb,
      );
      culCurbRing.position.set(nodeX, 0.1245, nodeZ);
      group.add(culCurbRing);
      return;
    }

    if (isNodePerpCurve(nMask)) {
      const curveSignX = nMask.nodeE ? 1 : -1;
      const curveSignZ = nMask.nodeS ? 1 : -1;
      const curvePivotX = nodeX + curveSignX * CURVE_CENTER_R;
      const curvePivotZ = nodeZ + curveSignZ * CURVE_CENTER_R;
      const arcStart = getCurveStartAngle(curveSignX, curveSignZ);
      const arcEnd = arcStart + Math.PI / 2;

      // Outer curved sidewalk & curb flush with the outer road edge (R = 18.5)
      const outerSidewalk = new THREE.Mesh(
        createHorizontalArcGeo(CURVE_OUTER_R, CURVE_OUTER_R + SIDEWALK_WIDTH, arcStart, arcEnd, 0.16, 28),
        matSidewalk,
      );
      outerSidewalk.position.set(curvePivotX, 0.12, curvePivotZ);
      group.add(outerSidewalk);
      const outerCurb = new THREE.Mesh(
        createHorizontalArcGeo(CURVE_OUTER_R - 0.06, CURVE_OUTER_R + 0.18, arcStart, arcEnd, 0.165, 28),
        matCurb,
      );
      outerCurb.position.set(curvePivotX, 0.1245, curvePivotZ);
      group.add(outerCurb);

      // Inner curved sidewalk & curb flush with the inner road edge (R = 4.5)
      const innerSwStart = Math.max(0.4, CURVE_INNER_R - SIDEWALK_WIDTH);
      const innerSidewalk = new THREE.Mesh(
        createHorizontalArcGeo(innerSwStart, CURVE_INNER_R, arcStart, arcEnd, 0.16, 24),
        matSidewalk,
      );
      innerSidewalk.position.set(curvePivotX, 0.12, curvePivotZ);
      group.add(innerSidewalk);
      const innerCurb = new THREE.Mesh(
        createHorizontalArcGeo(CURVE_INNER_R - 0.18, CURVE_INNER_R + 0.06, arcStart, arcEnd, 0.165, 24),
        matCurb,
      );
      innerCurb.position.set(curvePivotX, 0.1245, curvePivotZ);
      group.add(innerCurb);
      return;
    }

    const fullCapLen = ROAD_WIDTH + SIDEWALK_WIDTH * 2;
    const weTrimTop = !nMask.nodeN ? SIDEWALK_WIDTH : 0;
    const weTrimBot = !nMask.nodeS ? SIDEWALK_WIDTH : 0;
    const weCapLen = Math.max(0.5, fullCapLen - weTrimTop - weTrimBot);
    const weCapCenterZ = nodeZ + (weTrimTop - weTrimBot) / 2;

    if (!nMask.nodeN) {
      addSidewalkWithCurb(
        nodeX,
        nodeZ - swMid,
        fullCapLen,
        SIDEWALK_WIDTH,
        nodeX,
        nodeZ - swInner - 0.12,
        ROAD_WIDTH + 0.48,
        0.24,
      );
    }
    if (!nMask.nodeS) {
      addSidewalkWithCurb(
        nodeX,
        nodeZ + swMid,
        fullCapLen,
        SIDEWALK_WIDTH,
        nodeX,
        nodeZ + swInner + 0.12,
        ROAD_WIDTH + 0.48,
        0.24,
      );
    }
    if (!nMask.nodeW) {
      addSidewalkWithCurb(
        nodeX - swMid,
        weCapCenterZ,
        SIDEWALK_WIDTH,
        weCapLen,
        nodeX - swInner - 0.12,
        nodeZ,
        0.24,
        ROAD_WIDTH,
      );
    }
    if (!nMask.nodeE) {
      addSidewalkWithCurb(
        nodeX + swMid,
        weCapCenterZ,
        SIDEWALK_WIDTH,
        weCapLen,
        nodeX + swInner + 0.12,
        nodeZ,
        0.24,
        ROAD_WIDTH,
      );
    }
  };

  renderNodeSidewalkEnclosure(-halfBlock, -halfBlock, topNodeMask);

  if (mask.armCount > 0) {
    if (mask.armCount === 1) {
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.2, 0.08, 32), matAsphalt);
      bulb.position.set(-halfBlock, 0, -halfBlock);
      group.add(bulb);
      const armAngle = getCulDeSacArmAngle(mask);
      const gapHalf = Math.asin(Math.min(0.95, roadHalf / 12.2));
      const culRing = new THREE.Mesh(
        createHorizontalArcGeo(11.6, 12.08, armAngle + gapHalf, armAngle + Math.PI * 2 - gapHalf, 0.015, 32),
        matWhiteLine,
      );
      culRing.position.set(-halfBlock, 0.056, -halfBlock);
      group.add(culRing);
      const culIsland = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.16, 16), matSidewalk);
      culIsland.position.set(-halfBlock, 0.04, -halfBlock);
      group.add(culIsland);
      addTree(group, -halfBlock, -halfBlock, 0.9, Math.abs(gx + gz));
    } else if (isNodePerpCurve(mask)) {
      const curveSignX = mask.nodeE ? 1 : -1;
      const curveSignZ = mask.nodeS ? 1 : -1;
      const curvePivotX = -halfBlock + curveSignX * CURVE_CENTER_R;
      const curvePivotZ = -halfBlock + curveSignZ * CURVE_CENTER_R;
      const arcStart = getCurveStartAngle(curveSignX, curveSignZ);
      const arcEnd = arcStart + Math.PI / 2;
      // Hollow asphalt sweep matching the exact road width (4.5..18.5)
      const sweepPad = new THREE.Mesh(
        createHorizontalArcGeo(CURVE_INNER_R, CURVE_OUTER_R, arcStart, arcEnd, 0.08, 28),
        matAsphalt,
      );
      sweepPad.position.set(curvePivotX, 0.04, curvePivotZ);
      group.add(sweepPad);
      // Matching double yellow centerline ribbon arcs (same width 0.14 & ±0.22 offset as straight roads)
      for (const rOff of [-0.22, 0.22]) {
        const yArc = new THREE.Mesh(
          createHorizontalArcGeo(
            CURVE_CENTER_R + rOff - 0.07,
            CURVE_CENTER_R + rOff + 0.07,
            arcStart,
            arcEnd,
            0.02,
            28,
          ),
          matYellowLine,
        );
        yArc.position.set(curvePivotX, 0.056, curvePivotZ);
        group.add(yArc);
      }
    } else {
      addAsphaltSegment(-halfBlock, -halfBlock, ROAD_WIDTH, ROAD_WIDTH);
    }
  }

  const getLineTrim = (nMask: typeof mask) => {
    if (isNodePerpCurve(nMask)) return CURVE_CENTER_R;
    if (nMask.armCount === 1) return 12.2;
    if (nMask.armCount >= 3) return roadHalf + 2.8;
    return 0;
  };
  const getSidewalkTrim = (nMask: typeof mask) =>
    isNodePerpCurve(nMask) ? CURVE_CENTER_R : nMask.armCount > 0 ? swOuter : 0;

  if (mask.hasNorthEdge) {
    const nsSegZ0 = -halfBlock + (isNodePerpCurve(topNodeMask) ? CURVE_CENTER_R : roadHalf);
    const nsSegZ1 = halfBlock - (isNodePerpCurve(bottomNodeMask) ? CURVE_CENTER_R : roadHalf);
    if (nsSegZ1 > nsSegZ0 + 0.1) {
      addAsphaltSegment(-halfBlock, (nsSegZ0 + nsSegZ1) / 2, ROAD_WIDTH, nsSegZ1 - nsSegZ0);
    }
    const yZ0 = -halfBlock + getLineTrim(topNodeMask);
    const yZ1 = halfBlock - getLineTrim(bottomNodeMask);
    const lineLen = yZ1 - yZ0;
    if (lineLen > 0.5) {
      const lineCenterZ = (yZ0 + yZ1) / 2;
      for (const offset of [-0.22, 0.22]) {
        const yLineZ = new THREE.Mesh(boxGeo, matYellowLine);
        yLineZ.scale.set(0.14, 0.02, lineLen);
        yLineZ.position.set(-halfBlock + offset, 0.046, lineCenterZ);
        group.add(yLineZ);
      }
    }
  } else {
    const topClear = topNodeMask.armCount === 1 ? 15.4 : isNodePerpCurve(topNodeMask) ? CURVE_CENTER_R : topNodeMask.armCount >= 2 ? swOuter : 0;
    const botClear = bottomNodeMask.armCount === 1 ? 15.4 : isNodePerpCurve(bottomNodeMask) ? CURVE_CENTER_R : bottomNodeMask.armCount >= 2 ? swOuter : 0;
    const fillZ0 = -halfBlock + topClear;
    const fillZ1 = halfBlock - botClear;
    const fillLenZ = fillZ1 - fillZ0;
    if (fillLenZ > 0.4) {
      const greenFillZ = new THREE.Mesh(boxGeo, groundLotMat);
      greenFillZ.scale.set(ROAD_WIDTH + SIDEWALK_WIDTH * 2, 0.16, fillLenZ);
      greenFillZ.position.set(-halfBlock, -0.08, (fillZ0 + fillZ1) / 2);
      group.add(greenFillZ);
    }
  }

  if (mask.hasWestEdge) {
    const ewSegX0 = -halfBlock + (isNodePerpCurve(topNodeMask) ? CURVE_CENTER_R : roadHalf);
    const ewSegX1 = halfBlock - (isNodePerpCurve(rightNodeMask) ? CURVE_CENTER_R : roadHalf);
    if (ewSegX1 > ewSegX0 + 0.1) {
      addAsphaltSegment((ewSegX0 + ewSegX1) / 2, -halfBlock, ewSegX1 - ewSegX0, ROAD_WIDTH);
    }
    const yX0 = -halfBlock + getLineTrim(topNodeMask);
    const yX1 = halfBlock - getLineTrim(rightNodeMask);
    const lineLen = yX1 - yX0;
    if (lineLen > 0.5) {
      const lineCenterX = (yX0 + yX1) / 2;
      for (const offset of [-0.22, 0.22]) {
        const yLineX = new THREE.Mesh(boxGeo, matYellowLine);
        yLineX.scale.set(lineLen, 0.02, 0.14);
        yLineX.position.set(lineCenterX, 0.046, -halfBlock + offset);
        group.add(yLineX);
      }
    }
  } else {
    const leftClear = topNodeMask.armCount === 1 ? 15.4 : isNodePerpCurve(topNodeMask) ? CURVE_CENTER_R : topNodeMask.armCount >= 2 ? swOuter : 0;
    const rightClear = rightNodeMask.armCount === 1 ? 15.4 : isNodePerpCurve(rightNodeMask) ? CURVE_CENTER_R : rightNodeMask.armCount >= 2 ? swOuter : 0;
    const fillX0 = -halfBlock + leftClear;
    const fillX1 = halfBlock - rightClear;
    const fillLenX = fillX1 - fillX0;
    if (fillLenX > 0.4) {
      const greenFillX = new THREE.Mesh(boxGeo, groundLotMat);
      greenFillX.scale.set(fillLenX, 0.16, ROAD_WIDTH + SIDEWALK_WIDTH * 2);
      greenFillX.position.set((fillX0 + fillX1) / 2, -0.08, -halfBlock);
      group.add(greenFillX);
    }
  }

  if (mask.hasNorthEdge) {
    const zStart = mask.hasWestEdge || topNodeMask.armCount > 0 ? -halfBlock + getSidewalkTrim(topNodeMask) : -halfBlock;
    const zEnd = bottomEwActive || bottomNodeMask.armCount > 0 ? halfBlock - getSidewalkTrim(bottomNodeMask) : halfBlock;
    const len = Math.max(0.5, zEnd - zStart);
    const midZ = (zStart + zEnd) / 2;
    addSidewalkWithCurb(-halfBlock + swMid, midZ, SIDEWALK_WIDTH, len, -halfBlock + swInner + 0.12, midZ, 0.24, len);
  }
  if (rightNsActive) {
    const zStart = mask.hasWestEdge || rightNodeMask.armCount > 0 ? -halfBlock + getSidewalkTrim(rightNodeMask) : -halfBlock;
    const zEnd = bottomEwActive || bottomRightNodeMask.armCount > 0 ? halfBlock - getSidewalkTrim(bottomRightNodeMask) : halfBlock;
    const len = Math.max(0.5, zEnd - zStart);
    const midZ = (zStart + zEnd) / 2;
    addSidewalkWithCurb(halfBlock - swMid, midZ, SIDEWALK_WIDTH, len, halfBlock - swInner - 0.12, midZ, 0.24, len);
  }
  if (mask.hasWestEdge) {
    const xStart = mask.hasNorthEdge || topNodeMask.armCount > 0 ? -halfBlock + getSidewalkTrim(topNodeMask) : -halfBlock;
    const xEnd = rightNsActive || rightNodeMask.armCount > 0 ? halfBlock - getSidewalkTrim(rightNodeMask) : halfBlock;
    const len = Math.max(0.5, xEnd - xStart);
    const midX = (xStart + xEnd) / 2;
    addSidewalkWithCurb(midX, -halfBlock + swMid, len, SIDEWALK_WIDTH, midX, -halfBlock + swInner + 0.12, len, 0.24);
  }
  if (bottomEwActive) {
    const xStart = mask.hasNorthEdge || bottomNodeMask.armCount > 0 ? -halfBlock + getSidewalkTrim(bottomNodeMask) : -halfBlock;
    const xEnd = rightNsActive || bottomRightNodeMask.armCount > 0 ? halfBlock - getSidewalkTrim(bottomRightNodeMask) : halfBlock;
    const len = Math.max(0.5, xEnd - xStart);
    const midX = (xStart + xEnd) / 2;
    addSidewalkWithCurb(midX, halfBlock - swMid, len, SIDEWALK_WIDTH, midX, halfBlock - swInner - 0.12, len, 0.24);
  }

  const cornerConfigs: readonly [boolean, boolean, typeof mask, number, number, number, number][] = [
    [mask.hasNorthEdge, mask.hasWestEdge, topNodeMask, -halfBlock + swMid, -halfBlock + swMid, -1, -1],
    [rightNsActive, mask.hasWestEdge, rightNodeMask, halfBlock - swMid, -halfBlock + swMid, 1, -1],
    [mask.hasNorthEdge, bottomEwActive, bottomNodeMask, -halfBlock + swMid, halfBlock - swMid, -1, 1],
    [rightNsActive, bottomEwActive, bottomRightNodeMask, halfBlock - swMid, halfBlock - swMid, 1, 1],
  ];
  for (const [nsAct, ewAct, cNodeMask, px, pz, sx, sz] of cornerConfigs) {
    const coveredByNodeCap =
      isNodePerpCurve(cNodeMask) ||
      (cNodeMask.armCount > 0 &&
        ((sx === -1 && !cNodeMask.nodeE) ||
          (sx === 1 && !cNodeMask.nodeW) ||
          (sz === -1 && !cNodeMask.nodeS) ||
          (sz === 1 && !cNodeMask.nodeN)));
    if ((nsAct || ewAct) && !coveredByNodeCap) {
      const pad = new THREE.Mesh(boxGeo, matSidewalk);
      pad.scale.set(SIDEWALK_WIDTH, 0.16, SIDEWALK_WIDTH);
      pad.position.set(px, 0.04, pz);
      group.add(pad);
      if (nsAct) {
        const cNs = new THREE.Mesh(boxGeo, matCurb);
        cNs.scale.set(0.24, 0.165, SIDEWALK_WIDTH);
        cNs.position.set(px + sx * (SIDEWALK_WIDTH / 2 - 0.12), 0.042, pz);
        group.add(cNs);
      }
      if (ewAct) {
        const cEw = new THREE.Mesh(boxGeo, matCurb);
        cEw.scale.set(SIDEWALK_WIDTH - (nsAct ? 0.24 : 0), 0.165, 0.24);
        cEw.position.set(px - (nsAct ? sx * 0.12 : 0), 0.042, pz + sz * (SIDEWALK_WIDTH / 2 - 0.12));
        group.add(cEw);
      }
    }
  }

  const cwDist = roadHalf + 1.4;
  if (mask.armCount >= 3) {
    for (let s = -4.5; s <= 4.5; s += 1.5) {
      if (mask.nodeS) {
        const cw1 = new THREE.Mesh(boxGeo, matWhiteLine);
        cw1.scale.set(0.75, 0.02, 2.2);
        cw1.position.set(-halfBlock + s, 0.045, -halfBlock + cwDist);
        group.add(cw1);
      }
      if (mask.nodeN) {
        const cw2 = new THREE.Mesh(boxGeo, matWhiteLine);
        cw2.scale.set(0.75, 0.02, 2.2);
        cw2.position.set(-halfBlock + s, 0.045, -halfBlock - cwDist);
        group.add(cw2);
      }
      if (mask.nodeE) {
        const cw3 = new THREE.Mesh(boxGeo, matWhiteLine);
        cw3.scale.set(2.2, 0.02, 0.75);
        cw3.position.set(-halfBlock + cwDist, 0.045, -halfBlock + s);
        group.add(cw3);
      }
      if (mask.nodeW) {
        const cw4 = new THREE.Mesh(boxGeo, matWhiteLine);
        cw4.scale.set(2.2, 0.02, 0.75);
        cw4.position.set(-halfBlock - cwDist, 0.045, -halfBlock + s);
        group.add(cw4);
      }
    }
  }

  if (biome === 'city' && !isCityBorder) {
    // City roads: zebra crossings on each road edge, lane arrows and manhole covers
    const zebra = (x: number, z: number, alongZ: boolean) => {
      const bar = new THREE.Mesh(boxGeo, matWhiteLine);
      bar.scale.set(alongZ ? 0.55 : 2.6, 0.02, alongZ ? 2.6 : 0.55);
      bar.position.set(x, 0.052, z);
      group.add(bar);
    };
    // Clean straight arrow: long shaft plus a neat two-bar chevron head at the tip
    const laneArrow = (x: number, z: number, dirX: number, dirZ: number) => {
      const perpX = -dirZ;
      const perpZ = dirX;
      const shaft = new THREE.Mesh(boxGeo, matWhiteLine);
      shaft.scale.set(0.27, 0.02, 2.3);
      shaft.position.set(x - dirX * 0.05, 0.05, z - dirZ * 0.05);
      shaft.rotation.y = Math.atan2(dirX, dirZ);
      group.add(shaft);
      const tipX = x + dirX * 1.55;
      const tipZ = z + dirZ * 1.55;
      for (const side of [-1, 1]) {
        const head = new THREE.Mesh(boxGeo, matWhiteLine);
        head.scale.set(0.27, 0.02, 1.2);
        head.position.set(
          tipX - dirX * 0.38 + perpX * side * 0.35,
          0.058,
          tipZ - dirZ * 0.38 + perpZ * side * 0.35,
        );
        head.rotation.y = Math.atan2(
          -dirX * 0.74 + perpX * side * 0.67,
          -dirZ * 0.74 + perpZ * side * 0.67,
        );
        group.add(head);
      }
    };
    // Arrows sit in the right-hand lane and point the way that lane's traffic drives
    if (mask.hasNorthEdge) {
      for (let s = -5.2; s <= 5.2; s += 1.3) zebra(-halfBlock + s, 13, true);
      laneArrow(-halfBlock + 3.4, -4, 0, -1);
    }
    if (rightNsActive) {
      for (let s = -5.2; s <= 5.2; s += 1.3) zebra(halfBlock + s, -13, true);
      laneArrow(halfBlock + 3.4, 5, 0, -1);
    }
    if (mask.hasWestEdge) {
      for (let s = -5.2; s <= 5.2; s += 1.3) zebra(-13, -halfBlock + s, false);
      laneArrow(4, -halfBlock + 3.4, 1, 0);
    }
    if (bottomEwActive) {
      for (let s = -5.2; s <= 5.2; s += 1.3) zebra(13, halfBlock + s, false);
      laneArrow(-5, halfBlock - 3.4, -1, 0);
    }
  }

  if (biome === 'suburbs') {
    const grassLot = new THREE.Mesh(boxGeo, matGrass);
    grassLot.scale.set(LOT_HALF * 2, 0.16, LOT_HALF * 2);
    grassLot.position.set(0, -0.08, 0);
    group.add(grassLot);

    const hasNorthRoad = mask.hasWestEdge;
    const hasSouthRoad = bottomEwActive;
    const hasWestRoad = mask.hasNorthEdge;
    const hasEastRoad = rightNsActive;

    const qLots = [
      hasSouthRoad
        ? { lx: -13.5, lz: 13.5, rot: 0, hasRoadAccess: true }
        : hasWestRoad
          ? { lx: -13.5, lz: 13.5, rot: -Math.PI / 2, hasRoadAccess: true }
          : { lx: -13.5, lz: 13.5, rot: 0, hasRoadAccess: false },
      hasSouthRoad
        ? { lx: 13.5, lz: 13.5, rot: 0, hasRoadAccess: true }
        : hasEastRoad
          ? { lx: 13.5, lz: 13.5, rot: Math.PI / 2, hasRoadAccess: true }
          : { lx: 13.5, lz: 13.5, rot: 0, hasRoadAccess: false },
      hasNorthRoad
        ? { lx: -13.5, lz: -13.5, rot: Math.PI, hasRoadAccess: true }
        : hasWestRoad
          ? { lx: -13.5, lz: -13.5, rot: -Math.PI / 2, hasRoadAccess: true }
          : { lx: -13.5, lz: -13.5, rot: Math.PI, hasRoadAccess: false },
      hasNorthRoad
        ? { lx: 13.5, lz: -13.5, rot: Math.PI, hasRoadAccess: true }
        : hasEastRoad
          ? { lx: 13.5, lz: -13.5, rot: Math.PI / 2, hasRoadAccess: true }
          : { lx: 13.5, lz: -13.5, rot: Math.PI, hasRoadAccess: false },
    ];

    qLots.forEach(({ lx, lz, rot, hasRoadAccess }, idx) => {
      const seed = blockHash(gx, gz, idx + 1);
      const houseVariant = Math.floor(blockHash(gx, gz, idx + 17) * 4) + idx;
      if (hasRoadAccess) {
        buildSuburbanHouse(group, colliders, cx + lx, cz + lz, lx, lz, rot, seed, houseVariant);
        const tx1 = lx + (lx < 0 ? -8.4 : 8.4);
        const tz1 = lz + (lz < 0 ? 5.2 : -5.2);
        if (Math.abs(tx1) < LOT_HALF - 2.2 && Math.abs(tz1) < LOT_HALF - 2.2) {
          addTree(group, tx1, tz1, 0.92 + seed * 0.35, idx + Math.abs(gx));
        }
        addGrassTuft(group, lx * 0.35, lz * 0.95);
        addGrassTuft(group, lx * 1.45, lz * 0.42);
      } else {
        fillSuburbanGreenSpace(group, colliders, cx, cz, lx, lz, seed, houseVariant);
      }
    });

    if (!mask.hasNorthEdge) {
      const corridorSeed = blockHash(gx, gz, 71);
      addSuburbanPond(group, -halfBlock, -11, 3.8, 4.2);
      addParkBench(group, -halfBlock + 5.6, -11, -Math.PI / 2);
      addSuburbanPlayground(group, -halfBlock, 10, corridorSeed);
      addBushCluster(group, -halfBlock - 5.5, 3, corridorSeed);
      addBushCluster(group, -halfBlock + 5.5, -2, 1 - corridorSeed);
      addTree(group, -halfBlock - 6, -19, 1.12, Math.abs(gx) + 1);
      addTree(group, -halfBlock + 6, 19, 1.08, Math.abs(gz) + 2);
      addTree(group, -halfBlock - 5.8, 19, 1.02, Math.abs(gx + gz));
      addGrassTuft(group, -halfBlock + 4.5, 2.5);
      addGrassTuft(group, -halfBlock - 4.2, -4.5);
    }

    if (!mask.hasWestEdge) {
      const corridorSeed = blockHash(gx, gz, 83);
      addTree(group, -15, -halfBlock - 5.2, 1.18, Math.abs(gx) + 2);
      addTree(group, -8, -halfBlock + 5, 1.06, Math.abs(gz) + 1);
      addTree(group, 4, -halfBlock - 4.8, 1.12, Math.abs(gx + gz) + 1);
      addTree(group, 15, -halfBlock + 4.8, 1.16, Math.abs(gx) + 3);
      addBushCluster(group, -11, -halfBlock + 4.2, corridorSeed);
      addBushCluster(group, 10, -halfBlock - 4.2, 1 - corridorSeed);
      addParkBench(group, 0, -halfBlock + 4.5, Math.PI);
      addFlowerBed(group, -2, -halfBlock - 2.5, 3.8, 1.3, corridorSeed);
      addGrassTuft(group, 18, -halfBlock + 1.5);
      addGrassTuft(group, -18, -halfBlock - 1.5);
    }

    addFlowerBed(group, 0, 0, 3.6, 3.6, blockHash(gx, gz, 51));
    addLawnStatue(group, 0, 0, Math.abs(gx + gz));
    addTree(group, -4.2, -3.8, 0.95, Math.abs(gx) + 1);
    addTree(group, 4.2, 3.8, 1.05, Math.abs(gz) + 2);
    addBushCluster(group, 4.2, -4.2, blockHash(gx, gz, 61));
    addGrassTuft(group, -3.5, 3.4);
    addGrassTuft(group, 3.5, -3.4);

    const swEdge = LOT_HALF + 0.9;
    addStreetFurniture(group, -swEdge, swEdge, 0, false);
    addStreetFurniture(group, swEdge, -swEdge, Math.PI, false);

    // Suburban landmarks: lemonade stand, little free library, leaf patches, street-name signs, utility poles & speed bumps
    const landmarkSeed = blockHash(gx, gz, 91);
    if (landmarkSeed < 0.34 && hasSouthRoad) {
      addLemonadeStand(group, -2.5, LOT_HALF - 1.3, 0);
    } else if (landmarkSeed > 0.66 && hasNorthRoad) {
      addLittleLibrary(group, 3.2, -LOT_HALF + 1.2, Math.PI);
    }
    if (blockHash(gx, gz, 97) > 0.45) {
      addLeafPatch(group, -swEdge + 2.8, swEdge - 2.6, landmarkSeed);
      addLeafPatch(group, swEdge - 3.1, -swEdge + 2.4, 1 - landmarkSeed);
    }
    const nsNames = ['MAPLE ST', 'OAK AVE', 'PINE LN', 'CEDAR RD', 'ELM WAY'];
    const ewNames = ['BIRCH DR', 'WILLOW CT', 'ASPEN ST', 'SPRUCE AVE', 'POPLAR LN'];
    if (mask.armCount >= 3) {
      addStreetNameSign(
        group,
        -LOT_HALF - 1.1,
        -LOT_HALF - 1.1,
        nsNames[Math.abs(gx) % nsNames.length],
        ewNames[Math.abs(gz) % ewNames.length],
      );
    }
    if (mask.hasNorthEdge && Math.abs(gx) % 2 === 1) {
      addUtilityPoleRun(group, -halfBlock + swOuter - 0.5, -LOT_HALF, LOT_HALF, true);
    }
    if (mask.hasWestEdge && Math.abs(gz) % 2 === 1) {
      addUtilityPoleRun(group, -halfBlock + swOuter - 0.5, -LOT_HALF, LOT_HALF, false);
    }
    if (mask.hasNorthEdge && Math.abs(gx) % 3 !== 0 && blockHash(gx, gz, 107) > 0.55) {
      addSpeedBump(group, -halfBlock, 0, true);
    }
    if (mask.hasWestEdge && Math.abs(gz) % 3 !== 0 && blockHash(gx, gz, 109) > 0.55) {
      addSpeedBump(group, 0, -halfBlock, false);
    }

    const stopInset = LOT_HALF + 1.15;
    const stopSetback = LOT_HALF - 0.8;
    if (mask.hasStopSigns) {
      if (mask.nodeS) addSuburbanSign(group, -stopInset, -stopSetback, 0, -1, 'stop');
      if (mask.nodeN) addSuburbanSign(group, stopInset, stopSetback, 0, 1, 'stop');
      if (mask.nodeE) addSuburbanSign(group, -stopSetback, stopInset, -1, 0, 'stop');
      if (mask.nodeW) addSuburbanSign(group, stopSetback, -stopInset, 1, 0, 'stop');
    }
    if (mask.hasNorthEdge && Math.abs(gz) % 2 === 0) {
      addSuburbanSign(group, -stopInset, 4.5, 0, -1, 'speed');
    }
    if (mask.hasWestEdge && Math.abs(gx) % 2 === 1) {
      addSuburbanSign(group, -4.5, stopInset, -1, 0, 'ped');
    }

    // Blended transition edge facing Small City
    if (isSuburbBorder) {
      const apron = new THREE.Mesh(boxGeo, matSidewalk);
      apron.scale.set(LOT_HALF * 2, 0.16, 4.2);
      apron.position.set(0, 0.04, -LOT_HALF + 2.1);
      group.add(apron);
      for (const tx of [-18, -9, 9, 18]) {
        addTree(group, tx, -LOT_HALF + 2.2, 1.05, Math.abs(gx + tx));
      }
      if (mask.hasNorthEdge && Math.abs(gx) % 3 === 0) {
        const archZ = -halfBlock + 0.5;
        const archX = -halfBlock;
        const spanW = ROAD_WIDTH + 2.4;
        for (const side of [-1, 1]) {
          const pillar = new THREE.Mesh(cylGeo, matPole);
          pillar.scale.set(0.32, 7.2, 0.32);
          pillar.position.set(archX + side * (spanW / 2), 3.6, archZ);
          pillar.userData.solid = { halfW: 0.42, halfD: 0.42, walkThru: true };
          group.add(pillar);
        }
        const beam = new THREE.Mesh(boxGeo, matPole);
        beam.scale.set(spanW + 0.6, 0.32, 0.32);
        beam.position.set(archX, 7.0, archZ);
        group.add(beam);
        const gantryTex = createSignTexture((c, s) => {
          c.fillStyle = '#065f46';
          c.fillRect(0, 0, s, s);
          c.strokeStyle = '#f8fafc';
          c.lineWidth = 14;
          c.strokeRect(12, 32, s - 24, s - 64);
          c.fillStyle = '#f8fafc';
          c.font = 'bold 34px sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('SMALL CITY', s / 2, s * 0.42);
          c.font = 'bold 24px sans-serif';
          c.fillStyle = '#fde68a';
          c.fillText('CITY LIMITS', s / 2, s * 0.66);
        }, maxAnisotropy);
        const gantryBackTex = createSignTexture((c, s) => {
          c.fillStyle = '#065f46';
          c.fillRect(0, 0, s, s);
          c.strokeStyle = '#f8fafc';
          c.lineWidth = 14;
          c.strokeRect(12, 32, s - 24, s - 64);
          c.fillStyle = '#f8fafc';
          c.font = 'bold 36px sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('SUBURBS', s / 2, s * 0.42);
          c.font = 'bold 24px sans-serif';
          c.fillStyle = '#bae6fd';
          c.fillText('LEAVING CITY', s / 2, s * 0.66);
        }, maxAnisotropy);
        const frontFace = new THREE.MeshStandardMaterial({
          map: gantryTex,
          emissive: 0x064e3b,
          emissiveIntensity: 0.25,
          roughness: 0.5,
        });
        const backFace = new THREE.MeshStandardMaterial({
          map: gantryBackTex,
          emissive: 0x064e3b,
          emissiveIntensity: 0.25,
          roughness: 0.5,
        });
        const gantrySign = new THREE.Mesh(boxGeo, [
          matSignBack,
          matSignBack,
          matSignBack,
          matSignBack,
          frontFace,
          backFace,
        ]);
        gantrySign.scale.set(9.4, 2.1, 0.26);
        gantrySign.position.set(archX, 7.0, archZ);
        group.add(gantrySign);
      }
    }
  } else {
    const citySignalCorners: { sx: 1 | -1; sz: 1 | -1 }[] = [];
    if (!isCityBorder) {
      if (mask.hasNorthEdge && mask.hasWestEdge) citySignalCorners.push({ sx: -1, sz: -1 });
      if (rightNsActive && mask.hasWestEdge) citySignalCorners.push({ sx: 1, sz: -1 });
      if (mask.hasNorthEdge && bottomEwActive) citySignalCorners.push({ sx: -1, sz: 1 });
      if (rightNsActive && bottomEwActive) citySignalCorners.push({ sx: 1, sz: 1 });
    }
    buildSmallCityBlock(group, colliders, cx, cz, citySignalCorners);
    // Turn empty concrete seams between city blocks into green parkways with trees and paths
    if (!isCityBorder) {
      const buildCityGreenBelt = (
        alongX: boolean,
        side: 1 | -1,
        negNode: typeof mask,
        posNode: typeof mask,
      ) => {
        // Curved roads sweep through the corner, so leave those edges open
        if (isNodePerpCurve(negNode) || isNodePerpCurve(posNode)) return;
        // Clear the corner where a street or a round dead-end sits
        const endInset = (n: typeof mask) => (n.armCount === 1 ? 13.4 : n.armCount >= 2 ? 10.1 : 0.3);
        const centerC = side * ((LOT_HALF + halfBlock) / 2 + 0.1);
        const depth = halfBlock - LOT_HALF - 1.0;
        const eNeg = halfBlock - endInset(negNode);
        const ePos = halfBlock - endInset(posNode);
        const length = ePos - eNeg;
        if (length < 6) return;
        const mid = (eNeg + ePos) / 2;
        const seedBase = Math.abs(gx * 131 + gz * 71) + (alongX ? 3 : 7) + (side > 0 ? 11 : 23);
        const lawn = new THREE.Mesh(boxGeo, matGrass);
        lawn.scale.set(alongX ? length : depth, 0.18, alongX ? depth : length);
        lawn.position.set(alongX ? mid : centerC, 0.09, alongX ? centerC : mid);
        group.add(lawn);
        // Narrow paved walking path down the middle of the green belt
        const pathLen = Math.max(1, length - 1.2);
        const walk = new THREE.Mesh(boxGeo, matSidewalk);
        walk.scale.set(alongX ? pathLen : 1.8, 0.04, alongX ? 1.8 : pathLen);
        walk.position.set(alongX ? mid : centerC, 0.185, alongX ? centerC : mid);
        group.add(walk);
        // Soft rounded shrubs and trees along the grass
        const treeCount = Math.max(1, Math.floor(length / 11));
        for (let i = 0; i < treeCount; i++) {
          const t = treeCount === 1 ? 0.5 : i / (treeCount - 1);
          const along = eNeg + 2.2 + t * (length - 4.4);
          const cross = (i % 2 === 0 ? -1 : 1) * 2.5;
          const tx = alongX ? along : centerC + cross;
          const tz = alongX ? centerC + cross : along;
          const seed = seedBase + i;
          addTree(group, tx, tz, 0.82 + (seed % 4) * 0.05, seed % 8);
          for (const [da, dc, sc] of [[1.7, -0.4, 1.15], [-1.5, 0.9, 0.9], [0.5, -1.3, 0.8]] as const) {
            const bush = new THREE.Mesh(sphereGeo, (seed + Math.round(da * 10)) % 2 === 0 ? matFoliage1 : matFoliage2);
            bush.scale.set(sc, sc * 0.62, sc);
            const bx = alongX ? along + da : centerC + cross + dc;
            const bz = alongX ? centerC + cross + dc : along + da;
            bush.position.set(bx, 0.09 + sc * 0.17, bz);
            group.add(bush);
          }
        }
      };
      if (!mask.hasNorthEdge) buildCityGreenBelt(false, -1, topNodeMask, bottomNodeMask);
      if (!rightNsActive) buildCityGreenBelt(false, 1, rightNodeMask, bottomRightNodeMask);
      if (!mask.hasWestEdge) buildCityGreenBelt(true, -1, topNodeMask, rightNodeMask);
      if (!bottomEwActive) buildCityGreenBelt(true, 1, bottomNodeMask, bottomRightNodeMask);
    }
    // Lush green boulevard strip along the suburb-facing edge so concrete softens into lawns
    if (isCityBorder) {
      const greenStrip = new THREE.Mesh(boxGeo, matGrass);
      greenStrip.scale.set(LOT_HALF * 2 - 1.5, 0.22, 4.6);
      greenStrip.position.set(0, 0.11, LOT_HALF - 2.3);
      group.add(greenStrip);
      for (const bx of [-16, -8, 0, 8, 16]) {
        const hedge = new THREE.Mesh(boxGeo, matLeafDark);
        hedge.scale.set(3.2, 0.68, 0.85);
        hedge.position.set(bx, 0.52, LOT_HALF - 1.2);
        group.add(hedge);
        if (Math.abs(bx) === 8 || bx === 0) {
          addTree(group, bx, LOT_HALF - 2.9, 1.02, Math.abs(gx + bx));
        }
      }
    }
  }

  // Reassign newly added chimney, speed-bump & perch-spot ancestry owners to the chunk root before batching
  for (let i = startChimneys; i < chimneys.length; i++) chimneys[i].owner = group;
  for (let i = startSpeedBumps; i < speedBumps.length; i++) speedBumps[i].owner = group;
  if (perchSpots) {
    for (let i = startPerchSpots; i < perchSpots.length; i++) perchSpots[i].owner = group;
  }
  if (homeResidents) {
    for (let i = startResidents; i < homeResidents.length; i++) homeResidents[i].owner = group;
  }
  if (suburbEvents) {
    for (let i = startEvents; i < suburbEvents.length; i++) suburbEvents[i].owner = group;
  }

  const skipRoots = new Set<THREE.Object3D>();
  for (let i = startTrees; i < swayingTrees.length; i++) skipRoots.add(swayingTrees[i].crown);
  for (let i = startNpcs; i < seatedBenchNpcs.length; i++) skipRoots.add(seatedBenchNpcs[i].mesh);
  for (let i = startSignals; i < citySignalMeshes.length; i++) {
    const s = citySignalMeshes[i];
    skipRoots.add(s.nsRed);
    skipRoots.add(s.nsAmber);
    skipRoots.add(s.nsGreen);
    skipRoots.add(s.ewRed);
    skipRoots.add(s.ewAmber);
    skipRoots.add(s.ewGreen);
  }
  for (let i = startSwings; i < swingingSeats.length; i++) skipRoots.add(swingingSeats[i].pivot);
  for (let i = startSprinklers; i < sprinklers.length; i++) skipRoots.add(sprinklers[i].head);
  for (let i = startFlags; i < porchFlags.length; i++) skipRoots.add(porchFlags[i].cloth);
  for (let i = startButterflies; i < butterflies.length; i++) skipRoots.add(butterflies[i].group);
  if (pigeons) {
    for (let i = 0; i < pigeons.length; i++) skipRoots.add(pigeons[i].group);
  }
  if (homeResidents) {
    for (let i = startResidents; i < homeResidents.length; i++) skipRoots.add(homeResidents[i].mesh);
  }
  if (suburbEvents) {
    for (let i = startEvents; i < suburbEvents.length; i++) {
      const ev = suburbEvents[i];
      skipRoots.add(ev.resident);
      skipRoots.add(ev.subject);
      if (ev.beacon) skipRoots.add(ev.beacon);
      if (ev.coaxBar) skipRoots.add(ev.coaxBar.group);
      if (ev.homeRing) skipRoots.add(ev.homeRing);
      if (ev.pickupItems) {
        for (const it of ev.pickupItems) skipRoots.add(it.mesh);
      }
    }
  }

  // Turn every prop marked as solid (trees, poles, hydrants, signs, benches,
  // fences, parked cars, bushes, stands) into world-space collision boxes.
  collectSolidColliders(group, colliders);

  batchChunkStaticMeshes(group, skipRoots, assets, ctx.sharedMats);

  return { key, gx, gz, biome, group, colliders };
}

function batchChunkStaticMeshes(
  group: THREE.Group,
  skipRoots: Set<THREE.Object3D>,
  assets: SharedAssets,
  sharedMats?: Set<THREE.Material>,
): void {
  const {
    boxGeo,
    cylGeo,
    coneGeo,
    sphereGeo,
    matAsphalt,
    matGlassLit,
    matLampBulb,
    matPorchLight,
    matShopWindowGlow,
    matStringLight,
    matBatchMatte,
  } = assets;
  const colorEligibleGeos = new Set<THREE.BufferGeometry>([boxGeo, cylGeo, coneGeo, sphereGeo]);
  const dynamicMats = new Set<THREE.Material>([
    matAsphalt,
    matGlassLit,
    matLampBulb,
    matPorchLight,
    matShopWindowGlow,
    matStringLight,
  ]);

  const savedX = group.position.x;
  const savedY = group.position.y;
  const savedZ = group.position.z;
  group.position.set(0, 0, 0);
  group.updateMatrixWorld(true);

  const colorBuckets = new Map<
    THREE.BufferGeometry,
    { matrix: THREE.Matrix4; color: THREE.Color }[]
  >();
  const exactBuckets = new Map<
    string,
    { geo: THREE.BufferGeometry; mat: THREE.Material; meshes: THREE.Mesh[]; matrices: THREE.Matrix4[] }
  >();
  const geoIds = new Map<THREE.BufferGeometry, number>();
  const matIds = new Map<THREE.Material, number>();
  let nextGeoId = 1;
  let nextMatId = 1;
  const getGeoId = (g: THREE.BufferGeometry) => {
    let id = geoIds.get(g);
    if (!id) {
      id = nextGeoId++;
      geoIds.set(g, id);
    }
    return id;
  };
  const getMatId = (m: THREE.Material) => {
    let id = matIds.get(m);
    if (!id) {
      id = nextMatId++;
      matIds.set(m, id);
    }
    return id;
  };

  const meshesToRemove: THREE.Mesh[] = [];
  const replacedMats = new Set<THREE.Material>();
  const keptMats = new Set<THREE.Material>();

  const walk = (node: THREE.Object3D, isDynamic: boolean) => {
    const dyn = isDynamic || skipRoots.has(node);
    if (node instanceof THREE.Mesh && !(node instanceof THREE.InstancedMesh)) {
      const m = node.material;
      if (dyn || Array.isArray(m)) {
        if (Array.isArray(m)) m.forEach((mm) => keptMats.add(mm));
        else keptMats.add(m);
      } else {
        const g = node.geometry;
        const canColorBatch =
          colorEligibleGeos.has(g) &&
          m instanceof THREE.MeshStandardMaterial &&
          !dynamicMats.has(m) &&
          !m.map &&
          !m.transparent &&
          !m.polygonOffset &&
          m.opacity >= 0.99 &&
          m.side === THREE.FrontSide &&
          m.metalness < 0.05 &&
          m.roughness >= 0.65 &&
          m.emissive.r === 0 &&
          m.emissive.g === 0 &&
          m.emissive.b === 0;

        if (canColorBatch) {
          let list = colorBuckets.get(g);
          if (!list) {
            list = [];
            colorBuckets.set(g, list);
          }
          list.push({ matrix: node.matrixWorld.clone(), color: m.color.clone() });
          meshesToRemove.push(node);
          replacedMats.add(m);
        } else {
          const bKey = `${getGeoId(g)}:${getMatId(m)}`;
          let bucket = exactBuckets.get(bKey);
          if (!bucket) {
            bucket = { geo: g, mat: m, meshes: [], matrices: [] };
            exactBuckets.set(bKey, bucket);
          }
          bucket.meshes.push(node);
          bucket.matrices.push(node.matrixWorld.clone());
        }
      }
    }
    const kids = node.children;
    for (let i = 0; i < kids.length; i++) {
      walk(kids[i], dyn);
    }
  };

  walk(group, false);

  for (const b of exactBuckets.values()) {
    if (b.meshes.length >= 2) {
      const im = new THREE.InstancedMesh(b.geo, b.mat, b.meshes.length);
      for (let i = 0; i < b.matrices.length; i++) {
        im.setMatrixAt(i, b.matrices[i]);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      group.add(im);
      for (let i = 0; i < b.meshes.length; i++) {
        meshesToRemove.push(b.meshes[i]);
      }
      keptMats.add(b.mat);
    } else {
      keptMats.add(b.mat);
    }
  }

  for (const [geo, items] of colorBuckets.entries()) {
    if (items.length === 0) continue;
    const im = new THREE.InstancedMesh(geo, matBatchMatte, items.length);
    for (let i = 0; i < items.length; i++) {
      im.setMatrixAt(i, items[i].matrix);
      im.setColorAt(i, items[i].color);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
  }

  for (let i = 0; i < meshesToRemove.length; i++) {
    const mesh = meshesToRemove[i];
    mesh.parent?.remove(mesh);
  }

  // Prune empty non-dynamic groups to keep the scene graph super shallow
  const pruneEmpty = (node: THREE.Object3D) => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const child = node.children[i];
      if (child instanceof THREE.Group && !skipRoots.has(child) && !child.userData?.keep) {
        pruneEmpty(child);
        if (child.children.length === 0) {
          node.remove(child);
        }
      }
    }
  };
  pruneEmpty(group);

  // Free unreferenced non-shared materials replaced by the color-batched InstancedMeshes
  for (const m of replacedMats) {
    if (!keptMats.has(m) && !(sharedMats && sharedMats.has(m))) {
      m.dispose();
    }
  }

  group.position.set(savedX, savedY, savedZ);
  group.updateMatrixWorld(true);
}

/** Read userData.solid from tagged props and add world-space AABB colliders. */
function collectSolidColliders(group: THREE.Group, colliders: ColliderBox[]): void {
  group.updateMatrixWorld(true);
  group.traverse((obj) => {
    const solid = obj.userData?.solid as { halfW: number; halfD: number; top?: number; walkThru?: boolean } | undefined;
    if (!solid) return;
    const m = obj.matrixWorld.elements;
    const px = m[12];
    const pz = m[14];
    const ax = m[0];
    const az = m[8];
    const len = Math.hypot(ax, az) || 1;
    const ux = ax / len;
    const uz = az / len;
    const ex = Math.abs(ux) * solid.halfW + Math.abs(uz) * solid.halfD;
    const ez = Math.abs(uz) * solid.halfW + Math.abs(ux) * solid.halfD;
    colliders.push({
      minX: px - ex,
      maxX: px + ex,
      minZ: pz - ez,
      maxZ: pz + ez,
      top: solid.top ?? 3,
      walkThru: solid.walkThru,
    });
  });
}

export function disposeChunkGroup(group: THREE.Group, sharedGeos: Set<THREE.BufferGeometry>, sharedMats: Set<THREE.Material>): void {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.geometry && !sharedGeos.has(child.geometry)) {
        child.geometry.dispose();
      }
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && !sharedMats.has(m)) {
          if (m instanceof THREE.MeshStandardMaterial && m.map) {
            m.map.dispose();
          }
          m.dispose();
        }
      }
      if (child instanceof THREE.InstancedMesh) {
        child.dispose();
      }
    }
  });
}
