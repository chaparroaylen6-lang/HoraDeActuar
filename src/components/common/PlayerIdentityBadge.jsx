// src/components/common/PlayerIdentityBadge.jsx
import React from 'react';
import { resolveEquippedCosmetics } from '../../utils/economyStore';
import '../../styles/shopAndCosmetics.css';

export function PlayerIdentityBadge({
  name = 'Jugador',
  avatar = null,
  equippedIds = {},
  size = 'md', // 'sm' | 'md' | 'lg'
  showPet = true,
}) {
  const { nameStyle, pet, hat, outfit, effect } =
    resolveEquippedCosmetics(equippedIds);

  const initials = (name || 'J').slice(0, 2).toUpperCase();
  const dimClass =
    size === 'sm'
      ? 'h-10 w-10 text-xs'
      : size === 'lg'
      ? 'h-20 w-20 text-xl'
      : 'h-14 w-14 text-base';

  const nameGlowClass = nameStyle?.previewStyle
    ? `hda-name-${nameStyle.previewStyle}`
    : 'text-white';

  return (
    <div className="inline-flex items-center gap-2.5">
      {/* Avatar + Accesorio + Traje */}
      <div className="relative inline-flex items-center justify-center">
        {hat?.overlayEmoji && (
          <span
            className="pointer-events-none absolute -top-3.5 z-10 text-xl drop-shadow"
            title={hat.name}
          >
            {hat.overlayEmoji}
          </span>
        )}

        <div
          className={`${dimClass} overflow-hidden rounded-full border-2 border-white/85 shadow-md flex items-center justify-center`}
          style={{
            background:
              avatar && typeof avatar === 'object'
                ? avatar.bgColor || avatar.backgroundColor || '#6BBBF6'
                : 'linear-gradient(135deg, #BC4AC6, #6BBBF6)',
          }}
        >
          {typeof avatar === 'string' && avatar.trim() ? (
            <img src={avatar} alt={name} className="h-full w-full object-cover" />
          ) : avatar && typeof avatar === 'object' ? (
            <svg viewBox="0 0 80 80" className="h-full w-full">
              <circle
                cx="40"
                cy="34"
                r="21"
                fill={avatar.hairColor || '#2B1B4D'}
              />
              <path
                d="M16 78 C16 58, 64 58, 64 78 Z"
                fill={avatar.shirtColor || avatar.topColor || '#BC4AC6'}
              />
              <circle
                cx="40"
                cy="37"
                r="16"
                fill={avatar.skinColor || avatar.skin || '#F8C8A0'}
              />
              <path
                d="M24 33 C26 19, 54 19, 56 33 C50 26, 30 26, 24 33 Z"
                fill={avatar.hairColor || '#2B1B4D'}
              />
              <circle cx="34" cy="37" r="2.3" fill="#150C34" />
              <circle cx="46" cy="37" r="2.3" fill="#150C34" />
              <path
                d="M35 43 Q40 48 45 43"
                stroke="#150C34"
                strokeWidth="2.3"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <span className="font-black text-white">{initials}</span>
          )}
        </div>

        {(outfit?.badgeEmoji || effect?.icon) && (
          <span
            className="pointer-events-none absolute -bottom-1 -right-1 rounded-full bg-[#150C34] px-1 text-xs shadow"
            title={outfit?.name || effect?.name}
          >
            {outfit?.badgeEmoji || effect?.icon}
          </span>
        )}
      </div>

      {/* Mascota animada */}
      {showPet && pet && (
        <div
          className={`hda-pet-companion hda-pet-${pet.petType || 'kitty'}`}
          title={`${pet.name} (Mascota)`}
        >
          <span>{pet.icon}</span>
        </div>
      )}

      {/* Nombre con brillo equipado */}
      <span className={`hda-shiny-name ${nameGlowClass}`}>
        {nameStyle?.icon && <span>{nameStyle.icon}</span>}
        <span>{name}</span>
      </span>
    </div>
  );
}