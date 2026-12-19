import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getStoryObjective,
  SCENE_LIST,
  WORLD_SCENES,
} from '../engine/breakingBadLevel';
import { PlayerProgressSave, SceneId } from '../types/gameWorld';
import { PixelUiIcon } from './PixelIcons';

export const PauseMenuModal: React.FC<{
  currentSceneName: string;
  cash: number;
  dirtyCash?: number;
  unlockedCount: number;
  showMapButton: boolean;
  onResume: () => void;
  onOpenQuests: () => void;
  onRestartGame: () => void;
  onBackToMainMenu: () => void;
}> = ({
  currentSceneName,
  cash,
  dirtyCash = 0,
  unlockedCount,
  showMapButton,
  onResume,
  onOpenQuests,
  onRestartGame,
  onBackToMainMenu,
}) => (
  <div
    className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    role="dialog"
    aria-modal="true"
    aria-label="Menu Pause"
  >
    <div className="pixel-box w-full max-w-sm p-6">
      <div className="flex items-start justify-between gap-4 border-b-2 border-[#23472E] pb-4">
        <div>
          <h2 className="pixel-text-shadow-sm font-display text-2xl font-bold text-white">
            Pause
          </h2>
          <p className="mt-1 font-mono text-[11px] text-emerald-200/80 tabular-nums">
            {currentSceneName}
            {cash > 0 ? ` · $${cash.toLocaleString('fr-FR')}` : ''}
            {dirtyCash > 0 ? ` (Sale $${dirtyCash.toLocaleString('fr-FR')})` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onResume}
          aria-label="Reprendre"
          className="pixel-btn flex h-9 w-9 items-center justify-center text-slate-300 hover:text-white"
        >
          <PixelUiIcon name="close" size={14} />
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="pixel-btn-active min-h-[42px] w-full px-4 py-2 text-sm font-bold text-white"
        >
          Reprendre la partie
        </button>

        {showMapButton && (
          <button
            type="button"
            onClick={onOpenQuests}
            className="pixel-btn flex min-h-[42px] w-full items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-100"
          >
            <PixelUiIcon name="map" size={15} />
            <span>
              Carte d’Albuquerque ({unlockedCount}/{SCENE_LIST.length})
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onRestartGame}
          className="pixel-btn flex min-h-[42px] w-full items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-100"
        >
          <PixelUiIcon name="spark" size={14} />
          <span>Recommencer l’histoire</span>
        </button>

        <button
          type="button"
          onClick={onBackToMainMenu}
          className="pixel-btn mt-1 min-h-[42px] w-full border-rose-500/60 bg-rose-950/60 px-4 py-2 text-sm font-medium text-rose-200 hover:border-rose-400"
        >
          Menu Principal
        </button>
      </div>
    </div>
  </div>
);

const MAP_W = 480;
const MAP_H = 270;

export const QuestsMapModal: React.FC<{
  progress: PlayerProgressSave;
  onTeleportScene: (sceneId: SceneId) => void;
  onClose: () => void;
}> = ({ progress, onTeleportScene, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedSceneId, setSelectedSceneId] = useState<SceneId>(
    progress.sceneId,
  );
  const currentObjective = getStoryObjective(progress);

  const unlockedScenes = useMemo(
    () => SCENE_LIST.filter((s) => progress.unlockedSceneIds.includes(s.id)),
    [progress.unlockedSceneIds],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'm') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // 16-bit Pixel Topographic Albuquerque & New Mexico Map with Fog-of-War
  useEffect(() => {
    let raf = 0;

    const renderMap = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t = now / 1000;
          ctx.imageSmoothingEnabled = false;

          // 1. Desert strata background
          ctx.fillStyle = '#4B3219';
          ctx.fillRect(0, 0, MAP_W, MAP_H);

          // Stepped topographic contours
          ctx.fillStyle = '#5D4021';
          ctx.fillRect(28, 18, 424, 234);
          ctx.fillStyle = '#704E2A';
          ctx.fillRect(68, 36, 330, 194);
          ctx.fillStyle = '#7D5832';
          ctx.fillRect(140, 58, 185, 130);

          // Sandia Mountain range (north-east ridge)
          const peaks = [
            { x: 356, y: 42, w: 46, h: 24 },
            { x: 394, y: 50, w: 54, h: 28 },
            { x: 374, y: 66, w: 62, h: 22 },
          ];
          for (const pk of peaks) {
            ctx.fillStyle = '#6D2E1E';
            ctx.fillRect(pk.x, pk.y, pk.w, pk.h);
            ctx.fillStyle = '#8F4329';
            ctx.fillRect(pk.x + 6, pk.y - 6, pk.w - 14, 10);
            ctx.fillStyle = '#A85838';
            ctx.fillRect(pk.x + 12, pk.y - 9, Math.max(8, pk.w - 28), 5);
          }

          // Rio Grande river ribbon on the west side
          ctx.fillStyle = '#0F4C5C';
          for (let ry = 0; ry < MAP_H; ry += 6) {
            const rx = Math.round(52 + Math.sin(ry * 0.045) * 10);
            ctx.fillRect(rx, ry, 10, 6);
          }
          ctx.fillStyle = '#1D7088';
          for (let ry = 0; ry < MAP_H; ry += 6) {
            const rx = Math.round(55 + Math.sin(ry * 0.045) * 10);
            ctx.fillRect(rx, ry, 4, 6);
          }

          // Albuquerque City Grid around central hub
          ctx.fillStyle = '#334155';
          ctx.fillRect(132, 68, 166, 98);
          ctx.fillStyle = '#1E293B';
          for (let gx = 138; gx < 294; gx += 16) {
            ctx.fillRect(gx, 72, 2, 90);
          }
          for (let gy = 74; gy < 164; gy += 16) {
            ctx.fillRect(136, gy, 158, 2);
          }

          // I-40 East-West & I-25 North-South Pixel Highways
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(0, 106, MAP_W, 8);
          ctx.fillRect(212, 0, 8, MAP_H);
          ctx.fillStyle = '#FBBF24';
          for (let hx = 4; hx < MAP_W; hx += 14) {
            ctx.fillRect(hx, 109, 6, 2);
          }
          for (let hy = 4; hy < MAP_H; hy += 14) {
            ctx.fillRect(215, hy, 2, 6);
          }

          // Pixel compass rose (top-left)
          ctx.fillStyle = '#060B08';
          ctx.fillRect(10, 10, 32, 32);
          ctx.strokeStyle = '#2D5E3C';
          ctx.lineWidth = 1;
          ctx.strokeRect(10.5, 10.5, 31, 31);
          ctx.fillStyle = '#6EE7B7';
          ctx.font = '700 10px "Pixelify Sans", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('N', 26, 23);
          ctx.fillStyle = '#94A3B8';
          ctx.fillText('NM', 26, 35);

          // Connecting pixel paths from hub to discovered locations
          const hubPos = WORLD_SCENES.albuquerque_hub.mapPos;
          const hx = Math.round(hubPos.x * MAP_W);
          const hy = Math.round(hubPos.y * MAP_H);
          ctx.fillStyle = '#6EE7B7';
          for (const sc of unlockedScenes) {
            if (sc.id === 'albuquerque_hub') continue;
            const sx = Math.round(sc.mapPos.x * MAP_W);
            const sy = Math.round(sc.mapPos.y * MAP_H);
            const steps = 16;
            for (let i = 1; i < steps; i += 2) {
              const px = Math.round(hx + ((sx - hx) * i) / steps);
              const py = Math.round(hy + ((sy - hy) * i) / steps);
              ctx.fillRect(px - 1, py - 1, 2, 2);
            }
          }

          // Fog-of-war clouds covering undiscovered regions (zero spoilers!)
          for (const sc of SCENE_LIST) {
            const isUnlocked = progress.unlockedSceneIds.includes(sc.id);
            const px = Math.round(sc.mapPos.x * MAP_W);
            const py = Math.round(sc.mapPos.y * MAP_H);

            if (!isUnlocked) {
              const drift = Math.round(Math.sin(t * 1.4 + px * 0.05) * 2);
              ctx.fillStyle = 'rgba(6, 11, 8, 0.88)';
              ctx.fillRect(px - 18 + drift, py - 11, 36, 22);
              ctx.fillStyle = '#18281E';
              ctx.fillRect(px - 16 + drift, py - 9, 32, 18);
              ctx.strokeStyle = '#2D4B38';
              ctx.lineWidth = 1;
              ctx.strokeRect(px - 16 + drift + 0.5, py - 9 + 0.5, 31, 17);
              ctx.fillStyle = '#64748B';
              ctx.font = '700 12px "Pixelify Sans", monospace';
              ctx.textAlign = 'center';
              ctx.fillText('?', px + drift, py + 4);
              continue;
            }

            const isCurrent = progress.sceneId === sc.id;
            const isSelected = selectedSceneId === sc.id;

            // Square pixel-art landmark marker
            const sz = isCurrent || isSelected ? 14 : 10;
            ctx.fillStyle = '#020604';
            ctx.fillRect(
              px - Math.floor(sz / 2) + 2,
              py - Math.floor(sz / 2) + 2,
              sz,
              sz,
            );
            ctx.fillStyle = isCurrent
              ? '#FBBF24'
              : isSelected
                ? '#34D399'
                : sc.accentColor;
            ctx.fillRect(px - Math.floor(sz / 2), py - Math.floor(sz / 2), sz, sz);
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = isCurrent || isSelected ? 2 : 1;
            ctx.strokeRect(
              px - Math.floor(sz / 2) + 0.5,
              py - Math.floor(sz / 2) + 0.5,
              sz - 1,
              sz - 1,
            );

            // Label plate
            const shortName = sc.name.length > 18 ? `${sc.name.slice(0, 17)}.` : sc.name;
            ctx.font = '700 10px "Pixelify Sans", monospace';
            const tw = Math.ceil(ctx.measureText(shortName).width) + 8;
            const lx = Math.max(4, Math.min(MAP_W - tw - 4, px - Math.floor(tw / 2)));
            const ly = py > 34 ? py - 23 : py + 12;
            ctx.fillStyle = 'rgba(6, 11, 8, 0.92)';
            ctx.fillRect(lx, ly, tw, 13);
            ctx.strokeStyle = isCurrent ? '#FBBF24' : '#2D5E3C';
            ctx.lineWidth = 1;
            ctx.strokeRect(lx + 0.5, ly + 0.5, tw - 1, 12);
            ctx.fillStyle = isCurrent ? '#FEF08A' : '#E2E8F0';
            ctx.textAlign = 'left';
            ctx.fillText(shortName, lx + 4, ly + 10);
          }
        }
      }
      raf = window.requestAnimationFrame(renderMap);
    };

    raf = window.requestAnimationFrame(renderMap);
    return () => window.cancelAnimationFrame(raf);
  }, [progress.sceneId, progress.unlockedSceneIds, selectedSceneId, unlockedScenes]);

  const handleMapClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    let closest: SceneId | null = null;
    let bestDist = 0.08;
    for (const sc of unlockedScenes) {
      const d = Math.hypot(sc.mapPos.x - nx, sc.mapPos.y - ny);
      if (d < bestDist) {
        bestDist = d;
        closest = sc.id;
      }
    }
    if (closest) {
      setSelectedSceneId(closest);
    }
  };

  const selectedScene =
    WORLD_SCENES[selectedSceneId] ?? WORLD_SCENES[progress.sceneId];
  const lockedStoryPhases = [
    'morning_talk_skyler',
    'morning_fridge',
    'teach_class',
    'evening_talk_skyler',
    'talk_hank_backyard',
    'family_dinner',
    'go_to_sleep',
    'jesse_supermarket',
    'cook_first_crystal',
  ];
  const canFastTravel =
    progress.unlockedSceneIds.includes(selectedScene.id) &&
    selectedScene.id !== progress.sceneId &&
    !lockedStoryPhases.includes(progress.storyPhase) &&
    !(selectedScene.id === 'rv_interior' && progress.storyPhase === 'pinkman_house_visit');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Carte d'Albuquerque"
    >
      <div className="pixel-box flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#23472E] px-6 py-4">
          <div className="flex items-center gap-3">
            <PixelUiIcon name="map" size={22} />
            <div>
              <h2 className="pixel-text-shadow-sm font-display text-xl font-bold text-white">
                Carte d’Albuquerque · Nouveau-Mexique
              </h2>
              <p className="font-mono text-[11px] text-emerald-200/80 tabular-nums">
                Secteurs découverts : {unlockedScenes.length}/{SCENE_LIST.length}
                {progress.cash > 0
                  ? ` · Propre $${progress.cash.toLocaleString('fr-FR')}`
                  : ''}
                {progress.dirtyCash > 0
                  ? ` · Sale $${progress.dirtyCash.toLocaleString('fr-FR')}`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn flex min-h-[38px] items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs text-slate-200 hover:text-white"
          >
            <PixelUiIcon name="close" size={14} />
            <span>Fermer [M]</span>
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {/* Active Objective Bar */}
          <div className="border-2 border-amber-400/35 bg-[#0D1A12] px-4 py-2.5">
            <div className="font-mono text-[11px] font-bold text-amber-300">
              OBJECTIF · {currentObjective.title}
            </div>
            <p className="mt-0.5 text-xs text-slate-100">{currentObjective.hint}</p>
          </div>

          {/* 16-bit Topographic Canvas */}
          <div className="border-2 border-[#2D5E3C] bg-[#060B08] p-1">
            <canvas
              ref={canvasRef}
              width={MAP_W}
              height={MAP_H}
              onPointerDown={handleMapClick}
              className="aspect-video w-full cursor-pointer pixelated"
            />
          </div>

          {/* Discovered Destinations Strip + Selected Card */}
          <div className="grid gap-3 md:grid-cols-[1fr_280px]">
            <div className="flex flex-wrap content-start gap-2">
              {SCENE_LIST.map((sc) => {
                const unlocked = progress.unlockedSceneIds.includes(sc.id);
                const isHere = progress.sceneId === sc.id;
                const isPicked = selectedSceneId === sc.id;
                if (!unlocked) {
                  return (
                    <span
                      key={sc.id}
                      className="inline-flex items-center gap-1.5 border border-white/10 bg-[#080E0A] px-2.5 py-1.5 font-mono text-[11px] text-slate-500"
                    >
                      <PixelUiIcon name="lock" size={12} />
                      <span>Secteur inconnu</span>
                    </span>
                  );
                }
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedSceneId(sc.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${
                      isPicked
                        ? 'pixel-btn-active text-white'
                        : 'pixel-btn text-slate-200 hover:text-white'
                    }`}
                  >
                    <PixelUiIcon
                      name={isHere ? 'spark' : 'map'}
                      size={13}
                    />
                    <span>{sc.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="border-2 border-[#23472E] bg-[#08110B] p-3.5">
              <div className="text-xs font-semibold text-white">
                {selectedScene.name}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {selectedScene.subtitle}
              </div>
              <button
                type="button"
                disabled={!canFastTravel}
                onClick={() => canFastTravel && onTeleportScene(selectedScene.id)}
                className={`mt-3 w-full px-3 py-2 font-mono text-xs font-bold ${
                  canFastTravel
                    ? 'pixel-btn-active text-white'
                    : 'cursor-not-allowed border-2 border-white/10 bg-black/30 text-slate-500'
                }`}
              >
                {selectedScene.id === progress.sceneId
                  ? 'Position actuelle'
                  : canFastTravel
                    ? 'Voyager vers ce lieu'
                    : 'Trajet verrouillé ici'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
