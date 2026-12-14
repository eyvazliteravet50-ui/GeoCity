import React, { useMemo } from 'react';

interface ConfettiBurstProps {
  active: boolean;
  animationsEnabled: boolean;
}

const COLORS = ['#f59e0b', '#0ea5e9', '#10b981', '#f43f5e', '#8b5cf6', '#facc15'];

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ active, animationsEnabled }) => {
  const pieces = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        id: i,
        left: `${(i * 3.1 + (i % 5) * 4) % 96 + 2}%`,
        color: COLORS[i % COLORS.length],
        delay: `${(i % 9) * 0.08}s`,
        duration: `${1.4 + (i % 5) * 0.25}s`,
        size: 8 + (i % 4) * 3,
        isStar: i % 3 === 0,
      })),
    []
  );

  if (!active || !animationsEnabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            top: '-24px',
            left: p.left,
            width: p.size,
            height: p.isStar ? p.size : p.size * 0.65,
            backgroundColor: p.isStar ? 'transparent' : p.color,
            borderRadius: p.isStar ? '0' : '2px',
            animation: `confettiFall ${p.duration} ease-in ${p.delay} forwards`,
          }}
        >
          {p.isStar && (
            <svg viewBox="0 0 24 24" className="w-full h-full" fill={p.color}>
              <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
};
