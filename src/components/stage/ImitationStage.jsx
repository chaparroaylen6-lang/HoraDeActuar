// src/components/stage/ImitationStage.jsx
import React, { useState, useRef } from 'react';
import {
  Mic,
  Square,
  Play,
  RotateCcw,
  Upload,
  Volume2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { AvatarRenderer } from '../avatar/AvatarRenderer';
import { MicrophoneStand } from './MicrophoneStand';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { usePlaybackLipSync } from '../../hooks/usePlaybackLipSync';

export function ImitationStage({ playerName, avatarConfig, onBack }) {
  // Estado para el audio de referencia (el que hay que imitar)
  const [targetAudioUrl, setTargetAudioUrl] = useState(null);
  const [targetAudioName, setTargetAudioName] = useState('');

  // Referencia al reproductor de la imitación grabada para animar la boca al escucharlo
  const imitationAudioRef = useRef(null);
  const isPlayingImitation = usePlaybackLipSync(imitationAudioRef);

  // Hook de grabación y detección de voz en tiempo real
  const {
    isRecording,
    isSpeaking,
    volume,
    elapsedSec,
    audioUrl: imitationUrl,
    error,
    startRecording,
    stopRecording,
    resetRecording,
  } = useVoiceRecorder({ maxDurationSec: 15, threshold: 16 });

  // El avatar abre la boca si estás hablando en vivo O si se está reproduciendo tu imitación
  const avatarMouthOpen = isSpeaking || isPlayingImitation;

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (targetAudioUrl) URL.revokeObjectURL(targetAudioUrl);
    setTargetAudioUrl(URL.createObjectURL(file));
    setTargetAudioName(file.name);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Barra superior */}
      <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-5 py-3 text-white shadow-lg">
        <button
          onClick={onBack}
          className="flex items-center gap-2 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al Lobby
        </button>

        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span className="text-sm font-extrabold tracking-wide">
            ESCENARIO DE IMITACIÓN
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isRecording ? 'animate-ping bg-red-500' : 'bg-emerald-400'
            }`}
          />
          <span className="text-xs font-semibold text-slate-300">
            {isRecording ? 'EN VIVO' : 'EN ESCENA'}
          </span>
        </div>
      </div>

      {/* ESCENARIO PRINCIPAL */}
      <div className="relative overflow-hidden rounded-3xl border-4 border-slate-800 bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 shadow-2xl">
        {/* Cortinas teatrales laterales */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-rose-950 via-rose-900/80 to-transparent sm:w-28" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-rose-950 via-rose-900/80 to-transparent sm:w-28" />

        {/* Foco de luz cenital (Spotlight) */}
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-full w-[420px] -translate-x-1/2 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse at 50% 15%, rgba(253, 224, 71, 0.45) 0%, rgba(253, 224, 71, 0.08) 55%, transparent 75%)',
          }}
        />

        {/* Cartel "ON AIR" arriba del escenario */}
        <div className="relative z-10 flex justify-center pt-5">
          <div
            className={`rounded-lg border-2 px-4 py-1 text-xs font-black tracking-[0.25em] transition-all ${
              isRecording
                ? 'border-red-400 bg-red-600/90 text-white shadow-[0_0_20px_rgba(239,68,68,0.8)]'
                : 'border-slate-700 bg-slate-900/80 text-slate-500'
            }`}
          >
            ON AIR
          </div>
        </div>

        {/* Área del Performer (Avatar + Micrófono enfrente) */}
        <div className="relative z-10 flex h-[375px] flex-col items-center justify-end pb-8">
          {/* Etiqueta con el nombre del jugador */}
          <div className="mb-1 rounded-full border border-white/15 bg-black/50 px-4 py-1 text-xs font-bold text-white backdrop-blur-sm">
            {playerName}
          </div>

          {/* Contenedor superpuesto: Avatar atrás, Micrófono delante */}
          <div className="relative flex items-end justify-center">
            <AvatarRenderer
              config={avatarConfig}
              isTalking={avatarMouthOpen}
              crop="full"
              size={205}
            />

            {/* Micrófono posicionado frente al avatar */}
            <div className="absolute bottom-1 z-20 translate-y-1">
              <MicrophoneStand
                isActive={isRecording || isPlayingImitation}
                isSpeaking={avatarMouthOpen}
                volume={isRecording ? volume : isPlayingImitation ? 55 : 0}
              />
            </div>
          </div>
        </div>

        {/* Tarima / Piso de madera del escenario */}
        <div className="relative h-12 w-full border-t-2 border-amber-700/50 bg-gradient-to-b from-amber-950 to-stone-950">
          <div
            className="mx-auto h-full w-72 opacity-35"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(253, 224, 71, 0.5), transparent 70%)',
            }}
          />
        </div>
      </div>

      {/* PANEL DE CONTROLES (Audio a imitar + Tu grabación) */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Tarjeta 1: Audio Original a Imitar */}
        <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-md">
          <div>
            <span className="inline-block rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-800">
              1. Audio a imitar
            </span>
            <h3 className="mt-2 text-lg font-extrabold text-stone-800">
              Escucha el audio original
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              En la partida real aquí llegará el audio de otro jugador. Sube un archivo corto para probarlo ahora.
            </p>
          </div>

          <div className="mt-4 space-y-3">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/50 px-4 py-3 text-xs font-bold text-purple-800 transition-colors hover:bg-purple-100/70">
              <Upload className="h-4 w-4" />
              {targetAudioName ? `Cambiar: ${targetAudioName}` : 'Subir audio (.mp3, .wav, .ogg)'}
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            {targetAudioUrl ? (
              <audio controls src={targetAudioUrl} className="h-10 w-full rounded-xl" />
            ) : (
              <div className="rounded-xl bg-stone-100 py-2.5 text-center text-xs font-medium text-stone-400">
                Ningún audio cargado todavía
              </div>
            )}
          </div>
        </div>

        {/* Tarjeta 2: Tu Micrófono e Imitación */}
        <div className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 shadow-md">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-block rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                2. Tu micrófono
              </span>
              {isRecording && (
                <span className="font-mono text-xs font-bold text-rose-600">
                  00:{String(elapsedSec).padStart(2, '0')} / 00:15
                </span>
              )}
            </div>
            <h3 className="mt-2 text-lg font-extrabold text-stone-800">
              Graba tu imitación
            </h3>

            {/* Medidor visual de volumen del micrófono */}
            <div className="mt-3 flex items-center gap-2.5">
              <Volume2 className={`h-4 w-4 ${isSpeaking ? 'text-rose-600' : 'text-stone-400'}`} />
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 transition-all duration-75"
                  style={{ width: `${volume}%` }}
                />
              </div>
            </div>

            {error && (
              <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs font-semibold text-red-600">
                {error}
              </p>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-sm font-extrabold text-white shadow-md transition-transform hover:bg-rose-700 active:scale-[0.99]"
              >
                <Mic className="h-4 w-4" />
                {imitationUrl ? 'Volver a grabar imitación' : 'Empezar a grabar'}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="flex w-full animate-pulse items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-extrabold text-white shadow-md"
              >
                <Square className="h-4 w-4 fill-red-500 text-red-500" />
                Detener grabación ({15 - elapsedSec}s)
              </button>
            )}

            {/* Reproductor sincronizado con la boca del avatar */}
            {imitationUrl && !isRecording && (
              <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 p-2">
                <button
                  type="button"
                  onClick={() => imitationAudioRef.current?.play()}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  Ver en escena
                </button>
                <audio
                  ref={imitationAudioRef}
                  controls
                  src={imitationUrl}
                  className="h-9 flex-1"
                />
                <button
                  type="button"
                  onClick={resetRecording}
                  title="Borrar grabación"
                  className="rounded-xl p-2 text-stone-500 hover:bg-stone-200"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}