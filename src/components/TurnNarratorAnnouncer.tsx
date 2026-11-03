import React, { useEffect } from 'react';
import narratorTurnImg from '../assets/narrator-turn.png';

interface TurnNarratorAnnouncerProps {
  isOpen: boolean;
  onClose: () => void;
  autoCloseTimeoutMs?: number;
}

export const TurnNarratorAnnouncer: React.FC<TurnNarratorAnnouncerProps> = ({
  isOpen,
  onClose,
  autoCloseTimeoutMs,
}) => {
  useEffect(() => {
    if (!isOpen || !autoCloseTimeoutMs || autoCloseTimeoutMs <= 0) return;
    const timer = setTimeout(() => {
      onClose();
    }, autoCloseTimeoutMs);
    return () => clearTimeout(timer);
  }, [isOpen, autoCloseTimeoutMs, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <style>{`
        @keyframes turnNarratorSlideUp {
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
        @keyframes turnBubblePop {
          0% {
            transform: scale(0.6) translateY(20px);
            opacity: 0;
          }
          70% {
            transform: scale(1.08) translateY(-4px);
            opacity: 1;
          }
          100% {
            transform: scale(1) translateY(0);
            opacity: 1;
          }
        }
        .anim-narrator-turn-up {
          animation: turnNarratorSlideUp 0.5s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards;
        }
        .anim-turn-bubble-pop {
          animation: turnBubblePop 0.4s 0.15s cubic-bezier(0.18, 0.89, 0.32, 1.28) both;
        }
      `}</style>

      {/* Calque positionné sur la droite et légèrement au-dessus du bas pour dégager les dés */}
      <div
        className="fixed inset-x-0 bottom-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.8rem))] sm:bottom-12 md:bottom-16 z-40 flex flex-col items-center justify-end pointer-events-none"
      >
        <div className="relative flex flex-col items-center translate-x-8 sm:translate-x-14">
          
          {/* BULLE BD "C'EST À VOTRE TOUR" AU-DESSUS DU NARRATEUR */}
          <div className="anim-turn-bubble-pop relative mb-1 sm:mb-2 pointer-events-auto">
            {/* Queue de bulle pointant vers le narrateur */}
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

            {/* Corps de la bulle BD */}
            <div className="relative bg-[#FFFDF7] border-4 border-[#1F1D1A] rounded-3xl px-4 py-2 sm:px-7 sm:py-3.5 shadow-[5px_5px_0px_#1F1D1A] flex flex-col items-center text-center">
              
              {/* Bouton croix ✕ pour fermer */}
              <button
                type="button"
                onClick={onClose}
                className="absolute -top-3 -right-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1F1D1A] hover:bg-black border-2 border-[#D4AF37] text-white hover:text-[#D4AF37] font-black text-xs sm:text-sm flex items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer"
                title="Fermer"
              >
                ✕
              </button>

              {/* Message principal */}
              <div className="text-lg sm:text-2xl md:text-3xl font-black text-[#1F1D1A] tracking-tight drop-shadow-sm uppercase">
                C’est à votre tour !
              </div>

              {/* Sous-titre d’incitation */}
              <div className="text-[10px] sm:text-xs font-bold text-gray-700 mt-0.5">
                Lancez les dés pour avancer sur le plateau
              </div>
            </div>
          </div>

          {/* LE NARRATEUR POINTANT DU DOIGT VERS LE JOUEUR (Surgit d'en bas) */}
          <div
            onClick={onClose}
            className="anim-narrator-turn-up relative flex flex-col items-center pointer-events-auto cursor-pointer"
            title="Touchez pour fermer"
          >
            <img
              src={narratorTurnImg}
              alt="Narrateur annonçant votre tour"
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
