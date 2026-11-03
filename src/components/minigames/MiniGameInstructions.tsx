import React from 'react';
import { MiniGameType } from '../../types/game';
import { MINI_GAME_GUIDES } from '../../game/miniGameGuides';

export const MiniGameInstructions: React.FC<{ type: MiniGameType }> = ({ type }) => {
  const guide = MINI_GAME_GUIDES[type];
  return (
    <section className="space-y-4 text-left" aria-label="Comment jouer">
      <div className="rounded-2xl border border-amber-400/50 bg-[#2A2312] p-4">
        <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-wider text-amber-300">
          <span>Votre objectif</span>
          <span className="text-right text-amber-100/80">{guide.duration}</span>
        </div>
        <p className="mt-2 text-base sm:text-lg font-extrabold leading-snug text-white">{guide.goal}</p>
      </div>
      <ol className="space-y-3" aria-label="Les étapes pour jouer">
        {guide.steps.map((step, index) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#6FA37F]/60 bg-[#213527] text-sm font-black text-[#B2DEC0]" aria-hidden="true">{index + 1}</span>
            <p className="pt-0.5 text-sm leading-relaxed text-gray-100">{step}</p>
          </li>
        ))}
      </ol>
      <div className="rounded-xl bg-white/5 border border-white/10 p-3">
        <p className="text-[10px] font-black uppercase tracking-wider text-[#B2DEC0]">Par exemple</p>
        <p className="mt-1 text-sm leading-relaxed text-gray-200">{guide.example}</p>
      </div>
      <div className="border-l-2 border-amber-400 pl-3">
        <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">À retenir</p>
        <p className="mt-1 text-sm leading-relaxed text-gray-200">{guide.warning}</p>
      </div>
    </section>
  );
};
