import type * as THREE from 'three';

export type Biome = 'suburbs' | 'city';
export type TimeOfDay = 'day' | 'sunset' | 'night';
export type Weather = 'clear' | 'rain' | 'fog';
export type PoliceStatus = 'Clear' | 'Warning' | 'Pursuit' | 'Arrested';
export type VehicleKind =
  | 'sedan'
  | 'pickup'
  | 'van'
  | 'box_truck'
  | 'motorcycle'
  | 'mail_truck'
  | 'ice_cream'
  | 'bicycle';

export interface Waypoint {
  x: number;
  z: number;
}

export interface HudState {
  distanceMiles: number;
  speedMph: number;
  integrity: number;
  fuelPct: number;
  isOutOfGas: boolean;
  isRefueling: boolean;
  refuelCost?: number;
  isBroken: boolean;
  gameOver: boolean;
  routingToGas: boolean;
  gpsInstruction: string;
  gpsDistanceFt: number;
  policeStatus: PoliceStatus;
  wantedStars: number;
  policeAlert?: string;
  biome: Biome;
  distToCityMiles: number;
  biomeProgressPct: number;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  waypoints: Waypoint[];
  isOnFoot: boolean;
  nearCar: boolean;
  money: number;
  hungerPct: number;
  nearbyEventPrompt?: string;
  interactPrompt?: string;
  hotbar: { name: string; count: number }[];
  equippedSlot: number;
  worldSeed: number;
  nearbyEventTitle?: string;
  nearbyEventReward?: number;
  activeEventHint?: string;
  eventToast?: string;
}

export interface InputState {
  gas: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  keyGas: boolean;
  keyBrake: boolean;
  keyLeft: boolean;
  keyRight: boolean;
  keySprint?: boolean;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  // Height of the box top. The player can jump on top of it. Missing = too tall to stand on.
  top?: number;
  // Small street props: walkers pass through them so they never get stuck
  walkThru?: boolean;
}

export interface ChunkRecord {
  key: string;
  gx: number;
  gz: number;
  biome: Biome;
  group: THREE.Group;
  colliders: ColliderBox[];
}

export interface TrafficSignalRecord {
  nsRed: THREE.Mesh;
  nsAmber: THREE.Mesh;
  nsGreen: THREE.Mesh;
  ewRed: THREE.Mesh;
  ewAmber: THREE.Mesh;
  ewGreen: THREE.Mesh;
}

export interface SwayingTree {
  crown: THREE.Group;
  baseX: number;
  baseZ: number;
  phase: number;
}

export interface SeatedBenchNpc {
  mesh: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  offsetX: number;
  offsetZ: number;
  rotY: number;
  phase: number;
}

export interface SwingingSeat {
  pivot: THREE.Group;
  phase: number;
  amp: number;
  speed: number;
}

export interface WorldInteractable {
  kind: 'swing' | 'bench' | 'stand' | 'library' | 'pump';
  marker: THREE.Object3D;
  swing?: SwingingSeat;
  label: string;
}

export interface LawnSprinkler {
  head: THREE.Group;
  jetGroup: THREE.Group;
  phase: number;
  speed: number;
}

export interface PorchFlag {
  cloth: THREE.Object3D;
  baseRotY: number;
  phase: number;
  isBasket?: boolean;
}

export interface ChimneySource {
  owner: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  phase: number;
}

export interface CityPigeon {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  flying: boolean;
  flyT: number;
  dirX: number;
  dirZ: number;
}

export interface Butterfly {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

export interface SpeedBumpRecord {
  owner: THREE.Object3D;
  x: number;
  z: number;
  acrossZ: boolean;
  halfWidth: number;
  halfDepth: number;
}

export type HomeResidentActivity =
  | 'mailbox'
  | 'water_flowers'
  | 'sweep_drive'
  | 'porch_wave'
  | 'backyard_grill';

export interface HomeResident {
  owner: THREE.Object3D;
  mesh: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  activity: HomeResidentActivity;
  homeWorldX: number;
  homeWorldZ: number;
  baseRotY: number;
  phase: number;
  // Local coordinates strictly inside their own houseGroup
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  faceX: number;
  faceZ: number;
  prop?: THREE.Object3D;
  waterTimer?: number;
}

export type SuburbEventKind = 'cat_tree' | 'dropped_groceries' | 'lost_dog' | 'blown_mail';

export interface SuburbEventRecord {
  id: string;
  owner: THREE.Object3D;
  kind: SuburbEventKind;
  title: string;
  prompt: string;
  doneMessage: string;
  reward: number;
  worldX: number;
  worldZ: number;
  resolved: boolean;
  resolveAnim: number;
  resident: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  baseRotY: number;
  phase: number;
  subject: THREE.Object3D;
  subjectStartX: number;
  subjectStartY: number;
  subjectStartZ: number;
  subjectEndX: number;
  subjectEndY: number;
  subjectEndZ: number;
  beacon?: THREE.Group;
  active: boolean;
  progress: number;
  goal: number;
  pickupItems?: {
    mesh: THREE.Object3D;
    collected: boolean;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    worldX: number;
    worldZ: number;
  }[];
  coaxBar?: {
    group: THREE.Group;
    cursor: THREE.Mesh;
    zone: THREE.Mesh;
    pos: number;
    dir: number;
    zoneCenter: number;
    zoneHalf: number;
  };
  homeRing?: THREE.Mesh;
  pupWorldX?: number;
  pupWorldZ?: number;
  houseWorldX: number;
  houseWorldZ: number;
  houseCos: number;
  houseSin: number;
}

export interface TrafficVehicle {
  mesh: THREE.Group;
  kind: VehicleKind;
  axis: 'x' | 'z';
  dir: 1 | -1;
  laneCoord: number;
  pos: number;
  speed: number;
  baseSpeed: number;
  length: number;
  width: number;
  honkCooldown?: number;
  chimeCooldown?: number;
}

export interface Pedestrian {
  mesh: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  speed: number;
  phase: number;
  turnCooldown: number;
  companionType: 'dog' | 'stroller' | 'none';
  isJogger?: boolean;
  isChild?: boolean;
  barkCooldown?: number;
  dogGroup?: THREE.Group;
  dogTail?: THREE.Mesh;
  dogLegs?: THREE.Mesh[];
  leash?: THREE.Mesh;
  strollerGroup?: THREE.Group;
  reactMode: 'none' | 'wave' | 'jumpBack' | 'callPolice';
  reactTimer: number;
  reactCooldown: number;
  reactSideOffset: number;
  /** Sideways detour around props on the sidewalk: -1 left, 1 right */
  avoidSide?: number;
  avoidTimer?: number;
  /** Set while knocked down or dead */
  down?: import('./ragdoll').RagdollState;
}

export interface FlyingBird {
  mesh: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  altitude: number;
  angle: number;
  angularSpeed: number;
  flapPhase: number;
  flapSpeed: number;
}

export interface PerchSpot {
  owner: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface PerchedBird {
  mesh: THREE.Group;
  head: THREE.Mesh;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  perchY: number;
  baseRotY: number;
  phase: number;
  assignedSpot: PerchSpot | null;
  mode: 'perched' | 'flying';
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  flyT: number;
  flyDuration: number;
  cooldown: number;
}

export interface CloudCluster {
  mesh: THREE.Group;
  offsetX: number;
  offsetZ: number;
  altitude: number;
  driftSpeed: number;
}

export interface CellRoadMask {
  hasWestEdge: boolean;
  hasNorthEdge: boolean;
  nodeN: boolean;
  nodeS: boolean;
  nodeW: boolean;
  nodeE: boolean;
  armCount: number;
  hasStopSigns: boolean;
}

export interface GameCallbacks {
  onHudUpdate: (state: HudState) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}
