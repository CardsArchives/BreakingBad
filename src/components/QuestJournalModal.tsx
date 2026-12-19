import React, { useEffect, useState } from 'react';
import {
  CAR_WASH_PRICE,
  getStoryObjective,
  SCENE_LIST,
  SIDE_QUESTS,
  STORY_JOURNAL_CHAPTERS,
  STORY_QUESTS,
  WORLD_OBJECT_DIALOGUES,
  WORLD_SCENES,
} from '../engine/breakingBadLevel';
import { PlayerProgressSave, StoryPhase } from '../types/gameWorld';
import { CHARACTER_PROFILES } from '../types/hero';
import { PixelUiIcon } from './PixelIcons';

interface QuestJournalModalProps {
  progress: PlayerProgressSave;
  onClose: () => void;
}

type JournalTab = 'story' | 'inventory';

const GEAR_DESCRIPTIONS: Record<string, { name: string; detail: string }> = {
  'gear-glassware': {
    name: 'Verrerie Pyrex Borosilicate',
    detail: 'Ballons Kjeldahl, colonnes à distiller et condenseurs à reflux.',
  },
  'gear-masks': {
    name: 'Masques Respiratoires & Gants',
    detail: 'Protection filtrante contre les vapeurs de phosphine et solvants.',
  },
  'gear-reagents': {
    name: 'Plaques Chauffantes & Balances',
    detail: 'Chauffe stabilisée au degré près et dosages analytiques.',
  },
};

const KNOWN_GEAR_PHASES: StoryPhase[] = [
  'steal_lab_gear',
  'return_gear_to_rv',
  'jesse_supermarket',
  'cook_first_crystal',
  'sell_crystal_street',
  'tuco_hq_jesse_robbed',
  'white_house_phone_call',
  'sleep_for_jesse',
  'prep_fulminate',
  'tuco_hq_boom',
  'tuco_biz_deals',
  'saul_laundering',
  'buy_car_wash',
  'tuco_kidnap_rv_cook',
  'pinkman_house_visit',
  'gus_pollos_heist',
  'superlab_yellow_cook',
  'post_raid_unlocked',
];

const KNOWN_SUPPLY_PHASES: StoryPhase[] = [
  'jesse_supermarket',
  'cook_first_crystal',
  'sell_crystal_street',
  'tuco_hq_jesse_robbed',
  'white_house_phone_call',
  'sleep_for_jesse',
  'prep_fulminate',
  'tuco_hq_boom',
  'tuco_biz_deals',
  'saul_laundering',
  'buy_car_wash',
  'tuco_kidnap_rv_cook',
  'pinkman_house_visit',
  'gus_pollos_heist',
  'superlab_yellow_cook',
  'post_raid_unlocked',
];

export const QuestJournalModal: React.FC<QuestJournalModalProps> = ({
  progress,
  onClose,
}) => {
  const [tab, setTab] = useState<JournalTab>('story');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const currentObjective = getStoryObjective(progress);
  const totalInspectables = Object.keys(WORLD_OBJECT_DIALOGUES).length;

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const currentChapterIndex = STORY_JOURNAL_CHAPTERS.findIndex((ch) =>
    ch.phases.includes(progress.storyPhase),
  );
  const storeCooldownSec = Math.max(
    0,
    Math.ceil((progress.storeCooldownUntil - nowMs) / 1000),
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Journal de Bord"
    >
      <div className="pixel-box flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#23472E] px-6 py-4">
          <div className="flex items-center gap-3">
            <PixelUiIcon name="journal" size={22} />
            <div>
              <h2 className="pixel-text-shadow-sm font-display text-xl font-bold text-white">
                Journal d’Albuquerque
              </h2>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400 tabular-nums">
                <span>
                  Lieux {progress.unlockedSceneIds.length}/{SCENE_LIST.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Curiosités {progress.inspectedIds.length}/{totalInspectables}
                </span>
                {(progress.cash > 0 || progress.dirtyCash > 0) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400">
                      Propre ${progress.cash.toLocaleString('fr-FR')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">
                      Sale ${progress.dirtyCash.toLocaleString('fr-FR')}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le journal"
            className="pixel-btn flex min-h-[40px] items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs text-slate-200 hover:text-white"
          >
            <PixelUiIcon name="close" size={14} />
            <span>Fermer [J]</span>
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="flex items-center gap-2 border-b-2 border-[#23472E] bg-[#060C08] px-6 py-2.5">
          <button
            type="button"
            onClick={() => setTab('story')}
            className={`flex min-h-[38px] items-center gap-2 px-4 py-1.5 font-mono text-xs font-medium whitespace-nowrap transition-colors ${
              tab === 'story'
                ? 'pixel-btn-active text-white'
                : 'pixel-btn text-slate-300 hover:text-white'
            }`}
          >
            <PixelUiIcon name="journal" size={14} />
            <span>Chronologie & Quêtes</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('inventory')}
            className={`flex min-h-[38px] items-center gap-2 px-4 py-1.5 font-mono text-xs font-medium whitespace-nowrap transition-colors ${
              tab === 'inventory'
                ? 'pixel-btn-active text-white'
                : 'pixel-btn text-slate-300 hover:text-white'
            }`}
          >
            <PixelUiIcon name="coin" size={14} />
            <span>Économie & Labo</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {tab === 'story' ? (
            <>
              {/* Active Objective */}
              <section className="border-2 border-amber-400/45 bg-[#0D1A12] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-xs font-bold text-amber-300">
                    Objectif en cours · {currentObjective.title}
                  </div>
                  <div className="font-mono text-[11px] text-emerald-300">
                    {WORLD_SCENES[progress.sceneId]?.name ?? 'Albuquerque'} ·{' '}
                    {CHARACTER_PROFILES[progress.activeCharId]?.name ?? 'Walter'}
                  </div>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                  {currentObjective.hint}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-300 tabular-nums">
                  {progress.storyPhase === 'steal_lab_gear' && (
                    <span className="text-emerald-300">
                      Matériel volé : {progress.stolenGearIds.length}/3
                    </span>
                  )}
                  {progress.storyPhase === 'return_gear_to_rv' && (
                    <span className="text-emerald-300">
                      Établi monté : {progress.placedRvGearIds.length}/3
                    </span>
                  )}
                  {progress.storyPhase === 'jesse_supermarket' && (
                    <span className="text-emerald-300">
                      Produits : {progress.boughtSuppliesIds.length}/3
                    </span>
                  )}
                  {progress.storyPhase === 'sell_crystal_street' && (
                    <span className="text-amber-300">
                      Ventes rue : {progress.soldByActorIds.length}/2
                    </span>
                  )}
                  {progress.storyPhase === 'tuco_biz_deals' && (
                    <span className="text-amber-300">
                      Livraisons Tuco : {progress.tucoDealsCount}/2
                    </span>
                  )}
                  {progress.storyPhase === 'buy_car_wash' && (
                    <span className="text-emerald-300">
                      Fonds propres : ${progress.cash.toLocaleString('fr-FR')} / $
                      {CAR_WASH_PRICE.toLocaleString('fr-FR')}
                    </span>
                  )}
                  {progress.pendingStreetPayouts.length > 0 && (
                    <span className="text-amber-200">
                      Vente en cours ({progress.pendingStreetPayouts.length})
                    </span>
                  )}
                  {progress.crystalStockGrams > 0 && (
                    <span className="text-sky-300">
                      Stock : {progress.crystalStockGrams} g
                    </span>
                  )}
                  {progress.bestPurityPct > 0 && (
                    <span className="text-slate-300">
                      Record pureté : {progress.bestPurityPct}%
                    </span>
                  )}
                </div>
              </section>

              {/* Chronological Series Chapters */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-semibold text-emerald-300">
                  Histoire Principale
                </h3>
                <div className="divide-y divide-[#1C3825] border-2 border-[#23472E] bg-[#08110B]">
                  {STORY_JOURNAL_CHAPTERS.map((ch, idx) => {
                    const isCurrent = idx === currentChapterIndex;
                    const isDone =
                      currentChapterIndex === -1
                        ? false
                        : idx < currentChapterIndex ||
                          (idx === STORY_JOURNAL_CHAPTERS.length - 1 &&
                            progress.storyPhase === 'post_raid_unlocked');
                    const isLocked = !isDone && !isCurrent;

                    return (
                      <div
                        key={ch.id}
                        className={`flex items-start justify-between gap-4 px-4 py-3 ${
                          isCurrent ? 'bg-emerald-950/35' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            <span className="font-mono tabular-nums">
                              {String(ch.order).padStart(2, '0')}.
                            </span>
                            <span>{ch.seasonTag}</span>
                            {isCurrent && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono font-bold text-amber-300">
                                  En cours
                                </span>
                              </>
                            )}
                          </div>
                          <div
                            className={`mt-0.5 text-sm font-semibold ${
                              isLocked ? 'text-slate-500' : 'text-white'
                            }`}
                          >
                            {isLocked ? 'Chapitre à venir' : ch.title}
                          </div>
                          {!isLocked && (
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                              {ch.summary}
                            </p>
                          )}
                        </div>
                        <div className="mt-1 shrink-0">
                          {isDone ? (
                            <PixelUiIcon name="check" size={16} />
                          ) : isLocked ? (
                            <PixelUiIcon name="lock" size={16} />
                          ) : (
                            <span className="font-mono text-xs font-bold text-amber-300">
                              Actif
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Chronological Side Quests */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-semibold text-amber-300">
                  Quêtes Secondaires & Scènes Cultes ({progress.sideQuestDoneIds.length}/
                  {SIDE_QUESTS.length})
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SIDE_QUESTS.map((sq) => {
                    const done = progress.sideQuestDoneIds.includes(sq.id);
                    const unlocked =
                      done || sq.unlockPhases.includes(progress.storyPhase);
                    return (
                      <div
                        key={sq.id}
                        className={`border-2 p-3.5 ${
                          done
                            ? 'border-emerald-500/45 bg-emerald-950/25'
                            : unlocked
                              ? 'border-amber-400/40 bg-[#0B1710]'
                              : 'border-[#1E3626] bg-[#070D09]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-amber-300">
                            {sq.seasonTag}
                          </span>
                          <span
                            className={`font-mono tabular-nums ${
                              done ? 'text-emerald-400' : 'text-sky-300'
                            }`}
                          >
                            {done ? 'Terminée' : unlocked ? sq.rewardText : 'Verrouillée'}
                          </span>
                        </div>
                        <div
                          className={`mt-1 text-sm font-semibold ${
                            unlocked ? 'text-white' : 'text-slate-500'
                          }`}
                        >
                          {unlocked ? sq.title : 'Scène à débloquer'}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                          {unlocked
                            ? sq.hint
                            : 'Progresse dans l’histoire principale pour déclencher ce moment.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* City Milestones */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-semibold text-emerald-300">
                  Missions d’Albuquerque ({progress.completedQuestIds.length}/
                  {STORY_QUESTS.length})
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {STORY_QUESTS.map((quest) => {
                    const done = progress.completedQuestIds.includes(quest.id);
                    const unlocked = progress.unlockedSceneIds.includes(quest.sceneId);
                    return (
                      <div
                        key={quest.id}
                        className={`border-2 p-3.5 ${
                          done
                            ? 'border-emerald-500/40 bg-emerald-950/20'
                            : 'border-[#23472E] bg-[#08110B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-amber-300">
                            Acte {quest.order}
                          </span>
                          <span className="font-mono text-emerald-400 tabular-nums">
                            {done ? 'Validé' : `+$${quest.rewardCash.toLocaleString('fr-FR')}`}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-white">
                          {unlocked || done ? quest.title : 'Zone non découverte'}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                          {unlocked || done
                            ? quest.hint
                            : "Avance dans l'histoire pour révéler ce secteur."}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Production & Economy Metrics */}
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="border-2 border-[#23472E] bg-[#08110B] p-3">
                  <div className="text-xs text-slate-400">Argent Propre</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-400 tabular-nums">
                    ${progress.cash.toLocaleString('fr-FR')}
                  </div>
                </div>
                <div className="border-2 border-[#23472E] bg-[#08110B] p-3">
                  <div className="text-xs text-slate-400">Argent Sale</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-300 tabular-nums">
                    ${progress.dirtyCash.toLocaleString('fr-FR')}
                  </div>
                </div>
                <div className="border-2 border-[#23472E] bg-[#08110B] p-3">
                  <div className="text-xs text-slate-400">Total Blanchi</div>
                  <div className="mt-1 font-mono text-base font-bold text-emerald-200 tabular-nums">
                    ${progress.launderedCash.toLocaleString('fr-FR')}
                  </div>
                </div>
                <div className="border-2 border-[#23472E] bg-[#08110B] p-3">
                  <div className="text-xs text-slate-400">Stock prêt</div>
                  <div className="mt-1 font-mono text-base font-bold text-sky-300 tabular-nums">
                    {progress.crystalStockGrams} g
                  </div>
                </div>
                <div className="border-2 border-[#23472E] bg-[#08110B] p-3">
                  <div className="text-xs text-slate-400">Cuvées</div>
                  <div className="mt-1 font-mono text-base font-bold text-white tabular-nums">
                    {progress.cookedBatches}
                  </div>
                </div>
                <div className="border-2 border-[#23472E] bg-[#08110B] p-3">
                  <div className="text-xs text-slate-400">Meilleure pureté</div>
                  <div className="mt-1 font-mono text-base font-bold text-amber-300 tabular-nums">
                    {progress.bestPurityPct > 0 ? `${progress.bestPurityPct}%` : '—'}
                  </div>
                </div>
              </section>

              {/* Street Dealer Payouts & Supermarket Restock Timer */}
              {(progress.pendingStreetPayouts.length > 0 || storeCooldownSec > 0) && (
                <section className="space-y-2 border-2 border-amber-400/35 bg-[#0A160E] p-4">
                  <div className="font-mono text-xs font-bold text-amber-300">
                    SUIVI DES AFFAIRES EN COURS
                  </div>
                  {progress.pendingStreetPayouts.map((po) => {
                    const sec = Math.max(0, Math.ceil((po.readyAt - nowMs) / 1000));
                    return (
                      <div
                        key={po.id}
                        className="flex items-center justify-between text-xs text-slate-200 tabular-nums"
                      >
                        <span>
                          Revente {po.actorName} (+${po.amountDirty.toLocaleString('fr-FR')} sale)
                        </span>
                        <span className="font-mono text-emerald-300">
                          {sec > 0 ? `Dans ${sec}s` : 'Prêt à encaisser !'}
                        </span>
                      </div>
                    );
                  })}
                  {storeCooldownSec > 0 && (
                    <div className="flex items-center justify-between text-xs text-slate-200 tabular-nums">
                      <span>Livraison Save-On (réassort précurseurs)</span>
                      <span className="font-mono text-amber-300">
                        Disponible dans {storeCooldownSec}s
                      </span>
                    </div>
                  )}
                </section>
              )}

              {/* Lab Equipment */}
              <section className="space-y-2.5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <PixelUiIcon name="flask" size={16} />
                  <span>
                    Matériel du Laboratoire ({progress.placedRvGearIds.length}/3 posés)
                  </span>
                </h3>
                <div className="divide-y divide-[#1C3825] border-2 border-[#23472E] bg-[#08110B]">
                  {Object.entries(GEAR_DESCRIPTIONS).map(([id, info]) => {
                    const owned = progress.stolenGearIds.includes(id);
                    const placed = progress.placedRvGearIds.includes(id);
                    const known = owned || KNOWN_GEAR_PHASES.includes(progress.storyPhase);
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div>
                          <div
                            className={`text-sm font-medium ${
                              owned ? 'text-white' : 'text-slate-500'
                            }`}
                          >
                            {known ? info.name : 'Matériel inconnu'}
                          </div>
                          <div className="text-xs text-slate-400">
                            {owned
                              ? info.detail
                              : known
                                ? 'À récupérer au lycée J.P. Wynne.'
                                : "À découvrir plus tard dans l'histoire."}
                          </div>
                        </div>
                        <span
                          className={`font-mono text-xs ${
                            placed
                              ? 'text-emerald-400'
                              : owned
                                ? 'text-amber-300'
                                : 'text-slate-600'
                          }`}
                        >
                          {placed ? 'Sur établi' : owned ? 'Dans le sac' : 'Verrouillé'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Finite Precursors & Special Assets */}
              <section className="space-y-2.5">
                <h3 className="text-sm font-semibold text-emerald-300">
                  Précurseurs Finis & Atouts
                </h3>
                <div className="divide-y divide-[#1C3825] border-2 border-[#23472E] bg-[#08110B]">
                  {[
                    {
                      name: 'Pseudoéphédrine',
                      qty: progress.pseudoQty,
                      known: KNOWN_SUPPLY_PHASES.includes(progress.storyPhase),
                      hint: 'Comptoir Save-On · 1 dose par cook RV.',
                    },
                    {
                      name: 'Piles Lithium & Phosphore',
                      qty: progress.lithiumQty,
                      known: KNOWN_SUPPLY_PHASES.includes(progress.storyPhase),
                      hint: 'Rayon Save-On · 1 dose par cook RV.',
                    },
                    {
                      name: 'Solvant Anhydre',
                      qty: progress.solventQty,
                      known: KNOWN_SUPPLY_PHASES.includes(progress.storyPhase),
                      hint: 'Rayon Save-On · 1 dose par cook RV.',
                    },
                    {
                      name: 'Fûts de Méthylamine',
                      qty: progress.methylamineQty,
                      known:
                        progress.methylamineQty > 0 ||
                        ['gus_pollos_heist', 'superlab_yellow_cook', 'post_raid_unlocked'].includes(
                          progress.storyPhase,
                        ),
                      hint: 'Voie Ferrée du désert · 1 fût par cook Superlabo.',
                    },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between gap-4 px-4 py-3"
                    >
                      <div>
                        <div
                          className={`text-sm font-medium ${
                            row.known ? 'text-white' : 'text-slate-500'
                          }`}
                        >
                          {row.known ? row.name : 'Composant inconnu'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {row.known ? row.hint : "À débloquer au fil de l'histoire."}
                        </div>
                      </div>
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          row.qty > 0 ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {row.known ? `x${row.qty}` : 'Verrouillé'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
