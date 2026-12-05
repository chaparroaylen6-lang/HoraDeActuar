// src/components/cinema/ExportDubbingModal.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Download,
  Film,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { exportDubbedMp4 } from '../../utils/dubbingExporter';

export function ExportDubbingModal({ exportData, onClose }) {
  const [statusText, setStatusText] = useState('Preparando escena...');
  const [progress, setProgress] = useState(5);
  const [finalVideoUrl, setFinalVideoUrl] = useState(null);
  const [error, setError] = useState(null);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (!exportData || hasStartedRef.current) return;
    hasStartedRef.current = true;

    exportDubbedMp4({
      videoFile: exportData.videoFile,
      videoUrl: exportData.videoUrl,
      scriptLines: exportData.scriptLines,
      recordings: exportData.recordings,
      onStatusChange: setStatusText,
      onProgress: setProgress,
    })
      .then(({ mp4Url }) => {
        setFinalVideoUrl(mp4Url);
      })
      .catch((err) => {
        console.error(err);
        setError(
          'Ocurrió un error al renderizar el video. Verifica que el archivo original no esté dañado.'
        );
      });
  }, [exportData]);

  // Liberar la URL del Blob al cerrar el modal
  const handleClose = () => {
    if (finalVideoUrl) {
      URL.revokeObjectURL(finalVideoUrl);
    }
    onClose();
  };

  if (!exportData) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-stone-100 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-amber-400" />
            <h3 className="text-base font-extrabold">Estudio de Exportación MP4</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 space-y-5">
          {!finalVideoUrl && !error && (
            <div className="space-y-4 py-6 text-center">
              <Loader2 className="mx-auto h-11 w-11 animate-spin text-amber-600" />
              <div>
                <p className="text-sm font-extrabold text-stone-800">{statusText}</p>
                <p className="mt-1 text-xs text-stone-500">
                  Todo el procesamiento ocurre gratis dentro de tu navegador.
                </p>
              </div>

              {/* Barra de progreso */}
              <div className="mx-auto max-w-md space-y-1.5">
                <div className="h-3 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-600 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="font-mono text-xs font-bold text-stone-500">{progress}%</p>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-center space-y-3">
              <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
              <p className="text-xs font-bold text-red-700">{error}</p>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white"
              >
                Cerrar
              </button>
            </div>
          )}

          {finalVideoUrl && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-900 border border-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <div className="text-xs">
                  <p className="font-extrabold">¡Video doblado generado con éxito!</p>
                  <p className="text-emerald-700">
                    El audio original fue eliminado y reemplazado por las voces de la sala.
                  </p>
                </div>
              </div>

              {/* Vista previa del MP4 final con sonido real */}
              <video
                src={finalVideoUrl}
                controls
                autoPlay
                className="aspect-video w-full rounded-2xl bg-black shadow-md"
              />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-bold text-stone-700 hover:bg-stone-50"
                >
                  Volver al Cine
                </button>

                <a
                  href={finalVideoUrl}
                  download={`doblaje_sala_${Date.now()}.mp4`}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg hover:bg-emerald-700"
                >
                  <Download className="h-4 w-4" />
                  Descargar MP4 Final
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}