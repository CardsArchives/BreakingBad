import {
  DialogueChoice,
  PlayerProgressSave,
  SceneActor,
  SceneId,
  ScenePortal,
  SideQuestDef,
  StoryPhase,
  StoryQuest,
  WorldSceneDef,
} from '../types/gameWorld';
import { Direction8 } from '../types/hero';

const PROGRESS_STORAGE_KEY = 'breaking_pixels_solo_save_v5';

export const STORE_RESTOCK_COOLDOWN_MS = 45_000;
export const CAR_WASH_PRICE = 25_000;

export const WORLD_SCENES: Record<SceneId, WorldSceneDef> = {
  white_house: {
    id: 'white_house',
    name: 'Maison des White',
    subtitle: '308 Negra Arroyo Lane',
    imageSrc: '/src/assets/images/bb_white_house_v2_1797600921653.jpg',
    accentColor: '#38BDF8',
    walkMinX: 0.06,
    walkMaxX: 0.94,
    walkMinY: 0.26,
    walkMaxY: 0.89,
    spriteScaleFactor: 0.56,
    mapPos: { x: 0.22, y: 0.36 },
    obstacles: [
      { x1: 0.03, y1: 0.0, x2: 0.155, y2: 0.41 }, // Bedroom bed & nightstands
      { x1: 0.28, y1: 0.24, x2: 0.325, y2: 0.42 }, // Bedroom dresser & divider
      { x1: 0.03, y1: 0.41, x2: 0.215, y2: 0.68 }, // Bathroom block
      { x1: 0.03, y1: 0.68, x2: 0.09, y2: 0.90 }, // Closet left
      { x1: 0.265, y1: 0.58, x2: 0.325, y2: 0.81 }, // Hallway wall stub
      { x1: 0.325, y1: 0.33, x2: 0.395, y2: 0.48 }, // Living room TV stand
      { x1: 0.325, y1: 0.49, x2: 0.382, y2: 0.69 }, // Armchair & lamp table
      { x1: 0.45, y1: 0.51, x2: 0.542, y2: 0.598 }, // Coffee table
      { x1: 0.42, y1: 0.60, x2: 0.578, y2: 0.728 }, // Striped sofa
      { x1: 0.545, y1: 0.18, x2: 0.658, y2: 0.49 }, // Brick fireplace
      { x1: 0.658, y1: 0.22, x2: 0.695, y2: 0.61 }, // Phone wall divider (route below y: 0.61)
      { x1: 0.70, y1: 0.22, x2: 0.96, y2: 0.425 }, // Fridge, stove & upper cabinets
      { x1: 0.90, y1: 0.425, x2: 0.96, y2: 0.615 }, // Right kitchen sink
      { x1: 0.80, y1: 0.525, x2: 0.955, y2: 0.615 }, // Kitchen peninsula counter
      { x1: 0.74, y1: 0.67, x2: 0.915, y2: 0.85 }, // Oval dining table & chairs
    ],
    portals: [
      {
        id: 'wh-to-street',
        label: 'Sortir',
        x1: 0.46,
        y1: 0.79,
        x2: 0.54,
        y2: 0.90,
        targetScene: 'jp_wynne_school',
        spawnX: 0.50,
        spawnY: 0.79,
        spawnDir: 'N',
        markerX: 0.50,
        markerY: 0.83,
      },
      {
        id: 'wh-to-pool',
        label: 'Jardin & Piscine',
        x1: 0.415,
        y1: 0.25,
        x2: 0.525,
        y2: 0.36,
        targetScene: 'backyard_pool',
        spawnX: 0.215,
        spawnY: 0.52,
        spawnDir: 'S',
        markerX: 0.47,
        markerY: 0.32,
      },
    ],
    interactables: [
      {
        id: 'fridge',
        label: 'Prendre mon repas dans le frigo',
        x: 0.735,
        y: 0.46,
        radius: 0.085,
        requiredPhases: ['morning_fridge'],
      },
      {
        id: 'answer_home_phone',
        label: 'Répondre au téléphone rouge (Jesse)',
        x: 0.695,
        y: 0.635,
        radius: 0.095,
        requiredPhases: ['white_house_phone_call'],
      },
      {
        id: 'dining_table',
        label: 'Passer à table avec la famille',
        x: 0.715,
        y: 0.74,
        radius: 0.095,
        requiredPhases: ['family_dinner'],
      },
      {
        id: 'bedroom_door',
        label: 'Aller dormir',
        x: 0.255,
        y: 0.32,
        radius: 0.095,
        requiredPhases: ['go_to_sleep', 'sleep_for_jesse'],
      },
      {
        id: 'inspect_wh_tv',
        label: 'Allumer la télévision du salon',
        x: 0.36,
        y: 0.49,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_wh_diploma',
        label: 'Examiner la cheminée & photos',
        x: 0.54,
        y: 0.46,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_wh_coffee',
        label: 'Boire une tasse de café',
        x: 0.785,
        y: 0.46,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_wh_phone',
        label: 'Écouter le répondeur mural',
        x: 0.695,
        y: 0.635,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-skyler',
        charId: 'skyler',
        name: 'Skyler',
        role: 'Cuisine',
        kind: 'npc',
        x: 0.785,
        y: 0.50,
        dir: 'SW',
        dialogue: [
          "Bonjour Walt ! Le café vient de couler. N'oublie pas de prendre ton repas dans le frigo avant de partir au lycée J.P. Wynne !",
        ],
      },
      {
        id: 'npc-flynn',
        charId: 'flynn',
        name: 'Flynn',
        role: 'Salon',
        kind: 'npc',
        x: 0.40,
        y: 0.76,
        dir: 'N',
        dialogue: [
          "Salut p'pa ! Passe une bonne journée au lycée. On se voit ce soir pour dîner !",
        ],
      },
    ],
    collectibles: [],
  },

  jp_wynne_school: {
    id: 'jp_wynne_school',
    name: 'Lycée J.P. Wynne',
    subtitle: 'Salle de Chimie de Walter White',
    imageSrc: '/src/assets/images/bb_jp_wynne_classroom_1797447596344.jpg',
    accentColor: '#34D399',
    walkMinX: 0.11,
    walkMaxX: 0.89,
    walkMinY: 0.35,
    walkMaxY: 0.88,
    spriteScaleFactor: 0.44,
    mapPos: { x: 0.14, y: 0.55 },
    obstacles: [
      { x1: 0.36, y1: 0.27, x2: 0.64, y2: 0.37 },
      { x1: 0.18, y1: 0.42, x2: 0.29, y2: 0.50 },
      { x1: 0.36, y1: 0.42, x2: 0.46, y2: 0.50 },
      { x1: 0.54, y1: 0.42, x2: 0.64, y2: 0.50 },
      { x1: 0.71, y1: 0.42, x2: 0.82, y2: 0.50 },
      { x1: 0.16, y1: 0.54, x2: 0.27, y2: 0.63 },
      { x1: 0.35, y1: 0.54, x2: 0.46, y2: 0.63 },
      { x1: 0.54, y1: 0.54, x2: 0.65, y2: 0.63 },
      { x1: 0.72, y1: 0.54, x2: 0.84, y2: 0.63 },
      { x1: 0.14, y1: 0.67, x2: 0.26, y2: 0.76 },
      { x1: 0.34, y1: 0.67, x2: 0.45, y2: 0.76 },
      { x1: 0.55, y1: 0.67, x2: 0.66, y2: 0.76 },
      { x1: 0.74, y1: 0.67, x2: 0.86, y2: 0.76 },
    ],
    portals: [
      {
        id: 'school-to-home',
        label: 'Rentrer à la maison',
        x1: 0.45,
        y1: 0.83,
        x2: 0.55,
        y2: 0.90,
        targetScene: 'white_house',
        spawnX: 0.50,
        spawnY: 0.76,
        spawnDir: 'N',
        markerX: 0.50,
        markerY: 0.85,
      },
    ],
    interactables: [
      {
        id: 'teach_chemistry',
        label: 'Donner le cours de chimie',
        x: 0.50,
        y: 0.395,
        radius: 0.085,
        requiredPhases: ['teach_class'],
      },
      {
        id: 'school_gear_glassware',
        label: 'Prendre ballons & condenseurs (Tuto 1/3)',
        x: 0.50,
        y: 0.395,
        radius: 0.09,
        requiredPhases: ['steal_lab_gear'],
        hideIfGearCollected: 'gear-glassware',
      },
      {
        id: 'school_gear_masks',
        label: 'Prendre masques à gaz & gants (Tuto 2/3)',
        x: 0.155,
        y: 0.385,
        radius: 0.09,
        requiredPhases: ['steal_lab_gear'],
        hideIfGearCollected: 'gear-masks',
      },
      {
        id: 'school_gear_reagents',
        label: 'Prendre plaques chauffantes & réactifs (Tuto 3/3)',
        x: 0.805,
        y: 0.385,
        radius: 0.09,
        requiredPhases: ['steal_lab_gear'],
        hideIfGearCollected: 'gear-reagents',
      },
      {
        id: 'inspect_school_board',
        label: 'Observer le tableau périodique',
        x: 0.32,
        y: 0.37,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_school_shower',
        label: "Tester la douche d'urgence",
        x: 0.85,
        y: 0.38,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_teacher_papers',
        label: 'Lire les copies annotées',
        x: 0.66,
        y: 0.38,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [],
    collectibles: [],
  },

  backyard_pool: {
    id: 'backyard_pool',
    name: 'Jardin des White',
    subtitle: 'Barbecue & Piscine · 308 Negra Arroyo',
    imageSrc: '/src/assets/images/bb_white_house_backyard_1797419269487.jpg',
    accentColor: '#22D3EE',
    walkMinX: 0.05,
    walkMaxX: 0.96,
    walkMinY: 0.34,
    walkMaxY: 0.95,
    spriteScaleFactor: 0.56,
    mapPos: { x: 0.22, y: 0.16 },
    obstacles: [
      { x1: 0.0, y1: 0.0, x2: 0.135, y2: 0.48 },
      { x1: 0.29, y1: 0.0, x2: 0.37, y2: 0.49 },
      { x1: 0.095, y1: 0.65, x2: 0.245, y2: 0.89 },
      { x1: 0.275, y1: 0.785, x2: 0.34, y2: 0.90 },
      { x1: 0.505, y1: 0.365, x2: 0.895, y2: 0.815 },
    ],
    portals: [
      {
        id: 'pool-to-house',
        label: 'Rentrer dans la Maison',
        x1: 0.15,
        y1: 0.41,
        x2: 0.28,
        y2: 0.49,
        targetScene: 'white_house',
        spawnX: 0.47,
        spawnY: 0.40,
        spawnDir: 'S',
        markerX: 0.215,
        markerY: 0.45,
      },
      {
        id: 'pool-to-street',
        label: 'Portail vers la Rue',
        x1: 0.86,
        y1: 0.85,
        x2: 0.96,
        y2: 0.95,
        targetScene: 'albuquerque_hub',
        spawnX: 0.132,
        spawnY: 0.45,
        spawnDir: 'S',
        markerX: 0.91,
        markerY: 0.90,
      },
    ],
    interactables: [
      {
        id: 'inspect_pool_water',
        label: 'Observer la piscine turquoise',
        x: 0.47,
        y: 0.60,
        radius: 0.08,
        category: 'world',
      },
      {
        id: 'inspect_pool_grill',
        label: 'Examiner le barbecue Weber',
        x: 0.36,
        y: 0.83,
        radius: 0.08,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-hank-pool',
        charId: 'hank',
        skinId: 'civil',
        name: 'Hank',
        role: 'Beau-frère',
        kind: 'npc',
        x: 0.39,
        y: 0.62,
        dir: 'SW',
        dialogue: [
          "Hé Walt ! Un vrai temps de barbecue ce soir. Je profite de la soirée avant le boulot demain.",
        ],
      },
    ],
    collectibles: [],
  },

  albuquerque_hub: {
    id: 'albuquerque_hub',
    name: "Rue d'Albuquerque",
    subtitle: '308 Negra Arroyo · Save-On · Tuco · Saul · Los Pollos · Car Wash',
    imageSrc: '/src/assets/images/bb_albuquerque_street_1797419270927.jpg',
    accentColor: '#94A3B8',
    walkMinX: 0.03,
    walkMaxX: 0.98,
    walkMinY: 0.37,
    walkMaxY: 0.97,
    spriteScaleFactor: 0.28,
    mapPos: { x: 0.45, y: 0.40 },
    obstacles: [
      { x1: 0.19, y1: 0.31, x2: 0.265, y2: 0.355 },
      { x1: 0.05, y1: 0.68, x2: 0.272, y2: 0.905 },
      { x1: 0.77, y1: 0.74, x2: 1.0, y2: 1.0 },
    ],
    portals: [
      {
        id: 'hub-to-school',
        label: '← Lycée J.P. Wynne',
        x1: 0.01,
        y1: 0.46,
        x2: 0.08,
        y2: 0.67,
        targetScene: 'jp_wynne_school',
        spawnX: 0.50,
        spawnY: 0.78,
        spawnDir: 'N',
        markerX: 0.05,
        markerY: 0.56,
      },
      {
        id: 'hub-to-pinkman',
        label: 'Maison Pinkman',
        x1: 0.025,
        y1: 0.37,
        x2: 0.095,
        y2: 0.44,
        targetScene: 'pinkman_house',
        spawnX: 0.50,
        spawnY: 0.76,
        spawnDir: 'N',
        markerX: 0.06,
        markerY: 0.40,
      },
      {
        id: 'hub-to-house',
        label: 'Maison des White',
        x1: 0.105,
        y1: 0.37,
        x2: 0.165,
        y2: 0.43,
        targetScene: 'white_house',
        spawnX: 0.50,
        spawnY: 0.75,
        spawnDir: 'N',
        markerX: 0.132,
        markerY: 0.39,
      },
      {
        id: 'hub-to-market',
        label: 'Supermarché Save-On',
        x1: 0.275,
        y1: 0.38,
        x2: 0.345,
        y2: 0.44,
        targetScene: 'supermarket',
        spawnX: 0.50,
        spawnY: 0.75,
        spawnDir: 'N',
        markerX: 0.31,
        markerY: 0.40,
      },
      {
        id: 'hub-to-saul',
        label: 'Saul Goodman',
        x1: 0.39,
        y1: 0.38,
        x2: 0.45,
        y2: 0.44,
        targetScene: 'saul_office',
        spawnX: 0.50,
        spawnY: 0.84,
        spawnDir: 'N',
        markerX: 0.42,
        markerY: 0.40,
      },
      {
        id: 'hub-to-tuco',
        label: 'QG de Tuco',
        x1: 0.505,
        y1: 0.38,
        x2: 0.585,
        y2: 0.44,
        targetScene: 'tuco_hq',
        spawnX: 0.50,
        spawnY: 0.74,
        spawnDir: 'N',
        markerX: 0.545,
        markerY: 0.40,
      },
      {
        id: 'hub-to-pollos',
        label: 'Los Pollos Hermanos',
        x1: 0.65,
        y1: 0.38,
        x2: 0.71,
        y2: 0.44,
        targetScene: 'pollos_diner',
        spawnX: 0.50,
        spawnY: 0.76,
        spawnDir: 'N',
        markerX: 0.68,
        markerY: 0.40,
      },
      {
        id: 'hub-to-carwash',
        label: 'A1A Car Wash',
        x1: 0.82,
        y1: 0.38,
        x2: 0.90,
        y2: 0.44,
        targetScene: 'car_wash',
        spawnX: 0.42,
        spawnY: 0.84,
        spawnDir: 'N',
        markerX: 0.86,
        markerY: 0.40,
      },
      {
        id: 'hub-to-superlab',
        label: 'Superlabo (Lavandería)',
        x1: 0.20,
        y1: 0.905,
        x2: 0.265,
        y2: 0.965,
        targetScene: 'superlab',
        spawnX: 0.50,
        spawnY: 0.84,
        spawnDir: 'N',
        markerX: 0.23,
        markerY: 0.935,
      },
      {
        id: 'hub-to-desert',
        label: 'Désert & RV →',
        x1: 0.94,
        y1: 0.46,
        x2: 0.99,
        y2: 0.66,
        targetScene: 'desert_rv',
        spawnX: 0.15,
        spawnY: 0.78,
        spawnDir: 'NE',
        markerX: 0.96,
        markerY: 0.56,
      },
      {
        id: 'hub-to-junkyard',
        label: '↓ Casse Old Joe & Sud',
        x1: 0.51,
        y1: 0.90,
        x2: 0.66,
        y2: 0.98,
        targetScene: 'junkyard',
        spawnX: 0.48,
        spawnY: 0.84,
        spawnDir: 'N',
        markerX: 0.58,
        markerY: 0.94,
      },
    ],
    interactables: [
      {
        id: 'inspect_saul_bench',
        label: 'Lire le banc public « Better Call Saul »',
        x: 0.45,
        y: 0.53,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_lavanderia_door',
        label: 'Observer les conduits de la Lavandería',
        x: 0.11,
        y: 0.945,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-badger',
        charId: 'badger',
        name: 'Badger',
        role: 'Quartier Nord',
        kind: 'npc',
        x: 0.31,
        y: 0.47,
        dir: 'S',
        dialogue: [
          "Yo M. White ! Los Pollos Hermanos sert son poulet croustillant plus loin sur l'avenue, et on fait tourner la came dès que t'es prêt !",
        ],
      },
      {
        id: 'npc-skinnypete',
        charId: 'skinnypete',
        name: 'Skinny Pete',
        role: 'Carrefour Sud',
        kind: 'npc',
        x: 0.49,
        y: 0.70,
        dir: 'NW',
        dialogue: [
          "Église mec ! Dès qu'on écoule ton produit dans la rue, on te ramène les liasses au bout d'un moment.",
        ],
      },
    ],
    collectibles: [],
  },

  tuco_hq: {
    id: 'tuco_hq',
    name: 'QG de Tuco Salamanca',
    subtitle: 'Loft du Cartel · Avenue Centrale',
    imageSrc: '/src/assets/images/bb_tuco_hq_1797600923898.jpg',
    accentColor: '#EF4444',
    walkMinX: 0.12,
    walkMaxX: 0.85,
    walkMinY: 0.34,
    walkMaxY: 0.87,
    spriteScaleFactor: 0.58,
    mapPos: { x: 0.50, y: 0.17 },
    obstacles: [
      { x1: 0.37, y1: 0.33, x2: 0.63, y2: 0.57 }, // Boss mahogany desk
      { x1: 0.05, y1: 0.64, x2: 0.27, y2: 0.90 }, // Cardboard boxes stack
      { x1: 0.84, y1: 0.35, x2: 0.96, y2: 0.78 }, // Olive sofa
    ],
    portals: [
      {
        id: 'tuco-to-hub',
        label: 'Sortir sur l’Avenue',
        x1: 0.43,
        y1: 0.76,
        x2: 0.57,
        y2: 0.89,
        targetScene: 'albuquerque_hub',
        spawnX: 0.545,
        spawnY: 0.48,
        spawnDir: 'S',
        markerX: 0.50,
        markerY: 0.83,
      },
    ],
    interactables: [
      {
        id: 'inspect_tuco_desk',
        label: 'Examiner la balance & le couteau Bowie',
        x: 0.50,
        y: 0.60,
        radius: 0.085,
        category: 'world',
      },
      {
        id: 'inspect_tuco_bag',
        label: 'Inspecter le sac de frappe',
        x: 0.16,
        y: 0.42,
        radius: 0.08,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-tuco-hq',
        charId: 'tuco',
        name: 'Tuco Salamanca',
        role: 'Chef Local Cartel',
        kind: 'npc',
        x: 0.68,
        y: 0.48,
        dir: 'SW',
        dialogue: [
          "TIGHT, TIGHT, TIGHT !! Ici c'est chez moi. Si t'as du poids et des tripes, pose ton sac sur le bureau !",
        ],
      },
      {
        id: 'npc-nodoze',
        charId: 'cousin',
        name: 'No-Doze',
        role: 'Bras Droit de Tuco',
        kind: 'npc',
        x: 0.30,
        y: 0.48,
        dir: 'SE',
        dialogue: [
          "Tu fais pas de gestes brusques devant le patron. Garde les mains bien en vue.",
        ],
      },
    ],
    collectibles: [],
  },

  pinkman_house: {
    id: 'pinkman_house',
    name: 'Maison des Pinkman',
    subtitle: 'Résidence des Parents de Jesse',
    imageSrc: '/src/assets/images/bb_pinkman_house_1797600925646.jpg',
    accentColor: '#38BDF8',
    walkMinX: 0.12,
    walkMaxX: 0.92,
    walkMinY: 0.38,
    walkMaxY: 0.88,
    spriteScaleFactor: 0.54,
    mapPos: { x: 0.12, y: 0.28 },
    obstacles: [
      { x1: 0.02, y1: 0.02, x2: 0.31, y2: 0.77 }, // Oak staircase
      { x1: 0.33, y1: 0.22, x2: 0.455, y2: 0.41 }, // Upright piano
      { x1: 0.60, y1: 0.05, x2: 0.72, y2: 0.45 }, // Living fireplace
      { x1: 0.38, y1: 0.44, x2: 0.60, y2: 0.72 }, // Rug sofas & coffee table
      { x1: 0.71, y1: 0.05, x2: 0.755, y2: 0.76 }, // Dining wall partition
      { x1: 0.76, y1: 0.10, x2: 0.96, y2: 0.38 }, // Kitchen cabinets
      { x1: 0.80, y1: 0.54, x2: 0.92, y2: 0.81 }, // Dining room oak table
    ],
    portals: [
      {
        id: 'pinkman-to-hub',
        label: 'Sortir sur l’Avenue',
        x1: 0.45,
        y1: 0.78,
        x2: 0.55,
        y2: 0.89,
        targetScene: 'albuquerque_hub',
        spawnX: 0.07,
        spawnY: 0.46,
        spawnDir: 'S',
        markerX: 0.50,
        markerY: 0.84,
      },
    ],
    interactables: [
      {
        id: 'inspect_pinkman_piano',
        label: 'Examiner le piano droit de Jesse',
        x: 0.36,
        y: 0.44,
        radius: 0.08,
        category: 'world',
      },
      {
        id: 'inspect_pinkman_photos',
        label: 'Regarder les photos de famille dans l’escalier',
        x: 0.24,
        y: 0.80,
        radius: 0.08,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-jesse-home',
        charId: 'jesse',
        skinId: 'classic',
        name: 'Jesse',
        role: 'Salon des Parents',
        kind: 'npc',
        x: 0.48,
        y: 0.76,
        dir: 'N',
        dialogue: [
          "Putain M. White... Le camping-car est en cendres dans le désert avec Tuco, mais on a survécu à son gaz de phosphine !",
        ],
      },
      {
        id: 'npc-mrs-pinkman',
        charId: 'marie',
        name: 'Diane Pinkman',
        role: 'Mère de Jesse',
        kind: 'npc',
        x: 0.83,
        y: 0.46,
        dir: 'SW',
        dialogue: [
          "Jesse est rentré cette nuit épuisé. Ne recommencez pas vos ennuis dans cette maison.",
        ],
      },
    ],
    collectibles: [],
  },

  saul_office: {
    id: 'saul_office',
    name: 'Cabinet de Saul Goodman',
    subtitle: 'Avocat Criminel · "We the People"',
    imageSrc: '/src/assets/images/bb_saul_office_interior_1797419269612.jpg',
    accentColor: '#F87171',
    walkMinX: 0.16,
    walkMaxX: 0.85,
    walkMinY: 0.41,
    walkMaxY: 0.95,
    spriteScaleFactor: 0.54,
    mapPos: { x: 0.39, y: 0.25 },
    obstacles: [
      { x1: 0.405, y1: 0.40, x2: 0.595, y2: 0.65 },
      { x1: 0.70, y1: 0.40, x2: 0.85, y2: 0.74 },
      { x1: 0.16, y1: 0.42, x2: 0.225, y2: 0.76 },
    ],
    portals: [
      {
        id: 'saul-to-hub',
        label: 'Sortir sur la Rue',
        x1: 0.40,
        y1: 0.88,
        x2: 0.60,
        y2: 0.97,
        targetScene: 'albuquerque_hub',
        spawnX: 0.42,
        spawnY: 0.47,
        spawnDir: 'S',
        markerX: 0.50,
        markerY: 0.92,
      },
    ],
    interactables: [
      {
        id: 'launder_saul_cash',
        label: 'Blanchir ton Cash Sale via Saul (15% frais)',
        x: 0.44,
        y: 0.685,
        radius: 0.085,
        category: 'activity',
      },
      {
        id: 'inspect_saul_constitution',
        label: 'Lire le mur « We the People »',
        x: 0.55,
        y: 0.685,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_saul_burners',
        label: 'Ouvrir le tiroir de téléphones prépayés',
        x: 0.655,
        y: 0.52,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [{ id: 'pr-saul-cash', kind: 'cash-pallet', x: 0.65, y: 0.76 }],
    actors: [
      {
        id: 'npc-saul',
        charId: 'saul',
        name: 'Saul Goodman',
        role: 'Avocat Criminel',
        kind: 'npc',
        x: 0.35,
        y: 0.56,
        dir: 'SE',
        dialogue: [
          "Vous avez des soucis avec la justice ? Better Call Saul ! Pour blanchir votre empire proprement, rachetons le A1A Car Wash et dégageons Bogdan !",
        ],
      },
      {
        id: 'npc-huell',
        charId: 'huell',
        name: 'Huell',
        role: 'Sécurité',
        kind: 'npc',
        x: 0.27,
        y: 0.48,
        dir: 'S',
        dialogue: [
          "Patron dit qu'on touche pas aux liasses près des classeurs. Raisonnablement satisfait.",
        ],
      },
    ],
    collectibles: [
      {
        id: 'col-saul-1',
        kind: 'cash',
        label: 'Dossier Offshore',
        valueCash: 2500,
        x: 0.65,
        y: 0.62,
      },
    ],
  },

  pollos_diner: {
    id: 'pollos_diner',
    name: 'Los Pollos Hermanos',
    subtitle: 'Poulet Frit Sud-Ouest · Albuquerque',
    imageSrc: '/src/assets/images/bb_pollos_diner_v2_1797600924553.jpg',
    accentColor: '#F59E0B',
    walkMinX: 0.14,
    walkMaxX: 0.86,
    walkMinY: 0.41,
    walkMaxY: 0.88,
    spriteScaleFactor: 0.54,
    mapPos: { x: 0.62, y: 0.25 },
    obstacles: [
      { x1: 0.29, y1: 0.24, x2: 0.66, y2: 0.405 }, // Front counter & kitchen
      { x1: 0.04, y1: 0.22, x2: 0.225, y2: 0.89 }, // Left dining booths
      { x1: 0.775, y1: 0.22, x2: 0.96, y2: 0.89 }, // Right dining booths
      { x1: 0.265, y1: 0.48, x2: 0.425, y2: 0.70 }, // Center-left booths
      { x1: 0.16, y1: 0.72, x2: 0.38, y2: 0.90 }, // Front-left booths
      { x1: 0.575, y1: 0.48, x2: 0.735, y2: 0.70 }, // Center-right booths
      { x1: 0.62, y1: 0.72, x2: 0.84, y2: 0.90 }, // Front-right booths
    ],
    portals: [
      {
        id: 'pollos-to-hub',
        label: 'Sortir sur la Rue',
        x1: 0.44,
        y1: 0.77,
        x2: 0.56,
        y2: 0.89,
        targetScene: 'albuquerque_hub',
        spawnX: 0.68,
        spawnY: 0.47,
        spawnDir: 'S',
        markerX: 0.50,
        markerY: 0.84,
      },
    ],
    interactables: [
      {
        id: 'eat_pollos_chicken',
        label: 'Commander le Menu Seau Pollos ($25)',
        x: 0.46,
        y: 0.44,
        radius: 0.085,
        category: 'activity',
      },
      {
        id: 'inspect_pollos_bucket',
        label: 'Observer la cuisine "Employees Only"',
        x: 0.71,
        y: 0.44,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-pollos-cashier',
        charId: 'lydia',
        name: 'Cynthia',
        role: 'Caissière Los Pollos',
        kind: 'npc',
        x: 0.42,
        y: 0.43,
        dir: 'S',
        dialogue: [
          "Bonjour et bienvenue chez Los Pollos Hermanos ! Souhaitez-vous un menu épicé ou nos célèbres frites signature ?",
        ],
      },
      {
        id: 'npc-gus-pollos',
        charId: 'gus',
        skinId: 'pollos',
        name: 'Gustavo Fring',
        role: 'Directeur Los Pollos',
        kind: 'npc',
        x: 0.56,
        y: 0.43,
        dir: 'S',
        dialogue: [
          "Bienvenue à Los Pollos Hermanos. Un chimiste de votre calibre n'a plus à bricoler dans un van.",
        ],
      },
      {
        id: 'npc-gomie',
        charId: 'gomie',
        name: 'Gomie',
        role: 'Agent DEA',
        kind: 'npc',
        x: 0.25,
        y: 0.45,
        dir: 'E',
        dialogue: [
          "Le poulet frit ici est imbattable. Hank cherche toujours son mystérieux fournisseur, moi je profite juste du menu épicé.",
        ],
      },
    ],
    collectibles: [],
  },

  car_wash: {
    id: 'car_wash',
    name: 'A1A Car Wash',
    subtitle: 'Station de Lavage & Caisse',
    imageSrc: '/src/assets/images/map_car_wash_1797365713816.jpg',
    accentColor: '#34D399',
    walkMinX: 0.08,
    walkMaxX: 0.94,
    walkMinY: 0.36,
    walkMaxY: 0.95,
    spriteScaleFactor: 0.45,
    mapPos: { x: 0.74, y: 0.25 },
    obstacles: [
      { x1: 0.535, y1: 0.26, x2: 0.735, y2: 0.475 },
      { x1: 0.525, y1: 0.825, x2: 0.595, y2: 0.96 },
    ],
    portals: [
      {
        id: 'carwash-to-hub',
        label: 'Retour Rue Principale',
        x1: 0.28,
        y1: 0.88,
        x2: 0.52,
        y2: 0.97,
        targetScene: 'albuquerque_hub',
        spawnX: 0.86,
        spawnY: 0.47,
        spawnDir: 'S',
        markerX: 0.40,
        markerY: 0.92,
      },
    ],
    interactables: [
      {
        id: 'wash_cars_launder',
        label: 'Blanchir à la caisse A1A Car Wash (0% frais)',
        x: 0.28,
        y: 0.66,
        radius: 0.085,
        category: 'activity',
      },
      {
        id: 'inspect_carwash_tunnel',
        label: 'Observer les rouleaux & le billet encadré',
        x: 0.50,
        y: 0.46,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [{ id: 'pr-cw-cash', kind: 'cash-pallet', x: 0.22, y: 0.62 }],
    actors: [
      {
        id: 'npc-bogdan',
        charId: 'jack',
        name: 'Bogdan Wolynetz',
        role: 'Propriétaire A1A',
        kind: 'npc',
        x: 0.30,
        y: 0.58,
        dir: 'S',
        dialogue: [
          "Walter ! Tu viens laver des jantes ou tu as $25 000 propres pour racheter mon Car Wash ?",
        ],
      },
      {
        id: 'npc-marie',
        charId: 'marie',
        name: 'Marie',
        role: 'Cliente VIP',
        kind: 'npc',
        x: 0.38,
        y: 0.45,
        dir: 'S',
        dialogue: [
          "Une station de lavage flambant neuve ! Si seulement il y avait plus de violet sur l'enseigne...",
        ],
      },
    ],
    collectibles: [],
  },

  superlab: {
    id: 'superlab',
    name: 'Le Superlabo Souterrain',
    subtitle: 'Laboratoire 99,1 % · Sous la Laverie',
    imageSrc: '/src/assets/images/map_superlab_1797354221764.jpg',
    accentColor: '#38BDF8',
    walkMinX: 0.14,
    walkMaxX: 0.84,
    walkMinY: 0.52,
    walkMaxY: 0.95,
    spriteScaleFactor: 0.54,
    mapPos: { x: 0.20, y: 0.68 },
    obstacles: [
      { x1: 0.12, y1: 0.38, x2: 0.295, y2: 0.56 },
      { x1: 0.05, y1: 0.63, x2: 0.20, y2: 0.88 },
      { x1: 0.77, y1: 0.52, x2: 0.95, y2: 0.88 },
    ],
    portals: [
      {
        id: 'lab-to-hub',
        label: 'Remonter à la Rue',
        x1: 0.43,
        y1: 0.88,
        x2: 0.57,
        y2: 0.97,
        targetScene: 'albuquerque_hub',
        spawnX: 0.30,
        spawnY: 0.91,
        spawnDir: 'E',
        markerX: 0.50,
        markerY: 0.92,
      },
    ],
    interactables: [
      {
        id: 'cook_superlab_crystal',
        label: 'Cuisiner au Superlabo (Combi Jaune)',
        x: 0.49,
        y: 0.66,
        radius: 0.10,
        category: 'story',
        requiredPhases: ['superlab_yellow_cook', 'post_raid_unlocked'],
      },
      {
        id: 'catch_superlab_fly',
        label: 'Chasser la Mouche contaminante',
        x: 0.62,
        y: 0.72,
        radius: 0.08,
        category: 'activity',
      },
      {
        id: 'inspect_lab_camera',
        label: 'Observer la caméra de Gus',
        x: 0.24,
        y: 0.62,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [
      { id: 'pr-lab-crystal', kind: 'crystal-table', x: 0.49, y: 0.62 },
      { id: 'pr-lab-drum', kind: 'hazard-drum', x: 0.24, y: 0.82 },
    ],
    actors: [
      {
        id: 'npc-jesse-lab',
        charId: 'jesse',
        skinId: 'chem',
        name: 'Jesse (Combi)',
        role: 'Cuves du Superlabo',
        kind: 'npc',
        x: 0.34,
        y: 0.67,
        dir: 'E',
        dialogue: [
          "Yeah, science !! On a enfin les combis jaunes et les vraies cuves de Gus ! Approche de la table centrale (F) pour sortir une cuvée à 99,1 % !",
        ],
      },
      {
        id: 'npc-cousin-lab',
        charId: 'cousin',
        name: 'Leonel',
        role: 'Surveillance Cartel',
        kind: 'npc',
        x: 0.68,
        y: 0.68,
        dir: 'W',
        dialogue: [
          "Continue de cuisiner pour Gus... Le Cartel surveille chaque gramme produit ici.",
        ],
      },
    ],
    collectibles: [
      { id: 'col-lab-1', kind: 'crystal', label: 'Cristal 99,1% #1', valueCash: 5000, x: 0.28, y: 0.58 },
      { id: 'col-lab-2', kind: 'crystal', label: 'Cristal 99,1% #2', valueCash: 5000, x: 0.70, y: 0.60 },
      { id: 'col-lab-3', kind: 'crystal', label: 'Cristal 99,1% #3', valueCash: 5000, x: 0.62, y: 0.82 },
    ],
  },

  desert_rv: {
    id: 'desert_rv',
    name: "Désert de To'hajiilee",
    subtitle: 'Camping-Car du Cook',
    imageSrc: '/src/assets/images/map_desert_rv_1797354218914.jpg',
    accentColor: '#FBBF24',
    walkMinX: 0.04,
    walkMaxX: 0.97,
    walkMinY: 0.25,
    walkMaxY: 0.94,
    spriteScaleFactor: 0.30,
    mapPos: { x: 0.86, y: 0.42 },
    obstacles: [
      { x1: 0.055, y1: 0.05, x2: 0.385, y2: 0.315 },
      { x1: 0.06, y1: 0.315, x2: 0.125, y2: 0.395 },
      { x1: 0.135, y1: 0.425, x2: 0.172, y2: 0.475 },
      { x1: 0.182, y1: 0.395, x2: 0.245, y2: 0.455 },
      { x1: 0.282, y1: 0.39, x2: 0.342, y2: 0.445 },
      { x1: 0.355, y1: 0.335, x2: 0.42, y2: 0.395 },
      { x1: 0.895, y1: 0.20, x2: 0.98, y2: 0.36 },
    ],
    portals: [
      {
        id: 'rv-to-interior',
        label: 'Entrer dans le Van',
        x1: 0.245,
        y1: 0.315,
        x2: 0.335,
        y2: 0.38,
        targetScene: 'rv_interior',
        spawnX: 0.35,
        spawnY: 0.56,
        spawnDir: 'N',
        markerX: 0.29,
        markerY: 0.35,
      },
      {
        id: 'rv-to-hub',
        label: '← Retour Albuquerque',
        x1: 0.02,
        y1: 0.68,
        x2: 0.11,
        y2: 0.92,
        targetScene: 'albuquerque_hub',
        spawnX: 0.90,
        spawnY: 0.56,
        spawnDir: 'W',
        markerX: 0.06,
        markerY: 0.80,
      },
      {
        id: 'rv-to-railroad',
        label: 'Voie Ferrée →',
        x1: 0.88,
        y1: 0.48,
        x2: 0.98,
        y2: 0.78,
        targetScene: 'railroad',
        spawnX: 0.14,
        spawnY: 0.68,
        spawnDir: 'E',
        markerX: 0.93,
        markerY: 0.63,
      },
    ],
    interactables: [
      {
        id: 'inspect_rv_barrels',
        label: 'Inspecter les fûts de précurseur',
        x: 0.215,
        y: 0.49,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_rv_table',
        label: 'Observer la table de campement',
        x: 0.315,
        y: 0.48,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-jesse-rv',
        charId: 'jesse',
        skinId: 'classic',
        name: 'Jesse',
        role: 'Au Camping-Car',
        kind: 'npc',
        x: 0.46,
        y: 0.43,
        dir: 'SW',
        dialogue: [
          "Yo M. White !! Le camping-car est bien planqué loin des regards dans le désert ! Passe par la porte sous l'auvent pour cuisiner quand tu veux.",
        ],
      },
    ],
    collectibles: [],
  },

  rv_interior: {
    id: 'rv_interior',
    name: 'Intérieur du Camping-Car',
    subtitle: 'Laboratoire Mobile · Fleetwood Bounder',
    imageSrc: '/src/assets/images/bb_rv_interior_v2_1797600922757.jpg',
    accentColor: '#F59E0B',
    walkMinX: 0.19,
    walkMaxX: 0.89,
    walkMinY: 0.44,
    walkMaxY: 0.70,
    spriteScaleFactor: 0.62,
    mapPos: { x: 0.86, y: 0.24 },
    obstacles: [
      { x1: 0.14, y1: 0.20, x2: 0.295, y2: 0.72 }, // Captain seats left
      { x1: 0.395, y1: 0.26, x2: 0.555, y2: 0.50 }, // Empty formica workbench
      { x1: 0.555, y1: 0.26, x2: 0.77, y2: 0.545 }, // Tan dinette booth
      { x1: 0.775, y1: 0.20, x2: 0.875, y2: 0.49 }, // Bathroom door corner
      { x1: 0.885, y1: 0.43, x2: 0.96, y2: 0.61 }, // Propane cylinder
      { x1: 0.415, y1: 0.61, x2: 0.96, y2: 0.76 }, // Bottom stove, fridge, sink counter
    ],
    portals: [
      {
        id: 'rv-int-to-desert',
        label: 'Sortir du Van',
        x1: 0.30,
        y1: 0.57,
        x2: 0.405,
        y2: 0.70,
        targetScene: 'desert_rv',
        spawnX: 0.285,
        spawnY: 0.40,
        spawnDir: 'S',
        markerX: 0.352,
        markerY: 0.64,
      },
    ],
    interactables: [
      {
        id: 'setup_rv_lab',
        label: 'Installer le matériel de chimie',
        x: 0.475,
        y: 0.535,
        radius: 0.095,
        requiredPhases: ['return_gear_to_rv'],
      },
      {
        id: 'cook_rv_crystal',
        label: 'Cuisiner le Crystal Meth (1 kit requis)',
        x: 0.475,
        y: 0.535,
        radius: 0.095,
        requiredPhases: [
          'cook_first_crystal',
          'sell_crystal_street',
          'tuco_hq_jesse_robbed',
          'prep_fulminate',
          'tuco_hq_boom',
          'tuco_biz_deals',
          'saul_laundering',
          'buy_car_wash',
          'tuco_kidnap_rv_cook',
          'pinkman_house_visit',
          'gus_pollos_heist',
          'superlab_yellow_cook',
          'post_raid_unlocked',
        ],
      },
      {
        id: 'inspect_rv_dash',
        label: 'Examiner la porte aux impacts de balles',
        x: 0.35,
        y: 0.55,
        radius: 0.075,
        category: 'world',
      },
      {
        id: 'inspect_rv_sink',
        label: 'Purger l’évier & le propane du camping-car',
        x: 0.85,
        y: 0.57,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-jesse-inside',
        charId: 'jesse',
        skinId: 'classic',
        name: 'Jesse',
        role: 'Labo du Van',
        kind: 'npc',
        x: 0.64,
        y: 0.57,
        dir: 'W',
        dialogue: [
          "Yeah, science !! Pose ton matos sur l'établi juste ici et surveille le niveau de nos fournitures !",
        ],
      },
    ],
    collectibles: [],
  },

  supermarket: {
    id: 'supermarket',
    name: 'Supermarché & Pharmacie',
    subtitle: 'Save-On · Produits & Ravitaillement',
    imageSrc: '/src/assets/images/bb_supermarket_interior_1797503214654.jpg',
    accentColor: '#34D399',
    walkMinX: 0.115,
    walkMaxX: 0.865,
    walkMinY: 0.28,
    walkMaxY: 0.825,
    spriteScaleFactor: 0.50,
    mapPos: { x: 0.34, y: 0.16 },
    obstacles: [
      { x1: 0.10, y1: 0.24, x2: 0.31, y2: 0.365 },
      { x1: 0.59, y1: 0.20, x2: 0.89, y2: 0.315 },
      { x1: 0.425, y1: 0.38, x2: 0.77, y2: 0.485 },
      { x1: 0.405, y1: 0.525, x2: 0.77, y2: 0.65 },
      { x1: 0.145, y1: 0.65, x2: 0.33, y2: 0.81 },
      { x1: 0.73, y1: 0.72, x2: 0.84, y2: 0.83 },
    ],
    portals: [
      {
        id: 'market-to-rv',
        label: 'Sortir (EXIT)',
        x1: 0.43,
        y1: 0.78,
        x2: 0.57,
        y2: 0.84,
        targetScene: 'albuquerque_hub',
        spawnX: 0.31,
        spawnY: 0.48,
        spawnDir: 'S',
        markerX: 0.50,
        markerY: 0.80,
      },
    ],
    interactables: [
      {
        id: 'market_pseudo',
        label: 'Prendre pseudoéphédrine (Pharmacie)',
        x: 0.22,
        y: 0.395,
        radius: 0.085,
        requiredPhases: ['jesse_supermarket'],
        hideIfSupplyCollected: 'sup-pseudo',
      },
      {
        id: 'market_lithium',
        label: 'Prendre piles au lithium & allumettes',
        x: 0.63,
        y: 0.34,
        radius: 0.085,
        requiredPhases: ['jesse_supermarket'],
        hideIfSupplyCollected: 'sup-lithium',
      },
      {
        id: 'market_solvent',
        label: 'Prendre combustible camping & solvant',
        x: 0.76,
        y: 0.34,
        radius: 0.085,
        requiredPhases: ['jesse_supermarket'],
        hideIfSupplyCollected: 'sup-solvent',
      },
      {
        id: 'market_buy_shop',
        label: 'ComptoirSave-On · Acheter Précurseurs / Mercure Fulminé',
        x: 0.24,
        y: 0.60,
        radius: 0.095,
        category: 'activity',
        requiredPhases: [
          'cook_first_crystal',
          'sell_crystal_street',
          'tuco_hq_jesse_robbed',
          'prep_fulminate',
          'tuco_hq_boom',
          'tuco_biz_deals',
          'saul_laundering',
          'buy_car_wash',
          'tuco_kidnap_rv_cook',
          'pinkman_house_visit',
          'gus_pollos_heist',
          'superlab_yellow_cook',
          'post_raid_unlocked',
        ],
      },
      {
        id: 'inspect_market_checkout',
        label: 'Observer les caméras & caisses',
        x: 0.36,
        y: 0.73,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-store-clerk',
        charId: 'todd',
        name: 'Caissier Save-On',
        role: 'Approvisionnement',
        kind: 'npc',
        x: 0.20,
        y: 0.60,
        dir: 'E',
        dialogue: [
          "On limite les quantités de décongestionnant et de produits par client ! Reviens après réassort si tu as déjà pris ton quota.",
        ],
      },
    ],
    collectibles: [],
  },

  junkyard: {
    id: 'junkyard',
    name: "Casse Auto d'Old Joe",
    subtitle: 'Ferrailleur · Aimant Industriel',
    imageSrc: '/src/assets/images/map_junkyard_1797365713102.jpg',
    accentColor: '#94A3B8',
    walkMinX: 0.10,
    walkMaxX: 0.90,
    walkMinY: 0.45,
    walkMaxY: 0.95,
    spriteScaleFactor: 0.48,
    mapPos: { x: 0.48, y: 0.68 },
    obstacles: [{ x1: 0.10, y1: 0.36, x2: 0.27, y2: 0.47 }],
    portals: [
      {
        id: 'junk-to-hub',
        label: '↑ Retour Albuquerque',
        x1: 0.39,
        y1: 0.88,
        x2: 0.56,
        y2: 0.97,
        targetScene: 'albuquerque_hub',
        spawnX: 0.58,
        spawnY: 0.85,
        spawnDir: 'N',
        markerX: 0.475,
        markerY: 0.92,
      },
      {
        id: 'junk-to-railroad',
        label: 'Voie Ferrée →',
        x1: 0.84,
        y1: 0.64,
        x2: 0.95,
        y2: 0.84,
        targetScene: 'railroad',
        spawnX: 0.14,
        spawnY: 0.68,
        spawnDir: 'E',
        markerX: 0.89,
        markerY: 0.74,
      },
      {
        id: 'junk-to-eladio',
        label: '← Hacienda Eladio',
        x1: 0.06,
        y1: 0.68,
        x2: 0.16,
        y2: 0.86,
        targetScene: 'eladio_villa',
        spawnX: 0.50,
        spawnY: 0.84,
        spawnDir: 'N',
        markerX: 0.11,
        markerY: 0.77,
      },
    ],
    interactables: [
      {
        id: 'use_junkyard_magnet',
        label: "Activer l'électroaimant industriel",
        x: 0.31,
        y: 0.54,
        radius: 0.085,
        category: 'activity',
      },
      {
        id: 'inspect_crusher',
        label: "Observer la presse d'Old Joe",
        x: 0.74,
        y: 0.56,
        radius: 0.08,
        category: 'world',
      },
    ],
    props: [{ id: 'pr-junk-barrel', kind: 'blue-barrel', x: 0.28, y: 0.64 }],
    actors: [
      {
        id: 'npc-mike',
        charId: 'mike',
        name: 'Mike',
        role: 'Nettoyeur',
        kind: 'npc',
        x: 0.35,
        y: 0.66,
        dir: 'E',
        dialogue: [
          "Aucune demi-mesure, Walter. Récupère les bobines magnétiques ici, puis surveille la voie ferrée ou le Mexique.",
        ],
      },
      {
        id: 'npc-tuco-junkyard',
        charId: 'tuco',
        name: 'Tuco Salamanca',
        role: 'Distributeur Cartel',
        kind: 'npc',
        x: 0.62,
        y: 0.64,
        dir: 'W',
        dialogue: [
          "TIGHT, TIGHT, TIGHT !! Ramène-moi encore du bleu, Heisenberg !",
        ],
      },
    ],
    collectibles: [
      { id: 'col-junk-1', kind: 'coil', label: 'Bobine Aimant #1', valueCash: 2500, x: 0.44, y: 0.52 },
      { id: 'col-junk-2', kind: 'coil', label: 'Bobine Aimant #2', valueCash: 2500, x: 0.76, y: 0.76 },
    ],
  },

  railroad: {
    id: 'railroad',
    name: 'Voie Ferrée du Désert',
    subtitle: 'Train de Méthylamine',
    imageSrc: '/src/assets/images/map_railroad_heist_1797365712784.jpg',
    accentColor: '#EAB308',
    walkMinX: 0.08,
    walkMaxX: 0.90,
    walkMinY: 0.40,
    walkMaxY: 0.94,
    spriteScaleFactor: 0.48,
    mapPos: { x: 0.80, y: 0.68 },
    obstacles: [{ x1: 0.42, y1: 0.20, x2: 0.70, y2: 0.375 }],
    portals: [
      {
        id: 'rail-to-rv',
        label: '← Désert & RV',
        x1: 0.05,
        y1: 0.56,
        x2: 0.15,
        y2: 0.80,
        targetScene: 'desert_rv',
        spawnX: 0.85,
        spawnY: 0.63,
        spawnDir: 'W',
        markerX: 0.10,
        markerY: 0.68,
      },
      {
        id: 'rail-to-eladio',
        label: '↓ Hacienda Eladio',
        x1: 0.43,
        y1: 0.88,
        x2: 0.58,
        y2: 0.97,
        targetScene: 'eladio_villa',
        spawnX: 0.50,
        spawnY: 0.84,
        spawnDir: 'N',
        markerX: 0.505,
        markerY: 0.92,
      },
    ],
    interactables: [
      {
        id: 'grab_methylamine',
        label: 'Récupérer la Méthylamine du train',
        x: 0.68,
        y: 0.54,
        radius: 0.10,
        requiredPhases: ['gus_pollos_heist'],
      },
      {
        id: 'refill_methylamine',
        label: 'Siphonner 2 fûts de méthylamine',
        x: 0.68,
        y: 0.54,
        radius: 0.10,
        category: 'activity',
        requiredPhases: ['superlab_yellow_cook', 'post_raid_unlocked'],
      },
    ],
    props: [{ id: 'pr-rail-drum', kind: 'hazard-drum', x: 0.78, y: 0.54 }],
    actors: [
      {
        id: 'npc-jane',
        charId: 'jane',
        name: 'Jane',
        role: 'Éclaireuse',
        kind: 'npc',
        x: 0.26,
        y: 0.56,
        dir: 'SE',
        dialogue: [
          "Le train de méthylamine est à l'arrêt ! Approche du wagon citerne pour récupérer les fûts destinés au Superlabo.",
        ],
      },
      {
        id: 'npc-todd',
        charId: 'todd',
        name: 'Todd',
        role: 'Logistique Train',
        kind: 'npc',
        x: 0.52,
        y: 0.64,
        dir: 'W',
        dialogue: [
          "La citerne est prête pour le siphonnage, M. White. On remplace le volume exact par de l'eau.",
        ],
      },
    ],
    collectibles: [
      { id: 'col-train-1', kind: 'barrel', label: 'Méthylamine #1', valueCash: 4000, x: 0.45, y: 0.52 },
      { id: 'col-train-2', kind: 'barrel', label: 'Méthylamine #2', valueCash: 4000, x: 0.75, y: 0.66 },
    ],
  },

  eladio_villa: {
    id: 'eladio_villa',
    name: 'Hacienda Don Eladio',
    subtitle: 'Villa du Cartel · Mexique',
    imageSrc: '/src/assets/images/map_eladio_villa_1797365712723.jpg',
    accentColor: '#10B981',
    walkMinX: 0.12,
    walkMaxX: 0.88,
    walkMinY: 0.44,
    walkMaxY: 0.95,
    spriteScaleFactor: 0.48,
    mapPos: { x: 0.52, y: 0.88 },
    obstacles: [{ x1: 0.58, y1: 0.33, x2: 0.87, y2: 0.56 }],
    portals: [
      {
        id: 'eladio-to-junk',
        label: '↑ Retour Casse & Ville',
        x1: 0.41,
        y1: 0.88,
        x2: 0.59,
        y2: 0.97,
        targetScene: 'junkyard',
        spawnX: 0.22,
        spawnY: 0.76,
        spawnDir: 'E',
        markerX: 0.50,
        markerY: 0.92,
      },
    ],
    interactables: [
      {
        id: 'inspect_eladio_zafiro',
        label: 'Examiner la bouteille Zafiro Añejo',
        x: 0.48,
        y: 0.64,
        radius: 0.08,
        category: 'world',
      },
      {
        id: 'inspect_eladio_pool',
        label: "Observer l'eau de l'Hacienda",
        x: 0.53,
        y: 0.50,
        radius: 0.075,
        category: 'world',
      },
    ],
    props: [],
    actors: [
      {
        id: 'npc-gus-villa',
        charId: 'gus',
        skinId: 'suit',
        name: 'Gus (Parrain)',
        role: 'Cour Hacienda',
        kind: 'npc',
        x: 0.26,
        y: 0.64,
        dir: 'E',
        dialogue: [
          "Ce soir, le règne de Don Eladio s'achève. Récupérez les coffres du Cartel autour de la piscine. ¡Salud!",
        ],
      },
      {
        id: 'npc-hector',
        charId: 'hector',
        name: 'Don Hector',
        role: 'Terrasse',
        kind: 'npc',
        x: 0.38,
        y: 0.50,
        dir: 'SE',
        dialogue: ['*DING ! DING ! DING !*'],
      },
      {
        id: 'npc-eladio',
        charId: 'eladio',
        name: 'Don Eladio',
        role: 'Chef du Cartel',
        kind: 'npc',
        x: 0.62,
        y: 0.70,
        dir: 'W',
        dialogue: [
          "Ton produit bleu vaut de l'or jusqu'au Mexique, Heisenberg... Mais ce soir, tout cet empire change de mains !",
        ],
      },
    ],
    collectibles: [
      { id: 'col-eladio-1', kind: 'crystal', label: 'Coffre Cartel #1', valueCash: 15000, x: 0.46, y: 0.52 },
      { id: 'col-eladio-2', kind: 'cash', label: 'Coffre Cartel #2', valueCash: 15000, x: 0.80, y: 0.64 },
      { id: 'col-eladio-3', kind: 'crystal', label: 'Couronne du Cartel', valueCash: 35000, x: 0.72, y: 0.82 },
    ],
  },
};

export const SCENE_LIST: WorldSceneDef[] = Object.values(WORLD_SCENES);

export const STORY_QUESTS: StoryQuest[] = [
  {
    id: 'act-1-home',
    order: 1,
    title: 'Chez les White',
    hint: "Parle à Skyler dans la cuisine et sors sur la rue d'Albuquerque.",
    sceneId: 'white_house',
    rewardCash: 500,
    talkActorId: 'npc-skyler',
    visitSceneId: 'albuquerque_hub',
  },
  {
    id: 'act-2-rv',
    order: 2,
    title: "Le Camping-Car à To'hajiilee",
    hint: "Retrouve Jesse au camping-car dans le désert à l'est et monte le labo.",
    sceneId: 'desert_rv',
    rewardCash: 1000,
    talkActorId: 'npc-jesse-rv',
    visitSceneId: 'rv_interior',
  },
  {
    id: 'act-3-tuco',
    order: 3,
    title: "Rencontre Explosive chez Tuco",
    hint: "Passe au QG de Tuco Salamanca après le braquage sur Jesse et ramène le Mercure Fulminé.",
    sceneId: 'tuco_hq',
    rewardCash: 2500,
    talkActorId: 'npc-tuco-hq',
  },
  {
    id: 'act-4-saul',
    order: 4,
    title: 'Better Call Saul & A1A',
    hint: 'Blanchis ton argent sale chez Saul Goodman pour racheter le Car Wash à Bogdan.',
    sceneId: 'saul_office',
    rewardCash: 3500,
    talkActorId: 'npc-saul',
    visitSceneId: 'car_wash',
  },
  {
    id: 'act-5-pollos',
    order: 5,
    title: 'Los Pollos & Superlabo',
    hint: 'Rencontre Gustavo Fring chez Los Pollos et descends sous la Lavandería.',
    sceneId: 'pollos_diner',
    rewardCash: 5000,
    talkActorId: 'npc-gus-pollos',
    visitSceneId: 'superlab',
  },
  {
    id: 'act-6-eladio',
    order: 6,
    title: 'La Chute du Cartel',
    hint: "Descends vers l'Hacienda de Don Eladio et récupère les 3 coffres du Cartel.",
    sceneId: 'eladio_villa',
    rewardCash: 25000,
    collectIds: ['col-eladio-1', 'col-eladio-2', 'col-eladio-3'],
  },
];

export const SIDE_QUESTS: SideQuestDef[] = [
  {
    id: 'sq-pollos-regular',
    order: 1,
    seasonTag: 'S1 · Pause Poulet',
    title: 'Client Régulier · Los Pollos',
    hint: 'Va au comptoir de Los Pollos Hermanos commander un Menu Seau à Cynthia avant même l’arrivée de Gus.',
    unlockPhases: [
      'find_jesse_friends',
      'go_to_desert_rv',
      'steal_lab_gear',
      'return_gear_to_rv',
      'jesse_supermarket',
      'cook_first_crystal',
      'sell_crystal_street',
      'tuco_hq_jesse_robbed',
      'white_house_phone_call',
      'sleep_for_jesse',
      'prep_fulminate',
      'tuco_hq_boom',
      'tuco_biz_deals',
      'saul_laundering',
      'buy_car_wash',
      'tuco_kidnap_rv_cook',
      'pinkman_house_visit',
      'gus_pollos_heist',
      'superlab_yellow_cook',
      'post_raid_unlocked',
    ],
    rewardText: '+$250 Propre',
  },
  {
    id: 'sq-negotiate-street',
    order: 2,
    seasonTag: 'S1 · Commerce',
    title: 'Négocier les Marges de Rue',
    hint: 'Négocie une hausse de prix (+25%/g) auprès de Skinny Pete ou Badger après ton coup d’éclat chez Tuco.',
    unlockPhases: [
      'tuco_biz_deals',
      'saul_laundering',
      'buy_car_wash',
      'tuco_kidnap_rv_cook',
      'pinkman_house_visit',
      'gus_pollos_heist',
      'superlab_yellow_cook',
      'post_raid_unlocked',
    ],
    rewardText: '+25% Tarif/g + $2 000 Sale',
  },
  {
    id: 'sq-bogdan-dollar',
    order: 3,
    seasonTag: 'S3 · A1A Car Wash',
    title: 'Le Premier Dollar de Bogdan',
    hint: 'Inspecte le comptoir du A1A Car Wash après avoir racheté l’affaire à Bogdan.',
    unlockPhases: [
      'tuco_kidnap_rv_cook',
      'pinkman_house_visit',
      'gus_pollos_heist',
      'superlab_yellow_cook',
      'post_raid_unlocked',
    ],
    rewardText: '+$1 000 Propre',
  },
  {
    id: 'sq-oldjoe-magnet',
    order: 4,
    seasonTag: 'S5 · Magnets !',
    title: "L'Électroaimant d'Old Joe",
    hint: "Active l'électroaimant industriel dans la Casse Auto d'Old Joe pour nettoyer les preuves.",
    unlockPhases: [
      'saul_laundering',
      'buy_car_wash',
      'tuco_kidnap_rv_cook',
      'pinkman_house_visit',
      'gus_pollos_heist',
      'superlab_yellow_cook',
      'post_raid_unlocked',
    ],
    rewardText: '+$1 500 Propre',
  },
  {
    id: 'sq-superlab-fly',
    order: 5,
    seasonTag: 'S3 · La Mouche',
    title: 'Tolérance Zéro au Superlabo',
    hint: 'Traque et neutralise la mouche contaminante sur la passerelle du Superlabo.',
    unlockPhases: ['superlab_yellow_cook', 'post_raid_unlocked'],
    rewardText: '+$2 000 Propre',
  },
  {
    id: 'sq-zafiro-toast',
    order: 6,
    seasonTag: 'S4 · Salud',
    title: 'Toast au Zafiro Añejo',
    hint: "Inspecte la bouteille Zafiro Añejo au bord de la piscine de l'Hacienda Don Eladio.",
    unlockPhases: ['post_raid_unlocked'],
    rewardText: '+$5 000 Propre',
  },
];

export function getStoryObjective(progress: PlayerProgressSave): {
  title: string;
  hint: string;
} {
  switch (progress.storyPhase) {
    case 'morning_talk_skyler':
      return {
        title: 'Matin · 308 Negra Arroyo',
        hint: 'Parle à Skyler dans la cuisine avant de partir travailler.',
      };
    case 'morning_fridge':
      return {
        title: 'Déjeuner à emporter',
        hint: 'Ouvre le frigo de la cuisine (F) pour prendre ton repas.',
      };
    case 'go_to_school':
      return {
        title: 'Départ au lycée',
        hint: "Sors par la porte d'entrée pour aller au lycée J.P. Wynne.",
      };
    case 'teach_class':
      return {
        title: 'Lycée J.P. Wynne',
        hint: 'Approche du bureau du professeur (F) pour donner ton cours de chimie.',
      };
    case 'return_home_evening':
      return {
        title: 'Fin des cours',
        hint: 'Prends la porte du lycée pour rentrer chez toi.',
      };
    case 'evening_talk_skyler':
      return {
        title: 'Soirée · Maison des White',
        hint: 'Parle à Skyler dans la cuisine.',
      };
    case 'talk_hank_backyard':
      return {
        title: 'Barbecue dans le jardin',
        hint: 'Passe par la baie vitrée et discute avec Hank près du barbecue.',
      };
    case 'family_dinner':
      return {
        title: 'Dîner en famille',
        hint: 'Rentre manger à la table ovale avec Skyler, Flynn et Hank (F).',
      };
    case 'go_to_sleep':
      return {
        title: 'Fin de journée',
        hint: 'Rejoins la porte de la chambre dans le couloir en haut à gauche (F).',
      };
    case 'find_jesse_friends': {
      const talkedSkinny = progress.talkedActorIds.includes('npc-skinnypete');
      if (talkedSkinny) {
        return {
          title: 'La piste de Jesse',
          hint: "Parle maintenant à Badger près de l'allée pour localiser Jesse.",
        };
      }
      return {
        title: 'Retrouver Jesse',
        hint: "Parle à Skinny Pete au carrefour sud puis à Badger sur la rue d'Albuquerque.",
      };
    }
    case 'go_to_desert_rv':
      return {
        title: 'Le Van dans le Désert',
        hint: "Prends la route tout à l'est d'Albuquerque vers le désert retrouver Jesse.",
      };
    case 'steal_lab_gear':
      return {
        title: `Matériel au lycée (${progress.stolenGearIds.length}/3)`,
        hint:
          progress.sceneId === 'jp_wynne_school'
            ? 'Récupère les ballons, masques à gaz et plaques chauffantes (F).'
            : "Retourne au lycée J.P. Wynne (tout à l'ouest d'Albuquerque) voler le matériel.",
      };
    case 'return_gear_to_rv':
      return {
        title: `Monter le labo du Van (${progress.placedRvGearIds.length}/3)`,
        hint:
          progress.sceneId === 'rv_interior'
            ? `Place tes 3 équipements sur l'établi via l'Inventaire [I] ou [F] (${progress.placedRvGearIds.length}/3).`
            : 'Retourne au désert et entre dans le camping-car installer le labo.',
      };
    case 'jesse_supermarket':
      return {
        title: `Courses de Jesse (${progress.boughtSuppliesIds.length}/3)`,
        hint:
          progress.boughtSuppliesIds.length >= 3
            ? 'Tout est dans le sac ! Prends la sortie EXIT et file au camping-car.'
            : 'Prends pseudoéphédrine, piles lithium et solvant au Supermarché Save-On.',
      };
    case 'cook_first_crystal':
      return {
        title: progress.equippedMask ? 'Premier Cook dans le Van' : 'Équiper le Masque [I]',
        hint: !progress.equippedMask
          ? "Équipe le Masque 3M depuis l'Inventaire [I] ou [1-6] avant de cuisiner !"
          : progress.sceneId === 'rv_interior'
            ? 'Approche de l’établi du van (F) pour cuisiner ton premier lot de 250 g.'
            : 'Entre dans le camping-car à To’hajiilee pour cuisiner.',
      };
    case 'sell_crystal_street':
      return {
        title: `Vente dans la rue (${progress.soldByActorIds.length}/2)`,
        hint:
          progress.pendingStreetPayouts.length > 0
            ? 'Attends que tes vendeurs reviennent de tournée puis encaisse ton argent !'
            : 'Confie le lot à Skinny Pete et Badger sur la rue, puis attends qu’ils écoulent le stock.',
      };
    case 'tuco_hq_jesse_robbed':
      return {
        title: 'Présentation à Tuco Salamanca',
        hint:
          progress.crystalStockGrams < 250
            ? `Prépare 250 g dans le van (stock : ${progress.crystalStockGrams} g) pour que Jesse voie Tuco.`
            : 'Entre au QG de Tuco sur l’avenue centrale avec 250 g pour conclure le marché.',
      };
    case 'white_house_phone_call':
      return {
        title: 'Coup de Fil à la Maison',
        hint: 'Rentre chez les White et décroche le téléphone rouge dans la cuisine (F) !',
      };
    case 'sleep_for_jesse':
      return {
        title: 'Rendez-vous Demain Matin',
        hint: 'Va dormir dans ta chambre (haut-gauche) pour préparer la suite dès l’aube.',
      };
    case 'prep_fulminate':
      return {
        title: 'Mercure Fulminé & 250 g',
        hint: !progress.hasFulminate
          ? 'Va au Supermarché Save-On acheter de quoi faire la "poudre blanche qui pète" ($180 Propre) !'
          : progress.crystalStockGrams < 250
            ? `Cuisine encore un lot de 250 g dans le van (${progress.crystalStockGrams}/250 g).`
            : 'Retourne au QG de Tuco avec les 250 g et le Mercure Fulminé !',
      };
    case 'tuco_hq_boom':
      return {
        title: '« Ceci n’est pas de la meth »',
        hint: 'Affronte Tuco Salamanca à son bureau au QG avec le Mercure Fulminé !',
      };
    case 'tuco_biz_deals':
      return {
        title: `Affaires avec Tuco (${progress.tucoDealsCount}/2)`,
        hint: `Cuisine des lots au RV (rachetable chez Save-On avec délai) et livre ${Math.max(0, 2 - progress.tucoDealsCount)} gros lot(s) à Tuco !`,
      };
    case 'saul_laundering':
      return {
        title: 'Blanchir chez Saul Goodman',
        hint:
          progress.launderedCash < 10000
            ? `Blanchis au moins $10 000 au Cabinet de Saul ($${progress.launderedCash.toLocaleString('fr-FR')} / $10 000) pour viser le Car Wash.`
            : 'Parle à Saul Goodman pour lancer l’acquisition du A1A Car Wash.',
      };
    case 'buy_car_wash':
      return {
        title: 'Racheter l’A1A Car Wash',
        hint: `Réunis $${CAR_WASH_PRICE.toLocaleString('fr-FR')} d’argent PROPRE (actuel : $${progress.cash.toLocaleString('fr-FR')}), va voir Bogdan au Car Wash et vire-le !`,
      };
    case 'tuco_kidnap_rv_cook':
      return {
        title: 'Dernier Cook au Van',
        hint: 'Retourne au camping-car dans le désert lancer une nouvelle cuisson sur l’établi...',
      };
    case 'pinkman_house_visit':
      return {
        title: 'Maison des Pinkman',
        hint: 'Visite la maison des parents de Jesse sur l’avenue pour faire le point avec lui.',
      };
    case 'gus_pollos_heist':
      return {
        title: 'Gustavo Fring & Méthylamine',
        hint:
          progress.bestPurityPct < 88
            ? `Atteins >= 88% de pureté (actuel : ${progress.bestPurityPct}%) puis parle à Gus chez Los Pollos.`
            : progress.sceneId === 'railroad'
              ? 'Approche du train de marchandises (F) pour siphonner la méthylamine !'
              : 'Parle à Gustavo Fring chez Los Pollos, puis va sur la Voie Ferrée (est du désert).',
      };
    case 'superlab_yellow_cook':
      return {
        title: 'Le Superlabo · Combi Jaune',
        hint:
          progress.sceneId === 'superlab'
            ? !progress.equippedMask || progress.activeSkinId !== 'chem'
              ? 'Enfile la Combi Jaune ET le Masque 3M [I] avant d’approcher des cuves !'
              : 'Cuisine un lot >= 95% de pureté sur les cuves centrales (F) !'
            : 'Descends par la porte de la Lavandería (bas-gauche rue) vers le Superlabo.',
      };
    case 'post_raid_unlocked':
    default:
      return {
        title: 'Empire Heisenberg',
        hint: "Cuisine à 99,1 %, blanchis à l'A1A Car Wash et règne jusqu'à l'Hacienda Don Eladio.",
      };
  }
}

export function getDynamicActorDialogue(
  actor: SceneActor,
  progress: PlayerProgressSave,
): {
  dialogue: string[];
  choices?: DialogueChoice[];
  advanceToPhase?: StoryPhase;
  unlockScenes?: SceneId[];
} {
  const now = Date.now();

  if (actor.id === 'npc-skyler') {
    if (progress.storyPhase === 'morning_talk_skyler') {
      return {
        dialogue: [
          "Bonjour Walt ! Le café est chaud. Passe une bonne journée au lycée J.P. Wynne.",
          "Avant de passer la porte, pense bien à prendre ton repas que j'ai préparé dans le frigo !",
        ],
        advanceToPhase: 'morning_fridge',
      };
    }
    if (progress.storyPhase === 'morning_fridge') {
      return { dialogue: ["Ton repas t'attend dans le frigo blanc juste à côté du comptoir !"] };
    }
    if (progress.storyPhase === 'go_to_school') {
      return { dialogue: ["Tu as ton repas ! Prends la porte d'entrée pour partir au lycée."] };
    }
    if (progress.storyPhase === 'evening_talk_skyler') {
      return {
        dialogue: [
          "Bon retour Walt ! Journée chargée avec tes élèves ?",
          "Hank est déjà dans le jardin devant le barbecue. Va le voir, il voulait justement te parler !",
        ],
        advanceToPhase: 'talk_hank_backyard',
        unlockScenes: ['backyard_pool'],
      };
    }
    if (progress.storyPhase === 'talk_hank_backyard') {
      return { dialogue: ["Hank est dehors dans le jardin derrière la baie vitrée. Va discuter avec lui !"] };
    }
    if (progress.storyPhase === 'family_dinner') {
      return {
        dialogue: [
          "Tout le monde est à table — Flynn, Hank et moi n'attendons plus que toi ! Approche de la table ronde (F).",
        ],
      };
    }
    if (progress.storyPhase === 'white_house_phone_call') {
      return {
        dialogue: ["Walt ! Le téléphone rouge sur le mur de la cuisine n'arrête pas de sonner — décroche vite !"],
      };
    }
    if (progress.storyPhase === 'go_to_sleep' || progress.storyPhase === 'sleep_for_jesse') {
      return {
        dialogue: ["Va te reposer dans la chambre en haut à gauche. Demain sera une grande journée."],
      };
    }
    return { dialogue: ["Prends soin de toi aujourd'hui Walt."] };
  }

  if (actor.id === 'npc-flynn') {
    if (progress.storyPhase === 'family_dinner') {
      return { dialogue: ["Trop faim p'pa ! Rejoins-nous tous à table pour dîner."] };
    }
    if (progress.storyPhase === 'go_to_sleep') {
      return { dialogue: ["Bonne nuit p'pa ! À demain matin !"] };
    }
    return { dialogue: actor.dialogue };
  }

  if (actor.id === 'npc-hank-pool') {
    if (progress.storyPhase === 'talk_hank_backyard') {
      return {
        dialogue: [
          "Hé Walt ! Ça fait plaisir de te voir souffler un peu après les cours.",
          "Demain matin, avec Gomie et l'équipe, on fait une descente sur un petit labo clandestin en ville. Tu veux monter dans ma caisse avec moi ?",
        ],
        choices: [
          {
            id: 'accept-raid',
            label: "Accepter : « D'accord Hank, j'aimerais voir ça de près. »",
            reply:
              "Ça c'est mon beau-frère ! Rentre manger à table avec tout le monde, et repose-toi bien.",
            nextPhase: 'family_dinner',
          },
          {
            id: 'refuse-raid',
            label: "Refuser : « Non merci Hank, ce n'est pas mon monde. »",
            reply: "Allez Walt, sors un peu de tes manuels ! Reviens me parler dès que tu acceptes.",
          },
        ],
      };
    }
    if (progress.storyPhase === 'family_dinner' || progress.storyPhase === 'go_to_sleep') {
      return {
        dialogue: ["On se retrouve à table dans la cuisine avec Skyler et Flynn !"],
      };
    }
  }

  // Supermarket Shop with Finite Stock & Cooldown
  if (actor.id === 'npc-store-clerk') {
    const remainingCooldownSec = Math.max(
      0,
      Math.ceil((progress.storeCooldownUntil - now) / 1000),
    );
    const choices: DialogueChoice[] = [];
    if (remainingCooldownSec > 0) {
      return {
        dialogue: [
          `« Désolé mon vieux, les rayons décongestionnant sont vides pour le moment. Reviens dans ${remainingCooldownSec} secondes après le réassort ! »`,
        ],
      };
    }
    if (progress.cash >= 120) {
      choices.push({
        id: 'buy-kit-chem',
        label: 'Acheter 1 Kit Précurseurs (Pseudo + Lithium + Solvant · -$120 Propre)',
        reply:
          "« Voilà ton sac de produits (x1 lot). Pas de gros achats d'affilée : reviens plus tard si t'en veux encore ! »",
        costCash: 120,
        grantSupplies: true,
      });
    }
    if (
      (progress.storyPhase === 'prep_fulminate' ||
        progress.storyPhase === 'tuco_hq_boom') &&
      !progress.hasFulminate &&
      progress.cash >= 180
    ) {
      choices.push({
        id: 'buy-fulminate',
        label: 'Acheter Poudre Blanche Explosive / Mercure Fulminé (-$180 Propre)',
        reply:
          "« Voici du fulminate pur en cristaux blancs… Fais extrêmement gaffe en secouant ce sachet, M. White ! »",
        costCash: 180,
        grantFulminate: true,
      });
    }
    return {
      dialogue: [
        `Stock actuel en sac : ${progress.pseudoQty} kit(s) RV · Argent Propre : $${progress.cash.toLocaleString('fr-FR')}.`,
        progress.cash < 120
          ? "Il te faut au moins $120 d'argent PROPRE pour acheter des matières premières (travaille au Car Wash ou blanchis via Saul)."
          : "Choisis ce dont tu as besoin avant la limite de réapprovisionnement.",
      ],
      choices: choices.length > 0 ? choices : undefined,
    };
  }

  // Street Dealers with Delayed Street Payouts & Price Negotiation!
  if (actor.id === 'npc-skinnypete' || actor.id === 'npc-badger') {
    const isSkinny = actor.id === 'npc-skinnypete';
    const readyPayout = progress.pendingStreetPayouts.find(
      (p) => p.actorId === actor.id && p.readyAt <= now,
    );
    const waitingPayout = progress.pendingStreetPayouts.find(
      (p) => p.actorId === actor.id && p.readyAt > now,
    );

    if (readyPayout) {
      const bothSoldNow =
        progress.storyPhase === 'sell_crystal_street' &&
        progress.soldByActorIds.includes('npc-skinnypete') &&
        progress.soldByActorIds.includes('npc-badger') &&
        progress.pendingStreetPayouts.filter((p) => p.actorId !== actor.id).length === 0;

      return {
        dialogue: [
          isSkinny
            ? `« Église mec !! J'ai écoulé tout ton stock dans mon quartier. Voilà tes $${readyPayout.amountDirty.toLocaleString('fr-FR')} ! »`
            : `« Hélico-bitch !! Le paquet est parti en deux temps trois mouvements ! Tiens tes $${readyPayout.amountDirty.toLocaleString('fr-FR')} ! »`,
        ],
        choices: [
          {
            id: `collect-payout-${actor.id}`,
            label: `Encaisser $${readyPayout.amountDirty.toLocaleString('fr-FR')} (Argent Sale) + $250 Propre`,
            reply: bothSoldNow
              ? "« Tout le secteur est satisfait ! Écoute, mon cousin connaît un gros poisson : Tuco Salamanca ! Son QG vient d'ouvrir sur l'avenue. Envoie Jesse avec 250 g ! »"
              : "« Merci M. White ! Quand t'as un autre lot de crystal, repasse par ici. »",
            bonusDirtyCash: readyPayout.amountDirty,
            bonusCash: 250,
            queuePayout: undefined,
            markSoldBy: readyPayout.id, // used internally by handler to clear pending payout id
            nextPhase: bothSoldNow ? 'tuco_hq_jesse_robbed' : undefined,
            unlockScenes: bothSoldNow ? ['tuco_hq'] : undefined,
          },
        ],
      };
    }

    if (waitingPayout) {
      const secLeft = Math.max(1, Math.ceil((waitingPayout.readyAt - now) / 1000));
      return {
        dialogue: [
          `« Je suis toujours en train de vendre ta camelote aux coins de rue, M. White ! Reviens dans environ ${secLeft} secondes pour toucher tes $${waitingPayout.amountDirty.toLocaleString('fr-FR')} ! »`,
        ],
      };
    }

    if (isSkinny && progress.storyPhase === 'find_jesse_friends') {
      return {
        dialogue: [
          "Yo M. White ! Tu cherches Jesse ? La DEA a retourné sa planque ce matin, il a filé !",
          "Badger traîne juste là-haut près de l'allée : c'est le dernier qui lui a parlé, va lui demander !",
        ],
      };
    }

    if (!isSkinny && progress.storyPhase === 'find_jesse_friends') {
      if (!progress.talkedActorIds.includes('npc-skinnypete')) {
        return {
          dialogue: [
            "Yo M. White ! Ouais c'est tendu depuis le raid de ce matin...",
            "Passe d'abord voir Skinny Pete au carrefour sud pour voir s'il a croisé les flics, puis reviens me parler.",
          ],
        };
      }
      return {
        dialogue: [
          "Ok M. White, Skinny Pete te l'a dit ? Jesse s'est réfugié dans un vieux camping-car loin dans le désert à l'est !",
        ],
        advanceToPhase: 'go_to_desert_rv',
        unlockScenes: ['desert_rv'],
      };
    }

    // Price Negotiation Unlock Check (Side Quest sq-negotiate-street)
    const canNegotiate =
      (progress.storyPhase === 'tuco_biz_deals' ||
        progress.storyPhase === 'saul_laundering' ||
        progress.storyPhase === 'buy_car_wash' ||
        progress.storyPhase === 'tuco_kidnap_rv_cook' ||
        progress.storyPhase === 'pinkman_house_visit' ||
        progress.storyPhase === 'gus_pollos_heist' ||
        progress.storyPhase === 'superlab_yellow_cook' ||
        progress.storyPhase === 'post_raid_unlocked') &&
      !progress.negotiatedActors.includes(actor.id);

    const negotiatedRateBonus = progress.negotiatedActors.includes(actor.id) ? 1.25 : 1.0;

    if (progress.storyPhase === 'sell_crystal_street' && !progress.soldByActorIds.includes(actor.id)) {
      if (progress.crystalStockGrams < 125) {
        return {
          dialogue: [
            `Il te faut au moins 125 g en sac (actuel : ${progress.crystalStockGrams} g) pour lancer la vente dans ce secteur.`,
          ],
        };
      }
      const amt = isSkinny ? 1800 : 2200;
      return {
        dialogue: [
          isSkinny
            ? "Yo M. White ! Ton crystal est limpide comme du verre ! Donne-moi 125 g, je fais la tournée et je te paie dès que tout est vendu."
            : "Hélico-bitch !! File-moi 125 g pour le quartier nord ! Dès que mes clients ont réglé, je te ramène l'argent.",
        ],
        choices: [
          {
            id: `consign-${actor.id}`,
            label: `Confier 125 g (Paiement de $${amt.toLocaleString('fr-FR')} après vente ~16s)`,
            reply:
              "« Marché conclu ! Je file dans les ruelles écouler ça — repasse me voir dès que c'est vendu ! »",
            consumeStockGrams: 125,
            markSoldBy: actor.id,
            queuePayout: {
              actorId: actor.id,
              actorName: actor.name,
              amountDirty: amt,
              delayMs: 16_000,
            },
          },
        ],
      };
    }

    if (progress.crystalStockGrams >= 100 || canNegotiate) {
      const ratePerG = Math.round((isSkinny ? 20 : 22) * negotiatedRateBonus);
      const batchGrams = Math.min(250, progress.crystalStockGrams);
      const dirtyPay = Math.round(batchGrams * ratePerG);
      const choices: DialogueChoice[] = [];
      if (canNegotiate) {
        choices.push({
          id: `negotiate-${actor.id}`,
          label: 'Négocier la commission (+25% $/g sur toutes nos ventes)',
          reply:
            "« Ok Heisenberg, vu la pureté de ton bleu on réduit notre marge ! +25% sur chaque gramme vendu ! »",
          negotiateActorId: actor.id,
          bonusDirtyCash: !progress.sideQuestDoneIds.includes('sq-negotiate-street') ? 2000 : 0,
          completeSideQuestId: 'sq-negotiate-street',
        });
      }
      if (progress.crystalStockGrams >= 100) {
        choices.push({
          id: `consign-repeat-${actor.id}`,
          label: `Confier ${batchGrams} g (Paiement $${dirtyPay.toLocaleString('fr-FR')} dans ~18s)`,
          reply: "« C'est parti chef ! Je reviens vite avec la liasse ! »",
          consumeStockGrams: batchGrams,
          queuePayout: {
            actorId: actor.id,
            actorName: actor.name,
            amountDirty: dirtyPay,
            delayMs: 18_000,
          },
        });
      }
      return {
        dialogue: [
          isSkinny
            ? "Toujours prêt à faire tourner du bleu dans la rue, M. White !"
            : "T'as besoin d'écouler du stock en ville, M. White ? Nos gars attendent.",
        ],
        choices,
      };
    }
  }

  // Tuco Salamanca in Tuco HQ (Episode 6–7 faithful arc!)
  if (actor.id === 'npc-tuco-hq') {
    if (progress.storyPhase === 'tuco_hq_jesse_robbed') {
      if (progress.crystalStockGrams < 250) {
        return {
          dialogue: [
            `« T'es sérieux gamin ?! Reviens quand t'auras au moins 250 g de votre camelote bleue (actuel : ${progress.crystalStockGrams} g) ! »`,
          ],
        };
      }
      return {
        dialogue: [
          "« TIGHT, TIGHT, TIGHT !! Alors Jesse Pinkman, c'est toi qui m'apportes ces 250 g ? »",
          "« J'en prends une ligne... WOOOH !! Ça cogne comme un coup de masse !! Allez... pose le sac sur la table. »",
        ],
        choices: [
          {
            id: 'tuco-robs-jesse',
            label: 'Donner les 250 g et attendre ton paiement ($0)',
            reply:
              "« Tu crois que je vais payer un p'tit con comme toi d'avance ?! *BAM !* Tuco s'empare des 250 g et passe Jesse à tabac sans lui donner un dollar ! Rentre chez les White, le téléphone sonne ! »",
            consumeStockGrams: 250,
            nextPhase: 'white_house_phone_call',
            transition: {
              sceneId: 'white_house',
              x: 0.54,
              y: 0.64,
              dir: 'S',
              charId: 'walter',
              skinId: 'teacher',
            },
          },
        ],
      };
    }

    if (progress.storyPhase === 'prep_fulminate' || progress.storyPhase === 'tuco_hq_boom') {
      if (!progress.hasFulminate || progress.crystalStockGrams < 250) {
        return {
          dialogue: [
            `« Encore un guignol de la bande à Pinkman ? Dégage si t'as pas 250 g de qualité (${progress.crystalStockGrams}/250 g) ET ton petit paquet spécial (${progress.hasFulminate ? 'OK' : 'Mercure Fulminé manquant chez Save-On'}). »`,
          ],
        };
      }
      return {
        dialogue: [
          "« Qui t'es, le vieux chauve ? Tu veux la même raclée que ton gamin Pinkman ?! Tu m'apportes quoi ? »",
          "Walter jette un gros cristal blanc translucide sur le bureau d'acajou : « Vous vous êtes trompé sur un détail... Ceci n'est pas de la meth. »",
        ],
        choices: [
          {
            id: 'heisenberg-fulminate-boom',
            label: 'Claquer le Mercure Fulminé sur le bureau ! (+$14 000 Sale)',
            reply:
              "KABOOM !! Les vitres volent en éclats ! Tuco, sonné au milieu de la fumée, sort une mallette entière : « OK OK HEISENBERG !! Tu veux du biz ? Prends $14 000 cash et ramène-moi 2 autres livraisons de 250 g ! »",
            consumeStockGrams: 250,
            bonusDirtyCash: 14000,
            triggerExplosion: true,
            nextPhase: 'tuco_biz_deals',
          },
        ],
      };
    }

    if (progress.storyPhase === 'tuco_biz_deals') {
      if (progress.crystalStockGrams >= 250) {
        const nextCount = progress.tucoDealsCount + 1;
        const doneTuco = nextCount >= 2;
        return {
          dialogue: [
            `« HEISENBERG !! T'as ramené ma dose de 250 g ? (Commandes Cartel livrées : ${progress.tucoDealsCount}/2) »`,
          ],
          choices: [
            {
              id: 'tuco-wholesale-deal',
              label: `Livrer 250 g à Tuco (+$12 500 Argent Sale)`,
              reply: doneTuco
                ? "« BOOYAH !! Voilà $12 500 en billets ! Avec tout ce cash sale, un avocat nommé Saul Goodman vient d'ouvrir son cabinet pour toi sur l'avenue ! »"
                : "« TIGHT, TIGHT, TIGHT !! Voilà $12 500 ! Ramène-moi encore 250 g pour boucler notre deuxième accord ! »",
              consumeStockGrams: 250,
              bonusDirtyCash: 12500,
              incrementTucoDeals: true,
              nextPhase: doneTuco ? 'saul_laundering' : undefined,
              unlockScenes: doneTuco ? ['saul_office'] : undefined,
            },
          ],
        };
      }
      return {
        dialogue: [
          `« Dépêche-toi de cuisiner 250 g au RV (stock : ${progress.crystalStockGrams} g) ! Un avocat te contactera dès qu'on aura bouclé 2 livraisons. »`,
        ],
      };
    }

    if (progress.crystalStockGrams >= 250) {
      return {
        dialogue: ["« T'as de la marchandise pour Tuco, Heisenberg ? Pose 250 g sur la table. »"],
        choices: [
          {
            id: 'tuco-extra-deal',
            label: 'Vendre 250 g (+$11 000 Argent Sale)',
            reply: "« TIGHT !! Voilà tes liasses en liquide ! »",
            consumeStockGrams: 250,
            bonusDirtyCash: 11000,
          },
        ],
      };
    }
  }

  // Saul Goodman
  if (actor.id === 'npc-saul') {
    if (progress.storyPhase === 'saul_laundering') {
      if (progress.launderedCash < 10000) {
        return {
          dialogue: [
            `Better Call Saul ! Tes billets empestent le labo clandestin, Heisenberg. Utilise mon registre sur le bureau pour blanchir au moins $10 000 ($${progress.launderedCash.toLocaleString('fr-FR')} / $10 000).`,
          ],
        };
      }
      return {
        dialogue: [
          "Parfait ! Ton argent commence enfin à devenir présentable aux yeux du fisc.",
          "Mais mes sociétés écrans ne suffisent plus : rachetons un vrai commerce local — le A1A Car Wash au bout de la rue — et vire ton ancien patron Bogdan !",
        ],
        choices: [
          {
            id: 'saul-plan-carwash',
            label: "« Prépare le rachat du A1A Car Wash ! » (+$1 500 Propre)",
            reply: `C'est calé ! Réunis $${CAR_WASH_PRICE.toLocaleString('fr-FR')} d'argent PROPRE et va payer Bogdan au A1A Car Wash !`,
            bonusCash: 1500,
            nextPhase: 'buy_car_wash',
            unlockScenes: ['car_wash'],
          },
        ],
      };
    }
  }

  // Bogdan Wolynetz at A1A Car Wash
  if (actor.id === 'npc-bogdan') {
    if (progress.carWashOwned) {
      return { dialogue: ["..."] };
    }
    if (progress.storyPhase === 'buy_car_wash') {
      if (progress.cash < CAR_WASH_PRICE) {
        return {
          dialogue: [
            `« Ha ! Tu veux racheter mon A1A Car Wash, Walter ? Il me faut $${CAR_WASH_PRICE.toLocaleString('fr-FR')} d'argent PROPRE sur le compte (tu as $${progress.cash.toLocaleString('fr-FR')}). Va blanchir ton argent chez Saul ! »`,
          ],
        };
      }
      return {
        dialogue: [
          `« Comment ?! Tu as vraiment réuni les $${CAR_WASH_PRICE.toLocaleString('fr-FR')} propres pour racheter mon Car Wash ?! »`,
          "« Très bien, je prends le chèque et je plie bagage... Mais mon premier dollar encadré reste ici ? Non ? Ok, garde tout ! »",
        ],
        choices: [
          {
            id: 'buyout-bogdan-a1a',
            label: `Payer $${CAR_WASH_PRICE.toLocaleString('fr-FR')} Propre et virer Bogdan`,
            reply:
              "« Dehors, Bogdan ! Comme on dit... Passe une bonne journée A1A ! » L'A1A Car Wash t'appartient (0% frais de blanchiment) ! Retourne cuisiner une fournée au camping-car...",
            costCash: CAR_WASH_PRICE,
            buyCarWash: true,
            nextPhase: 'tuco_kidnap_rv_cook',
          },
        ],
      };
    }
  }

  // Jesse at Pinkman House after RV Climax
  if (actor.id === 'npc-jesse-home') {
    if (progress.storyPhase === 'pinkman_house_visit') {
      return {
        dialogue: [
          "Yo M. White… Merci d'être passé malgré tout ce bazar. Le gaz de phosphine, les masques 3M et le van en feu dans le désert avec Tuco… on a frôlé la mort.",
          "Mes parents m'hébergent juste le temps que je me remette. Maintenant qu'on n'a plus Tuco sur le dos et que le Car Wash tourne, on est prêts pour un vrai professionnel : Gustavo Fring chez Los Pollos Hermanos !",
        ],
        choices: [
          {
            id: 'jesse-after-crash-ready',
            label: "« Repose-toi Jesse. Je vais rencontrer Gustavo Fring chez Los Pollos. »",
            reply: "« Ok chef. Attention à toi — ce type n'a rien à voir avec Tuco. »",
            nextPhase: 'gus_pollos_heist',
            unlockScenes: ['pollos_diner', 'railroad', 'junkyard'],
          },
        ],
      };
    }
  }

  // Los Pollos Cashier Cynthia (Open right from start!)
  if (actor.id === 'npc-pollos-cashier') {
    const canBuyMeal = progress.cash >= 25;
    const isSqPending = !progress.sideQuestDoneIds.includes('sq-pollos-regular');
    return {
      dialogue: [
        "Bienvenue chez Los Pollos Hermanos ! Notre chef prépare le meilleur poulet frit du Nouveau-Mexique. En quoi puis-je vous aider ?",
      ],
      choices: canBuyMeal
        ? [
            {
              id: 'order-pollos-bucket',
              label: isSqPending
                ? 'Commander un Menu Seau Pollos (-$25 Propre · Quête +$250)'
                : 'Commander un Menu Seau Pollos (-$25 Propre)',
              reply: isSqPending
                ? "« Voici votre seau Los Pollos bien chaud ! Toute l'équipe vous offre la carte de fidélité (+$250 bonus). »"
                : "« Bon appétit chez Los Pollos Hermanos ! »",
              costCash: 25,
              bonusCash: isSqPending ? 250 : 0,
              completeSideQuestId: isSqPending ? 'sq-pollos-regular' : undefined,
            },
          ]
        : undefined,
    };
  }

  // Gustavo Fring (only revealed from gus_pollos_heist onward!)
  if (actor.id === 'npc-gus-pollos') {
    if (progress.storyPhase === 'gus_pollos_heist') {
      if (progress.bestPurityPct < 88) {
        return {
          dialogue: [
            `Un chimiste ordinaire n'a rien à faire ici. Revenez me voir quand votre produit aura dépassé 88% de pureté dans votre laboratoire (actuel : ${progress.bestPurityPct}%).`,
          ],
        };
      }
      return {
        dialogue: [
          `Vous êtes Walter White. ${progress.bestPurityPct}% de pureté... remarquable. Maintenant que Tuco n'est plus un problème, je peux vous proposer un vrai laboratoire.`,
          "Mais la méthode au phosphore est dépassée : rapportez-moi la méthylamine du train sur la Voie Ferrée à l'est du désert, et je vous ouvrirai mon Superlabo souterrain avec vos combinaisons jaunes.",
        ],
        choices: [
          {
            id: 'gus-accept-heist',
            label: "« Je récupère la méthylamine du train, M. Fring. » (+$3 000 Propre)",
            reply: "Parfait. La Voie Ferrée est accessible au bout du désert de To'hajiilee. Ne me décevez pas.",
            bonusCash: 3000,
          },
        ],
      };
    }
  }

  if (actor.id === 'npc-jesse-rv' && progress.storyPhase === 'go_to_desert_rv') {
    return {
      dialogue: [
        "M. White ?! Qu'est-ce que vous fichez ici au milieu du désert ?! Je vous ai vu dans la caisse de votre beau-frère pendant la descente...",
        "Vous voulez vraiment qu'on cuisine ensemble dans ce camping-car ? Le problème c'est qu'il est complètement vide : on n'a ni ballons, ni condenseurs, ni masques à gaz !",
      ],
      choices: [
        {
          id: 'mission-school-gear',
          label: "« J'ai les clés de la réserve du lycée J.P. Wynne. Je vais chercher le matériel et je reviens. »",
          reply: "Sérieux M. White ?! Dépêchez-vous de revenir ici avec tout l'équipement pour qu'on monte le labo !",
          nextPhase: 'steal_lab_gear',
        },
      ],
    };
  }

  if (actor.id === 'npc-jesse-inside') {
    if (progress.storyPhase === 'return_gear_to_rv') {
      return {
        dialogue: [
          "Bienvenue à bord ! Pose la verrerie, les masques et les plaques chauffantes sur le comptoir propre juste ici (F) !",
        ],
      };
    }
    if (progress.storyPhase === 'cook_first_crystal') {
      return {
        dialogue: [
          "Les produits de Save-On sont prêts ! Mets ton Masque 3M [I] puis approche de la paillasse (F) pour cuisiner 250 g !",
        ],
      };
    }
    if (progress.storyPhase === 'sell_crystal_street') {
      return {
        dialogue: [
          "Yeah, science !! Retourne en ville confier ce premier lot à Skinny Pete et Badger !",
        ],
      };
    }
  }

  return { dialogue: actor.dialogue, choices: actor.choices };
}

export function isPortalAllowed(
  portal: ScenePortal,
  progress: PlayerProgressSave,
): {
  allowed: boolean;
  targetScene: SceneId;
  spawnX?: number;
  spawnY?: number;
  spawnDir?: Direction8;
  reason?: string;
} {
  const afterRaidPhases: StoryPhase[] = [
    'find_jesse_friends',
    'go_to_desert_rv',
    'steal_lab_gear',
    'return_gear_to_rv',
    'cook_first_crystal',
    'sell_crystal_street',
    'tuco_hq_jesse_robbed',
    'white_house_phone_call',
    'sleep_for_jesse',
    'prep_fulminate',
    'tuco_hq_boom',
    'tuco_biz_deals',
    'saul_laundering',
    'buy_car_wash',
    'tuco_kidnap_rv_cook',
    'pinkman_house_visit',
    'gus_pollos_heist',
    'superlab_yellow_cook',
    'post_raid_unlocked',
  ];

  if (portal.id === 'wh-to-street') {
    if (progress.storyPhase === 'morning_talk_skyler') {
      return { allowed: false, targetScene: portal.targetScene, reason: "Parle d'abord à Skyler dans la cuisine." };
    }
    if (progress.storyPhase === 'morning_fridge') {
      return { allowed: false, targetScene: portal.targetScene, reason: "N'oublie pas ton repas dans le frigo !" };
    }
    if (progress.storyPhase === 'go_to_school') {
      return { allowed: true, targetScene: 'jp_wynne_school' };
    }
    if (afterRaidPhases.includes(progress.storyPhase)) {
      return { allowed: true, targetScene: 'albuquerque_hub' };
    }
    return { allowed: false, targetScene: portal.targetScene, reason: 'Termine ta soirée en famille à la maison.' };
  }

  if (portal.id === 'wh-to-pool') {
    if (
      progress.storyPhase === 'talk_hank_backyard' ||
      progress.storyPhase === 'family_dinner' ||
      progress.storyPhase === 'go_to_sleep' ||
      afterRaidPhases.includes(progress.storyPhase)
    ) {
      return { allowed: true, targetScene: 'backyard_pool' };
    }
    return { allowed: false, targetScene: portal.targetScene, reason: "Pas besoin d'aller dans le jardin pour l'instant." };
  }

  if (portal.id === 'school-to-home') {
    if (progress.storyPhase === 'teach_class') {
      return { allowed: false, targetScene: 'white_house', reason: 'Donne ton cours de chimie au bureau avant de rentrer !' };
    }
    if (progress.storyPhase === 'steal_lab_gear') {
      return { allowed: false, targetScene: 'albuquerque_hub', reason: 'Récupère les 3 équipements du labo (F) avant de partir !' };
    }
    if (afterRaidPhases.includes(progress.storyPhase) && progress.storyPhase !== 'find_jesse_friends' && progress.storyPhase !== 'go_to_desert_rv') {
      return { allowed: true, targetScene: 'albuquerque_hub', spawnX: 0.11, spawnY: 0.56, spawnDir: 'E' };
    }
    return { allowed: true, targetScene: 'white_house' };
  }

  if (portal.id === 'pool-to-street') {
    if (afterRaidPhases.includes(progress.storyPhase)) return { allowed: true, targetScene: 'albuquerque_hub' };
    return { allowed: false, targetScene: 'albuquerque_hub', reason: 'Rentre par la baie vitrée dans la maison.' };
  }

  if (portal.id === 'hub-to-school') {
    if (afterRaidPhases.includes(progress.storyPhase) && progress.storyPhase !== 'find_jesse_friends' && progress.storyPhase !== 'go_to_desert_rv') {
      return { allowed: true, targetScene: 'jp_wynne_school' };
    }
    return { allowed: false, targetScene: 'jp_wynne_school', reason: "Retrouve d'abord Jesse dans le désert." };
  }

  if (portal.id === 'hub-to-desert') {
    if (afterRaidPhases.includes(progress.storyPhase) && progress.storyPhase !== 'find_jesse_friends') {
      return { allowed: true, targetScene: 'desert_rv' };
    }
    return { allowed: false, targetScene: 'desert_rv', reason: "Parle d'abord à Skinny Pete et Badger." };
  }

  if (portal.id === 'rv-to-interior') {
    if (
      progress.storyPhase === 'pinkman_house_visit' ||
      progress.storyPhase === 'gus_pollos_heist' ||
      progress.storyPhase === 'superlab_yellow_cook' ||
      progress.storyPhase === 'post_raid_unlocked'
    ) {
      // RV burned during Tuco climax — wait keep playable or explain burnt shell cleanly? Allow desert + optional burnt memory or re-enter in freeplay
      if (progress.storyPhase === 'pinkman_house_visit') {
        return { allowed: false, targetScene: 'rv_interior', reason: 'Le vieux camping-car a brûlé dans le désert avec Tuco ! Va chez les parents de Jesse.' };
      }
    }
    if (
      progress.storyPhase !== 'find_jesse_friends' &&
      progress.storyPhase !== 'go_to_desert_rv' &&
      progress.storyPhase !== 'steal_lab_gear' &&
      afterRaidPhases.includes(progress.storyPhase)
    ) {
      return { allowed: true, targetScene: 'rv_interior' };
    }
    return { allowed: false, targetScene: 'rv_interior', reason: "Il faut d'abord récupérer le matériel au lycée !" };
  }

  if (portal.id === 'rv-int-to-desert') {
    if (progress.storyPhase === 'cook_first_crystal') {
      return { allowed: false, targetScene: 'desert_rv', reason: 'Cuisine ton premier lot de 250 g (F) avant de sortir !' };
    }
    return { allowed: true, targetScene: 'desert_rv' };
  }

  if (portal.id === 'market-to-rv') {
    if (progress.storyPhase === 'jesse_supermarket') {
      if (progress.boughtSuppliesIds.length < 3) {
        return { allowed: false, targetScene: 'rv_interior', reason: 'Récupère les 3 ingrédients dans les rayons avant de rentrer au van !' };
      }
      return { allowed: true, targetScene: 'rv_interior', spawnX: 0.35, spawnY: 0.56, spawnDir: 'N' };
    }
    return { allowed: true, targetScene: 'albuquerque_hub', spawnX: 0.31, spawnY: 0.48, spawnDir: 'S' };
  }

  // City location chronological unlocks
  const lateAfterSaul: StoryPhase[] = [
    'saul_laundering',
    'buy_car_wash',
    'tuco_kidnap_rv_cook',
    'pinkman_house_visit',
    'gus_pollos_heist',
    'superlab_yellow_cook',
    'post_raid_unlocked',
  ];

  const sceneGateOrder: Partial<Record<SceneId, StoryPhase[]>> = {
    // Pollos Hermanos & Supermarket open EARLY as soon as Albuquerque opens!
    pollos_diner: afterRaidPhases,
    supermarket: [
      'cook_first_crystal',
      'sell_crystal_street',
      'tuco_hq_jesse_robbed',
      'white_house_phone_call',
      'sleep_for_jesse',
      'prep_fulminate',
      'tuco_hq_boom',
      'tuco_biz_deals',
      ...lateAfterSaul,
    ],
    tuco_hq: [
      'tuco_hq_jesse_robbed',
      'white_house_phone_call',
      'sleep_for_jesse',
      'prep_fulminate',
      'tuco_hq_boom',
      'tuco_biz_deals',
      ...lateAfterSaul,
    ],
    saul_office: lateAfterSaul,
    car_wash: [
      'buy_car_wash',
      'tuco_kidnap_rv_cook',
      'pinkman_house_visit',
      'gus_pollos_heist',
      'superlab_yellow_cook',
      'post_raid_unlocked',
    ],
    pinkman_house: [
      'pinkman_house_visit',
      'gus_pollos_heist',
      'superlab_yellow_cook',
      'post_raid_unlocked',
    ],
    junkyard: ['gus_pollos_heist', 'superlab_yellow_cook', 'post_raid_unlocked'],
    railroad: ['gus_pollos_heist', 'superlab_yellow_cook', 'post_raid_unlocked'],
    superlab: ['superlab_yellow_cook', 'post_raid_unlocked'],
    eladio_villa: ['post_raid_unlocked'],
  };

  const allowedPhasesForTarget = sceneGateOrder[portal.targetScene];
  if (allowedPhasesForTarget) {
    if (
      allowedPhasesForTarget.includes(progress.storyPhase) ||
      progress.unlockedSceneIds.includes(portal.targetScene)
    ) {
      return { allowed: true, targetScene: portal.targetScene };
    }
    return { allowed: false, targetScene: portal.targetScene, reason: 'Ce lieu se débloquera plus tard dans l’histoire.' };
  }

  return { allowed: true, targetScene: portal.targetScene };
}

export interface JournalChapterDef {
  id: string;
  order: number;
  title: string;
  seasonTag: string;
  phases: StoryPhase[];
  summary: string;
}

export const STORY_JOURNAL_CHAPTERS: JournalChapterDef[] = [
  {
    id: 'ch-1',
    order: 1,
    title: 'Journée ordinaire au lycée',
    seasonTag: 'S1 · Pilot',
    phases: ['morning_talk_skyler', 'morning_fridge', 'go_to_school', 'teach_class', 'return_home_evening'],
    summary: 'Parle à Skyler, prends ton repas au frigo et donne ton cours de chimie au lycée J.P. Wynne.',
  },
  {
    id: 'ch-2',
    order: 2,
    title: 'Dîner en famille & Descente DEA',
    seasonTag: 'S1 · Déclic',
    phases: ['evening_talk_skyler', 'talk_hank_backyard', 'family_dinner', 'go_to_sleep'],
    summary: 'Parle à Hank au barbecue, dîne à table avec toute la famille puis accompagne-le au petit matin.',
  },
  {
    id: 'ch-3',
    order: 3,
    title: 'Retrouver Jesse & Le Labo du Van',
    seasonTag: 'S1 · Fleetwood Bounder',
    phases: ['find_jesse_friends', 'go_to_desert_rv', 'steal_lab_gear', 'return_gear_to_rv', 'jesse_supermarket', 'cook_first_crystal'],
    summary: "Retrouve Jesse à To'hajiilee, récupère le matériel du lycée, fais les courses à Save-On et cuisine 250 g.",
  },
  {
    id: 'ch-4',
    order: 4,
    title: 'Vente dans la Rue & Trahison de Tuco',
    seasonTag: 'S1 · Street & QG',
    phases: ['sell_crystal_street', 'tuco_hq_jesse_robbed', 'white_house_phone_call', 'sleep_for_jesse'],
    summary: 'Confie le crystal à Skinny Pete et Badger (paiement à terme), puis Jesse se fait dépouiller au QG de Tuco.',
  },
  {
    id: 'ch-5',
    order: 5,
    title: 'Mercure Fulminé & « Heisenberg »',
    seasonTag: 'S1 · This is not meth',
    phases: ['prep_fulminate', 'tuco_hq_boom', 'tuco_biz_deals'],
    summary: 'Achète la poudre explosive à Save-On, fais trembler le QG de Tuco et conclus tes premiers gros deals.',
  },
  {
    id: 'ch-6',
    order: 6,
    title: 'Saul Goodman & Rachat du Car Wash',
    seasonTag: 'S2–S3 · Blanchiment',
    phases: ['saul_laundering', 'buy_car_wash'],
    summary: "Blanchis ton argent sale chez Saul puis paye $25 000 propres pour racheter l'A1A Car Wash à Bogdan.",
  },
  {
    id: 'ch-7',
    order: 7,
    title: 'Gaz Phosphine & Crash du Camping-Car',
    seasonTag: 'S2 · Climax Désert',
    phases: ['tuco_kidnap_rv_cook', 'pinkman_house_visit'],
    summary: 'Tuco vous enlève au van : empoisonne-le au gaz phosphine avec tes masques, crash le RV et retrouve Jesse chez ses parents.',
  },
  {
    id: 'ch-8',
    order: 8,
    title: 'Los Pollos, Superlabo & Don Eladio',
    seasonTag: 'S3–S4 · 99,1 % Empire',
    phases: ['gus_pollos_heist', 'superlab_yellow_cook', 'post_raid_unlocked'],
    summary: "Rencontre Gustavo Fring chez Los Pollos, braque le train de méthylamine et règne depuis le Superlabo jusqu'au Mexique.",
  },
];

export const WORLD_OBJECT_DIALOGUES: Record<
  string,
  { speakerName: string; speakerRole: string; lines: string[]; bonusCash?: number }
> = {
  inspect_wh_tv: {
    speakerName: 'Télévision du Salon',
    speakerRole: 'Infos d’Albuquerque',
    lines: [
      "Sur KOB 4, un reportage évoque la saisie de méthamphétamine artisanale dans la vallée.",
      "Walter coupe le son du salon en observant son propre reflet sur l'écran cathodique.",
    ],
  },
  inspect_wh_diploma: {
    speakerName: 'Cheminée des White',
    speakerRole: '308 Negra Arroyo',
    lines: [
      "À côté de la cheminée en briques brille la plaque du Prix Nobel à laquelle Walter a contribué autrefois.",
    ],
  },
  inspect_wh_coffee: {
    speakerName: 'Walter White',
    speakerRole: 'Comptoir Cuisine',
    lines: ["Walter avale une gorgée de café noir brûlant avant de commencer sa journée."],
  },
  inspect_wh_phone: {
    speakerName: 'Téléphone Mural Rouge',
    speakerRole: 'Cuisine White',
    lines: ["La ligne fixe est silencieuse pour l'instant. Un message de Bogdan clignote sur le répondeur."],
  },
  inspect_school_board: {
    speakerName: 'Walter White',
    speakerRole: 'Tableau Périodique',
    lines: ["35 · Br (Brome) et 56 · Ba (Baryum). La matière n'est qu'une question d'équilibre et d'énergie."],
  },
  inspect_school_shower: {
    speakerName: 'Équipement Sécurité',
    speakerRole: 'Salle de Chimie',
    lines: ["Douche d'urgence chimique vérifiée : pression nominale pour neutraliser les projections."],
  },
  inspect_teacher_papers: {
    speakerName: 'Bureau du Professeur',
    speakerRole: 'Anciennes Copies',
    lines: ["Une vieille copie de Jesse Pinkman annotée en rouge : « Ridicule ! Applique-toi ! »"],
  },
  inspect_pool_water: {
    speakerName: 'Walter White',
    speakerRole: 'Piscine des White',
    lines: ["La surface turquoise miroite paisiblement sous le ciel crépusculaire d'Albuquerque."],
  },
  inspect_pool_grill: {
    speakerName: 'Barbecue Weber',
    speakerRole: 'Terrasse Jardin',
    lines: ["Les braises crépitent sous les brochettes de Hank."],
  },
  inspect_saul_bench: {
    speakerName: 'Banc Public',
    speakerRole: 'Avenue d’Albuquerque',
    lines: ["« Vous avez été arrêté ? Appelez Saul Goodman au (505) 503-4455 ! »"],
  },
  inspect_lavanderia_door: {
    speakerName: 'Grille de Ventilation',
    speakerRole: 'Lavandería Brillante',
    lines: ["Une chaleur industrielle et un souffle de filtre à charbon actif s'échappent du sous-sol."],
  },
  inspect_rv_barrels: {
    speakerName: 'Campement du Désert',
    speakerRole: "To'hajiilee",
    lines: ["Fûts bleus en polyéthylène haute densité alignés contre l'auvent du camping-car."],
  },
  inspect_rv_table: {
    speakerName: 'Table Pliante',
    speakerRole: 'Campement RV',
    lines: ["Deux chaises pliantes face aux roches rouges du Nouveau-Mexique."],
  },
  inspect_rv_dash: {
    speakerName: 'Fleetwood Bounder 1986',
    speakerRole: 'Porte du Van',
    lines: ["Trois bandes de scotch beige bouchent les impacts de balles sur la portière passager."],
  },
  inspect_rv_sink: {
    speakerName: 'Réservoir & Propane',
    speakerRole: 'Camping-Car',
    lines: ["Évier alimenté et bouteille de propane prête pour alimenter le brûleur de fortune."],
  },
  inspect_tuco_desk: {
    speakerName: 'Bureau de Tuco',
    speakerRole: 'QG Salamanca',
    lines: ["Couteau Bowie planté à côté d'une balance à plateaux en laiton et de liasses froissées."],
  },
  inspect_tuco_bag: {
    speakerName: 'Sac de Frappe',
    speakerRole: 'QG Salamanca',
    lines: ["Le cuir rouge porte les traces d'entraînements brutaux de Tuco."],
  },
  inspect_pinkman_piano: {
    speakerName: 'Piano Droit',
    speakerRole: 'Maison Pinkman',
    lines: ["Un salon bourgeois impeccable — l'opposé total de l'ancien appartement de Jesse."],
  },
  inspect_pinkman_photos: {
    speakerName: 'Cadres Familiaux',
    speakerRole: 'Escalier Pinkman',
    lines: ["Des photos de classe et trophées scolaires du petit frère de Jesse."],
  },
  inspect_market_checkout: {
    speakerName: 'Caméras Save-On',
    speakerRole: 'Rayons & Caisse',
    lines: ["Règle numéro un : ne pas tout acheter dans le même magasin ni revenir avant le réassort."],
  },
  inspect_saul_constitution: {
    speakerName: 'Cabinet Goodman',
    speakerRole: 'Décor « We the People »',
    lines: ["Piliers en polystyrène et copie encadrée de la Constitution américaine."],
  },
  inspect_saul_burners: {
    speakerName: 'Tiroir à Burners',
    speakerRole: 'Bureau de Saul',
    lines: ["Des dizaines de téléphones prépayés jetables rangés par carton."],
  },
  inspect_pollos_bucket: {
    speakerName: 'Arrière-Cuisine Pollos',
    speakerRole: 'Porte Employees Only',
    lines: ["Des fûts d'huile jaunes frappés de l'emblème Los Pollos Hermanos partent chaque matin vers l'I-40."],
  },
  inspect_carwash_tunnel: {
    speakerName: 'Tunnel & Comptoir A1A',
    speakerRole: 'Station de Lavage',
    lines: ["Le billet de $1 encadré trône près de la caisse A1A Car Wash."],
  },
  inspect_lab_camera: {
    speakerName: 'Caméra de Surveillance',
    speakerRole: 'Superlabo Souterrain',
    lines: ["Le servomoteur suit Walter à travers les cuves inox."],
  },
  use_junkyard_magnet: {
    speakerName: 'Grue à Électroaimant',
    speakerRole: "Casse Auto d'Old Joe",
    lines: [
      "VROOOOM !! Le champ magnétique arrache les ferrailles et efface les disques durs !",
      "« YEAH BITCH ! MAGNETS !! »",
    ],
    bonusCash: 1500,
  },
  inspect_crusher: {
    speakerName: 'Presse Hydraulique',
    speakerRole: "Casse d'Old Joe",
    lines: ["Capable de broyer n'importe quelle carrosserie en bloc de métal."],
  },
  inspect_eladio_zafiro: {
    speakerName: 'Zafiro Añejo',
    speakerRole: 'Table de la Villa',
    lines: ["La bouteille mythique au bouchon bleu saphir offerte à Don Eladio. (+$5 000 Propre)"],
    bonusCash: 5000,
  },
  inspect_eladio_pool: {
    speakerName: 'Piscine de l’Hacienda',
    speakerRole: 'Villa Don Eladio',
    lines: ["Sous le soleil du Mexique, le silence règne sur l'ancien empire du Cartel."],
  },
};

export function createDefaultPlayerProgress(): PlayerProgressSave {
  return {
    storyPhase: 'morning_talk_skyler',
    hasLunch: false,
    taughtLesson: false,
    stolenGearIds: [],
    placedRvGearIds: [],
    boughtSuppliesIds: [],
    cookedBatches: 0,
    bestPurityPct: 0,
    crystalStockGrams: 0,
    launderedCash: 0,
    dirtyCash: 0,
    carWashOwned: false,
    storeCooldownUntil: 0,
    storeTripPurchases: 0,
    pseudoQty: 0,
    lithiumQty: 0,
    solventQty: 0,
    methylamineQty: 0,
    hasFulminate: false,
    tucoDealsCount: 0,
    pendingStreetPayouts: [],
    negotiatedActors: [],
    sideQuestDoneIds: [],
    inspectedIds: [],
    soldByActorIds: [],
    unlockedSceneIds: ['white_house'],
    sceneId: 'white_house',
    playerX: 0.50,
    playerY: 0.72,
    playerDir: 'S',
    cash: 150,
    hearts: 3,
    collectedIds: [],
    talkedActorIds: [],
    visitedSceneIds: ['white_house'],
    completedQuestIds: [],
    activeCharId: 'walter',
    activeSkinId: 'teacher',
    companionCharId: null,
    equippedMask: false,
    equippedHat: false,
    unlockedHat: false,
    unlockedChemSuit: false,
    placedProps: [],
    ownedPropCounts: {},
    hotbarIds: [],
    inCar: false,
    carSceneId: 'albuquerque_hub',
    carX: 0.228,
    carY: 0.398,
    carDir: 'SW',
  };
}

export function loadPlayerProgress(): PlayerProgressSave {
  try {
    const raw =
      window.localStorage.getItem(PROGRESS_STORAGE_KEY) ||
      window.localStorage.getItem('breaking_pixels_solo_save_v4');
    if (!raw) return createDefaultPlayerProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgressSave> & { storyPhase?: string };
    const def = createDefaultPlayerProgress();

    // Map legacy phase smoothly if present
    let phase: StoryPhase = (parsed.storyPhase as StoryPhase) ?? def.storyPhase;
    if ((parsed.storyPhase as string) === 'tuco_junkyard_deal') {
      phase = 'tuco_hq_jesse_robbed';
    }

    const validScene: SceneId =
      parsed.sceneId && WORLD_SCENES[parsed.sceneId] ? parsed.sceneId : def.sceneId;
    const isJesseMarket = phase === 'jesse_supermarket';
    const isSuperlab = validScene === 'superlab';
    const rawX = typeof parsed.playerX === 'number' ? parsed.playerX : def.playerX;
    const rawY = typeof parsed.playerY === 'number' ? parsed.playerY : def.playerY;
    const safePos = resolveNearestFreePoint(WORLD_SCENES[validScene], rawX, rawY);

    const lateEmpire =
      phase === 'tuco_biz_deals' ||
      phase === 'saul_laundering' ||
      phase === 'buy_car_wash' ||
      phase === 'tuco_kidnap_rv_cook' ||
      phase === 'pinkman_house_visit' ||
      phase === 'gus_pollos_heist' ||
      phase === 'superlab_yellow_cook' ||
      phase === 'post_raid_unlocked';

    const unlockedChem =
      Boolean(parsed.unlockedChemSuit) || phase === 'superlab_yellow_cook' || phase === 'post_raid_unlocked';

    return {
      ...def,
      storyPhase: phase,
      hasLunch: Boolean(parsed.hasLunch),
      taughtLesson: Boolean(parsed.taughtLesson),
      stolenGearIds: Array.isArray(parsed.stolenGearIds) ? parsed.stolenGearIds : [],
      placedRvGearIds: Array.isArray(parsed.placedRvGearIds) ? parsed.placedRvGearIds : [],
      boughtSuppliesIds: Array.isArray(parsed.boughtSuppliesIds) ? parsed.boughtSuppliesIds : [],
      cookedBatches: typeof parsed.cookedBatches === 'number' ? parsed.cookedBatches : 0,
      bestPurityPct: typeof parsed.bestPurityPct === 'number' ? parsed.bestPurityPct : 0,
      crystalStockGrams: typeof parsed.crystalStockGrams === 'number' ? parsed.crystalStockGrams : 0,
      launderedCash: typeof parsed.launderedCash === 'number' ? parsed.launderedCash : 0,
      dirtyCash: typeof parsed.dirtyCash === 'number' ? parsed.dirtyCash : 0,
      carWashOwned: Boolean(parsed.carWashOwned),
      storeCooldownUntil: typeof parsed.storeCooldownUntil === 'number' ? parsed.storeCooldownUntil : 0,
      storeTripPurchases: typeof parsed.storeTripPurchases === 'number' ? parsed.storeTripPurchases : 0,
      pseudoQty: typeof parsed.pseudoQty === 'number' ? parsed.pseudoQty : (phase === 'cook_first_crystal' ? 2 : 0),
      lithiumQty: typeof parsed.lithiumQty === 'number' ? parsed.lithiumQty : (phase === 'cook_first_crystal' ? 2 : 0),
      solventQty: typeof parsed.solventQty === 'number' ? parsed.solventQty : (phase === 'cook_first_crystal' ? 2 : 0),
      methylamineQty: typeof parsed.methylamineQty === 'number' ? parsed.methylamineQty : (unlockedChem ? 3 : 0),
      hasFulminate: Boolean(parsed.hasFulminate),
      tucoDealsCount: typeof parsed.tucoDealsCount === 'number' ? parsed.tucoDealsCount : 0,
      pendingStreetPayouts: Array.isArray(parsed.pendingStreetPayouts) ? parsed.pendingStreetPayouts : [],
      negotiatedActors: Array.isArray(parsed.negotiatedActors) ? parsed.negotiatedActors : [],
      sideQuestDoneIds: Array.isArray(parsed.sideQuestDoneIds) ? parsed.sideQuestDoneIds : [],
      inspectedIds: Array.isArray(parsed.inspectedIds) ? parsed.inspectedIds : [],
      soldByActorIds: Array.isArray(parsed.soldByActorIds) ? parsed.soldByActorIds : [],
      unlockedSceneIds: Array.isArray(parsed.unlockedSceneIds) ? parsed.unlockedSceneIds : def.unlockedSceneIds,
      sceneId: validScene,
      playerX: safePos.x,
      playerY: safePos.y,
      playerDir: parsed.playerDir ?? 'S',
      cash: typeof parsed.cash === 'number' ? parsed.cash : def.cash,
      hearts: typeof parsed.hearts === 'number' ? parsed.hearts : 3,
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      talkedActorIds: Array.isArray(parsed.talkedActorIds) ? parsed.talkedActorIds : [],
      visitedSceneIds: Array.isArray(parsed.visitedSceneIds) ? parsed.visitedSceneIds : ['white_house'],
      completedQuestIds: Array.isArray(parsed.completedQuestIds) ? parsed.completedQuestIds : [],
      activeCharId: isJesseMarket ? 'jesse' : 'walter',
      activeSkinId: isJesseMarket
        ? 'classic'
        : isSuperlab && unlockedChem
          ? 'chem'
          : (parsed.activeSkinId === 'chem' && !unlockedChem
              ? 'teacher'
              : (parsed.activeSkinId ?? 'teacher')),
      companionCharId: parsed.companionCharId ?? null,
      equippedMask: Boolean(parsed.equippedMask),
      equippedHat: Boolean(parsed.equippedHat),
      unlockedHat: Boolean(parsed.unlockedHat) || lateEmpire,
      unlockedChemSuit: unlockedChem,
      placedProps: Array.isArray(parsed.placedProps) ? parsed.placedProps : [],
      ownedPropCounts:
        parsed.ownedPropCounts && typeof parsed.ownedPropCounts === 'object' ? parsed.ownedPropCounts : {},
      hotbarIds: Array.isArray(parsed.hotbarIds) ? parsed.hotbarIds : [],
      inCar: Boolean(parsed.inCar),
      carSceneId: parsed.carSceneId && WORLD_SCENES[parsed.carSceneId] ? parsed.carSceneId : 'albuquerque_hub',
      carX: typeof parsed.carX === 'number' ? parsed.carX : 0.228,
      carY: typeof parsed.carY === 'number' ? parsed.carY : 0.398,
      carDir: parsed.carDir ?? 'SW',
    };
  } catch {
    return createDefaultPlayerProgress();
  }
}

export function savePlayerProgress(progress: PlayerProgressSave): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function evaluateStoryQuest(
  quest: StoryQuest,
  progress: PlayerProgressSave,
): boolean {
  if (progress.completedQuestIds.includes(quest.id)) return true;
  if (quest.talkActorId && !progress.talkedActorIds.includes(quest.talkActorId)) return false;
  if (quest.visitSceneId && !progress.visitedSceneIds.includes(quest.visitSceneId)) return false;
  if (quest.collectIds && !quest.collectIds.every((id) => progress.collectedIds.includes(id))) {
    return false;
  }
  return true;
}

export function isScenePointBlocked(
  scene: WorldSceneDef,
  nx: number,
  ny: number,
  marginX = 0.011,
  marginY = 0.009,
): boolean {
  if (
    nx - marginX < scene.walkMinX ||
    nx + marginX > scene.walkMaxX ||
    ny - marginY < scene.walkMinY ||
    ny + marginY > scene.walkMaxY
  ) {
    return true;
  }
  for (const box of scene.obstacles) {
    if (
      nx + marginX > box.x1 &&
      nx - marginX < box.x2 &&
      ny + marginY > box.y1 &&
      ny - marginY < box.y2
    ) {
      return true;
    }
  }
  return false;
}

export function resolveNearestFreePoint(
  scene: WorldSceneDef,
  nx: number,
  ny: number,
  marginX = 0.011,
  marginY = 0.009,
): { x: number; y: number } {
  const clampedX = Math.max(
    scene.walkMinX + marginX + 0.002,
    Math.min(scene.walkMaxX - marginX - 0.002, nx),
  );
  const clampedY = Math.max(
    scene.walkMinY + marginY + 0.002,
    Math.min(scene.walkMaxY - marginY - 0.002, ny),
  );
  if (!isScenePointBlocked(scene, clampedX, clampedY, marginX, marginY)) {
    return { x: Number(clampedX.toFixed(4)), y: Number(clampedY.toFixed(4)) };
  }
  for (let r = 0.012; r <= 0.30; r += 0.012) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const cx = clampedX + Math.cos(a) * r;
      const cy = clampedY + Math.sin(a) * r;
      if (!isScenePointBlocked(scene, cx, cy, marginX, marginY)) {
        return { x: Number(cx.toFixed(4)), y: Number(cy.toFixed(4)) };
      }
    }
  }
  return {
    x: Number(((scene.walkMinX + scene.walkMaxX) / 2).toFixed(4)),
    y: Number(((scene.walkMinY + scene.walkMaxY) / 2).toFixed(4)),
  };
}

export function findTriggeredPortal(
  scene: WorldSceneDef,
  nx: number,
  ny: number,
): ScenePortal | null {
  for (const p of scene.portals) {
    if (nx >= p.x1 && nx <= p.x2 && ny >= p.y1 && ny <= p.y2) {
      return p;
    }
  }
  return null;
}
