// src/components/common/PlayerIdentityBadge.jsx
import React from 'react';
import { resolveEquippedCosmetics } from '../../utils/economyStore';
import '../../styles/shopAndCosmetics.css';

/**
 * Renderiza el avatar del jugador vistiendo realmente la ropa, peinado y
 * accesorios equipados desde La Tiendita.
 */
export function AvatarWithWardrobe({
  name = 'Jugador',
  avatar = null,
  equippedIds = {},
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
}) {
  const { hat, outfit } = resolveEquippedCosmetics(equippedIds);

  const dimClass =
    size === 'sm'
      ? 'h-11 w-11'
      : size === 'lg'
      ? 'h-20 w-20'
      : size === 'xl'
      ? 'h-24 w-24'
      : 'h-14 w-14';

  const baseBg =
    avatar && typeof avatar === 'object'
      ? avatar.bgColor || avatar.backgroundColor || '#6BBBF6'
      : '#6BBBF6';

  const skinColor =
    (avatar && typeof avatar === 'object' && (avatar.skinColor || avatar.skin)) ||
    '#F8C8A0';
  const defaultHairColor =
    (avatar && typeof avatar === 'object' && avatar.hairColor) || '#2B1B4D';
  const defaultShirtColor =
    (avatar &&
      typeof avatar === 'object' &&
      (avatar.shirtColor || avatar.topColor)) ||
    '#BC4AC6';

  const isFantasyHair = outfit?.hairStyle === 'pastel_fantasy';
  const outfitStyle = outfit?.outfitStyle || null;
  const hatStyle = hat?.hatStyle || null;

  return (
    <div
      className={`${dimClass} relative shrink-0 overflow-hidden rounded-full border-2 border-white/85 shadow-md`}
      style={{ background: baseBg }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="hdaPastelHair" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F9A8D4" />
            <stop offset="50%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
          <linearGradient id="hdaGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>

        {/* 1. CABELLO TRASERO */}
        {isFantasyHair ? (
          <g>
            <circle cx="24" cy="24" r="11" fill="url(#hdaPastelHair)" />
            <circle cx="76" cy="24" r="11" fill="url(#hdaPastelHair)" />
            <path
              d="M22 44 C18 68, 28 84, 34 86 L66 86 C72 84, 82 68, 78 44 Z"
              fill="url(#hdaPastelHair)"
            />
          </g>
        ) : (
          <circle cx="50" cy="43" r="26" fill={defaultHairColor} />
        )}

        {/* 2. CAPUCHA TRASERA SI TIENE PIJAMA DE OSITO */}
        {outfitStyle === 'bear_pajama' && (
          <g>
            <circle cx="27" cy="24" r="9" fill="#8D5524" />
            <circle cx="27" cy="24" r="4.5" fill="#E6B88A" />
            <circle cx="73" cy="24" r="9" fill="#8D5524" />
            <circle cx="73" cy="24" r="4.5" fill="#E6B88A" />
            <circle cx="50" cy="44" r="28" fill="#8D5524" />
          </g>
        )}

        {/* 3. ROPA / TORSO (PRENDA REAL VESTIDA POR EL PERSONAJE) */}
        {outfitStyle === 'bear_pajama' ? (
          <g>
            {/* Cuerpo del pijama marrón */}
            <path
              d="M16 100 C18 70, 82 70, 84 100 Z"
              fill="#8D5524"
            />
            {/* Pechera crema suavecita */}
            <path
              d="M36 74 C38 88, 62 88, 64 74 L60 100 L40 100 Z"
              fill="#FDE68A"
            />
            {/* Botoncitos de madera */}
            <circle cx="50" cy="83" r="2.2" fill="#5C3317" />
            <circle cx="50" cy="92" r="2.2" fill="#5C3317" />
          </g>
        ) : outfitStyle === 'star_tuxedo' ? (
          <g>
            {/* Saco azul noche de gala */}
            <path
              d="M15 100 C18 69, 82 69, 85 100 Z"
              fill="#1E1B4B"
            />
            {/* Camisa blanca en V */}
            <polygon points="38,71 62,71 50,96" fill="#F8FAFC" />
            {/* Solapas doradas */}
            <polygon points="36,71 44,71 50,96 39,92" fill="url(#hdaGoldGrad)" />
            <polygon points="64,71 56,71 50,96 61,92" fill="url(#hdaGoldGrad)" />
            {/* Moño de gala */}
            <polygon points="43,74 50,77 43,80" fill="#F59E0B" />
            <polygon points="57,74 50,77 57,80" fill="#F59E0B" />
            <circle cx="50" cy="77" r="2" fill="#FEF08A" />
            {/* Destellos estelares en el saco */}
            <circle cx="28" cy="86" r="1.4" fill="#FDE047" />
            <circle cx="72" cy="88" r="1.4" fill="#FDE047" />
          </g>
        ) : (
          /* Camiseta base normal */
          <g>
            <path
              d="M18 100 C20 71, 80 71, 82 100 Z"
              fill={defaultShirtColor}
            />
            <path
              d="M39 72 Q50 81 61 72"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 4. CUELLO Y CABEZA */}
        <rect x="44" y="61" width="12" height="12" rx="5" fill={skinColor} />
        <circle cx="50" cy="45" r="20" fill={skinColor} />

        {/* Rubor mejillas */}
        <ellipse cx="38" cy="50" rx="3.2" ry="1.8" fill="rgba(244, 114, 182, 0.45)" />
        <ellipse cx="62" cy="50" rx="3.2" ry="1.8" fill="rgba(244, 114, 182, 0.45)" />

        {/* Ojos y sonrisa */}
        <circle cx="42.5" cy="45" r="2.7" fill="#150C34" />
        <circle cx="57.5" cy="45" r="2.7" fill="#150C34" />
        <circle cx="43.3" cy="44.2" r="0.9" fill="#FFFFFF" />
        <circle cx="58.3" cy="44.2" r="0.9" fill="#FFFFFF" />
        <path
          d="M44 53 Q50 59 56 53"
          stroke="#150C34"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
        />

        {/* 5. FLEQUILLO FRONTAL */}
        <path
          d="M30 41 C33 23, 67 23, 70 41 C62 32, 38 32, 30 41 Z"
          fill={isFantasyHair ? 'url(#hdaPastelHair)' : defaultHairColor}
        />
        {isFantasyHair && (
          <g>
            <text x="33" y="32" fontSize="8">⭐</text>
            <text x="60" y="32" fontSize="8">✨</text>
          </g>
        )}

        {/* 6. ACCESORIOS Y SOMBREROS AJUSTADOS A LA CABEZA/OJOS */}
        {hatStyle === 'coquette_bow' && (
          <g transform="translate(50, 21)">
            <path d="M0 0 C-12 -10, -18 6, 0 3 Z" fill="#F472B6" stroke="#DB2777" strokeWidth="1.2" />
            <path d="M0 0 C12 -10, 18 6, 0 3 Z" fill="#F472B6" stroke="#DB2777" strokeWidth="1.2" />
            <circle cx="0" cy="1.5" r="3.5" fill="#FBCFE8" stroke="#DB2777" strokeWidth="1.2" />
          </g>
        )}

        {hatStyle === 'cat_ears' && (
          <g>
            <polygon points="31,30 27,12 43,23" fill="#1E1B4B" stroke="#FFFFFF" strokeWidth="1.2" />
            <polygon points="32,27 30,16 40,23" fill="#F472B6" />
            <polygon points="69,30 73,12 57,23" fill="#1E1B4B" stroke="#FFFFFF" strokeWidth="1.2" />
            <polygon points="68,27 70,16 60,23" fill="#F472B6" />
          </g>
        )}

        {hatStyle === 'royal_crown' && (
          <g transform="translate(50, 22)">
            <polygon
              points="-16,4 -19,-10 -8,-2 0,-13 8,-2 19,-10 16,4"
              fill="url(#hdaGoldGrad)"
              stroke="#78350F"
              strokeWidth="1.3"
            />
            <circle cx="0" cy="-3" r="2.2" fill="#EF4444" />
            <circle cx="-10" cy="-1" r="1.7" fill="#38BDF8" />
            <circle cx="10" cy="-1" r="1.7" fill="#4ADE80" />
          </g>
        )}

        {hatStyle === 'star_glasses' && (
          <g transform="translate(0, 44)">
            <line x1="46" y1="0" x2="54" y2="0" stroke="#F59E0B" strokeWidth="2.2" />
            <polygon
              points="41,-8 43,-3 49,-3 44,1 46,7 41,3 36,7 38,1 33,-3 39,-3"
              fill="rgba(56, 189, 248, 0.85)"
              stroke="#F59E0B"
              strokeWidth="1.5"
            />
            <polygon
              points="59,-8 61,-3 67,-3 62,1 64,7 59,3 54,7 56,1 51,-3 57,-3"
              fill="rgba(56, 189, 248, 0.85)"
              stroke="#F59E0B"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

export function PlayerIdentityBadge({
  name = 'Jugador',
  avatar = null,
  equippedIds = {},
  size = 'md',
  showPet = true,
}) {
  const { nameStyle, pet } = resolveEquippedCosmetics(equippedIds);

  const nameGlowClass = nameStyle?.previewStyle
    ? `hda-name-${nameStyle.previewStyle}`
    : 'text-white';

  return (
    <div className="inline-flex items-center gap-2.5">
      <AvatarWithWardrobe
        name={name}
        avatar={avatar}
        equippedIds={equippedIds}
        size={size}
      />

      {showPet && pet && (
        <div
          className={`hda-pet-companion hda-pet-${pet.petType || 'kitty'}`}
          title={`${pet.name} (Mascota)`}
        >
          <span>{pet.icon}</span>
        </div>
      )}

      <span className={`hda-shiny-name ${nameGlowClass}`}>
        {nameStyle?.icon && <span>{nameStyle.icon}</span>}
        <span>{name}</span>
      </span>
    </div>
  );
}