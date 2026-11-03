import React, { useEffect, useRef, useState } from 'react';
import { GameState, PendingMovement, Player } from '../types/game';
import diceVideo from '../assets/dice-roll.mp4';
import diceIdleImg from '../assets/dice-idle.jpg';

interface DiceFaceProps {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'ivory' | 'gold' | 'cursed';
  isRolling?: boolean;
}

/**
 * Rendu visuel d'une vraie face de dé de plateau (avec points classiques 1..6,
 * emblèmes 7 🦅 / 8 🧭 pour l'Explorateur, ou score total).
 */
export const DiceFace: React.FC<DiceFaceProps> = ({
  value,
  size = 'md',
  variant = 'ivory',
  isRolling = false,
}) => {
  const dimensions =
    size === 'sm'
      ? 'w-9 h-9 rounded-lg p-1.5'
      : size === 'lg'
      ? 'w-20 h-20 rounded-2xl p-3'
      : 'w-14 h-14 rounded-xl p-2.5';

  const pipSize =
    size === 'sm'
      ? 'w-1.5 h-1.5'
      : size === 'lg'
      ? 'w-3.5 h-3.5'
      : 'w-2.5 h-2.5';

  const bgStyle =
    variant === 'cursed'
      ? {
          background: 'linear-gradient(145deg, #5A1818 0%, #2E0A0A 100%)',
          border: '2px solid #C0392B',
          boxShadow:
            'inset 0 2px 4px rgba(255,255,255,0.12), inset 0 -3px 6px rgba(0,0,0,0.7), 0 6px 14px rgba(0,0,0,0.75)',
        }
      : variant === 'gold'
      ? {
          background: 'linear-gradient(145deg, #E5C158 0%, #B8860B 100%)',
          border: '2px solid #FFF8DC',
          boxShadow:
            'inset 0 2px 4px rgba(255,255,255,0.45), inset 0 -3px 6px rgba(0,0,0,0.45), 0 6px 14px rgba(0,0,0,0.75)',
        }
      : {
          background: 'linear-gradient(145deg, #FAF6EE 0%, #DFD3BC 100%)',
          border: '2px solid #B89B5E',
          boxShadow:
            'inset 0 2px 4px rgba(255,255,255,0.8), inset 0 -4px 6px rgba(0,0,0,0.25), 0 6px 14px rgba(0,0,0,0.75)',
        };

  const pipColor =
    variant === 'cursed'
      ? 'bg-[#F5B7B1]'
      : variant === 'gold'
      ? 'bg-[#1A1A1A]'
      : value === 1 || value === 4
      ? 'bg-[#A93226]'
      : 'bg-[#1F1D1A]';

  // Positions des points dans une grille 3x3 (index 0 à 8)
  const pipMap: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };

  const activePips = pipMap[value];

  return (
    <div
      style={bgStyle}
      className={`${dimensions} relative flex items-center justify-center select-none transition-transform ${
        isRolling ? 'animate-bounce rotate-12' : ''
      }`}
    >
      {activePips ? (
        <div className="w-full h-full grid grid-cols-3 grid-rows-3 place-items-center">
          {Array.from({ length: 9 }).map((_, idx) => (
            <span
              key={idx}
              className={`${pipSize} rounded-full transition-opacity ${
                activePips.includes(idx)
                  ? `${pipColor} shadow-xs opacity-100`
                  : 'opacity-0'
              }`}
            />
          ))}
        </div>
      ) : (
        <div
          className={`font-black leading-none flex flex-col items-center justify-center ${
            variant === 'cursed' ? 'text-[#F5B7B1]' : 'text-[#1F1D1A]'
          }`}
        >
          <span className={size === 'sm' ? 'text-sm' : 'text-2xl'}>
            {value}
          </span>
          {value === 7 && <span className="text-[10px]">🦅</span>}
          {value === 8 && <span className="text-[10px]">🧭</span>}
        </div>
      )}
    </div>
  );
};

interface DiceResultBannerProps {
  lastDice: NonNullable<GameState['lastDice']>;
  players: Player[];
  pendingMovement?: PendingMovement | null;
}

export const DiceResultBanner: React.FC<DiceResultBannerProps> = ({
  lastDice,
  players,
  pendingMovement,
}) => {
  const lastRollerPlayer = players.find((p) => p.id === lastDice.playerId);

  return (
    <div className="mx-auto px-3 py-1.5 rounded-2xl bg-[#1A1815]/95 border-2 border-[#D4AF37] shadow-xl flex items-center gap-2.5 max-w-[95vw]">
      <DiceFace
        value={lastDice.value}
        size="sm"
        variant={
          lastDice.isCursed
            ? 'cursed'
            : lastDice.isBlessed
            ? 'gold'
            : 'ivory'
        }
      />

      <div className="text-left min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-extrabold">
          <span>{lastRollerPlayer?.avatar || '🎲'}</span>
          <span
            style={{ color: lastRollerPlayer?.color || '#D4AF37' }}
            className="truncate max-w-[110px]"
          >
            {lastDice.playerName}
          </span>
          <span className="text-gray-300">a fait</span>
          <span className="px-1.5 py-0.5 rounded-md bg-[#D4AF37] text-black font-black text-xs">
            {lastDice.value}
          </span>
        </div>

        <div className="text-[10px] text-gray-300 font-semibold leading-tight mt-0.5 truncate">
          {pendingMovement && pendingMovement.playerId === lastDice.playerId ? (
            <span className="text-[#E5C158] font-bold">
              🚶 Avance de {pendingMovement.diceValue} case
              {pendingMovement.diceValue > 1 ? 's' : ''}
              {pendingMovement.stepsRemaining > 0
                ? ` • Reste ${pendingMovement.stepsRemaining} pas`
                : ''}
            </span>
          ) : (
            <span>
              {lastDice.isBlessed && lastDice.secondRoll
                ? `✨ Dé Bénit (${lastDice.baseRoll}+${lastDice.secondRoll})`
                : lastDice.isCursed
                ? '💀 Dé Maudit (1-3)'
                : 'Dernier lancer'}
              {lastDice.sprintBonus ? ` • 🏃+${lastDice.sprintBonus}` : ''}
              {lastDice.roleBonus ? ` • 💃+${lastDice.roleBonus}` : ''}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

interface DiceRollerProps {
  player: Player;
  isMyTurn: boolean;
  canRoll: boolean;
  lastDice?: GameState['lastDice'];
  onRollComplete: (firstDie?: number, secondDie?: number) => void;
}

export const DiceRoller: React.FC<DiceRollerProps> = ({
  player,
  isMyTurn,
  canRoll,
  lastDice,
  onRollComplete,
}) => {
  const [isRolling, setIsRolling] = useState(false);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [displayFace, setDisplayFace] = useState<number>(
    lastDice?.value || 6
  );
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingRollRef = useRef<{
    finalBase: number;
    secondRoll?: number;
  } | null>(null);
  const rollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fin du roulement : déclenchée à la toute fin de la vidéo (événement onEnded ou fin de timeupdate)
  const finishRoll = () => {
    if (rollTimeoutRef.current) {
      clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = null;
    }
    setIsPlayingVideo(false);
    setIsRolling(false);
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }

    if (pendingRollRef.current) {
      const { finalBase, secondRoll } = pendingRollRef.current;
      pendingRollRef.current = null;

      if (player.sprintBoost) {
        setSprintPreview({
          base: finalBase + (player.nextRollBonus || 0),
          total: finalBase + 3 + (player.nextRollBonus || 0),
        });
        setTimeout(() => {
          setSprintPreview(null);
          onRollComplete(finalBase, secondRoll);
        }, 1400);
      } else {
        onRollComplete(finalBase, secondRoll);
      }
    }
  };

  // Modale Dé Bénit (2 lancers successifs)
  const [showBlessedModal, setShowBlessedModal] = useState(false);
  const [blessedDie1, setBlessedDie1] = useState<number | null>(null);
  const [blessedDie2, setBlessedDie2] = useState<number | null>(null);
  const [rollingBlessedStep, setRollingBlessedStep] = useState<1 | 2 | null>(
    null
  );

  // Modale Sprint (+3 au dé)
  const [sprintPreview, setSprintPreview] = useState<{
    base: number;
    total: number;
  } | null>(null);

  useEffect(() => {
    if (lastDice?.value) {
      setDisplayFace(lastDice.value);
    }
  }, [lastDice?.value, lastDice?.playerId]);

  const isExplorer = player.role.abilityEffect === 'dice_1_to_8';
  const maxFace = player.cursedDice ? 3 : isExplorer ? 8 : 6;

  const handleTapDice = () => {
    if (!canRoll || isRolling) return;

    if (player.blessedDice) {
      setBlessedDie1(null);
      setBlessedDie2(null);
      setShowBlessedModal(true);
      return;
    }

    setIsRolling(true);
    setIsPlayingVideo(true);

    const playVideo = async () => {
      const v = videoRef.current;
      if (!v) return;

      try {
        v.pause();
        v.currentTime = 0;
      } catch {
        // ignore
      }

      // Essayer d'abord la lecture avec son si autorisé par le navigateur
      try {
        v.muted = false;
        await v.play();
      } catch {
        // Si la politique de sécurité audio du navigateur bloque, lancer en muet garanti (100% compatible)
        try {
          if (v) {
            v.muted = true;
            await v.play();
          }
        } catch (e2) {
          console.warn('Impossible de lire la vidéo du dé:', e2);
          finishRoll();
        }
      }
    };

    playVideo();

    const finalBase = Math.floor(Math.random() * maxFace) + 1;
    const secondRoll = player.rerollDiceActive
      ? Math.floor(Math.random() * maxFace) + 1
      : undefined;
    const bestBase =
      secondRoll !== undefined ? Math.max(finalBase, secondRoll) : finalBase;

    pendingRollRef.current = { finalBase, secondRoll };
    setDisplayFace(bestBase);

    // Fallback de sécurité au cas où l'événement onEnded ne se déclencherait pas
    if (rollTimeoutRef.current) clearTimeout(rollTimeoutRef.current);
    rollTimeoutRef.current = setTimeout(() => {
      finishRoll();
    }, 10500);
  };

  const handleRollBlessedDie = (step: 1 | 2) => {
    if (rollingBlessedStep !== null) return;
    setRollingBlessedStep(step);
    let count = 0;
    const timer = setInterval(() => {
      const r = Math.floor(Math.random() * 6) + 1;
      if (step === 1) setBlessedDie1(r);
      else setBlessedDie2(r);
      count++;
      if (count >= 10) {
        clearInterval(timer);
        const finalVal = Math.floor(Math.random() * 6) + 1;
        if (step === 1) setBlessedDie1(finalVal);
        else setBlessedDie2(finalVal);
        setRollingBlessedStep(null);
      }
    }, 60);
  };

  const confirmBlessedRoll = () => {
    if (blessedDie1 === null || blessedDie2 === null) return;
    const d1 = blessedDie1;
    const d2 = blessedDie2;
    setShowBlessedModal(false);
    setDisplayFace(d1 + d2);
    onRollComplete(d1, d2);
  };

  const isCursed = player.cursedDice;

  return (
    <>
      {/* 🎲 WIDGET DU DÉ MOBILE EN BAS À GAUCHE (Bien calé sur le côté) */}
      <div className="fixed left-2 sm:left-3.5 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-start gap-1 pointer-events-auto max-w-[170px] sm:max-w-[210px]">
        {/* Badges d'états actifs sur le prochain lancer du joueur */}
        <div className="flex flex-wrap gap-1">
          {isCursed && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#6E1E14] border border-[#D4AF37] text-[8.5px] font-black text-white shadow">
              💀 DÉ MAUDIT (1-3)
            </span>
          )}
          {player.blessedDice && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#9A7B1C] border border-white text-[8.5px] font-black text-white shadow">
              ✨ DÉ BÉNIT (2 DÉS)
            </span>
          )}
          {player.sprintBoost && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#B85D19] border border-[#D4AF37] text-[8.5px] font-black text-white shadow">
              🏃 SPRINT (+3)
            </span>
          )}
          {player.rerollDiceActive && (
            <span className="px-1.5 py-0.5 rounded-md bg-[#5B3266] border border-[#D4AF37] text-[8.5px] font-black text-white shadow">
              ⚡ 2 DÉS (MEILLEUR)
            </span>
          )}
        </div>

        {/* Socle Cinématique du Dé enflammé (Image au repos, Vidéo au lancer) */}
        <button
          type="button"
          disabled={!canRoll || isRolling}
          onClick={handleTapDice}
          title={canRoll ? 'Lancer le dé' : undefined}
          className={`group relative overflow-hidden rounded-2xl transition-all duration-300 w-36 h-21 sm:w-42 sm:h-24 flex items-center justify-center ${
            canRoll
              ? 'cursor-pointer active:scale-95 border-2 border-[#D4AF37] shadow-[0_0_20px_rgba(212,175,55,0.6)]'
              : 'opacity-75 cursor-not-allowed border-2 border-[#D4AF37]/35'
          }`}
          style={{
            boxShadow: canRoll
              ? '0 0 18px rgba(212, 175, 55, 0.6), 0 6px 20px rgba(0, 0, 0, 0.9)'
              : '0 6px 20px rgba(0, 0, 0, 0.9)',
          }}
        >
          {/* Image statique quand on ne joue pas */}
          <img
            src={diceIdleImg}
            alt="Dés de pierre"
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-300 ${
              isPlayingVideo ? 'opacity-0' : 'opacity-100'
            }`}
          />

          {/* Vidéo animée qui se lance dès qu'on clique sur les dés et joue jusqu'à la fin */}
          <video
            ref={videoRef}
            src={diceVideo}
            preload="auto"
            playsInline
            muted
            onEnded={finishRoll}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration && v.currentTime >= v.duration - 0.15) {
                finishRoll();
              }
            }}
            onError={() => {
              console.warn('Erreur chargement vidéo dé, repli direct');
              finishRoll();
            }}
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-300 ${
              isPlayingVideo ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <source src={diceVideo} type="video/mp4" />
            <source src="/dice-roll.mp4" type="video/mp4" />
          </video>
        </button>
      </div>

      {/* ✨ Modale Interactive Dé Bénit */}
      {showBlessedModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm epic-container rounded-3xl p-6 text-center text-white">
            <div className="text-4xl mb-1">✨</div>
            <h3 className="text-2xl font-black text-[#D4AF37]">DÉ BÉNIT</h3>
            <p className="text-xs text-gray-300 mt-1 mb-5">
              Lancez vos 2 dés et additionnez leurs résultats !
            </p>

            <div className="grid grid-cols-2 gap-4 mb-5">
              {/* Dé 1 */}
              <div className="p-3 rounded-2xl bg-black/40 border border-white/15 flex flex-col items-center">
                <span className="text-xs font-bold uppercase text-[#D4AF37] mb-2">
                  Premier Dé
                </span>
                <div className="mb-3">
                  <DiceFace
                    value={blessedDie1 ?? 6}
                    size="md"
                    variant="gold"
                    isRolling={rollingBlessedStep === 1}
                  />
                </div>
                <button
                  type="button"
                  disabled={
                    blessedDie1 !== null || rollingBlessedStep !== null
                  }
                  onClick={() => handleRollBlessedDie(1)}
                  className="w-full py-2 rounded-xl bg-[#D4AF37] text-black font-extrabold text-xs shadow disabled:opacity-40"
                >
                  {blessedDie1 === null
                    ? '🎲 Lancer Dé 1'
                    : `✅ Résultat : ${blessedDie1}`}
                </button>
              </div>

              {/* Dé 2 */}
              <div className="p-3 rounded-2xl bg-black/40 border border-white/15 flex flex-col items-center">
                <span className="text-xs font-bold uppercase text-[#D4AF37] mb-2">
                  Second Dé
                </span>
                <div className="mb-3">
                  <DiceFace
                    value={blessedDie2 ?? 6}
                    size="md"
                    variant="gold"
                    isRolling={rollingBlessedStep === 2}
                  />
                </div>
                <button
                  type="button"
                  disabled={
                    blessedDie1 === null ||
                    blessedDie2 !== null ||
                    rollingBlessedStep !== null
                  }
                  onClick={() => handleRollBlessedDie(2)}
                  className="w-full py-2 rounded-xl bg-[#D4AF37] text-black font-extrabold text-xs shadow disabled:opacity-40"
                >
                  {blessedDie2 === null
                    ? '🎲 Lancer Dé 2'
                    : `✅ Résultat : ${blessedDie2}`}
                </button>
              </div>
            </div>

            {blessedDie1 !== null &&
              blessedDie2 !== null &&
              rollingBlessedStep === null && (
                <div className="space-y-3">
                  <div className="py-2 px-4 rounded-xl bg-black/50 border border-[#D4AF37]/50 font-black text-lg text-[#D4AF37]">
                    Total : {blessedDie1} + {blessedDie2} ={' '}
                    {blessedDie1 + blessedDie2} cases !
                  </div>
                  <button
                    type="button"
                    onClick={confirmBlessedRoll}
                    className="w-full py-3 rounded-xl bg-linear-to-r from-[#4E875F] to-[#B85D19] border-2 border-[#D4AF37] text-white font-black text-sm shadow-xl active:scale-95"
                  >
                    🚀 AVANCER DE {blessedDie1 + blessedDie2} CASES
                  </button>
                </div>
              )}
          </div>
        </div>
      )}

      {/* 🏃 Modale Sprint Activé ! */}
      {sprintPreview && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 pointer-events-none">
          <div className="w-full max-w-xs epic-container rounded-3xl p-6 text-center text-white animate-bounce">
            <div className="text-4xl mb-2">🏃💨</div>
            <h3 className="text-xl font-black text-[#D4AF37]">
              SPRINT ACTIVÉ !
            </h3>
            <div className="mt-4 flex items-center justify-center gap-3 text-2xl font-black bg-black/40 py-3 px-4 rounded-2xl border border-[#D4AF37]/40">
              <span>🎲 {sprintPreview.base}</span>
              <span>+</span>
              <span className="text-[#D4AF37]">3</span>
              <span>=</span>
              <span className="px-3 py-1 rounded-xl bg-[#D4AF37] text-black">
                {sprintPreview.total}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
