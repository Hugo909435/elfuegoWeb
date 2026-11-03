import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import narratorResultsImg from '../../assets/narrator-results.png';
import minigameBgImg from '../../assets/minigame-bg.jpg';
import minigameTitleImg from '../../assets/minigame-title.png';
import { MINIGAME_CATALOG } from '../../game/engine';
import { MiniGameSession, Player } from '../../types/game';

interface MiniGameResultsViewProps {
  session: MiniGameSession;
  players: Player[];
  myPlayerId: string;
  isHost?: boolean;
  isTv?: boolean;
  isTraining?: boolean;
  onCloseResults?: () => void;
}

export const MiniGameResultsView: React.FC<MiniGameResultsViewProps> = ({
  session,
  players,
  myPlayerId,
  isHost = true,
  isTv = false,
  isTraining = false,
  onCloseResults,
}) => {
  const gameMeta =
    MINIGAME_CATALOG.find((g) => g.type === session.type) || {
      title: session.title,
      emoji: '🎮',
      description: session.description,
      controls: '',
      rules: [],
    };

  // Tri des joueurs par score décroissant
  const sortedIds = [...session.participants].sort(
    (a, b) => (session.scores[b] ?? 0) - (session.scores[a] ?? 0)
  );
  const winnerId = sortedIds[0];
  const winnerPlayer = players.find((p) => p.id === winnerId);
  const winnerScore = session.scores[winnerId] ?? 0;

  // Lancer une pluie de confettis dorés au couronnement
  useEffect(() => {
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.55 },
        colors: ['#FFD700', '#FFA500', '#5FA573', '#FF4500', '#FFFDF7'],
      });
    } catch {
      // Ignorer si non disponible
    }
  }, []);

  const getRankBadge = (idx: number) => {
    if (idx === 0) return { icon: '🥇', label: '1er', color: '#D4AF37' };
    if (idx === 1) return { icon: '🥈', label: '2e', color: '#A6B2C0' };
    if (idx === 2) return { icon: '🥉', label: '3e', color: '#CD7F32' };
    return { icon: `#${idx + 1}`, label: `${idx + 1}e`, color: '#6B7280' };
  };

  const formatScore = (pScore: number, idx: number) => {
    if (session.type === 'perfect_stop') {
      const diffSec = Math.max(0, (10000 - pScore) / 1000).toFixed(2);
      return `Écart : ${diffSec}s`;
    }
    if (session.type === 'road_drift_duel') {
      return idx === 0
        ? '🥇 1ère Place'
        : idx === 1
        ? '🥈 2ème Place'
        : idx === 2
        ? '🥉 3ème Place'
        : `${idx + 1}ème Place`;
    }
    if (session.type === 'snake_royale') {
      return pScore >= 10000
        ? `👑 Survivant (${pScore % 10000} 🍎)`
        : `${pScore} 🍎`;
    }
    if (session.type === 'impulse_tag') {
      return pScore >= 100
        ? '🥇 1er Champion (100 pts)'
        : pScore >= 70
        ? '🥈 2e Place (70 pts)'
        : pScore >= 45
        ? '🥉 3e Place (45 pts)'
        : `${idx + 1}e Place (${pScore} pts)`;
    }
    return `${pScore} pts`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center select-none overflow-hidden"
      style={{
        backgroundImage: `radial-gradient(circle at center, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.85) 100%), url(${minigameBgImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Animations style BD */}
      <style>{`
        @keyframes floatPointNarrator {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes bubblePopIn {
          0% { transform: scale(0.92); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .anim-narrator-point {
          animation: floatPointNarrator 3.5s ease-in-out infinite;
        }
        .anim-bubble-results {
          animation: bubblePopIn 0.35s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards;
        }
      `}</style>

      {/* Conteneur principal plein écran */}
      <div className="relative w-full h-full max-w-7xl mx-auto flex flex-col items-center justify-between p-2 sm:p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        
        {/* EN-TÊTE : LOGO 3D "MINI JEUX" + BADGE RÉSULTATS */}
        <div className="shrink-0 pt-1 sm:pt-2 z-30 flex items-center justify-between w-full max-w-5xl px-2 pointer-events-none">
          <img
            src={minigameTitleImg}
            alt="Mini Jeux"
            className="h-9 sm:h-12 md:h-14 w-auto object-contain filter drop-shadow-[0_6px_16px_rgba(0,0,0,0.9)] select-none"
          />

          <div className="pointer-events-auto flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-black/80 border-2 border-[#D4AF37] text-[#D4AF37] font-black text-[10px] sm:text-xs uppercase tracking-wider shadow-lg">
              {session.isDuel
                ? '⚔️ VERDICT DU DUEL'
                : session.isRitualFire
                ? '🌋 RITUEL DU FEU'
                : isTv
                ? '📺 PODIUM OFFICIEL'
                : '🏆 RÉSULTATS'}
            </span>
          </div>
        </div>

        {/* ZONE CENTRALE : NARRATEUR POINTANT DU DOIGT + BULLE BD PARCHEMIN */}
        <div className="relative w-full max-w-5xl flex-1 min-h-0 my-auto flex flex-col md:flex-row items-center justify-center gap-3 sm:gap-6 px-2 py-1">
          
          {/* 1. NARRATEUR PROCLAMANT LE RÉSULTAT */}
          <div className="relative shrink-0 flex flex-col items-center justify-end md:justify-center order-2 md:order-1 h-[26vh] sm:h-[34vh] md:h-[54vh] max-h-[430px] aspect-[1024/571]">
            <img
              src={narratorResultsImg}
              alt="Maître Don Fuego proclamant le vainqueur"
              className="w-full h-full object-contain object-bottom pointer-events-none z-20 select-none filter drop-shadow-[0_12px_28px_rgba(0,0,0,0.95)] anim-narrator-point"
            />

            {/* Badge du Maître */}
            <div className="absolute -bottom-4 sm:-bottom-5 z-30 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#FFF2B2] to-[#D4AF37] border-2 border-[#1F1D1A] shadow-[2px_2px_0px_#000] text-[#1F1D1A] font-black text-[9px] sm:text-[11px] uppercase tracking-wider whitespace-nowrap">
              Maître Don Fuego
            </div>
          </div>

          {/* 2. BULLE DE BD AVEC LES SCORES & LE PODIUM */}
          <div className="relative flex-1 min-h-0 w-full max-w-xl sm:max-w-2xl flex flex-col order-1 md:order-2 anim-bubble-results z-30">
            
            {/* Queue de bulle desktop (gauche) */}
            <div
              className="hidden md:block absolute -left-4 top-1/2 -translate-y-1/2 w-0 h-0
                         border-t-[14px] border-t-transparent
                         border-b-[14px] border-b-transparent
                         border-r-[18px] border-r-[#1F1D1A] z-10"
            />
            <div
              className="hidden md:block absolute -left-2.5 top-1/2 -translate-y-1/2 w-0 h-0
                         border-t-[11px] border-t-transparent
                         border-b-[11px] border-b-transparent
                         border-r-[15px] border-r-[#FFFDF7] z-20"
            />

            {/* Queue de bulle mobile (bas) */}
            <div
              className="md:hidden absolute left-1/2 -translate-x-1/2 -bottom-3.5 w-0 h-0
                         border-l-[12px] border-l-transparent
                         border-r-[12px] border-r-transparent
                         border-t-[15px] border-t-[#1F1D1A] z-10"
            />
            <div
              className="md:hidden absolute left-1/2 -translate-x-1/2 -bottom-2.5 w-0 h-0
                         border-l-[10px] border-l-transparent
                         border-r-[10px] border-r-transparent
                         border-t-[13px] border-t-[#FFFDF7] z-20"
            />

            {/* Corps de la bulle BD façon parchemin clair */}
            <div className="bg-[#FFFDF7] border-4 border-[#1F1D1A] rounded-3xl p-3.5 sm:p-5 shadow-[6px_6px_0px_#1F1D1A] text-[#1F1D1A] flex flex-col max-h-[48vh] sm:max-h-[58vh] md:max-h-[64vh] overflow-hidden">
              
              {/* En-tête de la bulle */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#1F1D1A]/15 shrink-0">
                <div className="min-w-0 flex-1">
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-[#A04000] block">
                    {session.isDuel ? '⚔️ VERDICT DU COMBAT' : '🏆 PALMARÈS DU SACRE'}
                  </span>
                  <h2 className="text-base sm:text-xl md:text-2xl font-black text-[#1F1D1A] leading-tight truncate">
                    {session.isRitualFire
                      ? winnerScore >= 100
                        ? '🔥 Rituel Sacré Réussi !'
                        : '💀 Le Rituel a Échoué...'
                      : winnerPlayer
                      ? `👑 Victoire de ${winnerPlayer.name} !`
                      : `Résultats : ${gameMeta.title}`}
                  </h2>
                </div>
              </div>

              {/* Contenu défilant : Carte du champion + Tableau des scores */}
              <div className="overflow-y-auto pr-1 space-y-2.5 sm:space-y-3 py-2 min-h-0 flex-1">
                
                {/* 👑 CARTE DU VAINQUEUR (Parchemin doré étincelant) */}
                {!session.isRitualFire && winnerPlayer && (
                  <div className="bg-gradient-to-r from-[#FFF8E7] via-[#FFF3D1] to-[#FFF8E7] border-2 border-[#D4AF37] rounded-2xl p-2.5 sm:p-3 shadow-[2px_2px_0px_#D4AF37] flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#1F1D1A] border-2 border-[#D4AF37] flex items-center justify-center text-xl sm:text-2xl shadow-md shrink-0">
                        {winnerPlayer.avatar}
                        <span className="absolute -top-2 -right-2 text-base select-none">
                          👑
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#B7950B]">
                          CHAMPION DE L'ÉPREUVE
                        </div>
                        <div
                          className="font-black text-sm sm:text-base leading-tight truncate"
                          style={{ color: winnerPlayer.color || '#1F1D1A' }}
                        >
                          {winnerPlayer.name}
                        </div>
                        <div className="text-[10px] sm:text-xs font-bold text-[#1F1D1A]/70">
                          {formatScore(winnerScore, 0)}
                        </div>
                      </div>
                    </div>

                    {/* Badge récompense */}
                    <div className="px-3 py-1 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F39C12] border-2 border-[#1F1D1A] text-[#1F1D1A] font-black text-xs sm:text-sm shadow-[2px_2px_0px_#1F1D1A] shrink-0 whitespace-nowrap">
                      +{session.rewards?.[winnerId] ?? 3} 🪙
                    </div>
                  </div>
                )}

                {/* Résumé spécial (Tirage / Duel / Rituel) */}
                {session.resultSummary && (
                  <div className="p-2 sm:p-2.5 rounded-xl bg-[#2A1215] border-2 border-[#E07A2E] text-white font-extrabold text-xs text-center shadow-sm">
                    {session.resultSummary}
                  </div>
                )}

                {/* 📊 CLASSEMENT COMPLET DE TOUS LES JOUEURS */}
                <div className="space-y-1.5">
                  <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#1F1D1A]/60 flex items-center justify-between px-1">
                    <span>CLASSEMENT DES AVENTURIERS</span>
                    <span>RÉCOMPENSES</span>
                  </div>

                  {sortedIds.map((pid, idx) => {
                    const p = players.find((pl) => pl.id === pid);
                    const pScore = session.scores[pid] ?? 0;
                    const reward =
                      session.rewards?.[pid] ??
                      (!session.isRitualFire ? [3, 2, 1][idx] || 0 : 0);
                    const isMe = pid === myPlayerId;
                    const rank = getRankBadge(idx);

                    return (
                      <div
                        key={pid}
                        className={`p-2 sm:p-2.5 rounded-2xl border-2 flex items-center justify-between gap-2 transition-all ${
                          idx === 0
                            ? 'bg-[#FFF8E7] border-[#D4AF37] shadow-sm'
                            : isMe
                            ? 'bg-[#E8F8F5] border-[#16A085]'
                            : 'bg-[#F7F4EA] border-[#1F1D1A]/15'
                        }`}
                      >
                        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                          {/* Rang / Médaille */}
                          <span
                            className="font-black text-sm sm:text-base w-6 sm:w-7 text-center shrink-0"
                            style={{ color: rank.color }}
                          >
                            {rank.icon}
                          </span>

                          {/* Avatar */}
                          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-black/10 border border-[#1F1D1A]/20 flex items-center justify-center text-sm sm:text-base shrink-0 shadow-xs">
                            {p?.avatar || '👤'}
                          </span>

                          {/* Nom + Détails */}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="font-black text-xs sm:text-sm truncate"
                                style={{ color: p?.color || '#1F1D1A' }}
                              >
                                {p?.name || 'Joueur'}
                              </span>
                              {isMe && (
                                <span className="px-1.5 py-0.2 rounded-full bg-[#16A085] text-white text-[9px] font-black tracking-wider uppercase">
                                  VOUS
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] sm:text-xs font-bold text-[#1F1D1A]/70 leading-tight">
                              {formatScore(pScore, idx)}
                            </div>
                          </div>
                        </div>

                        {/* Récompense en pièces */}
                        {!session.isRitualFire && (
                          <div
                            className={`px-2.5 py-0.5 sm:py-1 rounded-xl font-black text-xs shrink-0 border-2 ${
                              reward > 0
                                ? 'bg-[#FFD700] border-[#1F1D1A] text-[#1F1D1A] shadow-[1px_1px_0px_#1F1D1A]'
                                : reward < 0
                                ? 'bg-[#D9381E] border-[#1F1D1A] text-white shadow-[1px_1px_0px_#1F1D1A]'
                                : 'bg-[#E5E0D3] border-[#1F1D1A]/20 text-[#1F1D1A]/60'
                            }`}
                          >
                            {reward >= 0 ? `+${reward}` : reward} 🪙
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* Bas de bulle : Bouton d'action Continuer */}
              <div className="pt-2 border-t-2 border-[#1F1D1A]/15 shrink-0">
                <button
                  type="button"
                  onClick={onCloseResults}
                  className="w-full py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-[#D9381E] via-[#E07A2E] to-[#D9381E] hover:brightness-110 border-2 border-[#1F1D1A] text-white font-black text-sm sm:text-base uppercase tracking-wider shadow-[3px_3px_0px_#1F1D1A] active:scale-98 transition-all cursor-pointer"
                >
                  {isTraining ? '➔ RETOUR AU MENU' : isHost ? '➔ CONTINUER LA PARTIE' : '➔ FERMER LES RÉSULTATS'}
                </button>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
