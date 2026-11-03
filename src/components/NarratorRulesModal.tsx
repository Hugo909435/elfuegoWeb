import React, { useState } from 'react';
import narratorImg from '../assets/narrator.png';

export interface NarratorRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTv?: boolean;
}

interface Step {
  title: string;
  badge: string;
  dialogue: string;
  points?: string[];
  highlight?: string;
}

const STEPS: Step[] = [
  {
    title: 'Bienvenue à El Fuego !',
    badge: '🎩 L’ACCUEIL DU GUIDE',
    dialogue:
      'Bien le bonjour, jeune aventurier ! 🎩✨\n\nJe suis votre humble serviteur et guide officiel d’El Fuego ! Avant de jeter vos premiers dés, laissez-moi vous enseigner les règles sacrées de notre univers.',
    highlight: 'Écoutez attentivement mes précieux conseils pour décrocher la victoire !',
  },
  {
    title: 'La Quête des 4 Fragments Élémentaires',
    badge: '🔮 OBJECTIF MAJEUR',
    dialogue:
      'Votre mission est de rassembler les 4 Fragments Élémentaires disséminés sur le plateau :',
    points: [
      '🔥 Fragment du Feu',
      '💧 Fragment de l’Eau',
      '🌍 Fragment de la Terre',
      '💨 Fragment de l’Air',
    ],
    highlight:
      '💡 Vous ramassez un fragment dès que vous vous arrêtez dessus OU en passant au travers !',
  },
  {
    title: 'Le Sanctuaire des Toros Enflammés',
    badge: '🦬 VICTOIRE OU CHÂTIMENT',
    dialogue:
      'Une fois les 4 fragments réunis dans votre besace, foncez vers le Sanctuaire des Toros Enflammés !',
    points: [
      '🏆 Avec les 4 fragments : Vous remportez la partie dans la gloire !',
      '⚠️ Sans les 4 fragments : Malheur ! La sentence est immédiate : retour forcé au Départ !',
    ],
    highlight:
      'Ne vous approchez jamais du Sanctuaire sans posséder les 4 fragments !',
  },
  {
    title: 'Intersections, Boutiques et Sortilèges',
    badge: '🧭 LES SECRETS DU PLATEAU',
    dialogue:
      'Chaque case recèle ses surprises ! Restez sur vos gardes et usez de stratégie :',
    points: [
      '🧭 Intersections : Choisissez la meilleure branche pour intercepter les reliques.',
      '💰 Boutiques : Achetez de redoutables cartes avec vos pièces d’or.',
      '🌀 Portails : Téléportez-vous instantanément vers l’Île Secrète.',
      '💀 Poco del Muerte : Évitez ce puits maudit et ses malédictions !',
    ],
    highlight: 'N’oubliez pas d’activer la compétence spéciale de votre rôle !',
  },
  {
    title: 'Arènes de Mini-Jeux & Duels 1v1',
    badge: '🎮 L’HEURE DU COMBAT',
    dialogue:
      'Quand vous tombez sur une case Mini-Jeu ou Duel, l’arène s’enflamme !',
    points: [
      '🥇 1re place : +3 pièces d’or 🪙',
      '🥈 2e place : +2 pièces d’or 🪙',
      '🥉 3e place : +1 pièce d’or 🪙',
      '⚔️ Duels 1v1 : Volez 2 pièces ou 1 carte à votre rival !',
    ],
    highlight: 'Les pièces vous permettent d’acheter les cartes les plus destructrices !',
  },
  {
    title: 'Que la Grande Aventure Commence !',
    badge: '🚀 LE DÉPART',
    dialogue:
      'Vous connaissez désormais tous les secrets du plateau, noble explorateur ! Préparez votre stratégie, chauffez vos dés et montrez-leur de quel bois vous vous chauffez.',
    highlight: '🎲 Votre premier lancer vous mènera directement au 1er carrefour. En avant toute !',
  },
];

export const NarratorRulesModal: React.FC<NarratorRulesModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const step = STEPS[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onClose();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  return (
    <>
      {/* Styles d'animation CSS injectés : surgissement d'en bas vers le haut + pop de la bulle BD */}
      <style>{`
        @keyframes narratorSlideUpCenter {
          0% {
            transform: translateY(120%);
            opacity: 0;
          }
          65% {
            transform: translateY(-10px);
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
        @keyframes narratorBubblePopCenter {
          0% {
            transform: scale(0.8) translateY(20px);
            opacity: 0;
          }
          70% {
            transform: scale(1.02) translateY(-2px);
            opacity: 1;
          }
          100% {
            transform: scale(1) translateY(0);
            opacity: 1;
          }
        }
        .anim-narrator-center {
          animation: narratorSlideUpCenter 0.6s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards;
        }
        .anim-bubble-center {
          animation: narratorBubblePopCenter 0.45s 0.15s cubic-bezier(0.18, 0.89, 0.32, 1.28) both;
        }
      `}</style>

      {/* Voile transparent au-dessus de la carte du jeu */}
      <div
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-end p-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5 sm:pb-6 bg-black/45 backdrop-blur-[2px] overflow-hidden select-none"
        style={{ touchAction: 'none' }}
      >
        {/* Bouton rapide "Passer l’intro" en haut à droite (positionné sous l'encoche / Dynamic Island / barre d'état) */}
        <div className="absolute top-[max(1.25rem,calc(env(safe-area-inset-top)+0.85rem))] right-[max(1rem,env(safe-area-inset-right))] sm:top-6 sm:right-6 z-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-2xl bg-black/90 hover:bg-black border-2 border-[#D4AF37] text-white hover:text-[#D4AF37] text-xs sm:text-sm font-black shadow-2xl flex items-center gap-2 transition-all cursor-pointer active:scale-95"
          >
            <span>Passer l’intro</span>
            <span className="text-sm">✕</span>
          </button>
        </div>

        {/* CONTENEUR VERTICAL CENTRÉ (Bulle au-dessus, Narrateur au centre en bas) */}
        <div className="relative w-full max-w-xl flex flex-col items-center justify-end pointer-events-none mb-0 flex-1 min-h-0">
          
          {/* 1. BULLE DE BD AU-DESSUS DU PERSONNAGE (CENTRÉE) */}
          <div className="relative w-[94vw] max-w-lg sm:max-w-xl anim-bubble-center pointer-events-auto z-40 mb-2 sm:mb-3 shrink min-h-0">
            
            {/* Queue de bulle pointant vers le bas vers la tête du narrateur */}
            <div
              className="absolute left-1/2 -translate-x-1/2 -bottom-3.5 w-0 h-0 
                         border-l-[13px] border-l-transparent 
                         border-r-[13px] border-r-transparent 
                         border-t-[16px] border-t-[#1F1D1A] z-10"
            />
            <div
              className="absolute left-1/2 -translate-x-1/2 -bottom-2.5 w-0 h-0 
                         border-l-[11px] border-l-transparent 
                         border-r-[11px] border-r-transparent 
                         border-t-[14px] border-t-[#FFFDF7] z-20"
            />

            {/* Corps de la bulle de BD */}
            <div className="relative bg-[#FFFDF7] border-4 border-[#1F1D1A] rounded-3xl p-3.5 sm:p-5 shadow-[6px_6px_0px_#1F1D1A] text-[#1F1D1A] flex flex-col max-h-[44vh] sm:max-h-[48vh] overflow-hidden">
              
              {/* En-tête : Badge + Numéro d'étape + raccourci Passer sur mobile */}
              <div className="flex items-center justify-between gap-2 mb-1.5 pb-1.5 border-b-2 border-[#1F1D1A]/15 shrink-0">
                <span className="px-2 py-0.5 rounded-md bg-[#D4AF37] border-2 border-[#1F1D1A] text-[#1F1D1A] font-black text-[10px] sm:text-xs uppercase tracking-wider truncate">
                  {step.badge}
                </span>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-2 py-0.5 rounded-full bg-[#1F1D1A] text-[#D4AF37] font-black text-[10px] sm:text-xs">
                    {currentStep + 1} / {STEPS.length}
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="sm:hidden px-2 py-0.5 rounded-md bg-[#1F1D1A]/10 hover:bg-[#1F1D1A]/20 text-[#1F1D1A] font-black text-[10px] cursor-pointer"
                    title="Passer l’intro"
                  >
                    Passer ✕
                  </button>
                </div>
              </div>

              {/* Titre de l'étape */}
              <h3 className="text-sm sm:text-base font-black text-[#1F1D1A] leading-tight mb-1 shrink-0">
                {step.title}
              </h3>

              {/* Zone défilante du dialogue */}
              <div className="overflow-y-auto pr-1 space-y-2 min-h-0 flex-1">
                <p className="text-xs sm:text-sm font-medium leading-relaxed text-[#2C241E] whitespace-pre-line">
                  {step.dialogue}
                </p>

                {step.points && step.points.length > 0 && (
                  <div className="space-y-1 bg-[#F5EFE1] border-2 border-[#1F1D1A]/20 rounded-xl p-2 sm:p-2.5 text-xs font-bold text-[#1F1D1A]">
                    {step.points.map((pt, i) => (
                      <div key={i} className="flex items-start gap-1.5 leading-snug">
                        <span className="shrink-0">{pt.slice(0, 2)}</span>
                        <span>{pt.slice(2)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {step.highlight && (
                  <div className="px-2.5 py-1.5 rounded-xl bg-[#FFF3CD] border-2 border-[#856404] text-[#856404] text-[11px] sm:text-xs font-extrabold flex items-center gap-2">
                    <span className="text-sm shrink-0">✨</span>
                    <span>{step.highlight}</span>
                  </div>
                )}
              </div>

              {/* Barre de boutons de navigation */}
              <div className="mt-2.5 pt-2 border-t-2 border-[#1F1D1A]/15 flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={isFirst}
                  className={`px-3 py-1 rounded-xl border-2 border-[#1F1D1A] font-black text-xs flex items-center gap-1 transition-all cursor-pointer ${
                    isFirst
                      ? 'opacity-25 pointer-events-none bg-gray-200 text-gray-400'
                      : 'bg-white hover:bg-gray-100 shadow-[3px_3px_0px_#1F1D1A] active:translate-x-0.5 active:translate-y-0.5'
                  }`}
                >
                  <span>◀</span>
                  <span className="hidden sm:inline">Précédent</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {STEPS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentStep(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === currentStep
                          ? 'w-5 bg-[#D4AF37] border-2 border-[#1F1D1A]'
                          : 'w-2 bg-[#1F1D1A]/30 hover:bg-[#1F1D1A]/60'
                      }`}
                      aria-label={`Étape ${idx + 1}`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className={`px-4 sm:px-5 py-1.5 rounded-2xl border-2 border-[#1F1D1A] font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all shadow-[4px_4px_0px_#1F1D1A] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer ${
                    isLast
                      ? 'bg-gradient-to-r from-[#D9381E] to-[#E07A2E] text-white hover:brightness-110 animate-pulse'
                      : 'bg-gradient-to-r from-[#D4AF37] to-[#E5C158] text-[#1F1D1A] hover:brightness-105'
                  }`}
                >
                  <span>{isLast ? 'C’est parti ! 🎲' : 'Suivant'}</span>
                  {!isLast && <span>➜</span>}
                </button>
              </div>

            </div>
          </div>

          {/* 2. LE PERSONNAGE AU CENTRE EN BAS (Surgit d'en bas vers le haut) */}
          <div className="anim-narrator-center pointer-events-auto relative z-30 flex flex-col items-center shrink-0">
            <img
              src={narratorImg}
              alt="Narrateur Maître Don Fuego"
              className="h-[30vh] sm:h-[36vh] max-h-[320px] min-h-[140px] object-contain object-bottom select-none pointer-events-none drop-shadow-[0_15px_30px_rgba(0,0,0,0.9)]"
            />
            {/* Étiquette chic bien visible au-dessus du bord de l'écran */}
            <div className="absolute bottom-2 sm:bottom-3 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#FFF2B2] to-[#D4AF37] border-2 border-[#1F1D1A] shadow-[2px_2px_0px_#000] text-[#1F1D1A] font-black text-[11px] sm:text-xs uppercase tracking-wider whitespace-nowrap z-40">
              Maître Don Fuego
            </div>
          </div>

        </div>
      </div>
    </>
  );
};
