import React, { useState, useEffect } from 'react';

interface MemoryRitualProps {
  onFinish: (score: number) => void;
}

const ELEMENTS = [
  { id: 0, name: 'Soleil Inca', emoji: '☀️', color: 'bg-[#8B1818] border-[#FFB300]' },
  { id: 1, name: 'Jungle Vierge', emoji: '🌿', color: 'bg-[#0E3E24] border-[#16A34A]' },
  { id: 2, name: 'Pierre d\'Obsidienne', emoji: '🪨', color: 'bg-[#101712] border-[#374151]' },
  { id: 3, name: 'Disque d\'Or', emoji: '✨', color: 'bg-[#B45309] border-[#FFCA28]' },
];

export const MemoryRitual: React.FC<MemoryRitualProps> = ({ onFinish }) => {
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerInput, setPlayerInput] = useState<number[]>([]);
  const [activeElement, setActiveElement] = useState<number | null>(null);
  const [isShowing, setIsShowing] = useState(true);
  const [round, setRound] = useState(1);
  const [message, setMessage] = useState('Mémorise la séquence...');

  // Start new round
  useEffect(() => {
    const nextSeq: number[] = [];
    for (let i = 0; i < round + 2; i++) {
      nextSeq.push(Math.floor(Math.random() * 4));
    }
    setSequence(nextSeq);
    setPlayerInput([]);
    setIsShowing(true);
    setMessage('Observe bien !');

    let idx = 0;
    const interval = setInterval(() => {
      if (idx < nextSeq.length) {
        setActiveElement(nextSeq[idx]);
        setTimeout(() => setActiveElement(null), 400);
        idx++;
      } else {
        clearInterval(interval);
        setIsShowing(false);
        setMessage('À ton tour !');
      }
    }, 700);

    return () => clearInterval(interval);
  }, [round]);

  const handleTap = (id: number) => {
    if (isShowing) return;
    setActiveElement(id);
    setTimeout(() => setActiveElement(null), 200);

    const nextInput = [...playerInput, id];
    setPlayerInput(nextInput);

    // Check correctness
    const currentIdx = nextInput.length - 1;
    if (nextInput[currentIdx] !== sequence[currentIdx]) {
      setMessage('Erreur !');
      setTimeout(() => {
        onFinish(Math.max(1, (round - 1) * 3));
      }, 500);
      return;
    }

    if (nextInput.length === sequence.length) {
      if (round >= 3) {
        setMessage('Rituel Accompli !');
        setTimeout(() => {
          onFinish(10);
        }, 500);
      } else {
        setMessage('Parfait ! Round suivant...');
        setTimeout(() => {
          setRound((r) => r + 1);
        }, 600);
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-between h-full p-4 select-none">
      <div className="text-center">
        <h3 className="text-xl font-black text-[#FFB300]">🌋 RITUEL DU SOLEIL</h3>
        <p className="text-gray-300 text-sm font-bold mt-1">{message}</p>
        <span className="text-xs text-[#FFB300] uppercase tracking-wider font-bold">Épreuve {round}/3</span>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-xs my-auto">
        {ELEMENTS.map((elem) => {
          const isLit = activeElement === elem.id;
          return (
            <button
              key={elem.id}
              onClick={() => handleTap(elem.id)}
              disabled={isShowing}
              className={`h-28 rounded-2xl flex flex-col items-center justify-center border-2 transition-all duration-150 ${
                elem.color
              } ${isLit ? 'scale-105 brightness-125 border-white ring-2 ring-[#FFB300] shadow-xl' : 'opacity-80 active:scale-95'}`}
            >
              <span className="text-4xl">{elem.emoji}</span>
              <span className="text-xs font-black uppercase text-white mt-1">{elem.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
