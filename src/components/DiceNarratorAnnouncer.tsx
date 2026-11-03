import React, { useEffect } from 'react';
import narratorPointImg from '../assets/narrator-point.png';
import { GameState } from '../types/game';

interface DiceNarratorAnnouncerProps {
  isOpen: boolean;
  onClose: () => void;
  lastDice?: GameState['lastDice'];
  activePlayerName?: string;
  isMyRoll?: boolean;
  autoCloseTimeoutMs?: number;
  muteOthers?: boolean;
  onToggleMuteOthers?: () => void;
}

export const DiceNarratorAnnouncer: React.FC<DiceNarratorAnnouncerProps> = ({
  isOpen,
  onClose,
  lastDice,
  activePlayerName,
  isMyRoll,
  autoCloseTimeoutMs,
  muteOthers = false,
  onToggleMuteOthers,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    if (autoCloseTimeoutMs && autoCloseTimeoutMs > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, autoCloseTimeoutMs);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoCloseTimeoutMs, onClose]);

  if (!isOpen || !lastDice) return null;

  const diceVal = lastDice.value;
  const isCursed = lastDice.isCursed;
  const isBlessed = lastDice.isBlessed;
  const sprintBonus = lastDice.sprintBonus || 0;
  const roleBonus = lastDice.roleBonus || 0;

  return (
    <>
      <style>{`
        @keyframes narratorDiceSlideUp {
          0% {
            transform: translateY(120%);
            opacity: 0;
          }
          65% {
            transform: translateY(-8px);
            opacity: 1;
          }
          85% {
            transform: translateY(3px);
          }
          100% {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes diceNumberPop {
          0% {
            transform: scale(0.4) translateY(20px);
            opacity: 0;
          }
          70% {
            transform: scale(1.15) translateY(-4px);
            opacity: 1;
          }
          100% {
            transform: scale(1) translateY(0);
            opacity: 1;
          }
        }
        .anim-narrator-dice-up {
          animation: narratorDiceSlideUp 0.5s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards;
        }
        .anim-dice-number-pop {
          animation: diceNumberPop 0.45s 0.2s cubic-bezier(0.18, 0.89, 0.32, 1.28) both;
        }
      `}</style>

      {/* Calque positionné sur la droite et légèrement au-dessus du bas pour dégager les dés */}
      <div
        className="fixed inset-x-0 bottom-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.8rem))] sm:bottom-12 md:bottom-16 z-40 flex flex-col items-center justify-end pointer-events-none"
      >
        <div className="relative flex flex-col items-center translate-x-8 sm:translate-x-14">
          
          {/* BULLE BD DU NUMÉRO AU-DESSUS DU DOIGT DU NARRATEUR */}
          <div className="anim-dice-number-pop relative mb-1 sm:mb-2 pointer-events-auto">
            {/* Queue de bulle pointant vers le doigt levé du narrateur */}
            <div
              className="absolute left-1/2 -translate-x-1/2 -bottom-3.5 w-0 h-0 
                         border-l-[10px] border-l-transparent 
                         border-r-[10px] border-r-transparent 
                         border-t-[14px] border-t-[#1F1D1A] z-10"
            />
            <div
              className="absolute left-1/2 -translate-x-1/2 -bottom-2.5 w-0 h-0 
                         border-l-[8px] border-l-transparent 
                         border-r-[8px] border-r-transparent 
                         border-t-[12px] border-t-[#FFFDF7] z-20"
            />

            {/* Corps du médaillon / bulle BD du score */}
            <div className="relative bg-[#FFFDF7] border-4 border-[#1F1D1A] rounded-3xl px-5 py-2.5 sm:px-7 sm:py-3.5 shadow-[6px_6px_0px_#1F1D1A] flex flex-col items-center text-center">
              
              {/* BOUTON SOURDINE EN HAUT À GAUCHE */}
              {onToggleMuteOthers && (
                <button
                  type="button"
                  onClick={onToggleMuteOthers}
                  className={`absolute -top-3 -left-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 font-black text-xs sm:text-sm flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer ${
                    muteOthers
                      ? 'bg-[#3A1D1D] border-[#E07A2E] text-[#FFA07A]'
                      : 'bg-[#1F1D1A] hover:bg-black border-[#D4AF37] text-white hover:text-[#D4AF37]'
                  }`}
                  title={
                    muteOthers
                      ? 'Sourdine active : seuls vos lancers sont affichés'
                      : 'Afficher tous les lancers (cliquez pour mettre les autres en sourdine)'
                  }
                >
                  {muteOthers ? '🔕' : '🔔'}
                </button>
              )}

              {/* BOUTON CROIX ✕ POUR FERMER QUAND ON A ENVIE */}
              <button
                type="button"
                onClick={onClose}
                className="absolute -top-3 -right-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1F1D1A] hover:bg-black border-2 border-[#D4AF37] text-white hover:text-[#D4AF37] font-black text-xs sm:text-sm flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer"
                title="Fermer l’annonce du dé"
              >
                ✕
              </button>

              {/* Petit en-tête */}
              <div className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-gray-700 mb-0.5">
                {isMyRoll
                  ? 'Vous avancez de :'
                  : `${lastDice.playerName || activePlayerName || 'L’aventurier'} a fait :`}
              </div>

              {/* GROS CHIFFRE DU DÉ ÉCLATANT */}
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl sm:text-5xl font-black text-[#1F1D1A] tracking-tight drop-shadow-sm">
                  {diceVal}
                </span>
                <span className="text-xs sm:text-sm font-black text-[#D9381E] uppercase">
                  cases !
                </span>
              </div>

              {/* Bonus éventuels (Sprint, Bénédiction, etc.) */}
              {(sprintBonus > 0 || roleBonus > 0 || isBlessed || isCursed) && (
                <div className="mt-1 px-2 py-0.5 rounded-full bg-[#1F1D1A] text-[#D4AF37] text-[9px] sm:text-[10px] font-black uppercase tracking-wide">
                  {isBlessed && '✨ Dé Bénit'}
                  {isCursed && '💀 Dé Maudit'}
                  {sprintBonus > 0 && `⚡ +${sprintBonus} Sprint`}
                  {roleBonus > 0 && `🎭 +${roleBonus} Rôle`}
                </div>
              )}

              {/* Bouton d'action directe pour mettre les autres en sourdine */}
              {!isMyRoll && onToggleMuteOthers && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleMuteOthers();
                    onClose();
                  }}
                  className="mt-2 px-3 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-extrabold text-[10px] sm:text-[11px] flex items-center gap-1 transition-colors cursor-pointer active:scale-95 shadow-xs"
                  title="Ne plus afficher les dés des autres joueurs"
                >
                  <span>🔕</span>
                  <span>Mettre les autres en sourdine</span>
                </button>
              )}
            </div>
          </div>

          {/* LE NARRATEUR POINTANT DU DOIGT VERS LE HAUT (Surgit d'en bas) */}
          <div className="anim-narrator-dice-up relative flex flex-col items-center pointer-events-auto">
            <img
              src={narratorPointImg}
              alt="Narrateur annonçant le dé"
              className="h-[24vh] sm:h-[30vh] md:h-[36vh] max-h-[300px] min-h-[120px] object-contain object-bottom select-none pointer-events-none drop-shadow-[0_15px_30px_rgba(0,0,0,0.85)]"
            />
            
            {/* Étiquette chic */}
            <div className="absolute bottom-1 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#FFF2B2] to-[#D4AF37] border-2 border-[#1F1D1A] shadow-[2px_2px_0px_#000] text-[#1F1D1A] font-black text-[9px] sm:text-[10px] uppercase tracking-wider whitespace-nowrap z-40">
              Maître Don Fuego
            </div>
          </div>

        </div>
      </div>
    </>
  );
};
