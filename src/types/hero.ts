export type Direction8 = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type HeroCharacterId =
  | 'walter'
  | 'jesse'
  | 'gus'
  | 'mike'
  | 'saul'
  | 'hank'
  | 'gomie'
  | 'tuco'
  | 'skyler'
  | 'marie'
  | 'flynn'
  | 'hector'
  | 'eladio'
  | 'cousin'
  | 'huell'
  | 'lydia'
  | 'jane'
  | 'todd'
  | 'jack'
  | 'skinnypete'
  | 'badger';

export type HeroAction = 'idle' | 'walk' | 'run' | 'spin';

export type EmoteType = 'jump' | 'surge' | 'tiphat' | null;

export type StageTheme = 'desert' | 'night' | 'studio-dark' | 'studio-light';

export interface SpriteMeta {
  direction: Direction8;
  label: string;
  angleDeg: number;
  src: string;
  mirrorFrom?: Direction8;
  centerX: number;
  footY: number;
  splitX: number;
  bilateral: boolean;
  crystalAnchor: { x: number; y: number } | null;
  facingSign: -1 | 0 | 1;
  vec: { dx: number; dy: number };
}

export interface CharacterSkin {
  id: string;
  label: string;
  accentRgb: string;
  accentHex: string;
  sourceKind: 'individual-png' | 'individual-jpg' | 'turnaround-5pose';
  sheetSrc?: string;
  sprites: Record<Direction8, SpriteMeta>;
}

export interface CharacterProfile {
  id: HeroCharacterId;
  name: string;
  role: string;
  accentRgb: string;
  accentHex: string;
  sourceKind: 'individual-png' | 'individual-jpg' | 'turnaround-5pose';
  sheetSrc?: string;
  sprites: Record<Direction8, SpriteMeta>;
  defaultSkinId: string;
  skins: CharacterSkin[];
}

export const DIRECTION_ORDER: Direction8[] = [
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
];

export const CAST_ORDER: HeroCharacterId[] = [
  'walter',
  'jesse',
  'gus',
  'mike',
  'saul',
  'hank',
  'gomie',
  'tuco',
  'skyler',
  'marie',
  'flynn',
  'hector',
  'eladio',
  'cousin',
  'huell',
  'lydia',
  'jane',
  'todd',
  'jack',
  'skinnypete',
  'badger',
];

const DIR_ANGLES: Record<
  Direction8,
  { label: string; angleDeg: number; facingSign: -1 | 0 | 1; vec: { dx: number; dy: number } }
> = {
  N: { label: 'Nord', angleDeg: 0, facingSign: 0, vec: { dx: 0, dy: -1 } },
  NE: {
    label: 'Nord-Est',
    angleDeg: 45,
    facingSign: 1,
    vec: { dx: Math.SQRT1_2, dy: -Math.SQRT1_2 },
  },
  E: { label: 'Est', angleDeg: 90, facingSign: 1, vec: { dx: 1, dy: 0 } },
  SE: {
    label: 'Sud-Est',
    angleDeg: 135,
    facingSign: 1,
    vec: { dx: Math.SQRT1_2, dy: Math.SQRT1_2 },
  },
  S: { label: 'Sud', angleDeg: 180, facingSign: 0, vec: { dx: 0, dy: 1 } },
  SW: {
    label: 'Sud-Ouest',
    angleDeg: 225,
    facingSign: -1,
    vec: { dx: -Math.SQRT1_2, dy: Math.SQRT1_2 },
  },
  W: { label: 'Ouest', angleDeg: 270, facingSign: -1, vec: { dx: -1, dy: 0 } },
  NW: {
    label: 'Nord-Ouest',
    angleDeg: 315,
    facingSign: -1,
    vec: { dx: -Math.SQRT1_2, dy: -Math.SQRT1_2 },
  },
};

export function makeTurnaroundSprites(sheetSrc: string): Record<Direction8, SpriteMeta> {
  const result = {} as Record<Direction8, SpriteMeta>;
  for (const dir of DIRECTION_ORDER) {
    const info = DIR_ANGLES[dir];
    const mirrorFrom: Direction8 | undefined =
      dir === 'W' ? 'E' : dir === 'SW' ? 'SE' : dir === 'NW' ? 'NE' : undefined;
    result[dir] = {
      direction: dir,
      label: info.label,
      angleDeg: info.angleDeg,
      src: sheetSrc,
      mirrorFrom,
      centerX: 128,
      footY: 243,
      splitX: 128,
      bilateral: dir === 'N' || dir === 'S' || dir === 'NE' || dir === 'NW',
      crystalAnchor: { x: 128, y: 150 },
      facingSign: info.facingSign,
      vec: info.vec,
    };
  }
  return result;
}

function makeTurnaroundProfile(opts: {
  id: HeroCharacterId;
  name: string;
  role: string;
  accentRgb: string;
  accentHex: string;
  sheetSrc: string;
  defaultSkinLabel?: string;
  extraSkins?: Omit<CharacterSkin, 'sprites'>[];
}): CharacterProfile {
  const defaultSprites = makeTurnaroundSprites(opts.sheetSrc);
  const defaultSkin: CharacterSkin = {
    id: 'classic',
    label: opts.defaultSkinLabel ?? 'Classique',
    accentRgb: opts.accentRgb,
    accentHex: opts.accentHex,
    sourceKind: 'turnaround-5pose',
    sheetSrc: opts.sheetSrc,
    sprites: defaultSprites,
  };
  const extra: CharacterSkin[] = (opts.extraSkins ?? []).map((s) => ({
    ...s,
    sprites: s.sheetSrc ? makeTurnaroundSprites(s.sheetSrc) : defaultSprites,
  }));
  return {
    id: opts.id,
    name: opts.name,
    role: opts.role,
    accentRgb: opts.accentRgb,
    accentHex: opts.accentHex,
    sourceKind: 'turnaround-5pose',
    sheetSrc: opts.sheetSrc,
    sprites: defaultSprites,
    defaultSkinId: defaultSkin.id,
    skins: [defaultSkin, ...extra],
  };
}

export const WALTER_SPRITES: Record<Direction8, SpriteMeta> = {
  N: {
    direction: 'N',
    label: 'Nord',
    angleDeg: 0,
    src: '/assets/aistudio/north_8639a598.png',
    centerX: 128,
    footY: 241,
    splitX: 129,
    bilateral: true,
    crystalAnchor: { x: 79, y: 185 },
    facingSign: 0,
    vec: { dx: 0, dy: -1 },
  },
  NE: {
    direction: 'NE',
    label: 'Nord-Est',
    angleDeg: 45,
    src: '/assets/aistudio/north-east_2eb9e718.png',
    centerX: 128,
    footY: 241,
    splitX: 127,
    bilateral: true,
    crystalAnchor: { x: 81, y: 180 },
    facingSign: 1,
    vec: { dx: Math.SQRT1_2, dy: -Math.SQRT1_2 },
  },
  E: {
    direction: 'E',
    label: 'Est',
    angleDeg: 90,
    src: '/assets/aistudio/east_8588098b.png',
    centerX: 126,
    footY: 245,
    splitX: 126,
    bilateral: false,
    crystalAnchor: { x: 108, y: 182 },
    facingSign: 1,
    vec: { dx: 1, dy: 0 },
  },
  SE: {
    direction: 'SE',
    label: 'Sud-Est',
    angleDeg: 135,
    src: '/assets/aistudio/south-east_1af66982.png',
    centerX: 128,
    footY: 244,
    splitX: 128,
    bilateral: false,
    crystalAnchor: { x: 160, y: 178 },
    facingSign: 1,
    vec: { dx: Math.SQRT1_2, dy: Math.SQRT1_2 },
  },
  S: {
    direction: 'S',
    label: 'Sud',
    angleDeg: 180,
    src: '/assets/aistudio/south_41aa076b.png',
    centerX: 128,
    footY: 244,
    splitX: 125,
    bilateral: true,
    crystalAnchor: { x: 171, y: 183 },
    facingSign: 0,
    vec: { dx: 0, dy: 1 },
  },
  SW: {
    direction: 'SW',
    label: 'Sud-Ouest',
    angleDeg: 225,
    src: '/assets/aistudio/south-west_396e3eb4.png',
    centerX: 126,
    footY: 243,
    splitX: 126,
    bilateral: true,
    crystalAnchor: { x: 146, y: 186 },
    facingSign: -1,
    vec: { dx: -Math.SQRT1_2, dy: Math.SQRT1_2 },
  },
  W: {
    direction: 'W',
    label: 'Ouest',
    angleDeg: 270,
    src: '/assets/aistudio/west_94512fc5.png',
    centerX: 128,
    footY: 246,
    splitX: 128,
    bilateral: false,
    crystalAnchor: { x: 113, y: 188 },
    facingSign: -1,
    vec: { dx: -1, dy: 0 },
  },
  NW: {
    direction: 'NW',
    label: 'Nord-Ouest',
    angleDeg: 315,
    src: '/assets/aistudio/north-west_65088a4f.png',
    centerX: 124,
    footY: 241,
    splitX: 124,
    bilateral: false,
    crystalAnchor: { x: 110, y: 188 },
    facingSign: -1,
    vec: { dx: -Math.SQRT1_2, dy: -Math.SQRT1_2 },
  },
};

const GUS_NORTH_SRC = '/src/assets/images/gus_north_sprite_1797346609151.jpg';
const GUS_NE_SRC = '/src/assets/images/gus_northeast_sprite_1797346609720.jpg';
const GUS_EAST_SRC = '/src/assets/images/gus_east_sprite_1797346608053.jpg';
const GUS_SE_SRC = '/src/assets/images/gus_southeast_sprite_1797346609930.jpg';
const GUS_SOUTH_SRC = '/src/assets/images/gus_south_sprite_1797346609456.jpg';

export const GUS_SPRITES: Record<Direction8, SpriteMeta> = {
  N: {
    direction: 'N',
    label: 'Nord',
    angleDeg: 0,
    src: GUS_NORTH_SRC,
    centerX: 128,
    footY: 243,
    splitX: 128,
    bilateral: true,
    crystalAnchor: { x: 86, y: 182 },
    facingSign: 0,
    vec: { dx: 0, dy: -1 },
  },
  NE: {
    direction: 'NE',
    label: 'Nord-Est',
    angleDeg: 45,
    src: GUS_NE_SRC,
    centerX: 128,
    footY: 243,
    splitX: 126,
    bilateral: true,
    crystalAnchor: { x: 84, y: 178 },
    facingSign: 1,
    vec: { dx: Math.SQRT1_2, dy: -Math.SQRT1_2 },
  },
  E: {
    direction: 'E',
    label: 'Est',
    angleDeg: 90,
    src: GUS_EAST_SRC,
    centerX: 128,
    footY: 243,
    splitX: 128,
    bilateral: false,
    crystalAnchor: { x: 106, y: 184 },
    facingSign: 1,
    vec: { dx: 1, dy: 0 },
  },
  SE: {
    direction: 'SE',
    label: 'Sud-Est',
    angleDeg: 135,
    src: GUS_SE_SRC,
    centerX: 128,
    footY: 243,
    splitX: 128,
    bilateral: false,
    crystalAnchor: { x: 158, y: 178 },
    facingSign: 1,
    vec: { dx: Math.SQRT1_2, dy: Math.SQRT1_2 },
  },
  S: {
    direction: 'S',
    label: 'Sud',
    angleDeg: 180,
    src: GUS_SOUTH_SRC,
    centerX: 128,
    footY: 243,
    splitX: 126,
    bilateral: true,
    crystalAnchor: { x: 168, y: 182 },
    facingSign: 0,
    vec: { dx: 0, dy: 1 },
  },
  SW: {
    direction: 'SW',
    label: 'Sud-Ouest',
    angleDeg: 225,
    src: GUS_SE_SRC,
    mirrorFrom: 'SE',
    centerX: 128,
    footY: 243,
    splitX: 128,
    bilateral: false,
    crystalAnchor: { x: 98, y: 178 },
    facingSign: -1,
    vec: { dx: -Math.SQRT1_2, dy: Math.SQRT1_2 },
  },
  W: {
    direction: 'W',
    label: 'Ouest',
    angleDeg: 270,
    src: GUS_EAST_SRC,
    mirrorFrom: 'E',
    centerX: 128,
    footY: 243,
    splitX: 128,
    bilateral: false,
    crystalAnchor: { x: 150, y: 184 },
    facingSign: -1,
    vec: { dx: -1, dy: 0 },
  },
  NW: {
    direction: 'NW',
    label: 'Nord-Ouest',
    angleDeg: 315,
    src: GUS_NE_SRC,
    mirrorFrom: 'NE',
    centerX: 128,
    footY: 243,
    splitX: 130,
    bilateral: true,
    crystalAnchor: { x: 172, y: 178 },
    facingSign: -1,
    vec: { dx: -Math.SQRT1_2, dy: -Math.SQRT1_2 },
  },
};

const WALTER_TEACHER_SHEET = '/src/assets/images/walter_teacher_sheet_1797349184368.jpg';
const WALTER_CHEM_SHEET = '/src/assets/images/walter_chem_sheet_1797349183278.jpg';
const JESSE_SHEET = '/src/assets/images/jesse_cast_sheet_1797346920950.jpg';
const JESSE_CHEM_SHEET = '/src/assets/images/jesse_chem_sheet_1797349187256.jpg';
const GUS_SUIT_SHEET = '/src/assets/images/gus_suit_sheet_1797349187556.jpg';
const MIKE_SHEET = '/src/assets/images/mike_cast_sheet_1797346922577.jpg';
const SAUL_SHEET = '/src/assets/images/saul_cast_sheet_1797346923010.jpg';
const HANK_SHEET = '/src/assets/images/hank_cast_sheet_1797346924508.jpg';
const HANK_CIVIL_SHEET = '/src/assets/images/hank_civil_sheet_1797447597624.jpg';
const GOMIE_SHEET = '/src/assets/images/gomie_cast_sheet_1797349187725.jpg';
const TUCO_SHEET = '/src/assets/images/tuco_cast_sheet_1797346929833.jpg';
const SKYLER_SHEET = '/src/assets/images/skyler_cast_sheet_1797346927549.jpg';
const HECTOR_SHEET = '/src/assets/images/hector_cast_sheet_1797347964171.jpg';
const ELADIO_SHEET = '/src/assets/images/eladio_cast_sheet_1797349187337.jpg';
const JANE_SHEET = '/src/assets/images/jane_cast_sheet_1797347966469.jpg';
const TODD_SHEET = '/src/assets/images/todd_cast_sheet_1797347967432.jpg';
const SKINNYPETE_SHEET = '/src/assets/images/skinnypete_cast_sheet_1797347968737.jpg';
const BADGER_SHEET = '/src/assets/images/badger_cast_sheet_1797347970986.jpg';
const MARIE_SHEET = '/src/assets/images/marie_cast_sheet_1797348179250.jpg';
const FLYNN_SHEET = '/src/assets/images/flynn_cast_sheet_1797348181137.jpg';
const HUELL_SHEET = '/src/assets/images/huell_cast_sheet_1797348181146.jpg';
const LYDIA_SHEET = '/src/assets/images/lydia_cast_sheet_1797348184065.jpg';
const COUSIN_SHEET = '/src/assets/images/cousin_cast_sheet_1797348187100.jpg';
const JACK_SHEET = '/src/assets/images/jack_cast_sheet_1797348183775.jpg';

export const CHARACTER_PROFILES: Record<HeroCharacterId, CharacterProfile> = {
  walter: {
    id: 'walter',
    name: 'Walter',
    role: 'Heisenberg',
    accentRgb: '56, 189, 248',
    accentHex: '#38BDF8',
    sourceKind: 'individual-png',
    sprites: WALTER_SPRITES,
    defaultSkinId: 'heisenberg',
    skins: [
      {
        id: 'heisenberg',
        label: 'Heisenberg',
        accentRgb: '56, 189, 248',
        accentHex: '#38BDF8',
        sourceKind: 'individual-png',
        sprites: WALTER_SPRITES,
      },
      {
        id: 'teacher',
        label: 'Prof (S1)',
        accentRgb: '134, 239, 172',
        accentHex: '#86EFAC',
        sourceKind: 'turnaround-5pose',
        sheetSrc: WALTER_TEACHER_SHEET,
        sprites: makeTurnaroundSprites(WALTER_TEACHER_SHEET),
      },
      {
        id: 'chem',
        label: 'Combi Jaune',
        accentRgb: '250, 204, 21',
        accentHex: '#FACC15',
        sourceKind: 'turnaround-5pose',
        sheetSrc: WALTER_CHEM_SHEET,
        sprites: makeTurnaroundSprites(WALTER_CHEM_SHEET),
      },
    ],
  },
  jesse: makeTurnaroundProfile({
    id: 'jesse',
    name: 'Jesse',
    role: 'Associé',
    accentRgb: '251, 191, 36',
    accentHex: '#FBBF24',
    sheetSrc: JESSE_SHEET,
    defaultSkinLabel: 'Sweat',
    extraSkins: [
      {
        id: 'chem',
        label: 'Combi Jaune',
        accentRgb: '250, 204, 21',
        accentHex: '#FACC15',
        sourceKind: 'turnaround-5pose',
        sheetSrc: JESSE_CHEM_SHEET,
      },
    ],
  }),
  gus: {
    id: 'gus',
    name: 'Gus',
    role: 'Parrain',
    accentRgb: '245, 158, 11',
    accentHex: '#F59E0B',
    sourceKind: 'individual-jpg',
    sprites: GUS_SPRITES,
    defaultSkinId: 'pollos',
    skins: [
      {
        id: 'pollos',
        label: 'Los Pollos',
        accentRgb: '245, 158, 11',
        accentHex: '#F59E0B',
        sourceKind: 'individual-jpg',
        sprites: GUS_SPRITES,
      },
      {
        id: 'suit',
        label: 'Costume Parrain',
        accentRgb: '148, 163, 184',
        accentHex: '#94A3B8',
        sourceKind: 'turnaround-5pose',
        sheetSrc: GUS_SUIT_SHEET,
        sprites: makeTurnaroundSprites(GUS_SUIT_SHEET),
      },
    ],
  },
  mike: makeTurnaroundProfile({
    id: 'mike',
    name: 'Mike',
    role: 'Nettoyeur',
    accentRgb: '148, 163, 184',
    accentHex: '#94A3B8',
    sheetSrc: MIKE_SHEET,
  }),
  saul: makeTurnaroundProfile({
    id: 'saul',
    name: 'Saul',
    role: 'Avocat',
    accentRgb: '248, 113, 113',
    accentHex: '#F87171',
    sheetSrc: SAUL_SHEET,
  }),
  hank: makeTurnaroundProfile({
    id: 'hank',
    name: 'Hank',
    role: 'DEA',
    accentRgb: '250, 204, 21',
    accentHex: '#FACC15',
    sheetSrc: HANK_SHEET,
    defaultSkinLabel: 'DEA',
    extraSkins: [
      {
        id: 'civil',
        label: 'Civil',
        accentRgb: '249, 115, 22',
        accentHex: '#F97316',
        sourceKind: 'turnaround-5pose',
        sheetSrc: HANK_CIVIL_SHEET,
      },
    ],
  }),
  gomie: makeTurnaroundProfile({
    id: 'gomie',
    name: 'Gomie',
    role: 'DEA',
    accentRgb: '217, 119, 6',
    accentHex: '#D97706',
    sheetSrc: GOMIE_SHEET,
  }),
  tuco: makeTurnaroundProfile({
    id: 'tuco',
    name: 'Tuco',
    role: 'Cartel',
    accentRgb: '56, 189, 248',
    accentHex: '#38BDF8',
    sheetSrc: TUCO_SHEET,
  }),
  skyler: makeTurnaroundProfile({
    id: 'skyler',
    name: 'Skyler',
    role: 'Comptable',
    accentRgb: '45, 212, 191',
    accentHex: '#2DD4BF',
    sheetSrc: SKYLER_SHEET,
  }),
  marie: makeTurnaroundProfile({
    id: 'marie',
    name: 'Marie',
    role: 'Violet',
    accentRgb: '192, 132, 252',
    accentHex: '#C084FC',
    sheetSrc: MARIE_SHEET,
  }),
  flynn: makeTurnaroundProfile({
    id: 'flynn',
    name: 'Flynn',
    role: 'Walter Jr.',
    accentRgb: '52, 211, 153',
    accentHex: '#34D399',
    sheetSrc: FLYNN_SHEET,
  }),
  hector: makeTurnaroundProfile({
    id: 'hector',
    name: 'Hector',
    role: 'Don',
    accentRgb: '245, 158, 11',
    accentHex: '#F59E0B',
    sheetSrc: HECTOR_SHEET,
  }),
  eladio: makeTurnaroundProfile({
    id: 'eladio',
    name: 'Don Eladio',
    role: 'Chef Cartel',
    accentRgb: '20, 184, 166',
    accentHex: '#14B8A6',
    sheetSrc: ELADIO_SHEET,
  }),
  cousin: makeTurnaroundProfile({
    id: 'cousin',
    name: 'Cousin',
    role: 'Cartel',
    accentRgb: '203, 213, 225',
    accentHex: '#CBD5E1',
    sheetSrc: COUSIN_SHEET,
  }),
  huell: makeTurnaroundProfile({
    id: 'huell',
    name: 'Huell',
    role: 'Garde du Corps',
    accentRgb: '34, 211, 238',
    accentHex: '#22D3EE',
    sheetSrc: HUELL_SHEET,
  }),
  lydia: makeTurnaroundProfile({
    id: 'lydia',
    name: 'Lydia',
    role: 'Madrigal',
    accentRgb: '217, 119, 6',
    accentHex: '#D97706',
    sheetSrc: LYDIA_SHEET,
  }),
  jane: makeTurnaroundProfile({
    id: 'jane',
    name: 'Jane',
    role: 'Artiste',
    accentRgb: '244, 114, 182',
    accentHex: '#F472B6',
    sheetSrc: JANE_SHEET,
  }),
  todd: makeTurnaroundProfile({
    id: 'todd',
    name: 'Todd',
    role: 'Désinsectiseur',
    accentRgb: '96, 165, 250',
    accentHex: '#60A5FA',
    sheetSrc: TODD_SHEET,
  }),
  jack: makeTurnaroundProfile({
    id: 'jack',
    name: 'Oncle Jack',
    role: 'Hors-la-loi',
    accentRgb: '163, 163, 163',
    accentHex: '#A3A3A3',
    sheetSrc: JACK_SHEET,
  }),
  skinnypete: makeTurnaroundProfile({
    id: 'skinnypete',
    name: 'Skinny Pete',
    role: 'Équipe',
    accentRgb: '148, 163, 184',
    accentHex: '#94A3B8',
    sheetSrc: SKINNYPETE_SHEET,
  }),
  badger: makeTurnaroundProfile({
    id: 'badger',
    name: 'Badger',
    role: 'Équipe',
    accentRgb: '248, 113, 113',
    accentHex: '#F87171',
    sheetSrc: BADGER_SHEET,
  }),
};

export function getCharacterSkin(
  charId: HeroCharacterId,
  skinId?: string,
): CharacterSkin {
  const profile = CHARACTER_PROFILES[charId];
  if (skinId) {
    const match = profile.skins.find((s) => s.id === skinId);
    if (match) return match;
  }
  return profile.skins[0];
}

export function getSkinCacheKey(charId: HeroCharacterId, skinId?: string): string {
  const skin = getCharacterSkin(charId, skinId);
  return `${charId}:${skin.id}`;
}

export const SPRITE_MANIFEST = WALTER_SPRITES;

export interface AnimationSettings {
  speed: number;
  scale: number;
  showShadow: boolean;
  showParticles: boolean;
  showCrystalGlow: boolean;
  showMotionTrail: boolean;
  soundEnabled: boolean;
}
