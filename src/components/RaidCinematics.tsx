import React, { useEffect, useRef, useState } from 'react';
import { loadImgElement } from '../engine/propSheet';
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

export const RAID_SUV_SCENE_SRC =
  '/src/assets/images/bb_raid_suv_scene_1797447597818.jpg';

const PW = 640;
const PH = 360;
const TOP_BAR_H = 26;
const BOT_BAR_H = 42;
const DURATION_SEC = 16.0;

interface RaidCinematicsProps {
  spritesByKey: Record<string, CharacterSpriteSet | undefined>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onFinish: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const RaidCinematics: React.FC<RaidCinematicsProps> = ({
  spritesByKey,
  soundEnabled,
  onToggleSound,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const spritesRef = useRef(spritesByKey);
  spritesRef.current = spritesByKey;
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
    let active = true;
    loadImgElement(RAID_SUV_SCENE_SRC)
      .then((img) => {
        if (active) bgRef.current = img;
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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
    let jesseCuePlayed = false;
    let doorCuePlayed = false;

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
      alpha = 1,
      shadow = true,
      filterCss?: string,
    ) => {
      const skin = getCharacterSkin(charId, skinId);
      const set = spritesRef.current[getSkinCacheKey(charId, skin.id)];
      const sx = Math.round(nx * PW);
      const sy = Math.round(ny * PH);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (shadow) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 1, 24 * scale, 8 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (set) {
        ctx.translate(Math.round(sx - 128 * scale), Math.round(sy - 243 * scale));
        ctx.scale(scale, scale);
        ctx.imageSmoothingEnabled = false;
        if (filterCss) ctx.filter = filterCss;
        renderPosedHero256(ctx, set[dir], skin.sprites[dir], {
          action,
          emote: null,
          emoteProgress: 0,
          phase,
          isMoving,
          showCrystalGlow: false,
          accentRgb: skin.accentRgb,
        });
      } else {
        ctx.fillStyle = skin.accentHex;
        ctx.fillRect(
          Math.round(sx - 12 * scale),
          Math.round(sy - 72 * scale),
          24 * scale,
          72 * scale,
        );
      }
      ctx.restore();
    };

    const drawCinemaCaption = (
      ctx: CanvasRenderingContext2D,
      speaker: string | null,
      text: string,
      alpha: number,
    ) => {
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      const baseY = PH - BOT_BAR_H;
      if (speaker) {
        ctx.font = '700 11px "Pixelify Sans", monospace';
        ctx.fillStyle = '#FBBF24';
        ctx.fillText(speaker, PW / 2, baseY + 15);
        ctx.font = '700 14px "Pixelify Sans", sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(text, PW / 2, baseY + 32);
      } else {
        ctx.font = '700 14px "Pixelify Sans", sans-serif';
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText(text, PW / 2, baseY + 25);
      }
      ctx.restore();
    };

    const drawLightGlow = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      radius: number,
      rgb: string,
      alpha: number,
    ) => {
      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, radius);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(2)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const t = (now - startTs) / 1000;
      setElapsedSec(t);

      if (t >= 3.2 && !doorCuePlayed) {
        doorCuePlayed = true;
        soundFx.playCrystalSurge();
      }
      if (t >= 8.2 && !jesseCuePlayed) {
        jesseCuePlayed = true;
        soundFx.playHatTip();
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

          const bg = bgRef.current;
          if (bg && bg.naturalWidth > 0) {
            ctx.drawImage(bg, 0, 0, PW, PH);
          } else {
            ctx.fillStyle = '#0B1320';
            ctx.fillRect(0, 0, PW, PH);
          }

          // Subtle soft radial flashes strictly on the two distant patrol cars
          const flashA = Math.sin(t * 14) > 0;
          drawLightGlow(
            ctx,
            PW * 0.825,
            PH * 0.535,
            24,
            flashA ? '239, 68, 68' : '56, 189, 248',
            0.34,
          );
          drawLightGlow(
            ctx,
            PW * 0.895,
            PH * 0.545,
            28,
            flashA ? '56, 189, 248' : '239, 68, 68',
            0.38,
          );

          // 1. Hank (DEA vest) & Gomie walking up to breach the front door (0.5s - 4.7s)
          if (t < 4.7) {
            const p = clamp01((t - 0.5) / 3.6);
            const hankX = 0.44 + p * 0.14;
            const hankY = 0.72 - p * 0.10;
            const gomieX = 0.52 + p * 0.08;
            const gomieY = 0.75 - p * 0.12;
            const alpha = t > 4.0 ? 1 - clamp01((t - 4.0) / 0.7) : 1;

            drawSprite(
              ctx,
              'hank',
              'classic',
              hankX,
              hankY,
              0.24,
              'NE',
              p < 1 ? 'walk' : 'idle',
              t * 9,
              p < 1,
              alpha,
            );
            drawSprite(
              ctx,
              'gomie',
              'classic',
              gomieX,
              gomieY,
              0.23,
              'NW',
              p < 1 ? 'walk' : 'idle',
              t * 9 + 1.2,
              p < 1,
              alpha,
            );
          }

          // 2. Jesse escaping out the 2nd-story window across the street!
          if (t >= 5.2 && t < 13.8) {
            let jx = 0.555;
            let jy = 0.36;
            let jDir: Direction8 = 'S';
            let jAction: HeroAction = 'idle';
            let jMove = false;
            let jAlpha = 1;

            if (t < 6.4) {
              const p = clamp01((t - 5.2) / 1.2);
              jx = 0.555 + p * 0.05;
              jy = 0.35 + p * 0.10;
              jDir = 'SE';
              jAction = 'walk';
              jMove = true;
            } else if (t < 7.8) {
              const p = clamp01((t - 6.4) / 1.4);
              jx = 0.605 + p * 0.055;
              jy = 0.45 + p * 0.21;
              jDir = 'S';
              jAction = 'run';
              jMove = true;
            } else if (t < 10.6) {
              jx = 0.66;
              jy = 0.66;
              jDir = 'SW';
              jAction = 'idle';
              jMove = false;
            } else {
              const p = clamp01((t - 10.6) / 3.0);
              jx = 0.66 + p * 0.36;
              jy = 0.66 + p * 0.04;
              jDir = 'E';
              jAction = 'run';
              jMove = true;
              jAlpha = 1 - clamp01((t - 12.6) / 1.0);
            }

            drawSprite(
              ctx,
              'jesse',
              'classic',
              jx,
              jy,
              0.23,
              jDir,
              jAction,
              t * 12,
              jMove,
              jAlpha,
            );

            if (t >= 8.2 && t <= 10.6) {
              const bx = Math.round(jx * PW);
              const by = Math.round(jy * PH - 66);
              ctx.fillStyle = '#060B08';
              ctx.fillRect(bx - 9, by - 14, 18, 16);
              ctx.strokeStyle = '#FBBF24';
              ctx.strokeRect(bx - 8.5, by - 13.5, 17, 15);
              ctx.font = '700 12px "Pixelify Sans", monospace';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#FBBF24';
              ctx.fillText('!', bx, by - 2);
            }
          }

          // 3. Walter (teacher) seated naturally inside the SUV cab, clipped at the door windowsill (0.848)
          // Only head, neck, and upper shoulders are visible inside the window opening — no floating torso/legs!
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(PW * 0.062, PH * 0.614);
          ctx.lineTo(PW * 0.205, PH * 0.614);
          ctx.lineTo(PW * 0.268, PH * 0.848);
          ctx.lineTo(PW * 0.062, PH * 0.848);
          ctx.closePath();
          ctx.clip();

          const waltLean = t >= 8.2 && t < 12.8 ? clamp01((t - 8.2) / 0.4) * 0.012 : 0;
          drawSprite(
            ctx,
            'walter',
            'teacher',
            0.146 + waltLean,
            1.02,
            0.66,
            'E',
            'idle',
            t * 2,
            false,
            0.95,
            false,
            'brightness(0.76) contrast(1.08)',
          );

          // Dusk tinted window glass pass over Walter so he feels seated inside the car
          ctx.fillStyle = 'rgba(9, 17, 29, 0.34)';
          ctx.fillRect(PW * 0.05, PH * 0.60, PW * 0.23, PH * 0.26);
          ctx.restore();

          // 4. Crisp 16-bit reaction portrait inset when Walter spots Jesse (8.2s - 12.6s)
          if (t >= 8.2 && t <= 12.6) {
            const boxAlpha =
              t < 8.5
                ? clamp01((t - 8.2) / 0.3)
                : t > 12.2
                  ? 1 - clamp01((t - 12.2) / 0.4)
                  : 1;
            ctx.save();
            ctx.globalAlpha = boxAlpha;
            const px = 18;
            const py = TOP_BAR_H + 14;
            const pw = 98;
            const ph = 86;

            ctx.fillStyle = '#09121B';
            ctx.fillRect(px, py, pw, ph);
            ctx.save();
            ctx.beginPath();
            ctx.rect(px + 2, py + 2, pw - 4, ph - 4);
            ctx.clip();
            ctx.fillStyle = '#14202E';
            ctx.fillRect(px, py + ph - 20, pw, 20);
            drawSprite(
              ctx,
              'walter',
              'teacher',
              (px + pw * 0.5) / PW,
              (py + ph + 38) / PH,
              0.56,
              'SE',
              'idle',
              t * 2,
              false,
              1,
              false,
            );
            ctx.restore();

            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 1, py + 1, pw - 2, ph - 2);

            ctx.fillStyle = '#060B08';
            ctx.fillRect(px + pw - 24, py + 4, 20, 15);
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + pw - 23.5, py + 4.5, 19, 14);
            ctx.font = '700 11px "Pixelify Sans", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FBBF24';
            ctx.fillText('?!', px + pw - 14, py + 15);
            ctx.restore();
          }

          // Cinema letterbox bars (caption lives cleanly inside the bottom bar)
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, PW, TOP_BAR_H);
          ctx.fillRect(0, PH - BOT_BAR_H, PW, BOT_BAR_H);

          // Narrative captions & dialogue
          if (t < 3.0) {
            drawCinemaCaption(
              ctx,
              null,
              'Le lendemain matin · Walter attend dans le SUV de Hank face à la maison',
              clamp01(t / 0.6),
            );
          } else if (t < 5.5) {
            drawCinemaCaption(
              ctx,
              'HANK SCHRADER (DEA)',
              '« Reste bien dans la voiture Walt ! On fonce sur le labo ! »',
              1,
            );
          } else if (t < 8.1) {
            drawCinemaCaption(
              ctx,
              null,
              'Soudain, quelqu’un s’échappe par la fenêtre du premier étage...',
              1,
            );
          } else if (t < 11.6) {
            drawCinemaCaption(
              ctx,
              'WALTER WHITE',
              '« Pinkman... ?! Jesse Pinkman, mon ancien élève ?! »',
              1,
            );
          } else if (t < 14.2) {
            drawCinemaCaption(
              ctx,
              null,
              'Leurs regards se croisent un instant avant que Jesse ne disparaisse...',
              1,
            );
          } else {
            const fade = clamp01((t - 14.2) / 1.4);
            ctx.fillStyle = `rgba(4, 8, 6, ${fade.toFixed(2)})`;
            ctx.fillRect(0, 0, PW, PH);
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.textAlign = 'center';
            ctx.font = '700 16px "Pixelify Sans", monospace';
            ctx.fillStyle = '#34D399';
            ctx.fillText('RUE D’ALBUQUERQUE DÉBLOQUÉE', PW / 2, PH / 2 - 6);
            ctx.font = '700 14px "Pixelify Sans", sans-serif';
            ctx.fillStyle = '#E2E8F0';
            ctx.fillText(
              'Retrouve la piste de Jesse Pinkman en interrogeant ses proches.',
              PW / 2,
              PH / 2 + 16,
            );
            ctx.restore();
          }

          if (t < 0.8) {
            ctx.fillStyle = `rgba(0, 0, 0, ${(1 - t / 0.8).toFixed(2)})`;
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
          <PixelUiIcon name={soundEnabled ? 'soundOn' : 'soundOff'} size={15} />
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
