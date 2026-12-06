// src/components/lobby/PartyLobby.jsx
import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  UserPen,
  Play,
  LogOut,
  Users,
  SlidersHorizontal,
  Sparkles,
  Music,
  Upload,
  PackagePlus,
  Trash2,
  X,
} from 'lucide-react';
import { StagePedestal, EmptyStageSlot } from './StagePedestal';
import { LobbySettingsModal } from './LobbySettingsModal';
import { DEFAULT_AUDIOS } from '../../utils/defaultAudios';

const QUICK_EMOTES = [
  { emoji: '👋', text: '¡Hola!' },
  { emoji: '🎤', text: '¡Calentando voz!' },
  { emoji: '🔥', text: '¡A ganar!' },
  { emoji: '😂', text: '¡Jajaja!' },
];

function StageMicIllustration() {
  return (
    <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" aria-hidden="true">
      <circle cx="18" cy="18" r="17" fill="#FBBF24" stroke="#FEF08A" strokeWidth="2" />
      <rect x="14" y="8" width="8" height="12" rx="4" fill="#311042" />
      <path d="M11 16C11 20 14 23 18 23C22 23 25 20 25 16" stroke="#311042" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <line x1="18" y1="23" x2="18" y2="28" stroke="#311042" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="14" y1="28" x2="22" y2="28" stroke="#311042" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function PartyLobby({
  roomCode = 'ACTUAR',
  players = [],
  localPlayerId,
  hostId,
  maxPlayers = 10,
  minPlayersToStart = 2,
  settings = { totalRounds: 4, recordSeconds: 12, wheelEnabled: true },
  audioPool: externalAudioPool,
  onUpdateAudioPool,
  incomingReaction = null,
  onToggleReady,
  onStartGame,
  onEditAvatar,
  onLeaveRoom,
  onCopyRoomCode,
  onUpdateSettings,
  onSendQuickEmote,
}) {
  const [copied, setCopied] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const [internalAudioPool, setInternalAudioPool] = useState(DEFAULT_AUDIOS);
  const [reactionsMap, setReactionsMap] = useState({});

  const audioPool = externalAudioPool ?? internalAudioPool;
  const setAudioPool = (updater) => {
    const next = typeof updater === 'function' ? updater(audioPool) : updater;
    if (onUpdateAudioPool) {
      onUpdateAudioPool(next);
    } else {
      setInternalAudioPool(next);
    }
  };

  const localPlayer = players.find((p) => p.id === localPlayerId);
  const isHost = Boolean(hostId && localPlayerId === hostId);
  const isLocalReady = Boolean(localPlayer?.isReady);

  const readyCount = players.filter((p) => p.isReady).length;
  const hasMinPlayers = players.length >= minPlayersToStart;
  const allReady = players.length > 0 && readyCount === players.length;
  const canStart = isHost && hasMinPlayers && allReady;

  useEffect(() => {
    if (!incomingReaction?.playerId) return;
    triggerBubble(incomingReaction.playerId, incomingReaction);
  }, [incomingReaction]);

  const triggerBubble = (playerId, emote) => {
    const bubbleId = emote.id || `${Date.now()}_${Math.random()}`;
    setReactionsMap((prev) => ({
      ...prev,
      [playerId]: { ...emote, id: bubbleId },
    }));

    setTimeout(() => {
      setReactionsMap((prev) => {
        if (prev[playerId]?.id !== bubbleId) return prev;
        const copy = { ...prev };
        delete copy[playerId];
        return copy;
      });
    }, 2600);
  };

  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard && roomCode) {
        await navigator.clipboard.writeText(roomCode);
      }
    } catch {
      // Silencioso
    }
    setCopied(true);
    onCopyRoomCode?.(roomCode);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEmoteClick = (emote) => {
    if (localPlayerId) {
      triggerBubble(localPlayerId, emote);
    }
    onSendQuickEmote?.(emote);
  };

  const handleUploadLocalAudio = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const title = file.name.replace(/\.[^/.]+$/, '');
    setAudioPool((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title,
        ownerId: localPlayerId,
        ownerName: localPlayer?.name || 'Jugador',
        url: objectUrl,
      },
    ]);
    e.target.value = '';
  };

  const handleLoadPresetPack = () => {
    const existingIds = new Set(audioPool.map((a) => a.id));
    const toAdd = DEFAULT_AUDIOS.filter((a) => !existingIds.has(a.id));
    setAudioPool((prev) => [...prev, ...toAdd]);
  };

  const emptySlotsCount = Math.max(0, Math.min(maxPlayers, 6) - players.length);
  const avatarSize = players.length >= 5 ? 124 : 148;

  return (
    <div className="lobby-stage-bg relative flex min-h-screen w-full flex-col justify-between overflow-hidden text-white">
      {/* Partículas decorativas flotantes del estudio */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="lobby-particle absolute left-[12%] top-[22%] text-2xl opacity-30">✦</span>
        <span
          className="lobby-particle absolute right-[16%] top-[26%] text-xl opacity-30"
          style={{ animationDelay: '1.4s' }}
        >
          ♪
        </span>
        <span
          className="lobby-particle absolute left-[24%] top-[42%] text-lg opacity-25"
          style={{ animationDelay: '2.6s' }}
        >
          ★
        </span>
        <span
          className="lobby-particle absolute right-[25%] top-[38%] text-2xl opacity-25"
          style={{ animationDelay: '0.8s' }}
        >
          ♫
        </span>
      </div>

      {/* ZONA 1: BARRA SUPERIOR */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-indigo-950/55 px-4 py-3 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <StageMicIllustration />
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-pink-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                {settings.gameMode === 'dubbing' ? 'Modo Doblaje' : 'Modo Imitación'}
              </span>
              <span className="flex items-center gap-1 text-xs font-bold text-purple-200">
                <Users className="h-3.5 w-3.5 text-amber-300" />
                {players.length}/{maxPlayers}
              </span>
            </div>
            <h1 className="text-lg font-black tracking-tight text-white sm:text-xl">
              Sala de Espera
            </h1>
          </div>
        </div>

        {/* Código de Sala Copiable */}
        <div className="flex items-center gap-2 rounded-2xl border-2 border-amber-300/50 bg-indigo-900/90 px-3.5 py-1.5 shadow-lg">
          <div className="text-left">
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
              Código de sala
            </span>
            <span className="font-mono text-lg font-black tracking-widest text-white sm:text-xl">
              {roomCode}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className={`lobby-btn-3d ml-2 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black uppercase transition-colors ${
              copied
                ? 'bg-emerald-500 text-white shadow-[0_3px_0_#065F46]'
                : 'bg-amber-400 text-amber-950 shadow-[0_3px_0_#B45309]'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 stroke-[3]" />
                ¡Copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar
              </>
            )}
          </button>
        </div>

        {/* Acciones de Avatar, Audios, Reglas y Salir */}
        <div className="flex items-center gap-2">
          {settings.gameMode !== 'dubbing' && (
            <button
              type="button"
              onClick={() => setAudioModalOpen(true)}
              className="lobby-btn-3d flex items-center gap-1.5 rounded-2xl border border-emerald-300/40 bg-emerald-600/85 px-3 py-2 text-xs font-black text-white shadow-[0_3px_0_#065F46]"
            >
              <Music className="h-4 w-4" />
              <span>Audios ({audioPool.length})</span>
            </button>
          )}

          {onEditAvatar && (
            <button
              type="button"
              onClick={onEditAvatar}
              className="lobby-btn-3d flex items-center gap-2 rounded-2xl border-2 border-purple-300/40 bg-purple-600 px-3.5 py-2 text-xs font-black text-white shadow-[0_3px_0_#4C1D95] sm:text-sm"
            >
              <UserPen className="h-4 w-4" />
              <span>Editar Avatar</span>
            </button>
          )}

          {isHost && onUpdateSettings && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="lobby-btn-3d flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-extrabold text-purple-100 hover:bg-white/20"
              title="Configurar reglas de partida"
            >
              <SlidersHorizontal className="h-4 w-4 text-amber-300" />
              <span className="hidden md:inline">Reglas</span>
            </button>
          )}

          {onLeaveRoom && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="lobby-btn-3d flex items-center gap-1.5 rounded-2xl border border-rose-400/30 bg-rose-500/20 px-3 py-2 text-xs font-extrabold text-rose-200 hover:bg-rose-500/35"
              title="Salir de la sala"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          )}
        </div>
      </header>

      {/* ZONA 2: ESCENARIO CENTRAL */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-end px-4 pt-6">
        <div className="mb-auto mt-1 flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-indigo-950/60 px-4 py-1.5 text-xs font-bold text-purple-200 backdrop-blur-xs">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>{settings.totalRounds ?? 4} Rondas</span>
          <span className="opacity-40">•</span>
          <span>Duración sincronizada con cada audio</span>
          {settings.wheelEnabled !== false && (
            <>
              <span className="opacity-40">•</span>
              <span className="text-amber-300">Ruleta activa</span>
            </>
          )}
        </div>

        {settings.gameMode === 'imitation' && (
          <div className="mb-4 flex w-full max-w-3xl flex-col gap-2 rounded-2xl border border-[#C1B3F1]/25 bg-white/5 p-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#C1B3F1]">
              <span>⏱️ Tiempo para escuchar y grabar</span>
              <span className="rounded-full bg-[#ADF1C6]/15 px-2.5 py-0.5 font-mono text-[#ADF1C6]">
                {Math.max(60, Number(settings.recordSeconds) || 60)}s
              </span>
            </div>

            {localPlayerId === hostId ? (
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: '1 min', value: 60 },
                  { label: '1:30 min', value: 90 },
                  { label: '2 min', value: 120 },
                  { label: '3 min', value: 180 },
                ].map((preset) => {
                  const isSelected =
                    (Number(settings.recordSeconds) || 60) === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          recordSeconds: preset.value,
                        })
                      }
                      className={`rounded-xl border px-3 py-1.5 text-xs font-black transition-transform hover:scale-105 ${
                        isSelected
                          ? 'border-white bg-[#6BBBF6] text-[#150C34]'
                          : 'border-white/20 bg-white/10 text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={60}
                    max={600}
                    step={5}
                    value={settings.recordSeconds ?? 60}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      onUpdateSettings({
                        ...settings,
                        recordSeconds: Number.isFinite(raw) ? raw : 60,
                      });
                    }}
                    onBlur={(e) => {
                      const clamped = Math.max(60, Number(e.target.value) || 60);
                      onUpdateSettings({
                        ...settings,
                        recordSeconds: clamped,
                      });
                    }}
                    className="w-20 rounded-xl border border-[#C1B3F1]/40 bg-[#150C34] px-2.5 py-1.5 text-center text-xs font-black text-white focus:border-[#ADF1C6] focus:outline-none"
                    aria-label="Segundos personalizados (mínimo 60)"
                  />
                  <span className="text-[11px] font-bold text-[#C1B3F1]/80">seg</span>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[#C1B3F1]/75">
                Configurado por el anfitrión (mínimo 60 segundos)
              </p>
            )}
          </div>
        )}

        {settings.gameMode === 'imitation' && (
          <label className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3 py-2 text-sm">
            <span>🗳️ Votación al final de cada ronda</span>
            <input
              type="checkbox"
              disabled={localPlayerId !== hostId}
              checked={settings.votingEnabled !== false}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  votingEnabled: e.target.checked,
                })
              }
            />
          </label>
        )}

        <div className="relative z-20 mx-auto flex w-full max-w-6xl flex-wrap items-end justify-center gap-2 pb-6 sm:gap-5 md:gap-7">
          {players.map((player, index) => (
            <StagePedestal
              key={player.id}
              player={player}
              isHost={player.id === hostId}
              isLocal={player.id === localPlayerId}
              avatarSize={avatarSize}
              idleDelay={index * 0.35}
              activeReaction={reactionsMap[player.id] || null}
            />
          ))}

          {Array.from({ length: emptySlotsCount }).map((_, idx) => (
            <EmptyStageSlot
              key={`empty_${idx}`}
              onInvite={handleCopyCode}
              compact={players.length >= 5}
            />
          ))}
        </div>

        <div className="lobby-stage-floor pointer-events-none absolute inset-x-0 bottom-0 h-28 rounded-t-[100%] border-t-2 border-purple-300/35" />
      </main>

      {/* ZONA 3: CONSOLA INFERIOR */}
      <footer className="relative z-30 border-t border-white/15 bg-[#150C34]/90 px-4 py-4 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="mr-1 text-xs font-extrabold uppercase tracking-wider text-purple-300">
              Reaccionar:
            </span>
            {QUICK_EMOTES.map((emote) => (
              <button
                key={emote.text}
                type="button"
                onClick={() => handleEmoteClick(emote)}
                className="lobby-btn-3d flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_rgba(0,0,0,0.35)] hover:bg-white/20"
              >
                <span className="text-base leading-none">{emote.emoji}</span>
                <span>{emote.text}</span>
              </button>
            ))}
          </div>

          <div className="flex w-full flex-col items-center gap-2.5 sm:w-auto sm:flex-row">
            <p className="text-center text-xs font-bold text-purple-200 sm:mr-2 sm:text-right">
              {!hasMinPlayers
                ? `Se necesitan al menos ${minPlayersToStart} jugadores`
                : allReady
                ? '¡Todos listos para salir a escena!'
                : `Jugadores listos: ${readyCount} de ${players.length}`}
            </p>

            {localPlayer && onToggleReady && (
              <button
                type="button"
                onClick={() => onToggleReady(!isLocalReady)}
                className={`lobby-btn-3d flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-black uppercase tracking-wide sm:w-auto ${
                  isLocalReady
                    ? 'border-2 border-emerald-200 bg-emerald-500 text-white shadow-[0_4px_0_#065F46]'
                    : 'border-2 border-amber-200 bg-amber-400 text-amber-950 shadow-[0_4px_0_#B45309]'
                }`}
              >
                <Check className="h-5 w-5 stroke-[3]" />
                {isLocalReady ? '¡Estoy Listo!' : 'Marcar Listo'}
              </button>
            )}

            {isHost && onStartGame && (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className={`lobby-btn-3d flex w-full items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-black uppercase tracking-wide sm:w-auto ${
                  canStart
                    ? 'border-2 border-pink-200 bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-[0_4px_0_#9F1239]'
                    : 'cursor-not-allowed border border-white/10 bg-white/10 text-white/40'
                }`}
              >
                <Play className="h-5 w-5 fill-current" />
                ¡Empezar Show!
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Modal rápido del Banco de Audios desde la Sala de Espera */}
      {audioModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl border-2 border-purple-400/40 bg-[#1B103A] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-lg font-black">Banco de Audios ({audioPool.length})</h3>
                <p className="text-xs text-purple-200">
                  Carga el paquete predeterminado con un clic o añade tus propios audios.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAudioModalOpen(false)}
                className="rounded-xl bg-white/10 p-2 text-purple-200 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadPresetPack}
                className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-purple-500"
              >
                <PackagePlus className="h-4 w-4" />
                Cargar paquete predeterminado
              </button>

              <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400">
                <Upload className="h-4 w-4" />
                Subir audio propio
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleUploadLocalAudio}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
              {audioPool.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">{item.title}</p>
                    <p className="text-[11px] text-purple-300">{item.ownerName}</p>
                  </div>
                  <audio controls src={item.url} className="h-8 w-36" />
                  <button
                    type="button"
                    onClick={() =>
                      setAudioPool((prev) => prev.filter((a) => a.id !== item.id))
                    }
                    className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal de configuración */}
      <LobbySettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
      />
    </div>
  );
}