import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CharacterSpriteSet,
  renderPosedHero256,
} from '../engine/spriteAnimator';
import { getCharacterSkin, getSkinCacheKey } from '../types/hero';
import { soundFx } from '../utils/soundFx';
import { PixelUiIcon } from './PixelIcons';

export interface StealGearTarget {
  gearId: string;
  title: string;
  tutorialNote: string;
  cabinetLabel: string;
}

interface StealGearModalProps {
  target: StealGearTarget;
  collectedCount: number;
  spritesByKey?: Record<string, CharacterSpriteSet | undefined>;
  mapImages?: Record<string, HTMLImageElement>;
  propCanvases?: Record<string, HTMLCanvasElement>;
  onCancel: () => void;
  onSuccess: () => void;
}

interface PixelSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const CANVAS_W = 480;
const CANVAS_H = 264;

export const StealGearModal: React.FC<StealGearModalProps> = ({
  target,
  collectedCount,
  spritesByKey = {},
  mapImages = {},
  propCanvases = {},
  onCancel,
  onSuccess,
}) => {
  const totalPins = target.gearId === 'gear-glassware' ? 3 : 4;

  const [pinsUnlocked, setPinsUnlocked] = useState(0);
  const [patrolWarning, setPatrolWarning] = useState(false);
  const [alertResetFlash, setAlertResetFlash] = useState(false);
  const [feedback, setFeedback] = useState(
    'Maintiens [Espace] ou clique sur le cadenas pour hisser la goupille dans la ligne verte.',
  );
  const [completed, setCompleted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const assetsRef = useRef({ spritesByKey, mapImages, propCanvases });
  assetsRef.current = { spritesByKey, mapImages, propCanvases };

  const simRef = useRef({
    pinsUnlocked: 0,
    totalPins,
    completed: false,
    pickingHeld: false,
    pinHeight: 0,
    noiseLevel: 0,
    patrolPhase: 1.2,
    patrolWarning: false,
    cooldownUntil: 0,
    flashBadUntil: 0,
    sparks: [] as PixelSpark[],
  });
  simRef.current.totalPins = totalPins;

  const spawnSparks = useCallback((cx: number, cy: number, color: string, count = 10) => {
    const arr = simRef.current.sparks;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 28 + Math.random() * 55;
      arr.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 16,
        life: 0.45 + Math.random() * 0.2,
        color,
      });
    }
  }, []);

  const getPinTargetBand = (pinIdx: number) => {
    const bands: Array<[number, number]> = [
      [0.58, 0.78],
      [0.64, 0.81],
      [0.52, 0.69],
      [0.68, 0.83],
    ];
    return bands[pinIdx % bands.length];
  };

  const handleReleasePick = useCallback(() => {
    const s = simRef.current;
    if (!s.pickingHeld || s.completed) {
      s.pickingHeld = false;
      return;
    }
    s.pickingHeld = false;

    const now = performance.now();
    if (now < s.cooldownUntil) return;

    const [bandMin, bandMax] = getPinTargetBand(s.pinsUnlocked);
    const startX = totalPins === 3 ? 210 : 184;
    const stepX = totalPins === 3 ? 84 : 70;
    const pinX = startX + s.pinsUnlocked * stepX;

    if (s.pinHeight >= bandMin && s.pinHeight <= bandMax) {
      const next = s.pinsUnlocked + 1;
      s.pinsUnlocked = next;
      s.pinHeight = 0;
      s.noiseLevel = Math.max(0, s.noiseLevel - 0.35);
      setPinsUnlocked(next);
      spawnSparks(pinX, 178, '#34D399', 14);

      if (next >= totalPins) {
        s.completed = true;
        setCompleted(true);
        soundFx.playVictory();
        setFeedback('Cadenas ouvert sans un bruit ! Embarque le matériel.');
      } else {
        soundFx.playCollect();
        setFeedback(`Goupille ${next}/${totalPins} verrouillée ! Passe à la suivante.`);
      }
    } else if (s.pinHeight > 0.14) {
      s.cooldownUntil = now + 260;
      s.flashBadUntil = now + 320;
      s.pinHeight = 0;
      s.noiseLevel = Math.min(1, s.noiseLevel + 0.25);
      soundFx.playHatTip();
      spawnSparks(pinX, 192, '#FBBF24', 8);
      setFeedback('Trop tôt ou trop haut ! Relâche quand le cran brille en vert.');
    }
  }, [spawnSparks, totalPins]);

  const handlePressPick = useCallback(() => {
    const s = simRef.current;
    if (s.completed) {
      onSuccess();
      return;
    }
    if (performance.now() < s.cooldownUntil) return;
    s.pickingHeld = true;
  }, [onSuccess]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;
      const s = simRef.current;
      const {
        spritesByKey: sprites,
        mapImages: maps,
        propCanvases: propsMap,
      } = assetsRef.current;

      if (!s.completed) {
        s.patrolPhase = (s.patrolPhase + dt) % 6.8;
        const warn = s.patrolPhase >= 4.4;
        if (warn !== s.patrolWarning) {
          s.patrolWarning = warn;
          setPatrolWarning(warn);
        }

        if (s.pickingHeld) {
          const liftSpeed = 0.85 + s.pinsUnlocked * 0.12;
          s.pinHeight = Math.min(1, s.pinHeight + dt * liftSpeed);
          s.noiseLevel = Math.min(1, s.noiseLevel + dt * 0.42);

          if (warn && s.patrolPhase > 4.65) {
            s.pickingHeld = false;
            s.pinHeight = 0;
            s.pinsUnlocked = Math.max(0, s.pinsUnlocked - 1);
            s.cooldownUntil = now + 750;
            s.flashBadUntil = now + 600;
            setPinsUnlocked(s.pinsUnlocked);
            setAlertResetFlash(true);
            window.setTimeout(() => setAlertResetFlash(false), 550);
            soundFx.playHit();
            setFeedback('Repéré par la lampe du concierge ! Relâche dès que la lumière passe.');
          } else if (s.pinHeight >= 0.995) {
            s.pickingHeld = false;
            s.pinHeight = 0;
            s.cooldownUntil = now + 300;
            s.flashBadUntil = now + 260;
            soundFx.playHatTip();
            setFeedback('Trop loin ! Relâche juste dans la zone verte.');
          }
        } else {
          s.pinHeight = Math.max(0, s.pinHeight - dt * 1.45);
          s.noiseLevel = Math.max(0, s.noiseLevel - dt * 0.65);
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#060B08';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // 1. TOP HALF: Real J.P. Wynne Classroom Lockers & Target Crate Preview
      ctx.save();
      ctx.beginPath();
      ctx.rect(10, 8, CANVAS_W - 20, 104);
      ctx.clip();

      const schoolBg = maps['jp_wynne_school'];
      if (schoolBg && schoolBg.naturalWidth > 0) {
        const bw = schoolBg.naturalWidth;
        const bh = schoolBg.naturalHeight;
        ctx.drawImage(
          schoolBg,
          Math.round(bw * 0.08),
          Math.round(bh * 0.04),
          Math.round(bw * 0.72),
          Math.round(bh * 0.36),
          10,
          8,
          CANVAS_W - 20,
          104,
        );
        ctx.fillStyle = 'rgba(4, 10, 14, 0.50)';
        ctx.fillRect(10, 8, CANVAS_W - 20, 104);
      } else {
        ctx.fillStyle = '#0C1912';
        ctx.fillRect(10, 8, CANVAS_W - 20, 104);
      }

      // Authentic 16-bit target gear item displayed on locker table
      const targetKey =
        target.gearId === 'gear-glassware'
          ? 'lock-crate'
          : target.gearId === 'gear-masks'
            ? 'lock-mask-goggles'
            : 'lock-hotplate-scale';
      const targetSprite = propsMap[targetKey];
      if (targetSprite) {
        const tw = 68;
        const th = Math.round((targetSprite.height / targetSprite.width) * tw);
        ctx.drawImage(targetSprite, CANVAS_W - 156, 106 - th, tw, th);
      }

      // Patrolling night watchman sprite + flashlight cone
      if (s.patrolWarning && !s.completed) {
        const sweepT = Math.min(1, Math.max(0, (s.patrolPhase - 4.4) / 2.4));
        const jx = Math.round(32 + sweepT * (CANVAS_W - 135));

        ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
        ctx.fillRect(jx + 14, 34, 130, 56);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
        ctx.fillRect(jx + 10, 42, 82, 40);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.36)';
        ctx.fillRect(jx + 6, 50, 38, 22);

        const guardSkin = getCharacterSkin('gomie', 'classic');
        const guardSet = sprites[getSkinCacheKey('gomie', guardSkin.id)];
        if (guardSet) {
          ctx.save();
          const gScale = 0.36;
          ctx.filter = 'brightness(0.75) saturate(0.7)';
          ctx.translate(Math.round(jx - 128 * gScale), Math.round(108 - 243 * gScale));
          ctx.scale(gScale, gScale);
          renderPosedHero256(ctx, guardSet.E, guardSkin.sprites.E, {
            action: 'walk',
            emote: null,
            emoteProgress: 0,
            phase: t * 10,
            isMoving: true,
            showCrystalGlow: false,
            accentRgb: guardSkin.accentRgb,
            dir: 'E',
          });
          ctx.restore();
        }

        if (s.pickingHeld) {
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(jx - 5, 16, 10, 14);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(jx - 1, 18, 2, 6);
          ctx.fillRect(jx - 1, 26, 2, 2);
        }
      }

      // Real Walter White Sprite ducking/peeking beside cabinet
      const ducking = s.patrolWarning && !s.pickingHeld;
      const waltSkin = getCharacterSkin('walter', 'teacher');
      const waltSet = sprites[getSkinCacheKey('walter', waltSkin.id)];
      if (waltSet) {
        ctx.save();
        const wScale = 0.4;
        const wY = ducking ? 128 : 112;
        ctx.translate(Math.round(CANVAS_W - 58 - 128 * wScale), Math.round(wY - 243 * wScale));
        ctx.scale(wScale, wScale);
        renderPosedHero256(ctx, waltSet.SW, waltSkin.sprites.SW, {
          action: s.pickingHeld ? 'walk' : 'idle',
          emote: null,
          emoteProgress: 0,
          phase: s.pickingHeld ? t * 6 : t * 2.5,
          isMoving: false,
          showCrystalGlow: false,
          accentRgb: waltSkin.accentRgb,
          dir: 'SW',
        });
        ctx.restore();
      }
      ctx.restore();

      ctx.strokeStyle = s.patrolWarning && !s.completed ? '#F59E0B' : '#2D5E3C';
      ctx.lineWidth = 2;
      ctx.strokeRect(11, 9, CANVAS_W - 22, 102);

      ctx.fillStyle = 'rgba(4, 10, 7, 0.92)';
      ctx.fillRect(18, 15, 184, 20);
      ctx.strokeStyle = s.patrolWarning && !s.completed ? '#F59E0B' : '#34D399';
      ctx.lineWidth = 1;
      ctx.strokeRect(18.5, 15.5, 183, 19);
      ctx.font = '700 11px "Pixelify Sans", monospace';
      ctx.fillStyle = s.completed
        ? '#34D399'
        : s.patrolWarning
          ? '#FDE047'
          : '#A7F3D0';
      ctx.textAlign = 'left';
      ctx.fillText(
        s.completed
          ? 'ARMOIRE OUVERTE'
          : s.patrolWarning
            ? 'LAMPE DU CONCIERGE !'
            : 'COULOIR CALME',
        26,
        29,
      );

      // 2. BOTTOM HALF: Real 16-bit Brass Padlock Cutaway & Machined Tumbler Pins
      const badFlash = now < s.flashBadUntil;
      ctx.fillStyle = badFlash ? '#2A0F14' : '#0B130E';
      ctx.fillRect(10, 118, CANVAS_W - 20, 138);
      ctx.strokeStyle = badFlash ? '#F43F5E' : '#2D5E3C';
      ctx.lineWidth = 2;
      ctx.strokeRect(11, 119, CANVAS_W - 22, 136);

      // Left showcase: REAL 16-bit Brass Padlock sprite!
      const padlockSprite = propsMap['lock-padlock'];
      if (padlockSprite) {
        const pw = 88;
        const ph = Math.round((padlockSprite.height / padlockSprite.width) * pw);
        const pxShake = badFlash ? Math.round(Math.sin(t * 70) * 3) : 0;
        const pyLift = s.completed ? -5 : 0;
        ctx.drawImage(padlockSprite, 22 + pxShake, 186 - Math.round(ph / 2) + pyLift, pw, ph);
      }

      // Machined dark-bronze tumbler housing chamber
      ctx.fillStyle = '#181410';
      ctx.fillRect(126, 128, 332, 118);
      ctx.strokeStyle = '#6B4F27';
      ctx.lineWidth = 2;
      ctx.strokeRect(126, 128, 332, 118);

      const shearY = 172;
      ctx.fillStyle = '#090806';
      ctx.fillRect(130, shearY - 2, 324, 4);
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(134, shearY, 316, 1);

      const startX = totalPins === 3 ? 210 : 184;
      const stepX = totalPins === 3 ? 84 : 70;
      for (let i = 0; i < totalPins; i++) {
        const px = startX + i * stepX;
        const isUnlocked = i < s.pinsUnlocked || s.completed;
        const isCurrent = i === s.pinsUnlocked && !s.completed;
        const [bandMin, bandMax] = getPinTargetBand(i);

        // Pin bore
        ctx.fillStyle = '#0E0B08';
        ctx.fillRect(px - 15, 134, 30, 102);
        ctx.strokeStyle = isCurrent ? '#D97706' : '#3E2F1A';
        ctx.lineWidth = 1;
        ctx.strokeRect(px - 14.5, 134.5, 29, 101);

        if (isCurrent) {
          const zTop = Math.round(218 - bandMax * 72);
          const zBot = Math.round(218 - bandMin * 72);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
          ctx.fillRect(px - 13, zTop, 26, Math.max(8, zBot - zTop));
          ctx.fillStyle = '#34D399';
          ctx.fillRect(px - 13, zTop, 26, 2);
          ctx.fillRect(px - 13, zBot, 26, 2);
        }

        const hVal = isUnlocked ? 0.72 : isCurrent ? s.pinHeight : 0.08;
        const pinBotY = Math.round(226 - hVal * 72);
        const pinTopY = pinBotY - 22;

        // Steel tension spring coils
        ctx.fillStyle = '#475569';
        ctx.fillRect(px - 6, 137, 12, Math.max(2, pinTopY - 137));
        ctx.fillStyle = '#94A3B8';
        for (let sy = 139; sy < pinTopY; sy += 5) {
          ctx.fillRect(px - 7, sy, 14, 2);
        }

        // Turned brass tumbler pin
        const inBand = isCurrent && s.pinHeight >= bandMin && s.pinHeight <= bandMax;
        ctx.fillStyle = isUnlocked
          ? '#10B981'
          : inBand
            ? '#34D399'
            : isCurrent
              ? '#D97706'
              : '#785A28';
        ctx.fillRect(px - 9, pinTopY, 18, 22);
        ctx.fillStyle = isUnlocked || inBand ? '#A7F3D0' : isCurrent ? '#FEF08A' : '#B48842';
        ctx.fillRect(px - 6, pinTopY + 3, 4, 16);
        ctx.fillStyle = '#090806';
        ctx.fillRect(px - 9, pinBotY - 2, 18, 2);

        // Lockpick steel hook lifting active pin
        if (isCurrent) {
          const pickY = pinBotY + 2;
          ctx.fillStyle = '#475569';
          ctx.fillRect(130, pickY + 1, px - 122, 3);
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(130, pickY, px - 122, 2);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(px - 3, pickY - 3, 6, 5);
        }
      }

      // Subtle small 16-bit lockpick tools silhouette tucked along bottom frame
      const toolsSprite = propsMap['lock-tools'];
      if (toolsSprite) {
        const tw = 96;
        const th = Math.round((toolsSprite.height / toolsSprite.width) * tw);
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.drawImage(toolsSprite, 132, 248 - th, tw, th);
        ctx.restore();
      }

      for (const sp of s.sparks) {
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 3, 3);
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target.gearId, totalPins]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (
        (e.code === 'Space' || e.key === 'Enter' || e.key.toLowerCase() === 'f') &&
        !e.repeat
      ) {
        e.preventDefault();
        handlePressPick();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter' || e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleReleasePick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handlePressPick, handleReleasePick, onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Récupérer : ${target.title}`}
    >
      <div className="pixel-box w-full max-w-xl p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#23472E] pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-300">
              <span>Réserve du Lycée J.P. Wynne</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Équipement {Math.min(3, collectedCount + 1)}/3</span>
            </div>
            <h2 className="pixel-text-shadow-sm mt-0.5 font-display text-2xl font-bold text-white">
              {target.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fermer"
            className="pixel-btn flex h-9 w-9 items-center justify-center text-slate-300 hover:text-white"
          >
            <PixelUiIcon name="close" size={14} />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-3 border-2 border-[#23472E] bg-[#0A160E] p-3">
          <PixelUiIcon name="flask" size={16} />
          <p className="text-xs leading-relaxed text-emerald-100/90">
            {target.tutorialNote}
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={handlePressPick}
            onPointerUp={handleReleasePick}
            onPointerLeave={handleReleasePick}
            className="block w-full cursor-pointer border-2 border-[#2D5E3C] bg-[#050907] pixelated"
          />

          <div
            className={`flex items-center justify-between border-2 px-3 py-2 font-mono text-xs transition-colors ${
              alertResetFlash
                ? 'border-rose-500 bg-rose-950/50 text-rose-200'
                : patrolWarning && !completed
                  ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                  : 'border-[#23472E] bg-[#0A140E] text-slate-200'
            }`}
          >
            <span className="flex items-center gap-2">
              {patrolWarning && !completed && (
                <PixelUiIcon name="alert" size={15} />
              )}
              <span>{feedback}</span>
            </span>
            <span className="ml-2 shrink-0 text-emerald-300 tabular-nums">
              {pinsUnlocked}/{totalPins}
            </span>
          </div>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onPointerDown={handlePressPick}
            onPointerUp={handleReleasePick}
            onPointerLeave={handleReleasePick}
            className="pixel-btn-active flex min-h-[44px] w-full items-center justify-center gap-2 px-5 py-2.5 font-mono text-sm font-bold text-white"
          >
            <PixelUiIcon name="key" size={15} />
            <span>
              {completed
                ? `Embarquer (${target.cabinetLabel}) [Espace]`
                : patrolWarning
                  ? 'Lâche la tige — le gardien passe !'
                  : 'Maintenir pour crocheter, relâcher dans le vert [Espace]'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
