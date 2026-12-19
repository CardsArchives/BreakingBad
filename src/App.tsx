import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PauseMenuModal,
  QuestsMapModal,
} from './components/GameModals';
import { IntroSequence } from './components/IntroSequence';
import { MAIN_MENU_BACKDROP_SRC, MainMenu } from './components/MainMenu';
import { PlayView } from './components/PlayView';
import { RAID_SUV_SCENE_SRC, RaidCinematics } from './components/RaidCinematics';
import { TucoClimaxCinematics } from './components/TucoClimaxCinematics';
import {
  createDefaultPlayerProgress,
  loadPlayerProgress,
  resolveNearestFreePoint,
  savePlayerProgress,
  SCENE_LIST,
  WORLD_SCENES,
} from './engine/breakingBadLevel';
import { loadPontiacAztekSprites } from './engine/carRenderer';
import { extractBreakingBadProps, loadImgElement } from './engine/propSheet';
import {
  CharacterSpriteSet,
  loadCharacterSprites,
  loadRespiratorWearables,
} from './engine/spriteAnimator';
import { PlayerProgressSave, SceneId } from './types/gameWorld';
import {
  CAST_ORDER,
  CHARACTER_PROFILES,
  getSkinCacheKey,
  HeroCharacterId,
} from './types/hero';
import { themeMusic } from './utils/musicPlayer';
import { soundFx } from './utils/soundFx';

type GameScreenState =
  | 'MAIN_MENU'
  | 'INTRO_CUTSCENE'
  | 'PLAYING'
  | 'RAID_CUTSCENE'
  | 'TUCO_RV_CLIMAX';
type ActiveModal = 'none' | 'pause' | 'quests';

const POST_RAID_INITIAL_SCENES: SceneId[] = [
  'white_house',
  'jp_wynne_school',
  'backyard_pool',
  'albuquerque_hub',
  'pollos_diner',
];

export default function App() {
  const [screenState, setScreenState] = useState<GameScreenState>('MAIN_MENU');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [progress, setProgress] = useState<PlayerProgressSave>(() =>
    loadPlayerProgress(),
  );
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [spritesByKey, setSpritesByKey] = useState<
    Record<string, CharacterSpriteSet | undefined>
  >({});
  const [mapImages, setMapImages] = useState<Record<string, HTMLImageElement>>({});
  const [propCanvases, setPropCanvases] = useState<Record<string, HTMLCanvasElement>>({});

  useEffect(() => {
    soundFx.setEnabled(soundEnabled);
    themeMusic.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    savePlayerProgress(progress);
  }, [progress]);

  // Preload menu/intro/pilot scenes & skins first, then rest of Albuquerque
  useEffect(() => {
    let active = true;

    const loadMap = (sceneId: SceneId) => {
      const sc = WORLD_SCENES[sceneId];
      return loadImgElement(sc.imageSrc).then((img) => {
        if (!active) return;
        setMapImages((prev) => (prev[sceneId] ? prev : { ...prev, [sceneId]: img }));
      });
    };

    const loadSkin = (charId: HeroCharacterId, skinId: string) => {
      const cacheKey = getSkinCacheKey(charId, skinId);
      return loadCharacterSprites(charId, skinId).then((set) => {
        if (!active) return;
        setSpritesByKey((prev) => (prev[cacheKey] ? prev : { ...prev, [cacheKey]: set }));
      });
    };

    Promise.all([
      loadImgElement(MAIN_MENU_BACKDROP_SRC),
      loadImgElement(RAID_SUV_SCENE_SRC),
      loadImgElement('/src/assets/images/bb_intro_chemistry_bg_1797442102597.jpg'),
      loadImgElement('/src/assets/images/bb_intro_desert_cook_1797442101464.jpg'),
      loadImgElement('/src/assets/images/bb_intro_crystal_macro_1797442102403.jpg'),
      loadMap('white_house'),
      loadMap('jp_wynne_school'),
      loadMap('backyard_pool'),
      loadMap('albuquerque_hub'),
      loadMap('desert_rv'),
      loadMap('rv_interior'),
      loadMap('supermarket'),
      loadMap('pollos_diner'),
      loadMap('tuco_hq'),
      loadMap('pinkman_house'),
      loadSkin('walter', 'teacher'),
      loadSkin('walter', 'chem'),
      loadSkin('skyler', 'classic'),
      loadSkin('flynn', 'classic'),
      loadSkin('hank', 'civil'),
      loadSkin('hank', 'classic'),
      loadSkin('gomie', 'classic'),
      loadSkin('jesse', 'classic'),
      loadSkin('jesse', 'chem'),
      loadSkin('badger', 'classic'),
      loadSkin('skinnypete', 'classic'),
      loadSkin('tuco', 'classic'),
    ])
      .catch(() => {})
      .finally(() => {
        for (const sc of SCENE_LIST) {
          loadMap(sc.id).catch(() => {});
        }
        for (const id of CAST_ORDER) {
          for (const skin of CHARACTER_PROFILES[id].skins) {
            loadSkin(id, skin.id).catch(() => {});
          }
        }
      });

    extractBreakingBadProps()
      .then((extracted) => {
        if (active) setPropCanvases(extracted);
      })
      .catch(() => {});

    loadPontiacAztekSprites().catch(() => {});
    loadRespiratorWearables().catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const hasSavedGame = useMemo(
    () =>
      progress.storyPhase !== 'morning_talk_skyler' ||
      progress.hasLunch ||
      progress.cash !== 150 ||
      progress.dirtyCash > 0 ||
      progress.visitedSceneIds.length > 1 ||
      progress.talkedActorIds.length > 0 ||
      progress.sceneId !== 'white_house',
    [progress],
  );

  const handleUpdateProgress = useCallback(
    (updater: (prev: PlayerProgressSave) => PlayerProgressSave) => {
      setProgress((prev) => updater(prev));
    },
    [],
  );

  const handleNewGame = useCallback(() => {
    setProgress(createDefaultPlayerProgress());
    setActiveModal('none');
    setScreenState('INTRO_CUTSCENE');
  }, []);

  const handleContinueGame = useCallback(() => {
    setActiveModal('none');
    themeMusic.fadeOutAndStop(500);
    setScreenState('PLAYING');
  }, []);

  const handleIntroFinish = useCallback(() => {
    setScreenState('PLAYING');
  }, []);

  const handleTriggerSleepRaid = useCallback(() => {
    setActiveModal('none');
    setScreenState('RAID_CUTSCENE');
  }, []);

  const handleTriggerTucoClimax = useCallback(() => {
    setActiveModal('none');
    setScreenState('TUCO_RV_CLIMAX');
  }, []);

  const handleFinishRaid = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      storyPhase: 'find_jesse_friends',
      unlockedSceneIds: POST_RAID_INITIAL_SCENES,
      sceneId: 'albuquerque_hub',
      playerX: 0.145,
      playerY: 0.47,
      playerDir: 'S',
      activeCharId: 'walter',
      activeSkinId: 'teacher',
      visitedSceneIds: prev.visitedSceneIds.includes('albuquerque_hub')
        ? prev.visitedSceneIds
        : [...prev.visitedSceneIds, 'albuquerque_hub'],
    }));
    setScreenState('PLAYING');
  }, []);

  const handleFinishTucoClimax = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      storyPhase: 'pinkman_house_visit',
      unlockedSceneIds: Array.from(
        new Set([...prev.unlockedSceneIds, 'pinkman_house', 'white_house']),
      ),
      sceneId: 'white_house',
      playerX: 0.54,
      playerY: 0.64,
      playerDir: 'S',
      activeCharId: 'walter',
      activeSkinId: prev.equippedHat ? 'heisenberg' : 'teacher',
      inCar: false,
      visitedSceneIds: prev.visitedSceneIds.includes('white_house')
        ? prev.visitedSceneIds
        : [...prev.visitedSceneIds, 'white_house'],
    }));
    setScreenState('PLAYING');
  }, []);

  const handleTeleportScene = useCallback((sceneId: SceneId) => {
    setProgress((prev) => {
      if (!prev.unlockedSceneIds.includes(sceneId)) return prev;
      if (prev.storyPhase === 'jesse_supermarket' && sceneId !== 'supermarket') {
        return prev;
      }
      if (prev.storyPhase === 'cook_first_crystal' && sceneId !== 'rv_interior') {
        return prev;
      }
      const spawnX =
        sceneId === 'white_house'
          ? 0.54
          : sceneId === 'rv_interior'
            ? 0.34
            : 0.5;
      const spawnY =
        sceneId === 'white_house'
          ? 0.64
          : sceneId === 'rv_interior'
            ? 0.65
            : sceneId === 'supermarket'
              ? 0.76
              : sceneId === 'tuco_hq' || sceneId === 'pinkman_house'
                ? 0.74
                : 0.72;
      const safePos = resolveNearestFreePoint(WORLD_SCENES[sceneId], spawnX, spawnY);
      const nextSkinId =
        sceneId === 'superlab' && prev.unlockedChemSuit
          ? 'chem'
          : prev.activeSkinId === 'chem' && sceneId !== 'superlab'
            ? prev.equippedHat
              ? 'heisenberg'
              : 'teacher'
            : prev.activeSkinId;
      const canDriveHere =
        sceneId === 'albuquerque_hub' ||
        sceneId === 'desert_rv' ||
        sceneId === 'junkyard';
      const nextInCar = Boolean(prev.inCar) && canDriveHere;
      return {
        ...prev,
        sceneId,
        activeSkinId: nextSkinId,
        playerX: safePos.x,
        playerY: safePos.y,
        playerDir: sceneId === 'rv_interior' || sceneId === 'supermarket' ? 'N' : 'S',
        inCar: nextInCar,
        carSceneId: nextInCar ? sceneId : prev.carSceneId ?? 'albuquerque_hub',
        carX: nextInCar ? safePos.x : prev.carX,
        carY: nextInCar ? safePos.y : prev.carY,
        carDir: nextInCar ? 'S' : prev.carDir,
        visitedSceneIds: prev.visitedSceneIds.includes(sceneId)
          ? prev.visitedSceneIds
          : [...prev.visitedSceneIds, sceneId],
      };
    });
    setActiveModal('none');
    themeMusic.fadeOutAndStop(450);
    setScreenState('PLAYING');
  }, []);

  const currentSceneName =
    WORLD_SCENES[progress.sceneId]?.name ?? 'Maison des White';

  return (
    <div className="relative flex min-h-screen flex-col bg-[#060B08] text-slate-100 lg:h-screen lg:overflow-hidden">
      {screenState === 'MAIN_MENU' && (
        <MainMenu
          progress={progress}
          hasSavedGame={hasSavedGame}
          spritesByKey={spritesByKey}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onNewGame={handleNewGame}
          onContinueGame={handleContinueGame}
        />
      )}

      {screenState === 'INTRO_CUTSCENE' && (
        <IntroSequence
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onFinish={handleIntroFinish}
        />
      )}

      {screenState === 'RAID_CUTSCENE' && (
        <RaidCinematics
          spritesByKey={spritesByKey}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onFinish={handleFinishRaid}
        />
      )}

      {screenState === 'TUCO_RV_CLIMAX' && (
        <TucoClimaxCinematics
          spritesByKey={spritesByKey}
          propCanvases={propCanvases}
          mapImages={mapImages}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onFinish={handleFinishTucoClimax}
        />
      )}

      {screenState === 'PLAYING' && (
        <main className="flex flex-1 flex-col overflow-hidden">
          <PlayView
            progress={progress}
            onUpdateProgress={handleUpdateProgress}
            spritesByKey={spritesByKey}
            mapImages={mapImages}
            propCanvases={propCanvases}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled((v) => !v)}
            paused={activeModal !== 'none'}
            onOpenPause={() =>
              setActiveModal((m) => (m === 'pause' ? 'none' : 'pause'))
            }
            onOpenMap={() => setActiveModal('quests')}
            onTriggerSleepRaid={handleTriggerSleepRaid}
            onTriggerTucoClimax={handleTriggerTucoClimax}
          />
        </main>
      )}

      {activeModal === 'pause' && screenState === 'PLAYING' && (
        <PauseMenuModal
          currentSceneName={currentSceneName}
          cash={progress.cash}
          unlockedCount={progress.unlockedSceneIds.length}
          showMapButton={
            progress.unlockedSceneIds.length > 1 ||
            progress.storyPhase === 'post_raid_unlocked'
          }
          onResume={() => setActiveModal('none')}
          onOpenQuests={() => setActiveModal('quests')}
          onRestartGame={handleNewGame}
          onBackToMainMenu={() => {
            setActiveModal('none');
            setScreenState('MAIN_MENU');
          }}
        />
      )}

      {activeModal === 'quests' && (
        <QuestsMapModal
          progress={progress}
          onTeleportScene={handleTeleportScene}
          onClose={() => setActiveModal('none')}
        />
      )}
    </div>
  );
}
