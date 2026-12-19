import React, { useEffect, useRef, useState } from 'react';
import { loadImgElement } from '../engine/propSheet';
import { themeMusic } from '../utils/musicPlayer';
import { PixelUiIcon } from './PixelIcons';

const INTRO_CHEMISTRY_BG =
  '/src/assets/images/bb_intro_chemistry_bg_1797442102597.jpg';

const PW = 640;
const PH = 360;
const BAR_H = 32;
const INTRO_DURATION = 11.5;

interface IntroSequenceProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onFinish: () => void;
}

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  amber: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOut(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function drawCoverRegion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  zoom: number,
  panX: number,
  panY: number,
  fallbackColor: string,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, rw, rh);
  ctx.clip();

  if (!img || img.naturalWidth === 0) {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();
    return;
  }

  const imgAspect = img.naturalWidth / img.naturalHeight;
  const regAspect = rw / rh;
  let bw = rw;
  let bh = rh;
  if (regAspect > imgAspect) {
    bw = rw;
    bh = rw / imgAspect;
  } else {
    bh = rh;
    bw = rh * imgAspect;
  }
  const dw = bw * zoom;
  const dh = bh * zoom;
  const dx = rx + (rw - dw) * 0.5 + panX;
  const dy = ry + (rh - dh) * 0.5 + panY;
  ctx.drawImage(
    img,
    Math.round(dx),
    Math.round(dy),
    Math.round(dw),
    Math.round(dh),
  );
  ctx.restore();
}

function drawPixelPeriodicTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  num: string,
  mass: string,
  symbol: string,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const ix = Math.round(x);
  const iy = Math.round(y);
  const isize = Math.round(size);

  ctx.fillStyle = '#020604';
  ctx.fillRect(ix + 2, iy + 2, isize, isize);

  const grad = ctx.createLinearGradient(ix, iy, ix, iy + isize);
  grad.addColorStop(0, '#2A723A');
  grad.addColorStop(0.55, '#174A23');
  grad.addColorStop(1, '#0B2613');
  ctx.fillStyle = grad;
  ctx.fillRect(ix, iy, isize, isize);

  ctx.strokeStyle = '#A7F3D0';
  ctx.lineWidth = 2;
  ctx.strokeRect(ix + 1, iy + 1, isize - 2, isize - 2);

  ctx.fillStyle = '#DCFCE7';
  ctx.font = `700 ${Math.max(8, Math.round(isize * 0.19))}px "Pixelify Sans", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(num, ix + 4, iy + Math.round(isize * 0.24));

  if (mass) {
    ctx.textAlign = 'right';
    ctx.font = `700 ${Math.max(7, Math.round(isize * 0.14))}px "Pixelify Sans", monospace`;
    ctx.fillStyle = 'rgba(187, 247, 208, 0.8)';
    ctx.fillText(mass, ix + isize - 4, iy + Math.round(isize * 0.22));
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#030805';
  ctx.font = `700 ${Math.round(isize * 0.52)}px "Pixelify Sans", sans-serif`;
  ctx.fillText(symbol, ix + isize * 0.5 + 1, iy + isize * 0.78 + 1);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(symbol, ix + isize * 0.5, iy + isize * 0.78);
  ctx.restore();
}

export const IntroSequence: React.FC<IntroSequenceProps> = ({
  soundEnabled,
  onToggleSound,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [progressPct, setProgressPct] = useState(0);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    themeMusic.fadeOutAndStop(480);
    onFinishRef.current();
  };

  useEffect(() => {
    loadImgElement(INTRO_CHEMISTRY_BG)
      .then((img) => {
        bgRef.current = img;
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    themeMusic.playIntroFromStart();
    const unlock = () => themeMusic.resumeIfBlocked();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Short, atmospheric, 100% spoiler-free Chemistry Opening
  useEffect(() => {
    const puffs: DustPuff[] = Array.from({ length: 30 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.35) * 0.015,
      vy: -0.022 - Math.random() * 0.028,
      size: i % 4 === 0 ? 3 : 2,
      alpha: 0.25 + Math.random() * 0.45,
      amber: i % 4 === 0,
    }));

    const startWall = performance.now();
    let lastWall = startWall;
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastWall) / 1000);
      lastWall = now;

      const t = (now - startWall) / 1000;
      setProgressPct(Math.min(100, Math.round((t / INTRO_DURATION) * 100)));

      if (t >= INTRO_DURATION) {
        finishIntro();
        return;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, PW, PH);
          ctx.imageSmoothingEnabled = false;

          for (const pf of puffs) {
            pf.x += pf.vx * dt;
            pf.y += pf.vy * dt;
            if (pf.y < -0.05) pf.y = 1.05;
            if (pf.x < -0.05) pf.x = 1.05;
            if (pf.x > 1.05) pf.x = -0.05;
          }

          if (t < 5.2) {
            const p = t / 5.2;
            drawCoverRegion(
              ctx,
              bgRef.current ?? undefined,
              0,
              0,
              PW,
              PH,
              1.04 + p * 0.07,
              -p * 10,
              0,
              '#06140D',
            );
            ctx.fillStyle = 'rgba(4, 16, 10, 0.56)';
            ctx.fillRect(0, 0, PW, PH);

            const fadeAlpha =
              easeOut(p * 3.5) * (p > 0.8 ? clamp01((1 - p) * 5) : 1);
            ctx.save();
            ctx.globalAlpha = fadeAlpha;

            ctx.textAlign = 'center';
            ctx.font = '700 11px "Pixelify Sans", monospace';
            ctx.fillStyle = '#6EE7B7';
            ctx.fillText(
              'ALBUQUERQUE · NOUVEAU-MEXIQUE',
              PW * 0.5,
              PH * 0.43,
            );

            ctx.font = '700 22px "Pixelify Sans", sans-serif';
            ctx.fillStyle = '#020604';
            ctx.fillText(
              '« La chimie est l’étude du changement. »',
              PW * 0.5 + 2,
              PH * 0.53 + 2,
            );
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(
              '« La chimie est l’étude du changement. »',
              PW * 0.5,
              PH * 0.53,
            );

            ctx.font = '700 12px "Pixelify Sans", monospace';
            ctx.fillStyle = '#A7F3D0';
            ctx.fillText('— Walter H. White', PW * 0.5, PH * 0.62);
            ctx.restore();
          } else {
            const p = (t - 5.2) / (INTRO_DURATION - 5.2);
            const titleAlpha = easeOut(p * 2.8);

            const bgGrad = ctx.createRadialGradient(
              PW * 0.5,
              PH * 0.48,
              20,
              PW * 0.5,
              PH * 0.48,
              PW * 0.58,
            );
            bgGrad.addColorStop(0, '#133C23');
            bgGrad.addColorStop(0.55, '#081C11');
            bgGrad.addColorStop(1, '#020604');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, PW, PH);

            ctx.strokeStyle = 'rgba(134, 239, 172, 0.08)';
            ctx.lineWidth = 1;
            for (let gx = 20; gx < PW; gx += 38) {
              ctx.beginPath();
              ctx.moveTo(gx, BAR_H);
              ctx.lineTo(gx, PH - BAR_H);
              ctx.stroke();
            }
            for (let gy = BAR_H; gy < PH - BAR_H; gy += 38) {
              ctx.beginPath();
              ctx.moveTo(20, gy);
              ctx.lineTo(PW - 20, gy);
              ctx.stroke();
            }

            ctx.save();
            ctx.globalAlpha = titleAlpha;

            drawPixelPeriodicTile(
              ctx,
              PW * 0.5 - 118,
              PH * 0.5 - 56,
              48,
              '35',
              '79.9',
              'Br',
              titleAlpha,
            );
            ctx.font = '700 38px "Pixelify Sans", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillStyle = '#020604';
            ctx.fillText('eaking', PW * 0.5 - 66 + 2, PH * 0.5 - 14 + 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText('eaking', PW * 0.5 - 66, PH * 0.5 - 14);

            drawPixelPeriodicTile(
              ctx,
              PW * 0.5 - 46,
              PH * 0.5 + 2,
              48,
              '56',
              '137.3',
              'Ba',
              titleAlpha,
            );
            ctx.fillStyle = '#020604';
            ctx.fillText('d', PW * 0.5 + 6 + 2, PH * 0.5 + 44 + 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText('d', PW * 0.5 + 6, PH * 0.5 + 44);

            ctx.textAlign = 'center';
            ctx.font = '700 11px "Pixelify Sans", monospace';
            ctx.fillStyle = '#86EFAC';
            ctx.fillText(
              'ÉPISODE 1 · 308 NEGRA ARROYO LANE',
              PW * 0.5,
              PH * 0.5 + 80,
            );
            ctx.restore();
          }

          if (t < INTRO_DURATION - 1.5) {
            for (const pf of puffs) {
              ctx.fillStyle = pf.amber
                ? `rgba(251, 191, 36, ${(pf.alpha * 0.48).toFixed(2)})`
                : `rgba(110, 231, 183, ${(pf.alpha * 0.45).toFixed(2)})`;
              ctx.fillRect(
                Math.round(pf.x * PW),
                Math.round(pf.y * PH),
                pf.size,
                pf.size,
              );
            }
          }

          ctx.fillStyle = '#020403';
          ctx.fillRect(0, 0, PW, BAR_H);
          ctx.fillRect(0, PH - BAR_H, PW, BAR_H);

          if (t > INTRO_DURATION - 1.2) {
            const fadeOut = clamp01((t - (INTRO_DURATION - 1.2)) / 1.1);
            ctx.fillStyle = `rgba(0, 0, 0, ${fadeOut.toFixed(3)})`;
            ctx.fillRect(0, 0, PW, PH);
          }
        }
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-black select-none"
      onPointerDown={() => themeMusic.resumeIfBlocked()}
    >
      <canvas
        ref={canvasRef}
        width={PW}
        height={PH}
        className="max-h-screen w-full object-contain pixelated"
      />

      <div className="absolute right-5 bottom-3 z-20 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Couper la musique' : 'Activer la musique'}
          className="pixel-btn flex min-h-[38px] items-center gap-2 px-3 py-1.5 font-mono text-[11px] text-emerald-100 whitespace-nowrap"
        >
          <PixelUiIcon name={soundEnabled ? 'soundOn' : 'soundOff'} size={15} />
          <span>{soundEnabled ? 'AUDIO' : 'MUET'}</span>
        </button>

        <button
          type="button"
          onClick={finishIntro}
          className="pixel-btn-active flex min-h-[38px] items-center gap-2 px-3.5 py-1.5 font-mono text-[11px] text-white whitespace-nowrap hover:text-emerald-200"
        >
          <span>PASSER [ÉCHAP]</span>
          <PixelUiIcon name="right" size={14} />
        </button>
      </div>

      <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-white/10">
        <div
          className="h-full bg-emerald-400 transition-[width] duration-100"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
