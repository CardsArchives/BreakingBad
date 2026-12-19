import React, { useEffect, useRef, useState } from 'react';
import {
  CharacterSpriteSet,
  renderPosedHero256,
} from '../engine/spriteAnimator';
import { getCharacterSkin, getSkinCacheKey } from '../types/hero';
import { soundFx } from '../utils/soundFx';
import { PixelUiIcon } from './PixelIcons';

interface TeachClassModalProps {
  spritesByKey?: Record<string, CharacterSpriteSet | undefined>;
  mapImages?: Record<string, HTMLImageElement>;
  propCanvases?: Record<string, HTMLCanvasElement>;
  onCancel: () => void;
  onComplete: () => void;
}

interface LessonQuestion {
  prompt: string;
  formula: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

const QUESTIONS: LessonQuestion[] = [
  {
    prompt: 'Comment Walter définit-il la chimie dès la première heure de cours ?',
    formula: 'ΔG = ΔH − T·ΔS',
    options: [
      'L’étude du changement, de la croissance puis de la dégradation',
      'La simple mémorisation du tableau périodique',
      'Le mélange aléatoire de solvants industriels',
    ],
    correctIdx: 0,
    explanation:
      'Exact : « C’est l’étude du changement — les électrons se lient, la matière se transforme, puis se dégrade. »',
  },
  {
    prompt: 'Pourquoi la chiralité (isomères D / L) est-elle cruciale en synthèse ?',
    formula: 'd-C10H15N vs l-C10H15N',
    options: [
      'Elle change uniquement la couleur du ballon Pyrex',
      'Deux molécules miroirs ont des effets biologiques radicalement opposés',
      'Elle sert à refroidir la plaque chauffante',
    ],
    correctIdx: 1,
    explanation:
      'Parfait : deux énantiomères miroirs ne s’emboîtent pas de la même façon dans les récepteurs !',
  },
  {
    prompt: 'Quel verre supporte des montées rapides en température sans éclater ?',
    formula: 'SiO2 · B2O3',
    options: [
      'Le verre borosilicate (Pyrex)',
      'Le verre sodocalcique fin de vitrine',
      'Le plastique polyéthylène souple',
    ],
    correctIdx: 0,
    explanation:
      'Exact : le borosilicate résiste aux chocs thermiques, indispensable pour toute distillation propre.',
  },
];

const FLAME_SALTS = [
  { label: 'CuCl₂ (Émeraude)', core: '#A7F3D0', outer: '#10B981' },
  { label: 'LiCl (Pourpre)', core: '#FDA4AF', outer: '#F43F5E' },
  { label: 'KCl (Azur)', core: '#BAE6FD', outer: '#38BDF8' },
];

export const TeachClassModal: React.FC<TeachClassModalProps> = ({
  spritesByKey = {},
  mapImages = {},
  propCanvases = {},
  onCancel,
  onComplete,
}) => {
  const [step, setStep] = useState(0);
  const [flameIdx, setFlameIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null,
  );

  const boardCanvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ step, flameIdx, ok: false });
  stateRef.current = { step, flameIdx, ok: Boolean(feedback?.ok) };

  const assetsRef = useRef({ spritesByKey, mapImages, propCanvases });
  assetsRef.current = { spritesByKey, mapImages, propCanvases };

  const q = QUESTIONS[step];

  // Animated 16-bit Pixel Classroom Chalkboard & Real Pixel Demo Props
  useEffect(() => {
    const canvas = boardCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const render = (now: number) => {
      const t = now / 1000;
      const st = stateRef.current;
      const {
        spritesByKey: sprites,
        mapImages: maps,
        propCanvases: propsMap,
      } = assetsRef.current;
      const W = canvas.width;
      const H = canvas.height;
      ctx.imageSmoothingEnabled = false;

      // 1. Authentic Classroom Backdrop (real bb_jp_wynne_classroom scene crop!)
      const schoolBg = maps['jp_wynne_school'];
      if (schoolBg && schoolBg.naturalWidth > 0) {
        const bw = schoolBg.naturalWidth;
        const bh = schoolBg.naturalHeight;
        ctx.drawImage(
          schoolBg,
          Math.round(bw * 0.25),
          Math.round(bh * 0.045),
          Math.round(bw * 0.50),
          Math.round(bh * 0.38),
          0,
          0,
          W,
          H,
        );
        ctx.fillStyle = 'rgba(6, 15, 10, 0.32)';
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = '#0D2919';
        ctx.fillRect(0, 0, W, H);
      }

      // Chalkboard Demo Frame
      ctx.fillStyle = 'rgba(8, 26, 16, 0.86)';
      ctx.fillRect(108, 12, W - 120, H - 40);
      ctx.strokeStyle = '#2D5E3C';
      ctx.lineWidth = 2;
      ctx.strokeRect(108, 12, W - 120, H - 40);

      // Wood Demonstration Desk Surface
      ctx.fillStyle = '#3B2314';
      ctx.fillRect(0, H - 28, W, 28);
      ctx.fillStyle = '#6B4226';
      ctx.fillRect(0, H - 28, W, 4);

      // Real 16-bit Walter White sprite standing left of demonstration desk
      const waltSkin = getCharacterSkin('walter', 'teacher');
      const waltSet = sprites[getSkinCacheKey('walter', waltSkin.id)];
      if (waltSet) {
        ctx.save();
        const sScale = 0.64;
        ctx.translate(Math.round(54 - 128 * sScale), Math.round(H - 6 - 243 * sScale));
        ctx.scale(sScale, sScale);
        renderPosedHero256(ctx, waltSet.SE, waltSkin.sprites.SE, {
          action: 'idle',
          emote: st.ok ? 'surge' : null,
          emoteProgress: (t * 1.4) % 1,
          phase: t * 3.2,
          isMoving: false,
          showCrystalGlow: false,
          accentRgb: waltSkin.accentRgb,
          dir: 'SE',
        });
        ctx.restore();
      }

      // Chalkboard header labels
      ctx.font = '700 12px "Pixelify Sans", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A7F3D0';
      ctx.fillText(`SALLE 104 · EXPÉRIENCE ${st.step + 1}/3`, 120, 30);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FDE047';
      ctx.fillText(QUESTIONS[st.step].formula, W - 22, 30);

      if (st.step === 0) {
        // Demo 1: Real 16-bit Spray Atomizer + Tripod Bunsen Flame Test
        const salt = FLAME_SALTS[st.flameIdx];
        const atomizer = propsMap['demo-atomizer'];
        const bunsen = propsMap['demo-bunsen'];

        if (atomizer) {
          const aw = 56;
          const ah = Math.round((atomizer.height / atomizer.width) * aw);
          ctx.drawImage(atomizer, 138, H - 26 - ah, aw, ah);
        }

        // Ionized copper/lithium/potassium mist particles streaming to Bunsen flame
        ctx.fillStyle = salt.outer;
        for (let m = 0; m < 7; m++) {
          const mx = 192 + ((t * 105 + m * 14) % 66);
          const my = 74 + Math.round(Math.sin(t * 9 + m) * 4);
          ctx.fillRect(Math.round(mx), my, 4, 3);
        }

        if (bunsen) {
          const bw = 72;
          const bh = Math.round((bunsen.height / bunsen.width) * bw);
          ctx.drawImage(bunsen, 240, H - 26 - bh, bw, bh);
        }

        // Vibrant ionized flame burst right over Bunsen nozzle
        const bx = 276;
        const fh = 32 + Math.round(Math.sin(t * 24) * 5);
        ctx.fillStyle = salt.outer;
        ctx.fillRect(bx - 10, 86 - fh, 20, fh);
        ctx.fillStyle = salt.core;
        ctx.fillRect(bx - 5, 86 - Math.round(fh * 0.65), 10, Math.round(fh * 0.65));

        ctx.textAlign = 'left';
        ctx.font = '700 11px "Pixelify Sans", monospace';
        ctx.fillStyle = salt.core;
        ctx.fillText(salt.label, 326, 84);
        ctx.fillStyle = '#94A3B8';
        ctx.fillText('Clique pour changer de sel', 326, 102);
      } else if (st.step === 1) {
        // Demo 2: Real 16-bit 3D Ball-and-Stick Mirror Chiral Molecules (D vs L)
        const mol = propsMap['demo-molecule'];
        const midX = 290;
        ctx.fillStyle = 'rgba(167, 243, 208, 0.45)';
        for (let y = 42; y < H - 32; y += 8) {
          ctx.fillRect(midX - 1, y, 2, 4);
        }

        const wobL = Math.round(Math.sin(t * 2.4) * 4);
        const wobR = Math.round(Math.sin(t * 2.4 + Math.PI) * 4);
        if (mol) {
          const mw = 84;
          const mh = Math.round((mol.height / mol.width) * mw);
          ctx.drawImage(mol, 162, 44 + wobL, mw, mh);

          // Mirror right isomer horizontally
          ctx.save();
          ctx.translate(378 + mw / 2, 44 + wobR);
          ctx.scale(-1, 1);
          ctx.drawImage(mol, 0, 0, mw, mh);
          ctx.restore();
        }

        ctx.font = '700 11px "Pixelify Sans", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#6EE7B7';
        ctx.fillText('Isomère D (+)', 204, H - 34);
        ctx.fillStyle = '#FCD34D';
        ctx.fillText('Isomère L (−)', 378, H - 34);
      } else {
        // Demo 3: Real 16-bit Pyrex Erlenmeyer vs Shattered Soda-Lime Beaker
        const flasks = propsMap['demo-flasks'];
        if (flasks) {
          const fw = 128;
          const fh = Math.round((flasks.height / flasks.width) * fw);
          ctx.drawImage(flasks, 224, H - 24 - fh, fw, fh);
        }

        // Animated thermal stress crack glint on cracked right beaker
        if (Math.sin(t * 6) > 0) {
          ctx.fillStyle = '#FDA4AF';
          ctx.fillRect(326, 72, 4, 4);
          ctx.fillRect(332, 82, 3, 3);
        }

        ctx.font = '700 11px "Pixelify Sans", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#34D399';
        ctx.fillText('Pyrex SiO₂·B₂O₃ : INTACT', 194, 54);
        ctx.fillStyle = '#FDA4AF';
        ctx.fillText('Verre normal : FISSURÉ', 386, 54);
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handleAnswer = (idx: number) => {
    setSelected(idx);
    if (idx === q.correctIdx) {
      soundFx.playCollect();
      setFeedback({ ok: true, msg: q.explanation });
    } else {
      soundFx.playHatTip();
      setFeedback({
        ok: false,
        msg: 'Pas tout à fait — observe la démonstration au tableau et réessaie.',
      });
    }
  };

  const handleNext = () => {
    if (step + 1 < QUESTIONS.length) {
      setStep((s) => s + 1);
      setSelected(null);
      setFeedback(null);
    } else {
      soundFx.playVictory();
      onComplete();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Cours de Chimie J.P. Wynne"
    >
      <div className="pixel-box w-full max-w-xl p-6">
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#23472E] pb-4">
          <div className="flex items-center gap-3">
            <PixelUiIcon name="journal" size={22} />
            <div>
              <h2 className="pixel-text-shadow-sm font-display text-lg font-bold text-white">
                Cours de Chimie · J.P. Wynne
              </h2>
              <div className="font-mono text-xs text-emerald-300 tabular-nums">
                Leçon {step + 1}/{QUESTIONS.length} · Salle 104
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="pixel-btn flex h-8 w-8 items-center justify-center text-slate-300 hover:text-white"
            aria-label="Quitter le cours"
          >
            <PixelUiIcon name="close" size={14} />
          </button>
        </div>

        {/* Interactive 16-bit Pixel Classroom & Walter Demo */}
        <canvas
          ref={boardCanvasRef}
          width={480}
          height={164}
          onClick={() => {
            if (step === 0) {
              soundFx.playCrystalSurge();
              setFlameIdx((i) => (i + 1) % FLAME_SALTS.length);
            }
          }}
          className={`mt-4 block w-full border-2 border-[#2D5E3C] bg-[#0B2214] pixelated ${
            step === 0 ? 'cursor-pointer' : ''
          }`}
        />

        {/* Prompt */}
        <div className="mt-3 border-2 border-[#23472E] bg-[#0A160E] px-4 py-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-300">
            <PixelUiIcon name="spark" size={13} />
            <span>QUESTION À LA CLASSE</span>
          </div>
          <p className="mt-1 text-sm font-semibold leading-relaxed text-white">
            {q.prompt}
          </p>
        </div>

        {/* Answer Options */}
        <div className="mt-3 flex flex-col gap-2">
          {q.options.map((opt, idx) => {
            const isPicked = selected === idx;
            const isCorrect = feedback?.ok && idx === q.correctIdx;
            return (
              <button
                key={idx}
                type="button"
                disabled={Boolean(feedback?.ok)}
                onClick={() => handleAnswer(idx)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs font-medium transition-colors ${
                  isCorrect
                    ? 'pixel-btn-active border-emerald-400 text-emerald-100'
                    : isPicked && feedback && !feedback.ok
                      ? 'pixel-btn border-rose-500/70 text-rose-200'
                      : 'pixel-btn text-slate-100 hover:text-white'
                }`}
              >
                <span>{opt}</span>
                {isCorrect && <PixelUiIcon name="check" size={15} />}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`mt-3 border-2 p-3 text-xs leading-relaxed ${
              feedback.ok
                ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-100'
                : 'border-rose-500/40 bg-rose-950/35 text-rose-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {feedback?.ok && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="pixel-btn-active px-5 py-2 font-mono text-xs font-bold text-white"
            >
              {step + 1 < QUESTIONS.length
                ? 'Question suivante →'
                : 'Terminer le cours'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
