import React, { useEffect, useState, useMemo } from 'react';
import narratorWheelImg from '../../assets/narrator-wheel.png';
import minigameBgImg from '../../assets/minigame-bg.jpg';
import minigameTitleImg from '../../assets/minigame-title.png';
import { DUEL_MINIGAME_CATALOG, MULTIPLAYER_ROULETTE_CATALOG } from '../../game/engine';
import { MiniGameSession } from '../../types/game';

interface MiniGameWheelRouletteProps {
  session: MiniGameSession;
  isHost?: boolean;
  isTv?: boolean;
  onStartAfterRoulette?: () => void;
}

// 10 couleurs distinctes et éclatantes pour les 10 mini-jeux (aucun doublon côte à côte)
const SECTOR_COLORS = [
  '#C0392B', // 0: Rouge vif
  '#1E8449', // 1: Vert émeraude
  '#8E44AD', // 2: Violet améthyste
  '#D35400', // 3: Orange flamboyant
  '#2471A3', // 4: Bleu saphir
  '#16A085', // 5: Turquoise lagon
  '#D4AC0D', // 6: Jaune soleil maya
  '#2E4053', // 7: Ardoise sombre
  '#E74C3C', // 8: Corail éclatant
  '#27AE60', // 9: Vert menthe
];

const getShortGameTitle = (game: { title: string; type: string }) => {
  switch (game.type) {
    case 'quick_math':
      return 'CALCUL';
    case 'perfect_stop':
      return 'CHRONO';
    case 'snake_royale':
      return 'SNAKE';
    case 'impulse_tag':
      return 'IMPULSE';
    case 'push_battle':
      return 'SUMO';
    case 'tank_battle':
      return 'TANKS';
    case 'road_drift_duel':
      return 'COURSE';
    case 'sprint':
      return 'SPRINT';
    case 'colorhunt':
      return 'COULEURS';
    case 'synchro':
      return 'SYNCHRO';
    case 'basket_duel':
      return 'BASKET';
    case 'pong_duel':
      return 'PONG';
    case 'penalty_duel':
      return 'PENALTY';
    default:
      return game.title.split(' ')[0].toUpperCase();
  }
};

export const MiniGameWheelRoulette: React.FC<MiniGameWheelRouletteProps> = ({
  session,
  isHost = true,
  isTv = false,
  onStartAfterRoulette,
}) => {
  const pool = useMemo(() => {
    return session.isDuel ? DUEL_MINIGAME_CATALOG : MULTIPLAYER_ROULETTE_CATALOG;
  }, [session.isDuel]);

  const targetIdx = useMemo(() => {
    const idx = pool.findIndex((g) => g.type === session.type);
    return idx >= 0 ? idx : 0;
  }, [pool, session.type]);

  const chosenGame = pool[targetIdx] || pool[0];

  const [rotationAngle, setRotationAngle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(true);
  const [hasLanded, setHasLanded] = useState(false);

  useEffect(() => {
    setIsSpinning(true);
    setHasLanded(false);

    const N = pool.length;
    const sliceAngle = 360 / N;

    // La flèche dorée du maître est située tout en haut à 12h (270° dans le repère SVG trigo standard)
    const baseStopAngle = 270 - targetIdx * sliceAngle;
    const fullSpins = 360 * 6; // 6 tours complets
    const finalRotation = fullSpins + baseStopAngle;

    const timerStart = setTimeout(() => {
      setRotationAngle(finalRotation);
    }, 120);

    const timerEnd = setTimeout(() => {
      setIsSpinning(false);
      setHasLanded(true);
    }, 4500);

    return () => {
      clearTimeout(timerStart);
      clearTimeout(timerEnd);
    };
  }, [pool, targetIdx]);

  // Tranches de la roue en SVG sans emoji, avec grands titres bien centrés
  const wheelSectors = useMemo(() => {
    const N = pool.length;
    const sliceAngle = 360 / N;
    const R = 200;
    const cx = 200;
    const cy = 200;

    return pool.map((game, i) => {
      const startAngle = i * sliceAngle - sliceAngle / 2;
      const endAngle = i * sliceAngle + sliceAngle / 2;
      const startRad = (startAngle * Math.PI) / 180;
      const endRad = (endAngle * Math.PI) / 180;

      const x1 = cx + R * Math.cos(startRad);
      const y1 = cy + R * Math.sin(startRad);
      const x2 = cx + R * Math.cos(endRad);
      const y2 = cy + R * Math.sin(endRad);
      const largeArc = endAngle - startAngle > 180 ? 1 : 0;

      const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${R} ${R} 0 ${largeArc} 1 ${x2} ${y2} Z`;

      const midAngle = i * sliceAngle;
      const midRad = (midAngle * Math.PI) / 180;

      // Position du titre bien centré au milieu du rayon de la tranche
      const textRadius = R * 0.60;
      const tx = cx + textRadius * Math.cos(midRad);
      const ty = cy + textRadius * Math.sin(midRad);

      const color = SECTOR_COLORS[i % SECTOR_COLORS.length];
      const shortTitle = getShortGameTitle(game);

      // Rotation pour que le texte soit orienté radialement de façon toujours lisible
      const textRotation = midAngle > 90 && midAngle < 270 ? midAngle + 180 : midAngle;

      const titleFontSize = N <= 4
        ? '26'
        : shortTitle.length <= 5
        ? '23'
        : shortTitle.length <= 7
        ? '20'
        : '18';

      return (
        <g key={game.type}>
          {/* Tranche colorée avec bordure dorée */}
          <path
            d={pathData}
            fill={color}
            stroke="#D4AF37"
            strokeWidth="3.5"
          />

          {/* Ligne scintillante de séparation */}
          <line
            x1={cx}
            y1={cy}
            x2={x1}
            y2={y1}
            stroke="#FFF2B2"
            strokeWidth="2.5"
            opacity="0.9"
          />

          {/* TITRE DU JEU BIEN GRAND ET VISIBLE AVEC CONTOUR NOIR (SANS EMOJI) */}
          <g transform={`translate(${tx}, ${ty}) rotate(${textRotation})`}>
            <text
              x="0"
              y="0"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#FFFFFF"
              stroke="#000000"
              strokeWidth="4.5"
              strokeLinejoin="round"
              style={{ paintOrder: 'stroke fill' }}
              fontSize={titleFontSize}
              fontWeight="900"
              letterSpacing="0.04em"
              className="select-none pointer-events-none uppercase font-sans"
            >
              {shortTitle}
            </text>
          </g>
        </g>
      );
    });
  }, [pool]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center select-none overflow-hidden"
      style={{
        backgroundImage: `radial-gradient(circle at center, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.75) 100%), url(${minigameBgImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <style>{`
        /* Sur mobile portrait, on compense les marges transparentes de 1024x571 pour que Don El Fuego et la roue occupent tout l'écran */
        .roulette-scene-container {
          aspect-ratio: 1024 / 571;
          max-height: 100%;
        }
        @media (max-width: 639px), (orientation: portrait) and (max-width: 768px) {
          .roulette-scene-container {
            width: 154%;
            max-width: none;
            transform: translateX(-3.125%);
            flex-shrink: 0;
          }
        }
        @media (min-width: 640px) and (orientation: landscape), (min-width: 769px) {
          .roulette-scene-container {
            width: 100%;
            max-width: calc((100vh - 210px) * 1024 / 571);
            transform: none;
          }
        }
      `}</style>

      {/* Conteneur principal plein écran */}
      <div className="relative w-full h-full max-w-7xl mx-auto flex flex-col items-center justify-between p-1.5 sm:p-4">
        
        {/* TITRE LOGO 3D "MINI JEUX" EN HAUT (GÉANT ET DESCENDU) */}
        <div className="shrink-0 pt-3.5 sm:pt-7 z-30 flex justify-center pointer-events-none w-full px-1 sm:px-2">
          <img
            src={minigameTitleImg}
            alt="Mini Jeux"
            className="w-[98%] sm:w-[96%] max-w-lg sm:max-w-3xl md:max-w-4xl lg:max-w-5xl h-auto max-h-[140px] sm:max-h-[210px] md:max-h-[260px] object-contain filter drop-shadow-[0_18px_40px_rgba(0,0,0,0.95)] select-none"
          />
        </div>

        {/* ZONE CENTRALE : LA ROUE AVEC LE MAÎTRE QUI LA TOURNE */}
        <div className="relative w-full max-w-5xl md:max-w-6xl flex items-center justify-center my-auto flex-1 min-h-0 px-0.5 sm:px-2 py-1 overflow-hidden">
          
          {/* Conteneur de scène agrandi sur mobile pour que Don El Fuego soit bien grand et lisible */}
          <div className="relative flex items-center justify-center roulette-scene-container">
            
            {/* 1. DISQUE TOURNANT DES MINI-JEUX (Couche arrière nette sans ombres rotatives) */}
            <div
              className="absolute z-10 rounded-full overflow-hidden"
              style={{
                left: '22.5%',
                top: '9.0%',
                width: '42.0%',
                height: '75.5%',
                transform: `rotate(${rotationAngle}deg)`,
                transition: isSpinning
                  ? 'transform 4.4s cubic-bezier(0.12, 0.82, 0.22, 1)'
                  : 'none',
              }}
            >
              {/* Roue SVG */}
              <svg
                viewBox="0 0 400 400"
                className="w-full h-full select-none pointer-events-none"
              >
                {wheelSectors}

                {/* Moyeu central doré façon médaillon antique aztèque (sans emoji) */}
                <circle cx="200" cy="200" r="32" fill="#1F1D1A" stroke="#D4AF37" strokeWidth="4" />
                <circle cx="200" cy="200" r="24" fill="url(#goldCenterGrad)" stroke="#1F1D1A" strokeWidth="2" />
                <circle cx="200" cy="200" r="14" fill="#1F1D1A" stroke="#FFF2B2" strokeWidth="2" />
                <circle cx="200" cy="200" r="7" fill="#FFF2B2" />

                <defs>
                  <linearGradient id="goldCenterGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFF2B2" />
                    <stop offset="50%" stopColor="#D4AF37" />
                    <stop offset="100%" stopColor="#8A6714" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* 2. IMAGE DU MAÎTRE AVEC LA ROUE (Couche avant avec trou transparent) */}
            <img
              src={narratorWheelImg}
              alt="Maître Don Fuego tournant la roue"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none z-20 select-none filter drop-shadow-[0_15px_35px_rgba(0,0,0,0.85)]"
            />

            {/* Étiquette du Maître positionnée pile sous lui */}
            <div
              className="absolute z-40 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#FFF2B2] to-[#D4AF37] border-2 border-[#1F1D1A] shadow-[0_4px_10px_rgba(0,0,0,0.9)] text-[#1F1D1A] font-black text-[10px] sm:text-xs uppercase tracking-wider whitespace-nowrap pointer-events-none"
              style={{
                left: '74.6%',
                bottom: '0.5%',
                transform: 'translateX(-50%)',
              }}
            >
              Maître Don Fuego
            </div>
          </div>
        </div>

        {/* BAS DE L'ÉCRAN : MINI-JEU SÉLECTIONNÉ & BOUTON JOUER (REMONTÉ ET SANS FOND NOIR) */}
        <div className="relative z-30 w-full max-w-xs sm:max-w-sm mb-6 sm:mb-10 -mt-2 sm:-mt-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 px-2">
          {hasLanded ? (
            <div className="text-center text-white flex flex-col items-center gap-2 animate-fadeIn">
              {/* Titre du mini-jeu net avec ombre portée sans boîte noire */}
              <div className="text-lg sm:text-xl font-black text-[#FFF8E7] uppercase tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                {chosenGame.title}
              </div>

              {/* Bouton Jouer sobre et élégant */}
              {onStartAfterRoulette && (
                <button
                  type="button"
                  onClick={onStartAfterRoulette}
                  className="py-2.5 px-9 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#141210] font-black text-xs sm:text-sm uppercase tracking-widest shadow-[0_6px_20px_rgba(0,0,0,0.7)] transition-all active:scale-95 cursor-pointer"
                >
                  Jouer
                </button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <div className="inline-flex items-center gap-2 text-[#FFD700] font-bold text-xs sm:text-sm drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] tracking-wide">
                <span>Tirage du mini-jeu en cours...</span>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
