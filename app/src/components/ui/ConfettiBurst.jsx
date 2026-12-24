import { useMemo } from 'react';

const COLORS = ['#10B981', '#34D399', '#C9A227', '#E2C163', '#638BB5', '#0F2A4A', '#F5EBC7'];

/**
 * Confettis légers (30 pièces, ~1,6 s) affichés à la confirmation d'un achat.
 * À monter conditionnellement avec une `key` unique pour relancer l'animation :
 *   {confettiKey > 0 && <ConfettiBurst key={confettiKey} />}
 * À placer dans un conteneur parent en position relative.
 */
export function ConfettiBurst({ pieces = 30 }) {
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, index) => {
        const angle = (Math.PI * 2 * index) / pieces + (Math.random() - 0.5) * 0.7;
        const distance = 90 + Math.random() * 190;
        return {
          id: index,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance * 0.8 + 70,
          rotation: 220 + Math.random() * 560,
          delay: Math.round(Math.random() * 140),
          duration: 1200 + Math.round(Math.random() * 650),
          color: COLORS[index % COLORS.length],
          shape: index % 3,
        };
      }),
    [pieces],
  );

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {items.map((piece) => (
        <span
          key={piece.id}
          className="absolute left-1/2 top-1/3 block animate-confetti-fall"
          style={{
            '--confetti-x': `${piece.x}px`,
            '--confetti-y': `${piece.y}px`,
            '--confetti-r': `${piece.rotation}deg`,
            '--confetti-duration': `${piece.duration}ms`,
            animationDelay: `${piece.delay}ms`,
            width: piece.shape === 0 ? '8px' : piece.shape === 1 ? '6px' : '11px',
            height: piece.shape === 0 ? '8px' : piece.shape === 1 ? '12px' : '4px',
            backgroundColor: piece.color,
            borderRadius: piece.shape === 0 ? '9999px' : '2px',
          }}
        />
      ))}
    </div>
  );
}

export default ConfettiBurst;
