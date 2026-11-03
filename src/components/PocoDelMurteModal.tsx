import React, { useEffect, useState } from 'react';
import { POCO_EFFECTS } from '../game/engine';
import { PocoDelMurteEffectType, PocoRouletteSession } from '../types/game';
import devilInfernoBg from '../assets/devil-inferno-bg.jpg';
import devilHands from '../assets/devil-hands-cropped.png';
import devilCloseup from '../assets/devil-closeup-cropped.png';
import devilCane from '../assets/devil-cane-cropped.png';
import devilWheel from '../assets/devil-wheel-cropped.png';

interface PocoDelMurteModalProps {
  session: PocoRouletteSession;
  myPlayerId: string;
  isHost: boolean;
  onStageChange?: (
    stage: 'choice' | 'taunt' | 'spin' | 'result',
    fakeChosenEffect?: PocoDelMurteEffectType
  ) => void;
  onResolve: () => void;
}

const ORDERED_EFFECTS: PocoDelMurteEffectType[] = [
  'apocalypse_toros',
  'renversement_destin',
  'vortex_matcho',
  'explosion_cristal',
  'dechainement_feu',
];

const SECTOR_COLORS = [
  '#B71C1C', // Apocalypse : Rouge sang
  '#6A1B9A', // Renversement : Pourpre mystique
  '#0D47A1', // Vortex : Bleu abîme
  '#C2185B', // Explosion : Magenta incandescent
  '#E65100', // Déchaînement : Orange brasier
];

const POCO_SHORT_NAMES: Record<PocoDelMurteEffectType, string> = {
  apocalypse_toros: 'APOCALYPSE',
  renversement_destin: 'RENVERSEMENT',
  vortex_matcho: 'VORTEX',
  explosion_cristal: 'EXPLOSION',
  dechainement_feu: 'BRASIER',
};

const BACK_DEVILS = [
  { img: devilHands, h: 'h-10 sm:h-14 md:h-18', anim: 'anim-dance-b', delay: '0.2s', flip: false },
  { img: devilCane, h: 'h-12 sm:h-16 md:h-20', anim: 'anim-dance-a', delay: '0.5s', flip: false },
  { img: devilHands, h: 'h-11 sm:h-15 md:h-19', anim: 'anim-dance-c', delay: '0.1s', flip: true },
  { img: devilCane, h: 'h-13 sm:h-17 md:h-21', anim: 'anim-dance-b', delay: '0.4s', flip: false },
  { img: devilHands, h: 'h-13 sm:h-17 md:h-21', anim: 'anim-dance-a', delay: '0.25s', flip: true },
  { img: devilCane, h: 'h-12 sm:h-16 md:h-20', anim: 'anim-dance-c', delay: '0.6s', flip: false },
  { img: devilHands, h: 'h-11 sm:h-15 md:h-19', anim: 'anim-dance-b', delay: '0.15s', flip: true },
  { img: devilCane, h: 'h-10 sm:h-14 md:h-18', anim: 'anim-dance-a', delay: '0.35s', flip: true },
];

const FRONT_DEVILS = [
  { img: devilHands, h: 'h-12 sm:h-16 md:h-20', anim: 'anim-dance-a', delay: '0.1s', flip: false },
  { img: devilCane, h: 'h-14 sm:h-19 md:h-23', anim: 'anim-dance-b', delay: '0.3s', flip: false },
  { img: devilHands, h: 'h-16 sm:h-22 md:h-26', anim: 'anim-dance-c', delay: '0s', flip: false },
  { img: devilCane, h: 'h-18 sm:h-24 md:h-28', anim: 'anim-dance-a', delay: '0.4s', flip: false },
  { img: devilHands, h: 'h-20 sm:h-27 md:h-31', anim: 'anim-dance-b', delay: '0.2s', flip: false },
  { img: devilCane, h: 'h-18 sm:h-24 md:h-28', anim: 'anim-dance-c', delay: '0.5s', flip: true },
  { img: devilHands, h: 'h-16 sm:h-22 md:h-26', anim: 'anim-dance-a', delay: '0.15s', flip: true },
  { img: devilCane, h: 'h-14 sm:h-19 md:h-23', anim: 'anim-dance-b', delay: '0.35s', flip: true },
  { img: devilHands, h: 'h-12 sm:h-16 md:h-20', anim: 'anim-dance-c', delay: '0.55s', flip: true },
];

const FLANK_LEFT_DEVILS = [
  { img: devilCane, h: 'h-14 sm:h-20 md:h-24', anim: 'anim-dance-a', delay: '0.1s', flip: false },
  { img: devilHands, h: 'h-12 sm:h-17 md:h-20', anim: 'anim-dance-c', delay: '0.4s', flip: false },
  { img: devilCane, h: 'h-10 sm:h-14 md:h-17', anim: 'anim-dance-b', delay: '0.2s', flip: false },
];

const FLANK_RIGHT_DEVILS = [
  { img: devilCane, h: 'h-14 sm:h-20 md:h-24', anim: 'anim-dance-b', delay: '0.25s', flip: true },
  { img: devilHands, h: 'h-12 sm:h-17 md:h-20', anim: 'anim-dance-a', delay: '0.45s', flip: true },
  { img: devilCane, h: 'h-10 sm:h-14 md:h-17', anim: 'anim-dance-c', delay: '0.1s', flip: true },
];

export const PocoDelMurteModal: React.FC<PocoDelMurteModalProps> = ({
  session,
  myPlayerId,
  isHost,
  onStageChange,
  onResolve,
}) => {
  // 4 temps forts :
  // 1. 'choice' : Le Diable invite le joueur à choisir
  // 2. 'taunt'  : Gros plan sur le Diable qui se moque et refuse (passe uniquement sur clic du joueur)
  // 3. 'spin'   : Le Diable actionne sa grande Roue Infernale
  // 4. 'result' : La sentence tirée au sort est révélée et validée
  const [localStage, setLocalStage] = useState<'choice' | 'taunt' | 'spin' | 'result'>('choice');
  const [localFakeChosenEffect, setLocalFakeChosenEffect] = useState<PocoDelMurteEffectType | null>(null);
  const [wheelRotation, setWheelRotation] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);

  const isTriggerer = myPlayerId === session.triggeredByPlayerId;
  const stage = session.stage || localStage;
  const fakeChosenEffect = session.fakeChosenEffect || localFakeChosenEffect;

  const targetIndex = ORDERED_EFFECTS.indexOf(session.selectedEffect);

  // Transition vers la moquerie quand le joueur actif fait son choix
  const handlePlayerFakeChoice = (effectKey: PocoDelMurteEffectType) => {
    if (!isTriggerer) return;
    setLocalFakeChosenEffect(effectKey);
    setLocalStage('taunt');
    onStageChange?.('taunt', effectKey);
  };

  // Démarrer la rotation de la grande roue infernale
  const handleStartWheelSpin = () => {
    if (!isTriggerer) return;
    setLocalStage('spin');
    onStageChange?.('spin', fakeChosenEffect || undefined);
  };

  // Gestion de la rotation de la roue dès que stage === 'spin'
  useEffect(() => {
    if (stage === 'spin') {
      setIsSpinning(true);

      const safeTargetIdx = targetIndex >= 0 ? targetIndex : 0;
      const sectorCenter = safeTargetIdx * 72 + 36;
      const totalAngle = 360 * 6 + (360 - sectorCenter);

      const frameId = requestAnimationFrame(() => {
        setWheelRotation(totalAngle);
      });

      const timerId = setTimeout(() => {
        setIsSpinning(false);
        if (isTriggerer || isHost) {
          setLocalStage('result');
          onStageChange?.('result');
        }
      }, 4400);

      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(timerId);
      };
    }
  }, [stage, targetIndex, isTriggerer, isHost, onStageChange]);

  const finalMeta = POCO_EFFECTS[session.selectedEffect];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center p-3 select-none">
      {/* Arrière-plan Infernal Immersif avec flammes et brume */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${devilInfernoBg})` }}
      />
      {/* Dégradé d'ambiance : fond très clair et lumineux en bas, sombre et contrasté en haut */}
      <div className="absolute inset-0 bg-gradient-to-t from-transparent via-black/55 to-black/85" />
      {/* Halo chaud et lumineux de lave au bas de l'écran */}
      <div className="absolute inset-x-0 bottom-0 h-[45vh] bg-gradient-to-t from-orange-500/30 via-red-600/15 to-transparent pointer-events-none" />

      {/* Styles d'animations dramatiques (shake, glow, spin) */}
      <style>{`
        @keyframes demonLaugh {
          0%, 100% { transform: scale(1) translateY(0); }
          50% { transform: scale(1.02) translateY(-6px); }
        }
        @keyframes firePulse {
          0%, 100% { filter: drop-shadow(0 0 15px rgba(255, 69, 0, 0.7)); }
          50% { filter: drop-shadow(0 0 35px rgba(255, 0, 0, 0.95)); }
        }
        @keyframes bubbleSpike {
          0% { transform: scale(0.85); opacity: 0; }
          60% { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes danceA {
          0%, 100% { transform: translateY(0) rotate(-5deg); }
          50% { transform: translateY(-12px) rotate(5deg) scale(1.05); }
        }
        @keyframes danceB {
          0%, 100% { transform: translateY(-8px) rotate(4deg) scale(1.04); }
          50% { transform: translateY(0) rotate(-4deg) scale(0.98); }
        }
        @keyframes danceC {
          0%, 100% { transform: translateY(0) scaleY(1); }
          30% { transform: translateY(-14px) scaleY(1.08) rotate(3deg); }
          60% { transform: translateY(0) scaleY(0.95); }
        }
        .anim-demon-laugh {
          animation: demonLaugh 1.8s ease-in-out infinite;
        }
        .anim-fire-pulse {
          animation: firePulse 2s ease-in-out infinite;
        }
        .anim-bubble-spike {
          animation: bubbleSpike 0.35s cubic-bezier(0.18, 0.89, 0.32, 1.28) both;
        }
        .anim-dance-a {
          animation: danceA 0.8s cubic-bezier(0.35, 0, 0.25, 1) infinite;
        }
        .anim-dance-b {
          animation: danceB 0.95s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .anim-dance-c {
          animation: danceC 0.75s cubic-bezier(0.3, 0, 0.3, 1) infinite;
        }
      `}</style>

      {/* ====================================================================
          PHASE 1 : LE FAUX CHOIX (Le Maître en grand parle à travers sa Bulle BD)
          ==================================================================== */}
      {stage === 'choice' && (
        <div className="relative z-10 w-full max-w-4xl max-h-[94vh] flex flex-col bg-[#130707]/95 border-3 border-[#D4AF37] rounded-3xl p-4 sm:p-6 shadow-[0_0_60px_rgba(220,20,60,0.7)] overflow-y-auto">
          {/* Scène principale : Le Grand Maître Diable & Sa Bulle de Dialogue */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-6 mb-4">
            {/* LE GRAND MAÎTRE DIABLE EN PIED (Très grand et imposant !) */}
            <div className="relative shrink-0 flex flex-col items-center">
              <div className="relative">
                {/* Aura de flammes infernales pulsante derrière le Maître */}
                <div className="absolute inset-0 bg-gradient-to-t from-red-600/50 via-orange-500/30 to-transparent blur-xl rounded-full scale-110 pointer-events-none" />
                <img
                  src={devilCane}
                  alt="Le Grand Maître Don Fuego Diabolique"
                  className="h-56 sm:h-72 md:h-84 lg:h-96 w-auto object-contain drop-shadow-[0_15px_30px_rgba(0,0,0,0.95)] anim-fire-pulse"
                />
              </div>
              {/* Socle de lave ardente sous ses pieds */}
              <div className="w-36 sm:w-48 h-4 rounded-full bg-gradient-to-r from-transparent via-red-600 to-transparent blur-sm -mt-2" />
            </div>

            {/* LA BULLE BD DE DIALOGUE (Pointant directement vers le visage du Maître) */}
            <div className="relative flex-1 w-full max-w-xl">
              <div className="relative bg-[#FFFDF7] border-4 border-[#1F1D1A] rounded-3xl p-4 sm:p-5 shadow-[6px_6px_0px_#8B0000] text-black">
                {/* Queue de la bulle BD sur Desktop (Pointe vers la GAUCHE, vers la bouche du Maître) */}
                <div className="hidden md:block absolute -left-4 top-16 w-0 h-0 border-t-[12px] border-t-transparent border-b-[12px] border-b-transparent border-r-[16px] border-r-[#1F1D1A] z-10" />
                <div className="hidden md:block absolute -left-2.5 top-16 w-0 h-0 border-t-[9px] border-t-transparent border-b-[9px] border-b-transparent border-r-[13px] border-r-[#FFFDF7] z-20" />

                {/* Queue de la bulle BD sur Mobile (Pointe vers le HAUT, vers les pieds/corps du Maître) */}
                <div className="md:hidden absolute left-1/2 -translate-x-1/2 -top-4 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[16px] border-b-[#1F1D1A] z-10" />
                <div className="md:hidden absolute left-1/2 -translate-x-1/2 -top-2.5 w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-b-[13px] border-b-[#FFFDF7] z-20" />

                {/* En-tête de la réplique */}
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-red-700">
                    DON FUEGO DIABOLIQUE VOUS PARLE :
                  </span>
                </div>

                {/* Texte théâtral du Maître */}
                <p className="text-sm sm:text-base font-bold text-gray-800 leading-snug">
                  Mouhahaha ! Bienvenue dans mon antre infernal, <span className="text-red-700 font-black">{session.triggeredByPlayerName}</span> !
                </p>
                <p className="text-xs sm:text-sm font-extrabold text-red-950 mt-1.5 leading-snug">
                  Puisque tu es tombé dans mon Poco del Muerte, je t'accorde l'honneur suprême : <span className="underline decoration-red-600 decoration-2 font-black">choisis toi-même le supplice</span> qui va frapper tout le monde sur le plateau !
                </p>
              </div>
            </div>
          </div>

          {/* Les 5 cartes de sentences complètes pour que tous les joueurs puissent lire les règles */}
          <div className="w-full space-y-2.5 mb-2">
            {ORDERED_EFFECTS.map((effectKey) => {
              const meta = POCO_EFFECTS[effectKey];
              return (
                <button
                  key={effectKey}
                  type="button"
                  disabled={!isTriggerer}
                  onClick={() => handlePlayerFakeChoice(effectKey)}
                  className={`w-full p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-[#220B0B] to-[#120505] border-2 border-red-900/70 flex items-center justify-between gap-4 text-left transition-all shadow-lg ${
                    isTriggerer
                      ? 'hover:from-[#3D1414] hover:to-[#250A0A] hover:border-[#FFD700] active:scale-97 group cursor-pointer'
                      : 'cursor-default opacity-90'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm sm:text-base font-black text-white group-hover:text-[#FFD700] transition-colors truncate">
                      {meta.name}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-300 mt-0.5 leading-snug">
                      {meta.description}
                    </div>
                  </div>
                  {isTriggerer && (
                    <div className="shrink-0 p-1 text-white/80 group-hover:text-[#FFD700] transition-all group-hover:translate-x-1.5">
                      <svg
                        className="w-6 h-6 fill-none stroke-current stroke-[2.5]"
                        viewBox="0 0 24 24"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Message pour les spectateurs si ce n'est pas leur tour */}
          {!isTriggerer && (
            <div className="w-full mt-2 py-3 px-4 rounded-2xl bg-black/75 border border-red-500/50 text-amber-300 font-bold text-center text-xs sm:text-sm animate-pulse shadow-md">
              En attente du choix de <span className="text-white font-black">{session.triggeredByPlayerName}</span>...
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          PHASE 2 : LA DÉSILLUSION (Gros plan tête du Diable & petit diable animé)
          ==================================================================== */}
      {stage === 'taunt' && (
        <div className="fixed inset-0 z-20 flex flex-col items-center justify-between p-3 sm:p-5 select-none overflow-y-auto">
          {/* Tête GÉANTE du Diable : le chapeau touche le haut de l'écran, le buste descend derrière le texte */}
          <div className="w-full flex justify-center shrink-0 -mt-2 sm:-mt-4 pointer-events-none">
            <img
              src={devilCloseup}
              alt="Gros plan géant du Diable ricaneur"
              className="h-[50vh] sm:h-[56vh] md:h-[60vh] max-h-[600px] w-auto object-contain object-top drop-shadow-[0_15px_60px_rgba(255,0,0,0.95)]"
            />
          </div>

          {/* Boîte de dialogue démoniaque bien remontée sur son buste */}
          <div className="relative z-30 w-full max-w-xl bg-[#FFFDF7] border-4 border-[#1F1D1A] rounded-3xl p-4 sm:p-5 shadow-[8px_8px_0px_#8B0000] text-black text-center -mt-20 sm:-mt-28 md:-mt-36 shrink-0">
            {/* Queue de la bulle pointant vers le menton du Diable */}
            <div className="absolute left-1/2 -translate-x-1/2 -top-4 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[16px] border-b-[#1F1D1A] z-10" />
            <div className="absolute left-1/2 -translate-x-1/2 -top-2.5 w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-b-[13px] border-b-[#FFFDF7] z-20" />

            <div className="text-2xl sm:text-4xl font-black text-[#8B0000] uppercase tracking-tight mb-1 sm:mb-2">
              AHAHAHAHAHA !
            </div>
            <p className="text-sm sm:text-base md:text-lg font-black text-[#1F1D1A] leading-snug">
              Tu as <span className="underline decoration-red-600 decoration-4">VRAIMENT</span> cru que c'était à <b>TOI</b> de décider ?!
            </p>
            <p className="text-xs sm:text-sm font-extrabold text-gray-800 mt-1 sm:mt-1.5">
              Ici c'est le Poco del Muerte ! En enfer, c'est <b>MA ROUE DU DESTIN</b> qui choisit ton supplice !
            </p>

            {isTriggerer ? (
              <button
                type="button"
                onClick={handleStartWheelSpin}
                className="mt-3 sm:mt-4 w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-orange-600 to-[#8B0000] hover:from-red-500 hover:to-red-700 text-white font-black text-sm uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer transition-all"
              >
                Tourner la roue infernale !
              </button>
            ) : (
              <div className="mt-3 sm:mt-4 w-full py-3 px-4 rounded-2xl bg-black/85 border border-red-500/60 text-amber-300 font-bold text-center text-xs sm:text-sm animate-pulse shadow-md">
                En attente que <span className="text-white font-black">{session.triggeredByPlayerName}</span> tourne la roue...
              </div>
            )}
          </div>

          {/* Diablotins sur le flanc gauche */}
          <div className="fixed left-1 sm:left-4 md:left-8 bottom-6 sm:bottom-10 flex flex-col gap-1 items-center pointer-events-none z-20">
            {FLANK_LEFT_DEVILS.map((d, i) => (
              <div key={`flank-l-${i}`} className={`${d.anim} flex flex-col items-center`} style={{ animationDelay: d.delay }}>
                <img
                  src={d.img}
                  alt="Diablotin flanc gauche"
                  className={`${d.h} w-auto object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.9)]`}
                />
              </div>
            ))}
          </div>

          {/* Diablotins sur le flanc droit */}
          <div className="fixed right-1 sm:right-4 md:right-8 bottom-6 sm:bottom-10 flex flex-col gap-1 items-center pointer-events-none z-20">
            {FLANK_RIGHT_DEVILS.map((d, i) => (
              <div
                key={`flank-r-${i}`}
                className={`${d.anim} flex flex-col items-center`}
                style={{ animationDelay: d.delay, transform: d.flip ? 'scaleX(-1)' : undefined }}
              >
                <img
                  src={d.img}
                  alt="Diablotin flanc droit"
                  className={`${d.h} w-auto object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.9)]`}
                />
              </div>
            ))}
          </div>

          {/* Grande armée de diablotins au centre en deux rangées (arrière + avant) */}
          <div className="relative w-full max-w-3xl flex flex-col items-center mt-1 sm:mt-2 mb-1 shrink-0 pointer-events-none px-2 z-20">
            {/* Rangée arrière */}
            <div className="w-full flex items-end justify-center gap-1 sm:gap-2.5 md:gap-3.5 -mb-2 sm:-mb-3 opacity-90">
              {BACK_DEVILS.map((d, i) => (
                <div
                  key={`back-${i}`}
                  className={`${d.anim} flex flex-col items-center`}
                  style={{ animationDelay: d.delay, transform: d.flip ? 'scaleX(-1)' : undefined }}
                >
                  <img
                    src={d.img}
                    alt="Diablotin arrière"
                    className={`${d.h} w-auto object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]`}
                  />
                </div>
              ))}
            </div>

            {/* Rangée avant (premier plan) */}
            <div className="w-full flex items-end justify-center gap-1 sm:gap-2 md:gap-3 z-10">
              {FRONT_DEVILS.map((d, i) => (
                <div
                  key={`front-${i}`}
                  className={`${d.anim} flex flex-col items-center`}
                  style={{ animationDelay: d.delay, transform: d.flip ? 'scaleX(-1)' : undefined }}
                >
                  <img
                    src={d.img}
                    alt="Diablotin avant"
                    className={`${d.h} w-auto object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.95)]`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          PHASE 3 : LA GRANDE ROUE DE LA MORT ET LE MAÎTRE DIABLE (CÔTE À CÔTE)
          ==================================================================== */}
      {stage === 'spin' && (
        <div className="relative z-10 w-full max-w-5xl flex flex-col items-center justify-center p-3 select-none">
          {/* Scène principale : La Grande Roue À CÔTÉ du Maître Diable */}
          <div className="w-full flex flex-col md:flex-row items-center justify-center gap-6 sm:gap-10 md:gap-14">
            {/* 1. LA GRANDE ROUE (Autonome, très grande, avec cases rouges et une noire + têtes de mort) */}
            <div className="relative flex items-center justify-center shrink-0">
              {/* Support / Piédestal de la roue */}
              <div className="absolute -bottom-6 w-32 h-6 bg-gradient-to-t from-black via-zinc-900 to-zinc-800 rounded-b-xl border-x-2 border-b-2 border-[#D4AF37]/60 shadow-2xl" />
              <div className="absolute -bottom-2 w-8 h-8 bg-zinc-800 border-2 border-[#D4AF37] z-0" />

              {/* Cadre circulaire doré orné */}
              <div className="relative w-72 h-72 sm:w-88 sm:h-88 md:w-[440px] md:h-[440px] rounded-full p-2.5 sm:p-3.5 bg-gradient-to-b from-[#D4AF37] via-[#8B0000] to-[#1F0808] border-4 border-[#FFD700] shadow-[0_0_55px_rgba(255,0,0,0.85)] z-10 flex items-center justify-center">
                {/* La Roue tournante en SVG */}
                <div
                  className="w-full h-full rounded-full overflow-hidden shadow-inner"
                  style={{
                    transform: `rotate(${wheelRotation}deg)`,
                    transition: isSpinning ? 'transform 4.2s cubic-bezier(0.12, 0.85, 0.22, 1)' : 'none',
                  }}
                >
                  <svg viewBox="0 0 300 300" className="w-full h-full">
                    {/* Les 5 secteurs : 4 cases rouges et 1 case noire */}
                    {ORDERED_EFFECTS.map((key, i) => {
                      const isBlack = i === 0; // Case 0 : La case noire de la mort
                      const fillColor = isBlack ? '#141414' : i % 2 === 0 ? '#B71C1C' : '#8B0000';

                      const startAngle = (i * 72 - 90) * (Math.PI / 180);
                      const endAngle = ((i + 1) * 72 - 90) * (Math.PI / 180);
                      const x1 = 150 + 150 * Math.cos(startAngle);
                      const y1 = 150 + 150 * Math.sin(startAngle);
                      const x2 = 150 + 150 * Math.cos(endAngle);
                      const y2 = 150 + 150 * Math.sin(endAngle);

                      // Position de la tête de mort au milieu du secteur
                      const midAngle = ((i + 0.5) * 72 - 90) * (Math.PI / 180);
                      const tx = 150 + 95 * Math.cos(midAngle);
                      const ty = 150 + 95 * Math.sin(midAngle);
                      const rotDeg = (i + 0.5) * 72;

                      return (
                        <g key={key}>
                          {/* Secteur de la roue */}
                          <path
                            d={`M 150 150 L ${x1} ${y1} A 150 150 0 0 1 ${x2} ${y2} Z`}
                            fill={fillColor}
                            stroke="#FFD700"
                            strokeWidth="3.5"
                          />

                          {/* Tête de mort en vecteur stylisé (aucun texte) */}
                          <g transform={`translate(${tx}, ${ty}) rotate(${rotDeg})`}>
                            <g transform="translate(-14, -14) scale(1.15)">
                              <path
                                d="M12 2C7.58 2 4 5.58 4 10c0 2.65 1.29 4.99 3.28 6.44V19c0 .55.45 1 1 1h1.5v1.5c0 .28.22.5.5.5h1.44c.28 0 .5-.22.5-.5V20h1.56v1.5c0 .28.22.5.5.5h1.44c.28 0 .5-.22.5-.5V20H17c.55 0 1-.45 1-1v-2.56C19.71 14.99 21 12.65 21 10c0-4.42-3.58-8-8-8zm-3.5 10c-.83 0-1.5-.67-1.5-1.5S7.67 9 8.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm7 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"
                                fill={isBlack ? '#FFD700' : '#FFFFFF'}
                                filter="drop-shadow(0 2px 4px rgba(0,0,0,0.95))"
                              />
                            </g>
                          </g>
                        </g>
                      );
                    })}

                    {/* Moyeu central doré orné */}
                    <circle cx="150" cy="150" r="32" fill="#1A0A0A" stroke="#FFD700" strokeWidth="4" />
                    <circle cx="150" cy="150" r="16" fill="#8B0000" stroke="#FFD700" strokeWidth="2" />
                    <circle cx="150" cy="150" r="5" fill="#FFD700" />
                  </svg>
                </div>

                {/* Clous dorés le long de la circonférence de la roue */}
                {[...Array(20)].map((_, idx) => {
                  const angle = (idx * (360 / 20) - 90) * (Math.PI / 180);
                  const x = 50 + 48.5 * Math.cos(angle);
                  const y = 50 + 48.5 * Math.sin(angle);
                  return (
                    <div
                      key={idx}
                      className="absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FFD700] border border-black shadow"
                      style={{
                        left: `${x}%`,
                        top: `${y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                  );
                })}
              </div>

              {/* Aiguille / Pointeur flamboyant tout en haut de la roue */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-bounce">
                <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[26px] border-t-[#FFD700] drop-shadow-[0_0_15px_#FF4500]" />
              </div>
            </div>

            {/* 2. LE MAÎTRE DIABLE (À CÔTÉ DE LA ROUE, TRÈS GRAND !) */}
            <div className="relative flex flex-col items-center shrink-0">
              <div className="relative">
                {/* Aura de flammes infernales */}
                <div className="absolute inset-0 bg-gradient-to-t from-red-600/50 via-orange-500/30 to-transparent blur-xl rounded-full scale-110 pointer-events-none" />
                <img
                  src={devilCane}
                  alt="Le Maître Diable présentant sa roue"
                  className="h-64 sm:h-80 md:h-[420px] w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.95)] anim-fire-pulse"
                />
              </div>
              {/* Socle de lave */}
              <div className="w-40 sm:w-56 h-4 rounded-full bg-gradient-to-r from-transparent via-red-600 to-transparent blur-sm -mt-2" />
            </div>
          </div>

          <p className="text-xs sm:text-sm font-bold text-red-200 mt-4 animate-pulse text-center">
            Le sortilège sera appliqué à TOUS les joueurs dès l'arrêt de la roue !
          </p>
        </div>
      )}

      {/* ====================================================================
          PHASE 4 : LA SENTENCE DU DESTIN (Résultat proclamé & application)
          ==================================================================== */}
      {stage === 'result' && (
        <div className="relative z-10 w-full max-w-lg bg-[#110404]/95 border-3 border-red-600 rounded-3xl p-5 sm:p-7 shadow-[0_0_60px_rgba(220,20,60,0.85)] flex flex-col items-center text-center animate-bubble-spike">
          {/* Diable se frottant les mains joyeusement */}
          <div className="relative mb-2">
            <img
              src={devilHands}
              alt="Le Diable satisfait"
              className="w-32 h-32 sm:w-40 sm:h-40 object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.9)]"
            />
          </div>

          <div className="inline-block px-3.5 py-1 rounded-full bg-black border border-red-600 text-red-300 text-[10px] font-black uppercase tracking-wider mb-2 shadow">
            SENTENCE DU DESTIN
          </div>

          {/* Cartouche flamboyant de la sentence en rouge et noir */}
          <div className="w-full p-4 rounded-2xl bg-gradient-to-r from-black via-[#2A0505] to-black border-2 border-red-600 shadow-xl mb-4">
            <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wide drop-shadow-[0_2px_4px_rgba(255,0,0,0.6)]">
              {finalMeta.name}
            </h3>
            <p className="text-xs sm:text-sm text-gray-200 font-bold mt-2 leading-relaxed">
              {finalMeta.description}
            </p>
          </div>

          {/* Note humoristique si le joueur avait fait un autre choix */}
          {fakeChosenEffect && fakeChosenEffect !== session.selectedEffect && (
            <p className="text-[11px] text-gray-300 italic mb-4">
              (Tu avais tenté de choisir <b>« {POCO_EFFECTS[fakeChosenEffect].name} »</b>... mais le Diable n'en fait qu'à sa tête !)
            </p>
          )}

          {/* Bouton pour appliquer le châtiment et reprendre le jeu */}
          {isTriggerer ? (
            <button
              type="button"
              onClick={onResolve}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-black via-[#8B0000] to-black hover:from-[#1A0505] hover:via-red-600 hover:to-[#1A0505] text-white font-black text-base uppercase tracking-wider border-2 border-red-600 hover:border-red-400 shadow-[0_0_30px_rgba(220,20,60,0.75)] active:scale-95 transition-all cursor-pointer"
            >
              SUBIR LE CHÂTIMENT !
            </button>
          ) : (
            <div className="w-full py-3.5 px-6 rounded-2xl bg-black/85 border border-red-500/60 text-amber-300 font-bold text-center text-xs sm:text-sm animate-pulse shadow-md">
              En attente que <span className="text-white font-black">{session.triggeredByPlayerName}</span> valide la sentence...
            </div>
          )}
        </div>
      )}
    </div>
  );
};
