import React from 'react';
import narratorBookImg from '../../assets/narrator-book.png';
import minigameBgImg from '../../assets/minigame-bg.jpg';
import minigameTitleImg from '../../assets/minigame-title.png';
import { MINIGAME_CATALOG } from '../../game/engine';
import { MINI_GAME_GUIDES } from '../../game/miniGameGuides';
import { MiniGameSession, Player } from '../../types/game';

interface MiniGameRulesBriefingProps {
  session: MiniGameSession;
  players: Player[];
  myPlayerId: string;
  isHost?: boolean;
  isTv?: boolean;
  isTraining?: boolean;
  onReady?: () => void;
  onCloseTraining?: () => void;
}

export const MiniGameRulesBriefing: React.FC<MiniGameRulesBriefingProps> = ({
  session,
  players,
  myPlayerId,
  isTv = false,
  isTraining = false,
  onReady,
  onCloseTraining,
}) => {
  const gameMeta =
    MINIGAME_CATALOG.find((g) => g.type === session.type) || {
      title: session.title,
      emoji: '🎮',
      description: session.description,
      controls: '',
      rules: [],
    };

  const guide = MINI_GAME_GUIDES[session.type] || {
    goal: session.description,
    duration: '15s',
    steps: ['Suivez les instructions à l’écran', 'Soyez le plus rapide'],
    example: 'Touchez les éléments demandés.',
    warning: 'Restez concentré jusqu’à la fin du chrono !',
  };

  const readyMap = session.ready || {};
  const amIParticipant = isTraining || session.participants.includes(myPlayerId);
  const amIReady = Boolean(readyMap[myPlayerId]);
  const readyCount = session.participants.filter((id) => readyMap[id]).length;
  const totalCount = session.participants.length;

  const challenger = session.duelChallengerId
    ? players.find((p) => p.id === session.duelChallengerId)
    : undefined;
  const opponent = session.duelOpponentId
    ? players.find((p) => p.id === session.duelOpponentId)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center select-none overflow-hidden"
      style={{
        backgroundImage: `radial-gradient(circle at center, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.85) 100%), url(${minigameBgImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Styles d'animations des bulles et du narrateur */}
      <style>{`
        @keyframes floatBookNarrator {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes bubblePop {
          0% { transform: scale(0.92); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .anim-narrator-book {
          animation: floatBookNarrator 3.5s ease-in-out infinite;
        }
        .anim-bubble-rules {
          animation: bubblePop 0.35s cubic-bezier(0.18, 0.89, 0.32, 1.28) forwards;
        }
      `}</style>

      {/* Conteneur principal plein écran */}
      <div className="relative w-full h-full max-w-7xl mx-auto flex flex-col items-center justify-between p-2 sm:p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        
        {/* EN-TÊTE : LOGO 3D "MINI JEUX" OU BADGE DUEL */}
        <div className="shrink-0 pt-1 sm:pt-2 z-30 flex items-center justify-between w-full max-w-5xl px-2 pointer-events-none">
          <img
            src={minigameTitleImg}
            alt="Mini Jeux"
            className="h-9 sm:h-12 md:h-14 w-auto object-contain filter drop-shadow-[0_6px_16px_rgba(0,0,0,0.9)] select-none"
          />

          <div className="pointer-events-auto flex items-center gap-2">
            {/* Badge de mode */}
            <span className="px-3 py-1 rounded-full bg-black/80 border-2 border-[#D4AF37] text-[#D4AF37] font-black text-[10px] sm:text-xs uppercase tracking-wider shadow-lg">
              {session.isDuel
                ? '⚔️ DUEL 1V1'
                : session.isRitualFire
                ? '🌋 RITUEL DU FEU'
                : isTv
                ? '📺 TÉLÉVISION'
                : 'RÈGLES'}
            </span>

            {/* Bouton Quitter si mode entraînement */}
            {isTraining && onCloseTraining && (
              <button
                type="button"
                onClick={onCloseTraining}
                className="px-3 py-1 rounded-xl bg-black/85 hover:bg-black border border-white/30 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                ✕ Quitter
              </button>
            )}
          </div>
        </div>

        {/* ZONE CENTRALE : NARRATEUR AU GRIMOIRE + BULLE DE BD */}
        <div className="relative w-full max-w-5xl flex-1 min-h-0 my-auto flex flex-col md:flex-row items-center justify-center gap-2 sm:gap-6 px-2 py-1">
          
          {/* 1. NARRATEUR AVEC LE GRIMOIRE DES RÈGLES (AGRANDI ET REMONTÉ) */}
          <div className="relative shrink-0 flex flex-col items-center justify-center order-2 md:order-1 h-[36vh] sm:h-[42vh] md:h-[62vh] max-h-[540px] aspect-[352/508] -mt-2 sm:-mt-5 md:mt-0">
            <img
              src={narratorBookImg}
              alt="Maître Don Fuego lisant le grimoire des règles"
              className="w-full h-full object-contain pointer-events-none z-20 select-none filter drop-shadow-[0_14px_32px_rgba(0,0,0,0.95)] anim-narrator-book"
            />

            {/* Badge du Maître sous lui */}
            <div className="absolute -bottom-3 sm:-bottom-4 z-30 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#FFF2B2] to-[#D4AF37] border-2 border-[#1F1D1A] shadow-[2px_2px_0px_#000] text-[#1F1D1A] font-black text-[10px] sm:text-xs uppercase tracking-wider whitespace-nowrap">
              Maître Don Fuego
            </div>
          </div>

          {/* 2. BULLE DE BD AVEC LES RÈGLES DU JEU */}
          <div className="relative flex-1 min-h-0 w-full max-w-xl sm:max-w-2xl flex flex-col order-1 md:order-2 anim-bubble-rules z-30">
            
            {/* Queue de bulle pointant vers le narrateur (à gauche sur grand écran, en bas sur mobile) */}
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

            {/* Queue de bulle pour mobile (pointant vers le bas vers le narrateur) */}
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

            {/* Corps de la bulle de BD façon parchemin clair */}
            <div className="bg-[#FFFDF7] border-4 border-[#1F1D1A] rounded-3xl p-3 sm:p-5 shadow-[6px_6px_0px_#1F1D1A] text-[#1F1D1A] flex flex-col max-h-[42vh] sm:max-h-[50vh] md:max-h-[62vh] overflow-hidden">
              
              {/* En-tête de la bulle */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#1F1D1A]/15 shrink-0">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-[#A04000] block">
                    ÉPREUVE SACRÉE
                  </span>
                  <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-[#1F1D1A] leading-tight break-words">
                    {gameMeta.title}
                  </h2>
                </div>
              </div>

              {/* Contenu défilant des instructions */}
              <div className="overflow-y-auto pr-1 space-y-2.5 sm:space-y-3.5 py-2 min-h-0 flex-1">
                
                {/* ⚔️ Duel VS si c'est un duel */}
                {session.isDuel && challenger && opponent && (
                  <div className="p-2 sm:p-2.5 rounded-2xl bg-[#2A1215] border-2 border-[#E07A2E] flex items-center justify-between text-white shadow-sm shrink-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xl sm:text-2xl">{challenger.avatar}</span>
                      <span
                        className="font-black text-xs sm:text-sm truncate"
                        style={{ color: challenger.color }}
                      >
                        {challenger.name}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#D9381E] text-white font-black text-xs shrink-0 shadow">
                      ⚔️ VS
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0 justify-end">
                      <span
                        className="font-black text-xs sm:text-sm truncate"
                        style={{ color: opponent.color }}
                      >
                        {opponent.name}
                      </span>
                      <span className="text-xl sm:text-2xl">{opponent.avatar}</span>
                    </div>
                  </div>
                )}

                {/* 🎯 Objectif du jeu dans un cadre parchemin doré */}
                <div className="bg-[#FFF8E7] border-2 border-[#D4AF37] rounded-2xl p-2.5 sm:p-3 shadow-inner">
                  <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#B7950B] flex items-center gap-1 mb-0.5">
                    <span>🎯</span>
                    <span>VOTRE OBJECTIF</span>
                  </div>
                  <p className="text-xs sm:text-sm font-extrabold text-[#1F1D1A] leading-snug">
                    {guide.goal}
                  </p>
                </div>

                {/* 📜 Les étapes / commandes */}
                <div className="space-y-1.5">
                  <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#1F1D1A]/60">
                    COMMENT JOUER :
                  </div>
                  {guide.steps.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2C241E]">
                      <span className="w-5 h-5 rounded-full bg-[#1F1D1A] text-[#FFFDF7] flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5 shadow-sm">
                        {idx + 1}
                      </span>
                      <p className="leading-snug">{step}</p>
                    </div>
                  ))}
                </div>

                {/* 💡 Conseil / À retenir */}
                {guide.warning && (
                  <div className="bg-[#E8F8F5] border-l-4 border-[#16A085] p-2 rounded-r-xl text-xs sm:text-sm font-bold text-[#117A65] flex items-start gap-1.5">
                    <span className="text-base shrink-0">💡</span>
                    <p className="leading-tight">{guide.warning}</p>
                  </div>
                )}

                {/* 🪙 Enjeu des pièces */}
                {!session.isRitualFire && !isTraining && (
                  <div className="p-2 rounded-xl bg-[#F5EFE1] border border-[#1F1D1A]/15 flex items-center justify-between text-[11px] sm:text-xs font-black text-[#875A12]">
                    <span>Récompense :</span>
                    <span>
                      {session.isDuel
                        ? '⚔️ Vol de 2 🪙 au vaincu !'
                        : '🥇 +3 🪙 • 🥈 +2 🪙 • 🥉 +1 🪙'}
                    </span>
                  </div>
                )}
              </div>

              {/* Bas de bulle : Statut Prêt & Bouton d'action */}
              <div className="pt-2 border-t-2 border-[#1F1D1A]/15 shrink-0 flex flex-col gap-2">
                
                {/* Mode Joueur Mobile : Bouton "JE SUIS PRÊT" */}
                {!isTv && amIParticipant && (
                  <div>
                    {!amIReady ? (
                      <button
                        type="button"
                        onClick={onReady}
                        className="w-full py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-[#1E8449] via-[#27AE60] to-[#1E8449] hover:brightness-110 border-2 border-[#1F1D1A] text-white font-black text-sm sm:text-base uppercase tracking-wider shadow-[3px_3px_0px_#1F1D1A] active:scale-98 transition-all cursor-pointer animate-pulse"
                      >
                        ✓ JE SUIS PRÊT !
                      </button>
                    ) : (
                      <div className="w-full py-2 px-3 rounded-2xl bg-[#213527] border-2 border-[#4E875F] text-center text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2">
                        <span className="text-green-400">✓</span>
                        <span>VOUS ÊTES PRÊT ! En attente des autres...</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Mode TV : Message incitatif pour les téléphones */}
                {isTv && (
                  <div className="p-2 rounded-2xl bg-[#1F1D1A] text-white text-center">
                    <p className="text-xs sm:text-sm font-black text-[#FFD700]">
                      📱 Appuyez sur « JE SUIS PRÊT » sur vos téléphones !
                    </p>
                  </div>
                )}

                {/* Grille / Indicateur des joueurs prêts */}
                {!isTraining && (
                  <div className="flex items-center justify-between text-[10px] sm:text-xs font-extrabold text-[#1F1D1A]">
                    <span className="text-[#1F1D1A]/70">
                      {session.isDuel ? 'Duellistes prêts :' : 'Joueurs prêts :'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#1F1D1A] text-[#FFD700] font-black text-[10px] sm:text-xs">
                        {readyCount} / {totalCount}
                      </span>
                      {/* Avatars avec statut */}
                      <div className="flex items-center -space-x-1">
                        {session.participants.map((pid) => {
                          const p = players.find((pl) => pl.id === pid);
                          const isReady = Boolean(readyMap[pid]);
                          return (
                            <span
                              key={pid}
                              title={`${p?.name || 'Joueur'}: ${isReady ? 'Prêt' : 'En attente'}`}
                              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs shadow-sm ${
                                isReady
                                  ? 'border-green-600 bg-green-100 ring-2 ring-green-500/50'
                                  : 'border-gray-400 bg-gray-200 opacity-60'
                              }`}
                            >
                              {p?.avatar || '👤'}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
