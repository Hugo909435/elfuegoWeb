import React, { useState } from 'react';
import { FRAGMENTS } from '../game/boardData';
import { Card, Player } from '../types/game';

interface PlayerCardsModalProps {
  player: Player;
  allPlayers: Player[];
  isMyTurn: boolean;
  onUseCard: (
    cardId: string,
    targetPlayerId?: string,
    stealDiceRoll?: number
  ) => void;
  onClose: () => void;
}

const RARITY_COLORS: Record<Card['rarity'], string> = {
  common: '#9E9E9E',
  uncommon: '#4CAF50',
  rare: '#2196F3',
  epic: '#9C27B0',
  legendary: '#FF9800',
};

const RARITY_LABELS: Record<Card['rarity'], string> = {
  common: 'Commune',
  uncommon: 'Peu commune',
  rare: 'Rare',
  epic: 'Épique',
  legendary: 'Légendaire',
};

export const PlayerCardsModal: React.FC<PlayerCardsModalProps> = ({
  player,
  allPlayers,
  isMyTurn,
  onUseCard,
  onClose,
}) => {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [targetPlayerId, setTargetPlayerId] = useState<string>('');

  // État pour la modale de dé "Vol de Fragment" (steal_fragment_dialog.dart : réussite sur 6 uniquement, 20% de chance)
  const [stealRolling, setStealRolling] = useState(false);
  const [stealRollResult, setStealRollResult] = useState<number | null>(null);

  const otherPlayers = allPlayers.filter((p) => p.id !== player.id);

  const requiresTarget = (effect: Card['effectType']) =>
    [
      'steal_fragment',
      'cursed_dice_player',
      'teleport_target',
      'block_player',
    ].includes(effect);

  const handleSelectCard = (card: Card) => {
    if (selectedCard?.id === card.id) {
      setSelectedCard(null);
      setStealRollResult(null);
      return;
    }
    setSelectedCard(card);
    setStealRollResult(null);
    if (otherPlayers.length > 0 && !targetPlayerId) {
      setTargetPlayerId(otherPlayers[0].id);
    }
  };

  const handleRollStealDie = () => {
    if (!selectedCard || !targetPlayerId || stealRolling) return;
    setStealRolling(true);
    let ticks = 0;
    const timer = setInterval(() => {
      setStealRollResult(Math.floor(Math.random() * 6) + 1);
      ticks++;
      if (ticks >= 14) {
        clearInterval(timer);
        // 20% de chance d'obtenir un 6 comme dans StealFragmentDialog mobile
        const finalRoll =
          Math.random() < 0.2 ? 6 : Math.floor(Math.random() * 5) + 1;
        setStealRollResult(finalRoll);
        setStealRolling(false);
        setTimeout(() => {
          onUseCard(selectedCard.id, targetPlayerId, finalRoll);
          setSelectedCard(null);
          setStealRollResult(null);
          onClose();
        }, 1200);
      }
    }, 65);
  };

  const handleConfirmUseCard = () => {
    if (!selectedCard) return;
    if (requiresTarget(selectedCard.effectType) && !targetPlayerId) return;

    if (selectedCard.effectType === 'steal_fragment') {
      handleRollStealDie();
      return;
    }

    onUseCard(
      selectedCard.id,
      requiresTarget(selectedCard.effectType) ? targetPlayerId : undefined
    );
    setSelectedCard(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end justify-center"
      onClick={onClose}
    >
      {/* Tiroir Mobile Bottom-Sheet pour Mes Cartes */}
      <div
        className="w-full max-w-md max-h-[85dvh] bg-linear-to-b from-[#1A1A1A] to-[#0A0A0A] border-t-3 border-[#D4AF37] rounded-t-3xl shadow-2xl flex flex-col text-white pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Poignée visuelle Mobile */}
        <div className="w-12 h-1.5 rounded-full bg-white/25 mx-auto mt-2.5 mb-1 shrink-0" />
        {/* Header */}
        <div className="p-4 bg-[#2A2A2A] border-b-2 border-[#FFD700]/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🃏</span>
            <div>
              <h2 className="text-base font-black text-[#FFD700] uppercase tracking-wider">
                Mes Cartes ({player.cards.length})
              </h2>
              <p className="text-xs text-gray-300">
                Bourse : <b className="text-[#FFD700]">🪙 {player.coins}</b>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center font-bold"
          >
            ✕
          </button>
        </div>

        {/* Liste des cartes en main */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {player.cards.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center px-4 text-gray-400">
              <span className="text-5xl mb-3 opacity-60">🃏</span>
              <p className="font-bold text-sm text-white mb-1">
                Votre main est vide
              </p>
              <p className="text-xs">
                Passez par une case <b>💰 Boutique (cases 29 ou 78)</b> pour
                acheter des cartes et des pièges !
              </p>
            </div>
          ) : (
            player.cards.map((card) => {
              const isSelected = selectedCard?.id === card.id;
              const rarityColor = RARITY_COLORS[card.rarity];

              return (
                <div
                  key={card.id}
                  className="rounded-2xl p-3.5 transition-all bg-[#2A2A2A] border-2"
                  style={{
                    borderColor: isSelected ? '#D4AF37' : rarityColor,
                    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.6)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 border"
                        style={{
                          backgroundColor: '#1A1A1A',
                          borderColor: rarityColor,
                        }}
                      >
                        {card.emoji}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-sm text-white">
                            {card.name}
                          </span>
                          <span
                            className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: `${rarityColor}33`,
                              color: rarityColor,
                              border: `1px solid ${rarityColor}`,
                            }}
                          >
                            {RARITY_LABELS[card.rarity]}
                          </span>
                        </div>
                        <p className="text-xs text-gray-300 mt-1 leading-snug">
                          {card.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!isMyTurn}
                      onClick={() => handleSelectCard(card)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase shrink-0 ${
                        isMyTurn
                          ? isSelected
                            ? 'bg-red-600 text-white'
                            : 'bg-[#FFD700] text-black active:scale-95'
                          : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {isSelected ? 'Annuler' : 'Utiliser'}
                    </button>
                  </div>

                  {/* Panneau de confirmation / sélection de cible */}
                  {isSelected && (
                    <div className="mt-3 pt-3 border-t border-white/15 space-y-3">
                      {requiresTarget(card.effectType) && (
                        <div>
                          <label className="block text-[11px] font-extrabold uppercase text-[#FFD700] mb-1.5">
                            Sélectionnez un joueur cible :
                          </label>
                          <div className="grid grid-cols-1 gap-1.5">
                            {otherPlayers.map((op) => {
                              const stealableCount = op.fragmentIds.filter(
                                (fid) => !player.fragmentIds.includes(fid)
                              ).length;

                              return (
                                <button
                                  key={op.id}
                                  type="button"
                                  onClick={() => setTargetPlayerId(op.id)}
                                  className={`p-2 rounded-xl border flex items-center justify-between text-xs ${
                                    targetPlayerId === op.id
                                      ? 'bg-[#FFD700]/20 border-[#FFD700]'
                                      : 'bg-black/40 border-white/15'
                                  }`}
                                >
                                  <span
                                    className="font-extrabold flex items-center gap-1.5"
                                    style={{ color: op.color }}
                                  >
                                    <span>{op.avatar}</span>
                                    <span>{op.name}</span>
                                  </span>
                                  <span className="text-gray-300 text-[11px]">
                                    📍{op.position} • 🪙{op.coins} •{' '}
                                    {op.fragmentIds.length > 0
                                      ? op.fragmentIds
                                          .map((id) => FRAGMENTS[id]?.emoji)
                                          .join('')
                                      : '0 💎'}
                                    {card.effectType === 'steal_fragment' &&
                                      ` (${stealableCount} volable${
                                        stealableCount > 1 ? 's' : ''
                                      })`}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Aperçu du dé de Vol de Fragment (steal_fragment_dialog.dart) */}
                      {card.effectType === 'steal_fragment' && (
                        <div className="p-3 rounded-xl bg-black/50 border border-[#FFD700]/50 text-center">
                          <div className="text-xs font-bold text-gray-200 mb-2">
                            🎲 Faites un <b className="text-[#FFD700]">6</b> pour
                            voler un fragment !
                          </div>
                          {stealRollResult !== null && (
                            <div
                              className={`text-2xl font-black mb-1 ${
                                stealRollResult === 6
                                  ? 'text-green-400'
                                  : 'text-red-400'
                              }`}
                            >
                              🎲 Résultat : {stealRollResult}{' '}
                              {stealRollResult === 6
                                ? '— VOL RÉUSSI ! 🎉'
                                : '— Raté !'}
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={
                          stealRolling ||
                          (requiresTarget(card.effectType) && !targetPlayerId)
                        }
                        onClick={handleConfirmUseCard}
                        className="w-full py-2.5 rounded-xl bg-linear-to-r from-[#5FA573] to-[#4A8B5E] border border-[#FFD700] text-white font-black text-xs uppercase shadow-lg active:scale-95 disabled:opacity-50"
                      >
                        {card.effectType === 'steal_fragment'
                          ? stealRolling
                            ? '🎲 Lancer du dé de vol...'
                            : '🎲 Lancer le dé de vol (Objectif : 6)'
                          : `✅ Confirmer ${card.name}`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
