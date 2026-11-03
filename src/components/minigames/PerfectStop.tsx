import React, { useState, useEffect, useRef } from 'react';

interface PerfectStopProps {
  onFinish: (score: number) => void;
}

export const PerfectStop: React.FC<PerfectStopProps> = ({ onFinish }) => {
  const [pos, setPos] = useState(0); // 0 to 100
  const [stopped, setStopped] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const reqRef = useRef<number | null>(null);
  const dirRef = useRef<number>(1);
  const posRef = useRef<number>(0);

  useEffect(() => {
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const delta = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      posRef.current += dirRef.current * 110 * delta;
      if (posRef.current >= 100) {
        posRef.current = 100;
        dirRef.current = -1;
      } else if (posRef.current <= 0) {
        posRef.current = 0;
        dirRef.current = 1;
      }
      setPos(posRef.current);

      if (!stopped) {
        reqRef.current = requestAnimationFrame(loop);
      }
    };

    reqRef.current = requestAnimationFrame(loop);

    return () => {
      if (reqRef.current) cancelAnimationFrame(reqRef.current);
    };
  }, [stopped]);

  const handleStop = () => {
    if (stopped) return;
    setStopped(true);
    if (reqRef.current) cancelAnimationFrame(reqRef.current);

    // Target is 50. Calculate precision out of 100
    const distance = Math.abs(posRef.current - 50);
    const precision = Math.max(0, Math.round(100 - distance * 2.5));
    setScore(precision);

    setTimeout(() => {
      onFinish(precision);
    }, 1200);
  };

  return (
    <div className="flex flex-col items-center justify-between h-full p-4 select-none">
      <div className="text-center">
        <h3 className="text-xl font-black text-[#FFB300]">PERFECT STOP</h3>
        <p className="text-gray-400 text-xs uppercase tracking-wider font-semibold">
          Arrête le curseur pile sur le glyphe doré !
        </p>
      </div>

      <div className="w-full max-w-xs my-auto">
        <div className="relative w-full h-12 bg-[#0E1510] border-2 border-[#D97706]/70 rounded-xl overflow-hidden shadow-inner">
          {/* Target Zone */}
          <div className="absolute left-[42%] w-[16%] h-full bg-[#FFB300]/25 border-x-2 border-[#FFB300] flex items-center justify-center">
            <span className="text-xs font-black text-[#FFB300]">🎯</span>
          </div>

          {/* Moving Indicator */}
          <div
            className="absolute top-0 bottom-0 w-2.5 bg-[#8B1818] border border-white rounded-full transition-none shadow-md"
            style={{ left: `calc(${pos}% - 5px)` }}
          />
        </div>

        {score !== null && (
          <div className="mt-6 text-center animate-bounce">
            <span className="text-3xl font-black text-[#FFB300]">{score}% Précision !</span>
          </div>
        )}
      </div>

      <button
        onClick={handleStop}
        disabled={stopped}
        className="w-full max-w-xs py-4 text-2xl font-black uppercase rounded-2xl bg-gradient-to-r from-[#D97706] via-[#FFB300] to-[#D97706] text-black border border-[#FFE082]/60 shadow-[0_6px_20px_rgba(0,0,0,0.85)] active:scale-95 transition-transform disabled:opacity-50"
      >
        STOP !
      </button>
    </div>
  );
};
