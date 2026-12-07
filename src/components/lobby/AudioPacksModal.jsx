// src/components/lobby/AudioPacksModal.jsx
import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Download,
  Plus,
  Trash2,
  Play,
  Pause,
  Package,
  Music,
  FileText,
  Check,
  AlertCircle,
} from 'lucide-react';
import {
  IMITATION_CATEGORIES,
  buildDefaultAudioPool,
} from '../../utils/defaultAudios';
import { uploadCustomChallengeAudio } from '../../utils/imitationGameLogic';
import {
  createAndDownloadAudioPack,
  importAudioPackFromFile,
  getSavedAudioPacks,
  deleteSavedAudioPack,
} from '../../utils/audioPackManager';

const PACK_EMOJIS = ['🎙️', '😂', '🎭', '🔥', '💀', '🐶', '🎬', '🎵', '😱', '👑'];

export function AudioPacksModal({
  isOpen,
  onClose,
  roomCode,
  playerName = 'Jugador',
  baseAudios = [],
  onAudiosUpdated,
}) {
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'load' | 'create'
  const [savedPacks, setSavedPacks] = useState(() => getSavedAudioPacks());
  const [allAudios, setAllAudios] = useState(() =>
    buildDefaultAudioPool(baseAudios)
  );
  const [playingId, setPlayingId] = useState(null);
  const previewAudioRef = useRef(null);

  // Estado pestaña "Cargar"
  const [loadStatus, setLoadStatus] = useState({ type: '', message: '' });
  const [isImportingPack, setIsImportingPack] = useState(false);

  // Estado carga de audio individual
  const [singleFile, setSingleFile] = useState(null);
  const [singleTitle, setSingleTitle] = useState('');
  const [singleCategory, setSingleCategory] = useState('Frases graciosas');
  const [singleTranscript, setSingleTranscript] = useState('');
  const [isUploadingSingle, setIsUploadingSingle] = useState(false);

  // Estado pestaña "Crear y descargar paquete"
  const [packName, setPackName] = useState('');
  const [packDescription, setPackDescription] = useState('');
  const [draftItems, setDraftItems] = useState([
    {
      tempId: 'draft-1',
      file: null,
      title: '',
      category: 'Frases graciosas',
      emoji: '🎙️',
      transcript: '',
    },
  ]);
  const [isBuildingPack, setIsBuildingPack] = useState(false);
  const [buildProgress, setBuildProgress] = useState('');
  const [createStatus, setCreateStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    if (isOpen) {
      setSavedPacks(getSavedAudioPacks());
      setAllAudios(buildDefaultAudioPool(baseAudios));
    } else if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setPlayingId(null);
    }
  }, [isOpen, baseAudios]);

  if (!isOpen) return null;

  const refreshPoolAndNotify = (newlyAddedAudios = []) => {
    const refreshed = buildDefaultAudioPool(baseAudios);
    setAllAudios(refreshed);
    setSavedPacks(getSavedAudioPacks());
    onAudiosUpdated?.(refreshed, newlyAddedAudios);
  };

  const handleTogglePreview = (audioItem) => {
    const el = previewAudioRef.current;
    if (!el || !audioItem?.url) return;

    if (playingId === audioItem.id) {
      el.pause();
      el.currentTime = 0;
      setPlayingId(null);
    } else {
      el.src = audioItem.url;
      el.currentTime = 0;
      el.play()
        .then(() => setPlayingId(audioItem.id))
        .catch(() => setPlayingId(null));
    }
  };

  // --- Handlers Pestaña CARGAR ---
  const handleImportPackFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsImportingPack(true);
    setLoadStatus({ type: '', message: '' });
    try {
      const importedPack = await importAudioPackFromFile(file);
      refreshPoolAndNotify(importedPack.audios);
      setLoadStatus({
        type: 'success',
        message: `¡Paquete "${importedPack.packName}" cargado con ${importedPack.audios.length} audios!`,
      });
    } catch (err) {
      setLoadStatus({
        type: 'error',
        message: err.message || 'No se pudo cargar el paquete.',
      });
    } finally {
      setIsImportingPack(false);
    }
  };

  const handleUploadSingleAudio = async (e) => {
    e.preventDefault();
    if (!singleFile || isUploadingSingle) return;

    setIsUploadingSingle(true);
    setLoadStatus({ type: '', message: '' });
    try {
      const entry = await uploadCustomChallengeAudio({
        file: singleFile,
        title: singleTitle,
        category: singleCategory,
        transcript: singleTranscript,
        roomCode,
        uploaderName: playerName,
      });

      if (entry) {
        refreshPoolAndNotify([entry]);
        setSingleFile(null);
        setSingleTitle('');
        setSingleTranscript('');
        setLoadStatus({
          type: 'success',
          message: `Audio "${entry.title}" agregado al catálogo.`,
        });
      }
    } catch {
      setLoadStatus({
        type: 'error',
        message: 'Error al subir el audio individual.',
      });
    } finally {
      setIsUploadingSingle(false);
    }
  };

  const handleDeletePack = (packId) => {
    deleteSavedAudioPack(packId);
    refreshPoolAndNotify([]);
  };

  // --- Handlers Pestaña CREAR PAQUETE ---
  const addDraftRow = () => {
    setDraftItems((prev) => [
      ...prev,
      {
        tempId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        file: null,
        title: '',
        category: 'Frases graciosas',
        emoji: PACK_EMOJIS[prev.length % PACK_EMOJIS.length],
        transcript: '',
      },
    ]);
  };

  const updateDraftRow = (tempId, patch) => {
    setDraftItems((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, ...patch } : row))
    );
  };

  const removeDraftRow = (tempId) => {
    setDraftItems((prev) =>
      prev.length > 1 ? prev.filter((row) => row.tempId !== tempId) : prev
    );
  };

  const handleCreateAndDownloadPack = async (e) => {
    e.preventDefault();
    const validRows = draftItems.filter((r) => r.file);
    if (!packName.trim() || validRows.length === 0 || isBuildingPack) {
      setCreateStatus({
        type: 'error',
        message: 'Poné un nombre al paquete y seleccioná al menos 1 archivo de audio.',
      });
      return;
    }

    setIsBuildingPack(true);
    setCreateStatus({ type: '', message: '' });

    try {
      const createdPack = await createAndDownloadAudioPack({
        packName,
        authorName: playerName,
        description: packDescription,
        draftItems: validRows,
        onProgress: (curr, total) =>
          setBuildProgress(`Subiendo audio ${curr} de ${total}...`),
      });

      refreshPoolAndNotify(createdPack.audios);
      setCreateStatus({
        type: 'success',
        message: `¡Paquete "${createdPack.packName}" descargado (${createdPack.audios.length} audios) y cargado en tu catálogo!`,
      });
      setPackName('');
      setPackDescription('');
      setDraftItems([
        {
          tempId: `draft-${Date.now()}`,
          file: null,
          title: '',
          category: 'Frases graciosas',
          emoji: '🎙️',
          transcript: '',
        },
      ]);
    } catch (err) {
      setCreateStatus({
        type: 'error',
        message: err.message || 'Ocurrió un error al crear el paquete.',
      });
    } finally {
      setIsBuildingPack(false);
      setBuildProgress('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A051C]/85 p-3 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <audio ref={previewAudioRef} onEnded={() => setPlayingId(null)} />

      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-[#C1B3F1]/35 bg-[#1B103A] text-white shadow-2xl">
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-[#C1B3F1]/20 bg-[#150C34] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Package className="h-6 w-6 text-[#ADF1C6]" />
            <div>
              <h2 className="text-lg font-black text-white">
                Banco y Paquetes de Audios ({allAudios.length})
              </h2>
              <p className="text-xs text-[#C1B3F1]">
                Cargá paquetes compartidos por amigos o creá y descargá los tuyos
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/20 bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="flex flex-wrap gap-2 border-b border-[#C1B3F1]/20 bg-[#150C34]/60 px-5 py-3">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
              activeTab === 'catalog'
                ? 'bg-[#6BBBF6] text-[#150C34]'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Music className="h-4 w-4" />
            <span>Audios activos ({allAudios.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('load')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
              activeTab === 'load'
                ? 'bg-[#ADF1C6] text-[#150C34]'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Upload className="h-4 w-4" />
            <span>Cargar paquete / audio</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
              activeTab === 'create'
                ? 'bg-[#FFD166] text-[#150C34]'
                : 'bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Download className="h-4 w-4" />
            <span>Crear y descargar paquete</span>
          </button>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* ================================================================
              TAB 1: CATÁLOGO ACTIVO Y PAQUETES IMPORTADOS
             ================================================================ */}
          {activeTab === 'catalog' && (
            <>
              {savedPacks.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#FFD166]">
                    Paquetes cargados en este dispositivo ({savedPacks.length})
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {savedPacks.map((pack) => (
                      <div
                        key={pack.packId}
                        className="flex items-center justify-between rounded-2xl border border-[#FFD166]/40 bg-[#FFD166]/10 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-black text-white">
                            📦 {pack.packName}
                          </p>
                          <p className="text-[11px] text-[#C1B3F1]">
                            Por {pack.author} · {pack.audios?.length || 0} audios
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeletePack(pack.packId)}
                          className="rounded-xl bg-red-500/20 p-2 text-red-300 hover:bg-red-500/35"
                          title="Eliminar paquete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-[#C1B3F1]">
                  Todos los desafíos disponibles
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {allAudios.map((audio) => (
                    <div
                      key={audio.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span>{audio.emoji || '🎙️'}</span>
                          <p className="truncate text-sm font-extrabold text-white">
                            {audio.title}
                          </p>
                        </div>
                        <p className="text-[11px] text-[#C1B3F1]">
                          {audio.category}
                          {audio.packName ? ` · 📦 ${audio.packName}` : ''}
                        </p>
                        {audio.transcript && (
                          <p className="mt-1 truncate text-[11px] italic text-[#ADF1C6]">
                            “{audio.transcript}”
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTogglePreview(audio)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6BBBF6] text-[#150C34]"
                      >
                        {playingId === audio.id ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              TAB 2: CARGAR PAQUETE (.JSON) O AUDIO SUELTO
             ================================================================ */}
          {activeTab === 'load' && (
            <div className="space-y-5">
              {loadStatus.message && (
                <div
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold ${
                    loadStatus.type === 'success'
                      ? 'border-[#ADF1C6] bg-[#ADF1C6]/15 text-[#ADF1C6]'
                      : 'border-red-400 bg-red-500/15 text-red-200'
                  }`}
                >
                  {loadStatus.type === 'success' ? (
                    <Check className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{loadStatus.message}</span>
                </div>
              )}

              {/* Bloque A: Importar archivo de paquete (.hda.json / .json) */}
              <div className="rounded-2xl border-2 border-dashed border-[#ADF1C6]/50 bg-[#ADF1C6]/10 p-5 text-center">
                <Package className="mx-auto mb-2 h-9 w-9 text-[#ADF1C6]" />
                <h3 className="text-base font-black text-white">
                  Importar Paquete de Audios (.hda.json / .json)
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-[#C1B3F1]">
                  Seleccioná un archivo de paquete creado por vos o enviado por un
                  amigo para sumar todos sus audios y transcripciones al instante.
                </p>

                <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-white/80 bg-[#ADF1C6] px-5 py-2.5 text-xs font-black uppercase tracking-wide text-[#150C34] shadow-[0_4px_0_#2F855A] hover:scale-[1.02]">
                  <Upload className="h-4 w-4" />
                  <span>
                    {isImportingPack
                      ? 'Cargando paquete...'
                      : 'Seleccionar archivo de paquete'}
                  </span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    disabled={isImportingPack}
                    onChange={handleImportPackFile}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Bloque B: Cargar un audio suelto */}
              <form
                onSubmit={handleUploadSingleAudio}
                className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4"
              >
                <h3 className="text-sm font-black text-[#6BBBF6]">
                  O cargar un audio individual (.mp3, .wav, .ogg)
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="file"
                    accept="audio/*"
                    required
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setSingleFile(f);
                      if (f && !singleTitle) {
                        setSingleTitle(f.name.replace(/\.[^/.]+$/, ''));
                      }
                    }}
                    className="rounded-xl border border-[#C1B3F1]/30 bg-[#150C34] px-3 py-2 text-xs text-white"
                  />

                  <input
                    type="text"
                    required
                    maxLength={65}
                    value={singleTitle}
                    onChange={(e) => setSingleTitle(e.target.value)}
                    placeholder="Nombre del audio"
                    className="rounded-xl border border-[#C1B3F1]/30 bg-[#150C34] px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={singleCategory}
                    onChange={(e) => setSingleCategory(e.target.value)}
                    className="rounded-xl border border-[#C1B3F1]/30 bg-[#150C34] px-3 py-2 text-xs text-white"
                  >
                    {IMITATION_CATEGORIES.filter((c) => c !== 'Todas').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    maxLength={200}
                    value={singleTranscript}
                    onChange={(e) => setSingleTranscript(e.target.value)}
                    placeholder="Transcripción: ¿qué dice el audio?"
                    className="rounded-xl border border-[#C1B3F1]/30 bg-[#150C34] px-3 py-2 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!singleFile || isUploadingSingle}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6BBBF6] px-4 py-2 text-xs font-black text-[#150C34] disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" />
                  <span>
                    {isUploadingSingle ? 'Subiendo...' : 'Agregar audio al catálogo'}
                  </span>
                </button>
              </form>
            </div>
          )}

          {/* ================================================================
              TAB 3: CREAR Y DESCARGAR PAQUETE DE AUDIOS
             ================================================================ */}
          {activeTab === 'create' && (
            <form onSubmit={handleCreateAndDownloadPack} className="space-y-4">
              {createStatus.message && (
                <div
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold ${
                    createStatus.type === 'success'
                      ? 'border-[#ADF1C6] bg-[#ADF1C6]/15 text-[#ADF1C6]'
                      : 'border-red-400 bg-red-500/15 text-red-200'
                  }`}
                >
                  {createStatus.type === 'success' ? (
                    <Check className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{createStatus.message}</span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#FFD166]">
                    Nombre del paquete *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={packName}
                    onChange={(e) => setPackName(e.target.value)}
                    placeholder="Ej: Memes Argentinos Vol. 2"
                    className="w-full rounded-xl border border-[#C1B3F1]/35 bg-[#150C34] px-3 py-2 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#C1B3F1]">
                    Descripción corta (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={90}
                    value={packDescription}
                    onChange={(e) => setPackDescription(e.target.value)}
                    placeholder="Ej: Los mejores audios virales para imitar"
                    className="w-full rounded-xl border border-[#C1B3F1]/35 bg-[#150C34] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-[#C1B3F1]">
                    Audios del paquete ({draftItems.length})
                  </span>
                  <button
                    type="button"
                    onClick={addDraftRow}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-black text-[#ADF1C6] hover:bg-white/20"
                  >
                    <Plus className="h-4 w-4" /> Agregar otro audio
                  </button>
                </div>

                {draftItems.map((row, index) => (
                  <div
                    key={row.tempId}
                    className="space-y-2.5 rounded-2xl border border-[#C1B3F1]/25 bg-[#150C34]/80 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#FFD166]">
                        Audio #{index + 1}
                      </span>
                      {draftItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDraftRow(row.tempId)}
                          className="text-xs font-bold text-red-300 hover:text-red-200"
                        >
                          Quitar
                        </button>
                      )}
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="file"
                        accept="audio/*"
                        required
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null;
                          updateDraftRow(row.tempId, {
                            file: f,
                            title:
                              row.title ||
                              (f ? f.name.replace(/\.[^/.]+$/, '') : ''),
                          });
                        }}
                        className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white"
                      />

                      <input
                        type="text"
                        required
                        maxLength={65}
                        value={row.title}
                        onChange={(e) =>
                          updateDraftRow(row.tempId, { title: e.target.value })
                        }
                        placeholder="Título del desafío"
                        className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white"
                      />
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-[1fr_auto]">
                      <select
                        value={row.category}
                        onChange={(e) =>
                          updateDraftRow(row.tempId, { category: e.target.value })
                        }
                        className="rounded-xl border border-white/15 bg-[#1B103A] px-3 py-1.5 text-xs text-white"
                      >
                        {IMITATION_CATEGORIES.filter((c) => c !== 'Todas').map(
                          (cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          )
                        )}
                      </select>

                      <select
                        value={row.emoji}
                        onChange={(e) =>
                          updateDraftRow(row.tempId, { emoji: e.target.value })
                        }
                        className="rounded-xl border border-white/15 bg-[#1B103A] px-2.5 py-1.5 text-sm"
                        aria-label="Ícono del audio"
                      >
                        {PACK_EMOJIS.map((em) => (
                          <option key={em} value={em}>
                            {em}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-[#FFD166]" />
                      <input
                        type="text"
                        maxLength={220}
                        value={row.transcript}
                        onChange={(e) =>
                          updateDraftRow(row.tempId, {
                            transcript: e.target.value,
                          })
                        }
                        placeholder="Transcripción (lo que dice el audio para leerlo al imitar)"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-center gap-2 pt-2">
                {buildProgress && (
                  <p className="text-xs font-bold text-[#ADF1C6]">
                    {buildProgress}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isBuildingPack}
                  className="inline-flex items-center gap-2 rounded-2xl border-2 border-white/80 bg-[#FFD166] px-6 py-3 text-xs font-black uppercase tracking-wide text-[#150C34] shadow-[0_4px_0_#B7791F] transition-transform hover:scale-[1.02] disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {isBuildingPack
                      ? 'Empaquetando y subiendo...'
                      : 'Crear y descargar paquete (.hda.json)'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}