import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CharacterSpriteSet,
  renderPosedHero256,
} from '../engine/spriteAnimator';
import { getCharacterSkin, getSkinCacheKey } from '../types/hero';
import { soundFx } from '../utils/soundFx';
import { PixelUiIcon } from './PixelIcons';

interface CookCrystalModalProps {
  isFirstCook: boolean;
  mode?: 'rv' | 'superlab';
  equippedMask?: boolean;
  spritesByKey?: Record<string, CharacterSpriteSet | undefined>;
  mapImages?: Record<string, HTMLImageElement>;
  propCanvases?: Record<string, HTMLCanvasElement>;
  locationLabel?: string;
  cashRewardPreview?: number;
  gramsRewardPreview?: number;
  onCancel: () => void;
  onComplete: (purityPct: number) => void;
}

type CookStage = 'pour' | 'heat' | 'vent' | 'break' | 'done';

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  color: string;
}

const CRYSTAL_TILES = 6;
const CW = 520;
const CH = 290;

// Clickable tray crystal slab hotspots directly over the real pixel-art tray sprite
const TRAY_RECT = { x: 292, y: 126, w: 204, h: 128 };
const CHUNK_BOXES = Array.from({ length: CRYSTAL_TILES }, (_, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  return {
    idx: i,
    x: TRAY_RECT.x + 28 + col * 48,
    y: TRAY_RECT.y + 28 + row * 36,
    w: 44,
    h: 32,
  };
});

export const CookCrystalModal: React.FC<CookCrystalModalProps> = ({
  isFirstCook,
  mode = 'rv',
  equippedMask = true,
  spritesByKey = {},
  mapImages = {},
  propCanvases = {},
  locationLabel = 'Laboratoire Mobile · Fleetwood Bounder',
  cashRewardPreview = 3500,
  gramsRewardPreview = 250,
  onCancel,
  onComplete,
}) => {
  const [stage, setStage] = useState<CookStage>('pour');
  const [pourLevel, setPourLevel] = useState(8);
  const [isPouring, setIsPouring] = useState(false);

  const [temp, setTemp] = useState(60);
  const [heatTimer, setHeatTimer] = useState(0);
  const heatingRef = useRef(false);

  const [ventHits, setVentHits] = useState(0);
  const [pressureCursor, setPressureCursor] = useState(50);

  const [crackedMask, setCrackedMask] = useState<boolean[]>(() =>
    Array(CRYSTAL_TILES).fill(false),
  );

  const [purityBonus, setPurityBonus] = useState(0);
  const [finalPurity, setFinalPurity] = useState(95.8);
  const [hintText, setHintText] = useState(
    'Maintiens [Espace] ou clique pour verser entre 76 et 92 ml.',
  );

  const labCanvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<PixelParticle[]>([]);
  const hammerAnimRef = useRef<{ x: number; y: number; until: number } | null>(null);
  const valveShakeUntilRef = useRef(0);

  const assetsRef = useRef({
    mode,
    equippedMask,
    spritesByKey,
    mapImages,
    propCanvases,
  });
  assetsRef.current = {
    mode,
    equippedMask,
    spritesByKey,
    mapImages,
    propCanvases,
  };

  const spawnParticles = useCallback(
    (x: number, y: number, color: string, count: number, vyBias = -45) => {
      const list = particlesRef.current;
      for (let i = 0; i < count; i++) {
        list.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 90,
          vy: vyBias + (Math.random() - 0.5) * 45,
          size: i % 3 === 0 ? 4 : 3,
          life: 0.45 + Math.random() * 0.35,
          color,
        });
      }
    },
    [],
  );

  // Stage 1: Hold to pour flask
  useEffect(() => {
    if (stage !== 'pour' || !isPouring) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPourLevel((prev) => {
        const next = prev + dt * 44;
        if (Math.random() < 0.45) {
          spawnParticles(72, 134, '#38BDF8', 1, 75);
        }
        if (next >= 100) {
          setIsPouring(false);
          return 100;
        }
        return next;
      });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [isPouring, spawnParticles, stage]);

  const finishPour = useCallback(() => {
    setIsPouring(false);
    if (pourLevel < 18) return;
    const inTarget = pourLevel >= 76 && pourLevel <= 92;
    if (inTarget) {
      soundFx.playCrystalSurge();
      setPurityBonus((b) => b + 1.6);
      setHintText(
        'Dosage chirurgical ! Maintiens [Espace] par à-coups pour stabiliser à 72–86°C.',
      );
    } else {
      soundFx.playHatTip();
      setPurityBonus((b) => b + 0.5);
      setHintText(
        'Dosage approximatif. Stabilise maintenant la chauffe entre 72 et 86°C.',
      );
    }
    setStage('heat');
  }, [pourLevel]);

  // Stage 2: Exothermic temperature stabilizer
  useEffect(() => {
    if (stage !== 'heat') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTemp((prev) => {
        const drift = heatingRef.current ? 25 : -17;
        const wobble = Math.sin(now / 300) * 5;
        return Math.max(40, Math.min(110, prev + (drift + wobble) * dt));
      });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'heat') return;
    const id = window.setInterval(() => {
      setTemp((currT) => {
        const inZone = currT >= 72 && currT <= 86;
        if (inZone) {
          setHeatTimer((ht) => {
            const next = ht + 0.1;
            if (next >= 3.0) {
              soundFx.playCrystalSurge();
              setPurityBonus((b) => b + 1.6);
              setStage('vent');
              setHintText(
                'Purge la pression : clique ou presse [Espace] quand l’aiguille est au vert.',
              );
            }
            return next;
          });
        }
        return currT;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [stage]);

  // Stage 3: Toxic gas vent timing sweep
  useEffect(() => {
    if (stage !== 'vent') return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - t0) / 1000;
      setPressureCursor(50 + Math.sin(elapsed * 3.8) * 45);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [stage]);

  const handleVentPulse = useCallback(() => {
    if (stage !== 'vent') return;
    const inGreen = pressureCursor >= 33 && pressureCursor <= 67;
    valveShakeUntilRef.current = performance.now() + 220;
    if (inGreen) {
      soundFx.playCollect();
      setPurityBonus((b) => b + 0.55);
      spawnParticles(320, 26, '#E2E8F0', 14, -55);
    } else {
      soundFx.playHatTip();
      setPurityBonus((b) => b + 0.15);
      spawnParticles(320, 26, '#A3E635', 8, -35);
    }
    const next = ventHits + 1;
    setVentHits(next);
    if (next >= 4) {
      soundFx.playCrystalSurge();
      setStage('break');
      setHintText(
        'Clique directement sur les plaques de Blue Sky dans le plateau (ou [Espace]) !',
      );
    }
  }, [pressureCursor, spawnParticles, stage, ventHits]);

  const crackTile = useCallback(
    (idx: number) => {
      if (stage !== 'break') return;
      const box = CHUNK_BOXES[idx];
      setCrackedMask((prev) => {
        if (prev[idx]) return prev;
        const copy = [...prev];
        copy[idx] = true;
        soundFx.playHit();
        if (box) {
          hammerAnimRef.current = {
            x: box.x + box.w / 2,
            y: box.y + box.h / 2,
            until: performance.now() + 240,
          };
          spawnParticles(box.x + box.w / 2, box.y + box.h / 2, '#7DD3FC', 16, -65);
          spawnParticles(box.x + box.w / 2, box.y + box.h / 2, '#FFFFFF', 8, -80);
        }
        if (copy.every(Boolean)) {
          const purity = Number(Math.min(99.2, 93.6 + purityBonus).toFixed(1));
          setFinalPurity(purity);
          soundFx.playVictory();
          setStage('done');
        }
        return copy;
      });
    },
    [purityBonus, spawnParticles, stage],
  );

  const crackNextAvailable = useCallback(() => {
    const idx = crackedMask.findIndex((v) => !v);
    if (idx !== -1) crackTile(idx);
  }, [crackTile, crackedMask]);

  const labStateRef = useRef({
    stage,
    pourLevel,
    temp,
    heatTimer,
    ventHits,
    pressureCursor,
    crackedMask,
  });
  labStateRef.current = {
    stage,
    pourLevel,
    temp,
    heatTimer,
    ventHits,
    pressureCursor,
    crackedMask,
  };

  // Authentic 16-Bit Pixel-Art Lab Bench Renderer using generated 16-bit lab sprites
  useEffect(() => {
    const canvas = labCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now / 1000;
      const st = labStateRef.current;
      const {
        mode: labMode,
        equippedMask: maskOn,
        spritesByKey: sprites,
        mapImages: maps,
        propCanvases: propsMap,
      } = assetsRef.current;

      const parts = particlesRef.current;
      for (let i = parts.length - 1; i >= 0; i--) {
        const pt = parts[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 140 * dt;
        pt.life -= dt;
        if (pt.life <= 0) parts.splice(i, 1);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#07110C';
      ctx.fillRect(0, 0, CW, CH);

      // 1. REAL LAB ROOM BACKDROP (RV Interior or Gus's Superlab!)
      const bgImg = maps[labMode === 'superlab' ? 'superlab' : 'rv_interior'];
      if (bgImg && bgImg.naturalWidth > 0) {
        const bw = bgImg.naturalWidth;
        const bh = bgImg.naturalHeight;
        if (labMode === 'superlab') {
          ctx.drawImage(
            bgImg,
            Math.round(bw * 0.14),
            Math.round(bh * 0.08),
            Math.round(bw * 0.72),
            Math.round(bh * 0.64),
            0,
            0,
            CW,
            CH - 36,
          );
        } else {
          ctx.drawImage(
            bgImg,
            Math.round(bw * 0.34),
            Math.round(bh * 0.05),
            Math.round(bw * 0.60),
            Math.round(bh * 0.68),
            0,
            0,
            CW,
            CH - 36,
          );
        }
        ctx.fillStyle = 'rgba(6, 14, 10, 0.32)';
        ctx.fillRect(0, 0, CW, CH - 36);
      }

      // 2. LIVE WALTER & JESSE PIXEL SPRITES BEHIND THE LAB BENCH
      const isChem = labMode === 'superlab';
      const wSkin = getCharacterSkin('walter', isChem ? 'chem' : 'teacher');
      const jSkin = getCharacterSkin('jesse', isChem ? 'chem' : 'classic');
      const wSet = sprites[getSkinCacheKey('walter', wSkin.id)];
      const jSet = sprites[getSkinCacheKey('jesse', jSkin.id)];

      if (wSet) {
        ctx.save();
        const ws = 0.54;
        ctx.translate(Math.round(98 - 128 * ws), Math.round(CH - 42 - 243 * ws));
        ctx.scale(ws, ws);
        renderPosedHero256(ctx, wSet.SE, wSkin.sprites.SE, {
          action: 'idle',
          emote: st.stage === 'done' ? 'jump' : null,
          emoteProgress: (t * 1.4) % 1,
          phase: t * 3.0,
          isMoving: false,
          showCrystalGlow: false,
          accentRgb: wSkin.accentRgb,
          dir: 'SE',
          wearMask: maskOn || isChem,
        });
        ctx.restore();
      }
      if (jSet) {
        ctx.save();
        const js = 0.52;
        ctx.translate(Math.round(234 - 128 * js), Math.round(CH - 42 - 243 * js));
        ctx.scale(js, js);
        renderPosedHero256(ctx, jSet.SW, jSkin.sprites.SW, {
          action: 'idle',
          emote: st.stage === 'done' ? 'jump' : null,
          emoteProgress: ((t + 0.25) * 1.4) % 1,
          phase: t * 3.4 + 1,
          isMoving: false,
          showCrystalGlow: false,
          accentRgb: jSkin.accentRgb,
          dir: 'SW',
          wearMask: maskOn || isChem,
        });
        ctx.restore();
      }

      // Flanking extracted 16-bit props on bench background
      const drumProp = propsMap[isChem ? 'hazard-drum' : 'blue-barrel'];
      if (drumProp) {
        const dw = 38;
        const dh = Math.round((drumProp.height / drumProp.width) * dw);
        ctx.drawImage(drumProp, 8, CH - 46 - dh, dw, dh);
      }
      const condProp = propsMap['cook-condenser'];
      if (condProp) {
        const cw2 = 62;
        const ch2 = Math.round((condProp.height / condProp.width) * cw2);
        ctx.drawImage(condProp, 134, CH - 46 - ch2, cw2, ch2);
      }

      // Crisp Stainless Steel Workbench Countertop + Warm Edge Trim
      ctx.fillStyle = '#0B1410';
      ctx.fillRect(0, CH - 46, CW, 46);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, CH - 46, CW, 4);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, CH - 42, CW, 14);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, CH - 28, CW, 28);

      // === STATION 1 (LEFT): Real 16-bit Graduated Pyrex Beaker + Pour Level ===
      const beakerSprite = propsMap['cook-beaker'];
      const bX = 36;
      const bY = 148;
      const bW = 72;
      const bH = beakerSprite
        ? Math.round((beakerSprite.height / beakerSprite.width) * bW)
        : 92;

      // Liquid dispensing nozzle stream during stage 1
      if (st.stage === 'pour' && isPouring) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(bX + 34, 90, 4, bY + 26 - 90);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(bX + 35, 92 + Math.round((t * 80) % 24), 2, 8);
      }

      // Dynamic fill bar + green dosage zone cleanly beside beaker
      const gaugeX = bX + bW + 4;
      const gaugeTop = bY + 12;
      const gaugeH = bH - 22;
      ctx.fillStyle = 'rgba(6, 12, 9, 0.92)';
      ctx.fillRect(gaugeX, gaugeTop, 10, gaugeH);
      const tTop = Math.round(gaugeTop + gaugeH * (1 - 0.92));
      const tBot = Math.round(gaugeTop + gaugeH * (1 - 0.76));
      ctx.fillStyle = 'rgba(16, 185, 129, 0.45)';
      ctx.fillRect(gaugeX + 1, tTop, 8, Math.max(4, tBot - tTop));
      ctx.fillStyle = '#34D399';
      ctx.fillRect(gaugeX, tTop, 10, 2);
      ctx.fillRect(gaugeX, tBot, 10, 2);
      const pourRatio = st.stage === 'pour' ? st.pourLevel / 100 : 0.84;
      const fillY = Math.round(gaugeTop + gaugeH * (1 - pourRatio));
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(gaugeX + 2, fillY, 6, Math.max(2, gaugeTop + gaugeH - fillY));
      ctx.strokeStyle = st.stage === 'pour' ? '#7DD3FC' : '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(gaugeX + 0.5, gaugeTop + 0.5, 9, gaugeH - 1);

      if (beakerSprite) {
        ctx.drawImage(beakerSprite, bX, bY, bW, bH);
      }
      if (st.stage === 'pour') {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1;
        ctx.strokeRect(bX - 3, bY - 3, bW + 6, bH + 6);
      }

      // === STATION 2 (CENTER): Real 16-bit Retort Stand + Round Boiling Flask + Bunsen ===
      const retortSprite = propsMap['cook-retort'];
      const rX = 136;
      const rY = 104;
      const rW = 108;
      const rH = retortSprite
        ? Math.round((retortSprite.height / retortSprite.width) * rW)
        : 138;

      if (retortSprite) {
        ctx.drawImage(retortSprite, rX, rY, rW, rH);
      }

      // Live animated Bunsen flame & flask overheat tint over the real sprite!
      if (st.stage === 'heat' || st.stage === 'vent') {
        const hot = heatingRef.current || st.stage === 'vent';
        const flameX = rX + Math.round(rW * 0.64);
        const flameBaseY = rY + Math.round(rH * 0.72);
        const fh = hot ? 16 + Math.round(Math.sin(t * 28) * 4) : 6;
        ctx.fillStyle = st.temp > 88 ? '#F43F5E' : hot ? '#38BDF8' : '#F97316';
        ctx.fillRect(flameX - 4, flameBaseY - fh, 8, fh);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(flameX - 2, flameBaseY - Math.max(3, fh - 4), 4, Math.max(3, fh - 4));

        // Effervescent micro-bubbles inside round bulb
        ctx.fillStyle = st.temp > 88 ? '#FDA4AF' : '#E0F2FE';
        const bulbCx = rX + Math.round(rW * 0.66);
        const bulbCy = rY + Math.round(rH * 0.44);
        for (let b = 0; b < 5; b++) {
          const bx = bulbCx - 10 + ((b * 9 + Math.floor(t * 14)) % 20);
          const by = bulbCy + 8 - ((t * 26 + b * 11) % 16);
          ctx.fillRect(bx, by, 2, 2);
        }
      }

      // Clean Precision Mercury Thermometer alongside Retort Stand
      const thX = 252;
      const thY = 126;
      const thH = 114;
      ctx.fillStyle = 'rgba(7, 14, 10, 0.94)';
      ctx.fillRect(thX, thY, 16, thH);
      const zBot = thY + thH - ((72 - 40) / 70) * thH;
      const zTop = thY + thH - ((86 - 40) / 70) * thH;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.fillRect(thX + 2, zTop, 12, zBot - zTop);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(thX + 2, zTop, 12, 2);
      ctx.fillRect(thX + 2, zBot, 12, 2);
      const curTy = Math.round(thY + thH - ((st.temp - 40) / 70) * thH);
      ctx.fillStyle = st.temp >= 72 && st.temp <= 86 ? '#34D399' : st.temp > 88 ? '#FB7185' : '#FBBF24';
      ctx.fillRect(thX - 2, curTy - 2, 20, 4);
      ctx.strokeStyle = st.stage === 'heat' ? '#FBBF24' : '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(thX + 0.5, thY + 0.5, 15, thH - 1);

      // === STATION 3 (TOP-RIGHT): Real 16-bit Brass Pressure Valve Manifold ===
      ctx.fillStyle = 'rgba(9, 18, 13, 0.92)';
      ctx.fillRect(284, 16, 220, 96);
      ctx.strokeStyle = st.stage === 'vent' ? '#38BDF8' : '#23472E';
      ctx.lineWidth = 2;
      ctx.strokeRect(285, 17, 218, 94);

      const valveSprite = propsMap['cook-valve'];
      const shakeX =
        now < valveShakeUntilRef.current ? Math.round(Math.sin(t * 90) * 2) : 0;
      if (valveSprite) {
        const vw = 78;
        const vh = Math.round((valveSprite.height / valveSprite.width) * vw);
        ctx.drawImage(valveSprite, 290 + shakeX, 24, vw, vh);
      }

      ctx.font = '700 11px "Pixelify Sans", monospace';
      ctx.fillStyle = st.stage === 'vent' ? '#7DD3FC' : '#94A3B8';
      ctx.textAlign = 'left';
      ctx.fillText(`PURGE ${st.ventHits}/4`, 374, 34);

      ctx.fillStyle = '#060B08';
      ctx.fillRect(374, 42, 118, 18);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
      ctx.fillRect(374 + Math.round(118 * 0.33), 42, Math.round(118 * 0.34), 18);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(374 + Math.round(118 * 0.33), 42, 2, 18);
      ctx.fillRect(374 + Math.round(118 * 0.67), 42, 2, 18);
      if (st.stage === 'vent') {
        const needleX = Math.round(374 + (st.pressureCursor / 100) * 114);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(needleX, 39, 4, 24);
      }

      for (let v = 0; v < 4; v++) {
        const lit = v < st.ventHits || st.stage === 'break' || st.stage === 'done';
        ctx.fillStyle = lit ? '#34D399' : '#1E293B';
        ctx.fillRect(374 + v * 28, 72, 20, 14);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.strokeRect(374.5 + v * 28, 72.5, 19, 13);
      }

      // === STATION 4 (BOTTOM-RIGHT): Real 16-bit Blue Sky Crystal Tray + Hammer ===
      const traySprite = propsMap['cook-tray'];
      if (traySprite) {
        const tw = 204;
        const th = Math.round((traySprite.height / traySprite.width) * tw);
        ctx.save();
        if (st.stage === 'pour' || st.stage === 'heat') {
          ctx.globalAlpha = 0.45;
        }
        ctx.drawImage(traySprite, TRAY_RECT.x, TRAY_RECT.y + 4, tw, th);
        ctx.restore();
      }

      if (st.stage === 'break' || st.stage === 'done') {
        for (const box of CHUNK_BOXES) {
          const cracked = st.crackedMask[box.idx];
          if (cracked) {
            // Crisp dark crack lines & sparkling micro shards over broken tile
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(box.x + 8, box.y + 12, 16, 2);
            ctx.fillRect(box.x + 14, box.y + 6, 2, 16);
            ctx.fillStyle = '#E0F2FE';
            ctx.fillRect(box.x + 6, box.y + 8, 3, 3);
            ctx.fillRect(box.x + 26, box.y + 18, 3, 3);
          } else {
            // Crisp 4-corner cyan target brackets over uncracked crystal clusters
            ctx.fillStyle = '#BAE6FD';
            ctx.fillRect(box.x + 2, box.y + 2, 5, 2);
            ctx.fillRect(box.x + 2, box.y + 2, 2, 5);
            ctx.fillRect(box.x + box.w - 7, box.y + 2, 5, 2);
            ctx.fillRect(box.x + box.w - 4, box.y + 2, 2, 5);
            ctx.fillRect(box.x + 2, box.y + box.h - 4, 5, 2);
            ctx.fillRect(box.x + 2, box.y + box.h - 7, 2, 5);
            ctx.fillRect(box.x + box.w - 7, box.y + box.h - 4, 5, 2);
            ctx.fillRect(box.x + box.w - 4, box.y + box.h - 7, 2, 5);
          }
        }
      }

      // Real 16-bit ball-peen hammer strike animation!
      if (hammerAnimRef.current && now < hammerAnimRef.current.until) {
        const hammerSprite = propsMap['cook-hammer'];
        const hx = Math.round(hammerAnimRef.current.x);
        const hy = Math.round(hammerAnimRef.current.y);
        if (hammerSprite) {
          const hw = 54;
          const hh = Math.round((hammerSprite.height / hammerSprite.width) * hw);
          ctx.drawImage(hammerSprite, hx - 12, hy - hh + 12, hw, hh);
        } else {
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(hx - 10, hy - 18, 20, 10);
        }
      }

      for (const pt of parts) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [isPouring]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stage === 'pour') {
      setIsPouring(true);
      return;
    }
    if (stage === 'heat') {
      heatingRef.current = true;
      return;
    }
    if (stage === 'vent') {
      handleVentPulse();
      return;
    }
    if (stage === 'break') {
      const canvas = labCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * CW;
      const cy = ((e.clientY - rect.top) / rect.height) * CH;
      const hit = CHUNK_BOXES.find(
        (b) => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h,
      );
      if (hit) {
        crackTile(hit.idx);
      } else {
        crackNextAvailable();
      }
    }
  };

  const handleCanvasPointerUp = () => {
    if (stage === 'pour' && isPouring) {
      finishPour();
    } else if (stage === 'heat') {
      heatingRef.current = false;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.code === 'Space' || e.key === 'Enter' || e.key.toLowerCase() === 'f') {
        e.preventDefault();
        if (stage === 'pour' && !e.repeat) {
          setIsPouring(true);
        } else if (stage === 'heat') {
          heatingRef.current = true;
        } else if (stage === 'vent' && !e.repeat) {
          handleVentPulse();
        } else if (stage === 'break' && !e.repeat) {
          crackNextAvailable();
        } else if (stage === 'done') {
          onComplete(finalPurity);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter' || e.key.toLowerCase() === 'f') {
        if (stage === 'pour') {
          finishPour();
        } else if (stage === 'heat') {
          heatingRef.current = false;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    crackNextAvailable,
    finalPurity,
    finishPour,
    handleVentPulse,
    onCancel,
    onComplete,
    stage,
  ]);

  const tempInZone = temp >= 72 && temp <= 86;
  const crackedCount = crackedMask.filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Synthèse Chimique"
    >
      <div className="pixel-box w-full max-w-2xl p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#23472E] pb-4">
          <div>
            <div className="text-xs font-medium text-amber-300">{locationLabel}</div>
            <h2 className="pixel-text-shadow-sm mt-0.5 font-display text-2xl font-bold text-white">
              Préparation du Crystal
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

        <div className="mt-4 grid grid-cols-4 gap-1.5 font-mono text-[10px]">
          {(['pour', 'heat', 'vent', 'break'] as const).map((s, idx) => {
            const labels = ['1. Dosage', '2. Chauffe', '3. Purge', '4. Plateau'];
            const active = stage === s;
            const passed =
              stage === 'done' ||
              ['pour', 'heat', 'vent', 'break'].indexOf(stage) > idx;
            return (
              <div
                key={s}
                className={`border-2 px-2 py-1 text-center ${
                  passed
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : active
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-[#070D0A] text-slate-500'
                }`}
              >
                {labels[idx]}
              </div>
            );
          })}
        </div>

        <canvas
          ref={labCanvasRef}
          width={CW}
          height={CH}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={handleCanvasPointerUp}
          className="mt-3 block w-full cursor-pointer border-2 border-[#2D5E3C] bg-[#060E09] pixelated"
        />

        <div className="mt-3 border-2 border-[#23472E] bg-[#070D0A] p-4">
          {stage === 'pour' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <PixelUiIcon name="drop" size={15} />
                  <span>{hintText}</span>
                </span>
                <span className="text-sky-300 tabular-nums">{Math.round(pourLevel)} ml</span>
              </div>
              <button
                type="button"
                onPointerDown={() => setIsPouring(true)}
                onPointerUp={finishPour}
                onPointerLeave={() => {
                  if (isPouring) finishPour();
                }}
                className="pixel-btn-active min-h-[44px] w-full px-5 py-2.5 font-mono text-sm font-bold text-white"
              >
                {isPouring
                  ? 'Remplissage... Relâche entre 76 et 92 ml'
                  : 'Maintenir pour verser [Espace]'}
              </button>
            </div>
          )}

          {stage === 'heat' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="flex items-center gap-1.5 text-amber-300">
                  <PixelUiIcon name="flame" size={15} />
                  <span>{hintText}</span>
                </span>
                <span className={`tabular-nums ${tempInZone ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {Math.round(temp)}°C · {Math.min(100, Math.round((heatTimer / 3.0) * 100))}%
                </span>
              </div>
              <div className="h-2.5 w-full border-2 border-[#2D5E3C] bg-[#0A140E]">
                <div
                  className="h-full bg-emerald-400 transition-[width] duration-100"
                  style={{ width: `${Math.min(100, (heatTimer / 3.0) * 100)}%` }}
                />
              </div>
              <button
                type="button"
                onPointerDown={() => (heatingRef.current = true)}
                onPointerUp={() => (heatingRef.current = false)}
                onPointerLeave={() => (heatingRef.current = false)}
                className="pixel-btn-active min-h-[44px] w-full px-5 py-2.5 font-mono text-sm font-bold text-white"
              >
                Maintenir le Bec Bunsen [Espace]
              </button>
            </div>
          )}

          {stage === 'vent' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="flex items-center gap-1.5 text-sky-300">
                  <PixelUiIcon name="wind" size={15} />
                  <span>{hintText}</span>
                </span>
                <span className="text-emerald-300 tabular-nums">{ventHits}/4</span>
              </div>
              <button
                type="button"
                onClick={handleVentPulse}
                className="pixel-btn-active flex min-h-[44px] w-full items-center justify-center gap-2 px-5 py-2.5 font-mono text-sm font-bold text-white"
              >
                <PixelUiIcon name="flask" size={16} />
                <span>Ouvrir la valve de purge [Espace]</span>
              </button>
            </div>
          )}

          {stage === 'break' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="flex items-center gap-1.5 text-sky-300">
                  <PixelUiIcon name="hammer" size={15} />
                  <span>{hintText}</span>
                </span>
                <span className="text-sky-300 tabular-nums">
                  {crackedCount}/{CRYSTAL_TILES} éclats
                </span>
              </div>
              <button
                type="button"
                onClick={crackNextAvailable}
                className="pixel-btn-active flex min-h-[44px] w-full items-center justify-center gap-2 px-5 py-2.5 font-mono text-sm font-bold text-white"
              >
                <PixelUiIcon name="hammer" size={16} />
                <span>Frapper le plateau au marteau [Espace]</span>
              </button>
            </div>
          )}

          {stage === 'done' && (
            <div className="space-y-3 text-center">
              <div className="mx-auto flex justify-center">
                <PixelUiIcon name="check" size={32} />
              </div>
              <div className="pixel-text-shadow-sm text-xl font-bold text-sky-300">
                Crystal prêt · Pureté {finalPurity}%
              </div>
              <p className="text-xs text-slate-300">
                {isFirstCook
                  ? 'Premier lot terminé ! Confie la marchandise à Skinny Pete et Badger dans la rue.'
                  : cashRewardPreview > 0
                    ? `+${gramsRewardPreview} g de stock pur et +$${cashRewardPreview.toLocaleString('fr-FR')} prêts pour votre empire.`
                    : `+${gramsRewardPreview} g de crystal en sac · À revendre à tes dealers ou Tuco.`}
              </p>
              <button
                type="button"
                onClick={() => onComplete(finalPurity)}
                className="pixel-btn-active min-h-[44px] w-full px-5 py-2.5 font-mono text-sm font-bold text-white"
              >
                {isFirstCook
                  ? 'Emporter vers Albuquerque [Espace]'
                  : cashRewardPreview > 0
                    ? `Valider la cuvée (+${gramsRewardPreview} g · +$${cashRewardPreview.toLocaleString('fr-FR')})`
                    : `Emporter le lot (+${gramsRewardPreview} g) [Espace]`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
