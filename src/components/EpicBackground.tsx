import React, { useMemo } from 'react';

export const EpicBackground: React.FC = () => {
  const particles = useMemo(() => {
    return Array.from({ length: 24 }).map((_, i) => ({
      id: i,
      left: `${(i * 37 + 13) % 96 + 2}%`,
      top: `${(i * 53 + 7) % 94 + 3}%`,
      size: (i % 2) + 2,
      delay: `${((i * 7) % 30) / 10}s`,
      duration: `${3.5 + ((i * 5) % 25) / 10}s`,
      color: i % 2 === 0 ? '#C5A059' : '#8A7346',
    }));
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      style={{
        background: 'radial-gradient(circle at 50% 50%, #1F1D1A 0%, #100F0D 100%)',
      }}
    >
      {/* Nuance chaude très subtile sans effet fluo */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 20% 30%, rgba(56, 99, 69, 0.18) 0%, transparent 60%), radial-gradient(circle at 80% 70%, rgba(122, 59, 14, 0.18) 0%, transparent 60%)',
        }}
      />

      {/* Grains de poussière dorée mats (sans halo lumineux) */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full animate-twinkle"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
};
