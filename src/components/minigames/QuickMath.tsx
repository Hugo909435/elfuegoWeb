import React, { useState, useEffect } from 'react';

interface QuickMathProps {
  onFinish: (score: number) => void;
}

interface Question {
  text: string;
  options: number[];
  answer: number;
}

function generateQuestion(): Question {
  const ops = ['+', '-', '*'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = 0;
  let b = 0;
  let ans = 0;

  if (op === '+') {
    a = Math.floor(Math.random() * 30) + 5;
    b = Math.floor(Math.random() * 30) + 5;
    ans = a + b;
  } else if (op === '-') {
    a = Math.floor(Math.random() * 40) + 10;
    b = Math.floor(Math.random() * a) + 1;
    ans = a - b;
  } else {
    a = Math.floor(Math.random() * 9) + 2;
    b = Math.floor(Math.random() * 9) + 2;
    ans = a * b;
  }

  const optionsSet = new Set<number>([ans]);
  while (optionsSet.size < 4) {
    const delta = (Math.floor(Math.random() * 7) + 1) * (Math.random() > 0.5 ? 1 : -1);
    const fake = ans + delta;
    if (fake >= 0) optionsSet.add(fake);
  }

  return {
    text: `${a} ${op === '*' ? '×' : op} ${b}`,
    options: Array.from(optionsSet).sort(() => Math.random() - 0.5),
    answer: ans,
  };
}

export const QuickMath: React.FC<QuickMathProps> = ({ onFinish }) => {
  const [timeLeft, setTimeLeft] = useState(10);
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState<Question>(generateQuestion);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  useEffect(() => {
    if (timeLeft <= 0) {
      onFinish(score);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, score, onFinish]);

  const handleSelect = (val: number) => {
    if (timeLeft <= 0) return;
    if (val === question.answer) {
      setScore((s) => s + 1);
      setFeedback('correct');
      setTimeout(() => {
        setFeedback(null);
        setQuestion(generateQuestion());
      }, 150);
    } else {
      setFeedback('wrong');
      setTimeout(() => {
        setFeedback(null);
        setQuestion(generateQuestion());
      }, 250);
    }
  };

  return (
    <div className="flex flex-col items-center justify-between h-full p-4 select-none">
      <div className="w-full flex justify-between items-center text-sm font-bold">
        <span className="text-[#FFB300] text-lg font-black">Score: {score}</span>
        <span className={`text-xl font-black ${timeLeft <= 3 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
          ⏱️ {timeLeft}s
        </span>
      </div>

      <div className="my-auto text-center">
        <div className="text-gray-400 text-xs mb-2 uppercase tracking-widest font-semibold">
          Épreuve de Calcul Solaire
        </div>
        <div
          className={`text-5xl font-black tracking-wider transition-all duration-150 ${
            feedback === 'correct'
              ? 'text-[#22C55E] scale-110'
              : feedback === 'wrong'
              ? 'text-red-500 scale-90'
              : 'text-white'
          }`}
        >
          {question.text} = ?
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-xs mb-2">
        {question.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleSelect(opt)}
            className="py-4 text-2xl font-black bg-[#0C120E] border-2 border-[#D97706]/70 hover:border-[#FFB300] active:scale-95 active:bg-[#FFB300] active:text-black text-[#FFB300] rounded-xl shadow-lg transition-transform"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};
