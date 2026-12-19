import { polishWhiteBackgroundInPlace } from './spriteAnimator';
import { PROP_CATALOG } from '../types/gameWorld';

export const BUILTIN_PROPS_SHEET = '/src/assets/images/bb_props_sheet_1797354223136.jpg';
export const COOK_PROPS_SHEET = '/src/assets/images/lab_cook_props_sheet_1797588394367.jpg';
export const LOCKPICK_PROPS_SHEET = '/src/assets/images/school_lockpick_sheet_1797588395862.jpg';
export const CLASSROOM_DEMO_SHEET = '/src/assets/images/classroom_demo_sheet_1797588396753.jpg';
export const STORY_PROPS_V2_SHEET = '/src/assets/images/bb_story_props_v2_sheet_1797600927711.jpg';

export function loadImgElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Impossible de charger ${src}`));
    img.src = src;
  });
}

/**
 * Removes ONLY the continuous exterior white/light-grey backdrop via border BFS + 1px dehalo,
 * leaving interior bright highlights (headlights, white dials, glass speculars, crystal shine) intact.
 */
export function stripOuterWhiteInPlace(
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
    return minC > 198 && maxC - minC < 34;
  };

  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    if (isOuterWhite(p * 4)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    push(0, y);
    push(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    data[p * 4 + 3] = 0;
    const x = p % width;
    const y = (p / width) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // Gentle 2-pass dehalo strictly on matte edge pixels touching transparency
  const toClear: number[] = [];
  for (let pass = 0; pass < 2; pass++) {
    toClear.length = 0;
    const thresh = pass === 0 ? 148 : 176;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        if (data[idx + 3] === 0) continue;
        const border =
          data[((y - 1) * width + x) * 4 + 3] === 0 ||
          data[((y + 1) * width + x) * 4 + 3] === 0 ||
          data[(y * width + (x - 1)) * 4 + 3] === 0 ||
          data[(y * width + (x + 1)) * 4 + 3] === 0;
        if (!border) continue;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const minC = Math.min(r, g, b);
        const maxC = Math.max(r, g, b);
        if (minC > thresh && maxC - minC < 34) {
          toClear.push(idx);
        }
      }
    }
    for (let i = 0; i < toClear.length; i++) {
      data[toClear[i] + 3] = 0;
    }
  }
}

export interface SheetRegionBox {
  key: string;
  rx1: number;
  ry1: number;
  rx2: number;
  ry2: number;
  targetMax?: number;
  mirrorX?: boolean;
}

export async function extractSheetRegions(
  sheetSrc: string,
  regions: SheetRegionBox[],
  options: { removeEnclosedPockets?: boolean; stripCellEdgesWhite?: boolean } = {},
): Promise<Record<string, HTMLCanvasElement>> {
  const img = await loadImgElement(sheetSrc);
  const w = img.naturalWidth || 1024;
  const h = img.naturalHeight || 576;

  const full = document.createElement('canvas');
  full.width = w;
  full.height = h;
  const fCtx = full.getContext('2d');
  if (!fCtx) return {};

  fCtx.drawImage(img, 0, 0, w, h);
  if (!options.stripCellEdgesWhite) {
    const imgData = fCtx.getImageData(0, 0, w, h);
    if (options.removeEnclosedPockets) {
      polishWhiteBackgroundInPlace(imgData.data, w, h);
    } else {
      stripOuterWhiteInPlace(imgData.data, w, h);
    }
    fCtx.putImageData(imgData, 0, 0);
  }

  const result: Record<string, HTMLCanvasElement> = {};

  for (const reg of regions) {
    const sx = Math.max(0, Math.floor(reg.rx1 * w));
    const sy = Math.max(0, Math.floor(reg.ry1 * h));
    const ex = Math.min(w, Math.ceil(reg.rx2 * w));
    const ey = Math.min(h, Math.ceil(reg.ry2 * h));
    const cw = Math.max(1, ex - sx);
    const ch = Math.max(1, ey - sy);

    const cellCanvas = document.createElement('canvas');
    cellCanvas.width = cw;
    cellCanvas.height = ch;
    const cCtx = cellCanvas.getContext('2d');
    if (!cCtx) continue;
    cCtx.drawImage(full, sx, sy, cw, ch, 0, 0, cw, ch);
    if (options.stripCellEdgesWhite) {
      const cImg = cCtx.getImageData(0, 0, cw, ch);
      stripOuterWhiteInPlace(cImg.data, cw, ch);
      cCtx.putImageData(cImg, 0, 0);
    }

    const cellData = cCtx.getImageData(0, 0, cw, ch).data;
    let minX = cw;
    let maxX = -1;
    let minY = ch;
    let maxY = -1;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (cellData[(y * cw + x) * 4 + 3] > 28) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) continue;

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const targetMax = reg.targetMax ?? 160;
    const scale = Math.min(1, targetMax / Math.max(bw, bh));
    const outW = Math.max(8, Math.round(bw * scale));
    const outH = Math.max(8, Math.round(bh * scale));

    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const oCtx = out.getContext('2d');
    if (!oCtx) continue;
    oCtx.save();
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    if (reg.mirrorX) {
      oCtx.translate(outW, 0);
      oCtx.scale(-1, 1);
    }
    oCtx.drawImage(cellCanvas, minX, minY, bw, bh, 0, 0, outW, outH);
    oCtx.restore();

    const oImg = oCtx.getImageData(0, 0, outW, outH);
    const d = oImg.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 96) {
        d[i] = 0;
        d[i + 1] = 0;
        d[i + 2] = 0;
        d[i + 3] = 0;
      } else {
        d[i + 3] = 255;
      }
    }
    oCtx.putImageData(oImg, 0, 0);
    result[reg.key] = out;
  }

  return result;
}

export async function extractBreakingBadProps(
  sheetSrc: string = BUILTIN_PROPS_SHEET,
): Promise<Record<string, HTMLCanvasElement>> {
  const baseRegions: SheetRegionBox[] = PROP_CATALOG.filter(
    (p) => p.sheetCol !== undefined && p.sheetRow !== undefined,
  ).map((p) => ({
    key: p.id,
    rx1: (p.sheetCol ?? 0) * 0.25,
    ry1: (p.sheetRow ?? 0) * 0.5,
    rx2: ((p.sheetCol ?? 0) + 1) * 0.25,
    ry2: ((p.sheetRow ?? 0) + 1) * 0.5,
    targetMax: 128,
  }));

  const cookRegions: SheetRegionBox[] = [
    { key: 'cook-beaker', rx1: 0.02, ry1: 0.02, rx2: 0.33, ry2: 0.49, targetMax: 160 },
    { key: 'cook-retort', rx1: 0.34, ry1: 0.01, rx2: 0.66, ry2: 0.50, targetMax: 185 },
    { key: 'cook-valve', rx1: 0.67, ry1: 0.01, rx2: 0.99, ry2: 0.49, targetMax: 170 },
    { key: 'cook-tray', rx1: 0.01, ry1: 0.50, rx2: 0.34, ry2: 0.98, targetMax: 175 },
    { key: 'cook-hammer', rx1: 0.35, ry1: 0.51, rx2: 0.66, ry2: 0.98, targetMax: 150 },
    { key: 'cook-condenser', rx1: 0.68, ry1: 0.50, rx2: 0.99, ry2: 0.99, targetMax: 175 },
  ];

  const lockRegions: SheetRegionBox[] = [
    { key: 'lock-padlock', rx1: 0.12, ry1: 0.02, rx2: 0.41, ry2: 0.62, targetMax: 196 },
    { key: 'lock-tools', rx1: 0.06, ry1: 0.61, rx2: 0.47, ry2: 0.97, targetMax: 185 },
    { key: 'lock-crate', rx1: 0.58, ry1: 0.01, rx2: 0.95, ry2: 0.42, targetMax: 160 },
    { key: 'lock-mask-goggles', rx1: 0.56, ry1: 0.41, rx2: 0.98, ry2: 0.70, targetMax: 160 },
    { key: 'lock-hotplate-scale', rx1: 0.56, ry1: 0.69, rx2: 0.99, ry2: 0.98, targetMax: 165 },
  ];

  const demoRegions: SheetRegionBox[] = [
    { key: 'demo-atomizer', rx1: 0.04, ry1: 0.24, rx2: 0.22, ry2: 0.74, targetMax: 155 },
    { key: 'demo-bunsen', rx1: 0.22, ry1: 0.24, rx2: 0.46, ry2: 0.74, targetMax: 160 },
    { key: 'demo-molecule', rx1: 0.46, ry1: 0.24, rx2: 0.71, ry2: 0.74, targetMax: 155 },
    { key: 'demo-flasks', rx1: 0.71, ry1: 0.24, rx2: 0.98, ry2: 0.74, targetMax: 165 },
  ];

  const storyV2Regions: SheetRegionBox[] = [
    { key: 'item-fulminate', rx1: 0.02, ry1: 0.02, rx2: 0.235, ry2: 0.48, targetMax: 140 },
    { key: 'item-precursors', rx1: 0.265, ry1: 0.02, rx2: 0.485, ry2: 0.48, targetMax: 140 },
    { key: 'item-pollos-meal', rx1: 0.515, ry1: 0.02, rx2: 0.735, ry2: 0.48, targetMax: 140 },
    { key: 'item-phone-cash', rx1: 0.765, ry1: 0.02, rx2: 0.985, ry2: 0.48, targetMax: 140 },
    { key: 'item-phosphine', rx1: 0.02, ry1: 0.52, rx2: 0.235, ry2: 0.98, targetMax: 140 },
    { key: 'item-heisenberg-hat', rx1: 0.265, ry1: 0.52, rx2: 0.485, ry2: 0.98, targetMax: 140 },
    { key: 'item-cartel-case', rx1: 0.515, ry1: 0.52, rx2: 0.735, ry2: 0.98, targetMax: 140 },
    { key: 'item-a1a-key', rx1: 0.765, ry1: 0.52, rx2: 0.985, ry2: 0.98, targetMax: 140 },
  ];

  const [base, cook, lock, demo, storyV2] = await Promise.all([
    extractSheetRegions(sheetSrc, baseRegions),
    extractSheetRegions(COOK_PROPS_SHEET, cookRegions).catch(() => ({})),
    extractSheetRegions(LOCKPICK_PROPS_SHEET, lockRegions).catch(() => ({})),
    extractSheetRegions(CLASSROOM_DEMO_SHEET, demoRegions).catch(() => ({})),
    extractSheetRegions(STORY_PROPS_V2_SHEET, storyV2Regions, {
      stripCellEdgesWhite: true,
    }).catch(() => ({})),
  ]);

  return { ...base, ...cook, ...lock, ...demo, ...storyV2 };
}
