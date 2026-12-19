import {
  CHARACTER_PROFILES,
  DIRECTION_ORDER,
  Direction8,
  EmoteType,
  getCharacterSkin,
  getSkinCacheKey,
  HeroAction,
  HeroCharacterId,
  makeTurnaroundSprites,
  SpriteMeta,
} from '../types/hero';

export type SpriteFrameSource = HTMLImageElement | HTMLCanvasElement;

export interface CharacterAnatomy {
  topY: number;
  footY: number;
  neckY: number;
  legStartY: number;
  valleyX: number;
  legMinX: number;
  legMaxX: number;
  headMinX: number;
  headMaxX: number;
  headCenterX: number;
  headWidth: number;
  isStackedProfile: boolean; // true for pure side views (E/W) where legs overlap
}

export interface LoadedSpriteEntry {
  image: SpriteFrameSource;
  anatomy: CharacterAnatomy;
}

export type CharacterSpriteSet = Record<Direction8, LoadedSpriteEntry>;

export interface PoseInput {
  action: HeroAction;
  emote: EmoteType;
  emoteProgress: number;
  phase: number;
  isMoving: boolean;
  showCrystalGlow: boolean;
  accentRgb?: string;
  dir?: Direction8;
  wearMask?: boolean;
  wearHat?: boolean;
  wearShades?: boolean;
}

export interface ComputedPose {
  jumpOffsetY: number;
  crystalFlare: number;
}

export function vectorToDirection8(dx: number, dy: number): Direction8 {
  const angleRad = Math.atan2(dy, dx);
  let deg = (angleRad * 180) / Math.PI + 90;
  if (deg < 0) deg += 360;
  const idx = Math.round(deg / 45) % 8;
  return DIRECTION_ORDER[idx];
}

export function computePoseMetrics(input: PoseInput): ComputedPose {
  let jumpOffsetY = 0;
  let crystalFlare = 0.22 + 0.12 * Math.sin(input.phase * 1.2);

  if (input.emote === 'jump') {
    const p = input.emoteProgress;
    if (p < 0.14) {
      jumpOffsetY = 2;
    } else if (p < 0.84) {
      const t = (p - 0.14) / 0.7;
      const arc = 4 * t * (1 - t);
      jumpOffsetY = -Math.round(54 * arc);
    } else {
      jumpOffsetY = 2;
    }
  } else if (input.emote === 'surge') {
    crystalFlare = 0.35 + 0.9 * Math.sin(input.emoteProgress * Math.PI);
  }

  return { jumpOffsetY, crystalFlare };
}

export const RESPIRATOR_GEAR_SHEET_SRC =
  '/src/assets/images/respirator_gear_sheet_1797588395530.jpg';

type MaskWearSpriteMap = Partial<Record<'S' | 'E' | 'W' | 'SE' | 'SW', HTMLCanvasElement>>;
let cachedMaskWearSprites: MaskWearSpriteMap | null = null;
let pendingMaskWearLoad: Promise<MaskWearSpriteMap> | null = null;

export function loadRespiratorWearables(): Promise<MaskWearSpriteMap> {
  if (cachedMaskWearSprites) return Promise.resolve(cachedMaskWearSprites);
  if (pendingMaskWearLoad) return pendingMaskWearLoad;

  pendingMaskWearLoad = new Promise<MaskWearSpriteMap>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || 1024;
      const h = img.naturalHeight || 576;
      const full = document.createElement('canvas');
      full.width = w;
      full.height = h;
      const fCtx = full.getContext('2d');
      if (!fCtx) {
        cachedMaskWearSprites = {};
        resolve({});
        return;
      }

      fCtx.drawImage(img, 0, 0, w, h);
      const raw = fCtx.getImageData(0, 0, w, h);
      // Outer border BFS white removal (preserve interior goggle lenses before translucency pass)
      const data = raw.data;
      const total = w * h;
      const visited = new Uint8Array(total);
      const q = new Int32Array(total);
      let head = 0;
      let tail = 0;
      const isWhite = (idx: number) => {
        const minC = Math.min(data[idx], data[idx + 1], data[idx + 2]);
        const maxC = Math.max(data[idx], data[idx + 1], data[idx + 2]);
        return minC > 198 && maxC - minC < 32;
      };
      const push = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const p = y * w + x;
        if (visited[p]) return;
        if (isWhite(p * 4)) {
          visited[p] = 1;
          q[tail++] = p;
        }
      };
      for (let x = 0; x < w; x++) {
        push(x, 0);
        push(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        push(0, y);
        push(w - 1, y);
      }
      while (head < tail) {
        const p = q[head++];
        data[p * 4 + 3] = 0;
        const x = p % w;
        const y = (p / w) | 0;
        push(x + 1, y);
        push(x - 1, y);
        push(x, y + 1);
        push(x, y - 1);
      }
      fCtx.putImageData(raw, 0, 0);

      const slicePose = (
        rx1: number,
        ry1: number,
        rx2: number,
        ry2: number,
        strapHoleMaxXFrac: number,
        mirrorX: boolean,
      ): HTMLCanvasElement | undefined => {
        const sx = Math.floor(rx1 * w);
        const sy = Math.floor(ry1 * h);
        const ex = Math.ceil(rx2 * w);
        const ey = Math.ceil(ry2 * h);
        const cw = Math.max(1, ex - sx);
        const ch = Math.max(1, ey - sy);
        const cell = fCtx.getImageData(sx, sy, cw, ch).data;

        let minX = cw;
        let maxX = -1;
        let minY = ch;
        let maxY = -1;
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            if (cell[(y * cw + x) * 4 + 3] > 32) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < minX || maxY < minY) return undefined;

        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        const targetH = 56;
        const scale = Math.min(1, targetH / bh);
        const outW = Math.max(12, Math.round(bw * scale));
        const outH = Math.max(12, Math.round(bh * scale));

        const out = document.createElement('canvas');
        out.width = outW;
        out.height = outH;
        const oCtx = out.getContext('2d');
        if (!oCtx) return undefined;

        oCtx.save();
        oCtx.imageSmoothingEnabled = true;
        oCtx.imageSmoothingQuality = 'high';
        if (mirrorX) {
          oCtx.translate(outW, 0);
          oCtx.scale(-1, 1);
        }
        oCtx.drawImage(full, sx + minX, sy + minY, bw, bh, 0, 0, outW, outH);
        oCtx.restore();

        const oImg = oCtx.getImageData(0, 0, outW, outH);
        const od = oImg.data;
        for (let y = 0; y < outH; y++) {
          const yFrac = y / outH;
          for (let x = 0; x < outW; x++) {
            const idx = (y * outW + x) * 4;
            if (od[idx + 3] < 92) {
              od[idx + 3] = 0;
              continue;
            }
            const xFrac = mirrorX ? 1 - x / outW : x / outW;
            const minC = Math.min(od[idx], od[idx + 1], od[idx + 2]);
            const maxC = Math.max(od[idx], od[idx + 1], od[idx + 2]);
            const isNeutralBright = minC > 212 && maxC - minC < 26;

            if (isNeutralBright && yFrac < 0.45) {
              if (xFrac < strapHoleMaxXFrac) {
                // Trapped white background behind side elastic strap loop -> 100% transparent
                od[idx + 3] = 0;
              } else {
                // Clear polycarbonate goggle glass -> translucent ice-blue tint so eyes shine through!
                od[idx] = 190;
                od[idx + 1] = 232;
                od[idx + 2] = 255;
                od[idx + 3] = 74;
              }
            } else {
              od[idx + 3] = 255;
            }
          }
        }
        oCtx.putImageData(oImg, 0, 0);
        return out;
      };

      const built: MaskWearSpriteMap = {
        S: slicePose(0.01, 0.20, 0.35, 0.86, 0, false),
        E: slicePose(0.34, 0.20, 0.66, 0.86, 0.56, false),
        W: slicePose(0.34, 0.20, 0.66, 0.86, 0.56, true),
        SE: slicePose(0.66, 0.20, 0.99, 0.86, 0.34, false),
        SW: slicePose(0.66, 0.20, 0.99, 0.86, 0.34, true),
      };
      cachedMaskWearSprites = built;
      resolve(built);
    };
    img.onerror = () => {
      cachedMaskWearSprites = {};
      resolve({});
    };
    img.src = RESPIRATOR_GEAR_SHEET_SRC;
  });

  return pendingMaskWearLoad;
}

function drawHeadWearables256(
  ctx: CanvasRenderingContext2D,
  dir: Direction8,
  anatomy: CharacterAnatomy,
  ox: number,
  oy: number,
  wearMask: boolean,
  wearHat: boolean,
  wearShades: boolean,
) {
  const headH = Math.max(28, anatomy.neckY - anatomy.topY);
  const eyeY = Math.round(oy + anatomy.topY + headH * 0.45);
  const mouthY = Math.round(oy + anatomy.topY + headH * 0.72);
  const isBack = dir === 'N' || dir === 'NE' || dir === 'NW';

  const hMinX = ox + anatomy.headMinX;
  const hMaxX = ox + anatomy.headMaxX;
  const hW = Math.max(22, anatomy.headWidth);
  const hCx = ox + anatomy.headCenterX;

  // Face center shifts naturally toward the looking angle on 3/4 poses
  const faceShift =
    dir === 'SE' || dir === 'NE'
      ? Math.round(hW * 0.1)
      : dir === 'SW' || dir === 'NW'
        ? -Math.round(hW * 0.1)
        : 0;
  const cx = Math.round(hCx + faceShift);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // --- Lab Goggles (translucent) + 3M Charcoal Twin-Cartridge Respirator Mask ---
  if (wearMask) {
    const spriteGear =
      dir === 'S' || dir === 'E' || dir === 'W' || dir === 'SE' || dir === 'SW'
        ? cachedMaskWearSprites?.[dir]
        : undefined;

    if (isBack) {
      // Dark elastic straps wrapping cleanly behind head width
      ctx.fillStyle = '#0A0D12';
      ctx.fillRect(hMinX + 1, eyeY - 1, hW - 2, 2);
      ctx.fillRect(hMinX + 2, mouthY - 1, hW - 4, 2);
    } else if (spriteGear) {
      const targetW =
        dir === 'S'
          ? Math.round(hW * 1.12)
          : dir === 'SE' || dir === 'SW'
            ? Math.round(hW * 1.15)
            : Math.round(hW * 1.16);
      const targetH = Math.round((spriteGear.height / spriteGear.width) * targetW);
      const drawY = Math.round(eyeY - targetH * 0.25);
      const drawX =
        dir === 'E'
          ? Math.round(hMaxX - targetW * 0.78)
          : dir === 'W'
            ? Math.round(hMinX - targetW * 0.22)
            : Math.round(cx - targetW / 2);

      ctx.drawImage(spriteGear, drawX, drawY, targetW, targetH);
    } else if (dir === 'E' || dir === 'W') {
      const isEast = dir === 'E';
      const frontX = isEast ? hMaxX : hMinX;
      // Thin dark head straps
      ctx.fillStyle = '#111827';
      ctx.fillRect(hMinX + 1, eyeY - 1, hW - 2, 2);
      ctx.fillRect(hMinX + 2, mouthY, hW - 4, 2);

      // Subtle translucent safety goggles on front profile edge (eyes remain visible)
      const gx = isEast ? frontX - 9 : frontX;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(gx, eyeY - 3, 9, 1);
      ctx.fillRect(gx, eyeY + 2, 9, 1);
      ctx.fillRect(isEast ? gx + 8 : gx, eyeY - 3, 1, 6);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
      ctx.fillRect(gx + 1, eyeY - 2, 7, 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(gx + 2, eyeY - 2, 2, 1);

      // Molded charcoal 3M facepiece + round cheek filter cartridge (matches chem sheet art)
      const rx = isEast ? frontX - 6 : frontX - 1;
      ctx.fillStyle = '#0A0D12';
      ctx.fillRect(rx, mouthY - 3, 8, 8);
      ctx.fillStyle = '#1F2730';
      ctx.fillRect(rx + 1, mouthY - 2, 6, 6);
      ctx.fillStyle = '#3B4554';
      ctx.fillRect(isEast ? rx + 5 : rx + 1, mouthY - 1, 2, 3);

      // Ribbed round charcoal filter canister seated on cheek
      const fx = isEast ? frontX - 11 : frontX + 3;
      ctx.fillStyle = '#0A0D12';
      ctx.fillRect(fx + 1, mouthY - 2, 6, 7);
      ctx.fillRect(fx, mouthY - 1, 8, 5);
      ctx.fillStyle = '#27303B';
      ctx.fillRect(fx + 1, mouthY - 1, 6, 5);
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(fx + 2, mouthY, 4, 1);
      ctx.fillRect(fx + 2, mouthY + 2, 4, 1);
    } else {
      // Front (S) or 3/4 (SE / SW)
      const goggleW = Math.min(hW - 2, 22);
      const halfG = Math.floor(goggleW / 2);

      // Elastic strap along temples
      ctx.fillStyle = '#111827';
      ctx.fillRect(hMinX + 1, eyeY - 1, hW - 2, 2);

      // Clear translucent polycarbonate goggles frame (top/bottom thin rim so eyes shine through)
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(cx - halfG, eyeY - 3, goggleW, 1); // top brow bar
      ctx.fillRect(cx - halfG, eyeY + 2, halfG - 1, 1); // left lower rim
      ctx.fillRect(cx + 2, eyeY + 2, halfG - 1, 1); // right lower rim
      ctx.fillRect(cx - halfG, eyeY - 3, 1, 6); // left temple
      ctx.fillRect(cx + halfG - 1, eyeY - 3, 1, 6); // right temple
      ctx.fillRect(cx - 1, eyeY - 2, 2, 3); // nose bridge

      // Translucent tinted glass lenses + crisp white glint
      ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.fillRect(cx - halfG + 1, eyeY - 2, halfG - 2, 4);
      ctx.fillRect(cx + 1, eyeY - 2, halfG - 2, 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(cx - halfG + 2, eyeY - 2, 2, 1);
      ctx.fillRect(cx + 2, eyeY - 2, 2, 1);

      // Sculpted dark charcoal 3M facepiece (nose cup + central exhale valve)
      ctx.fillStyle = '#0A0D12';
      ctx.fillRect(cx - 5, mouthY - 4, 10, 2);
      ctx.fillRect(cx - 6, mouthY - 2, 12, 7);
      ctx.fillRect(cx - 4, mouthY + 5, 8, 2);

      // Molded matte charcoal silicone shell & bevel highlights
      ctx.fillStyle = '#222933';
      ctx.fillRect(cx - 5, mouthY - 2, 10, 6);
      ctx.fillStyle = '#333D4B';
      ctx.fillRect(cx - 4, mouthY - 3, 8, 3);

      // Central circular exhalation valve grill
      ctx.fillStyle = '#11161D';
      ctx.fillRect(cx - 2, mouthY, 4, 4);
      ctx.fillStyle = '#4B5563';
      ctx.fillRect(cx - 1, mouthY + 1, 2, 2);

      // Twin round charcoal filter cartridges angled on cheeks (matches official chem art)
      for (const side of [-1, 1] as const) {
        const fx = side < 0 ? cx - 12 : cx + 5;
        // Stepped octagon outline (#0A0D12)
        ctx.fillStyle = '#0A0D12';
        ctx.fillRect(fx + 1, mouthY - 2, 5, 7);
        ctx.fillRect(fx, mouthY - 1, 7, 5);
        // Dark ribbed canister body
        ctx.fillStyle = '#1F2730';
        ctx.fillRect(fx + 1, mouthY - 1, 5, 5);
        // Inner circular grill vents
        ctx.fillStyle = '#3B4554';
        ctx.fillRect(fx + 2, mouthY, 3, 1);
        ctx.fillRect(fx + 2, mouthY + 2, 3, 1);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(fx + 3, mouthY + 1, 1, 1);
      }
    }
  } else if (wearShades && !isBack) {
    // Heisenberg dark sunglasses fitted to head
    if (dir === 'E' || dir === 'W') {
      const frontX = dir === 'E' ? hMaxX : hMinX;
      const gx = dir === 'E' ? frontX - 9 : frontX;
      ctx.fillStyle = '#020617';
      ctx.fillRect(gx, eyeY - 2, 9, 4);
      ctx.fillRect(hMinX + 2, eyeY - 1, hW - 4, 2);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(gx + 2, eyeY - 1, 3, 1);
    } else {
      const shadeW = Math.min(hW - 2, 20);
      const halfS = Math.floor(shadeW / 2);
      ctx.fillStyle = '#020617';
      ctx.fillRect(cx - halfS, eyeY - 2, shadeW, 4);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cx - halfS + 1, eyeY - 1, halfS - 2, 2);
      ctx.fillRect(cx + 1, eyeY - 1, halfS - 2, 2);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(cx - halfS + 2, eyeY - 1, 2, 1);
      ctx.fillRect(cx + 2, eyeY - 1, 2, 1);
    }
  }

  // --- Heisenberg Black Pork-Pie Hat (seated down on upper brow, wide contoured brim) ---
  if (wearHat) {
    const brimY = Math.round(oy + anatomy.topY + headH * 0.24);
    const crownW = Math.round(hW * 0.96);
    const brimW = Math.round(hW * 1.48);
    const crownH = 12;

    const cLeft = Math.round(hCx - crownW / 2);
    const bLeft = Math.round(hCx - brimW / 2);

    // Outer pixel silhouette of pork-pie crown (stepped rounded top)
    ctx.fillStyle = '#020617';
    ctx.fillRect(cLeft + 2, brimY - crownH - 1, crownW - 4, 2);
    ctx.fillRect(cLeft, brimY - crownH + 1, crownW, crownH - 1);
    // Crown body
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cLeft + 2, brimY - crownH, crownW - 4, crownH - 2);
    ctx.fillRect(cLeft + 1, brimY - crownH + 1, crownW - 2, crownH - 3);
    // Subtle top dent & edge highlight
    ctx.fillStyle = '#475569';
    ctx.fillRect(cLeft + 3, brimY - crownH + 1, crownW - 6, 2);
    // Dark hatband ribbon
    ctx.fillStyle = '#090D16';
    ctx.fillRect(cLeft + 1, brimY - 4, crownW - 2, 3);

    // Contoured wide pork-pie brim
    ctx.fillStyle = '#020617';
    ctx.fillRect(bLeft + 2, brimY - 2, brimW - 4, 5);
    ctx.fillRect(bLeft, brimY - 1, brimW, 3);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(bLeft + 2, brimY - 1, brimW - 4, 3);
    ctx.fillStyle = '#334155';
    ctx.fillRect(bLeft + 4, brimY - 1, brimW - 8, 1);
  }

  ctx.restore();
}

/**
 * Clean, zero-rotation, integer-aligned 2D pixel-art character animator.
 * Uses each character's measured anatomical bounds (neckY, legStartY, valleyX, legMinX..legMaxX)
 * so briefcases/jackets/hoodies are never sliced and pixels never suffer diagonal rotation blur.
 */
export function renderPosedHero256(
  ctx: CanvasRenderingContext2D,
  entry: LoadedSpriteEntry,
  meta: SpriteMeta,
  input: PoseInput,
) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const { image: img, anatomy } = entry;
  const { action, emote, emoteProgress, phase, isMoving, showCrystalGlow } = input;
  const effectiveMove = isMoving || action === 'walk' || action === 'run' || action === 'spin';
  const isRun = action === 'run';

  const metrics = computePoseMetrics(input);

  // Snap continuous phase into crisp 12-step animation cadence for authentic pixel-art rhythm
  const cycleNorm = (((phase / (Math.PI * 2)) % 1) + 1) % 1;
  const stepCount = effectiveMove ? 12 : 8;
  const snappedPhase = (Math.floor(cycleNorm * stepCount) / stepCount) * Math.PI * 2;
  const prevSnappedPhase =
    (((Math.floor(cycleNorm * stepCount) - 1 + stepCount) % stepCount) / stepCount) *
    Math.PI *
    2;

  // Animator's Survival Kit weight-settled vertical bob:
  // Contact (0) -> Down (+1/+2) -> Passing (-1/-2) -> High (-2/-3)
  let bodyBobY = 0;
  let headBobY = 0;
  let bodyShiftX = 0;

  if (emote === 'jump') {
    const p = emoteProgress;
    if (p < 0.14) {
      bodyBobY = 2;
      headBobY = 3;
    } else if (p >= 0.84) {
      bodyBobY = 2;
      headBobY = 3;
    }
  } else if (effectiveMove) {
    // 2x frequency bounce (once per footstep)
    const stepWave = Math.sin(snappedPhase * 2);
    const prevWave = Math.sin(prevSnappedPhase * 2);
    const amp = isRun ? 2.6 : 1.6;
    // Asymmetric: positive = settle down (+1..+2), negative = passing rise (-2..-3)
    bodyBobY = Math.round(-stepWave * amp);
    headBobY = Math.round(-prevWave * amp);
    // Subtle crisp 1px horizontal weight shift per step
    bodyShiftX = Math.round(Math.sin(snappedPhase) * (isRun ? 1.4 : 0.8));
  } else {
    // Calm crisp 1px pixel-art idle breathing
    const breath = Math.sin(snappedPhase);
    bodyBobY = breath > 0.45 ? -1 : 0;
    headBobY = breath > 0.65 ? -1 : 0;
  }

  // Emote modifiers (pure crisp integer offsets)
  let nodOffsetY = 0;
  if (emote === 'tiphat') {
    const env = Math.sin(emoteProgress * Math.PI);
    nodOffsetY = Math.round(env * 3);
  }

  let surgeLiftY = 0;
  let surgeJitterX = 0;
  if (emote === 'surge') {
    const env = Math.sin(emoteProgress * Math.PI);
    surgeLiftY = -Math.round(env * 4);
    surgeJitterX = env > 0.2 ? Math.round(Math.sin(emoteProgress * 44) * 1.2) : 0;
  }

  const rootY = metrics.jumpOffsetY + surgeLiftY;
  const rootX = surgeJitterX;

  const legTop = anatomy.legStartY;
  const legH = 256 - legTop;

  // --- 1. LEGS & FEET ---
  if (emote === 'jump') {
    const p = emoteProgress;
    const airborne = p > 0.14 && p < 0.84 ? Math.sin(((p - 0.14) / 0.7) * Math.PI) : 0;
    const tuckY = -Math.round(airborne * 6);
    ctx.drawImage(img, 0, legTop, 256, legH, rootX, rootY + legTop + tuckY, 256, legH);
  } else if (effectiveMove && anatomy.isStackedProfile) {
    // Pure side profile (E / W): 2 distinct shaded legs scissoring cleanly with scanline-stepped integer offsets (ZERO rotation!)
    const strideMax = isRun ? 9 : 6;
    const liftMax = isRun ? 6 : 4;

    const swing = Math.sin(snappedPhase);
    const frontFootX = Math.round(swing * strideMax);
    const rearFootX = Math.round(-swing * strideMax);

    const frontLiftY = -Math.round(Math.max(0, Math.cos(snappedPhase)) * liftMax);
    const rearLiftY = -Math.round(Math.max(0, -Math.cos(snappedPhase)) * liftMax);

    const cropX = Math.max(0, anatomy.legMinX - 4);
    const cropW = Math.min(256 - cropX, anatomy.legMaxX - anatomy.legMinX + 8);
    const stripCount = 4;
    const stripH = Math.ceil(legH / stripCount);

    const drawScissoredLeg = (footDx: number, liftDy: number, darken: boolean) => {
      ctx.save();
      if (darken) {
        ctx.filter = 'brightness(0.76)';
      }
      for (let s = 0; s < stripCount; s++) {
        const sy = legTop + s * stripH;
        const sh = Math.min(stripH, 256 - sy);
        if (sh <= 0) break;
        // 0px shift at hip/knee top -> full stride at boot bottom so hip seam is 100% locked!
        const frac = s / (stripCount - 1);
        const stripDx = Math.round(footDx * frac);
        const stripDy = Math.round(liftDy * frac);
        ctx.drawImage(
          img,
          cropX,
          sy,
          cropW,
          sh,
          rootX + cropX + stripDx,
          rootY + sy + stripDy,
          cropW,
          sh,
        );
      }
      ctx.restore();
    };

    // Draw whichever leg is back-swinging first (shaded), then front-swinging leg on top
    if (swing >= 0) {
      drawScissoredLeg(rearFootX, rearLiftY, true);
      drawScissoredLeg(frontFootX, frontLiftY, false);
    } else {
      drawScissoredLeg(frontFootX, frontLiftY, true);
      drawScissoredLeg(rearFootX, rearLiftY, false);
    }
  } else if (effectiveMove) {
    // Bilateral & 3/4 views (N, S, NE, NW, SE, SW):
    // Left and Right legs separated cleanly at anatomy.valleyX with depth shading & tuck
    const liftMax = isRun ? 6 : 4;
    const stepShiftMax = isRun ? 2 : 1;
    const sinP = Math.sin(snappedPhase);

    const liftL = -Math.round(Math.max(0, sinP) * liftMax);
    const liftR = -Math.round(Math.max(0, -sinP) * liftMax);

    // Subtle outward/inward stride nudge
    const dxL = -Math.round(Math.cos(snappedPhase) * stepShiftMax);
    const dxR = Math.round(Math.cos(snappedPhase) * stepShiftMax);

    const split = anatomy.valleyX;

    const drawHalfLeg = (
      sx: number,
      sw: number,
      dx: number,
      dy: number,
      isBackStep: boolean,
    ) => {
      if (sw <= 0) return;
      ctx.save();
      if (isBackStep) {
        ctx.filter = 'brightness(0.87)';
      }
      // 2-strip leg tuck: upper half moves half, boot half moves full
      const midH = Math.floor(legH * 0.45);
      const botH = legH - midH;
      ctx.drawImage(
        img,
        sx,
        legTop,
        sw,
        midH,
        rootX + sx + Math.round(dx * 0.5),
        rootY + legTop + Math.round(dy * 0.5),
        sw,
        midH,
      );
      ctx.drawImage(
        img,
        sx,
        legTop + midH,
        sw,
        botH,
        rootX + sx + dx,
        rootY + legTop + midH + dy,
        sw,
        botH,
      );
      ctx.restore();
    };

    // Draw slightly shaded trailing leg first, crisp planted/advancing leg second
    if (sinP >= 0) {
      drawHalfLeg(0, split, dxL, liftL, true);
      drawHalfLeg(split, 256 - split, dxR, liftR, false);
    } else {
      drawHalfLeg(split, 256 - split, dxR, liftR, true);
      drawHalfLeg(0, split, dxL, liftL, false);
    }
  } else {
    // Idle: rock-solid planted legs
    ctx.drawImage(img, 0, legTop, 256, legH, rootX, rootY + legTop, 256, legH);
  }

  // --- 2. TORSO, ARMS, JACKET & BRIEFCASE/BAG (y: neckY .. legTop + 5) ---
  // Overlap legTop by 5px so lifting legs tuck cleanly behind trousers/coat with ZERO gap!
  const torsoTop = anatomy.neckY;
  const torsoBottom = Math.min(256, legTop + 5);
  const torsoH = torsoBottom - torsoTop;

  ctx.drawImage(
    img,
    0,
    torsoTop,
    256,
    torsoH,
    rootX + bodyShiftX,
    rootY + torsoTop + bodyBobY,
    256,
    torsoH,
  );

  // Subtle bag/crystal aura glow
  if (showCrystalGlow && meta.crystalAnchor) {
    const cx = rootX + bodyShiftX + meta.crystalAnchor.x;
    const cy = rootY + bodyBobY + meta.crystalAnchor.y;
    const radius = 20 + metrics.crystalFlare * 24;
    const rgb = input.accentRgb ?? '56, 189, 248';
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    grad.addColorStop(0, `rgba(${rgb}, ${Math.min(0.82, 0.25 + metrics.crystalFlare * 0.42)})`);
    grad.addColorStop(0.45, `rgba(${rgb}, ${Math.min(0.4, 0.1 + metrics.crystalFlare * 0.22)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- 3. HEAD & HAT (y: 0 .. neckY + 4) ---
  // 4px neck collar overlap ensures zero gap between head and shirt during bob/nod!
  const headH = Math.min(256, anatomy.neckY + 4);
  const headDrawX = rootX + bodyShiftX;
  const headDrawY = rootY + headBobY + nodOffsetY;
  ctx.drawImage(
    img,
    0,
    0,
    256,
    headH,
    headDrawX,
    headDrawY,
    256,
    headH,
  );

  if (input.wearMask || input.wearHat || input.wearShades) {
    drawHeadWearables256(
      ctx,
      input.dir ?? meta.direction,
      anatomy,
      headDrawX,
      headDrawY,
      Boolean(input.wearMask),
      Boolean(input.wearHat),
      Boolean(input.wearShades),
    );
  }

  ctx.restore();
}

let portraitOffscreen: HTMLCanvasElement | null = null;

/**
 * Renders a crisp close-up Head & Upper Shoulders portrait inside a dialogue frame
 * instead of shrinking the entire 256x256 full-body sprite.
 */
export function renderPortraitBust(
  targetCtx: CanvasRenderingContext2D,
  targetW: number,
  targetH: number,
  entry: LoadedSpriteEntry,
  meta: SpriteMeta,
  input: PoseInput,
) {
  if (!portraitOffscreen) {
    portraitOffscreen = document.createElement('canvas');
    portraitOffscreen.width = 256;
    portraitOffscreen.height = 256;
  }
  const oCtx = portraitOffscreen.getContext('2d');
  if (!oCtx) return;

  oCtx.clearRect(0, 0, 256, 256);
  renderPosedHero256(oCtx, entry, meta, input);

  const { anatomy } = entry;
  const headH = Math.max(28, anatomy.neckY - anatomy.topY);
  const topPad = input.wearHat ? 15 : 8;
  const cropSize = Math.min(118, Math.max(66, Math.round(headH * 1.72)));
  const sx = Math.max(
    0,
    Math.min(256 - cropSize, Math.round(anatomy.headCenterX - cropSize / 2)),
  );
  const sy = Math.max(
    0,
    Math.min(256 - cropSize, Math.round(anatomy.topY - topPad)),
  );

  targetCtx.save();
  targetCtx.imageSmoothingEnabled = false;
  targetCtx.clearRect(0, 0, targetW, targetH);

  // Subtle dark slate vignette behind the bust
  targetCtx.fillStyle = '#07110C';
  targetCtx.fillRect(0, 0, targetW, targetH);
  targetCtx.fillStyle = '#0C1E14';
  targetCtx.fillRect(4, 4, targetW - 8, targetH - 8);

  targetCtx.drawImage(
    portraitOffscreen,
    sx,
    sy,
    cropSize,
    cropSize,
    0,
    0,
    targetW,
    targetH,
  );
  targetCtx.restore();
}

/**
 * 3-Stage Surgical White Background Polisher:
 * 1) Outer border BFS flood-fill for white/off-white background
 * 2) Enclosed pure-white pocket removal (arm-to-torso gaps, briefcase handles, leg triangles)
 * 3) Edge de-halo stripping light JPEG matte bleed outside dark outlines
 */
export function polishWhiteBackgroundInPlace(
  data: Uint8ClampedArray,
  width: number,
  height: number,
) {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isOuterWhite = (idx4: number) => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC > 192 && maxC - minC < 36;
  };

  const pushOuter = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    if (isOuterWhite(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    pushOuter(x, 0);
    pushOuter(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushOuter(0, y);
    pushOuter(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    data[p * 4 + 3] = 0;
    const x = p % width;
    const y = (p / width) | 0;
    pushOuter(x + 1, y);
    pushOuter(x - 1, y);
    pushOuter(x, y + 1);
    pushOuter(x, y - 1);
  }

  // Measure active character vertical span to protect face/eyes/white hats while cleaning all body gaps
  let charTopY = height;
  let charBotY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 0) {
        if (y < charTopY) charTopY = y;
        if (y > charBotY) charBotY = y;
      }
    }
  }
  const upperHeadCutoff =
    charBotY > charTopY
      ? Math.round(charTopY + (charBotY - charTopY) * 0.22)
      : Math.round(height * 0.21);

  // Stage 2: Enclosed pure/off-white background pockets (armpits, briefcase handles, crutches, leg loops)
  const pocketVisited = new Uint8Array(total);
  const compPixels: number[] = [];
  const borderPixels: number[] = [];
  const pQueue = new Int32Array(total);

  const isPocketWhite = (idx4: number) => {
    if (data[idx4 + 3] === 0) return false;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC >= 216 && maxC - minC <= 24;
  };

  for (let start = 0; start < total; start++) {
    if (pocketVisited[start] || !isPocketWhite(start * 4)) continue;

    let pHead = 0;
    let pTail = 0;
    compPixels.length = 0;
    borderPixels.length = 0;
    pocketVisited[start] = 1;
    pQueue[pTail++] = start;

    let minY = height;
    let maxCoreLum = 0;

    while (pHead < pTail) {
      const p = pQueue[pHead++];
      compPixels.push(p);
      const idx = p * 4;
      const lumHere = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
      if (lumHere > maxCoreLum) maxCoreLum = lumHere;

      const x = p % width;
      const y = (p / width) | 0;
      if (y < minY) minY = y;

      const neighbors = [
        y > 0 ? p - width : -1,
        y < height - 1 ? p + width : -1,
        x > 0 ? p - 1 : -1,
        x < width - 1 ? p + 1 : -1,
      ];

      for (let k = 0; k < 4; k++) {
        const np = neighbors[k];
        if (np < 0 || pocketVisited[np]) continue;
        const nIdx = np * 4;
        if (data[nIdx + 3] === 0) continue;

        if (isPocketWhite(nIdx)) {
          pocketVisited[np] = 1;
          pQueue[pTail++] = np;
        } else {
          borderPixels.push(np);
        }
      }
    }

    if (minY < upperHeadCutoff || compPixels.length < 2 || maxCoreLum < 228) {
      continue;
    }

    // Check up to 2px outward from each border pixel for dark sprite outlines (handles JPEG AA ring)
    let darkNearBorder = 0;
    for (let i = 0; i < borderPixels.length; i++) {
      const bp = borderPixels[i];
      const bx = bp % width;
      const by = (bp / width) | 0;
      let foundDark = false;
      for (let dy = -2; dy <= 2 && !foundDark; dy++) {
        const ny = by + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = bx + dx;
          if (nx < 0 || nx >= width) continue;
          const nIdx = (ny * width + nx) * 4;
          if (data[nIdx + 3] === 0) continue;
          const lum = (data[nIdx] + data[nIdx + 1] + data[nIdx + 2]) / 3;
          if (lum < 110) {
            foundDark = true;
            break;
          }
        }
      }
      if (foundDark) darkNearBorder++;
    }

    const darkRatio = borderPixels.length > 0 ? darkNearBorder / borderPixels.length : 0;
    if (darkRatio >= 0.48) {
      for (let i = 0; i < compPixels.length; i++) {
        data[compPixels[i] * 4 + 3] = 0;
      }
    }
  }

  // Stage 3: 3-pass de-halo around dark outlines
  dehaloEdgesInPlace(data, width, height);
}

function dehaloEdgesInPlace(
  data: Uint8ClampedArray,
  width: number,
  height: number,
) {
  const toErase: number[] = [];
  for (let pass = 0; pass < 3; pass++) {
    toErase.length = 0;
    const lumThresh = pass === 0 ? 136 : pass === 1 ? 162 : 184;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        const idx = p * 4;
        if (data[idx + 3] === 0) continue;

        const touchesTransparent =
          data[((y - 1) * width + x) * 4 + 3] === 0 ||
          data[((y + 1) * width + x) * 4 + 3] === 0 ||
          data[(y * width + (x - 1)) * 4 + 3] === 0 ||
          data[(y * width + (x + 1)) * 4 + 3] === 0;

        if (!touchesTransparent) continue;

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        const sat = maxC - minC;

        if (minC > lumThresh && sat < 38) {
          toErase.push(idx);
        } else if (pass === 2 && minC > 102 && sat < 28) {
          data[idx] = Math.round(r * 0.4);
          data[idx + 1] = Math.round(g * 0.4);
          data[idx + 2] = Math.round(b * 0.4);
        }
      }
    }

    for (let i = 0; i < toErase.length; i++) {
      data[toErase[i] + 3] = 0;
    }
  }
}

/**
 * Inspects a normalized 256x256 character canvas to extract exact anatomical landmarks:
 * topY, footY, neckY (narrowest collar row), legStartY (below bags/hands), valleyX (between legs),
 * and whether the pose is a stacked side profile (E/W).
 */
export function measureAnatomy256(
  canvas: SpriteFrameSource,
  dir: Direction8,
): CharacterAnatomy {
  const temp = document.createElement('canvas');
  temp.width = 256;
  temp.height = 256;
  const ctx = temp.getContext('2d');
  if (!ctx) {
    return {
      topY: 16,
      footY: 243,
      neckY: 64,
      legStartY: 196,
      valleyX: 128,
      legMinX: 100,
      legMaxX: 156,
      headMinX: 112,
      headMaxX: 144,
      headCenterX: 128,
      headWidth: 32,
      isStackedProfile: dir === 'E' || dir === 'W',
    };
  }
  ctx.drawImage(canvas, 0, 0);
  const data = ctx.getImageData(0, 0, 256, 256).data;

  // Row widths
  let topY = 255;
  let footY = 0;
  const rowWidth = new Int16Array(256);
  const rowMinX = new Int16Array(256).fill(256);
  const rowMaxX = new Int16Array(256).fill(0);

  for (let y = 0; y < 256; y++) {
    let minX = 256;
    let maxX = -1;
    for (let x = 0; x < 256; x++) {
      if (data[(y * 256 + x) * 4 + 3] > 32) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    if (maxX >= minX) {
      if (y < topY) topY = y;
      if (y > footY) footY = y;
      rowMinX[y] = minX;
      rowMaxX[y] = maxX;
      rowWidth[y] = maxX - minX + 1;
    }
  }

  const charH = Math.max(80, footY - topY);

  // Find neckY: narrowest silhouette row in [topY + 0.17*H, topY + 0.30*H]
  const neckSearchTop = Math.round(topY + charH * 0.17);
  const neckSearchBot = Math.round(topY + charH * 0.3);
  let neckY = Math.round(topY + charH * 0.23);
  let minNeckW = 999;
  for (let y = neckSearchTop; y <= neckSearchBot; y++) {
    if (rowWidth[y] > 10 && rowWidth[y] < minNeckW) {
      minNeckW = rowWidth[y];
      neckY = y;
    }
  }

  // Lower leg zone: safely below hands/briefcases (~80% down from topY)
  const legStartY = Math.min(footY - 24, Math.round(topY + charH * 0.8));

  // Measure lower leg span & column density in [legStartY + 4 .. footY - 4]
  const scanTop = Math.min(footY - 6, legStartY + 4);
  const scanBot = Math.max(scanTop + 4, footY - 4);
  const colCounts = new Int16Array(256);
  let legMinX = 256;
  let legMaxX = 0;

  for (let x = 50; x <= 206; x++) {
    let cnt = 0;
    for (let y = scanTop; y <= scanBot; y++) {
      if (data[(y * 256 + x) * 4 + 3] > 32) cnt++;
    }
    colCounts[x] = cnt;
    if (cnt > 2) {
      if (x < legMinX) legMinX = x;
      if (x > legMaxX) legMaxX = x;
    }
  }

  const legW = Math.max(1, legMaxX - legMinX + 1);
  const isStackedProfile = (dir === 'E' || dir === 'W') && legW <= 54;

  // Find valleyX between left & right legs (minimum density near center of leg span)
  const legMid = Math.round((legMinX + legMaxX) / 2);
  let valleyX = legMid;
  let bestScore = 99999;
  const searchRadius = Math.min(18, Math.floor(legW * 0.32));
  for (let x = legMid - searchRadius; x <= legMid + searchRadius; x++) {
    // Prefer low pixel count and closeness to legMid
    const score = colCounts[x] * 4 + Math.abs(x - legMid) * 0.4;
    if (score < bestScore) {
      bestScore = score;
      valleyX = x;
    }
  }

  // Measure exact head bounding box in [topY + 4 .. neckY - 3]
  const hScanTop = Math.min(neckY - 2, topY + 5);
  const hScanBot = Math.max(hScanTop + 4, neckY - 3);
  let headMinX = 256;
  let headMaxX = 0;
  for (let y = hScanTop; y <= hScanBot; y++) {
    if (rowWidth[y] > 4) {
      if (rowMinX[y] < headMinX) headMinX = rowMinX[y];
      if (rowMaxX[y] > headMaxX) headMaxX = rowMaxX[y];
    }
  }
  if (headMaxX <= headMinX) {
    headMinX = 112;
    headMaxX = 144;
  }
  const headWidth = Math.max(18, headMaxX - headMinX + 1);
  const headCenterX = Math.round((headMinX + headMaxX) / 2);

  return {
    topY,
    footY,
    neckY,
    legStartY,
    valleyX,
    legMinX,
    legMaxX,
    headMinX,
    headMaxX,
    headCenterX,
    headWidth,
    isStackedProfile,
  };
}

/**
 * High-quality downscale from cleaned source canvas into a razor-sharp 256x256 transparent sprite.
 * Uses smooth downsampling + crisp alpha threshold + edge de-halo so 1px outlines never drop or fuzz.
 */
export function downsampleCleanRegionTo256(
  srcCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  scaleFactor: number,
  mirrorHorizontal: boolean,
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = 256;
  out.height = 256;
  const oCtx = out.getContext('2d');
  if (!oCtx || sw <= 0 || sh <= 0) return out;

  const drawW = Math.round(sw * scaleFactor);
  const drawH = Math.round(sh * scaleFactor);
  const destX = Math.round(128 - drawW / 2);
  const destY = Math.round(243 - drawH);

  oCtx.save();
  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  if (mirrorHorizontal) {
    oCtx.translate(256, 0);
    oCtx.scale(-1, 1);
  }
  oCtx.drawImage(srcCanvas, sx, sy, sw, sh, destX, destY, drawW, drawH);
  oCtx.restore();

  // Snap alpha to crisp 0 or 255 and strip any downscaled white halo
  const imgData = oCtx.getImageData(0, 0, 256, 256);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 96) {
      d[i + 3] = 0;
    } else {
      d[i + 3] = 255;
    }
  }
  dehaloEdgesInPlace(d, 256, 256);
  oCtx.putImageData(imgData, 0, 0);

  return out;
}

function buildPolishedIndividual256(
  img: HTMLImageElement,
  dir: Direction8,
  mirrorHorizontal: boolean,
): LoadedSpriteEntry {
  const w = img.naturalWidth || 1024;
  const h = img.naturalHeight || 1024;
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wCtx = work.getContext('2d');
  if (!wCtx) {
    return {
      image: work,
      anatomy: measureAnatomy256(work, dir),
    };
  }

  wCtx.drawImage(img, 0, 0, w, h);
  const imgData = wCtx.getImageData(0, 0, w, h);
  polishWhiteBackgroundInPlace(imgData.data, w, h);
  wCtx.putImageData(imgData, 0, 0);

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  const data = imgData.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const sh = Math.max(1, maxY - minY + 1);
  const sw = Math.max(1, maxX - minX + 1);
  const out = downsampleCleanRegionTo256(
    work,
    minX,
    minY,
    sw,
    sh,
    225 / sh,
    mirrorHorizontal,
  );

  return {
    image: out,
    anatomy: measureAnatomy256(out, dir),
  };
}

function extractTurnaround8Directions(img: HTMLImageElement): CharacterSpriteSet {
  const w = img.naturalWidth || 1376;
  const h = img.naturalHeight || 768;
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const wCtx = work.getContext('2d');
  if (!wCtx) throw new Error('Unable to allocate canvas context');

  wCtx.drawImage(img, 0, 0, w, h);
  const imgData = wCtx.getImageData(0, 0, w, h);
  const data = imgData.data;
  polishWhiteBackgroundInPlace(data, w, h);
  wCtx.putImageData(imgData, 0, 0);

  const colCounts = new Int32Array(w);
  for (let x = 0; x < w; x++) {
    let cnt = 0;
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * 4 + 3] > 24) cnt++;
    }
    colCounts[x] = cnt;
  }

  const rawClusters: { minX: number; maxX: number }[] = [];
  let inCluster = false;
  let cStart = 0;
  for (let x = 0; x < w; x++) {
    if (colCounts[x] > 3 && !inCluster) {
      inCluster = true;
      cStart = x;
    } else if (colCounts[x] <= 3 && inCluster) {
      inCluster = false;
      if (x - 1 - cStart >= w * 0.035) {
        rawClusters.push({ minX: cStart, maxX: x - 1 });
      }
    }
  }
  if (inCluster && w - 1 - cStart >= w * 0.035) {
    rawClusters.push({ minX: cStart, maxX: w - 1 });
  }

  const sourceSlices =
    rawClusters.length === 5
      ? rawClusters
      : [0, 1, 2, 3, 4].map((i) => ({
          minX: Math.floor((i * w) / 5),
          maxX: Math.floor(((i + 1) * w) / 5) - 1,
        }));

  const boxes = sourceSlices.map((slice) => {
    let minX = slice.maxX;
    let maxX = slice.minX;
    let minY = h;
    let maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = slice.minX; x <= slice.maxX; x++) {
        if (data[(y * w + x) * 4 + 3] > 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return { minX, maxX, minY, maxY };
  });

  const maxPoseH = Math.max(...boxes.map((b) => Math.max(1, b.maxY - b.minY + 1)));
  const uniformScale = 225 / maxPoseH;
  const poseOrder: Array<'S' | 'N' | 'E' | 'SE' | 'NE'> = ['S', 'N', 'E', 'SE', 'NE'];

  const result = {} as CharacterSpriteSet;
  poseOrder.forEach((dir, idx) => {
    const b = boxes[idx];
    const clean = downsampleCleanRegionTo256(
      work,
      b.minX,
      b.minY,
      Math.max(1, b.maxX - b.minX + 1),
      Math.max(1, b.maxY - b.minY + 1),
      uniformScale,
      false,
    );
    result[dir] = { image: clean, anatomy: measureAnatomy256(clean, dir) };
  });

  const mirrorPairs: Array<{ target: 'W' | 'SW' | 'NW'; boxIdx: number }> = [
    { target: 'W', boxIdx: 2 },
    { target: 'SW', boxIdx: 3 },
    { target: 'NW', boxIdx: 4 },
  ];

  for (const pair of mirrorPairs) {
    const b = boxes[pair.boxIdx];
    const clean = downsampleCleanRegionTo256(
      work,
      b.minX,
      b.minY,
      Math.max(1, b.maxX - b.minX + 1),
      Math.max(1, b.maxY - b.minY + 1),
      uniformScale,
      true,
    );
    result[pair.target] = {
      image: clean,
      anatomy: measureAnatomy256(clean, pair.target),
    };
  }

  return result;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

const spriteCache = new Map<string, Promise<CharacterSpriteSet>>();

export function loadCharacterSprites(
  character: HeroCharacterId,
  skinId?: string,
): Promise<CharacterSpriteSet> {
  const skin = getCharacterSkin(character, skinId);
  const cacheKey = getSkinCacheKey(character, skin.id);
  const cached = spriteCache.get(cacheKey);
  if (cached) return cached;

  const promise = (async () => {
    if (skin.sourceKind === 'turnaround-5pose' && skin.sheetSrc) {
      const sheetImg = await loadImage(skin.sheetSrc);
      return extractTurnaround8Directions(sheetImg);
    }

    const uniqueUrls = Array.from(
      new Set(DIRECTION_ORDER.map((dir) => skin.sprites[dir].src)),
    );
    const loadedImages = new Map<string, HTMLImageElement>();
    await Promise.all(
      uniqueUrls.map(async (url) => {
        loadedImages.set(url, await loadImage(url));
      }),
    );

    const result = {} as CharacterSpriteSet;
    for (const dir of DIRECTION_ORDER) {
      const meta = skin.sprites[dir];
      const rawImg = loadedImages.get(meta.src)!;
      if (skin.sourceKind === 'individual-jpg') {
        result[dir] = buildPolishedIndividual256(
          rawImg,
          dir,
          Boolean(meta.mirrorFrom),
        );
      } else {
        result[dir] = {
          image: rawImg,
          anatomy: measureAnatomy256(rawImg, dir),
        };
      }
    }
    return result;
  })();

  spriteCache.set(cacheKey, promise);
  return promise;
}

export async function buildCustomCharacterSprites(
  dataUrl: string,
): Promise<CharacterSpriteSet> {
  const img = await loadImage(dataUrl);
  const w = img.naturalWidth || 256;
  const h = img.naturalHeight || 256;

  // If uploaded/created image is wide (>1.55x aspect) and contains 5 separated poses, extract full 5-pose turnaround
  if (w / Math.max(1, h) > 1.55) {
    const work = document.createElement('canvas');
    work.width = w;
    work.height = h;
    const ctx = work.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      polishWhiteBackgroundInPlace(imgData.data, w, h);
      ctx.putImageData(imgData, 0, 0);
      return extractTurnaround8Directions(img);
    }
  }

  // Otherwise build a clean 8-direction sprite set from single front/3-4 pixel sprite (mirrored for E/SE/NE vs W/SW/NW)
  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d');
  if (!ctx) throw new Error('Unable to allocate canvas context');
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  polishWhiteBackgroundInPlace(imgData.data, w, h);
  ctx.putImageData(imgData, 0, 0);

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (imgData.data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const sw = Math.max(1, maxX - minX + 1);
  const sh = Math.max(1, maxY - minY + 1);
  const scale = 215 / sh;

  const front = downsampleCleanRegionTo256(work, minX, minY, sw, sh, scale, false);
  const flipped = downsampleCleanRegionTo256(work, minX, minY, sw, sh, scale, true);

  const result = {} as CharacterSpriteSet;
  for (const dir of DIRECTION_ORDER) {
    const useFlip = dir === 'W' || dir === 'SW' || dir === 'NW';
    const canvas = useFlip ? flipped : front;
    result[dir] = {
      image: canvas,
      anatomy: measureAnatomy256(canvas, dir),
    };
  }
  return result;
}

function buildSpriteSheetCanvas(
  character: string,
  sprites: CharacterSpriteSet,
  mode: 'walk-strip' | '8-dir-sheet',
  currentDir: Direction8,
  skinId?: string,
): { canvas: HTMLCanvasElement; skinSlug: string } | null {
  const isBuiltin = Object.prototype.hasOwnProperty.call(
    CHARACTER_PROFILES,
    character,
  );
  const skin = isBuiltin
    ? getCharacterSkin(character as HeroCharacterId, skinId)
    : {
        id: 'custom',
        label: 'Custom',
        accentRgb: '56, 189, 248',
        accentHex: '#38BDF8',
        sourceKind: 'turnaround-5pose' as const,
        sprites: makeTurnaroundSprites(''),
      };
  const cell = 256;
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = cell;
  frameCanvas.height = cell;
  const fCtx = frameCanvas.getContext('2d');
  if (!fCtx) return null;

  const outCanvas = document.createElement('canvas');
  if (mode === 'walk-strip') {
    const frames = 8;
    outCanvas.width = cell * frames;
    outCanvas.height = cell;
    const oCtx = outCanvas.getContext('2d');
    if (!oCtx) return null;

    const meta = skin.sprites[currentDir];
    const entry = sprites[currentDir];
    for (let i = 0; i < frames; i++) {
      fCtx.clearRect(0, 0, cell, cell);
      renderPosedHero256(fCtx, entry, meta, {
        action: 'walk',
        emote: null,
        emoteProgress: 0,
        phase: (i / frames) * Math.PI * 2,
        isMoving: true,
        showCrystalGlow: true,
        accentRgb: skin.accentRgb,
      });
      oCtx.drawImage(frameCanvas, i * cell, 0);
    }
  } else {
    const frames = 6;
    outCanvas.width = cell * frames;
    outCanvas.height = cell * DIRECTION_ORDER.length;
    const oCtx = outCanvas.getContext('2d');
    if (!oCtx) return null;

    DIRECTION_ORDER.forEach((dir, row) => {
      const meta = skin.sprites[dir];
      const entry = sprites[dir];
      for (let col = 0; col < frames; col++) {
        fCtx.clearRect(0, 0, cell, cell);
        renderPosedHero256(fCtx, entry, meta, {
          action: 'walk',
          emote: null,
          emoteProgress: 0,
          phase: (col / frames) * Math.PI * 2,
          isMoving: true,
          showCrystalGlow: true,
          accentRgb: skin.accentRgb,
        });
        oCtx.drawImage(frameCanvas, col * cell, row * cell);
      }
    });
  }

  const skinSlug = skin.id === 'classic' || skin.id === 'custom' ? '' : `-${skin.id}`;
  return { canvas: outCanvas, skinSlug };
}

export function renderSpriteSheetBlob(
  character: string,
  sprites: CharacterSpriteSet,
  mode: 'walk-strip' | '8-dir-sheet',
  currentDir: Direction8,
  skinId?: string,
): Promise<Blob | null> {
  const built = buildSpriteSheetCanvas(character, sprites, mode, currentDir, skinId);
  if (!built) return Promise.resolve(null);
  return new Promise((resolve) => {
    built.canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function exportSpriteSheetPng(
  character: string,
  sprites: CharacterSpriteSet,
  mode: 'walk-strip' | '8-dir-sheet',
  currentDir: Direction8,
  skinId?: string,
  customNameSlug?: string,
) {
  const built = buildSpriteSheetCanvas(character, sprites, mode, currentDir, skinId);
  if (!built) return;

  const baseName = customNameSlug || character;
  const link = document.createElement('a');
  link.download =
    mode === 'walk-strip'
      ? `${baseName}${built.skinSlug}-${currentDir.toLowerCase()}-walk-8f.png`
      : `${baseName}${built.skinSlug}-8dir-walk-sheet.png`;
  link.href = built.canvas.toDataURL('image/png');
  link.click();
}
