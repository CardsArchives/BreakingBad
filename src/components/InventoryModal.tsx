import React, { useEffect, useRef, useState } from 'react';
import {
  CharacterSpriteSet,
  renderPosedHero256,
} from '../engine/spriteAnimator';
import {
  PlayerProgressSave,
  PROP_CATALOG,
  PropKind,
} from '../types/gameWorld';
import { getCharacterSkin, getSkinCacheKey } from '../types/hero';
import { PixelUiIcon, SpriteCanvasIcon } from './PixelIcons';

export interface InventoryItemEntry {
  id: string;
  label: string;
  category: 'gear' | 'equipment' | 'supply' | 'prop' | 'resource';
  description: string;
  owned: boolean;
  count?: number;
  propKind?: PropKind;
  placedInRv?: boolean;
  equipped?: boolean;
}

export function buildInventoryItems(
  progress: PlayerProgressSave,
): InventoryItemEntry[] {
  const items: InventoryItemEntry[] = [];

  // Stolen RV Lab Gear
  if (progress.stolenGearIds.includes('gear-glassware')) {
    items.push({
      id: 'gear-glassware',
      label: 'Verrerie Pyrex',
      category: 'gear',
      description: 'Ballons Kjeldahl et condenseurs à reflux pour l’établi du van.',
      owned: true,
      placedInRv: progress.placedRvGearIds.includes('gear-glassware'),
    });
  }
  if (progress.stolenGearIds.includes('gear-masks')) {
    items.push({
      id: 'gear-masks',
      label: 'Masque Respiratoire 3M',
      category: 'equipment',
      description:
        'Demi-masque à doubles cartouches + lunettes labo. Indispensable pour cuisiner sans s’intoxiquer.',
      owned: true,
      placedInRv: progress.placedRvGearIds.includes('gear-masks'),
      equipped: progress.equippedMask,
    });
  }
  if (progress.stolenGearIds.includes('gear-reagents')) {
    items.push({
      id: 'gear-reagents',
      label: 'Plaques & Balances',
      category: 'gear',
      description: 'Plaques chauffantes régulées et balances de précision pour le labo.',
      owned: true,
      placedInRv: progress.placedRvGearIds.includes('gear-reagents'),
    });
  }

  // Heisenberg Hat & Shades
  if (progress.unlockedHat) {
    items.push({
      id: 'gear-heisenberg-hat',
      label: 'Chapeau & Lunettes',
      category: 'equipment',
      description: 'Pork-pie noir et lunettes teintées : la signature d’Heisenberg.',
      owned: true,
      equipped: progress.equippedHat,
    });
  }

  // Chem Suit
  if (progress.unlockedChemSuit) {
    items.push({
      id: 'gear-chem-suit',
      label: 'Combi Jaune Labo',
      category: 'equipment',
      description: 'Combinaison intégrale hazmat jaune du Superlabo.',
      owned: true,
      equipped: progress.activeSkinId === 'chem',
    });
  }

  // A1A Car Wash Key
  if (progress.carWashOwned) {
    items.push({
      id: 'a1a-carwash-key',
      label: 'Clés A1A Car Wash',
      category: 'equipment',
      description: 'Titre de propriété du A1A Car Wash : blanchiment sans commission (0%).',
      owned: true,
      equipped: true,
    });
  }

  // Lunch
  if (progress.hasLunch) {
    items.push({
      id: 'lunch-box',
      label: 'Repas de Skyler',
      category: 'supply',
      description: 'Sandwich préparé par Skyler dans ton sac à dos.',
      owned: true,
    });
  }

  // Fulminated Mercury
  if (progress.hasFulminate) {
    items.push({
      id: 'sup-fulminate',
      label: 'Mercure Fulminé',
      category: 'supply',
      description:
        'Cristaux blancs hautement instables. « Ceci n’est pas de la meth. » À utiliser au QG de Tuco.',
      owned: true,
    });
  }

  // Finite Supermarket Precursor Quantities
  if (progress.pseudoQty > 0 || progress.boughtSuppliesIds.includes('sup-pseudo')) {
    items.push({
      id: 'sup-pseudo',
      label: 'Pseudoéphédrine',
      category: 'supply',
      description: 'Boîtes de précurseur pharmaceutique (1 dose par cuvée dans le Van).',
      owned: true,
      count: Math.max(progress.pseudoQty, 0),
    });
  }
  if (progress.lithiumQty > 0 || progress.boughtSuppliesIds.includes('sup-lithium')) {
    items.push({
      id: 'sup-lithium',
      label: 'Piles Lithium',
      category: 'supply',
      description: 'Piles haute densité et phosphore pour la réduction chimique.',
      owned: true,
      count: Math.max(progress.lithiumQty, 0),
    });
  }
  if (progress.solventQty > 0 || progress.boughtSuppliesIds.includes('sup-solvent')) {
    items.push({
      id: 'sup-solvent',
      label: 'Solvant Anhydre',
      category: 'supply',
      description: 'Combustible camping et solvant de cristallisation.',
      owned: true,
      count: Math.max(progress.solventQty, 0),
    });
  }

  // Methylamine Drums (Superlab)
  if (progress.methylamineQty > 0) {
    items.push({
      id: 'methylamine-drums',
      label: 'Fûts Méthylamine',
      category: 'resource',
      description: 'Fûts industriels pour cuisiner la Blue Sky 99,1% au Superlabo (1 fût par cuvée).',
      owned: true,
      count: progress.methylamineQty,
    });
  }

  // Crystal Stock
  if (progress.crystalStockGrams > 0) {
    items.push({
      id: 'crystal-batch',
      label: `Stock Crystal (${progress.crystalStockGrams} g)`,
      category: 'resource',
      description: `Meilleure pureté enregistrée : ${progress.bestPurityPct || 75}%. Confie-la aux dealers ou à Tuco.`,
      owned: true,
      count: progress.crystalStockGrams,
    });
  }

  // Placeable world props
  for (const prop of PROP_CATALOG) {
    const qty = progress.ownedPropCounts[prop.id] ?? 0;
    if (qty > 0) {
      items.push({
        id: `prop:${prop.id}`,
        label: prop.label,
        category: 'prop',
        description: 'Objet interactif plaçable au sol dans tes repaires.',
        owned: true,
        count: qty,
        propKind: prop.id,
      });
    }
  }

  return items;
}

export const PixelItemIcon: React.FC<{
  itemId: string;
  size?: number;
  propCanvases?: Record<string, HTMLCanvasElement>;
}> = ({ itemId, size = 24, propCanvases = {} }) => {
  const s = size;

  const spriteKeyMap: Record<string, string> = {
    'gear-glassware': 'cook-condenser',
    'gear-masks': 'lock-mask-goggles',
    'gear-reagents': 'lock-hotplate-scale',
    'gear-heisenberg-hat': 'item-heisenberg-hat',
    'sup-fulminate': 'item-fulminate',
    'sup-pseudo': 'item-precursors',
    'sup-lithium': 'item-precursors',
    'sup-solvent': 'item-precursors',
    'methylamine-drums': 'hazard-drum',
    'a1a-carwash-key': 'item-a1a-key',
    'crystal-batch': 'item-cartel-case',
    'lunch-box': 'item-pollos-meal',
  };

  if (itemId.startsWith('prop:')) {
    const propKind = itemId.slice(5);
    if (propCanvases[propKind]) {
      return (
        <SpriteCanvasIcon
          sprite={propCanvases[propKind]}
          fallback="bag"
          size={s}
        />
      );
    }
  }

  const mappedKey = spriteKeyMap[itemId];
  if (mappedKey && propCanvases[mappedKey]) {
    return (
      <SpriteCanvasIcon
        sprite={propCanvases[mappedKey]}
        fallback="flask"
        size={s}
      />
    );
  }

  if (itemId === 'gear-masks') {
    return (
      <svg width={s} height={s} viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
        <rect x="2" y="3" width="12" height="4" fill="#111827" />
        <rect x="3" y="4" width="4" height="2" fill="rgba(186,230,253,0.75)" />
        <rect x="9" y="4" width="4" height="2" fill="rgba(186,230,253,0.75)" />
        <rect x="5" y="7" width="6" height="6" fill="#1F2730" />
        <rect x="6" y="8" width="4" height="3" fill="#374151" />
        <rect x="7" y="10" width="2" height="2" fill="#11161D" />
        <rect x="1" y="9" width="4" height="4" fill="#27303B" />
        <rect x="2" y="10" width="2" height="2" fill="#64748B" />
        <rect x="11" y="9" width="4" height="4" fill="#27303B" />
        <rect x="12" y="10" width="2" height="2" fill="#64748B" />
      </svg>
    );
  }
  if (itemId === 'gear-heisenberg-hat') {
    return <PixelUiIcon name="hat" size={s} />;
  }
  if (itemId === 'gear-chem-suit') {
    return (
      <svg width={s} height={s} viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
        <rect x="5" y="2" width="6" height="3" fill="#FACC15" />
        <rect x="3" y="5" width="10" height="6" fill="#EAB308" />
        <rect x="7" y="5" width="2" height="6" fill="#0F172A" />
        <rect x="4" y="11" width="3" height="4" fill="#CA8A04" />
        <rect x="9" y="11" width="3" height="4" fill="#CA8A04" />
      </svg>
    );
  }
  if (itemId === 'a1a-carwash-key') {
    return <PixelUiIcon name="key" size={s} />;
  }
  if (itemId === 'sup-fulminate') {
    return <PixelUiIcon name="spark" size={s} />;
  }
  if (itemId === 'gear-glassware') {
    return <PixelUiIcon name="flask" size={s} />;
  }
  if (itemId === 'gear-reagents') {
    return <PixelUiIcon name="flame" size={s} />;
  }
  if (itemId === 'crystal-batch') {
    return (
      <svg width={s} height={s} viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
        <rect x="5" y="2" width="6" height="12" fill="#0284C7" />
        <rect x="6" y="3" width="4" height="10" fill="#38BDF8" />
        <rect x="7" y="4" width="2" height="6" fill="#E0F2FE" />
      </svg>
    );
  }
  if (itemId.startsWith('prop:')) {
    return (
      <svg width={s} height={s} viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixelated">
        <rect x="3" y="3" width="10" height="10" fill="#2563EB" />
        <rect x="3" y="6" width="10" height="2" fill="#1E293B" />
        <rect x="3" y="10" width="10" height="2" fill="#1E293B" />
        <rect x="4" y="4" width="3" height="2" fill="#60A5FA" />
      </svg>
    );
  }
  return <PixelUiIcon name="bag" size={s} />;
};

interface InventoryModalProps {
  progress: PlayerProgressSave;
  spritesByKey: Record<string, CharacterSpriteSet | undefined>;
  propCanvases?: Record<string, HTMLCanvasElement>;
  onToggleMask: () => void;
  onToggleHat: () => void;
  onToggleChemSuit: () => void;
  onPlaceRvGear: (gearId: string) => void;
  onStartPlaceProp: (kind: PropKind) => void;
  onPinToHotbar: (itemId: string) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  progress,
  spritesByKey,
  propCanvases = {},
  onToggleMask,
  onToggleHat,
  onToggleChemSuit,
  onPlaceRvGear,
  onStartPlaceProp,
  onPinToHotbar,
  onClose,
}) => {
  const items = buildInventoryItems(progress);
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? '');
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const selectedItem =
    items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'i') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const skin = getCharacterSkin(progress.activeCharId, progress.activeSkinId);
    const set = spritesByKey[getSkinCacheKey(progress.activeCharId, skin.id)];
    if (!set) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(canvas.width / 256, canvas.height / 256);
    renderPosedHero256(ctx, set.S, skin.sprites.S, {
      action: 'idle',
      emote: null,
      emoteProgress: 0,
      phase: 0,
      isMoving: false,
      showCrystalGlow: false,
      accentRgb: skin.accentRgb,
      dir: 'S',
      wearMask: progress.equippedMask,
      wearHat: progress.equippedHat && skin.id !== 'heisenberg',
      wearShades:
        progress.equippedHat && !progress.equippedMask && skin.id !== 'heisenberg',
    });
    ctx.restore();
  }, [
    progress.activeCharId,
    progress.activeSkinId,
    progress.equippedHat,
    progress.equippedMask,
    spritesByKey,
  ]);

  const isInRv = progress.sceneId === 'rv_interior';
  const hasMasks = progress.stolenGearIds.includes('gear-masks');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Inventaire et Équipement"
    >
      <div className="pixel-box flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#23472E] px-6 py-4">
          <div className="flex items-center gap-3">
            <PixelUiIcon name="bag" size={22} />
            <div>
              <h2 className="pixel-text-shadow-sm font-display text-xl font-bold text-white">
                Inventaire & Équipement
              </h2>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400 tabular-nums">
                <span className="text-emerald-400">
                  Propre : ${progress.cash.toLocaleString('fr-FR')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">
                  Sale : ${progress.dirtyCash.toLocaleString('fr-FR')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-300">
                  Stock : {progress.crystalStockGrams} g
                </span>
                {progress.bestPurityPct > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-200">
                      Pureté {progress.bestPurityPct}%
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn flex min-h-[38px] items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs text-slate-200 hover:text-white"
          >
            <PixelUiIcon name="close" size={14} />
            <span>Fermer [I]</span>
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-5 overflow-y-auto p-6 md:grid-cols-[260px_1fr]">
          {/* Left: Character Equipment & Outfits */}
          <div className="space-y-3 border-2 border-[#23472E] bg-[#08110B] p-4">
            <div className="font-mono text-xs font-bold text-emerald-300">
              TENUE ACTIVE
            </div>
            <div className="flex justify-center border-2 border-[#23472E] bg-[#060B08] py-3">
              <canvas
                ref={previewCanvasRef}
                width={128}
                height={128}
                className="h-32 w-32 pixelated"
              />
            </div>

            <div className="space-y-2">
              {/* Mask Toggle */}
              <button
                type="button"
                disabled={!hasMasks}
                onClick={onToggleMask}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs ${
                  !hasMasks
                    ? 'cursor-not-allowed border-2 border-white/10 bg-black/30 text-slate-500'
                    : progress.equippedMask
                      ? 'pixel-btn-active text-white'
                      : 'pixel-btn text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelUiIcon name="shield" size={14} />
                  <span>Masque 3M & Lunettes</span>
                </span>
                {!hasMasks ? (
                  <PixelUiIcon name="lock" size={14} />
                ) : (
                  <span className="font-mono text-[10px]">
                    {progress.equippedMask ? 'PORTÉ' : 'RETIRÉ'}
                  </span>
                )}
              </button>

              {/* Heisenberg Hat Toggle */}
              <button
                type="button"
                disabled={!progress.unlockedHat}
                onClick={onToggleHat}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs ${
                  !progress.unlockedHat
                    ? 'cursor-not-allowed border-2 border-white/10 bg-black/30 text-slate-500'
                    : progress.equippedHat
                      ? 'pixel-btn-active text-white'
                      : 'pixel-btn text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelUiIcon name="hat" size={14} />
                  <span>Chapeau Heisenberg</span>
                </span>
                {!progress.unlockedHat ? (
                  <PixelUiIcon name="lock" size={14} />
                ) : (
                  <span className="font-mono text-[10px]">
                    {progress.equippedHat ? 'PORTÉ' : 'RETIRÉ'}
                  </span>
                )}
              </button>

              {/* Chem Suit Toggle */}
              <button
                type="button"
                disabled={!progress.unlockedChemSuit}
                onClick={onToggleChemSuit}
                className={`flex min-h-[40px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs ${
                  !progress.unlockedChemSuit
                    ? 'cursor-not-allowed border-2 border-white/10 bg-black/30 text-slate-500'
                    : progress.activeSkinId === 'chem'
                      ? 'pixel-btn-active text-amber-200'
                      : 'pixel-btn text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelUiIcon name="spark" size={14} />
                  <span>Combi Jaune Labo</span>
                </span>
                {!progress.unlockedChemSuit ? (
                  <PixelUiIcon name="lock" size={14} />
                ) : (
                  <span className="font-mono text-[10px]">
                    {progress.activeSkinId === 'chem' ? 'ENFILÉE' : 'PROF S1'}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Right: Grid Slots + Action Inspector */}
          <div className="flex flex-col justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center justify-between font-mono text-xs text-emerald-300">
                <span>CONTENU DU SAC ({items.length})</span>
                <span className="text-slate-400">Clique pour inspecter / placer</span>
              </div>

              {items.length === 0 ? (
                <div className="border-2 border-[#23472E] bg-[#08110B] p-8 text-center text-xs text-slate-400">
                  Ton sac est encore vide. Commence par parler à Skyler et explorer les lieux !
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {items.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    const pinned = progress.hotbarIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`flex flex-col items-center gap-1.5 border-2 p-2.5 text-center transition-colors ${
                          isSelected
                            ? 'border-emerald-400 bg-emerald-950/50'
                            : 'border-[#23472E] bg-[#08110B] hover:border-emerald-400/50'
                        }`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center border border-[#23472E] bg-[#050907]">
                          <PixelItemIcon
                            itemId={item.id}
                            size={28}
                            propCanvases={propCanvases}
                          />
                        </div>
                        <div className="line-clamp-1 text-[11px] font-medium text-white">
                          {item.label}
                        </div>
                        <div className="font-mono text-[9px] text-emerald-300">
                          {item.equipped
                            ? 'Équipé'
                            : item.placedInRv
                              ? 'Sur établi'
                              : item.count !== undefined
                                ? item.id === 'crystal-batch'
                                  ? `${item.count} g`
                                  : `x${item.count}`
                                : pinned
                                  ? 'Touche [1-6]'
                                  : 'En sac'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedItem && (
              <div className="border-2 border-[#2D5E3C] bg-[#0A160E] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#2D5E3C] bg-[#050907]">
                      <PixelItemIcon
                        itemId={selectedItem.id}
                        size={32}
                        propCanvases={propCanvases}
                      />
                    </div>
                    <div>
                      <div className="font-display text-base font-bold text-white">
                        {selectedItem.label}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {selectedItem.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedItem.id === 'gear-masks' && (
                    <button
                      type="button"
                      onClick={onToggleMask}
                      className="pixel-btn-active flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs text-white"
                    >
                      <PixelUiIcon name="check" size={14} />
                      <span>
                        {progress.equippedMask
                          ? 'Retirer le masque'
                          : 'Équiper le masque'}
                      </span>
                    </button>
                  )}

                  {selectedItem.id === 'gear-heisenberg-hat' && (
                    <button
                      type="button"
                      onClick={onToggleHat}
                      className="pixel-btn-active flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs text-white"
                    >
                      <PixelUiIcon name="check" size={14} />
                      <span>
                        {progress.equippedHat
                          ? 'Retirer le chapeau'
                          : 'Porter le chapeau'}
                      </span>
                    </button>
                  )}

                  {selectedItem.id === 'gear-chem-suit' && (
                    <button
                      type="button"
                      onClick={onToggleChemSuit}
                      className="pixel-btn-active flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs text-white"
                    >
                      <PixelUiIcon name="check" size={14} />
                      <span>
                        {progress.activeSkinId === 'chem'
                          ? 'Remettre tenue Prof'
                          : 'Enfiler Combi Jaune'}
                      </span>
                    </button>
                  )}

                  {(selectedItem.id === 'gear-glassware' ||
                    selectedItem.id === 'gear-masks' ||
                    selectedItem.id === 'gear-reagents') &&
                    !selectedItem.placedInRv && (
                      <button
                        type="button"
                        disabled={!isInRv}
                        onClick={() => onPlaceRvGear(selectedItem.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs ${
                          isInRv
                            ? 'pixel-btn-active text-white'
                            : 'cursor-not-allowed border-2 border-white/10 bg-black/30 text-slate-500'
                        }`}
                      >
                        <PixelUiIcon name="flask" size={14} />
                        <span>
                          {isInRv
                            ? 'Poser sur l’établi du Van'
                            : 'Va dans le Van pour poser'}
                        </span>
                      </button>
                    )}

                  {selectedItem.propKind && (
                    <button
                      type="button"
                      onClick={() => {
                        onStartPlaceProp(selectedItem.propKind!);
                        onClose();
                      }}
                      className="pixel-btn-active flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs text-white"
                    >
                      <PixelUiIcon name="bag" size={14} />
                      <span>Placer dans le décor</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onPinToHotbar(selectedItem.id)}
                    className="pixel-btn px-3 py-1.5 font-mono text-xs text-emerald-200"
                  >
                    {progress.hotbarIds.includes(selectedItem.id)
                      ? 'Retirer touche [1-6]'
                      : 'Raccourci touche [1-6]'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
