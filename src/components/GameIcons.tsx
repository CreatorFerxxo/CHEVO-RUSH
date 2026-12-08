import { useId } from 'react';
import type { SkinId } from '../game/types';

export function ChevoRushLogoSvg({ className = '' }: { className?: string }) {
  const filterId = `chevoShadow-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 420 118" className={className} role="img" aria-label="CHEVO RUSH">
      <defs>
        <filter id={filterId} x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.85" />
        </filter>
      </defs>
      <g filter={`url(#${filterId})`}>
        <path
          d="M22 18 L398 18 L384 96 L210 112 L36 96 Z"
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="4"
        />
        <path d="M34 28 L386 28 L375 88 L210 101 L45 88 Z" fill="#1e3a8a" />
      </g>
      <g transform="translate(172, 6)">
        <rect x="0" y="0" width="32" height="16" rx="3" fill="#0f172a" stroke="#f8fafc" strokeWidth="2.5" />
        <rect x="44" y="0" width="32" height="16" rx="3" fill="#0f172a" stroke="#f8fafc" strokeWidth="2.5" />
        <rect x="32" y="6" width="12" height="3.5" fill="#f8fafc" />
      </g>
      <text
        x="210"
        y="74"
        textAnchor="middle"
        fill="#facc15"
        stroke="#0f172a"
        strokeWidth="6"
        paintOrder="stroke fill"
        fontFamily="Bricolage Grotesque, sans-serif"
        fontWeight="800"
        fontSize="48"
        letterSpacing="2"
      >
        CHEVO RUSH
      </text>
    </svg>
  );
}

export function ChuchacoinSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
      <circle cx="12" cy="12" r="7.2" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" />
      <text
        x="12"
        y="16"
        textAnchor="middle"
        fill="#78350f"
        fontFamily="sans-serif"
        fontWeight="900"
        fontSize="11"
      >
        C
      </text>
    </svg>
  );
}

export function ChargySvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="17" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
      <path d="M9 2v2M15 2v2" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 7.5l-3.5 5.5h3l-1 4.5 3.5-5.5h-3l1-4.5z" fill="#38bdf8" />
    </svg>
  );
}

export function ExamenSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="1.5" fill="#fffdf7" stroke="#0f172a" strokeWidth="1.8" />
      <rect x="4" y="3" width="16" height="4.5" fill="#dc2626" />
      <path d="M7.5 11.5h9M7.5 14.5h9M7.5 17.5h5" stroke="#64748b" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16.5" cy="17" r="2.2" fill="#facc15" stroke="#b45309" strokeWidth="1" />
    </svg>
  );
}

export function ElFenixSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M2 10.5 C4.5 7, 7.5 7.5, 9 10 L9 14 C6.5 14.5, 4 13, 2 10.5 Z"
        fill="#ef4444"
        stroke="#fb923c"
        strokeWidth="1"
      />
      <path
        d="M22 10.5 C19.5 7, 16.5 7.5, 15 10 L15 14 C17.5 14.5, 20 13, 22 10.5 Z"
        fill="#ef4444"
        stroke="#fb923c"
        strokeWidth="1"
      />
      <path
        d="M12 3 L14.5 7.5 L17.5 11.5 L15 18.5 L12 21 L9 18.5 L6.5 11.5 L9.5 7.5 Z"
        fill="#f97316"
        stroke="#fef08a"
        strokeWidth="1.3"
      />
      <path d="M12 6.5 L14.2 11.5 L12 16.5 L9.8 11.5 Z" fill="#facc15" />
    </svg>
  );
}

export const El100Svg = ElFenixSvg;

export function MagnetSvg({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M6 4v7.5a6 6 0 0 0 12 0V4"
        fill="none"
        stroke="#ef4444"
        strokeWidth="4.4"
        strokeLinecap="butt"
      />
      <path
        d="M6 4v7.5a6 6 0 0 0 12 0V4"
        fill="none"
        stroke="#fca5a5"
        strokeWidth="1.2"
        strokeLinecap="butt"
        opacity="0.65"
      />
      <rect x="3.8" y="3" width="4.4" height="3.2" rx="0.8" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />
      <rect x="15.8" y="3" width="4.4" height="3.2" rx="0.8" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1" />
    </svg>
  );
}

export function SkinPortraitSvg({ skinId, className = 'w-16 h-16' }: { skinId: SkinId; className?: string }) {
  if (skinId === 'cementito_default') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <rect x="2" y="2" width="76" height="76" rx="14" fill="#1e293b" stroke="#2563eb" strokeWidth="2" />
        <rect x="20" y="20" width="40" height="48" rx="6" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
        <rect x="20" y="26" width="40" height="10" fill="#1d4ed8" />
        <rect x="20" y="54" width="40" height="9" fill="#dc2626" />
        <path d="M22 20 C22 10 58 10 58 20 Z" fill="#dc2626" />
        <rect x="46" y="16" width="16" height="4" rx="2" fill="#b91c1c" />
        <circle cx="33" cy="43" r="3.5" fill="#0f172a" />
        <circle cx="47" cy="43" r="3.5" fill="#0f172a" />
        <path d="M34 49 Q40 53 46 49" stroke="#0f172a" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (skinId === 'ratita_default') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <rect x="2" y="2" width="76" height="76" rx="14" fill="#1e293b" stroke="#b45309" strokeWidth="2" />
        <ellipse cx="40" cy="56" rx="22" ry="18" fill="#a97843" stroke="#785026" strokeWidth="2" />
        <circle cx="30" cy="54" r="2.2" fill="#785026" />
        <circle cx="50" cy="60" r="2.5" fill="#785026" />
        <circle cx="24" cy="24" r="9" fill="#94a3b8" />
        <circle cx="24" cy="24" r="5" fill="#f4a8b8" />
        <circle cx="56" cy="24" r="9" fill="#94a3b8" />
        <circle cx="56" cy="24" r="5" fill="#f4a8b8" />
        <ellipse cx="40" cy="34" rx="15" ry="12" fill="#94a3b8" />
        <circle cx="34" cy="32" r="2.8" fill="#0f172a" />
        <circle cx="46" cy="32" r="2.8" fill="#0f172a" />
        <circle cx="40" cy="38" r="3.5" fill="#f472b6" />
      </svg>
    );
  }

  const isGold = skinId === 'chevo_dorado';
  const skinColor = isGold ? '#fde047' : '#d6a07b';
  const hairColor = isGold ? '#b45309' : '#1c1917';
  const glassStroke = isGold ? '#facc15' : '#0f172a';
  const jacket =
    skinId === 'chevo_clasico'
      ? '#1a2c49'
      : skinId === 'chevo_paleta'
        ? '#4b2c1d'
        : skinId === 'chevo_loteria'
          ? '#0f766e'
          : skinId === 'chevo_mazapan'
            ? '#ead4ae'
            : skinId === 'chevo_papa'
              ? '#b6864c'
              : '#facc15';

  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="76"
        height="76"
        rx="14"
        fill={isGold ? '#422006' : '#1e293b'}
        stroke={isGold ? '#facc15' : '#334155'}
        strokeWidth="2"
      />
      <path d="M14 76 C14 54 66 54 66 76 Z" fill={skinId === 'chevo_paleta' ? '#f1f5f9' : jacket} />
      <path d="M22 76 C22 55 58 55 58 76 Z" fill={jacket} />
      {skinId === 'chevo_paleta' && (
        <>
          <circle cx="32" cy="62" r="5" fill="#1d4ed8" />
          <circle cx="48" cy="62" r="5" fill="#1d4ed8" />
          <ellipse cx="40" cy="73" rx="9" ry="5.5" fill="#dc2626" />
        </>
      )}
      {skinId === 'chevo_clasico' && (
        <>
          <polygon points="34,56 46,56 40,73" fill="#dbe4ee" />
          <polygon points="31,56 49,56 40,74" fill="none" stroke="#1b325f" strokeWidth="3" />
        </>
      )}
      {skinId === 'chevo_mazapan' && <rect x="24" y="61" width="32" height="8" fill="#dc2626" />}
      {skinId === 'chevo_loteria' && (
        <rect x="33" y="57" width="14" height="16" fill="#fef3c7" stroke="#dc2626" strokeWidth="2" />
      )}
      {skinId === 'chevo_papa' && (
        <>
          <circle cx="31" cy="65" r="2.4" fill="#785026" />
          <circle cx="48" cy="68" r="2.4" fill="#785026" />
        </>
      )}
      <circle cx="40" cy="34" r="16" fill={skinColor} />
      <path d="M24 31 C24 18 56 18 56 31 C52 24 28 24 24 31 Z" fill={hairColor} />
      <rect
        x="25.5"
        y="29"
        width="12.5"
        height="9"
        rx="1.5"
        fill={isGold ? '#fef08a' : '#1e293b'}
        fillOpacity="0.4"
        stroke={glassStroke}
        strokeWidth="2.4"
      />
      <rect
        x="42"
        y="29"
        width="12.5"
        height="9"
        rx="1.5"
        fill={isGold ? '#fef08a' : '#1e293b'}
        fillOpacity="0.4"
        stroke={glassStroke}
        strokeWidth="2.4"
      />
      <line x1="38" y1="33" x2="42" y2="33" stroke={glassStroke} strokeWidth="2.4" />
      <path
        d="M35 42 Q40 46 45 42"
        stroke={isGold ? '#854d0e' : '#7c2d12'}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TrophyGoldSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path
        d="M9 9 H4.5 C4.5 16.5 7.5 19.5 11.5 19.5"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M27 9 H31.5 C31.5 16.5 28.5 19.5 24.5 19.5"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M9 5.5 H27 V14 C27 20 23 23.5 18 23.5 C13 23.5 9 20 9 14 Z"
        fill="#fbbf24"
        stroke="#92400e"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12.5 8 H16 V17.5 C14 16.5 12.5 14 12.5 11 Z" fill="#fef08a" opacity="0.85" />
      <rect x="16" y="23.5" width="4" height="4.5" fill="#d97706" stroke="#92400e" strokeWidth="1.4" />
      <path
        d="M11 28 H25 L26.5 32 H9.5 Z"
        fill="#f59e0b"
        stroke="#78350f"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <rect x="12.5" y="29" width="11" height="1.4" rx="0.7" fill="#fef08a" opacity="0.8" />
    </svg>
  );
}

export function StampStarSvg({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <g transform="rotate(-7 20 20)">
        <rect
          x="5"
          y="5"
          width="30"
          height="30"
          rx="3"
          fill="#fef3c7"
          stroke="#78350f"
          strokeWidth="2"
          strokeDasharray="3 2.2"
        />
        <rect x="7" y="7" width="26" height="26" rx="2" fill="#fffbeb" />
        <rect
          x="9.5"
          y="9.5"
          width="21"
          height="21"
          rx="2"
          fill="#0f294a"
          stroke="#b91c1c"
          strokeWidth="1.6"
        />
        <polygon
          points="20,12 22.4,17.1 28,17.8 23.9,21.7 25,27.2 20,24.5 15,27.2 16.1,21.7 12,17.8 17.6,17.1"
          fill="#ef4444"
          stroke="#fca5a5"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function GearIconSvg({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path
        d="M15.4 3.5 H20.6 L21.4 7.1 C22.5 7.4 23.5 7.9 24.4 8.5 L27.6 6.7 L31.3 10.4 L29.5 13.6 C30.1 14.5 30.6 15.5 30.9 16.6 L34.5 17.4 V22.6 L30.9 23.4 C30.6 24.5 30.1 25.5 29.5 26.4 L31.3 29.6 L27.6 33.3 L24.4 31.5 C23.5 32.1 22.5 32.6 21.4 32.9 L20.6 36.5 H15.4 L14.6 32.9 C13.5 32.6 12.5 32.1 11.6 31.5 L8.4 33.3 L4.7 29.6 L6.5 26.4 C5.9 25.5 5.4 24.5 5.1 23.4 L1.5 22.6 V17.4 L5.1 16.6 C5.4 15.5 5.9 14.5 6.5 13.6 L4.7 10.4 L8.4 6.7 L11.6 8.5 C12.5 7.9 13.5 7.4 14.6 7.1 Z"
        transform="translate(0 -2)"
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="18" r="5.5" fill="#1d4ed8" stroke="#0f172a" strokeWidth="2" />
    </svg>
  );
}

export function ClipboardChecksSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 42 42" className={className} aria-hidden="true">
      <rect
        x="8"
        y="6"
        width="26"
        height="31"
        rx="4"
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="2.2"
      />
      <rect
        x="14"
        y="3.5"
        width="14"
        height="6"
        rx="2.5"
        fill="#7dd3fc"
        stroke="#0f172a"
        strokeWidth="2"
      />
      <path
        d="M12.5 15 L14.8 17.3 L18.8 13.2"
        fill="none"
        stroke="#0284c7"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21.5 15.5 H29.5" stroke="#1e40af" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M12.5 22 L14.8 24.3 L18.8 20.2"
        fill="none"
        stroke="#0284c7"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21.5 22.5 H29.5" stroke="#1e40af" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M12.5 29 L14.8 31.3 L18.8 27.2"
        fill="none"
        stroke="#0284c7"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21.5 29.5 H29.5" stroke="#1e40af" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function BricksStackSvg({ className = 'w-11 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden="true">
      {/* Bottom row (3 bricks) */}
      <g stroke="#451a03" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="4" y="25" width="12.5" height="9" rx="1.2" fill="#ea580c" />
        <polygon points="4,25 7.5,22 20,22 16.5,25" fill="#fb923c" />
        <rect x="17.5" y="25" width="12.5" height="9" rx="1.2" fill="#dc2626" />
        <polygon points="17.5,25 21,22 33.5,22 30,25" fill="#f87171" />
        <rect x="31" y="25" width="12.5" height="9" rx="1.2" fill="#ea580c" />
        <polygon points="31,25 34.5,22 47,22 43.5,25" fill="#fb923c" />
        {/* Middle row (2 bricks) */}
        <rect x="11" y="16" width="12.5" height="9" rx="1.2" fill="#f97316" />
        <polygon points="11,16 14.5,13 27,13 23.5,16" fill="#fdba74" />
        <rect x="24.5" y="16" width="12.5" height="9" rx="1.2" fill="#ea580c" />
        <polygon points="24.5,16 28,13 40.5,13 37,16" fill="#fb923c" />
        {/* Top brick */}
        <rect x="17.8" y="7" width="12.5" height="9" rx="1.2" fill="#f97316" />
        <polygon points="17.8,7 21.3,4 33.8,4 30.3,7" fill="#fed7aa" />
      </g>
    </svg>
  );
}

export function PlayTriangleSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path
        d="M10 6.5 C10 5 11.6 4.2 12.9 5 L29.2 15.8 C30.4 16.6 30.4 18.4 29.2 19.2 L12.9 30 C11.6 30.8 10 30 10 28.5 Z"
        fill="#facc15"
        stroke="#0f172a"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

