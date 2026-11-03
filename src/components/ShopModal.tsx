import React, { useState } from 'react';
import narratorShopImg from '../assets/narrator-shop-cropped.png';
import { CARDS_DATA } from '../game/cardsData';
import { Card, Player } from '../types/game';

interface ShopModalProps {
  player: Player;
  hasExplosionInGame?: boolean;
  onBuyCard: (cardId: string) => void;
  onClose: () => void;
}

const RARITY_STYLES: Record<
  Card['rarity'],
  { color: string; label: string; bg: string }
> = {
  common: {
    color: '#E0E0E0',
    label: 'Commune',
    bg: 'bg-zinc-900/90',
  },
  uncommon: {
    color: '#4ADE80',
    label: 'Peu commune',
    bg: 'bg-emerald-950/70',
  },
  rare: {
    color: '#60A5FA',
    label: 'Rare',
    bg: 'bg-blue-950/70',
  },
  epic: {
    color: '#C084FC',
    label: 'Épique',
    bg: 'bg-purple-950/70',
  },
  legendary: {
    color: '#FBBF24',
    label: 'Légendaire',
    bg: 'bg-amber-950/80',
  },
};

const RARITY_WEIGHT: Record<Card['rarity'], number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 4,
  legendary: 5,
};

type CardCategory = 'all' | 'legendary' | 'traps' | 'movement' | 'tactics';

export const ShopModal: React.FC<ShopModalProps> = ({
  player,
  hasExplosionInGame = false,
  onBuyCard,
  onClose,
}) => {
  const [lastPurchasedId, setLastPurchasedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CardCategory>('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const handleAttemptPurchase = (card: Card) => {
    const isSoldOut = Boolean(card.isUniquePerGame && hasExplosionInGame);
    if (isSoldOut || player.coins < card.price) {
      return;
    }

    onBuyCard(card.id);
    setLastPurchasedId(card.id);

    setTimeout(() => {
      setLastPurchasedId(null);
    }, 1000);
  };

  const filteredCards = CARDS_DATA.filter((card) => {
    if (selectedCategory === 'all') return true;
    if (selectedCategory === 'legendary') {
      return card.rarity === 'legendary' || card.rarity === 'epic';
    }
    if (selectedCategory === 'traps') {
      return (
        card.effectType.includes('trap') ||
        card.effectType.includes('cursed') ||
        card.effectType.includes('block')
      );
    }
    if (selectedCategory === 'movement') {
      return (
        card.effectType.includes('teleport') ||
        card.effectType.includes('sprint') ||
        card.effectType.includes('dice')
      );
    }
    if (selectedCategory === 'tactics') {
      return (
        card.effectType === 'steal_fragment' ||
        card.effectType === 'banquo' ||
        card.effectType === 'coins' ||
        card.effectType === 'fragment_chaos'
      );
    }
    return true;
  });

  const sortedCards = [...filteredCards].sort((a, b) => {
    const diff = RARITY_WEIGHT[a.rarity] - RARITY_WEIGHT[b.rarity];
    if (diff !== 0) {
      return sortOrder === 'asc' ? diff : -diff;
    }
    return sortOrder === 'asc' ? a.price - b.price : b.price - a.price;
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none animate-fade-in"
      onClick={onClose}
    >
      <style>{`
        @keyframes cardPurchaseSuccess {
          0% { transform: scale(0.95); }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        .anim-purchase-pop {
          animation: cardPurchaseSuccess 0.35s ease-out;
        }
      `}</style>

      {/* Conteneur principal avec hauteur garantie */}
      <div
        className="w-full max-w-4xl h-[92dvh] sm:h-[88vh] max-h-[94vh] bg-[#16120F]/98 border-3 sm:border-4 border-[#D4AF37] rounded-3xl flex flex-col shadow-[0_0_50px_rgba(212,175,55,0.4)] overflow-hidden text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ====================================================================
            EN-TÊTE : DON FUEGO EN PERSONNE AVEC SES CARTES ET SA CANNE (AUCUN EMOJI HORS PIÈCES)
            ==================================================================== */}
        <div className="relative p-2.5 sm:p-3.5 bg-gradient-to-r from-[#241710] via-[#332014] to-[#1C120C] border-b-2 border-[#D4AF37]/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            {/* Le Maître d'El Fuego avec ses cartes et sa canne */}
            <div className="relative shrink-0 flex items-center justify-center">
              <div className="absolute inset-0 bg-gradient-to-t from-amber-500/30 via-orange-500/20 to-transparent blur-md rounded-full scale-110 pointer-events-none" />
              <img
                src={narratorShopImg}
                alt="Don Fuego, le Maître Marchand"
                className="h-16 sm:h-20 md:h-24 w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
              />
            </div>

            {/* Titre & Porte-monnaie du joueur (seul emoji autorisé : pièces 🪙) */}
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-black text-[#FFD700] uppercase tracking-wider drop-shadow">
                L'Échoppe de Don Fuego
              </h2>
              <div className="flex items-center gap-2 mt-0.5 sm:mt-1 flex-wrap">
                <span className="text-xs text-gray-300 font-bold">Votre bourse :</span>
                <span className="px-2.5 py-0.5 rounded-full bg-black/80 border border-[#FFD700]/70 text-[#FFD700] font-black text-xs sm:text-sm flex items-center gap-1 shadow">
                  <span>🪙</span>
                  <span>{player.coins} pièces</span>
                </span>
              </div>
            </div>
          </div>

          {/* Bouton croix de fermeture rapide en haut à droite */}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/70 hover:bg-black border border-[#D4AF37]/70 text-white hover:text-[#D4AF37] font-black text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer shadow-md active:scale-90 shrink-0"
            title="Fermer l'échoppe"
          >
            ✕
          </button>
        </div>

        {/* ====================================================================
            BARRE D'ONGLETS / FILTRES RAPIDES DES CARTES (SANS EMOJIS)
            ==================================================================== */}
        <div className="px-3 sm:px-4 py-1.5 sm:py-2 bg-[#1B1511] border-b border-[#D4AF37]/30 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#D4AF37] text-black shadow-md'
                : 'bg-black/50 text-gray-300 hover:text-white border border-white/10'
            }`}
          >
            Toutes ({CARDS_DATA.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('legendary')}
            className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'legendary'
                ? 'bg-amber-500 text-black shadow-md'
                : 'bg-black/50 text-amber-300 hover:text-white border border-amber-500/30'
            }`}
          >
            Légendaires
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('traps')}
            className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'traps'
                ? 'bg-emerald-500 text-black shadow-md'
                : 'bg-black/50 text-emerald-300 hover:text-white border border-emerald-500/30'
            }`}
          >
            Pièges
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('movement')}
            className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'movement'
                ? 'bg-blue-500 text-black shadow-md'
                : 'bg-black/50 text-blue-300 hover:text-white border border-blue-500/30'
            }`}
          >
            Déplacement
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory('tactics')}
            className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === 'tactics'
                ? 'bg-purple-500 text-black shadow-md'
                : 'bg-black/50 text-purple-300 hover:text-white border border-purple-500/30'
            }`}
          >
            Tactiques
          </button>

          {/* Bouton d'inversion du tri par rareté */}
          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
            className="ml-auto px-2.5 sm:px-3 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap bg-black/60 hover:bg-black text-amber-300 border border-amber-500/40 flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-all"
            title="Inverser le tri par rareté"
          >
            <span>Rareté :</span>
            <span>{sortOrder === 'asc' ? 'Commune ➔ Légendaire' : 'Légendaire ➔ Commune'}</span>
          </button>
        </div>

        {/* ====================================================================
            CATALOGUE DES CARTES MAGIQUES (Zone scrollable garantie avec min-h-0)
            ==================================================================== */}
        <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-4 space-y-2 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-3 bg-[#110D0A]">
          {sortedCards.map((card) => {
            const rarity = RARITY_STYLES[card.rarity];
            const isSoldOut = Boolean(card.isUniquePerGame && hasExplosionInGame);
            const canAfford = player.coins >= card.price && !isSoldOut;
            const isJustPurchased = lastPurchasedId === card.id;

            return (
              <div
                key={card.id}
                className={`p-2.5 sm:p-3 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all relative ${
                  rarity.bg
                } ${canAfford ? 'hover:scale-[1.01]' : 'opacity-85'} ${
                  isJustPurchased ? 'anim-purchase-pop ring-4 ring-[#FFD700]' : ''
                }`}
                style={{
                  borderColor: canAfford ? rarity.color : 'rgba(255,255,255,0.18)',
                }}
              >
                {/* Nom, description & badge de rareté (sans aucun emoji) */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-black text-xs sm:text-sm text-white drop-shadow">
                      {card.name}
                    </span>
                    <span
                      className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded-full"
                      style={{
                        backgroundColor: `${rarity.color}25`,
                        color: rarity.color,
                        border: `1px solid ${rarity.color}`,
                      }}
                    >
                      {rarity.label}
                    </span>
                  </div>

                  <p className="text-[11px] sm:text-xs text-gray-200 mt-1 leading-snug">
                    {card.description}
                  </p>
                </div>

                {/* Bouton d'achat interactif avec uniquement le prix en pièces */}
                <button
                  type="button"
                  onClick={() => handleAttemptPurchase(card)}
                  disabled={isSoldOut}
                  className={`px-3 py-2 rounded-xl font-black text-xs shrink-0 flex items-center justify-center min-w-[55px] sm:min-w-[64px] shadow-lg transition-all cursor-pointer ${
                    isSoldOut
                      ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed opacity-60'
                      : canAfford
                      ? 'bg-gradient-to-r from-[#FFD700] via-[#FFA500] to-[#FF8C00] hover:from-[#FFE04D] hover:to-[#FFA000] text-black border border-[#FFD700] active:scale-95 shadow-[0_0_15px_rgba(255,215,0,0.4)]'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-amber-200/60 border border-white/10 active:scale-95'
                  }`}
                  title={
                    isSoldOut
                      ? 'Carte unique déjà utilisée'
                      : canAfford
                      ? `Acheter pour ${card.price} pièces`
                      : `Il vous manque ${card.price - player.coins} pièces`
                  }
                >
                  {isSoldOut ? (
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Épuisé
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 text-xs sm:text-sm font-black">
                      <span>🪙</span>
                      <span>{card.price}</span>
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* ====================================================================
            PIED DE PAGE DE L'ÉCHOPPE : STATUT DES CARTES EN MAIN & SORTIE (SANS EMOJIS)
            ==================================================================== */}
        <div className="p-2.5 sm:p-3.5 bg-[#18120D] border-t-2 border-[#D4AF37]/50 flex items-center justify-between gap-2 shrink-0">
          <div className="text-xs text-gray-300 font-bold flex items-center gap-1.5 sm:gap-2">
            <span>Cartes en main :</span>
            <span className="px-2 py-0.5 rounded-full bg-black/70 border border-amber-500/50 text-[#FFD700] font-black text-xs">
              {player.cards.length} carte{player.cards.length > 1 ? 's' : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-[#5FA573] via-[#4A8B5E] to-[#386D4A] hover:from-[#6BB780] hover:to-[#437D54] border-2 border-[#D4AF37] text-white font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2"
          >
            <span>Continuer</span>
            <span>➔</span>
          </button>
        </div>
      </div>
    </div>
  );
};
