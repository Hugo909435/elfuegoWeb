import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { FRAGMENTS } from '../game/boardData';
import { GameEngine } from '../game/engine';
import { Player, PlayerRanking } from '../types/game';

interface VictoryModalProps {
  winner: Player;
  players: Player[];
  rankings?: PlayerRanking[];
  onRestart: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  winner,
  players,
  rankings,
  onRestart,
}) => {
  useEffect(() => {
    confetti({
      particleCount: 150,
      spread: 85,
      origin: { y: 0.55 },
    });
  }, []);

  const computedRankings = rankings || GameEngine.computeRankings(players);

  const getRankBadge = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 select-none">
      <div className="w-full max-w-md epic-container rounded-3xl p-6 text-center flex flex-col items-center text-white">
        <span className="text-6xl animate-bounce mb-2">🏆</span>
        <h2 className="text-2xl font-black text-[#FFD700] uppercase tracking-wider epic-title-shadow">
          VICTOIRE AU SANCTUAIRE !
        </h2>
        <div className="text-base font-extrabold text-white mt-1">
          <span style={{ color: winner.color }}>
            {winner.avatar} {winner.name}
          </span>{' '}
          a réuni les 4 Fragments Élémentaires et triomphe des Toros enflammés !
        </div>

        {/* Classement complet (Formule mobile : Fragments > Pièces > Position) */}
        <div className="w-full bg-black/60 border-2 border-[#FFD700]/60 rounded-2xl p-3.5 my-5 space-y-2.5 text-left max-h-[45vh] overflow-y-auto">
          <span className="text-[11px] text-[#FFD700] uppercase font-black tracking-wider block">
            📊 Classement Final de la Partie
          </span>

          {computedRankings.map((r) => (
            <div
              key={r.playerId}
              className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold ${
                r.rank === 1
                  ? 'bg-[#FFD700]/20 border-[#FFD700] text-white'
                  : 'bg-[#1A1A1A] border-white/10 text-gray-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-lg">{getRankBadge(r.rank)}</span>
                <span className="text-base">{r.avatar}</span>
                <div className="min-w-0">
                  <div
                    className="font-extrabold truncate"
                    style={{ color: r.color }}
                  >
                    {r.name}
                  </div>
                  <div className="text-[10px] text-gray-400">
                    📍 Case {r.position}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded bg-black/50 border border-white/15">
                  {r.fragmentIds.length > 0
                    ? r.fragmentIds.map((id) => FRAGMENTS[id]?.emoji).join('')
                    : '0 💎'}{' '}
                  ({r.fragments}/4)
                </span>
                <span className="text-[#FFD700] font-black">🪙 {r.coins}</span>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="w-full py-3.5 rounded-2xl bg-linear-to-r from-[#5FA573] via-[#4A8B5E] to-[#D2691E] border-2 border-[#FFD700] text-white font-black uppercase text-sm tracking-wider shadow-xl active:scale-95 transition-transform"
        >
          🔄 RETOUR AU MENU PRINCIPAL
        </button>
      </div>
    </div>
  );
};
