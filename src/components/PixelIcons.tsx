import React, { useEffect, useRef } from 'react';

export type PixelIconName =
  | 'bag'
  | 'journal'
  | 'map'
  | 'soundOn'
  | 'soundOff'
  | 'pause'
  | 'close'
  | 'car'
  | 'check'
  | 'lock'
  | 'flask'
  | 'flame'
  | 'drop'
  | 'wind'
  | 'hammer'
  | 'key'
  | 'alert'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'spark'
  | 'hat'
  | 'shield'
  | 'coin';

export const PixelUiIcon: React.FC<{
  name: PixelIconName;
  size?: number;
  className?: string;
}> = ({ name, size = 16, className = '' }) => {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    shapeRendering: 'crispEdges' as const,
    className: `pixelated shrink-0 ${className}`,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'bag':
      return (
        <svg {...props}>
          <rect x="5" y="2" width="6" height="2" fill="#92400E" />
          <rect x="3" y="4" width="10" height="9" fill="#B45309" />
          <rect x="4" y="5" width="8" height="3" fill="#D97706" />
          <rect x="6" y="7" width="4" height="3" fill="#FBBF24" />
          <rect x="4" y="10" width="8" height="2" fill="#78350F" />
        </svg>
      );
    case 'journal':
      return (
        <svg {...props}>
          <rect x="2" y="2" width="12" height="12" fill="#78350F" />
          <rect x="3" y="3" width="4" height="10" fill="#FEF3C7" />
          <rect x="9" y="3" width="4" height="10" fill="#FDE68A" />
          <rect x="7" y="3" width="2" height="10" fill="#92400E" />
          <rect x="4" y="5" width="2" height="1" fill="#1E293B" />
          <rect x="4" y="7" width="2" height="1" fill="#1E293B" />
          <rect x="10" y="5" width="2" height="1" fill="#1E293B" />
          <rect x="10" y="8" width="2" height="1" fill="#10B981" />
        </svg>
      );
    case 'map':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="4" height="10" fill="#D97706" />
          <rect x="6" y="2" width="4" height="10" fill="#F59E0B" />
          <rect x="10" y="3" width="4" height="10" fill="#B45309" />
          <rect x="4" y="6" width="2" height="2" fill="#34D399" />
          <rect x="7" y="5" width="2" height="2" fill="#38BDF8" />
          <rect x="11" y="7" width="2" height="2" fill="#F43F5E" />
        </svg>
      );
    case 'soundOn':
      return (
        <svg {...props}>
          <rect x="2" y="6" width="3" height="4" fill="#A7F3D0" />
          <rect x="5" y="4" width="2" height="8" fill="#34D399" />
          <rect x="7" y="3" width="2" height="10" fill="#10B981" />
          <rect x="11" y="5" width="1" height="6" fill="#6EE7B7" />
          <rect x="13" y="4" width="1" height="8" fill="#34D399" />
        </svg>
      );
    case 'soundOff':
      return (
        <svg {...props}>
          <rect x="2" y="6" width="3" height="4" fill="#64748B" />
          <rect x="5" y="4" width="2" height="8" fill="#475569" />
          <rect x="10" y="5" width="2" height="2" fill="#F43F5E" />
          <rect x="12" y="7" width="2" height="2" fill="#F43F5E" />
          <rect x="10" y="9" width="2" height="2" fill="#F43F5E" />
          <rect x="12" y="5" width="2" height="2" fill="#F43F5E" />
        </svg>
      );
    case 'pause':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="4" height="10" fill="#FEF08A" />
          <rect x="9" y="3" width="4" height="10" fill="#FEF08A" />
        </svg>
      );
    case 'close':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="2" height="2" fill="#F87171" />
          <rect x="5" y="5" width="2" height="2" fill="#F87171" />
          <rect x="7" y="7" width="2" height="2" fill="#FCA5A5" />
          <rect x="9" y="5" width="2" height="2" fill="#F87171" />
          <rect x="11" y="3" width="2" height="2" fill="#F87171" />
          <rect x="5" y="9" width="2" height="2" fill="#F87171" />
          <rect x="3" y="11" width="2" height="2" fill="#F87171" />
          <rect x="9" y="9" width="2" height="2" fill="#F87171" />
          <rect x="11" y="11" width="2" height="2" fill="#F87171" />
        </svg>
      );
    case 'car':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="8" height="3" fill="#6D7A6E" />
          <rect x="2" y="7" width="12" height="4" fill="#4D5E51" />
          <rect x="5" y="5" width="5" height="2" fill="#BAE6FD" />
          <rect x="3" y="11" width="3" height="2" fill="#0F172A" />
          <rect x="10" y="11" width="3" height="2" fill="#0F172A" />
          <rect x="13" y="8" width="1" height="2" fill="#FDE047" />
        </svg>
      );
    case 'check':
      return (
        <svg {...props}>
          <rect x="2" y="8" width="2" height="2" fill="#34D399" />
          <rect x="4" y="10" width="2" height="2" fill="#34D399" />
          <rect x="6" y="8" width="2" height="2" fill="#6EE7B7" />
          <rect x="8" y="6" width="2" height="2" fill="#6EE7B7" />
          <rect x="10" y="4" width="2" height="2" fill="#A7F3D0" />
          <rect x="12" y="2" width="2" height="2" fill="#A7F3D0" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...props}>
          <rect x="5" y="2" width="6" height="2" fill="#94A3B8" />
          <rect x="5" y="4" width="2" height="3" fill="#94A3B8" />
          <rect x="9" y="4" width="2" height="3" fill="#94A3B8" />
          <rect x="3" y="7" width="10" height="7" fill="#D97706" />
          <rect x="4" y="8" width="8" height="5" fill="#F59E0B" />
          <rect x="7" y="9" width="2" height="3" fill="#1E293B" />
        </svg>
      );
    case 'flask':
      return (
        <svg {...props}>
          <rect x="6" y="1" width="4" height="4" fill="#BAE6FD" />
          <rect x="5" y="5" width="6" height="2" fill="#7DD3FC" />
          <rect x="3" y="7" width="10" height="6" fill="#38BDF8" />
          <rect x="4" y="9" width="8" height="4" fill="#0284C7" />
          <rect x="5" y="13" width="6" height="2" fill="#7DD3FC" />
        </svg>
      );
    case 'flame':
      return (
        <svg {...props}>
          <rect x="7" y="2" width="2" height="3" fill="#EF4444" />
          <rect x="5" y="5" width="6" height="4" fill="#F97316" />
          <rect x="4" y="8" width="8" height="5" fill="#F59E0B" />
          <rect x="6" y="9" width="4" height="4" fill="#FEF08A" />
        </svg>
      );
    case 'drop':
      return (
        <svg {...props}>
          <rect x="7" y="2" width="2" height="3" fill="#7DD3FC" />
          <rect x="5" y="5" width="6" height="4" fill="#38BDF8" />
          <rect x="4" y="8" width="8" height="5" fill="#0284C7" />
          <rect x="6" y="9" width="2" height="3" fill="#E0F2FE" />
        </svg>
      );
    case 'wind':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="9" height="2" fill="#A7F3D0" />
          <rect x="11" y="3" width="2" height="2" fill="#34D399" />
          <rect x="3" y="8" width="10" height="2" fill="#7DD3FC" />
          <rect x="11" y="10" width="2" height="2" fill="#38BDF8" />
          <rect x="2" y="12" width="7" height="2" fill="#6EE7B7" />
        </svg>
      );
    case 'hammer':
      return (
        <svg {...props}>
          <rect x="4" y="2" width="8" height="4" fill="#94A3B8" />
          <rect x="5" y="2" width="5" height="2" fill="#E2E8F0" />
          <rect x="7" y="6" width="2" height="8" fill="#B45309" />
        </svg>
      );
    case 'key':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="6" height="6" fill="#FBBF24" />
          <rect x="5" y="5" width="2" height="2" fill="#0B1710" />
          <rect x="9" y="5" width="5" height="2" fill="#F59E0B" />
          <rect x="12" y="7" width="2" height="3" fill="#F59E0B" />
        </svg>
      );
    case 'alert':
      return (
        <svg {...props}>
          <rect x="7" y="2" width="2" height="2" fill="#FACC15" />
          <rect x="5" y="4" width="6" height="4" fill="#EAB308" />
          <rect x="3" y="8" width="10" height="5" fill="#CA8A04" />
          <rect x="7" y="5" width="2" height="4" fill="#0B1710" />
          <rect x="7" y="10" width="2" height="2" fill="#0B1710" />
        </svg>
      );
    case 'up':
      return (
        <svg {...props}>
          <rect x="7" y="3" width="2" height="2" fill="#FFFFFF" />
          <rect x="5" y="5" width="6" height="2" fill="#FFFFFF" />
          <rect x="3" y="7" width="10" height="2" fill="#6EE7B7" />
          <rect x="7" y="9" width="2" height="4" fill="#6EE7B7" />
        </svg>
      );
    case 'down':
      return (
        <svg {...props}>
          <rect x="7" y="3" width="2" height="4" fill="#6EE7B7" />
          <rect x="3" y="7" width="10" height="2" fill="#6EE7B7" />
          <rect x="5" y="9" width="6" height="2" fill="#FFFFFF" />
          <rect x="7" y="11" width="2" height="2" fill="#FFFFFF" />
        </svg>
      );
    case 'left':
      return (
        <svg {...props}>
          <rect x="3" y="7" width="2" height="2" fill="#FFFFFF" />
          <rect x="5" y="5" width="2" height="6" fill="#FFFFFF" />
          <rect x="7" y="3" width="2" height="10" fill="#6EE7B7" />
          <rect x="9" y="7" width="4" height="2" fill="#6EE7B7" />
        </svg>
      );
    case 'right':
      return (
        <svg {...props}>
          <rect x="3" y="7" width="4" height="2" fill="#6EE7B7" />
          <rect x="7" y="3" width="2" height="10" fill="#6EE7B7" />
          <rect x="9" y="5" width="2" height="6" fill="#FFFFFF" />
          <rect x="11" y="7" width="2" height="2" fill="#FFFFFF" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...props}>
          <rect x="7" y="2" width="2" height="12" fill="#FDE047" />
          <rect x="2" y="7" width="12" height="2" fill="#FDE047" />
          <rect x="5" y="5" width="6" height="6" fill="#FEF9C3" />
        </svg>
      );
    case 'hat':
      return (
        <svg {...props}>
          <rect x="4" y="3" width="8" height="4" fill="#1E293B" />
          <rect x="4" y="6" width="8" height="1" fill="#475569" />
          <rect x="1" y="7" width="14" height="2" fill="#0F172A" />
          <rect x="3" y="10" width="4" height="3" fill="#020617" />
          <rect x="9" y="10" width="4" height="3" fill="#020617" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...props}>
          <rect x="3" y="2" width="10" height="6" fill="#38BDF8" />
          <rect x="4" y="8" width="8" height="3" fill="#0284C7" />
          <rect x="6" y="11" width="4" height="3" fill="#0369A1" />
          <rect x="5" y="4" width="6" height="4" fill="#BAE6FD" />
        </svg>
      );
    case 'coin':
      return (
        <svg {...props}>
          <rect x="4" y="2" width="8" height="12" fill="#EAB308" />
          <rect x="3" y="4" width="10" height="8" fill="#FACC15" />
          <rect x="6" y="4" width="4" height="8" fill="#FEF08A" />
          <rect x="7" y="5" width="2" height="6" fill="#B45309" />
        </svg>
      );
  }
};

export const SpriteCanvasIcon: React.FC<{
  sprite?: HTMLCanvasElement;
  fallback?: PixelIconName;
  size?: number;
}> = ({ sprite, fallback = 'flask', size = 28 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !sprite) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    const scale = Math.min((size - 2) / sprite.width, (size - 2) / sprite.height);
    const dw = Math.max(4, Math.round(sprite.width * scale));
    const dh = Math.max(4, Math.round(sprite.height * scale));
    ctx.drawImage(
      sprite,
      Math.floor((size - dw) / 2),
      Math.floor((size - dh) / 2),
      dw,
      dh,
    );
  }, [size, sprite]);

  if (!sprite) {
    return <PixelUiIcon name={fallback} size={size} />;
  }
  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="pixelated shrink-0"
    />
  );
};
