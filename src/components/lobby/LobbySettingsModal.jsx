// src/components/lobby/LobbySettingsModal.jsx
import React from 'react';
import { X, Minus, Plus, Sparkles } from 'lucide-react';

export function LobbySettingsModal({ isOpen, onClose, settings, onUpdateSettings }) {
  if (!isOpen) return null;

  const rounds = settings?.totalRounds ?? 4;
  const recordSeconds = settings?.recordSeconds ?? 12;
  const wheelEnabled = settings?.wheelEnabled ?? true;

  const changeRounds = (delta) => {
    const next = Math.min(8, Math.max(2, rounds + delta));
    onUpdateSettings?.({ ...settings, totalRounds: next });
  };

  const changeSeconds = (delta) => {
    const next = Math.min(30, Math.max(5, recordSeconds + delta));
    onUpdateSettings?.({ ...settings, recordSeconds: next });
  };

  const toggleWheel = () => {
    onUpdateSettings?.({ ...settings, wheelEnabled: !wheelEnabled });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/70 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border-4 border-purple-300/40 bg-[#23144F] p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-400 text-amber-950 shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-lg font-black tracking-tight">Reglas del Show</h3>
              <p className="text-xs text-purple-200/80">Ajusta la partida antes de empezar</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/10 p-2 text-purple-200 hover:bg-white/20 hover:text-white"
            aria-label="Cerrar ajustes"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Cantidad de Rondas */}
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div>
              <p className="text-sm font-extrabold">Número de rondas</p>
              <p className="text-xs text-purple-200/75">Desafíos totales por partida</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => changeRounds(-1)}
                disabled={rounds <= 2}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 font-black hover:bg-purple-500 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-7 text-center text-lg font-black text-amber-300">{rounds}</span>
              <button
                type="button"
                onClick={() => changeRounds(1)}
                disabled={rounds >= 8}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 font-black hover:bg-purple-500 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Tiempo de grabación */}
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div>
              <p className="text-sm font-extrabold">Tiempo para imitar</p>
              <p className="text-xs text-purple-200/75">Segundos de grabación por turno</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => changeSeconds(-1)}
                disabled={recordSeconds <= 5}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 font-black hover:bg-purple-500 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-lg font-black text-amber-300">
                {recordSeconds}s
              </span>
              <button
                type="button"
                onClick={() => changeSeconds(1)}
                disabled={recordSeconds >= 30}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 font-black hover:bg-purple-500 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Ruleta de eventos */}
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <div>
              <p className="text-sm font-extrabold">Ruleta sorpresa</p>
              <p className="text-xs text-purple-200/75">Bonus y eventos entre rondas</p>
            </div>
            <button
              type="button"
              onClick={toggleWheel}
              className={`h-8 w-14 rounded-full p-1 transition-colors ${
                wheelEnabled ? 'bg-emerald-500' : 'bg-white/20'
              }`}
            >
              <div
                className={`h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                  wheelEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="lobby-btn-3d mt-6 w-full rounded-2xl bg-amber-400 py-3 text-sm font-black uppercase tracking-wide text-amber-950 shadow-[0_4px_0_#B45309]"
        >
          Listo
        </button>
      </div>
    </div>
  );
}
