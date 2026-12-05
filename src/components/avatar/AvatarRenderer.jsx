// src/components/avatar/AvatarRenderer.jsx
import React, { useId } from 'react';
import {
  HEAD_SHAPES,
  EYEBROWS,
  EYES,
  EYELASHES,
  MOUTHS,
  FACIAL_HAIR,
  HAIR_STYLES,
  BANGS_STYLES,
  HAIR_ACCESSORIES,
  TOPS,
  BOTTOMS,
  SHOES,
  HEAD_ACCESSORIES,
  GLASSES,
  BAG_ACCESSORIES,
} from './avatarParts';
import { DEFAULT_AVATAR } from '../../utils/playerSession';

export function AvatarRenderer({
  config = DEFAULT_AVATAR,
  isTalking = false,
  crop = 'full',
  size = 240,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const c = { ...DEFAULT_AVATAR, ...config };

  const head = HEAD_SHAPES[c.headShape] || HEAD_SHAPES.round;
  const eyebrows = EYEBROWS[c.eyebrowStyle] || EYEBROWS.arched;
  const eyes = EYES[c.eyeStyle] || EYES.normal;
  const eyelashes = EYELASHES[c.eyelashesStyle] || EYELASHES.none;
  const mouth = MOUTHS[c.mouthStyle] || MOUTHS.smile;
  const facialHair = FACIAL_HAIR[c.facialHair] || FACIAL_HAIR.none;
  const hair = HAIR_STYLES[c.hairStyle] || HAIR_STYLES.wavyLong;
  const bangs = BANGS_STYLES[c.bangsStyle] || BANGS_STYLES.none;
  const hairAcc = HAIR_ACCESSORIES[c.hairAccessory] || HAIR_ACCESSORIES.none;
  const top = TOPS[c.topStyle] || TOPS.tshirt;
  const bottom = BOTTOMS[c.bottomStyle] || BOTTOMS.widePants;
  const shoes = SHOES[c.shoeStyle] || SHOES.sneakers;
  const headAcc = HEAD_ACCESSORIES[c.headAccessory] || HEAD_ACCESSORIES.none;
  const glasses = GLASSES[c.glassesStyle] || GLASSES.none;
  const bag = BAG_ACCESSORIES[c.bagAccessory] || BAG_ACCESSORIES.none;

  const useGradient = c.hasHighlights && (c.dyeMode === 'gradient' || c.dyeMode === 'tips');
  const gradId = `hairGrad_${uid}`;
  const hairFill = useGradient ? `url(#${gradId})` : c.hairColor;
  const streakColor = c.hasHighlights && c.dyeMode === 'streaks' ? c.highlightColor : null;
  const frontHighlight = c.hasHighlights && c.dyeMode === 'front' ? c.highlightColor : null;

  // Transformaciones independientes para cabello base y flequillo
  const hairTransform = `translate(${c.hairOffsetX || 0}, ${c.hairOffsetY || 0}) translate(120, 80) scale(${c.hairScale || 1}) translate(-120, -80)`;
  const bangsTransform = `translate(${c.bangsOffsetX || 0}, ${c.bangsOffsetY || 0}) translate(120, 70) scale(${c.bangsScale || 1}) translate(-120, -70)`;

  const viewBox = crop === 'bust' ? '35 20 170 190' : '25 15 190 330';

  return (
    <svg
      width={size}
      height={crop === 'bust' ? size : size * 1.55}
      viewBox={viewBox}
      className={`select-none overflow-visible ${className}`}
    >
      {useGradient && (
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset={c.dyeMode === 'tips' ? '62%' : '18%'} stopColor={c.hairColor} />
            <stop offset={c.dyeMode === 'tips' ? '78%' : '95%'} stopColor={c.highlightColor} />
          </linearGradient>
        </defs>
      )}

      {crop === 'full' && (
        <ellipse cx="120" cy="335" rx="46" ry="8" fill="rgba(15, 23, 42, 0.14)" />
      )}

      <g
        style={{
          transformOrigin: '120px 335px',
          transform: `scaleY(${c.heightScale}) ${isTalking ? 'translateY(-3px)' : 'translateY(0px)'}`,
          transition: 'transform 90ms ease-out',
        }}
      >
        {/* NIVEL 1: Cabello trasero */}
        {hair.back && (
          <g transform={hairTransform}>
            {hair.back({
              fill: hairFill,
              accent: c.accentColor,
              streakColor,
            })}
          </g>
        )}

        {/* NIVEL 2: Piernas, torso base (piel), cuello y brazos */}
        <rect x="97" y="218" width="14" height="106" rx="7" fill={c.skinColor} />
        <rect x="129" y="218" width="14" height="106" rx="7" fill={c.skinColor} />

        {/* Cuello y torso base con hombros redondeados (evita huecos con cropTop) */}
        <rect x="111" y="124" width="18" height="22" rx="8" fill={c.skinColor} />
        <path
          d="M111 130 Q120 135 129 130 L129 134 Q120 138 111 134 Z"
          fill="rgba(0,0,0,0.12)"
        />
        <path
          d="M111 142 L129 142 Q144 143 150 153 L151 222 L89 222 L90 153 Q96 143 111 142 Z"
          fill={c.skinColor}
        />

        {/* Brazos y manos */}
        <g stroke={c.skinColor} strokeWidth="13" strokeLinecap="round" fill="none">
          <path d="M92 154 L72 142 L62 118" />
          <path d="M148 154 L161 185 L158 212" />
        </g>
        <circle cx="61" cy="116" r="6.8" fill={c.skinColor} />
        <circle cx="158" cy="214" r="6.8" fill={c.skinColor} />

        {/* NIVEL 3: Calzado, pantalones, prenda superior y bolsos */}
        {shoes.render(c.shoeColor)}
        {bottom.render(c.bottomColor)}
        {top.render(c.topColor)}
        {bag.render && bag.render(c.accentColor)}

        {/* NIVEL 4: Cabeza, rostro, ojos, pestañas y boca */}
        <circle cx="84" cy="96" r="7" fill={c.skinColor} />
        <circle cx="156" cy="96" r="7" fill={c.skinColor} />
        {head.render(c.skinColor)}

        {eyebrows.render(c.hairColor)}
        {eyes.render()}
        {eyelashes.render && eyelashes.render()}
        <path
          d="M119 98 Q117 103 121 104"
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />

        {isTalking ? (
          <g>
            <path
              d="M110 110 Q120 108 130 110 Q130 123 120 123 Q110 123 110 110 Z"
              fill="#7F1D1D"
              stroke="#1E1B18"
              strokeWidth="2"
            />
            <path d="M114 119 Q120 115 126 119 Q120 123 114 119 Z" fill="#F472B6" />
          </g>
        ) : (
          mouth.render()
        )}

        {facialHair.render && facialHair.render(c.hairColor)}

        {/* NIVEL 5: Cabello frontal + Flequillo */}
        {hair.front && (
          <g transform={hairTransform}>
            {hair.front({
              fill: hairFill,
              streakColor,
            })}
          </g>
        )}
        {bangs.render && (
          <g transform={bangsTransform}>
            {bangs.render({
              fill: hairFill,
              frontHighlight,
            })}
          </g>
        )}

        {/* NIVEL 6: Lentes y Accesorios */}
        {glasses.render && glasses.render(c.accentColor)}
        {hairAcc.render && hairAcc.render(c.accentColor)}
        {headAcc.render && headAcc.render(c.hairColor, c.accentColor)}
      </g>
    </svg>
  );
}
