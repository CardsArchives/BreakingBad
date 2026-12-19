import React, { useEffect, useMemo, useRef, useState } from 'react';
import { WORLD_SCENES } from '../engine/breakingBadLevel';
import {
  CharacterSpriteSet,
  renderPosedHero256,
} from '../engine/spriteAnimator';
import { PlayerProgressSave } from '../types/gameWorld';
import { getCharacterSkin, getSkinCacheKey } from '../types/hero';
import { themeMusic } from '../utils/musicPlayer';
import { PixelUiIcon } from './PixelIcons';

export const MAIN_MENU_BACKDROP_SRC =
  '/src/assets/images/bb_main_menu_backdrop_1797442100359.jpg';

interface MainMenuProps {
  progress: PlayerProgressSave;
  hasSavedGame: boolean;
  spritesByKey: Record<string, CharacterSpriteSet | undefined>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onNewGame: () => void;
  onContinueGame: () => void;
}

interface MenuItemDef {
  id: 'continue' | 'new' | 'sound';
  label: string;
  detail?: string;
  action: () => void;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  crystal: boolean;
}

const PixelElementTile: React.FC<{
  symbol: string;
  atomicNumber: number;
  mass: string;
}> = ({ symbol, atomicNumber, mass }) => (
  <span
    className="relative inline-flex h-14 w-14 shrink-0 flex-col items-center justify-center border-2 border-[#A7F3D0] bg-gradient-to-b from-[#2A723A] via-[#174A23] to-[#0B2613] sm:h-16 sm:w-16"
    style={{
      boxShadow:
        'inset 2px 2px 0 rgba(167,243,208,0.35), inset -2px -2px 0 rgba(0,0,0,0.6), 4px 4px 0 #020604',
    }}
  >
    <span className="absolute top-1 left-1.5 font-mono text-[9px] leading-none font-bold text-emerald-100 tabular-nums sm:text-[10px]">
      {atomicNumber}
    </span>
    <span className="absolute top-1 right-1 hidden font-mono text-[7px] leading-none text-emerald-200/80 tabular-nums sm:block">
      {mass}
    </span>
    <span className="pixel-text-shadow-sm mt-2.5 font-display text-3xl leading-none font-bold tracking-normal text-white sm:text-4xl">
      {symbol}
    </span>
  </span>
);

export const MainMenu: React.FC<MainMenuProps> = ({
  progress,
  hasSavedGame,
  spritesByKey,
  soundEnabled,
  onToggleSound,
  onNewGame,
  onContinueGame,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const spritesRef = useRef(spritesByKey);
  spritesRef.current = spritesByKey;

  const [selectedIndex, setSelectedIndex] = useState(0);

  const currentSceneName =
    WORLD_SCENES[progress.sceneId]?.name ?? 'Maison des White';

  const menuItems: MenuItemDef[] = useMemo(() => {
    const items: MenuItemDef[] = [];
    if (hasSavedGame) {
      items.push({
        id: 'continue',
        label: 'Continuer',
        detail: currentSceneName,
        action: onContinueGame,
      });
    }
    items.push({
      id: 'new',
      label: 'Nouvelle Partie',
      action: onNewGame,
    });
    items.push({
      id: 'sound',
      label: soundEnabled ? 'Musique : Activée' : 'Musique : Coupée',
      action: onToggleSound,
    });
    return items;
  }, [
    currentSceneName,
    hasSavedGame,
    onContinueGame,
    onNewGame,
    onToggleSound,
    soundEnabled,
  ]);

  useEffect(() => {
    if (selectedIndex >= menuItems.length) {
      setSelectedIndex(0);
    }
  }, [menuItems.length, selectedIndex]);

  useEffect(() => {
    themeMusic.playMenuLoop();
    const unlock = () => themeMusic.resumeIfBlocked();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % menuItems.length);
      } else if (e.key === 'ArrowUp' || e.key === 'z' || e.key === 'Z' || e.key === 'w') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + menuItems.length) % menuItems.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        menuItems[selectedIndex]?.action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuItems, selectedIndex]);

  useEffect(() => {
    const img = new Image();
    img.src = MAIN_MENU_BACKDROP_SRC;
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, []);

  useEffect(() => {
    const particles: DustParticle[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: 0.012 + Math.random() * 0.022,
      vy: -0.008 - Math.random() * 0.012,
      size: i % 4 === 0 ? 3 : 2,
      alpha: 0.25 + Math.random() * 0.5,
      crystal: i % 3 === 0,
    }));

    let raf = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          ctx.clearRect(0, 0, W, H);
          ctx.imageSmoothingEnabled = false;

          const bg = bgImgRef.current;
          if (bg && bg.naturalWidth > 0) {
            const imgAspect = bg.naturalWidth / bg.naturalHeight;
            const canvasAspect = W / H;
            let dw = W;
            let dh = H;
            let dx = 0;
            let dy = 0;
            if (canvasAspect > imgAspect) {
              dw = W;
              dh = W / imgAspect;
              dy = (H - dh) * 0.5;
            } else {
              dh = H;
              dw = H * imgAspect;
              dx = (W - dw) * 0.5;
            }
            ctx.drawImage(bg, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
          } else {
            const grad = ctx.createLinearGradient(0, 0, 0, H);
            grad.addColorStop(0, '#07140D');
            grad.addColorStop(0.65, '#0F251A');
            grad.addColorStop(1, '#3D2212');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, W, H);
          }

          const waltSkin = getCharacterSkin('walter', 'teacher');
          const waltSet = spritesRef.current[getSkinCacheKey('walter', 'teacher')];

          if (waltSet) {
            const sx = Math.round(0.64 * W);
            const sy = Math.round(0.87 * H);
            const scale = 0.86;
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(Math.round(sx - 26 * scale), Math.round(sy - 3), Math.round(52 * scale), 6);

            ctx.translate(sx - 128 * scale, sy - 243 * scale);
            ctx.scale(scale, scale);
            ctx.imageSmoothingEnabled = false;
            renderPosedHero256(ctx, waltSet.SW, waltSkin.sprites.SW, {
              action: 'idle',
              emote: null,
              emoteProgress: 0,
              phase: t * 2.0,
              isMoving: false,
              showCrystalGlow: false,
              accentRgb: waltSkin.accentRgb,
              dir: 'SW',
            });
            ctx.restore();
          }

          for (const pt of particles) {
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            if (pt.x > 1.03) pt.x = -0.02;
            if (pt.y < -0.02) pt.y = 1.02;

            const px = Math.round(pt.x * W);
            const py = Math.round(pt.y * H);
            const flicker = 0.55 + 0.45 * Math.sin(t * 3.4 + pt.x * 20);
            ctx.fillStyle = pt.crystal
              ? `rgba(56, 189, 248, ${(pt.alpha * flicker).toFixed(2)})`
              : `rgba(251, 191, 36, ${(pt.alpha * 0.6 * flicker).toFixed(2)})`;
            ctx.fillRect(px, py, pt.size, pt.size);
          }
        }
      }
      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#060B08] select-none"
      onPointerDown={() => themeMusic.resumeIfBlocked()}
    >
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="absolute inset-0 h-full w-full object-cover pixelated"
      />

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040906]/90 via-[#040906]/58 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#040906]/85 to-transparent"
        aria-hidden="true"
      />

      <div className="absolute top-5 right-6 z-20">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Couper la musique' : 'Activer la musique'}
          className="pixel-btn flex min-h-[42px] items-center gap-2 px-3.5 py-2 font-mono text-xs text-emerald-100 whitespace-nowrap"
        >
          <PixelUiIcon name={soundEnabled ? 'soundOn' : 'soundOff'} size={16} />
          <span>{soundEnabled ? 'AUDIO ON' : 'AUDIO OFF'}</span>
        </button>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-center px-6 py-10 sm:px-12">
        <div className="max-w-lg space-y-8">
          <h1 className="flex flex-col gap-1.5 select-none">
            <span className="flex items-end gap-1">
              <PixelElementTile symbol="Br" atomicNumber={35} mass="79.9" />
              <span className="pixel-text-shadow pb-0.5 font-display text-5xl leading-none font-bold tracking-tight text-white sm:text-6xl">
                eaking
              </span>
            </span>
            <span className="flex items-end gap-1 pl-12 sm:pl-16">
              <PixelElementTile symbol="Ba" atomicNumber={56} mass="137.3" />
              <span className="pixel-text-shadow pb-0.5 font-display text-5xl leading-none font-bold tracking-tight text-white sm:text-6xl">
                d
              </span>
            </span>
          </h1>

          <nav
            className="pixel-box flex w-full max-w-sm flex-col gap-2 p-3"
            aria-label="Menu principal"
          >
            {menuItems.map((item, index) => {
              const active = index === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(index)}
                  onClick={item.action}
                  className={`flex min-h-[46px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left ${
                    active ? 'pixel-btn-active text-white' : 'pixel-btn text-slate-300'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`font-mono text-xs leading-none ${
                        active ? 'text-emerald-300 opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    >
                      ▶
                    </span>
                    <div className="min-w-0">
                      <div className="pixel-text-shadow-sm font-display text-base leading-tight font-bold tracking-wide whitespace-nowrap">
                        {item.label}
                      </div>
                      {item.detail && (
                        <div className="truncate text-xs text-emerald-200/75">
                          {item.detail}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          <p className="pixel-text-shadow-sm font-mono text-[11px] text-slate-300/85">
            Flèches / ZQSD : choisir · Entrée : valider
          </p>
        </div>
      </div>
    </div>
  );
};
