import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CAR_WASH_PRICE,
  evaluateStoryQuest,
  findTriggeredPortal,
  getDynamicActorDialogue,
  isPortalAllowed,
  isScenePointBlocked,
  resolveNearestFreePoint,
  STORE_RESTOCK_COOLDOWN_MS,
  STORY_QUESTS,
  WORLD_OBJECT_DIALOGUES,
  WORLD_SCENES,
} from '../engine/breakingBadLevel';
import { drawAztekDrivewayCover, drawPontiacAztek } from '../engine/carRenderer';
import {
  CharacterSpriteSet,
  renderPortraitBust,
  renderPosedHero256,
  vectorToDirection8,
} from '../engine/spriteAnimator';
import {
  CollectibleKind,
  DialogueChoice,
  PendingStreetPayout,
  PlacedWorldProp,
  PlayerProgressSave,
  PROP_MAP_BY_ID,
  PropKind,
  SceneActor,
  SceneId,
  SceneInteractable,
  StoryPhase,
  WorldSceneDef,
} from '../types/gameWorld';
import {
  Direction8,
  EmoteType,
  getCharacterSkin,
  getSkinCacheKey,
  HeroAction,
  HeroCharacterId,
} from '../types/hero';
import { soundFx } from '../utils/soundFx';
import { CookCrystalModal } from './CookCrystalModal';
import { InventoryModal } from './InventoryModal';
import { PixelUiIcon } from './PixelIcons';
import { QuestJournalModal } from './QuestJournalModal';
import { StealGearModal, StealGearTarget } from './StealGearModal';
import { TeachClassModal } from './TeachClassModal';

interface PlayViewProps {
  progress: PlayerProgressSave;
  onUpdateProgress: (updater: (prev: PlayerProgressSave) => PlayerProgressSave) => void;
  spritesByKey: Record<string, CharacterSpriteSet | undefined>;
  mapImages: Record<string, HTMLImageElement>;
  propCanvases: Record<string, HTMLCanvasElement>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  paused: boolean;
  onOpenPause: () => void;
  onOpenMap: () => void;
  onTriggerSleepRaid: () => void;
  onTriggerTucoClimax: () => void;
}

interface ActiveDialogue {
  speakerName: string;
  speakerRole: string;
  charId: SceneActor['charId'];
  skinId?: string;
  lines: string[];
  choices?: DialogueChoice[];
  lineIndex: number;
  choiceReply: string | null;
  advanceToPhase?: StoryPhase;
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

interface FloatingBanner {
  text: string;
  subtext?: string;
  until: number;
}

const EMPIRE_ACTIVE_PHASES: StoryPhase[] = [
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

const GUS_REVEALED_PHASES: StoryPhase[] = [
  'gus_pollos_heist',
  'superlab_yellow_cook',
  'post_raid_unlocked',
];

function getEffectiveSceneActors(
  sc: WorldSceneDef,
  prog: PlayerProgressSave,
): SceneActor[] {
  const result: SceneActor[] = [];
  for (const actor of sc.actors) {
    // Gus is hidden in Los Pollos until Tuco arc is resolved
    if (actor.id === 'npc-gus-pollos' && !GUS_REVEALED_PHASES.includes(prog.storyPhase)) {
      continue;
    }
    // Bogdan leaves A1A Car Wash once Walter buys it; Skyler runs the register
    if (actor.id === 'npc-bogdan' && prog.carWashOwned) {
      result.push({
        id: 'npc-skyler-carwash',
        charId: 'skyler',
        skinId: 'classic',
        name: 'Skyler',
        role: 'Gérante A1A Car Wash',
        kind: 'npc',
        x: actor.x,
        y: actor.y,
        dir: 'S',
        dialogue: [
          "« Passe une bonne journée A1A ! » Utilise la caisse juste à côté pour blanchir notre argent sale sans aucun frais.",
        ],
      });
      continue;
    }
    // Family dinner in White House: gather everyone around the oval table
    if (sc.id === 'white_house' && prog.storyPhase === 'family_dinner') {
      if (actor.id === 'npc-skyler') {
        result.push({ ...actor, x: 0.725, y: 0.75, dir: 'E' });
        continue;
      }
      if (actor.id === 'npc-flynn') {
        result.push({ ...actor, x: 0.925, y: 0.75, dir: 'W' });
        continue;
      }
    }
    result.push(actor);
  }
  if (sc.id === 'white_house' && prog.storyPhase === 'family_dinner') {
    result.push({
      id: 'npc-hank-dinner',
      charId: 'hank',
      skinId: 'civil',
      name: 'Hank',
      role: 'À table',
      kind: 'npc',
      x: 0.83,
      y: 0.65,
      dir: 'S',
      dialogue: [
        "Ces côtes de porc sont royales Skyler ! Allez Walt, assieds-toi à table avec nous (F) !",
      ],
    });
  }
  return result;
}

const CAR_DRIVABLE_SCENES: SceneId[] = ['albuquerque_hub', 'desert_rv', 'junkyard'];
const HOME_DRIVEWAY_CAR_POS = { x: 0.228, y: 0.398 };

function isPointBlockedByParkedCar(
  prog: PlayerProgressSave,
  sceneId: SceneId,
  nx: number,
  ny: number,
): boolean {
  if (prog.inCar || !CAR_DRIVABLE_SCENES.includes(sceneId)) return false;
  const carScene = prog.carSceneId ?? 'albuquerque_hub';
  if (carScene !== sceneId) return false;
  const cx = prog.carX ?? HOME_DRIVEWAY_CAR_POS.x;
  const cy = prog.carY ?? HOME_DRIVEWAY_CAR_POS.y;
  return nx >= cx - 0.036 && nx <= cx + 0.036 && ny >= cy - 0.045 && ny <= cy + 0.022;
}

const STEAL_GEAR_CONFIG: Record<
  string,
  { target: StealGearTarget; role: string; lines: string[] }
> = {
  school_gear_glassware: {
    target: {
      gearId: 'gear-glassware',
      title: 'Verrerie de Synthèse Pyrex',
      cabinetLabel: 'Armoire Vitrée · Paillasse Gauche',
      tutorialNote:
        "Ballons à fond rond Kjeldahl, colonnes à distiller et condenseurs à reflux : ils résistent aux fortes montées thermiques sans faire éclater la réaction.",
    },
    role: 'Tuto Matériel · Verrerie de synthèse',
    lines: [
      "Walter récupère les ballons à fond rond, colonnes Vigreux et condenseurs en borosilicate sans faire le moindre bruit.",
      "« Sans verrerie pyrex adaptée, la distillation échoue et la pureté s'effondre dès les premières vapeurs. »",
    ],
  },
  school_gear_masks: {
    target: {
      gearId: 'gear-masks',
      title: 'Masques Respiratoires & Gants',
      cabinetLabel: 'Vestiaire Sécurité Chimie',
      tutorialNote:
        "Filtres à cartouches organiques et gants néoprène : indispensables contre les gaz de phosphine et projections acides dans un espace clos.",
    },
    role: 'Tuto Matériel · Sécurité & Protection',
    lines: [
      "Walter subtilise deux demi-masques à double cartouche filtrante et des gants épais en néoprène.",
      "« Les vapeurs de phosphine dans le camping-car tuent en quelques secondes. Personne ne cuisine sans masque. »",
    ],
  },
  school_gear_reagents: {
    target: {
      gearId: 'gear-reagents',
      title: 'Plaques Chauffantes & Balances',
      cabinetLabel: 'Réserve Réactifs · Fond du Labo',
      tutorialNote:
        "Plaques de chauffe régulées et balances de précision au milligramme : la clé pour maintenir une température constante et doser chaque précurseur.",
    },
    role: 'Tuto Matériel · Chauffe & Précision',
    lines: [
      "Walter emballe soigneusement les plaques chauffantes régulées et les balances analytiques dans sa caisse.",
      "« Chaleur stable, dosages millimétrés : voilà la différence entre la camelote et la vraie chimie. »",
    ],
  },
};

function drawCollectiblePixel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: CollectibleKind,
  timeSec: number,
  u: number,
) {
  const bob = Math.round(Math.sin(timeSec * 4.2 + cx * 0.03) * 3);
  const y = Math.round(cy + bob);
  const x = Math.round(cx);

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(
    Math.round(x - 3 * u),
    Math.round(cy + 3.5 * u),
    Math.round(6 * u),
    Math.round(2 * u),
  );

  if (kind === 'crystal') {
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(x - 2.4 * u, y - 3.2 * u, 4.8 * u, 6.4 * u);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x - 1.6 * u, y - 4 * u, 3.2 * u, 7.2 * u);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(x - 0.8 * u, y - 3.2 * u, 1.6 * u, 4 * u);
  } else if (kind === 'cash') {
    ctx.fillStyle = '#14532D';
    ctx.fillRect(x - 3.6 * u, y - 2.2 * u, 7.2 * u, 4.4 * u);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(x - 3 * u, y - 1.8 * u, 6 * u, 3.6 * u);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(x - 0.9 * u, y - 2.2 * u, 1.8 * u, 4.4 * u);
  } else if (kind === 'barrel') {
    ctx.fillStyle = '#CA8A04';
    ctx.fillRect(x - 2.6 * u, y - 3.4 * u, 5.2 * u, 6.8 * u);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(x - 2.1 * u, y - 2.1 * u, 4.2 * u, 3.8 * u);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x - 2.6 * u, y - 0.7 * u, 5.2 * u, 0.9 * u);
  } else {
    ctx.fillStyle = '#B45309';
    ctx.fillRect(x - 3 * u, y - 3 * u, 6 * u, 6 * u);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(x - 2.1 * u, y - 2.1 * u, 4.2 * u, 4.2 * u);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x - 0.9 * u, y - 0.9 * u, 1.8 * u, 1.8 * u);
  }
  ctx.restore();
}

function isInteractableActive(
  item: SceneInteractable,
  prog: PlayerProgressSave,
): boolean {
  if (item.requiredPhases && !item.requiredPhases.includes(prog.storyPhase)) {
    return false;
  }
  if (
    item.hideIfGearCollected &&
    prog.stolenGearIds.includes(item.hideIfGearCollected)
  ) {
    return false;
  }
  if (
    item.hideIfSupplyCollected &&
    prog.boughtSuppliesIds.includes(item.hideIfSupplyCollected)
  ) {
    return false;
  }
  return true;
}

export const PlayView: React.FC<PlayViewProps> = ({
  progress,
  onUpdateProgress,
  spritesByKey,
  mapImages,
  propCanvases,
  soundEnabled,
  onToggleSound,
  paused,
  onOpenPause,
  onOpenMap,
  onTriggerSleepRaid,
  onTriggerTucoClimax,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement>(null);

  const [viewportSize, setViewportSize] = useState({ w: 1120, h: 630 });
  const [dialogue, setDialogue] = useState<ActiveDialogue | null>(null);
  const [nearbyNpc, setNearbyNpc] = useState<SceneActor | null>(null);
  const [nearbyInteractable, setNearbyInteractable] = useState<SceneInteractable | null>(
    null,
  );
  const [nearbyCar, setNearbyCar] = useState(false);
  const [banner, setBanner] = useState<FloatingBanner | null>(null);
  const [sceneFade, setSceneFade] = useState(false);
  const [cookModalMode, setCookModalMode] = useState<'rv' | 'superlab' | null>(null);
  const [showJournal, setShowJournal] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showTeachModal, setShowTeachModal] = useState(false);
  const [placingPropKind, setPlacingPropKind] = useState<PropKind | null>(null);
  const [stealTarget, setStealTarget] = useState<{
    itemId: string;
    target: StealGearTarget;
  } | null>(null);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const spritesRef = useRef(spritesByKey);
  spritesRef.current = spritesByKey;
  const mapImagesRef = useRef(mapImages);
  mapImagesRef.current = mapImages;
  const propCanvasesRef = useRef(propCanvases);
  propCanvasesRef.current = propCanvases;
  const dialogueRef = useRef(dialogue);
  dialogueRef.current = dialogue;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const showCookModalRef = useRef(false);
  showCookModalRef.current = cookModalMode !== null;
  const showJournalRef = useRef(false);
  showJournalRef.current = showJournal;
  const showInventoryRef = useRef(false);
  showInventoryRef.current = showInventory;
  const showTeachModalRef = useRef(false);
  showTeachModalRef.current = showTeachModal;
  const placingPropRef = useRef<PropKind | null>(null);
  placingPropRef.current = placingPropKind;
  const pointerWorldRef = useRef<{ nx: number; ny: number } | null>(null);
  const stealTargetRef = useRef(stealTarget);
  stealTargetRef.current = stealTarget;
  const exhaustRef = useRef<
    Array<{ x: number; y: number; vx: number; vy: number; life: number; size: number }>
  >([]);
  const hornFlashUntilRef = useRef(0);
  const explosionUntilRef = useRef(0);
  const notifiedPayoutIdsRef = useRef<Set<string>>(new Set());

  const isEmpireActive = EMPIRE_ACTIVE_PHASES.includes(progress.storyPhase);

  // Welcome notice at start of Episode 1
  useEffect(() => {
    if (
      progress.sceneId === 'white_house' &&
      progress.storyPhase === 'morning_talk_skyler'
    ) {
      setBanner({
        text: 'Maison des White · 308 Negra Arroyo Lane',
        subtext: 'Parle à Skyler dans la cuisine',
        until: performance.now() + 3600,
      });
    }
  }, []);

  const playerRef = useRef({
    sceneId: progress.sceneId,
    x: progress.playerX,
    y: progress.playerY,
    dir: progress.playerDir as Direction8,
    phase: 0,
    isMoving: false,
    action: 'idle' as HeroAction,
    emote: null as EmoteType,
    emoteTimer: 0,
    emoteDuration: 0.55,
    portalCooldown: 0,
    portalWarnCooldown: 0,
    stepTimer: 0,
    targetX: null as number | null,
    targetY: null as number | null,
  });

  const companionRef = useRef({
    x: Math.max(0.1, progress.playerX - 0.06),
    y: progress.playerY + 0.03,
    dir: 'S' as Direction8,
    phase: 0,
    isMoving: false,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const touchVecRef = useRef({ dx: 0, dy: 0 });
  const lastSavedPosRef = useRef({ x: progress.playerX, y: progress.playerY, time: 0 });

  useEffect(() => {
    const sc = WORLD_SCENES[progress.sceneId] ?? WORLD_SCENES.white_house;
    if (
      playerRef.current.sceneId !== progress.sceneId ||
      Math.hypot(
        playerRef.current.x - progress.playerX,
        playerRef.current.y - progress.playerY,
      ) > 0.22
    ) {
      playerRef.current.sceneId = progress.sceneId;
      playerRef.current.x = progress.playerX;
      playerRef.current.y = progress.playerY;
      playerRef.current.dir = progress.playerDir;
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      playerRef.current.portalCooldown = 0.55;
      companionRef.current.x = Math.max(sc.walkMinX + 0.02, progress.playerX - 0.06);
      companionRef.current.y = Math.min(sc.walkMaxY - 0.02, progress.playerY + 0.03);
    }
  }, [progress.sceneId, progress.playerX, progress.playerY, progress.playerDir]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = Math.max(320, Math.floor(entry.contentRect.height));
        setViewportSize({ w, h });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const showNotice = useCallback((text: string, subtext?: string, ms = 2800) => {
    setBanner({ text, subtext, until: performance.now() + ms });
  }, []);

  const applyPhaseProgression = useCallback(
    (
      nextPhase?: StoryPhase,
      unlockScenes?: SceneId[],
      transition?: ActiveDialogue['transition'],
    ) => {
      if (!nextPhase && (!unlockScenes || unlockScenes.length === 0) && !transition) {
        return;
      }
      if (transition) {
        const p = playerRef.current;
        p.portalCooldown = 0.75;
        p.targetX = null;
        p.targetY = null;
        p.sceneId = transition.sceneId;
        p.x = transition.x;
        p.y = transition.y;
        p.dir = transition.dir;
        setSceneFade(true);
        window.setTimeout(() => setSceneFade(false), 200);
      }
      onUpdateProgress((prev) => {
        const mergedUnlocked = unlockScenes
          ? Array.from(new Set([...prev.unlockedSceneIds, ...unlockScenes]))
          : prev.unlockedSceneIds;
        const visited =
          transition && !prev.visitedSceneIds.includes(transition.sceneId)
            ? [...prev.visitedSceneIds, transition.sceneId]
            : prev.visitedSceneIds;
        return {
          ...prev,
          storyPhase: nextPhase ?? prev.storyPhase,
          unlockedSceneIds: mergedUnlocked,
          sceneId: transition ? transition.sceneId : prev.sceneId,
          playerX: transition ? transition.x : prev.playerX,
          playerY: transition ? transition.y : prev.playerY,
          playerDir: transition ? transition.dir : prev.playerDir,
          activeCharId: transition?.charId ?? prev.activeCharId,
          activeSkinId: transition?.skinId ?? prev.activeSkinId,
          visitedSceneIds: visited,
        };
      });
    },
    [onUpdateProgress],
  );

  const prevStoryPhaseRef = useRef<StoryPhase>(progress.storyPhase);
  useEffect(() => {
    const prevPhase = prevStoryPhaseRef.current;
    const nextPhase = progress.storyPhase;
    if (prevPhase === nextPhase) return;
    prevStoryPhaseRef.current = nextPhase;

    if (nextPhase === 'go_to_desert_rv') {
      showNotice(
        "Désert de To'hajiilee débloqué",
        "Prends la route tout à l'est vers le van de Jesse.",
        3600,
      );
    } else if (nextPhase === 'return_gear_to_rv') {
      showNotice(
        'Matériel du labo complet (3/3)',
        'Retourne au désert et entre dans le camping-car.',
        3600,
      );
    } else if (nextPhase === 'jesse_supermarket') {
      showNotice(
        'Tu joues Jesse · Supermarché',
        'Prends la pseudoéphédrine, les piles et le solvant (3/3).',
        3800,
      );
    } else if (nextPhase === 'cook_first_crystal') {
      showNotice(
        'Jesse est revenu avec les produits !',
        'Approche de la paillasse du van (F) pour cuisiner le crystal.',
        3800,
      );
    } else if (nextPhase === 'sell_crystal_street') {
      showNotice(
        'Crystal prêt pour la rue !',
        'Confie tes lots à Skinny Pete et Badger (paiement différé après vente).',
        3800,
      );
    } else if (nextPhase === 'tuco_hq_jesse_robbed') {
      showNotice(
        'QG de Tuco Salamanca ouvert !',
        'Envoie 250 g à Tuco sur l’avenue d’Albuquerque.',
        3800,
      );
    } else if (nextPhase === 'white_house_phone_call') {
      showNotice(
        'Téléphone rouge · Appel urgent',
        'Réponds au téléphone mural dans la cuisine des White (F).',
        3800,
      );
    } else if (nextPhase === 'sleep_for_jesse') {
      showNotice(
        'Nuit agitée · Va dormir',
        'Rejoins ta chambre pour retrouver tes idées demain matin.',
        3600,
      );
    } else if (nextPhase === 'prep_fulminate') {
      showNotice(
        'Matin · Plan Mercure Fulminé',
        'Passe chez Save-On acheter de la poudre explosive et cuisine 250 g au RV !',
        4000,
      );
    } else if (nextPhase === 'tuco_biz_deals') {
      showNotice(
        'Respect de Tuco gagné !',
        'Complète 2 grosses livraisons de 250 g pour débloquer Saul.',
        3800,
      );
    } else if (nextPhase === 'saul_laundering') {
      showNotice(
        'Cabinet de Saul Goodman ouvert',
        "Va blanchir ton argent sale chez Saul sur l'avenue d'Albuquerque.",
        3800,
      );
    } else if (nextPhase === 'buy_car_wash') {
      showNotice(
        'Objectif A1A Car Wash',
        `Réunis $${CAR_WASH_PRICE.toLocaleString('fr-FR')} d'argent propre et va acheter le Car Wash à Bogdan !`,
        4000,
      );
    } else if (nextPhase === 'tuco_kidnap_rv_cook') {
      showNotice(
        'A1A Car Wash acquis !',
        'Retourne au camping-car dans le désert pour une dernière cuisson...',
        3800,
      );
    } else if (nextPhase === 'pinkman_house_visit') {
      showNotice(
        'Maison des Pinkman débloquée',
        'Va prendre des nouvelles de Jesse chez ses parents sur l’avenue.',
        3800,
      );
    } else if (nextPhase === 'gus_pollos_heist') {
      showNotice(
        'Gustavo Fring & Voie Ferrée ouverts',
        'Rencontre Gus chez Los Pollos puis siphonne la méthylamine du train.',
        3800,
      );
    } else if (nextPhase === 'superlab_yellow_cook') {
      showNotice(
        'Superlabo Souterrain ouvert !',
        'Descends par la Lavandería pour enfiler ta combi jaune et cuisiner.',
        4000,
      );
    } else if (nextPhase === 'post_raid_unlocked') {
      showNotice(
        'Empire Heisenberg complet !',
        "Tout Albuquerque et l'Hacienda du Cartel sont désormais ouverts.",
        3800,
      );
    }
  }, [progress.storyPhase, showNotice]);

  // Notify player cleanly when delayed street dealer sales finish maturing
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      for (const payout of progressRef.current.pendingStreetPayouts) {
        if (payout.readyAt <= now && !notifiedPayoutIdsRef.current.has(payout.id)) {
          notifiedPayoutIdsRef.current.add(payout.id);
          soundFx.playCollect();
          showNotice(
            `Vente terminée : ${payout.actorName}`,
            `Passe le voir pour encaisser $${payout.amountDirty.toLocaleString('fr-FR')} d'argent sale !`,
            3800,
          );
          break;
        }
      }
    }, 1500);
    return () => window.clearInterval(id);
  }, [showNotice]);

  const applyQuestRewardsPure = useCallback(
    (nextProgress: PlayerProgressSave): PlayerProgressSave => {
      if (!EMPIRE_ACTIVE_PHASES.includes(nextProgress.storyPhase)) {
        return nextProgress;
      }
      let updated = nextProgress;
      for (const quest of STORY_QUESTS) {
        if (updated.completedQuestIds.includes(quest.id)) continue;
        if (evaluateStoryQuest(quest, updated)) {
          updated = {
            ...updated,
            cash: updated.cash + quest.rewardCash,
            completedQuestIds: [...updated.completedQuestIds, quest.id],
          };
        }
      }
      return updated;
    },
    [],
  );

  const prevCompletedQuestsRef = useRef<string[]>(progress.completedQuestIds);
  useEffect(() => {
    const prevIds = prevCompletedQuestsRef.current;
    const newlyCompleted = progress.completedQuestIds.filter(
      (id) => !prevIds.includes(id),
    );
    prevCompletedQuestsRef.current = progress.completedQuestIds;
    if (
      newlyCompleted.length > 0 &&
      EMPIRE_ACTIVE_PHASES.includes(progress.storyPhase)
    ) {
      const lastQuest = STORY_QUESTS.find(
        (q) => q.id === newlyCompleted[newlyCompleted.length - 1],
      );
      if (lastQuest) {
        soundFx.playVictory();
        showNotice(
          `Acte ${lastQuest.order} terminé : ${lastQuest.title}`,
          `+$${lastQuest.rewardCash.toLocaleString('fr-FR')}`,
          3400,
        );
      }
    }
  }, [progress.completedQuestIds, progress.storyPhase, showNotice]);

  const transitionToScene = useCallback(
    (targetScene: SceneId, spawnX: number, spawnY: number, spawnDir: Direction8) => {
      const targetDef = WORLD_SCENES[targetScene] ?? WORLD_SCENES.white_house;
      const safeSpawn = resolveNearestFreePoint(targetDef, spawnX, spawnY);
      const p = playerRef.current;
      const prevSceneId = p.sceneId;
      const prevX = p.x;
      const prevY = p.y;
      const prevDir = p.dir;

      p.portalCooldown = 0.75;
      p.targetX = null;
      p.targetY = null;
      p.sceneId = targetScene;
      p.x = safeSpawn.x;
      p.y = safeSpawn.y;
      p.dir = spawnDir;
      exhaustRef.current = [];

      const wasInCar = Boolean(progressRef.current.inCar);
      const targetCarFriendly = CAR_DRIVABLE_SCENES.includes(targetScene);
      if (wasInCar && !targetCarFriendly) {
        showNotice(
          'Pontiac Aztek garée',
          'Ta voiture reste stationnée à l’entrée.',
          2200,
        );
      }

      setSceneFade(true);
      window.setTimeout(() => setSceneFade(false), 180);
      soundFx.playHatTip();

      onUpdateProgress((prev) => {
        const visited: SceneId[] = prev.visitedSceneIds.includes(targetScene)
          ? prev.visitedSceneIds
          : [...prev.visitedSceneIds, targetScene];
        const unlocked = prev.unlockedSceneIds.includes(targetScene)
          ? prev.unlockedSceneIds
          : [...prev.unlockedSceneIds, targetScene];

        let nextPhase = prev.storyPhase;
        let nextCharId = prev.activeCharId;
        let nextSkinId = prev.activeSkinId;

        if (targetScene === 'jp_wynne_school' && prev.storyPhase === 'go_to_school') {
          nextPhase = 'teach_class';
        } else if (
          targetScene === 'white_house' &&
          prev.storyPhase === 'return_home_evening'
        ) {
          nextPhase = 'evening_talk_skyler';
        } else if (
          targetScene === 'rv_interior' &&
          prev.storyPhase === 'jesse_supermarket'
        ) {
          nextPhase = 'cook_first_crystal';
          nextCharId = 'walter';
          nextSkinId = 'teacher';
        } else if (targetScene === 'superlab') {
          nextSkinId = 'chem';
        } else if (prev.activeSkinId === 'chem') {
          nextSkinId = 'teacher';
        }

        let nextInCar = Boolean(prev.inCar);
        let nextCarSceneId = prev.carSceneId ?? 'albuquerque_hub';
        let nextCarX = prev.carX ?? HOME_DRIVEWAY_CAR_POS.x;
        let nextCarY = prev.carY ?? HOME_DRIVEWAY_CAR_POS.y;
        let nextCarDir = prev.carDir ?? 'SW';

        if (prev.inCar) {
          if (targetCarFriendly) {
            nextInCar = true;
            nextCarSceneId = targetScene;
            nextCarX = safeSpawn.x;
            nextCarY = safeSpawn.y;
            nextCarDir = spawnDir;
          } else {
            const originDef = WORLD_SCENES[prevSceneId] ?? WORLD_SCENES.albuquerque_hub;
            const parkedSpot = resolveNearestFreePoint(
              originDef,
              Math.max(originDef.walkMinX + 0.06, Math.min(originDef.walkMaxX - 0.06, prevX)),
              Math.max(originDef.walkMinY + 0.08, Math.min(originDef.walkMaxY - 0.05, prevY + 0.06)),
            );
            nextInCar = false;
            nextCarSceneId = prevSceneId;
            nextCarX = parkedSpot.x;
            nextCarY = parkedSpot.y;
            nextCarDir = prevDir;
          }
        }

        const next: PlayerProgressSave = {
          ...prev,
          storyPhase: nextPhase,
          activeCharId: nextCharId,
          activeSkinId: nextSkinId,
          unlockedSceneIds: unlocked,
          sceneId: targetScene,
          playerX: safeSpawn.x,
          playerY: safeSpawn.y,
          playerDir: spawnDir,
          inCar: nextInCar,
          carSceneId: nextCarSceneId,
          carX: Number(nextCarX.toFixed(3)),
          carY: Number(nextCarY.toFixed(3)),
          carDir: nextCarDir,
          visitedSceneIds: visited,
        };
        return applyQuestRewardsPure(next);
      });
    },
    [applyQuestRewardsPure, onUpdateProgress, showNotice],
  );

  const openDialogueWith = useCallback(
    (actor: SceneActor) => {
      playerRef.current.targetX = null;
      playerRef.current.targetY = null;
      const dyn = getDynamicActorDialogue(actor, progressRef.current);
      setDialogue({
        speakerName: actor.name,
        speakerRole: actor.role,
        charId: actor.charId,
        skinId: actor.skinId,
        lines: dyn.dialogue,
        choices: dyn.choices,
        lineIndex: 0,
        choiceReply: null,
        advanceToPhase: dyn.advanceToPhase,
        unlockScenes: dyn.unlockScenes,
      });
      soundFx.playHatTip();

      onUpdateProgress((prev) => {
        if (prev.talkedActorIds.includes(actor.id)) return prev;
        const next: PlayerProgressSave = {
          ...prev,
          talkedActorIds: [...prev.talkedActorIds, actor.id],
        };
        return applyQuestRewardsPure(next);
      });
    },
    [applyQuestRewardsPure, onUpdateProgress],
  );

  const finishDialogue = useCallback(
    (dlg: ActiveDialogue | null) => {
      if (!dlg) return;
      if (!dlg.choices || dlg.choiceReply) {
        applyPhaseProgression(dlg.advanceToPhase, dlg.unlockScenes, dlg.transition);
      }
      setDialogue(null);
    },
    [applyPhaseProgression],
  );

  const triggerInteractable = useCallback(
    (item: SceneInteractable) => {
      const p = playerRef.current;
      p.targetX = null;
      p.targetY = null;

      if (item.id === 'fridge') {
        soundFx.playCollect();
        onUpdateProgress((prev) => ({
          ...prev,
          hasLunch: true,
          storyPhase: 'go_to_school',
          unlockedSceneIds: Array.from(
            new Set([...prev.unlockedSceneIds, 'jp_wynne_school']),
          ),
        }));
        showNotice(
          'Repas du midi récupéré',
          "Sors par la porte d'entrée pour partir au lycée.",
          3200,
        );
        return;
      }

      if (item.id === 'teach_chemistry') {
        soundFx.playHatTip();
        setShowTeachModal(true);
        return;
      }

      if (item.id === 'dining_table') {
        soundFx.playHatTip();
        setDialogue({
          speakerName: 'Skyler & Flynn',
          speakerRole: 'Dîner en famille',
          charId: 'skyler',
          skinId: 'classic',
          lines: [
            "Toute la famille partage le dîner autour de la table. Hank plaisante avec Flynn avant de rentrer chez lui.",
            "« Bonne nuit Walt. N'oublie pas que Hank passe tôt demain matin pour sa descente — va te reposer dans la chambre. »",
          ],
          lineIndex: 0,
          choiceReply: null,
          advanceToPhase: 'go_to_sleep',
        });
        return;
      }

      if (item.id === 'answer_home_phone') {
        soundFx.playHatTip();
        setDialogue({
          speakerName: 'Jesse (Téléphone)',
          speakerRole: 'Ligne directe · Urgence',
          charId: 'jesse',
          skinId: 'classic',
          lines: [
            "« M. White ?! C'est moi, Jesse ! *souffle court* Je viens de sortir de l'hôpital... Tuco m'a tabassé et gardé tous les 250 g sans lâcher un centime ! »",
            "« Passe dormir cette nuit, je te raconterai tout demain matin — va falloir trouver un moyen de récupérer notre argent par la force ! »",
          ],
          lineIndex: 0,
          choiceReply: null,
          advanceToPhase: 'sleep_for_jesse',
        });
        return;
      }

      if (item.id === 'bedroom_door') {
        const curPhase = progressRef.current.storyPhase;
        if (curPhase === 'sleep_for_jesse') {
          soundFx.playVictory();
          setSceneFade(true);
          window.setTimeout(() => {
            onUpdateProgress((prev) => ({
              ...prev,
              storyPhase: 'prep_fulminate',
              unlockedSceneIds: Array.from(
                new Set([...prev.unlockedSceneIds, 'supermarket', 'rv_interior', 'tuco_hq']),
              ),
              sideQuestDoneIds: prev.sideQuestDoneIds.includes('sq-jesse-hospital')
                ? prev.sideQuestDoneIds
                : [...prev.sideQuestDoneIds, 'sq-jesse-hospital'],
              cash: prev.cash + 300,
            }));
            setSceneFade(false);
            showNotice(
              'Lendemain matin · Mercure Fulminé',
              'Achète la poudre explosive à Save-On et cuisine 250 g au RV ! (+$300)',
              3600,
            );
          }, 340);
          return;
        }
        soundFx.playHatTip();
        setSceneFade(true);
        window.setTimeout(() => {
          onTriggerSleepRaid();
        }, 320);
        return;
      }

      if (item.id === 'market_buy_shop') {
        const clerk = getEffectiveSceneActors(
          WORLD_SCENES[p.sceneId] ?? WORLD_SCENES.supermarket,
          progressRef.current,
        ).find((a) => a.id === 'npc-store-clerk');
        if (clerk) {
          openDialogueWith(clerk);
          return;
        }
      }

      if (item.id === 'eat_pollos_chicken') {
        const cashier = getEffectiveSceneActors(
          WORLD_SCENES[p.sceneId] ?? WORLD_SCENES.pollos_diner,
          progressRef.current,
        ).find((a) => a.id === 'npc-pollos-cashier');
        if (cashier) {
          openDialogueWith(cashier);
          return;
        }
      }

      const stealCfg = STEAL_GEAR_CONFIG[item.id];
      if (stealCfg) {
        soundFx.playHatTip();
        setStealTarget({ itemId: item.id, target: stealCfg.target });
        return;
      }

      if (item.id === 'setup_rv_lab') {
        const progNow = progressRef.current;
        const missingGear = progNow.stolenGearIds.filter(
          (id) => !progNow.placedRvGearIds.includes(id),
        );
        if (missingGear.length === 0 && progNow.placedRvGearIds.length < 3) {
          showNotice(
            'Équipement manquant',
            "Il manque du matériel dans ton sac.",
            2400,
          );
          return;
        }
        const nextGearId = missingGear[0];
        if (nextGearId) {
          const newPlaced = [...progNow.placedRvGearIds, nextGearId];
          const doneAll = newPlaced.length >= 3;
          soundFx.playCollect();
          onUpdateProgress((prev) => ({
            ...prev,
            placedRvGearIds: prev.placedRvGearIds.includes(nextGearId)
              ? prev.placedRvGearIds
              : [...prev.placedRvGearIds, nextGearId],
            ownedPropCounts: doneAll
              ? {
                  ...prev.ownedPropCounts,
                  'folding-chair': (prev.ownedPropCounts['folding-chair'] ?? 0) + 1,
                }
              : prev.ownedPropCounts,
          }));

          if (!doneAll) {
            showNotice(
              `Établi du Van (${newPlaced.length}/3)`,
              "Pose les pièces restantes via [F] ou l'Inventaire [I].",
              2600,
            );
            return;
          }
        }

        soundFx.playVictory();
        setDialogue({
          speakerName: 'Jesse',
          speakerRole: 'Labo du Van · Prêt',
          charId: 'jesse',
          skinId: 'classic',
          lines: [
            "Walter et Jesse fixent la dernière pièce sur la paillasse du camping-car : ballons Pyrex, masques filtrants et plaques chauffantes sont en place (3/3).",
            "« On a enfin tout le matos M. White ! Mais on n'a toujours aucun produit chimique de base… Restez près du van, je file au supermarché chercher de la pseudoéphédrine, des piles et du solvant ! »",
          ],
          lineIndex: 0,
          choiceReply: null,
          advanceToPhase: 'jesse_supermarket',
          unlockScenes: ['supermarket'],
          transition: {
            sceneId: 'supermarket',
            x: 0.5,
            y: 0.76,
            dir: 'N',
            charId: 'jesse',
            skinId: 'classic',
          },
        });
        return;
      }

      const marketSupplyMap: Record<
        string,
        { supplyId: string; role: string; lines: string[] }
      > = {
        market_pseudo: {
          supplyId: 'sup-pseudo',
          role: 'Courses Jesse · Pharmacie',
          lines: [
            "Jesse attrape plusieurs boîtes de décongestionnant à la pseudoéphédrine au comptoir pharmacie sans attirer l'attention.",
          ],
        },
        market_lithium: {
          supplyId: 'sup-lithium',
          role: 'Courses Jesse · Rayons Piles',
          lines: [
            "Jesse glisse dans son sac des packs de piles au lithium haute capacité et des grattoirs d'allumettes au phosphore rouge.",
          ],
        },
        market_solvent: {
          supplyId: 'sup-solvent',
          role: 'Courses Jesse · Bricolage & Camping',
          lines: [
            "Jesse embarque deux bidons de combustible de camping anhydre et du solvant d'extraction.",
          ],
        },
      };

      const supplyMeta = marketSupplyMap[item.id];
      if (supplyMeta) {
        const currentIds = progressRef.current.boughtSuppliesIds;
        const nextIds = currentIds.includes(supplyMeta.supplyId)
          ? currentIds
          : [...currentIds, supplyMeta.supplyId];
        const allSupplies = nextIds.length >= 3;
        soundFx.playCollect();
        onUpdateProgress((prev) => ({
          ...prev,
          boughtSuppliesIds: prev.boughtSuppliesIds.includes(supplyMeta.supplyId)
            ? prev.boughtSuppliesIds
            : [...prev.boughtSuppliesIds, supplyMeta.supplyId],
          pseudoQty: allSupplies ? Math.max(prev.pseudoQty, 2) : prev.pseudoQty,
          lithiumQty: allSupplies ? Math.max(prev.lithiumQty, 2) : prev.lithiumQty,
          solventQty: allSupplies ? Math.max(prev.solventQty, 2) : prev.solventQty,
        }));
        setDialogue({
          speakerName: 'Jesse',
          speakerRole: `${supplyMeta.role} (${nextIds.length}/3)`,
          charId: 'jesse',
          skinId: 'classic',
          lines: allSupplies
            ? [
                ...supplyMeta.lines,
                "« Parfait, j'ai assez pour 2 fournées (2 kits) ! Plus qu'à passer la sortie EXIT pour retrouver M. White dans le camping-car ! »",
              ]
            : supplyMeta.lines,
          lineIndex: 0,
          choiceReply: null,
        });
        return;
      }

      if (item.id === 'cook_rv_crystal') {
        const progNow = progressRef.current;
        if (progNow.storyPhase === 'tuco_kidnap_rv_cook') {
          soundFx.playCrystalSurge();
          onTriggerTucoClimax();
          return;
        }
        if (!progNow.equippedMask) {
          soundFx.playHatTip();
          showNotice(
            'Masque Respiratoire Requis',
            "Équipe ton Masque 3M depuis l'Inventaire [I] !",
            3200,
          );
          return;
        }
        if (progNow.pseudoQty < 1 || progNow.lithiumQty < 1 || progNow.solventQty < 1) {
          soundFx.playHatTip();
          showNotice(
            'Matières premières épuisées',
            'Va acheter un Kit Précurseurs ($120 propre) au Supermarché Save-On !',
            3400,
          );
          return;
        }
        soundFx.playHatTip();
        setCookModalMode('rv');
        return;
      }

      if (item.id === 'cook_superlab_crystal') {
        const progNow = progressRef.current;
        if (!progNow.equippedMask || progNow.activeSkinId !== 'chem') {
          soundFx.playHatTip();
          showNotice(
            'Protocole Superlabo Strict',
            "Enfile la Combi Jaune ET le Masque 3M depuis l'Inventaire [I] !",
            3200,
          );
          return;
        }
        if (progNow.methylamineQty < 1) {
          soundFx.playHatTip();
          showNotice(
            'Méthylamine épuisée',
            'Va siphonner un fût sur la Voie Ferrée (est du désert) !',
            3400,
          );
          return;
        }
        soundFx.playHatTip();
        setCookModalMode('superlab');
        return;
      }

      if (item.id === 'grab_methylamine') {
        soundFx.playVictory();
        onUpdateProgress((prev) => ({
          ...prev,
          unlockedChemSuit: true,
          activeSkinId: 'chem',
          methylamineQty: prev.methylamineQty + 3,
          ownedPropCounts: {
            ...prev.ownedPropCounts,
            'hazard-drum': (prev.ownedPropCounts['hazard-drum'] ?? 0) + 1,
          },
          hotbarIds: prev.hotbarIds.includes('gear-chem-suit')
            ? prev.hotbarIds
            : [...prev.hotbarIds, 'gear-chem-suit'].slice(0, 6),
        }));
        setDialogue({
          speakerName: 'Walter & Jesse',
          speakerRole: 'Braquage Train · Méthylamine (3 fûts)',
          charId: 'walter',
          skinId: 'teacher',
          lines: [
            "Sans éveiller le moindre soupçon, Walter et Jesse remplacent la méthylamine siphonée par de l'eau dans la citerne ferroviaire (3 fûts acquis).",
            "« Gus vient d'ouvrir son Superlabo souterrain sous la Lavandería avec vos combinaisons jaunes ! Enfile la combi et descends produire à 99,1% ! »",
          ],
          lineIndex: 0,
          choiceReply: null,
          advanceToPhase: 'superlab_yellow_cook',
          unlockScenes: ['superlab', 'car_wash'],
        });
        return;
      }

      if (item.id === 'refill_methylamine') {
        soundFx.playCollect();
        onUpdateProgress((prev) => ({
          ...prev,
          methylamineQty: prev.methylamineQty + 2,
        }));
        showNotice(
          'Méthylamine siphonnée',
          '+2 fûts de Méthylamine pour le Superlabo',
          2800,
        );
        return;
      }

      if (item.id === 'catch_superlab_fly') {
        const firstCatch = !progressRef.current.inspectedIds.includes('catch_superlab_fly');
        soundFx.playVictory();
        onUpdateProgress((prev) => ({
          ...prev,
          inspectedIds: prev.inspectedIds.includes('catch_superlab_fly')
            ? prev.inspectedIds
            : [...prev.inspectedIds, 'catch_superlab_fly'],
          sideQuestDoneIds: prev.sideQuestDoneIds.includes('sq-superlab-fly')
            ? prev.sideQuestDoneIds
            : [...prev.sideQuestDoneIds, 'sq-superlab-fly'],
          cash: firstCatch ? prev.cash + 2000 : prev.cash,
        }));
        setDialogue({
          speakerName: 'Walter White',
          speakerRole: firstCatch
            ? 'Quête Annexe · Contamination maîtrisée (+$2 000 Propre)'
            : 'Superlabo Stérile',
          charId: 'walter',
          skinId: 'chem',
          lines: [
            "D'un geste chirurgical depuis la passerelle métallique, Walter neutralise enfin l'intruse ailée qui menaçait la pureté de la cuve.",
            "« Aucun contaminant ne survivra dans ce labo. Retournons aux cuves. »",
          ],
          lineIndex: 0,
          choiceReply: null,
        });
        return;
      }

      if (item.id === 'launder_saul_cash' || item.id === 'wash_cars_launder') {
        const progNow = progressRef.current;
        const isCarWash = item.id === 'wash_cars_launder';
        if (isCarWash && !progNow.carWashOwned) {
          soundFx.playHatTip();
          setDialogue({
            speakerName: 'Caisse A1A Car Wash',
            speakerRole: 'Propriété de Bogdan',
            charId: 'jack',
            skinId: 'classic',
            lines: [
              `Le A1A Car Wash appartient encore à Bogdan. Réunis $${CAR_WASH_PRICE.toLocaleString('fr-FR')} d'argent PROPRE (en blanchissant via Saul d'abord) puis rachète le commerce à Bogdan !`,
            ],
            lineIndex: 0,
            choiceReply: null,
          });
          return;
        }

        const dirty = progNow.dirtyCash;
        if (dirty >= 200) {
          const cleanGain = isCarWash ? dirty : Math.round(dirty * 0.85);
          soundFx.playHatTip();
          setDialogue({
            speakerName: isCarWash ? 'Skyler & Caisse A1A' : 'Saul Goodman',
            speakerRole: isCarWash
              ? 'Blanchiment A1A · 0% frais'
              : 'Blanchiment Offshore · 15% frais',
            charId: isCarWash ? 'skyler' : 'saul',
            skinId: 'classic',
            lines: [
              isCarWash
                ? `Tu as $${dirty.toLocaleString('fr-FR')} d'argent SALE à passer en tickets A1A (0% de frais — 100% propre).`
                : `Tu as $${dirty.toLocaleString('fr-FR')} d'argent SALE issu du business. Après mes 15% de commission, je te verse $${cleanGain.toLocaleString('fr-FR')} propres sur ton compte.`,
            ],
            choices: [
              {
                id: `launder-${item.id}`,
                label: `Blanchir $${dirty.toLocaleString('fr-FR')} Sale → +$${cleanGain.toLocaleString('fr-FR')} Propre`,
                reply: isCarWash
                  ? `Tickets A1A validés ! Voilà $${cleanGain.toLocaleString('fr-FR')} d'argent 100% propre pour votre famille.`
                  : `Affaire bouclée ! Voici $${cleanGain.toLocaleString('fr-FR')} propres. Encore un effort pour racheter l'A1A Car Wash à $${CAR_WASH_PRICE.toLocaleString('fr-FR')} !`,
                bonusCash: cleanGain,
                costDirtyCash: dirty,
              },
            ],
            lineIndex: 0,
            choiceReply: null,
          });
        } else {
          soundFx.playHatTip();
          setDialogue({
            speakerName: isCarWash ? 'Caisse A1A Car Wash' : 'Bureau de Saul',
            speakerRole: 'Blanchiment de capitaux',
            charId: isCarWash ? 'skyler' : 'saul',
            skinId: 'classic',
            lines: [
              "Tu n'as pas assez d'argent SALE ($200 min) à blanchir. Va vendre du crystal à Skinny Pete, Badger ou Tuco d'abord !",
            ],
            lineIndex: 0,
            choiceReply: null,
          });
        }
        return;
      }

      const objInfo = WORLD_OBJECT_DIALOGUES[item.id];
      if (objInfo) {
        const already = progressRef.current.inspectedIds.includes(item.id);
        let cashBonus = !already && objInfo.bonusCash ? objInfo.bonusCash : 0;
        let sqToAdd: string | undefined;

        if (item.id === 'use_junkyard_magnet' && !progressRef.current.sideQuestDoneIds.includes('sq-oldjoe-magnet')) {
          sqToAdd = 'sq-oldjoe-magnet';
        } else if (item.id === 'inspect_eladio_zafiro' && !progressRef.current.sideQuestDoneIds.includes('sq-zafiro-toast')) {
          sqToAdd = 'sq-zafiro-toast';
        } else if (
          item.id === 'inspect_carwash_tunnel' &&
          progressRef.current.carWashOwned &&
          !progressRef.current.sideQuestDoneIds.includes('sq-bogdan-dollar')
        ) {
          sqToAdd = 'sq-bogdan-dollar';
          cashBonus = 1000;
        }

        if (item.id === 'use_junkyard_magnet') {
          soundFx.playCrystalSurge();
        } else if (cashBonus > 0) {
          soundFx.playCollect();
        } else {
          soundFx.playHatTip();
        }
        onUpdateProgress((prev) => ({
          ...prev,
          inspectedIds: prev.inspectedIds.includes(item.id)
            ? prev.inspectedIds
            : [...prev.inspectedIds, item.id],
          sideQuestDoneIds:
            sqToAdd && !prev.sideQuestDoneIds.includes(sqToAdd)
              ? [...prev.sideQuestDoneIds, sqToAdd]
              : prev.sideQuestDoneIds,
          cash: prev.cash + cashBonus,
        }));
        setDialogue({
          speakerName: objInfo.speakerName,
          speakerRole:
            cashBonus > 0
              ? `${objInfo.speakerRole} (+$${cashBonus.toLocaleString('fr-FR')})`
              : objInfo.speakerRole,
          charId: progressRef.current.activeCharId,
          skinId: progressRef.current.activeSkinId,
          lines: objInfo.lines,
          lineIndex: 0,
          choiceReply: null,
        });
      }
    },
    [onTriggerSleepRaid, onTriggerTucoClimax, onUpdateProgress, openDialogueWith, showNotice],
  );

  const handleStealGearSuccess = useCallback(() => {
    const active = stealTargetRef.current;
    const cfg = active ? STEAL_GEAR_CONFIG[active.itemId] : undefined;
    const gearId = active?.target.gearId;
    setStealTarget(null);
    if (!cfg || !gearId) return;

      const currentIds = progressRef.current.stolenGearIds;
      const nextGearIds = currentIds.includes(gearId)
        ? currentIds
        : [...currentIds, gearId];
      const allCollected = nextGearIds.length >= 3;
      soundFx.playCollect();
      onUpdateProgress((prev) => ({
        ...prev,
        stolenGearIds: prev.stolenGearIds.includes(gearId)
          ? prev.stolenGearIds
          : [...prev.stolenGearIds, gearId],
        hotbarIds: prev.hotbarIds.includes(gearId)
          ? prev.hotbarIds
          : [...prev.hotbarIds, gearId].slice(0, 6),
      }));
      setDialogue({
        speakerName: 'Walter White',
        speakerRole: `${cfg.role} (${nextGearIds.length}/3)`,
        charId: 'walter',
        skinId: 'teacher',
        lines: allCollected
          ? [
              ...cfg.lines,
              "Tout l'équipement indispensable (3/3) est dans ton sac ! Sors du lycée vers Albuquerque puis retourne dans le camping-car poser chaque pièce sur l'établi.",
            ]
          : cfg.lines,
        lineIndex: 0,
        choiceReply: null,
        advanceToPhase: allCollected ? 'return_gear_to_rv' : undefined,
        unlockScenes: allCollected ? ['rv_interior'] : undefined,
      });
    },
    [onUpdateProgress],
  );

  const handleCookComplete = useCallback(
    (purityPct: number) => {
      const mode = cookModalMode ?? 'rv';
      setCookModalMode(null);
      const prog = progressRef.current;
      const isFirstRv = prog.storyPhase === 'cook_first_crystal';
      const isFirstSuperlab =
        prog.storyPhase === 'superlab_yellow_cook' && mode === 'superlab';
      const unlockedEladioNow = isFirstSuperlab && purityPct >= 95;
      const gramsGain = mode === 'superlab' ? 600 : 250;
      const cashGain = unlockedEladioNow ? 5000 : 0;

      onUpdateProgress((prev) => ({
        ...prev,
        cookedBatches: prev.cookedBatches + 1,
        bestPurityPct: Math.max(prev.bestPurityPct, purityPct),
        crystalStockGrams: prev.crystalStockGrams + gramsGain,
        pseudoQty: mode === 'rv' ? Math.max(0, prev.pseudoQty - 1) : prev.pseudoQty,
        lithiumQty: mode === 'rv' ? Math.max(0, prev.lithiumQty - 1) : prev.lithiumQty,
        solventQty: mode === 'rv' ? Math.max(0, prev.solventQty - 1) : prev.solventQty,
        methylamineQty: mode === 'superlab' ? Math.max(0, prev.methylamineQty - 1) : prev.methylamineQty,
        cash: prev.cash + cashGain,
        ownedPropCounts: isFirstRv
          ? {
              ...prev.ownedPropCounts,
              'blue-barrel': (prev.ownedPropCounts['blue-barrel'] ?? 0) + 1,
            }
          : unlockedEladioNow
            ? {
                ...prev.ownedPropCounts,
                'cash-pallet': (prev.ownedPropCounts['cash-pallet'] ?? 0) + 1,
              }
            : prev.ownedPropCounts,
      }));

      if (isFirstRv) {
        setDialogue({
          speakerName: 'Jesse',
          speakerRole: `Premier Cook RV · Pureté ${purityPct}% (+250 g)`,
          charId: 'jesse',
          skinId: 'classic',
          lines: [
            `La synthèse du van produit 250 g de crystal limpide à ${purityPct}% de pureté !`,
            "« Yeah, Mr. White !! Maintenant retournons à Albuquerque confier nos lots à Skinny Pete et Badger ! »",
          ],
          lineIndex: 0,
          choiceReply: null,
          advanceToPhase: 'sell_crystal_street',
        });
      } else if (unlockedEladioNow) {
        soundFx.playVictory();
        setDialogue({
          speakerName: 'Jesse (Combi)',
          speakerRole: `Superlabo · Pureté ${purityPct}% (+600 g)`,
          charId: 'jesse',
          skinId: 'chem',
          lines: [
            `Les cuves du Superlabo produisent 600 g de crystal bleu à ${purityPct}% de pureté — la marque d'Heisenberg !`,
            "« On a atteint la perfection, Mr. White !! L'Hacienda de Don Eladio et tout Albuquerque sont désormais ouverts ! »",
          ],
          lineIndex: 0,
          choiceReply: null,
          advanceToPhase: 'post_raid_unlocked',
          unlockScenes: ['eladio_villa'],
        });
      } else if (isFirstSuperlab) {
        showNotice(
          `Pureté ${purityPct}% insuffisante`,
          'Vise >= 95% au Superlabo pour convaincre Gustavo Fring.',
          3400,
        );
      } else {
        showNotice(
          `Cuvée terminée (${purityPct}%)`,
          `+${gramsGain} g de crystal en sac (à revendre à Skinny Pete, Badger ou Tuco)`,
          3200,
        );
      }
    },
    [cookModalMode, onUpdateProgress, showNotice],
  );

  const handleToggleMask = useCallback(() => {
    const prog = progressRef.current;
    if (!prog.stolenGearIds.includes('gear-masks')) {
      showNotice('Masque non acquis', 'Tu dois d’abord récupérer les masques au lycée.', 2200);
      return;
    }
    soundFx.playCollect();
    const nextVal = !prog.equippedMask;
    onUpdateProgress((prev) => ({
      ...prev,
      equippedMask: !prev.equippedMask,
    }));
    showNotice(
      nextVal ? 'Masque 3M équipé' : 'Masque 3M retiré',
      nextVal ? 'Prêt pour la synthèse en labo.' : undefined,
      1800,
    );
  }, [onUpdateProgress, showNotice]);

  const handleToggleHat = useCallback(() => {
    const prog = progressRef.current;
    if (!prog.unlockedHat) return;
    soundFx.playHatTip();
    const nextVal = !prog.equippedHat;
    onUpdateProgress((prev) => {
      const nextHat = !prev.equippedHat;
      const nextSkin =
        prev.activeSkinId === 'chem'
          ? 'chem'
          : nextHat
            ? 'heisenberg'
            : 'teacher';
      return {
        ...prev,
        equippedHat: nextHat,
        activeSkinId: nextSkin,
      };
    });
    showNotice(
      nextVal ? 'Tenue Heisenberg équipée' : 'Chapeau Heisenberg retiré',
      undefined,
      1800,
    );
  }, [onUpdateProgress, showNotice]);

  const handleToggleChemSuit = useCallback(() => {
    const prog = progressRef.current;
    if (!prog.unlockedChemSuit) return;
    soundFx.playCollect();
    const nextSkin =
      prog.activeSkinId === 'chem'
        ? prog.equippedHat
          ? 'heisenberg'
          : 'teacher'
        : 'chem';
    onUpdateProgress((prev) => ({
      ...prev,
      activeSkinId:
        prev.activeSkinId === 'chem'
          ? prev.equippedHat
            ? 'heisenberg'
            : 'teacher'
          : 'chem',
    }));
    showNotice(
      nextSkin === 'chem' ? 'Combi Jaune enfilée' : 'Combi Jaune retirée',
      undefined,
      1800,
    );
  }, [onUpdateProgress, showNotice]);

  const handlePinToHotbar = useCallback(
    (itemId: string) => {
      onUpdateProgress((prev) => {
        const exists = prev.hotbarIds.includes(itemId);
        const nextIds = exists
          ? prev.hotbarIds.filter((id) => id !== itemId)
          : [...prev.hotbarIds, itemId].slice(0, 6);
        return { ...prev, hotbarIds: nextIds };
      });
    },
    [onUpdateProgress],
  );

  const handlePlaceRvGear = useCallback(
    (gearId: string) => {
      const prog = progressRef.current;
      if (prog.sceneId !== 'rv_interior') {
        showNotice('Camping-car requis', 'Entre dans le van pour monter ce matériel.', 2200);
        return;
      }
      if (prog.placedRvGearIds.includes(gearId)) return;
      const newPlaced = [...prog.placedRvGearIds, gearId];
      const doneAll = newPlaced.length >= 3;
      soundFx.playCollect();
      onUpdateProgress((prev) => ({
        ...prev,
        placedRvGearIds: prev.placedRvGearIds.includes(gearId)
          ? prev.placedRvGearIds
          : [...prev.placedRvGearIds, gearId],
        ownedPropCounts: doneAll
          ? {
              ...prev.ownedPropCounts,
              'folding-chair': (prev.ownedPropCounts['folding-chair'] ?? 0) + 1,
            }
          : prev.ownedPropCounts,
      }));
      setShowInventory(false);
      if (doneAll && prog.storyPhase === 'return_gear_to_rv') {
        soundFx.playVictory();
        setDialogue({
          speakerName: 'Jesse',
          speakerRole: 'Labo du Van · 3/3 Prêt',
          charId: 'jesse',
          skinId: 'classic',
          lines: [
            "Toute la verrerie, les masques et les plaques chauffantes sont désormais alignés sur l'établi du camping-car !",
            "« On a tout le matos M. White ! Restez près du van, je file au supermarché chercher de la pseudoéphédrine, des piles et du solvant ! »",
          ],
          lineIndex: 0,
          choiceReply: null,
          advanceToPhase: 'jesse_supermarket',
          unlockScenes: ['supermarket'],
          transition: {
            sceneId: 'supermarket',
            x: 0.5,
            y: 0.76,
            dir: 'N',
            charId: 'jesse',
            skinId: 'classic',
          },
        });
      } else {
        showNotice(
          `Matériel posé sur l'établi (${newPlaced.length}/3)`,
          undefined,
          2200,
        );
      }
    },
    [onUpdateProgress, showNotice],
  );

  const handleUseHotbarItem = useCallback(
    (itemId: string) => {
      if (itemId === 'gear-masks') {
        handleToggleMask();
      } else if (itemId === 'gear-heisenberg-hat') {
        handleToggleHat();
      } else if (itemId === 'gear-chem-suit') {
        handleToggleChemSuit();
      } else if (itemId === 'gear-glassware' || itemId === 'gear-reagents') {
        handlePlaceRvGear(itemId);
      } else if (itemId.startsWith('prop:')) {
        const kind = itemId.slice(5) as PropKind;
        setPlacingPropKind((curr) => (curr === kind ? null : kind));
      } else {
        setShowInventory(true);
      }
    },
    [handlePlaceRvGear, handleToggleChemSuit, handleToggleHat, handleToggleMask],
  );

  const triggerJump = useCallback(() => {
    const p = playerRef.current;
    if (p.emote || dialogueRef.current || progressRef.current.inCar) return;
    p.emote = 'jump';
    p.emoteTimer = 0;
    p.emoteDuration = 0.56;
    soundFx.playJump();
  }, []);

  const triggerCarHorn = useCallback(() => {
    if (!progressRef.current.inCar || dialogueRef.current) return;
    hornFlashUntilRef.current = performance.now() + 340;
    soundFx.playCarHorn();
  }, []);

  const toggleCarUse = useCallback(() => {
    const p = playerRef.current;
    const prog = progressRef.current;
    if (!CAR_DRIVABLE_SCENES.includes(p.sceneId)) return;
    const sc = WORLD_SCENES[p.sceneId] ?? WORLD_SCENES.albuquerque_hub;

    if (prog.inCar) {
      const carStopX = Number(p.x.toFixed(3));
      const carStopY = Number(p.y.toFixed(3));
      const carStopDir = p.dir;
      const exitSpot = resolveNearestFreePoint(
        sc,
        p.x,
        Math.min(sc.walkMaxY - 0.02, p.y + 0.048),
      );
      p.x = exitSpot.x;
      p.y = exitSpot.y;
      p.targetX = null;
      p.targetY = null;
      p.isMoving = false;
      p.action = 'idle';
      soundFx.playCarDoor();
      showNotice(
        'Pontiac Aztek garée',
        'Appuie sur [F] près du véhicule pour remonter.',
        2200,
      );
      onUpdateProgress((prev) => ({
        ...prev,
        inCar: false,
        carSceneId: sc.id,
        carX: carStopX,
        carY: carStopY,
        carDir: carStopDir,
        playerX: Number(exitSpot.x.toFixed(3)),
        playerY: Number(exitSpot.y.toFixed(3)),
        playerDir: p.dir,
      }));
      return;
    }

    const cScene = prog.carSceneId ?? 'albuquerque_hub';
    const cx = prog.carX ?? HOME_DRIVEWAY_CAR_POS.x;
    const cy = prog.carY ?? HOME_DRIVEWAY_CAR_POS.y;
    if (cScene !== sc.id || Math.hypot((cx - p.x) * 1.4, cy - p.y) > 0.13) {
      return;
    }

    const cDir = prog.carDir ?? 'SW';
    p.x = cx;
    p.y = cy;
    p.dir = cDir;
    p.targetX = null;
    p.targetY = null;
    p.emote = null;
    p.isMoving = false;
    p.action = 'idle';
    soundFx.playCarDoor();
    showNotice(
      'Au volant · Pontiac Aztek 2004',
      'ZQSD / Flèches : conduire · [H] Klaxon · [F] Descendre',
      2600,
    );
    onUpdateProgress((prev) => ({
      ...prev,
      inCar: true,
      carSceneId: sc.id,
      carX: cx,
      carY: cy,
      carDir: cDir,
      playerX: cx,
      playerY: cy,
      playerDir: cDir,
    }));
  }, [onUpdateProgress, showNotice]);

  const advanceCurrentDialogue = useCallback(() => {
    const dlg = dialogueRef.current;
    if (!dlg) return;
    if (dlg.choiceReply) {
      finishDialogue(dlg);
      return;
    }
    if (dlg.lineIndex + 1 < dlg.lines.length) {
      setDialogue({ ...dlg, lineIndex: dlg.lineIndex + 1 });
      return;
    }
    if (dlg.choices && dlg.choices.length > 0) {
      return;
    }
    finishDialogue(dlg);
  }, [finishDialogue]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        showCookModalRef.current ||
        stealTargetRef.current ||
        showJournalRef.current ||
        showInventoryRef.current ||
        showTeachModalRef.current
      ) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      if (k === 'i' && !dialogueRef.current) {
        e.preventDefault();
        setShowInventory(true);
      } else if (k === 'j' && !dialogueRef.current) {
        e.preventDefault();
        setShowJournal(true);
      } else if (k === 'h' && !dialogueRef.current && progressRef.current.inCar) {
        e.preventDefault();
        triggerCarHorn();
      } else if (k >= '1' && k <= '6' && !dialogueRef.current) {
        const slotIdx = Number(k) - 1;
        const itemId = progressRef.current.hotbarIds[slotIdx];
        if (itemId) {
          e.preventDefault();
          handleUseHotbarItem(itemId);
        }
      } else if (k === 'm' && !dialogueRef.current) {
        const prog = progressRef.current;
        if (
          prog.unlockedSceneIds.length > 1 ||
          EMPIRE_ACTIVE_PHASES.includes(prog.storyPhase)
        ) {
          e.preventDefault();
          onOpenMap();
        }
      } else if (k === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (dialogueRef.current) {
          advanceCurrentDialogue();
        } else if (progressRef.current.inCar) {
          triggerCarHorn();
        } else {
          triggerJump();
        }
      } else if (k === 'f' || k === 'enter') {
        if (dialogueRef.current) {
          advanceCurrentDialogue();
        } else if (progressRef.current.inCar) {
          toggleCarUse();
        } else {
          const p = playerRef.current;
          const prog = progressRef.current;
          const sc = WORLD_SCENES[p.sceneId] ?? WORLD_SCENES.white_house;

          let bestItem: SceneInteractable | null = null;
          let bestScore = Infinity;
          for (const item of sc.interactables ?? []) {
            if (!isInteractableActive(item, prog)) continue;
            const d = Math.hypot((item.x - p.x) * 1.4, item.y - p.y);
            if (d <= (item.radius ?? 0.09)) {
              const prioOffset = item.category === 'world' ? 0.08 : 0;
              if (d + prioOffset < bestScore) {
                bestScore = d + prioOffset;
                bestItem = item;
              }
            }
          }

          let bestNpc: SceneActor | null = null;
          let bestNpcDist = 0.12;
          for (const actor of getEffectiveSceneActors(sc, prog)) {
            if (actor.kind !== 'npc') continue;
            const d = Math.hypot((actor.x - p.x) * 1.4, actor.y - p.y);
            if (d < bestNpcDist) {
              bestNpcDist = d;
              bestNpc = actor;
            }
          }

          const carHere =
            CAR_DRIVABLE_SCENES.includes(sc.id) &&
            (prog.carSceneId ?? 'albuquerque_hub') === sc.id;
          const cx = prog.carX ?? HOME_DRIVEWAY_CAR_POS.x;
          const cy = prog.carY ?? HOME_DRIVEWAY_CAR_POS.y;
          const carDist = carHere ? Math.hypot((cx - p.x) * 1.4, cy - p.y) : Infinity;

          if (bestItem && (!bestNpc || bestItem.category !== 'world' || bestScore <= bestNpcDist) && (!carHere || bestScore <= carDist)) {
            triggerInteractable(bestItem);
          } else if (bestNpc && (!carHere || bestNpcDist <= carDist)) {
            openDialogueWith(bestNpc);
          } else if (carHere && carDist <= 0.125) {
            toggleCarUse();
          }
        }
      } else if (k === 'escape') {
        if (placingPropRef.current) {
          setPlacingPropKind(null);
        } else if (dialogueRef.current) {
          finishDialogue(dialogueRef.current);
        } else {
          onOpenPause();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    advanceCurrentDialogue,
    finishDialogue,
    handleUseHotbarItem,
    onOpenMap,
    onOpenPause,
    openDialogueWith,
    toggleCarUse,
    triggerCarHorn,
    triggerInteractable,
    triggerJump,
  ]);

  // Draw RPG dialogue portrait (Head & Upper Shoulders close-up bust ONLY)
  useEffect(() => {
    const canvas = portraitCanvasRef.current;
    if (!canvas || !dialogue) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prog = progressRef.current;
    const skin = getCharacterSkin(dialogue.charId, dialogue.skinId);
    const set = spritesByKey[getSkinCacheKey(dialogue.charId, skin.id)];
    if (!set) return;

    renderPortraitBust(ctx, canvas.width, canvas.height, set.S, skin.sprites.S, {
      action: 'idle',
      emote: null,
      emoteProgress: 0,
      phase: 0,
      isMoving: false,
      showCrystalGlow: false,
      accentRgb: skin.accentRgb,
      dir: 'S',
      wearMask:
        dialogue.charId === 'walter'
          ? prog.equippedMask
          : dialogue.charId === 'jesse' &&
              (prog.sceneId === 'rv_interior' || prog.sceneId === 'superlab') &&
              prog.equippedMask,
      wearHat:
        dialogue.charId === 'walter' && prog.equippedHat && skin.id !== 'heisenberg',
      wearShades:
        dialogue.charId === 'walter' &&
        prog.equippedHat &&
        !prog.equippedMask &&
        skin.id !== 'heisenberg',
    });
  }, [dialogue, spritesByKey]);

  const getStageRect = useCallback((viewW: number, viewH: number) => {
    const targetAspect = 16 / 9;
    let drawW = viewW;
    let drawH = drawW / targetAspect;
    if (drawH > viewH) {
      drawH = viewH;
      drawW = drawH * targetAspect;
    }
    const ox = Math.round((viewW - drawW) / 2);
    const oy = Math.round((viewH - drawH) / 2);
    return { ox, oy, drawW: Math.round(drawW), drawH: Math.round(drawH) };
  }, []);

  // Main 60fps Game Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let frameCount = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;
      frameCount++;

      const prog = progressRef.current;
      const p = playerRef.current;
      const sc = WORLD_SCENES[p.sceneId] ?? WORLD_SCENES.white_house;
      const comp = companionRef.current;

      if (p.portalCooldown > 0) p.portalCooldown = Math.max(0, p.portalCooldown - dt);
      if (p.portalWarnCooldown > 0) {
        p.portalWarnCooldown = Math.max(0, p.portalWarnCooldown - dt);
      }

      if (p.emote) {
        p.emoteTimer += dt;
        if (p.emoteTimer >= p.emoteDuration) {
          if (p.emote === 'jump') soundFx.playLand();
          p.emote = null;
          p.emoteTimer = 0;
        }
      }

      let vx = 0;
      let vy = 0;
      const k = keysRef.current;
      if (
        !dialogueRef.current &&
        !pausedRef.current &&
        !showCookModalRef.current &&
        !stealTargetRef.current &&
        !showJournalRef.current &&
        !showInventoryRef.current &&
        !showTeachModalRef.current
      ) {
        if (k['z'] || k['w'] || k['arrowup']) vy -= 1;
        if (k['s'] || k['arrowdown']) vy += 1;
        if (k['q'] || k['a'] || k['arrowleft']) vx -= 1;
        if (k['d'] || k['arrowright']) vx += 1;
        vx += touchVecRef.current.dx;
        vy += touchVecRef.current.dy;

        if (vx !== 0 || vy !== 0) {
          p.targetX = null;
          p.targetY = null;
        } else if (p.targetX !== null && p.targetY !== null) {
          const tdx = p.targetX - p.x;
          const tdy = (p.targetY - p.y) * 1.4;
          const tdist = Math.hypot(tdx, tdy);
          if (tdist > 0.015) {
            vx = tdx / tdist;
            vy = tdy / tdist;
          } else {
            p.targetX = null;
            p.targetY = null;
          }
        }
      }

      // Safety auto-unstuck if player ever overlaps an obstacle
      if (isScenePointBlocked(sc, p.x, p.y)) {
        const freed = resolveNearestFreePoint(sc, p.x, p.y);
        p.x = freed.x;
        p.y = freed.y;
      }

      const mag = Math.hypot(vx, vy);
      const isDriving = Boolean(prog.inCar) && CAR_DRIVABLE_SCENES.includes(sc.id);
      const pointBlocked = (nx: number, ny: number) =>
        isScenePointBlocked(sc, nx, ny) || isPointBlockedByParkedCar(prog, sc.id, nx, ny);

      if (mag > 0.05) {
        const nx = vx / mag;
        const ny = vy / mag;
        const isRunning = Boolean(k['shift']);
        const speedNormX = isDriving ? 0.39 : isRunning ? 0.25 : 0.16;
        const speedNormY = isDriving ? 0.54 : isRunning ? 0.36 : 0.24;

        const prevX = p.x;
        const prevY = p.y;

        const candX = p.x + nx * speedNormX * dt;
        if (!pointBlocked(candX, p.y)) {
          p.x = candX;
        } else if (Math.abs(ny) < 0.25) {
          // Gentle corner slide around vertical edges
          for (const sign of [-1, 1] as const) {
            if (
              !pointBlocked(candX, p.y + sign * 0.014) &&
              !pointBlocked(p.x, p.y + sign * 0.008)
            ) {
              p.y += sign * speedNormY * 0.65 * dt;
              break;
            }
          }
        }

        const candY = p.y + ny * speedNormY * dt;
        if (!pointBlocked(p.x, candY)) {
          p.y = candY;
        } else if (Math.abs(nx) < 0.25) {
          // Gentle corner slide around horizontal edges
          for (const sign of [-1, 1] as const) {
            if (
              !pointBlocked(p.x + sign * 0.016, candY) &&
              !pointBlocked(p.x + sign * 0.009, p.y)
            ) {
              p.x += sign * speedNormX * 0.65 * dt;
              break;
            }
          }
        }

        const movedDist = Math.hypot(p.x - prevX, p.y - prevY);
        if (movedDist < 0.0002 && p.targetX !== null && p.targetY !== null) {
          p.targetX = null;
          p.targetY = null;
        }

        p.dir = vectorToDirection8(nx, ny);
        p.isMoving = movedDist >= 0.0002;
        p.action = p.isMoving ? (isRunning || isDriving ? 'run' : 'walk') : 'idle';
        p.phase += dt * (p.isMoving ? (isDriving ? 18 : isRunning ? 14 : 9.5) : 3.0);
        p.stepTimer += dt;
        if (p.isMoving && isDriving && p.stepTimer > 0.075) {
          p.stepTimer = 0;
          exhaustRef.current.push({
            x: p.x - nx * 0.025 + (Math.random() - 0.5) * 0.01,
            y: p.y - ny * 0.012,
            vx: -nx * 0.03 + (Math.random() - 0.5) * 0.015,
            vy: -0.025 - Math.random() * 0.015,
            life: 0.45,
            size: 4 + Math.random() * 3,
          });
        } else if (p.isMoving && !isDriving && p.stepTimer > (isRunning ? 0.24 : 0.36) && !p.emote) {
          p.stepTimer = 0;
          soundFx.playFootstep(isRunning);
        }

        if (p.portalCooldown <= 0) {
          const portal = findTriggeredPortal(sc, p.x, p.y);
          if (portal) {
            const gate = isPortalAllowed(portal, prog);
            if (gate.allowed) {
              transitionToScene(
                gate.targetScene,
                gate.spawnX ?? portal.spawnX,
                gate.spawnY ?? portal.spawnY,
                gate.spawnDir ?? portal.spawnDir,
              );
            } else if (p.portalWarnCooldown <= 0 && gate.reason) {
              p.portalWarnCooldown = 2.0;
              p.targetX = null;
              p.targetY = null;
              showNotice('Accès bloqué', gate.reason, 2400);
            }
          }
        }
      } else {
        p.isMoving = false;
        p.action = 'idle';
        p.phase += dt * 3.0;
      }

      // Update exhaust / desert dust puffs
      if (exhaustRef.current.length > 0) {
        exhaustRef.current = exhaustRef.current
          .map((d) => ({
            ...d,
            x: d.x + d.vx * dt,
            y: d.y + d.vy * dt,
            life: d.life - dt,
          }))
          .filter((d) => d.life > 0);
      }

      // Companion follow (post-pilot free roam only)
      if (prog.companionCharId && prog.storyPhase === 'post_raid_unlocked') {
        const cdx = p.x - comp.x;
        const cdy = p.y - comp.y;
        const cdist = Math.hypot(cdx * 1.4, cdy);
        if (cdist > 0.075) {
          const stepMul = Math.min(0.32, cdist * 2.5) * dt;
          const ncx = cdx / cdist;
          const ncy = cdy / cdist;
          const cx = comp.x + ncx * stepMul * 0.85;
          const cy = comp.y + ncy * stepMul;
          if (!isScenePointBlocked(sc, cx, comp.y, 0.01, 0.01)) comp.x = cx;
          if (!isScenePointBlocked(sc, comp.x, cy, 0.01, 0.01)) comp.y = cy;
          comp.dir = vectorToDirection8(ncx, ncy);
          comp.isMoving = true;
          comp.phase += dt * 10;
        } else {
          comp.isMoving = false;
          comp.phase += dt * 3;
        }
      }

      // Collectibles pickup (once Empire chapters open)
      if (EMPIRE_ACTIVE_PHASES.includes(prog.storyPhase)) {
        for (const colItem of sc.collectibles) {
          if (prog.collectedIds.includes(colItem.id)) continue;
          const d = Math.hypot((colItem.x - p.x) * 1.4, colItem.y - p.y);
          if (d < 0.05) {
            soundFx.playCollect();
            showNotice(
              `${colItem.label} récupéré`,
              `+$${colItem.valueCash.toLocaleString('fr-FR')}`,
              2400,
            );
            onUpdateProgress((prev) => {
              if (prev.collectedIds.includes(colItem.id)) return prev;
              const next: PlayerProgressSave = {
                ...prev,
                cash: prev.cash + colItem.valueCash,
                collectedIds: [...prev.collectedIds, colItem.id],
              };
              return applyQuestRewardsPure(next);
            });
          }
        }
      }

      // Periodic coordinate persistence
      if (
        timeSec - lastSavedPosRef.current.time > 0.75 &&
        Math.hypot(p.x - lastSavedPosRef.current.x, p.y - lastSavedPosRef.current.y) > 0.015
      ) {
        lastSavedPosRef.current = { x: p.x, y: p.y, time: timeSec };
        onUpdateProgress((prev) => ({
          ...prev,
          playerX: Number(p.x.toFixed(3)),
          playerY: Number(p.y.toFixed(3)),
          playerDir: p.dir,
          ...(prev.inCar
            ? {
                carSceneId: sc.id,
                carX: Number(p.x.toFixed(3)),
                carY: Number(p.y.toFixed(3)),
                carDir: p.dir,
              }
            : {}),
        }));
      }

      if (frameCount % 5 === 0) {
        let bestNpc: SceneActor | null = null;
        let bestNpcDist = 0.11;
        for (const actor of getEffectiveSceneActors(sc, prog)) {
          if (actor.kind !== 'npc') continue;
          const d = Math.hypot((actor.x - p.x) * 1.4, actor.y - p.y);
          if (d < bestNpcDist) {
            bestNpcDist = d;
            bestNpc = actor;
          }
        }
        setNearbyNpc((prev) => (prev?.id === bestNpc?.id ? prev : bestNpc));

        let bestItem: SceneInteractable | null = null;
        let bestScore = Infinity;
        for (const item of sc.interactables ?? []) {
          if (!isInteractableActive(item, prog)) {
            continue;
          }
          const d = Math.hypot((item.x - p.x) * 1.4, item.y - p.y);
          if (d <= (item.radius ?? 0.09)) {
            const prioOffset = item.category === 'world' ? 0.08 : 0;
            if (d + prioOffset < bestScore) {
              bestScore = d + prioOffset;
              bestItem = item;
            }
          }
        }
        setNearbyInteractable((prev) => (prev?.id === bestItem?.id ? prev : bestItem));

        const carHere =
          !prog.inCar &&
          CAR_DRIVABLE_SCENES.includes(sc.id) &&
          (prog.carSceneId ?? 'albuquerque_hub') === sc.id;
        const cx = prog.carX ?? HOME_DRIVEWAY_CAR_POS.x;
        const cy = prog.carY ?? HOME_DRIVEWAY_CAR_POS.y;
        const nearCar = carHere && Math.hypot((cx - p.x) * 1.4, cy - p.y) <= 0.125;
        setNearbyCar((prev) => (prev === nearCar ? prev : nearCar));
      }

      // --- RENDER SCENE ---
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const viewW = canvas.width;
          const viewH = canvas.height;
          ctx.clearRect(0, 0, viewW, viewH);
          ctx.imageSmoothingEnabled = false;

          const { ox: rawOx, oy: rawOy, drawW, drawH } = getStageRect(viewW, viewH);
          const boomRemain = explosionUntilRef.current - now;
          const ox =
            boomRemain > 0 ? rawOx + Math.round(Math.sin(now * 0.08) * 10) : rawOx;
          const oy =
            boomRemain > 0 ? rawOy + Math.round(Math.cos(now * 0.09) * 7) : rawOy;
          const bgImg = mapImagesRef.current[sc.id];

          if (bgImg) {
            ctx.drawImage(bgImg, ox, oy, drawW, drawH);
          } else {
            ctx.fillStyle = '#14181F';
            ctx.fillRect(ox, oy, drawW, drawH);
          }

          // Subtle evening tint in Pilot evening phases
          const isEvening =
            prog.storyPhase === 'evening_talk_skyler' ||
            prog.storyPhase === 'talk_hank_backyard' ||
            prog.storyPhase === 'family_dinner' ||
            prog.storyPhase === 'go_to_sleep';
          if (isEvening && (sc.id === 'white_house' || sc.id === 'backyard_pool')) {
            ctx.save();
            ctx.fillStyle =
              sc.id === 'backyard_pool'
                ? 'rgba(15, 23, 42, 0.24)'
                : 'rgba(20, 18, 34, 0.14)';
            ctx.fillRect(ox, oy, drawW, drawH);
            ctx.restore();
          }

          // Clean 16-bit Pixel Door Chevrons (NO circles / ellipses!)
          for (const portal of sc.portals) {
            const gate = isPortalAllowed(portal, prog);
            if (!gate.allowed && prog.storyPhase !== 'post_raid_unlocked') continue;

            const displayLabel =
              portal.id === 'wh-to-street' && prog.storyPhase === 'go_to_school'
                ? 'Aller au Lycée J.P. Wynne'
                : portal.id === 'school-to-home' &&
                    (prog.storyPhase === 'return_gear_to_rv' ||
                      prog.storyPhase === 'cook_first_crystal' ||
                      prog.storyPhase === 'sell_crystal_street' ||
                      prog.storyPhase === 'post_raid_unlocked')
                  ? 'Sortir vers Albuquerque'
                  : portal.id === 'market-to-rv' &&
                      prog.storyPhase === 'jesse_supermarket' &&
                      prog.boughtSuppliesIds.length < 3
                    ? `Sortie (${prog.boughtSuppliesIds.length}/3 produits)`
                    : portal.label;

            const mx = Math.round(ox + portal.markerX * drawW);
            const my = Math.round(oy + portal.markerY * drawH);
            const bob = Math.round(Math.sin(timeSec * 4.5) * 3);

            ctx.save();
            // Pixel doorway chevron arrow
            ctx.fillStyle = '#060B08';
            ctx.fillRect(mx - 6, my - 3 + bob, 12, 4);
            ctx.fillRect(mx - 4, my + 1 + bob, 8, 3);
            ctx.fillRect(mx - 2, my + 4 + bob, 4, 2);
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(mx - 5, my - 2 + bob, 10, 2);
            ctx.fillRect(mx - 3, my + bob, 6, 2);
            ctx.fillRect(mx - 1, my + 2 + bob, 2, 2);

            ctx.font = `700 ${Math.max(12, Math.round(drawW * 0.011))}px "Pixelify Sans", sans-serif`;
            ctx.textAlign = 'center';
            const tw = ctx.measureText(displayLabel).width + 14;
            const lx = Math.max(ox + tw / 2 + 6, Math.min(ox + drawW - tw / 2 - 6, mx));
            const ly = Math.max(oy + 22, my - drawH * 0.036);
            ctx.fillStyle = 'rgba(6, 11, 8, 0.90)';
            ctx.fillRect(Math.round(lx - tw / 2), Math.round(ly - 10), Math.round(tw), 20);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
            ctx.lineWidth = 1;
            ctx.strokeRect(
              Math.round(lx - tw / 2) + 0.5,
              Math.round(ly - 10) + 0.5,
              Math.round(tw) - 1,
              19,
            );
            ctx.fillStyle = '#FEF08A';
            ctx.fillText(displayLabel, Math.round(lx), Math.round(ly + 4));
            ctx.restore();
          }

          // Cover the static driveway Aztek on bb_albuquerque_street once moved/boarded
          const curCarScene = prog.carSceneId ?? 'albuquerque_hub';
          const curCarX = prog.carX ?? HOME_DRIVEWAY_CAR_POS.x;
          const curCarY = prog.carY ?? HOME_DRIVEWAY_CAR_POS.y;
          const carMovedFromDriveway =
            Boolean(prog.inCar) ||
            curCarScene !== 'albuquerque_hub' ||
            Math.hypot(curCarX - HOME_DRIVEWAY_CAR_POS.x, curCarY - HOME_DRIVEWAY_CAR_POS.y) > 0.025;
          if (sc.id === 'albuquerque_hub' && carMovedFromDriveway) {
            drawAztekDrivewayCover(ctx, ox, oy, drawW, drawH);
          }

          // Exhaust dust puffs while driving
          for (const d of exhaustRef.current) {
            ctx.fillStyle = `rgba(214, 198, 165, ${Math.min(0.65, d.life * 1.4)})`;
            ctx.fillRect(
              Math.round(ox + d.x * drawW - d.size / 2),
              Math.round(oy + d.y * drawH - d.size / 2),
              Math.round(d.size),
              Math.round(d.size * 0.75),
            );
          }

          // Active Interactables: square pixel brackets ONLY (zero circles or floating dots!)
          for (const item of sc.interactables ?? []) {
            if (!isInteractableActive(item, prog)) {
              continue;
            }
            const distFromPlayer = Math.hypot((item.x - p.x) * 1.4, item.y - p.y);
            const inRange = distFromPlayer <= (item.radius ?? 0.09);
            if (item.category === 'world' && !inRange) {
              continue;
            }
            const ix = Math.round(ox + item.x * drawW);
            const iy = Math.round(oy + item.y * drawH);
            const pulse = Math.round(Math.sin(timeSec * 5) * 2);
            const arm = inRange ? 6 : 4;
            const span = (item.category === 'world' ? 10 : 13) + pulse;
            const col =
              item.category === 'world'
                ? '#FDE047'
                : item.category === 'activity'
                  ? '#38BDF8'
                  : '#34D399';

            ctx.save();
            ctx.fillStyle = col;
            // Four crisp pixel L-brackets around the target spot
            ctx.fillRect(ix - span, iy - span, arm, 2);
            ctx.fillRect(ix - span, iy - span, 2, arm);
            ctx.fillRect(ix + span - arm, iy - span, arm, 2);
            ctx.fillRect(ix + span - 2, iy - span, 2, arm);
            ctx.fillRect(ix - span, iy + span - 2, arm, 2);
            ctx.fillRect(ix - span, iy + span - arm, 2, arm);
            ctx.fillRect(ix + span - arm, iy + span - 2, arm, 2);
            ctx.fillRect(ix + span - 2, iy + span - arm, 2, arm);

            if (inRange) {
              ctx.fillStyle = '#060B08';
              ctx.fillRect(ix - 9, iy - span - 17, 18, 14);
              ctx.strokeStyle = col;
              ctx.lineWidth = 1;
              ctx.strokeRect(ix - 8.5, iy - span - 16.5, 17, 13);
              ctx.fillStyle = col;
              ctx.font = '700 11px "Pixelify Sans", monospace';
              ctx.textAlign = 'center';
              ctx.fillText('F', ix, iy - span - 7);
            }
            ctx.restore();
          }

          // Physically placed RV workbench gear on empty v2 counter (16-bit sprites)
          if (sc.id === 'rv_interior' && prog.placedRvGearIds.length > 0) {
            const bx = Math.round(ox + 0.475 * drawW);
            const by = Math.round(oy + 0.415 * drawH);
            const glassSpr = propCanvasesRef.current['cook-condenser'];
            const maskSpr = propCanvasesRef.current['lock-mask-goggles'];
            const scaleSpr = propCanvasesRef.current['lock-hotplate-scale'];

            if (prog.placedRvGearIds.includes('gear-glassware')) {
              const gw = Math.round(drawW * 0.044);
              if (glassSpr) {
                const gh = Math.round((glassSpr.height / glassSpr.width) * gw);
                ctx.fillStyle = 'rgba(0,0,0,0.30)';
                ctx.fillRect(Math.round(bx - drawW * 0.056), by - 3, gw, 4);
                ctx.drawImage(glassSpr, Math.round(bx - drawW * 0.056), by - gh, gw, gh);
              }
            }
            if (prog.placedRvGearIds.includes('gear-masks')) {
              const mw = Math.round(drawW * 0.04);
              if (maskSpr) {
                const mh = Math.round((maskSpr.height / maskSpr.width) * mw);
                ctx.fillStyle = 'rgba(0,0,0,0.30)';
                ctx.fillRect(Math.round(bx - mw / 2), by - 3, mw, 4);
                ctx.drawImage(maskSpr, Math.round(bx - mw / 2), by - mh, mw, mh);
              }
            }
            if (prog.placedRvGearIds.includes('gear-reagents')) {
              const sw = Math.round(drawW * 0.048);
              if (scaleSpr) {
                const sh = Math.round((scaleSpr.height / scaleSpr.width) * sw);
                ctx.fillStyle = 'rgba(0,0,0,0.30)';
                ctx.fillRect(Math.round(bx + drawW * 0.02), by - 3, sw, 4);
                ctx.drawImage(scaleSpr, Math.round(bx + drawW * 0.02), by - sh, sw, sh);
              }
            }
          }

          // Y-sorted entities
          type RenderItem = { sortY: number; draw: () => void };
          const items: RenderItem[] = [];

          if (EMPIRE_ACTIVE_PHASES.includes(prog.storyPhase)) {
            for (const prop of sc.props) {
              const spr = propCanvasesRef.current[prop.kind];
              const def = PROP_MAP_BY_ID[prop.kind];
              if (!spr || !def) continue;
              const px = ox + prop.x * drawW;
              const py = oy + prop.y * drawH;
              const pw = Math.round(def.wNorm * drawW * (prop.scale ?? 1));
              const ph = Math.round((spr.height / spr.width) * pw);
              items.push({
                sortY: prop.y,
                draw: () => {
                  ctx.fillStyle = 'rgba(0,0,0,0.34)';
                  ctx.fillRect(Math.round(px - pw * 0.4), Math.round(py - 4), Math.round(pw * 0.8), 5);
                  ctx.drawImage(spr, Math.round(px - pw / 2), Math.round(py - ph), pw, ph);
                },
              });
            }

            const colUnit = Math.max(2.4, drawW * 0.0038);
            for (const colItem of sc.collectibles) {
              if (prog.collectedIds.includes(colItem.id)) continue;
              const cx = ox + colItem.x * drawW;
              const cy = oy + colItem.y * drawH;
              items.push({
                sortY: colItem.y,
                draw: () => drawCollectiblePixel(ctx, cx, cy, colItem.kind, timeSec, colUnit),
              });
            }
          }

          // Player-placed custom props in current scene
          for (const placed of prog.placedProps) {
            if (placed.sceneId !== sc.id) continue;
            const spr = propCanvasesRef.current[placed.kind];
            const def = PROP_MAP_BY_ID[placed.kind];
            if (!spr || !def) continue;
            const px = ox + placed.x * drawW;
            const py = oy + placed.y * drawH;
            const pw = Math.round(def.wNorm * drawW);
            const ph = Math.round((spr.height / spr.width) * pw);
            items.push({
              sortY: placed.y,
              draw: () => {
                ctx.fillStyle = 'rgba(0,0,0,0.34)';
                ctx.fillRect(Math.round(px - pw * 0.4), Math.round(py - 4), Math.round(pw * 0.8), 5);
                ctx.drawImage(spr, Math.round(px - pw / 2), Math.round(py - ph), pw, ph);
              },
            });
          }

          const baseSpriteScale = (drawH / 720) * sc.spriteScaleFactor;

          const drawHeroAt = (
            charId: SceneActor['charId'],
            skinId: string | undefined,
            nx: number,
            ny: number,
            dir: Direction8,
            action: HeroAction,
            phase: number,
            isMoving: boolean,
            emote: EmoteType,
            emoteProgress: number,
            options: {
              label?: string;
              alpha?: number;
              isPlayer?: boolean;
              highlightQuest?: boolean;
              wearMask?: boolean;
              wearHat?: boolean;
              wearShades?: boolean;
            } = {},
          ) => {
            const sx = Math.round(ox + nx * drawW);
            const sy = Math.round(oy + ny * drawH);
            const skin = getCharacterSkin(charId, skinId);
            const set = spritesRef.current[getSkinCacheKey(charId, skin.id)];
            const spriteScale = baseSpriteScale;
            const drawSize = 256 * spriteScale;

            ctx.save();
            if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;

            // Crisp rectangular pixel drop shadow (no ellipse circle!)
            ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
            ctx.fillRect(
              Math.round(sx - 26 * spriteScale),
              Math.round(sy - 3 * spriteScale),
              Math.round(52 * spriteScale),
              Math.max(4, Math.round(9 * spriteScale)),
            );

            if (set) {
              ctx.save();
              ctx.translate(
                Math.round(sx - drawSize / 2),
                Math.round(sy - 243 * spriteScale),
              );
              ctx.scale(spriteScale, spriteScale);
              renderPosedHero256(ctx, set[dir], skin.sprites[dir], {
                action,
                emote,
                emoteProgress,
                phase,
                isMoving,
                showCrystalGlow: false,
                accentRgb: skin.accentRgb,
                dir,
                wearMask: options.wearMask,
                wearHat: options.wearHat,
                wearShades: options.wearShades,
              });
              ctx.restore();
            } else {
              ctx.fillStyle = skin.accentHex;
              ctx.fillRect(
                sx - 24 * spriteScale,
                sy - 140 * spriteScale,
                48 * spriteScale,
                140 * spriteScale,
              );
            }

            if (options.label) {
              ctx.font = '700 13px "Pixelify Sans", sans-serif';
              ctx.textAlign = 'center';
              const tw = ctx.measureText(options.label).width + 12;
              const labelY = Math.round(sy - 235 * spriteScale);
              ctx.fillStyle = 'rgba(11, 14, 18, 0.88)';
              ctx.fillRect(Math.round(sx - tw / 2), labelY - 14, Math.round(tw), 18);
              ctx.fillStyle = options.highlightQuest ? '#FDE047' : '#F1F5F9';
              ctx.fillText(options.label, sx, labelY);
            }
            ctx.restore();
          };

          for (const actor of getEffectiveSceneActors(sc, prog)) {
            if (actor.kind !== 'npc') continue;
            const distToPlayer = Math.hypot((actor.x - p.x) * 1.4, actor.y - p.y);
            const faceDir =
              distToPlayer < 0.14
                ? vectorToDirection8(p.x - actor.x, p.y - actor.y)
                : actor.dir;

            const isStoryTarget =
              (actor.id === 'npc-skyler' &&
                (prog.storyPhase === 'morning_talk_skyler' ||
                  prog.storyPhase === 'evening_talk_skyler')) ||
              (actor.id === 'npc-hank-pool' &&
                prog.storyPhase === 'talk_hank_backyard') ||
              (actor.id === 'npc-skinnypete' &&
                ((prog.storyPhase === 'find_jesse_friends' &&
                  !prog.talkedActorIds.includes('npc-skinnypete')) ||
                  (prog.storyPhase === 'sell_crystal_street' &&
                    !prog.soldByActorIds.includes('npc-skinnypete')))) ||
              (actor.id === 'npc-badger' &&
                ((prog.storyPhase === 'find_jesse_friends' &&
                  prog.talkedActorIds.includes('npc-skinnypete')) ||
                  (prog.storyPhase === 'sell_crystal_street' &&
                    !prog.soldByActorIds.includes('npc-badger')))) ||
              (actor.id === 'npc-jesse-rv' &&
                prog.storyPhase === 'go_to_desert_rv') ||
              (actor.id === 'npc-jesse-inside' &&
                (prog.storyPhase === 'return_gear_to_rv' ||
                  prog.storyPhase === 'cook_first_crystal')) ||
              (actor.id === 'npc-tuco-hq' &&
                (prog.storyPhase === 'tuco_hq_jesse_robbed' ||
                  prog.storyPhase === 'tuco_hq_boom' ||
                  prog.storyPhase === 'tuco_biz_deals')) ||
              (actor.id === 'npc-saul' &&
                prog.storyPhase === 'saul_laundering') ||
              (actor.id === 'npc-bogdan' &&
                prog.storyPhase === 'buy_car_wash') ||
              (actor.id === 'npc-jesse-home' &&
                prog.storyPhase === 'pinkman_house_visit') ||
              (actor.id === 'npc-gus-pollos' &&
                prog.storyPhase === 'gus_pollos_heist') ||
              (actor.id === 'npc-jesse-lab' &&
                prog.storyPhase === 'superlab_yellow_cook');

            const jesseWearsMask =
              actor.charId === 'jesse' &&
              (sc.id === 'rv_interior' || sc.id === 'superlab') &&
              prog.equippedMask;

            items.push({
              sortY: actor.y,
              draw: () =>
                drawHeroAt(
                  actor.charId,
                  actor.skinId,
                  actor.x,
                  actor.y,
                  faceDir,
                  'idle',
                  timeSec * 2.5 + actor.x * 10,
                  false,
                  null,
                  0,
                  {
                    label: isStoryTarget ? `${actor.name} !` : actor.name,
                    highlightQuest: isStoryTarget,
                    wearMask: jesseWearsMask,
                  },
                ),
            });
          }

          if (prog.companionCharId && prog.storyPhase === 'post_raid_unlocked') {
            const compId = prog.companionCharId;
            items.push({
              sortY: comp.y,
              draw: () =>
                drawHeroAt(
                  compId,
                  undefined,
                  comp.x,
                  comp.y,
                  comp.dir,
                  comp.isMoving ? 'walk' : 'idle',
                  comp.phase,
                  comp.isMoving,
                  null,
                  0,
                ),
            });
          }

          // Pontiac Aztek Y-sorted entity (replaces standing hero when occupied)
          const showCarEntity =
            CAR_DRIVABLE_SCENES.includes(sc.id) &&
            (Boolean(prog.inCar) ||
              (curCarScene === sc.id &&
                (sc.id !== 'albuquerque_hub' || carMovedFromDriveway)));

          if (showCarEntity) {
            const cNx = prog.inCar ? p.x : curCarX;
            const cNy = prog.inCar ? p.y : curCarY;
            const cDir = prog.inCar ? p.dir : (prog.carDir ?? 'SW');
            const carScale =
              (drawH / 720) *
              (sc.id === 'albuquerque_hub' ? 1.12 : sc.id === 'desert_rv' ? 1.36 : 1.32);
            const hornFlashing = hornFlashUntilRef.current > performance.now();
            items.push({
              sortY: cNy,
              draw: () =>
                drawPontiacAztek(
                  ctx,
                  ox + cNx * drawW,
                  oy + cNy * drawH,
                  cDir,
                  carScale,
                  {
                    isOccupied: Boolean(prog.inCar),
                    isMoving: Boolean(prog.inCar) && p.isMoving,
                    wheelPhase: p.phase,
                    headlightsOn: Boolean(prog.inCar) || hornFlashing,
                    driverHat: prog.equippedHat,
                    driverMask: prog.equippedMask,
                  },
                ),
            });
          }

          if (!prog.inCar) {
            items.push({
              sortY: p.y,
              draw: () =>
                drawHeroAt(
                  prog.activeCharId,
                  prog.activeSkinId,
                  p.x,
                  p.y,
                  p.dir,
                  p.action,
                  p.phase,
                  p.isMoving,
                  p.emote,
                  p.emote ? Math.min(1, p.emoteTimer / p.emoteDuration) : 0,
                  {
                    isPlayer: true,
                    wearMask: prog.activeCharId === 'walter' && prog.equippedMask,
                    wearHat:
                      prog.activeCharId === 'walter' &&
                      prog.equippedHat &&
                      prog.activeSkinId !== 'heisenberg',
                    wearShades:
                      prog.activeCharId === 'walter' &&
                      prog.equippedHat &&
                      !prog.equippedMask &&
                      prog.activeSkinId !== 'heisenberg',
                  },
                ),
            });
          }

          items.sort((a, b) => a.sortY - b.sortY);
          for (const item of items) item.draw();

          // Pixel [F] bracket on parked Pontiac Aztek when standing nearby
          if (
            !prog.inCar &&
            CAR_DRIVABLE_SCENES.includes(sc.id) &&
            curCarScene === sc.id &&
            Math.hypot((curCarX - p.x) * 1.4, curCarY - p.y) <= 0.125
          ) {
            const cxPx = Math.round(ox + curCarX * drawW);
            const cyPx = Math.round(oy + curCarY * drawH - drawH * 0.04);
            const span = Math.round(22 + Math.sin(timeSec * 5) * 2);
            ctx.save();
            ctx.fillStyle = '#34D399';
            ctx.fillRect(cxPx - span, cyPx - span, 6, 2);
            ctx.fillRect(cxPx - span, cyPx - span, 2, 6);
            ctx.fillRect(cxPx + span - 6, cyPx - span, 6, 2);
            ctx.fillRect(cxPx + span - 2, cyPx - span, 2, 6);
            ctx.fillRect(cxPx - span, cyPx + span - 2, 6, 2);
            ctx.fillRect(cxPx - span, cyPx + span - 6, 2, 6);
            ctx.fillRect(cxPx + span - 6, cyPx + span - 2, 6, 2);
            ctx.fillRect(cxPx + span - 2, cyPx + span - 6, 2, 6);
            ctx.fillStyle = '#060B08';
            ctx.fillRect(cxPx - 9, cyPx - span - 17, 18, 14);
            ctx.strokeStyle = '#34D399';
            ctx.lineWidth = 1;
            ctx.strokeRect(cxPx - 8.5, cyPx - span - 16.5, 17, 13);
              ctx.fillStyle = '#34D399';
              ctx.font = '700 11px "Pixelify Sans", monospace';
              ctx.textAlign = 'center';
              ctx.fillText('F', cxPx, cyPx - span - 7);
              ctx.restore();
            }

            // 4-corner Pixel Target Brackets when click-moving (Zero circles!)
            if (p.targetX !== null && p.targetY !== null) {
              const tx = Math.round(ox + p.targetX * drawW);
              const ty = Math.round(oy + p.targetY * drawH);
              const s = Math.round(8 + Math.sin(timeSec * 8) * 2);
              ctx.fillStyle = '#34D399';
              ctx.fillRect(tx - s, ty - s, 5, 2);
              ctx.fillRect(tx - s, ty - s, 2, 5);
              ctx.fillRect(tx + s - 5, ty - s, 5, 2);
              ctx.fillRect(tx + s - 2, ty - s, 2, 5);
              ctx.fillRect(tx - s, ty + s - 2, 5, 2);
              ctx.fillRect(tx - s, ty + s - 5, 2, 5);
              ctx.fillRect(tx + s - 5, ty + s - 2, 5, 2);
              ctx.fillRect(tx + s - 2, ty + s - 5, 2, 5);
            }

            // Square Tile Placement Cursor when placing props from Inventory/Hotbar
            if (placingPropRef.current && pointerWorldRef.current) {
              const { nx, ny } = pointerWorldRef.current;
              const blocked = isScenePointBlocked(sc, nx, ny);
              const gx = Math.round(ox + nx * drawW);
              const gy = Math.round(oy + ny * drawH);
              const def = PROP_MAP_BY_ID[placingPropRef.current];
              const spr = propCanvasesRef.current[placingPropRef.current];
              const tileW = def ? Math.round(def.wNorm * drawW) : 34;
              const tileH = Math.max(14, Math.round(tileW * 0.42));

              ctx.save();
              ctx.fillStyle = blocked
                ? 'rgba(244, 63, 94, 0.25)'
                : 'rgba(52, 211, 153, 0.25)';
              ctx.fillRect(gx - Math.floor(tileW / 2), gy - Math.floor(tileH / 2), tileW, tileH);
              ctx.strokeStyle = blocked ? '#F43F5E' : '#34D399';
              ctx.lineWidth = 2;
              ctx.strokeRect(
                gx - Math.floor(tileW / 2) + 0.5,
                gy - Math.floor(tileH / 2) + 0.5,
                tileW - 1,
                tileH - 1,
              );
              if (spr && def) {
                const ph = Math.round((spr.height / spr.width) * tileW);
                ctx.globalAlpha = 0.78;
                ctx.drawImage(spr, Math.round(gx - tileW / 2), Math.round(gy - ph), tileW, ph);
              }
              ctx.restore();
            }

            // Fulminated Mercury Kaboom Flash Overlay!
            if (boomRemain > 0) {
              const fAlpha = Math.min(0.88, (boomRemain / 900) * 0.9);
              ctx.fillStyle =
                boomRemain > 580
                  ? `rgba(255, 255, 240, ${fAlpha.toFixed(2)})`
                  : `rgba(249, 115, 22, ${(fAlpha * 0.65).toFixed(2)})`;
              ctx.fillRect(rawOx, rawOy, drawW, drawH);
            }
          }
        }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    applyQuestRewardsPure,
    getStageRect,
    onUpdateProgress,
    showNotice,
    transitionToScene,
  ]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { ox, oy, drawW, drawH } = getStageRect(canvas.width, canvas.height);
    const nx = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left - ox) / drawW));
    const ny = Math.max(0.05, Math.min(0.98, (e.clientY - rect.top - oy) / drawH));
    pointerWorldRef.current = { nx, ny };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      dialogue ||
      cookModalMode ||
      stealTarget ||
      showJournal ||
      showInventory ||
      showTeachModal
    ) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const { ox, oy, drawW, drawH } = getStageRect(canvas.width, canvas.height);

    const nx = Math.max(0.02, Math.min(0.98, (clickX - ox) / drawW));
    const ny = Math.max(0.05, Math.min(0.98, (clickY - oy) / drawH));
    const p = playerRef.current;
    const sc = WORLD_SCENES[p.sceneId] ?? WORLD_SCENES.white_house;

    if (placingPropKind) {
      if (e.button === 2) {
        setPlacingPropKind(null);
        return;
      }
      if (isScenePointBlocked(sc, nx, ny)) {
        soundFx.playHatTip();
        showNotice('Zone bloquée', 'Place cet objet sur un espace libre au sol.', 1800);
        return;
      }
      const placedKind = placingPropKind;
      const newProp: PlacedWorldProp = {
        id: `usr-prop-${Date.now()}`,
        sceneId: sc.id,
        kind: placedKind,
        x: Number(nx.toFixed(4)),
        y: Number(ny.toFixed(4)),
      };
      soundFx.playCollect();
      onUpdateProgress((prev) => {
        const curQty = prev.ownedPropCounts[placedKind] ?? 0;
        if (curQty <= 0) return prev;
        const nextQty = curQty - 1;
        const nextCounts = { ...prev.ownedPropCounts };
        if (nextQty <= 0) {
          delete nextCounts[placedKind];
        } else {
          nextCounts[placedKind] = nextQty;
        }
        return {
          ...prev,
          placedProps: [...prev.placedProps, newProp],
          ownedPropCounts: nextCounts,
          hotbarIds:
            nextQty <= 0
              ? prev.hotbarIds.filter((id) => id !== `prop:${placedKind}`)
              : prev.hotbarIds,
        };
      });
      if ((progress.ownedPropCounts[placedKind] ?? 0) <= 1) {
        setPlacingPropKind(null);
      }
      return;
    }

    // Clicked an active interactable? Trigger if close, else walk to nearest open spot
    for (const item of sc.interactables ?? []) {
      if (!isInteractableActive(item, progress)) {
        continue;
      }
      if (Math.hypot((item.x - nx) * 1.4, item.y - ny) < 0.065) {
        if (Math.hypot((item.x - p.x) * 1.4, item.y - p.y) <= (item.radius ?? 0.09)) {
          triggerInteractable(item);
          return;
        }
        const walkSpot = resolveNearestFreePoint(sc, item.x, item.y);
        p.targetX = walkSpot.x;
        p.targetY = walkSpot.y;
        return;
      }
    }

    // Clicked an NPC? Talk if close, else walk right beside them
    for (const actor of getEffectiveSceneActors(sc, progress)) {
      if (actor.kind !== 'npc') continue;
      if (Math.hypot((actor.x - nx) * 1.4, actor.y - 0.05 - ny) < 0.065) {
        if (Math.hypot((actor.x - p.x) * 1.4, actor.y - p.y) < 0.14) {
          openDialogueWith(actor);
          return;
        }
        const walkSpot = resolveNearestFreePoint(sc, actor.x, actor.y + 0.03);
        p.targetX = walkSpot.x;
        p.targetY = walkSpot.y;
        return;
      }
    }

    // Clicked the parked Pontiac Aztek? Board if close, else walk right next to it
    if (
      !progress.inCar &&
      CAR_DRIVABLE_SCENES.includes(sc.id) &&
      (progress.carSceneId ?? 'albuquerque_hub') === sc.id
    ) {
      const cx = progress.carX ?? HOME_DRIVEWAY_CAR_POS.x;
      const cy = progress.carY ?? HOME_DRIVEWAY_CAR_POS.y;
      if (Math.hypot((cx - nx) * 1.4, cy - 0.025 - ny) < 0.075) {
        if (Math.hypot((cx - p.x) * 1.4, cy - p.y) <= 0.125) {
          toggleCarUse();
          return;
        }
        const walkSpot = resolveNearestFreePoint(sc, cx, Math.min(sc.walkMaxY - 0.02, cy + 0.055));
        p.targetX = walkSpot.x;
        p.targetY = walkSpot.y;
        return;
      }
    }

    const safeTarget = resolveNearestFreePoint(sc, nx, ny);
    p.targetX = safeTarget.x;
    p.targetY = safeTarget.y;
  };

  const handleSelectDialogueChoice = (choice: DialogueChoice) => {
    if (!dialogue) return;
    const isFulminateBoom = Boolean(choice.triggerExplosion);
    const isLaunderChoice = choice.id?.startsWith('launder-');
    const isCollectPayout = choice.id?.startsWith('collect-payout-');
    const costDirtyCash = (choice as DialogueChoice & { costDirtyCash?: number }).costDirtyCash ?? 0;

    if (isFulminateBoom) {
      explosionUntilRef.current = performance.now() + 900;
      soundFx.playHit();
    } else if (choice.bonusCash && choice.bonusCash > 0 || choice.bonusDirtyCash && choice.bonusDirtyCash > 0) {
      soundFx.playCollect();
    }

    onUpdateProgress((prev) => {
      let nextCash = Math.max(0, prev.cash - (choice.costCash ?? 0) + (choice.bonusCash ?? 0));
      let nextDirty = Math.max(0, prev.dirtyCash - costDirtyCash + (choice.bonusDirtyCash ?? 0));
      let nextLaundered = isLaunderChoice
        ? prev.launderedCash + (choice.bonusCash ?? 0)
        : prev.launderedCash;
      let nextStock = Math.max(0, prev.crystalStockGrams - (choice.consumeStockGrams ?? 0));

      let nextPayouts: PendingStreetPayout[] = prev.pendingStreetPayouts;
      if (isCollectPayout && choice.markSoldBy) {
        nextPayouts = nextPayouts.filter((p) => p.id !== choice.markSoldBy);
      }
      if (choice.queuePayout) {
        const qp = choice.queuePayout;
        nextPayouts = [
          ...nextPayouts,
          {
            id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            actorId: qp.actorId,
            actorName: qp.actorName,
            amountDirty: qp.amountDirty,
            readyAt: Date.now() + qp.delayMs,
          },
        ];
      }

      const nextSoldBy =
        !isCollectPayout && choice.markSoldBy && !prev.soldByActorIds.includes(choice.markSoldBy)
          ? [...prev.soldByActorIds, choice.markSoldBy]
          : prev.soldByActorIds;

      const nextTripCount = choice.grantSupplies ? prev.storeTripPurchases + 1 : prev.storeTripPurchases;
      const triggerCooldown = choice.grantSupplies && nextTripCount >= 2;

      const nextPseudo = choice.grantSupplies ? prev.pseudoQty + 1 : prev.pseudoQty;
      const nextLithium = choice.grantSupplies ? prev.lithiumQty + 1 : prev.lithiumQty;
      const nextSolvent = choice.grantSupplies ? prev.solventQty + 1 : prev.solventQty;

      const nextNegotiated =
        choice.negotiateActorId && !prev.negotiatedActors.includes(choice.negotiateActorId)
          ? [...prev.negotiatedActors, choice.negotiateActorId]
          : prev.negotiatedActors;

      const nextSqDone =
        choice.completeSideQuestId && !prev.sideQuestDoneIds.includes(choice.completeSideQuestId)
          ? [...prev.sideQuestDoneIds, choice.completeSideQuestId]
          : prev.sideQuestDoneIds;

      const updated: PlayerProgressSave = {
        ...prev,
        cash: nextCash,
        dirtyCash: nextDirty,
        launderedCash: nextLaundered,
        crystalStockGrams: nextStock,
        pendingStreetPayouts: nextPayouts,
        soldByActorIds: nextSoldBy,
        pseudoQty: nextPseudo,
        lithiumQty: nextLithium,
        solventQty: nextSolvent,
        storeTripPurchases: triggerCooldown ? 0 : nextTripCount,
        storeCooldownUntil: triggerCooldown
          ? Date.now() + STORE_RESTOCK_COOLDOWN_MS
          : prev.storeCooldownUntil,
        hasFulminate: choice.grantFulminate
          ? true
          : isFulminateBoom
            ? false
            : prev.hasFulminate,
        carWashOwned: choice.buyCarWash ? true : prev.carWashOwned,
        tucoDealsCount: choice.incrementTucoDeals
          ? prev.tucoDealsCount + 1
          : prev.tucoDealsCount,
        negotiatedActors: nextNegotiated,
        sideQuestDoneIds: nextSqDone,
        unlockedHat: isFulminateBoom ? true : prev.unlockedHat,
        equippedHat: isFulminateBoom ? true : prev.equippedHat,
        activeSkinId: isFulminateBoom
          ? prev.activeSkinId === 'chem'
            ? 'chem'
            : 'heisenberg'
          : prev.activeSkinId,
        ownedPropCounts: isFulminateBoom
          ? {
              ...prev.ownedPropCounts,
              'crystal-table': (prev.ownedPropCounts['crystal-table'] ?? 0) + 1,
            }
          : prev.ownedPropCounts,
        hotbarIds:
          isFulminateBoom && !prev.hotbarIds.includes('gear-heisenberg-hat')
            ? [...prev.hotbarIds, 'gear-heisenberg-hat'].slice(0, 6)
            : prev.hotbarIds,
      };
      return applyQuestRewardsPure(updated);
    });

    const computedNextPhase: StoryPhase | undefined =
      choice.grantFulminate && progressRef.current.storyPhase === 'prep_fulminate'
        ? 'tuco_hq_boom'
        : choice.nextPhase;

    if (computedNextPhase || choice.unlockScenes) {
      soundFx.playVictory();
      applyPhaseProgression(computedNextPhase, choice.unlockScenes);
    }

    setDialogue({
      ...dialogue,
      choiceReply: choice.reply,
      advanceToPhase: undefined,
      unlockScenes: undefined,
      transition: choice.transition ?? dialogue.transition,
    });
  };

  const activeBanner = banner && banner.until > performance.now() ? banner : null;
  const showMapButton = progress.unlockedSceneIds.length > 1 || isEmpireActive;

  return (
    <div ref={containerRef} className="relative flex-1 overflow-hidden bg-[#060B08] select-none">
      <canvas
        ref={canvasRef}
        width={viewportSize.w}
        height={viewportSize.h}
        onPointerMove={handleCanvasPointerMove}
        onPointerDown={handleCanvasPointerDown}
        onContextMenu={(e) => {
          if (placingPropKind) {
            e.preventDefault();
            setPlacingPropKind(null);
          }
        }}
        className="block h-full w-full cursor-crosshair pixelated"
      />

      {/* Smooth Door / Sleep Fade */}
      <div
        className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-200 ${
          sceneFade ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Active Placement Mode Bar (shown only while placing an item) */}
      {placingPropKind && (
        <div className="pixel-box absolute top-16 left-1/2 flex -translate-x-1/2 items-center gap-3 border-emerald-400 px-4 py-2">
          <span className="font-mono text-xs text-emerald-300">
            Pose : {PROP_MAP_BY_ID[placingPropKind]?.label} · Clic gauche pour poser
          </span>
          <button
            type="button"
            onClick={() => setPlacingPropKind(null)}
            className="pixel-btn px-2 py-0.5 font-mono text-[10px] text-slate-200"
          >
            Annuler [Échap]
          </button>
        </div>
      )}

      {/* Minimal Top-Right Menu Buttons Only */}
      <div className="pixel-box absolute top-3 right-3 flex items-center gap-1 p-1.5">
        <button
          type="button"
          onClick={() => setShowInventory(true)}
          title="Inventaire & Équipement (I)"
          className="flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-white/10"
        >
          <PixelUiIcon name="bag" size={16} />
          <span className="hidden sm:inline">Inventaire</span>
        </button>

        <button
          type="button"
          onClick={() => setShowJournal(true)}
          title="Journal des Quêtes (J)"
          className="flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-white/10"
        >
          <PixelUiIcon name="journal" size={16} />
          <span className="hidden sm:inline">Journal</span>
        </button>

        {showMapButton && (
          <button
            type="button"
            onClick={onOpenMap}
            title="Carte d’Albuquerque (M)"
            className="flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-white/10"
          >
            <PixelUiIcon name="map" size={16} />
            <span className="hidden sm:inline">Carte</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleSound}
          title={soundEnabled ? 'Couper le son' : 'Activer le son'}
          className="flex h-8 w-8 items-center justify-center text-slate-200 transition-colors hover:bg-white/10"
        >
          <PixelUiIcon name={soundEnabled ? 'soundOn' : 'soundOff'} size={16} />
        </button>

        <button
          type="button"
          onClick={onOpenPause}
          title="Menu Pause (Échap)"
          className="pixel-btn-active flex h-8 items-center gap-1.5 px-2.5 font-mono text-[11px] font-bold text-white whitespace-nowrap"
        >
          <PixelUiIcon name="pause" size={14} />
          <span className="hidden sm:inline">Menu</span>
        </button>
      </div>

      {/* Center Toast Banner */}
      {activeBanner && (
        <div className="pixel-box pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 px-5 py-2.5 text-center">
          <div className="pixel-text-shadow-sm text-sm font-bold text-white">
            {activeBanner.text}
          </div>
          {activeBanner.subtext && (
            <div className="font-mono text-xs text-emerald-400">{activeBanner.subtext}</div>
          )}
        </div>
      )}

      {/* Context Interaction Prompt (NPC, Interactable, or Pontiac Aztek) */}
      {(progress.inCar || nearbyInteractable || nearbyNpc || nearbyCar) && !dialogue && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
          {progress.inCar ? (
            <div className="pixel-box flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-emerald-200">
              <PixelUiIcon name="car" size={16} />
              <span className="hidden sm:inline text-slate-300">Pontiac Aztek</span>
              <button
                type="button"
                onClick={toggleCarUse}
                className="pixel-btn-active flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-emerald-200"
              >
                <span className="bg-emerald-400 px-1.5 py-0.5 font-mono text-[10px] text-slate-950">
                  F
                </span>
                <span>Garer &amp; Descendre</span>
              </button>
              <button
                type="button"
                onClick={triggerCarHorn}
                className="pixel-btn flex items-center gap-1 px-2.5 py-1 font-mono text-[11px] text-amber-200"
              >
                <span className="bg-amber-400 px-1.5 py-0.5 text-[10px] text-slate-950">
                  H
                </span>
                <span>Klaxon</span>
              </button>
            </div>
          ) : nearbyInteractable ? (
            <button
              type="button"
              onClick={() => triggerInteractable(nearbyInteractable)}
              className="pixel-btn-active flex items-center gap-2 px-4 py-2 text-xs font-bold text-emerald-200"
            >
              <span className="bg-emerald-400 px-1.5 py-0.5 font-mono text-[11px] text-slate-950">
                F
              </span>
              <span>{nearbyInteractable.label}</span>
            </button>
          ) : nearbyNpc ? (
            <button
              type="button"
              onClick={() => openDialogueWith(nearbyNpc)}
              className="pixel-btn-active flex items-center gap-2 px-4 py-2 text-xs font-bold text-amber-200"
            >
              <span className="bg-amber-400 px-1.5 py-0.5 font-mono text-[11px] text-slate-950">
                F
              </span>
              <span>Parler à {nearbyNpc.name}</span>
            </button>
          ) : nearbyCar ? (
            <button
              type="button"
              onClick={toggleCarUse}
              className="pixel-btn-active flex items-center gap-2 px-4 py-2 text-xs font-bold text-emerald-200"
            >
              <span className="bg-emerald-400 px-1.5 py-0.5 font-mono text-[11px] text-slate-950">
                F
              </span>
              <PixelUiIcon name="car" size={16} />
              <span>Monter dans la Pontiac Aztek</span>
            </button>
          ) : null}
        </div>
      )}

      {/* RPG Dialogue Box */}
      {dialogue && (
        <div className="pixel-box absolute right-4 bottom-4 left-4 mx-auto max-w-2xl p-4">
          <div className="flex items-start gap-4">
            <canvas
              ref={portraitCanvasRef}
              width={128}
              height={128}
              className="h-[76px] w-[76px] shrink-0 border-2 border-[#2D5E3C] bg-[#060B08] pixelated"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="pixel-text-shadow-sm text-base font-bold text-white">
                    {dialogue.speakerName}
                  </span>
                  <span className="ml-2 font-mono text-xs text-emerald-300">
                    {dialogue.speakerRole}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => finishDialogue(dialogue)}
                  className="font-mono text-[11px] text-slate-400 hover:text-white"
                >
                  Fermer (Échap)
                </button>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-100">
                {dialogue.choiceReply ??
                  dialogue.lines[dialogue.lineIndex] ??
                  '...'}
              </p>

              {!dialogue.choiceReply &&
              dialogue.lineIndex === dialogue.lines.length - 1 &&
              dialogue.choices &&
              dialogue.choices.length > 0 ? (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {dialogue.choices.map((c, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectDialogueChoice(c)}
                      className="pixel-btn px-3 py-2 text-left text-xs font-medium text-emerald-100 hover:border-emerald-400"
                    >
                      {c.label}
                      {c.bonusCash ? (
                        <span className="ml-2 font-mono text-emerald-400">
                          +${c.bonusCash.toLocaleString('fr-FR')}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={advanceCurrentDialogue}
                    className="pixel-btn-active px-3.5 py-1.5 font-mono text-xs font-bold text-white"
                  >
                    {!dialogue.choiceReply &&
                    dialogue.lineIndex + 1 < dialogue.lines.length
                      ? 'Suivant'
                      : 'Terminer'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Controls */}
      {!dialogue && (
        <div className="absolute right-3 bottom-3 flex items-end gap-2 lg:hidden">
          <div className="grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              aria-label="Nord"
              onPointerDown={() => (touchVecRef.current = { dx: 0, dy: -1 })}
              onPointerUp={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              onPointerLeave={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              className="pixel-btn flex h-10 w-10 items-center justify-center"
            >
              <PixelUiIcon name="up" size={16} />
            </button>
            <div />
            <button
              type="button"
              aria-label="Ouest"
              onPointerDown={() => (touchVecRef.current = { dx: -1, dy: 0 })}
              onPointerUp={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              onPointerLeave={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              className="pixel-btn flex h-10 w-10 items-center justify-center"
            >
              <PixelUiIcon name="left" size={16} />
            </button>
            <button
              type="button"
              aria-label="Sud"
              onPointerDown={() => (touchVecRef.current = { dx: 0, dy: 1 })}
              onPointerUp={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              onPointerLeave={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              className="pixel-btn flex h-10 w-10 items-center justify-center"
            >
              <PixelUiIcon name="down" size={16} />
            </button>
            <button
              type="button"
              aria-label="Est"
              onPointerDown={() => (touchVecRef.current = { dx: 1, dy: 0 })}
              onPointerUp={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              onPointerLeave={() => (touchVecRef.current = { dx: 0, dy: 0 })}
              className="pixel-btn flex h-10 w-10 items-center justify-center"
            >
              <PixelUiIcon name="right" size={16} />
            </button>
          </div>
        </div>
      )}

      {showTeachModal && (
        <TeachClassModal
          spritesByKey={spritesByKey}
          mapImages={mapImages}
          propCanvases={propCanvases}
          onCancel={() => setShowTeachModal(false)}
          onComplete={() => {
            setShowTeachModal(false);
            onUpdateProgress((prev) => ({
              ...prev,
              taughtLesson: true,
              storyPhase: 'return_home_evening',
              cash: prev.cash + 150,
            }));
            showNotice(
              'Cours terminé (+$150)',
              'La cloche sonne : rentre retrouver Skyler à la maison.',
              3200,
            );
          }}
        />
      )}

      {stealTarget && (
        <StealGearModal
          target={stealTarget.target}
          collectedCount={progress.stolenGearIds.length}
          spritesByKey={spritesByKey}
          mapImages={mapImages}
          propCanvases={propCanvases}
          onCancel={() => setStealTarget(null)}
          onSuccess={handleStealGearSuccess}
        />
      )}

      {cookModalMode && (
        <CookCrystalModal
          mode={cookModalMode}
          equippedMask={progress.equippedMask}
          spritesByKey={spritesByKey}
          mapImages={mapImages}
          propCanvases={propCanvases}
          isFirstCook={
            cookModalMode === 'rv' && progress.storyPhase === 'cook_first_crystal'
          }
          locationLabel={
            cookModalMode === 'superlab'
              ? 'Superlabo Souterrain · Gus Fring'
              : undefined
          }
          cashRewardPreview={
            cookModalMode === 'superlab' && progress.storyPhase === 'superlab_yellow_cook'
              ? 5000
              : 0
          }
          gramsRewardPreview={cookModalMode === 'superlab' ? 600 : 250}
          onCancel={() => setCookModalMode(null)}
          onComplete={handleCookComplete}
        />
      )}

      {showInventory && (
        <InventoryModal
          progress={progress}
          spritesByKey={spritesByKey}
          propCanvases={propCanvases}
          onToggleMask={handleToggleMask}
          onToggleHat={handleToggleHat}
          onToggleChemSuit={handleToggleChemSuit}
          onPlaceRvGear={handlePlaceRvGear}
          onStartPlaceProp={(kind) => setPlacingPropKind(kind)}
          onPinToHotbar={handlePinToHotbar}
          onClose={() => setShowInventory(false)}
        />
      )}

      {showJournal && (
        <QuestJournalModal
          progress={progress}
          onClose={() => setShowJournal(false)}
        />
      )}
    </div>
  );
};
