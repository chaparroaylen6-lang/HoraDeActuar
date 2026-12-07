// src/components/home/HomeScreen.jsx
import React, { useState, useEffect } from 'react';
import {
  Play,
  Users,
  UserPen,
  Mic,
  Volume2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Film,
  AudioWaveform,
} from 'lucide-react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { Footer } from '../common/Footer';
import { ShopModal } from '../shop/ShopModal';
import { DEFAULT_AVATAR, savePlayerProfile } from '../../utils/playerSession';
// Por esto:
import {
  getEconomyState,
  canClaimDailyReward,
  claimDailyReward,
} from '../../utils/economyStore';

const GAME_MODES = [
  {
    id: 'imitation',
    title: 'Modo Imitación',
    badge: 'Clásico',
    description: 'Escucha audios virales y recréalos con tu voz.',
    icon: AudioWaveform,
    accentClass: 'border-[#ADF1C6] bg-[#ADF1C6]/15 text-[#ADF1C6]',
  },
  {
    id: 'dubbing',
    title: 'Modo Doblaje',
    badge: 'ChoiceVocer',
    description: 'Actúa y ponle voz a escenas y clips de video.',
    icon: Film,
    accentClass: 'border-[#C1B3F1] bg-[#BC4AC6]/20 text-[#F5D0FE]',
  },
];

export function HomeScreen({
  logoSrc = null,
  logoAlt = 'Logo del juego',
  logoElement = null,
  playerName = '',
  playerAvatar = DEFAULT_AVATAR,
  initialRoomCode = '',
  defaultGameMode = 'imitation',
  onChangeName,
  onOpenAvatarEditor,
  onCosmeticsChanged,
  onCreateRoom,
  onJoinRoom,
  isLoading = false,
  errorMessage = '',
}) {
  const [nameInput, setNameInput] = useState(playerName);
  const [selectedMode, setSelectedMode] = useState(defaultGameMode);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [coinsBalance, setCoinsBalance] = useState(() => getEconomyState().coins);
  const [roomCodeInput, setRoomCodeInput] = useState(() => {
    if (initialRoomCode) return initialRoomCode.toUpperCase();
    const params = new URLSearchParams(window.location.search);
    return (params.get('sala') || '').trim().toUpperCase();
  });
  const [micStatus, setMicStatus] = useState('idle'); // 'idle' | 'checking' | 'ok' | 'denied'

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCodeInput(initialRoomCode.toUpperCase());
    }
  }, [initialRoomCode]);

  const handleNameChange = (val) => {
    setNameInput(val);
    onChangeName?.(val);
    savePlayerProfile(val, playerAvatar);
  };

  const ensureValidName = () => {
    const clean = nameInput.trim() || 'Jugador';
    if (!nameInput.trim()) {
      setNameInput(clean);
      onChangeName?.(clean);
    }
    savePlayerProfile(clean, playerAvatar);
    return clean;
  };

  const handleCreate = () => {
    const cleanName = ensureValidName();
    onCreateRoom?.(cleanName, playerAvatar, selectedMode);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    const cleanCode = roomCodeInput.trim().toUpperCase();
    if (!cleanCode) return;
    const cleanName = ensureValidName();
    onJoinRoom?.(cleanCode, cleanName, playerAvatar);
  };

  const handleTestMicrophone = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicStatus('denied');
      return;
    }
    setMicStatus('checking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicStatus('ok');
    } catch {
      setMicStatus('denied');
    }
  };

  return (
    <div className="arcade-pastel-bg relative flex min-h-screen w-full flex-col justify-between overflow-hidden text-white">
      {/* Luces suaves ambientales */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#BC4AC6]/35 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-16 h-96 w-96 rounded-full bg-[#6BBBF6]/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 left-1/2 h-72 w-96 -translate-x-1/2 rounded-full bg-[#ADF1C6]/20 blur-3xl" />

      {/* ZONA SUPERIOR: LOGO */}
      <header className="relative z-20 flex flex-col items-center px-4 pt-6 pb-2 sm:pt-8">
        <div className="animate-logo-float flex flex-col items-center justify-center">
          {logoElement ? (
            logoElement
          ) : logoSrc ? (
            <img
              src={logoSrc}
              alt={logoAlt}
              className="max-h-32 w-auto max-w-[320px] object-contain drop-shadow-[0_10px_24px_rgba(30,19,71,0.55)] sm:max-h-40 sm:max-w-[420px]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-3xl border-4 border-dashed border-[#C1B3F1]/75 bg-[#1E1347]/45 px-8 py-5 text-center shadow-xl backdrop-blur-xs">
              <span className="rounded-full bg-[#ADF1C6] px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#1B103A]">
                Hora de Actuar
              </span>
              <span className="mt-1.5 text-2xl font-black tracking-tight text-white sm:text-3xl">
                HORA DE ACTUAR
              </span>
            </div>
          )}
        </div>
      </header>

      {/* ZONA CENTRAL: PERSONAJE + PANELES DE CREAR / UNIRSE A SALA */}
      <main className="relative z-20 mx-auto my-auto grid w-full max-w-5xl grid-cols-1 items-center gap-6 px-4 py-4 lg:grid-cols-12 lg:gap-8">
        {/* COLUMNA IZQUIERDA: Personaje y Apodo */}
        <section className="flex flex-col items-center rounded-3xl border-3 border-[#C1B3F1]/50 bg-[#1E1347]/65 p-5 shadow-2xl backdrop-blur-md lg:col-span-5">
          <div className="flex w-full items-center justify-between">
            <span className="rounded-full bg-[#8B40F2] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
              Tu Personaje
            </span>

            <button
              type="button"
              onClick={handleTestMicrophone}
              className={`btn-game-3d flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-colors ${
                micStatus === 'ok'
                  ? 'bg-[#ADF1C6] text-[#1B103A]'
                  : micStatus === 'denied'
                  ? 'bg-rose-500 text-white'
                  : 'border border-[#C1B3F1]/40 bg-white/10 text-[#C1B3F1] hover:bg-white/20'
              }`}
            >
              {micStatus === 'ok' ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Micrófono listo
                </>
              ) : micStatus === 'denied' ? (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  Activar mic
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5 text-[#6BBBF6]" />
                  {micStatus === 'checking' ? 'Probando...' : 'Probar mic'}
                </>
              )}
            </button>
          </div>

          <div className="relative my-3 flex flex-col items-center">
            <div className="pointer-events-none absolute top-4 h-44 w-44 rounded-full bg-[#BC4AC6]/30 blur-xl" />
            <div className="relative z-10">
              <AvatarRenderer config={playerAvatar} crop="full" size={160} />
            </div>
            <div className="-mt-3 h-5 w-32 rounded-[100%] border-2 border-[#ADF1C6]/70 bg-[#ADF1C6]/30 shadow-[0_0_20px_rgba(173,241,198,0.55)]" />
          </div>

          <div className="w-full space-y-2.5">
            <label className="block text-left text-xs font-extrabold uppercase tracking-wider text-[#C1B3F1]">
              Tu Apodo en Escena
            </label>
            <input
              type="text"
              maxLength={18}
              value={nameInput}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Escribe tu apodo..."
              className="w-full rounded-2xl border-2 border-[#C1B3F1]/50 bg-[#2A1B63] px-4 py-2.5 text-center text-base font-black text-white placeholder-[#C1B3F1]/50 focus:border-[#ADF1C6] focus:outline-none"
            />

            <button
              type="button"
              onClick={onOpenAvatarEditor}
              className="btn-game-3d flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#C1B3F1]/60 bg-[#BC4AC6] py-3 text-sm font-black uppercase tracking-wide text-white shadow-[0_4px_0_#6B1D73]"
            >
              <UserPen className="h-4 w-4" />
              Personalizar Avatar
            </button>

            <button
              type="button"
              onClick={() => setIsShopOpen(true)}
              className="btn-game-3d inline-flex items-center gap-2 rounded-2xl border-2 border-white/80 bg-[#FFD166] px-4 py-2 text-xs font-black text-[#150C34]"
            >
              <span>🛍️ La Tiendita</span>
              <span className="rounded-full bg-[#150C34] px-2 py-0.5 font-mono text-[#FFD166]">
                🪙 {coinsBalance}
              </span>
            </button>
          </div>
        </section>

        {/* COLUMNA DERECHA: Crear Sala con Selector de Modo + Unirse con Código */}
        <section className="flex flex-col gap-4 lg:col-span-7">
          {errorMessage && (
            <div className="flex items-center gap-2 rounded-2xl border-2 border-rose-300 bg-rose-500/90 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Tarjeta 1: Crear Nueva Sala + Selector de Modo */}
          <div className="rounded-3xl border-3 border-[#ADF1C6]/70 bg-[#1E1347]/70 p-6 shadow-2xl backdrop-blur-md">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ADF1C6] px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#1B103A]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Anfitrión
                </span>
                <h2 className="mt-1.5 text-2xl font-black text-white">
                  Crear Nueva Sala
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-[#C1B3F1] sm:text-sm">
                  Elige el modo de juego y abre tu escenario privado.
                </p>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleCreate}
                className="btn-game-3d flex shrink-0 items-center justify-center gap-2 rounded-2xl border-2 border-white bg-[#ADF1C6] px-7 py-4 text-base font-black uppercase tracking-wide text-[#1B103A] shadow-[0_5px_0_#3A9D68] disabled:opacity-50"
              >
                <Play className="h-5 w-5 fill-current" />
                Crear Sala
              </button>
            </div>

            {/* Selector de Modo: Imitación vs Doblaje (ChoiceVocer) */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {GAME_MODES.map((mode) => {
                const Icon = mode.icon;
                const isSelected = selectedMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSelectedMode(mode.id)}
                    className={`flex flex-col items-start rounded-2xl border-2 p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#ADF1C6] bg-[#2D1C6B] shadow-[0_0_0_2px_rgba(173,241,198,0.25)]'
                        : 'border-[#C1B3F1]/25 bg-[#2A1B63]/55 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-black text-white">
                        <Icon className="h-4 w-4 text-[#ADF1C6]" />
                        {mode.title}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${mode.accentClass}`}
                      >
                        {mode.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#C1B3F1]">
                      {mode.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tarjeta 2: Unirse con Código */}
          <form
            onSubmit={handleJoin}
            className="rounded-3xl border-3 border-[#6BBBF6]/70 bg-[#1E1347]/70 p-6 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6BBBF6] px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#1B103A]">
                <Users className="h-3.5 w-3.5" />
                Invitado
              </span>
            </div>
            <h2 className="mt-1.5 text-2xl font-black text-white">
              Unirse a una Partida
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-[#C1B3F1] sm:text-sm">
              Ingresa el código de la sala que te compartieron.
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                maxLength={8}
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="CÓDIGO"
                className="flex-1 rounded-2xl border-2 border-[#6BBBF6]/60 bg-[#2A1B63] px-4 py-3.5 text-center font-mono text-xl font-black uppercase tracking-[0.25em] text-white placeholder-[#C1B3F1]/40 focus:border-[#ADF1C6] focus:outline-none"
              />

              <button
                type="submit"
                disabled={isLoading || !roomCodeInput.trim()}
                className="btn-game-3d flex items-center justify-center gap-2 rounded-2xl border-2 border-white bg-[#6BBBF6] px-7 py-3.5 text-base font-black uppercase tracking-wide text-[#1B103A] shadow-[0_5px_0_#2B6CB0] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Entrar</span>
                <ArrowRight className="h-5 w-5 stroke-[2.8]" />
              </button>
            </div>
          </form>

          {/* Guía rápida visual */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-[#C1B3F1]/30 bg-[#4B65D4]/30 p-3 text-center backdrop-blur-xs">
              <Volume2 className="mx-auto h-5 w-5 text-[#6BBBF6]" />
              <p className="mt-1 text-xs font-black text-white">1. Escucha o Mira</p>
              <p className="text-[10px] font-semibold text-[#C1B3F1]">El reto de la ronda</p>
            </div>
            <div className="rounded-2xl border border-[#C1B3F1]/30 bg-[#8B40F2]/30 p-3 text-center backdrop-blur-xs">
              <Mic className="mx-auto h-5 w-5 text-[#BC4AC6]" />
              <p className="mt-1 text-xs font-black text-white">2. Actúa</p>
              <p className="text-[10px] font-semibold text-[#C1B3F1]">Imita o dobla la escena</p>
            </div>
            <div className="rounded-2xl border border-[#C1B3F1]/30 bg-[#4B65D4]/30 p-3 text-center backdrop-blur-xs">
              <Sparkles className="mx-auto h-5 w-5 text-[#ADF1C6]" />
              <p className="mt-1 text-xs font-black text-white">3. Gana</p>
              <p className="text-[10px] font-semibold text-[#C1B3F1]">Sube al podio</p>
            </div>
          </div>
        </section>
      </main>

      {/* Suelo curvo decorativo inferior */}
      <div className="arcade-stage-floor pointer-events-none relative z-10 h-12 w-full rounded-t-[100%]" />

      <Footer version="v1.0.1" kofiUrl="https://ko-fi.com/ciel_tropical" />

      <ShopModal
        isOpen={isShopOpen}
        onClose={() => {
          setIsShopOpen(false);
          setCoinsBalance(getEconomyState().coins);
        }}
        playerName={playerName}
        playerAvatar={playerAvatar}
        onCosmeticsChanged={(nextEquipped) => {
          setCoinsBalance(getEconomyState().coins);
          onCosmeticsChanged?.(nextEquipped);
        }}
      />
    </div>
  );
}