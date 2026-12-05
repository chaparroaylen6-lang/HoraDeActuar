// src/components/cinema/CinemaScreen.jsx
import React from 'react';

export function CinemaScreen({
  videoRef,
  videoUrl,
  countdown = null,
  activeLine = null,
  activeCharacter = null,
  isRecording = false,
  onTimeUpdate,
  onLoadedMetadata,
  onEnded,
  controls = false,
}) {
  return (
    <div className="relative overflow-hidden rounded-t-3xl border-x-8 border-t-8 border-stone-900 bg-black shadow-2xl">
      {/* Cortinas laterales de sala de cine */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-rose-950 via-rose-900/70 to-transparent sm:w-14" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-rose-950 via-rose-900/70 to-transparent sm:w-14" />

      {/* Cenefa superior de terciopelo */}
      <div className="h-3 w-full bg-gradient-to-b from-rose-950 to-black" />

      {/* Contenedor 16:9 de la pantalla */}
      <div className="relative mx-auto flex aspect-video max-h-[430px] w-full items-center justify-center bg-stone-950">
        {videoUrl ? (
          <video
            ref={videoRef}
            src={videoUrl}
            muted // Siempre sin audio original
            playsInline
            controls={controls}
            onTimeUpdate={onTimeUpdate}
            onLoadedMetadata={onLoadedMetadata}
            onEnded={onEnded}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="px-6 text-center text-stone-500">
            <p className="text-sm font-bold">Pantalla de Cine en Espera</p>
            <p className="mt-1 text-xs">
              El anfitrión aún no ha cargado el video de la escena.
            </p>
          </div>
        )}

        {/* Indicador REC en cabina */}
        {isRecording && (
          <div className="absolute right-6 top-4 z-20 flex items-center gap-2 rounded-full bg-red-600/90 px-3.5 py-1 text-xs font-black tracking-wider text-white shadow-lg">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-white" />
            GRABANDO VOZ
          </div>
        )}

        {/* Overlay de Cuenta Regresiva (3, 2, 1...) */}
        {countdown !== null && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 backdrop-blur-xs">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
              Prepárate para hablar
            </span>
            <span className="mt-1 text-7xl font-black text-white drop-shadow-[0_0_25px_rgba(251,191,36,0.8)]">
              {countdown}
            </span>
          </div>
        )}

        {/* Subtítulo / Guion Karaoke en la parte inferior de la pantalla */}
        {activeLine && (
          <div className="pointer-events-none absolute inset-x-6 bottom-5 z-20 flex flex-col items-center text-center">
            {activeCharacter && (
              <span
                className="mb-1 rounded-full px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white shadow"
                style={{ backgroundColor: activeCharacter.color }}
              >
                {activeCharacter.name}
              </span>
            )}
            <div className="max-w-2xl rounded-2xl border border-white/15 bg-black/80 px-5 py-2.5 text-base font-extrabold text-white shadow-xl backdrop-blur-sm sm:text-lg">
              "{activeLine.dialogue}"
            </div>
          </div>
        )}
      </div>
    </div>
  );
}