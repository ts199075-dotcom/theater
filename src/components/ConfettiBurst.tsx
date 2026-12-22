import { useMemo, type CSSProperties } from 'react';

interface ConfettiBurstProps {
  burstKey: number;
}

const COLORS = ['#d9a441', '#e0535b', '#36b37e', '#faf5eb', '#6aa6e3', '#f5c85b'];

export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  const pieces = useMemo(() => {
    if (burstKey === 0) return [];
    return Array.from({ length: 42 }, (_, i) => ({
      id: `${burstKey}-${i}`,
      left: (i * 19 + (burstKey * 7) % 13) % 100,
      color: COLORS[i % COLORS.length],
      delay: (i % 9) * 0.08,
      dur: 2.3 + (i % 5) * 0.32,
      drift: ((i % 2 === 0 ? 1 : -1) * (25 + (i % 7) * 14)),
      width: 7 + (i % 4) * 3,
      height: 11 + (i % 3) * 4,
    }));
  }, [burstKey]);

  if (burstKey === 0 || pieces.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="anim-confetti absolute -top-6 rounded-sm"
          style={
            {
              left: `${p.left}%`,
              width: `${p.width}px`,
              height: `${p.height}px`,
              backgroundColor: p.color,
              animationDelay: `${p.delay}s`,
              '--dur': `${p.dur}s`,
              '--drift': `${p.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
