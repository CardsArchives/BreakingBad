import React, { useEffect, useRef, useState } from 'react';
import {
  CharacterSpriteSet,
  renderPosedHero256,
} from '../engine/spriteAnimator';
import {
  Direction8,
  getCharacterSkin,
  getSkinCacheKey,
  HeroAction,
  HeroCharacterId,
} from '../types/hero';
import { soundFx } from '../utils/soundFx';
import { PixelUiIcon } from './PixelIcons';

const RV_INT_SRC = '/src/assets/images/bb_rv_interior_v2_1797600922757.jpg';
const DESERT_RV_SRC = '/src/assets/images/map_desert_rv_1797354218914.jpg';

const PW = 640;
const PH = 360;
const TOP_BAR_H = 26;
const BOT_BAR_H = 44;
const DURATION_SEC = 13.5;

interface TucoClimaxCinematicsProps {
  spritesByKey: Record<string, CharacterSpriteSet | undefined>;
  propCanvases: Record<string, HTMLCanvasElement>;
  mapImages: Record<string, HTMLImageElement>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onFinish: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const TucoClimaxCinematics: React.FC<TucoClimaxCinematicsProps> = ({
  spritesByKey,
  propCanvases,
  mapImages,
  soundEnabled,
  onToggleSound,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spritesRef = useRef(spritesByKey);
  spritesRef.current = spritesByKey;
  const propsRef = useRef(propCanvases);
  propsRef.current = propCanvases;
  const mapsRef = useRef(mapImages);
  mapsRef.current = mapImages;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const finishedRef = useRef(false);

  const [elapsedSec, setElapsedSec] = useState(0);

  const triggerFinish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerFinish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let rafId = 0;
    const startTs = performance.now();
    let gasCuePlayed = false;
    let crashCuePlayed = false;

    const rvFallback = new Image();
    rvFallback.src = RV_INT_SRC;
    const desertFallback = new Image();
    desertFallback.src = DESERT_RV_SRC;

    const drawSprite = (
      ctx: CanvasRenderingContext2D,
      charId: HeroCharacterId,
      skinId: string,
      nx: number,
      ny: number,
      scale: number,
      dir: Direction8,
      action: HeroAction,
      phase: number,
      isMoving: boolean,
      options: {
        alpha?: number;
        wearMask?: boolean;
        wearHat?: boolean;
        knockedDown?: boolean;
      } = {},
    ) => {
      const skin = getCharacterSkin(charId, skinId);
      const set = spritesRef.current[getSkinCacheKey(charId, skin.id)];
      const sx = Math.round(nx * PW);
      const sy = Math.round(ny * PH);

      ctx.save();
      if (options.alpha !== undefined) ctx.globalAlpha = options.alpha;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.fillRect(Math.round(sx - 20 * scale), Math.round(sy - 3), Math.round(40 * scale), 6);

      ctx.translate(sx, sy);
      if (options.knockedDown) {
        ctx.rotate(-Math.PI / 2.2);
      }
      if (set) {
        ctx.translate(Math.round(-128 * scale), Math.round(-243 * scale));
        ctx.scale(scale, scale);
        ctx.imageSmoothingEnabled = false;
        renderPosedHero256(ctx, set[dir], skin.sprites[dir], {
          action,
          emote: null,
          emoteProgress: 0,
          phase,
          isMoving,
          showCrystalGlow: false,
          accentRgb: skin.accentRgb,
          dir,
          wearMask: options.wearMask,
          wearHat: options.wearHat,
        });
      } else {
        ctx.fillStyle = skin.accentHex;
        ctx.fillRect(Math.round(-12 * scale), Math.round(-68 * scale), 24 * scale, 68 * scale);
      }
      ctx.restore();
    };

    const drawCaption = (
      ctx: CanvasRenderingContext2D,
      speaker: string | null,
      text: string,
    ) => {
      ctx.save();
      ctx.textAlign = 'center';
      const baseY = PH - BOT_BAR_H;
      if (speaker) {
        ctx.font = '700 11px "Pixelify Sans", monospace';
        ctx.fillStyle = '#FBBF24';
        ctx.fillText(speaker, PW / 2, baseY + 15);
        ctx.font = '600 13px "Pixelify Sans", sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(text, PW / 2, baseY + 33);
      } else {
        ctx.font = '600 13px "Pixelify Sans", sans-serif';
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText(text, PW / 2, baseY + 26);
      }
      ctx.restore();
    };

    const render = (now: number) => {
      const t = (now - startTs) / 1000;
      setElapsedSec(t);

      if (t >= 2.8 && !gasCuePlayed) {
        gasCuePlayed = true;
        soundFx.playCrystalSurge();
      }
      if (t >= 6.8 && !crashCuePlayed) {
        crashCuePlayed = true;
        soundFx.playHit();
      }
      if (t >= DURATION_SEC) {
        triggerFinish();
        return;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, PW, PH);

          if (t < 6.8) {
            // PART 1: RV Interior Night Kidnapping + Phosphine Gas Reaction!
            const rvBg = mapsRef.current['rv_interior'] ?? rvFallback;
            if (rvBg && rvBg.naturalWidth > 0) {
              ctx.drawImage(rvBg, 0, 0, PW, PH);
            } else {
              ctx.fillStyle = '#171C19';
              ctx.fillRect(0, 0, PW, PH);
            }
            ctx.fillStyle = 'rgba(8, 14, 24, 0.42)';
            ctx.fillRect(0, 0, PW, PH);

            const maskPutOn = t >= 1.8;
            const gasProgress = t >= 2.8 ? clamp01((t - 2.8) / 2.2) : 0;
            const tucoDown = t >= 4.9;

            // Walter & Jesse wearing 3M respirator masks at workbench
            drawSprite(ctx, 'walter', 'teacher', 0.44, 0.64, 0.48, 'W', 'idle', t * 3, false, {
              wearMask: maskPutOn,
              wearHat: true,
            });
            drawSprite(ctx, 'jesse', 'classic', 0.56, 0.62, 0.46, 'W', 'idle', t * 3 + 1, false, {
              wearMask: maskPutOn,
            });

            // Tuco Salamanca without mask collapses from phosphine
            drawSprite(
              ctx,
              'tuco',
              'classic',
              0.30,
              tucoDown ? 0.67 : 0.63,
              0.48,
              'E',
              'idle',
              tucoDown ? 0 : t * 5,
              false,
              {
                knockedDown: tucoDown,
              },
            );

            // Phosphine Flask item sprite pulsing on workbench
            const phosSpr = propsRef.current['item-phosphine'];
            if (phosSpr) {
              ctx.drawImage(phosSpr, Math.round(PW * 0.465), Math.round(PH * 0.43), 24, 24);
            }

            // Dense 16-bit toxic green phosphine gas clouds filling the RV!
            if (gasProgress > 0) {
              const cloudCount = Math.floor(gasProgress * 34);
              for (let c = 0; c < cloudCount; c++) {
                const seedX = ((c * 97) % 100) / 100;
                const seedY = ((c * 53) % 100) / 100;
                const gx = Math.round(PW * (0.20 + seedX * 0.58 + Math.sin(t * 2 + c) * 0.03));
                const gy = Math.round(PH * (0.26 + seedY * 0.42 - gasProgress * 0.04));
                const gw = 24 + (c % 3) * 14;
                const gh = 16 + (c % 2) * 10;
                ctx.fillStyle =
                  c % 2 === 0
                    ? `rgba(132, 204, 22, ${(0.22 * gasProgress).toFixed(2)})`
                    : `rgba(52, 211, 153, ${(0.20 * gasProgress).toFixed(2)})`;
                ctx.fillRect(gx, gy, gw, gh);
              }
            }
          } else {
            // PART 2: Desert RV Crashes and Burns in flames with Tuco trapped!
            const desBg = mapsRef.current['desert_rv'] ?? desertFallback;
            const shakeX = t < 7.8 ? Math.round(Math.sin(t * 60) * 6) : 0;
            const shakeY = t < 7.8 ? Math.round(Math.cos(t * 50) * 4) : 0;

            ctx.save();
            ctx.translate(shakeX, shakeY);
            if (desBg && desBg.naturalWidth > 0) {
              ctx.drawImage(desBg, 0, 0, PW, PH);
            } else {
              ctx.fillStyle = '#1E1510';
              ctx.fillRect(0, 0, PW, PH);
            }
            ctx.fillStyle = 'rgba(7, 11, 24, 0.52)';
            ctx.fillRect(0, 0, PW, PH);

            // Roaring 16-bit pixel flames and rising black smoke engulfing the Fleetwood Bounder RV!
            const fireT = clamp01((t - 6.8) / 1.0);
            const flameBaseX = Math.round(PW * 0.14);
            const flameBaseY = Math.round(PH * 0.34);

            // Heavy black smoke plumes rising into night sky
            for (let s = 0; s < 14; s++) {
              const rise = ((t * 28 + s * 19) % 120);
              const sx = flameBaseX + 20 + ((s * 27) % 130) + Math.round(Math.sin(t * 2 + s) * 8);
              const sy = flameBaseY - 10 - rise;
              const sw = 18 + (s % 4) * 6;
              ctx.fillStyle = `rgba(15, 23, 42, ${(0.55 * fireT).toFixed(2)})`;
              ctx.fillRect(sx, sy, sw, Math.round(sw * 0.7));
            }

            // Jagged animated pixel fire tongues over RV roof & door
            for (let f = 0; f < 18; f++) {
              const fx = flameBaseX + ((f * 13) % 148);
              const fh = Math.round((20 + ((f * 17) % 28) + Math.sin(t * 16 + f) * 8) * fireT);
              const fy = flameBaseY - fh + 14;
              ctx.fillStyle = '#DC2626';
              ctx.fillRect(fx, fy, 12, fh);
              ctx.fillStyle = '#F97316';
              ctx.fillRect(fx + 2, fy + 4, 8, Math.max(4, fh - 6));
              ctx.fillStyle = '#FACC15';
              ctx.fillRect(fx + 4, fy + Math.round(fh * 0.4), 4, Math.max(3, Math.round(fh * 0.45)));
            }

            // Walter & Jesse escaping away to the right into the night
            const runP = clamp01((t - 7.3) / 4.2);
            drawSprite(
              ctx,
              'walter',
              'teacher',
              0.42 + runP * 0.28,
              0.55 + runP * 0.08,
              0.25,
              'SE',
              runP < 0.9 ? 'run' : 'idle',
              t * 11,
              runP < 0.9,
              { wearHat: true },
            );
            drawSprite(
              ctx,
              'jesse',
              'classic',
              0.47 + runP * 0.30,
              0.58 + runP * 0.06,
              0.24,
              'SE',
              runP < 0.9 ? 'run' : 'idle',
              t * 11 + 1.4,
              runP < 0.9,
            );

            ctx.restore();

            // Orange fire light bounce across desert ground
            ctx.fillStyle = `rgba(249, 115, 22, ${(0.12 + Math.sin(t * 18) * 0.04).toFixed(2)})`;
            ctx.fillRect(0, 0, PW, PH);
          }

          // Cinema letterbox bars
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, PW, TOP_BAR_H);
          ctx.fillRect(0, PH - BOT_BAR_H, PW, BOT_BAR_H);

          if (t < 2.6) {
            drawCaption(
              ctx,
              'TUCO SALAMANCA',
              '« Cuisinez encore pour moi... sinon vous finissez dans ce désert ! »',
            );
          } else if (t < 4.8) {
            drawCaption(
              ctx,
              'WALTER & JESSE',
              'Walter verse le phosphore rouge et l’eau — les masques 3M les protègent du gaz !',
            );
          } else if (t < 6.8) {
            drawCaption(
              ctx,
              null,
              'Asphyxié par le gaz phosphine, Tuco s’effondre... Le van hors de contrôle fonce !',
            );
          } else if (t < 11.2) {
            drawCaption(
              ctx,
              null,
              'CRASH !! Le vieux camping-car prend feu dans le désert avec Tuco piégé à bord !',
            );
          } else {
            const fade = clamp01((t - 11.2) / 1.8);
            ctx.fillStyle = `rgba(4, 8, 6, ${fade.toFixed(2)})`;
            ctx.fillRect(0, 0, PW, PH);
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.textAlign = 'center';
            ctx.font = '700 18px "Pixelify Sans", monospace';
            ctx.fillStyle = '#34D399';
            ctx.fillText('TUCO NEUTRALISÉ · CHACUN RENTRE CHEZ SOI', PW / 2, PH / 2 - 8);
            ctx.font = '600 13px "Pixelify Sans", sans-serif';
            ctx.fillStyle = '#E2E8F0';
            ctx.fillText(
              'Jesse retourne chez ses parents — va lui rendre visite sur l’avenue.',
              PW / 2,
              PH / 2 + 18,
            );
            ctx.restore();
          }

          if (t < 0.7) {
            ctx.fillStyle = `rgba(0, 0, 0, ${(1 - t / 0.7).toFixed(2)})`;
            ctx.fillRect(0, 0, PW, PH);
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const progressPct = Math.min(100, (elapsedSec / DURATION_SEC) * 100);

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-black select-none">
      <canvas
        ref={canvasRef}
        width={PW}
        height={PH}
        className="h-full max-h-screen w-full max-w-[177.78vh] object-contain pixelated"
      />

      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          className="pixel-btn flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 font-mono text-xs text-slate-200"
        >
          <PixelUiIcon name={soundEnabled ? 'soundOn' : 'soundOff'} size={16} />
        </button>

        <button
          type="button"
          onClick={triggerFinish}
          className="pixel-btn-active flex min-h-[38px] items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs font-bold text-white"
        >
          <PixelUiIcon name="right" size={14} />
          <span>Passer [Échap]</span>
        </button>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-slate-900">
        <div
          className="h-full bg-emerald-400 transition-[width] duration-100"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
