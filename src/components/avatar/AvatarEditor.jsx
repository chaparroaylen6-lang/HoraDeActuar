// src/components/avatar/AvatarEditor.jsx
import React, { useState, useEffect } from 'react';
import {
  User,
  Scissors,
  Shirt,
  Sparkles,
  Shuffle,
  Volume2,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  ArrowRight,
  Check,
  Wand2,
  Move,
  RotateCcw,
} from 'lucide-react';
import { AvatarRenderer } from './AvatarRenderer';
import {
  HAIR_CATEGORIES,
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
import {
  COLOR_PALETTES,
  DEFAULT_AVATAR,
  generateRandomAvatar,
  generateRandomHair,
} from '../../utils/playerSession';

const TABS = [
  { id: 'face', label: 'Cuerpo y cara', title: 'Empieza por ti.', subtitle: 'Elige tus rasgos y expresión base.', icon: User },
  { id: 'hair', label: 'Cabello', title: 'Un buen día de pelo.', subtitle: 'Combina peinados, flequillos, posición libre y degradados.', icon: Scissors },
  { id: 'clothes', label: 'Ropa', title: 'Vístete de ti.', subtitle: 'Arma tu outfit para el escenario.', icon: Shirt },
  { id: 'accessories', label: 'Accesorios', title: 'El toque que te hace tú.', subtitle: 'Añade lentes, bolsos o detalles.', icon: Sparkles },
];

const DYE_MODES = [
  { id: 'gradient', label: 'Degradado (Raíz a Puntas)' },
  { id: 'tips', label: 'Puntas teñidas' },
  { id: 'front', label: 'Mechas frontales' },
  { id: 'streaks', label: 'Mechas repartidas' },
];

function ColorPickerRow({ label, colors, value, onChange }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</span>
        <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 shadow-2xs hover:bg-stone-50">
          <span
            className="h-3.5 w-3.5 rounded-full border border-black/15"
            style={{ backgroundColor: value }}
          />
          Personalizado
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="sr-only"
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {colors.map((hex) => {
          const isSelected = value.toLowerCase() === hex.toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onChange(hex)}
              className={`h-8 w-8 rounded-full border-2 transition-transform ${
                isSelected
                  ? 'scale-110 border-emerald-700 ring-2 ring-emerald-700/25'
                  : 'border-black/10 hover:scale-105'
              }`}
              style={{ backgroundColor: hex }}
              aria-label={`Color ${hex}`}
            />
          );
        })}
      </div>
    </div>
  );
}

function OptionCard({ label, selected, onClick, previewViewBox, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col items-center justify-between rounded-2xl border-2 p-2.5 text-center transition-all ${
        selected
          ? 'border-emerald-700 bg-emerald-50/80 shadow-sm ring-2 ring-emerald-700/20'
          : 'border-stone-200/80 bg-white hover:border-stone-300 hover:bg-stone-50'
      }`}
    >
      {selected && (
        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-700 text-white">
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      )}
      <div className="flex h-14 w-full items-center justify-center overflow-hidden rounded-xl bg-[#F4F3EE]">
        <svg viewBox={previewViewBox} className="h-14 w-14 overflow-visible">
          {children}
        </svg>
      </div>
      <span
        className={`mt-1.5 text-[11px] font-bold leading-tight ${
          selected ? 'text-emerald-950' : 'text-stone-600'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

export function AvatarEditor({ initialName = '', initialAvatar = DEFAULT_AVATAR, onConfirm }) {
  const [activeTab, setActiveTab] = useState('face');
  const [hairCategory, setHairCategory] = useState('all');
  const [adjustTarget, setAdjustTarget] = useState('bangs'); // 'hair' | 'bangs'
  const [name, setName] = useState(initialName);

  const [history, setHistory] = useState([{ ...DEFAULT_AVATAR, ...initialAvatar }]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const avatar = history[historyIndex];

  const [isZoomed, setIsZoomed] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);

  useEffect(() => {
    if (!isTestingVoice) {
      setMouthOpen(false);
      return;
    }
    const interval = setInterval(() => {
      setMouthOpen((prev) => !prev);
    }, 160);
    return () => clearInterval(interval);
  }, [isTestingVoice]);

  const commitAvatarChange = (nextAvatar, shouldAnimate = true) => {
    const sliced = history.slice(0, historyIndex + 1);
    const updated = [...sliced, nextAvatar];
    setHistory(updated);
    setHistoryIndex(updated.length - 1);
    if (shouldAnimate) setAnimKey((k) => k + 1);
  };

  const updateField = (field, value, shouldAnimate = true) => {
    commitAvatarChange({ ...avatar, [field]: value }, shouldAnimate);
  };

  const handleResetAdjust = () => {
    if (adjustTarget === 'hair') {
      commitAvatarChange({
        ...avatar,
        hairOffsetX: 0,
        hairOffsetY: 0,
        hairScale: 1,
      });
    } else {
      commitAvatarChange({
        ...avatar,
        bangsOffsetX: 0,
        bangsOffsetY: 0,
        bangsScale: 1,
      });
    }
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleUndo = () => {
    if (canUndo) {
      setHistoryIndex((i) => i - 1);
      setAnimKey((k) => k + 1);
    }
  };

  const handleRedo = () => {
    if (canRedo) {
      setHistoryIndex((i) => i + 1);
      setAnimKey((k) => k + 1);
    }
  };

  const filteredHairEntries = Object.entries(HAIR_STYLES).filter(
    ([, item]) => hairCategory === 'all' || item.category === hairCategory
  );

  const currentTabInfo = TABS.find((t) => t.id === activeTab);
  const currentTabIndex = TABS.findIndex((t) => t.id === activeTab);

  const handleNextOrFinish = () => {
    if (currentTabIndex < TABS.length - 1) {
      setActiveTab(TABS[currentTabIndex + 1].id);
    } else {
      onConfirm(name.trim() || 'Jugador', avatar);
    }
  };

  const currentX = adjustTarget === 'hair' ? (avatar.hairOffsetX || 0) : (avatar.bangsOffsetX || 0);
  const currentY = adjustTarget === 'hair' ? (avatar.hairOffsetY || 0) : (avatar.bangsOffsetY || 0);
  const currentScale = adjustTarget === 'hair' ? (avatar.hairScale || 1) : (avatar.bangsScale || 1);

  return (
    <div className="mx-auto flex min-h-[660px] max-w-6xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-[#FAF9F6] shadow-xl lg:flex-row">
      {/* COLUMNA 1: Navegación lateral */}
      <aside className="sticky top-0 z-20 flex flex-row justify-between border-b border-stone-200 bg-white p-3 lg:w-56 lg:flex-col lg:border-b-0 lg:border-r lg:p-5">
        <div className="flex flex-1 gap-1.5 overflow-x-auto lg:flex-col lg:gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-all ${
                  active
                    ? 'bg-emerald-100/90 text-emerald-950 shadow-2xs ring-1 ring-emerald-700/20'
                    : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-emerald-700' : 'text-stone-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden border-t border-stone-100 pt-4 lg:block">
          <p className="text-xs font-bold text-stone-500">Tan único como tú.</p>
          <p className="mt-1 text-[11px] text-stone-400">
            Ajusta libremente la altura y tamaño del flequillo o cabello trasero.
          </p>
        </div>
      </aside>

      {/* COLUMNA 2: Vista previa central */}
      <section className="relative flex flex-col items-center justify-between bg-[#EFECE6] p-6 lg:w-[390px]">
        <div className="w-full space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-block rounded-full bg-white/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Tu avatar en vivo
            </span>

            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              className="flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-bold text-stone-700 shadow-2xs hover:bg-stone-50"
            >
              {isZoomed ? (
                <>
                  <ZoomOut className="h-3.5 w-3.5 text-emerald-700" />
                  Cuerpo entero
                </>
              ) : (
                <>
                  <ZoomIn className="h-3.5 w-3.5 text-emerald-700" />
                  Acercar rostro
                </>
              )}
            </button>
          </div>

          <input
            type="text"
            maxLength={18}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Escribe tu apodo aquí..."
            className="w-full rounded-xl border border-stone-300/80 bg-white/95 px-3.5 py-2 text-sm font-semibold text-stone-800 placeholder-stone-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div className="relative my-3 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            <div className="absolute h-56 w-56 rounded-full bg-[#E3DFD5]" />
            <div key={animKey} className="relative z-10 animate-avatar-pop">
              <AvatarRenderer
                config={avatar}
                isTalking={mouthOpen}
                crop={isZoomed ? 'bust' : 'full'}
                size={isZoomed ? 225 : 178}
              />
            </div>
            <div className="absolute -right-2 top-10 z-20 rounded-2xl rounded-bl-none border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 shadow-md">
              {mouthOpen ? '¡Probando 1, 2!' : '¡Hola!'}
            </div>
          </div>

          <div className="mt-2 rounded-full border border-stone-300/80 bg-white/90 px-4 py-1 text-sm font-extrabold text-stone-800 shadow-2xs">
            {name.trim() || 'Tu Apodo'}
          </div>
        </div>

        <div className="w-full space-y-2">
          <button
            type="button"
            onMouseDown={() => setIsTestingVoice(true)}
            onMouseUp={() => setIsTestingVoice(false)}
            onMouseLeave={() => setIsTestingVoice(false)}
            onTouchStart={() => setIsTestingVoice(true)}
            onTouchEnd={() => setIsTestingVoice(false)}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold shadow-2xs transition-colors ${
              isTestingVoice
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            <Volume2 className="h-4 w-4" />
            {isTestingVoice ? 'Hablando...' : 'Mantén para probar voz'}
          </button>

          <div className="flex items-center justify-between gap-1.5">
            <div className="flex gap-1">
              <button
                type="button"
                disabled={!canUndo}
                onClick={handleUndo}
                title="Deshacer cambio"
                className="rounded-xl border border-stone-300 bg-white p-2.5 text-stone-700 shadow-2xs hover:bg-stone-50 disabled:opacity-40"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={handleRedo}
                title="Rehacer cambio"
                className="rounded-xl border border-stone-300 bg-white p-2.5 text-stone-700 shadow-2xs hover:bg-stone-50 disabled:opacity-40"
              >
                <Redo2 className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => commitAvatarChange(generateRandomHair(avatar))}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2.5 py-2.5 text-xs font-bold text-stone-700 shadow-2xs hover:bg-stone-50"
            >
              <Wand2 className="h-3.5 w-3.5 text-purple-600" />
              Pelo aleatorio
            </button>

            <button
              type="button"
              onClick={() => commitAvatarChange(generateRandomAvatar())}
              className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs font-bold text-stone-700 shadow-2xs hover:bg-stone-50"
            >
              <Shuffle className="h-3.5 w-3.5 text-emerald-700" />
              Todo
            </button>
          </div>
        </div>
      </section>

      {/* COLUMNA 3: Panel de opciones */}
      <section className="flex flex-1 flex-col justify-between bg-white p-6">
        <div className="space-y-6 overflow-y-auto pr-1 lg:max-h-[540px]">
          <div>
            <h3 className="text-xl font-extrabold text-stone-800">{currentTabInfo.title}</h3>
            <p className="text-sm text-stone-500">{currentTabInfo.subtitle}</p>
          </div>

          {/* =============================================================== */}
          {/* PESTAÑA 1: CUERPO Y CARA                                        */}
          {/* =============================================================== */}
          {activeTab === 'face' && (
            <div className="space-y-6">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Forma de la cabeza
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {Object.entries(HEAD_SHAPES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.headShape === key}
                      onClick={() => updateField('headShape', key)}
                      previewViewBox="75 42 90 95"
                    >
                      {item.render(avatar.skinColor)}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <ColorPickerRow
                label="Tono de piel"
                colors={COLOR_PALETTES.skin}
                value={avatar.skinColor}
                onChange={(val) => updateField('skinColor', val)}
              />

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Ojos
                </span>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {Object.entries(EYES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.eyeStyle === key}
                      onClick={() => updateField('eyeStyle', key)}
                      previewViewBox="85 75 70 40"
                    >
                      {item.render()}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Pestañas
                </span>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {Object.entries(EYELASHES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={(avatar.eyelashesStyle || 'none') === key}
                      onClick={() => updateField('eyelashesStyle', key)}
                      previewViewBox="85 75 70 40"
                    >
                      <g opacity="0.35">{EYES.normal.render()}</g>
                      {item.render && item.render()}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Cejas y Boca
                </span>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Object.entries(EYEBROWS).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.eyebrowStyle === key}
                      onClick={() => updateField('eyebrowStyle', key)}
                      previewViewBox="85 65 70 30"
                    >
                      {item.render('#1E1B18')}
                    </OptionCard>
                  ))}
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Object.entries(MOUTHS).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.mouthStyle === key}
                      onClick={() => updateField('mouthStyle', key)}
                      previewViewBox="95 98 50 30"
                    >
                      {item.render()}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-stone-500">
                  <span>Altura</span>
                  <span>{Math.round(avatar.heightScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.92"
                  max="1.06"
                  step="0.02"
                  value={avatar.heightScale}
                  onChange={(e) => updateField('heightScale', parseFloat(e.target.value), false)}
                  className="mt-2 w-full accent-emerald-700"
                />
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PESTAÑA 2: CABELLO                                              */}
          {/* =============================================================== */}
          {activeTab === 'hair' && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  1. Forma de cabello ({filteredHairEntries.length})
                </span>

                <div className="flex flex-wrap gap-1.5">
                  {HAIR_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setHairCategory(cat.id)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                        hairCategory === cat.id
                          ? 'bg-emerald-800 text-white'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {filteredHairEntries.map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.hairStyle === key}
                      onClick={() => updateField('hairStyle', key)}
                      previewViewBox="55 24 130 130"
                    >
                      {item.back &&
                        item.back({
                          fill: avatar.hairColor,
                          accent: avatar.accentColor,
                          streakColor: null,
                        })}
                      <circle cx="120" cy="92" r="32" fill={avatar.skinColor} />
                      {item.front &&
                        item.front({
                          fill: avatar.hairColor,
                          streakColor: null,
                        })}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  2. Flequillo / Parte frontal (Combinable)
                </span>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                  {Object.entries(BANGS_STYLES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.bangsStyle === key}
                      onClick={() => updateField('bangsStyle', key)}
                      previewViewBox="75 45 90 65"
                    >
                      <circle cx="120" cy="92" r="32" fill={avatar.skinColor} />
                      {item.render &&
                        item.render({
                          fill: avatar.hairColor,
                          frontHighlight: null,
                        })}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Move className="h-4 w-4 text-emerald-700" />
                    <span className="text-sm font-extrabold text-stone-800">
                      Mover y escalar libremente
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetAdjust}
                    className="flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-600 hover:bg-stone-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Centrar
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-stone-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setAdjustTarget('bangs')}
                    className={`rounded-lg py-1.5 text-xs font-extrabold transition-all ${
                      adjustTarget === 'bangs'
                        ? 'bg-white text-emerald-900 shadow-2xs'
                        : 'text-stone-600 hover:text-stone-800'
                    }`}
                  >
                    Flequillo (Adelante)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustTarget('hair')}
                    className={`rounded-lg py-1.5 text-xs font-extrabold transition-all ${
                      adjustTarget === 'hair'
                        ? 'bg-white text-emerald-900 shadow-2xs'
                        : 'text-stone-600 hover:text-stone-800'
                    }`}
                  >
                    Cabello Base (Atrás)
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 pt-1">
                  <div className="rounded-xl bg-white p-2.5 border border-stone-200/80">
                    <div className="flex justify-between text-[11px] font-bold text-stone-600">
                      <span>Arriba / Abajo</span>
                      <span className="font-mono text-emerald-700">{currentY > 0 ? `+${currentY}` : currentY}</span>
                    </div>
                    <input
                      type="range"
                      min="-20"
                      max="20"
                      step="1"
                      value={currentY}
                      onChange={(e) =>
                        updateField(
                          adjustTarget === 'hair' ? 'hairOffsetY' : 'bangsOffsetY',
                          parseInt(e.target.value, 10),
                          false
                        )
                      }
                      className="mt-1.5 w-full accent-emerald-700"
                    />
                  </div>

                  <div className="rounded-xl bg-white p-2.5 border border-stone-200/80">
                    <div className="flex justify-between text-[11px] font-bold text-stone-600">
                      <span>Izq / Der</span>
                      <span className="font-mono text-emerald-700">{currentX > 0 ? `+${currentX}` : currentX}</span>
                    </div>
                    <input
                      type="range"
                      min="-18"
                      max="18"
                      step="1"
                      value={currentX}
                      onChange={(e) =>
                        updateField(
                          adjustTarget === 'hair' ? 'hairOffsetX' : 'bangsOffsetX',
                          parseInt(e.target.value, 10),
                          false
                        )
                      }
                      className="mt-1.5 w-full accent-emerald-700"
                    />
                  </div>

                  <div className="rounded-xl bg-white p-2.5 border border-stone-200/80">
                    <div className="flex justify-between text-[11px] font-bold text-stone-600">
                      <span>Volumen / Tamaño</span>
                      <span className="font-mono text-emerald-700">{Math.round(currentScale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.85"
                      max="1.22"
                      step="0.01"
                      value={currentScale}
                      onChange={(e) =>
                        updateField(
                          adjustTarget === 'hair' ? 'hairScale' : 'bangsScale',
                          parseFloat(e.target.value),
                          false
                        )
                      }
                      className="mt-1.5 w-full accent-emerald-700"
                    />
                  </div>
                </div>
              </div>

              <ColorPickerRow
                label="3. Color principal / Raíces"
                colors={COLOR_PALETTES.hair}
                value={avatar.hairColor}
                onChange={(val) => updateField('hairColor', val)}
              />

              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-extrabold text-stone-800">
                      4. Mechas, puntas y degradado
                    </span>
                    <p className="text-[11px] text-stone-500">
                      Activa un segundo color para raíces/puntas o mechas.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateField('hasHighlights', !avatar.hasHighlights)}
                    className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
                      avatar.hasHighlights ? 'bg-emerald-700' : 'bg-stone-300'
                    }`}
                  >
                    <div
                      className={`h-5 w-5 rounded-full bg-white transition-transform ${
                        avatar.hasHighlights ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {avatar.hasHighlights && (
                  <div className="space-y-4 border-t border-stone-200 pt-3">
                    <div>
                      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Estilo de teñido
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {DYE_MODES.map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => updateField('dyeMode', mode.id)}
                            className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition-colors ${
                              avatar.dyeMode === mode.id
                                ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <ColorPickerRow
                      label="Color secundario / Puntas"
                      colors={COLOR_PALETTES.hair}
                      value={avatar.highlightColor}
                      onChange={(val) => updateField('highlightColor', val)}
                    />
                  </div>
                )}
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  5. Accesorios del cabello
                </span>
                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
                  {Object.entries(HAIR_ACCESSORIES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.hairAccessory === key}
                      onClick={() => updateField('hairAccessory', key)}
                      previewViewBox="70 28 100 75"
                    >
                      <circle cx="120" cy="82" r="28" fill="#E5E7EB" />
                      {item.render && item.render(avatar.accentColor)}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  6. Vello facial
                </span>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {Object.entries(FACIAL_HAIR).map(([key, item]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => updateField('facialHair', key)}
                      className={`rounded-xl border-2 py-2 text-xs font-bold ${
                        avatar.facialHair === key
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                          : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PESTAÑA 3: ROPA                                                 */}
          {/* =============================================================== */}
          {activeTab === 'clothes' && (
            <div className="space-y-6">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Parte superior
                </span>
                <div className="grid grid-cols-4 gap-2.5">
                  {Object.entries(TOPS).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.topStyle === key}
                      onClick={() => updateField('topStyle', key)}
                      previewViewBox="55 120 130 108"
                    >
                      {item.render(avatar.topColor)}
                    </OptionCard>
                  ))}
                </div>
                <div className="mt-3">
                  <ColorPickerRow
                    label="Color parte superior"
                    colors={COLOR_PALETTES.clothes}
                    value={avatar.topColor}
                    onChange={(val) => updateField('topColor', val)}
                  />
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Parte inferior
                </span>
                <div className="grid grid-cols-4 gap-2.5">
                  {Object.entries(BOTTOMS).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.bottomStyle === key}
                      onClick={() => updateField('bottomStyle', key)}
                      previewViewBox="75 215 90 110"
                    >
                      {item.render(avatar.bottomColor)}
                    </OptionCard>
                  ))}
                </div>
                <div className="mt-3">
                  <ColorPickerRow
                    label="Color parte inferior"
                    colors={COLOR_PALETTES.clothes}
                    value={avatar.bottomColor}
                    onChange={(val) => updateField('bottomColor', val)}
                  />
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Calzado
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {Object.entries(SHOES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.shoeStyle === key}
                      onClick={() => updateField('shoeStyle', key)}
                      previewViewBox="75 295 90 45"
                    >
                      {item.render(avatar.shoeColor)}
                    </OptionCard>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* PESTAÑA 4: ACCESORIOS                                           */}
          {/* =============================================================== */}
          {activeTab === 'accessories' && (
            <div className="space-y-6">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Accesorios de cabello
                </span>
                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
                  {Object.entries(HAIR_ACCESSORIES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.hairAccessory === key}
                      onClick={() => updateField('hairAccessory', key)}
                      previewViewBox="70 28 100 75"
                    >
                      <circle cx="120" cy="82" r="28" fill="#E5E7EB" />
                      {item.render && item.render(avatar.accentColor)}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Sombreros, orejas y audífonos
                </span>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {Object.entries(HEAD_ACCESSORIES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.headAccessory === key}
                      onClick={() => updateField('headAccessory', key)}
                      previewViewBox="65 20 110 85"
                    >
                      <circle cx="120" cy="85" r="30" fill="#E5E7EB" />
                      {item.render && item.render(avatar.hairColor, avatar.accentColor)}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Lentes
                </span>
                <div className="grid grid-cols-4 gap-2.5">
                  {Object.entries(GLASSES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.glassesStyle === key}
                      onClick={() => updateField('glassesStyle', key)}
                      previewViewBox="80 72 80 42"
                    >
                      {item.render && item.render(avatar.accentColor)}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Bolsos y complementos
                </span>
                <div className="grid grid-cols-4 gap-2.5">
                  {Object.entries(BAG_ACCESSORIES).map(([key, item]) => (
                    <OptionCard
                      key={key}
                      label={item.name}
                      selected={avatar.bagAccessory === key}
                      onClick={() => updateField('bagAccessory', key)}
                      previewViewBox="65 140 110 105"
                    >
                      <rect x="92" y="148" width="56" height="74" rx="8" fill="#E5E7EB" />
                      {item.render && item.render(avatar.accentColor)}
                    </OptionCard>
                  ))}
                </div>
              </div>

              <ColorPickerRow
                label="Color de accesorios y detalles"
                colors={COLOR_PALETTES.accent}
                value={avatar.accentColor}
                onChange={(val) => updateField('accentColor', val)}
              />
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-stone-100 pt-4">
          <div className="flex gap-1.5">
            {TABS.map((tab, idx) => (
              <span
                key={tab.id}
                className={`h-2 rounded-full transition-all ${
                  idx === currentTabIndex ? 'w-6 bg-emerald-700' : 'w-2 bg-stone-200'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNextOrFinish}
            className="flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-emerald-900"
          >
            {currentTabIndex < TABS.length - 1 ? (
              <>
                Siguiente
                <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Guardar y Continuar
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}