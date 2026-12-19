import { Direction8 } from '../types/hero';
import { extractSheetRegions, SheetRegionBox } from './propSheet';

export const PONTIAC_AZTEK_SHEET_SRC =
  '/src/assets/images/pontiac_aztek_sheet_1797588394191.jpg';

export interface AztekDrawOptions {
  isOccupied: boolean;
  isMoving: boolean;
  wheelPhase: number;
  headlightsOn: boolean;
  driverHat?: boolean;
  driverMask?: boolean;
}

type AztekSpriteMap = Partial<Record<Direction8, HTMLCanvasElement>>;

let cachedAztekSprites: AztekSpriteMap | null = null;
let pendingAztekLoad: Promise<AztekSpriteMap> | null = null;

export function loadPontiacAztekSprites(): Promise<AztekSpriteMap> {
  if (cachedAztekSprites) return Promise.resolve(cachedAztekSprites);
  if (pendingAztekLoad) return pendingAztekLoad;

  const regions: SheetRegionBox[] = [
    { key: 'S', rx1: 0.02, ry1: 0.04, rx2: 0.28, ry2: 0.49, targetMax: 168 },
    { key: 'N', rx1: 0.28, ry1: 0.04, rx2: 0.52, ry2: 0.49, targetMax: 168 },
    { key: 'E', rx1: 0.52, ry1: 0.04, rx2: 0.98, ry2: 0.49, targetMax: 210 },
    { key: 'W', rx1: 0.52, ry1: 0.04, rx2: 0.98, ry2: 0.49, targetMax: 210, mirrorX: true },
    { key: 'SE', rx1: 0.01, ry1: 0.50, rx2: 0.37, ry2: 0.97, targetMax: 196 },
    { key: 'SW', rx1: 0.01, ry1: 0.50, rx2: 0.37, ry2: 0.97, targetMax: 196, mirrorX: true },
    { key: 'NE', rx1: 0.69, ry1: 0.50, rx2: 0.99, ry2: 0.97, targetMax: 184 },
    { key: 'NW', rx1: 0.69, ry1: 0.50, rx2: 0.99, ry2: 0.97, targetMax: 184, mirrorX: true },
  ];

  pendingAztekLoad = extractSheetRegions(PONTIAC_AZTEK_SHEET_SRC, regions, {
    removeEnclosedPockets: false,
  })
    .then((parsed) => {
      cachedAztekSprites = parsed as AztekSpriteMap;
      return cachedAztekSprites;
    })
    .catch(() => {
      cachedAztekSprites = {};
      return {};
    });

  return pendingAztekLoad;
}

/**
 * Covers the pre-baked Pontiac Aztek in White House driveway on bb_albuquerque_street
 * with textured pale desert concrete matching the driveway tiles once moved/boarded.
 */
export function drawAztekDrivewayCover(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  drawW: number,
  drawH: number,
) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const dx = Math.round(ox + 0.184 * drawW);
  const dy = Math.round(oy + 0.322 * drawH);
  const dw = Math.round(0.084 * drawW);
  const dh = Math.round(0.108 * drawH);

  ctx.fillStyle = '#E8DFC5';
  ctx.fillRect(dx, dy, dw, dh);

  // Concrete control joints & subtle curb edge matching bb_albuquerque_street
  ctx.fillStyle = '#CFC3A6';
  ctx.fillRect(dx, dy + Math.round(dh * 0.34), dw, Math.max(1, Math.round(drawH * 0.0025)));
  ctx.fillRect(dx, dy + Math.round(dh * 0.7), dw, Math.max(1, Math.round(drawH * 0.0025)));
  ctx.fillRect(dx + Math.round(dw * 0.5), dy, Math.max(1, Math.round(drawW * 0.002)), dh);

  // Subtle concrete grain pixels so it blends seamlessly with the rest of the driveway
  ctx.fillStyle = '#DED3B6';
  for (let i = 0; i < 12; i++) {
    const px = dx + ((i * 19 + 7) % Math.max(8, dw - 4));
    const py = dy + ((i * 23 + 11) % Math.max(8, dh - 4));
    ctx.fillRect(px, py, 2, 2);
  }

  // Garage threshold shadow strip
  ctx.fillStyle = 'rgba(40, 32, 20, 0.20)';
  ctx.fillRect(dx, dy, dw, Math.max(3, Math.round(drawH * 0.01)));
  ctx.restore();
}

/**
 * Draws Walter White's iconic 16-bit pixel-art 2004 Pontiac Aztek at (cx, cy).
 */
export function drawPontiacAztek(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: Direction8,
  scale: number,
  opts: AztekDrawOptions,
) {
  const rumble = opts.isOccupied && opts.isMoving ? Math.round(Math.sin(opts.wheelPhase * 2.4)) : 0;
  const sprite = cachedAztekSprites?.[dir] ?? cachedAztekSprites?.SW;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(cx), Math.round(cy + rumble));

  if (sprite) {
    // Visual width tuned directly to match bb_albuquerque_street house/road/car scale
    const targetH = Math.round(62 * scale);
    const targetW = Math.round((sprite.width / sprite.height) * targetH);

    // Subtle crisp 16-bit ground drop shadow under the Aztek tires/chassis
    ctx.fillStyle = 'rgba(8, 10, 12, 0.34)';
    ctx.fillRect(
      Math.round(-targetW * 0.43),
      Math.round(-targetH * 0.14),
      Math.round(targetW * 0.86),
      Math.max(5, Math.round(targetH * 0.15)),
    );

    // Directional warm halogen headlight glow cone when engine/lights active
    if (opts.headlightsOn) {
      const beamDir: Record<Direction8, [number, number]> = {
        N: [0, -1],
        NE: [0.8, -0.55],
        E: [1, 0],
        SE: [0.85, 0.55],
        S: [0, 1],
        SW: [-0.85, 0.55],
        W: [-1, 0],
        NW: [-0.8, -0.55],
      };
      const [bx, by] = beamDir[dir];
      const beamCx = Math.round(bx * targetW * 0.46);
      const beamCy = Math.round(-targetH * 0.25 + by * targetH * 0.34);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.fillRect(
        Math.round(beamCx - targetW * 0.16),
        Math.round(beamCy - targetH * 0.11),
        Math.round(targetW * 0.32),
        Math.round(targetH * 0.22),
      );
      ctx.fillStyle = 'rgba(254, 249, 195, 0.12)';
      ctx.fillRect(
        Math.round(beamCx + bx * targetW * 0.15 - targetW * 0.14),
        Math.round(beamCy + by * targetH * 0.14 - targetH * 0.09),
        Math.round(targetW * 0.28),
        Math.round(targetH * 0.18),
      );
    }

    ctx.drawImage(
      sprite,
      Math.round(-targetW / 2),
      Math.round(-targetH * 0.94),
      targetW,
      targetH,
    );

    // Driver Walter White tiny glass silhouette cue inside windshield/front window when driving
    if (opts.isOccupied && dir !== 'N' && dir !== 'NE' && dir !== 'NW') {
      const driverX =
        dir === 'S'
          ? Math.round(-targetW * 0.16)
          : dir === 'E' || dir === 'SE'
            ? Math.round(targetW * 0.02)
            : Math.round(-targetW * 0.12);
      const driverY = Math.round(-targetH * 0.62);
      ctx.fillStyle = '#E2B48F';
      ctx.fillRect(driverX, driverY, Math.max(4, Math.round(4 * scale)), Math.max(4, Math.round(4 * scale)));
      if (opts.driverHat) {
        ctx.fillStyle = '#090D12';
        ctx.fillRect(driverX - 2, driverY - 2, Math.max(7, Math.round(7 * scale)), 2);
      }
      if (opts.driverMask) {
        ctx.fillStyle = '#1F2730';
        ctx.fillRect(driverX, driverY + 2, Math.max(4, Math.round(4 * scale)), 2);
      }
    }

    ctx.restore();
    return;
  }

  // Fallback silhouette while async sprite loads (rare sub-100ms frame)
  const s = Math.max(1.2, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(Math.round(-22 * s), Math.round(-4 * s), Math.round(44 * s), Math.round(6 * s));
  ctx.fillStyle = '#6D8A62';
  ctx.fillRect(Math.round(-20 * s), Math.round(-24 * s), Math.round(40 * s), Math.round(18 * s));
  ctx.restore();
}
