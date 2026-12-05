// src/components/stage/MicrophoneStand.jsx
import React from 'react';

export function MicrophoneStand({ isActive = false, isSpeaking = false, volume = 0 }) {
  const pulseScale = isSpeaking ? 1 + (volume / 100) * 0.35 : 1;

  return (
    <div className="pointer-events-none relative flex flex-col items-center select-none">
      <svg
        width="110"
        height="195"
        viewBox="0 0 110 195"
        className="overflow-visible drop-shadow-[0_10px_15px_rgba(0,0,0,0.6)]"
      >
        {/* Ondas de sonido animadas alrededor de la cápsula */}
        {isSpeaking && (
          <g
            style={{
              transformOrigin: '55px 28px',
              transform: `scale(${pulseScale})`,
              transition: 'transform 75ms ease-out',
            }}
          >
            <circle
              cx="55"
              cy="28"
              r="24"
              fill="none"
              stroke="#F43F5E"
              strokeWidth="2"
              opacity="0.55"
            />
            <circle
              cx="55"
              cy="28"
              r="32"
              fill="none"
              stroke="#FB7185"
              strokeWidth="1.5"
              opacity="0.3"
            />
          </g>
        )}

        {/* Base circular pesada en el piso */}
        <ellipse cx="55" cy="188" rx="28" ry="6" fill="#0F172A" />
        <ellipse cx="55" cy="186" rx="26" ry="5" fill="#334155" />

        {/* Tubo inferior del pedestal */}
        <rect x="52.5" y="105" width="5" height="81" fill="#475569" />
        {/* Rosca de ajuste de altura */}
        <rect x="50" y="101" width="10" height="7" rx="2" fill="#94A3B8" />
        {/* Tubo superior cromado */}
        <rect x="53.5" y="48" width="3" height="53" fill="#CBD5E1" />

        {/* Pinza / Soporte del micrófono */}
        <path
          d="M44 36 C44 48, 66 48, 66 36"
          fill="none"
          stroke="#1E293B"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Cuerpo del micrófono estilo estudio / retro */}
        <rect
          x="46"
          y="10"
          width="18"
          height="32"
          rx="9"
          fill="#64748B"
          stroke="#1E293B"
          strokeWidth="2"
        />
        {/* Rejilla metálica */}
        <line x1="47" y1="18" x2="63" y2="18" stroke="#1E293B" strokeWidth="1.8" />
        <line x1="47" y1="23" x2="63" y2="23" stroke="#1E293B" strokeWidth="1.8" />
        <line x1="47" y1="28" x2="63" y2="28" stroke="#1E293B" strokeWidth="1.8" />

        {/* Anillo LED que se enciende en rojo al grabar */}
        <rect
          x="46"
          y="32"
          width="18"
          height="3.5"
          rx="1.5"
          fill={isActive ? '#EF4444' : '#334155'}
        />
      </svg>
    </div>
  );
}