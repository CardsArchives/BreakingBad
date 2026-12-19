import { Direction8, HeroCharacterId } from './hero';

export type SceneId =
  | 'white_house'
  | 'jp_wynne_school'
  | 'backyard_pool'
  | 'albuquerque_hub'
  | 'desert_rv'
  | 'rv_interior'
  | 'supermarket'
  | 'tuco_hq'
  | 'saul_office'
  | 'pollos_diner'
  | 'car_wash'
  | 'pinkman_house'
  | 'superlab'
  | 'junkyard'
  | 'railroad'
  | 'eladio_villa';

export type StoryPhase =
  | 'morning_talk_skyler'
  | 'morning_fridge'
  | 'go_to_school'
  | 'teach_class'
  | 'return_home_evening'
  | 'evening_talk_skyler'
  | 'talk_hank_backyard'
  | 'family_dinner'
  | 'go_to_sleep'
  | 'find_jesse_friends'
  | 'go_to_desert_rv'
  | 'steal_lab_gear'
  | 'return_gear_to_rv'
  | 'jesse_supermarket'
  | 'cook_first_crystal'
  | 'sell_crystal_street'
  | 'tuco_hq_jesse_robbed'
  | 'white_house_phone_call'
  | 'sleep_for_jesse'
  | 'prep_fulminate'
  | 'tuco_hq_boom'
  | 'tuco_biz_deals'
  | 'saul_laundering'
  | 'buy_car_wash'
  | 'tuco_kidnap_rv_cook'
  | 'pinkman_house_visit'
  | 'gus_pollos_heist'
  | 'superlab_yellow_cook'
  | 'post_raid_unlocked';

export type PropKind =
  | 'blue-barrel'
  | 'lab-vat'
  | 'cash-pallet'
  | 'crystal-table'
  | 'jerrycan'
  | 'hazard-drum'
  | 'desert-cactus'
  | 'folding-chair';

export interface PropDef {
  id: PropKind;
  label: string;
  sheetRow: number;
  sheetCol: number;
  wNorm: number;
}

export const PROP_CATALOG: PropDef[] = [
  { id: 'blue-barrel', label: 'Fût Bleu', sheetRow: 0, sheetCol: 0, wNorm: 0.042 },
  { id: 'lab-vat', label: 'Cuve Labo', sheetRow: 0, sheetCol: 1, wNorm: 0.072 },
  { id: 'cash-pallet', label: 'Palette Cash', sheetRow: 0, sheetCol: 2, wNorm: 0.068 },
  { id: 'crystal-table', label: 'Table Cristal', sheetRow: 0, sheetCol: 3, wNorm: 0.078 },
  { id: 'jerrycan', label: 'Bidon Essence', sheetRow: 1, sheetCol: 0, wNorm: 0.036 },
  { id: 'hazard-drum', label: 'Fût Méthylamine', sheetRow: 1, sheetCol: 1, wNorm: 0.042 },
  { id: 'desert-cactus', label: 'Cactus & Roche', sheetRow: 1, sheetCol: 2, wNorm: 0.056 },
  { id: 'folding-chair', label: 'Chaise Pliante', sheetRow: 1, sheetCol: 3, wNorm: 0.042 },
];

export const PROP_MAP_BY_ID: Record<PropKind, PropDef> = PROP_CATALOG.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<PropKind, PropDef>,
);

export interface SceneObstacleBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ScenePortal {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  targetScene: SceneId;
  spawnX: number;
  spawnY: number;
  spawnDir: Direction8;
  markerX: number;
  markerY: number;
}

export interface SceneInteractable {
  id: string;
  label: string;
  x: number;
  y: number;
  radius?: number;
  category?: 'story' | 'world' | 'activity';
  requiredPhases?: StoryPhase[];
  hideIfGearCollected?: string;
  hideIfSupplyCollected?: string;
}

export interface SceneProp {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  scale?: number;
}

export interface DialogueChoice {
  id?: string;
  label: string;
  reply: string;
  bonusCash?: number;
  bonusDirtyCash?: number;
  costCash?: number;
  costDirtyCash?: number;
  consumeStockGrams?: number;
  markSoldBy?: string;
  queuePayout?: {
    actorId: string;
    actorName: string;
    amountDirty: number;
    delayMs: number;
  };
  grantSupplies?: boolean;
  grantFulminate?: boolean;
  triggerExplosion?: boolean;
  buyCarWash?: boolean;
  incrementTucoDeals?: boolean;
  negotiateActorId?: string;
  completeSideQuestId?: string;
  nextPhase?: StoryPhase;
  unlockScenes?: SceneId[];
  transition?: {
    sceneId: SceneId;
    x: number;
    y: number;
    dir: Direction8;
    charId?: HeroCharacterId;
    skinId?: string;
  };
}

export interface SceneActor {
  id: string;
  charId: HeroCharacterId;
  skinId?: string;
  name: string;
  role: string;
  kind: 'npc' | 'enemy';
  x: number;
  y: number;
  dir: Direction8;
  dialogue: string[];
  choices?: DialogueChoice[];
  patrolRadiusX?: number;
  patrolRadiusY?: number;
  speed?: number;
}

export type CollectibleKind = 'crystal' | 'cash' | 'barrel' | 'coil';

export interface SceneCollectible {
  id: string;
  kind: CollectibleKind;
  label: string;
  valueCash: number;
  x: number;
  y: number;
}

export interface WorldSceneDef {
  id: SceneId;
  name: string;
  subtitle: string;
  imageSrc: string;
  accentColor: string;
  walkMinY: number;
  walkMaxY: number;
  walkMinX: number;
  walkMaxX: number;
  spriteScaleFactor: number;
  obstacles: SceneObstacleBox[];
  portals: ScenePortal[];
  interactables?: SceneInteractable[];
  props: SceneProp[];
  actors: SceneActor[];
  collectibles: SceneCollectible[];
  mapPos: { x: number; y: number };
}

export interface StoryQuest {
  id: string;
  order: number;
  title: string;
  hint: string;
  sceneId: SceneId;
  rewardCash: number;
  talkActorId?: string;
  visitSceneId?: SceneId;
  collectIds?: string[];
}

export interface SideQuestDef {
  id: string;
  order: number;
  seasonTag: string;
  title: string;
  hint: string;
  unlockPhases: StoryPhase[];
  rewardText: string;
}

export interface PendingStreetPayout {
  id: string;
  actorId: string;
  actorName: string;
  amountDirty: number;
  readyAt: number;
}

export interface PlacedWorldProp {
  id: string;
  sceneId: SceneId;
  kind: PropKind;
  x: number;
  y: number;
}

export interface PlayerProgressSave {
  storyPhase: StoryPhase;
  hasLunch: boolean;
  taughtLesson: boolean;
  stolenGearIds: string[];
  placedRvGearIds: string[];
  boughtSuppliesIds: string[];
  cookedBatches: number;
  bestPurityPct: number;
  crystalStockGrams: number;
  launderedCash: number;
  dirtyCash: number;
  carWashOwned: boolean;
  storeCooldownUntil: number;
  storeTripPurchases: number;
  pseudoQty: number;
  lithiumQty: number;
  solventQty: number;
  methylamineQty: number;
  hasFulminate: boolean;
  tucoDealsCount: number;
  pendingStreetPayouts: PendingStreetPayout[];
  negotiatedActors: string[];
  sideQuestDoneIds: string[];
  inspectedIds: string[];
  soldByActorIds: string[];
  unlockedSceneIds: SceneId[];
  sceneId: SceneId;
  playerX: number;
  playerY: number;
  playerDir: Direction8;
  cash: number;
  hearts: number;
  collectedIds: string[];
  talkedActorIds: string[];
  visitedSceneIds: SceneId[];
  completedQuestIds: string[];
  activeCharId: HeroCharacterId;
  activeSkinId?: string;
  companionCharId: HeroCharacterId | null;
  equippedMask: boolean;
  equippedHat: boolean;
  unlockedHat: boolean;
  unlockedChemSuit: boolean;
  placedProps: PlacedWorldProp[];
  ownedPropCounts: Partial<Record<PropKind, number>>;
  hotbarIds: string[];
  inCar?: boolean;
  carSceneId?: SceneId;
  carX?: number;
  carY?: number;
  carDir?: Direction8;
}
