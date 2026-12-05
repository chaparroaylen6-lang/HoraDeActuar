// src/components/cinema/CustomSceneCreator.jsx
import React, { useState, useRef } from 'react';
import { saveCustomScene } from '../../utils/dubbingStorage';

const PALETTE = ['#FF6B6B', '#4ECDC4', '#FFD166', '#A78BFA', '#F472B6', '#38BDF8'];

export function CustomSceneCreator({ onCreated, onClose }) {
  const [movieTitle, setMovieTitle] = useState('Escena Personalizada');
  const [sceneTitle, setSceneTitle] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [clipStart, setClipStart] = useState(0);
  const [clipEnd, setClipEnd] = useState('');

  const [characters, setCharacters] = useState([
    { id: 'custom-char-1', name: 'Personaje 1', color: PALETTE[0], avatarUrl: null },
    { id: 'custom-char-2', name: 'Personaje 2', color: PALETTE[1], avatarUrl: null },
  ]);

  const [script, setScript] = useState([]);
  const [saving, setSaving] = useState(false);
  const videoRef = useRef(null);

  const handleVideoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    if (!sceneTitle) {
      setSceneTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCoverUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleCharacterAvatarUpload = (charId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCharacters((prev) =>
        prev.map((c) =>
          c.id === charId ? { ...c, avatarUrl: String(reader.result || '') } : c
        )
      );
    };
    reader.readAsDataURL(file);
  };

  const handleAddCharacter = () => {
    const nextIdx = characters.length;
    setCharacters((prev) => [
      ...prev,
      {
        id: `custom-char-${Date.now()}`,
        name: `Personaje ${nextIdx + 1}`,
        color: PALETTE[nextIdx % PALETTE.length],
        avatarUrl: null,
      },
    ]);
  };

  const handleAddDialogue = () => {
    const current = videoRef.current ? Math.floor(videoRef.current.currentTime) : 0;
    const defaultChar = characters[0]?.name || '';
    setScript((prev) => [
      ...prev,
      {
        id: `cline-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        order: prev.length + 1,
        character: defaultChar,
        characters: defaultChar ? [defaultChar] : [],
        text: '',
        start: current,
        end: current + 3,
        type: 'normal',
      },
    ]);
  };

  const moveDialogue = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= script.length) return;
    const copy = [...script];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setScript(copy.map((item, idx) => ({ ...item, order: idx + 1 })));
  };

  const handleSaveCustomScene = async () => {
    if (!videoFile || !sceneTitle.trim()) {
      alert('Subí un video MP4 y escribí un nombre para la escena.');
      return;
    }

    setSaving(true);
    try {
      const id = `custom-scene-${Date.now()}`;
      const orderedScript = [...script]
        .sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
        .map((line, idx) => ({ ...line, order: idx + 1 }));

      const newScene = {
        id,
        movieTitle: movieTitle.trim() || 'Escena Personalizada',
        sceneTitle: sceneTitle.trim(),
        videoFileName: videoFile.name,
        videoUrl: videoPreviewUrl,
        coverUrl: coverUrl || null,
        clipStart: Number(clipStart) || 0,
        clipEnd: clipEnd !== '' ? Number(clipEnd) : null,
        characters,
        script: orderedScript,
        originalScriptBackup: JSON.parse(JSON.stringify(orderedScript)),
        isCustom: true,
      };

      await saveCustomScene(newScene, videoFile);
      onCreated(newScene);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dubbing-modal-backdrop">
      <div className="dubbing-modal custom-creator-modal">
        <div className="dubbing-modal-header">
          <div>
            <span className="dubbing-badge">✨ CREAR ESCENA PERSONALIZADA</span>
            <h2>Nueva escena de doblaje</h2>
          </div>
          <button type="button" className="btn-party-ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="custom-creator-grid">
          {/* Columna 1: Video, portada y fragmento */}
          <div className="creator-col">
            <label className="creator-field">
              <span>1. Video MP4 de la escena *</span>
              <input type="file" accept="video/mp4" onChange={handleVideoUpload} />
            </label>

            {videoPreviewUrl && (
              <video
                ref={videoRef}
                src={videoPreviewUrl}
                controls
                className="preview-video-player"
              />
            )}

            <label className="creator-field">
              <span>Película / Obra</span>
              <input
                type="text"
                value={movieTitle}
                onChange={(e) => setMovieTitle(e.target.value)}
              />
            </label>

            <label className="creator-field">
              <span>Nombre de la escena *</span>
              <input
                type="text"
                placeholder="Ej: La gran revelación"
                value={sceneTitle}
                onChange={(e) => setSceneTitle(e.target.value)}
              />
            </label>

            <label className="creator-field">
              <span>Portada opcional (imagen)</span>
              <input type="file" accept="image/*" onChange={handleCoverUpload} />
            </label>

            <div className="creator-row-2">
              <label className="creator-field">
                <span>Inicio del fragmento (seg)</span>
                <input
                  type="number"
                  min="0"
                  value={clipStart}
                  onChange={(e) => setClipStart(e.target.value)}
                />
              </label>
              <label className="creator-field">
                <span>Fin del fragmento (seg, opcional)</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Completo"
                  value={clipEnd}
                  onChange={(e) => setClipEnd(e.target.value)}
                />
              </label>
            </div>
          </div>

          {/* Columna 2: Personajes y guion */}
          <div className="creator-col">
            <div className="creator-section-header">
              <h3>Personajes ({characters.length})</h3>
              <button
                type="button"
                className="btn-party-secondary btn-sm"
                onClick={handleAddCharacter}
              >
                + Personaje
              </button>
            </div>

            <div className="creator-characters-list">
              {characters.map((char) => (
                <div key={char.id} className="creator-char-item">
                  <input
                    type="color"
                    value={char.color}
                    onChange={(e) =>
                      setCharacters((prev) =>
                        prev.map((c) =>
                          c.id === char.id ? { ...c, color: e.target.value } : c
                        )
                      )
                    }
                  />
                  <input
                    type="text"
                    value={char.name}
                    onChange={(e) =>
                      setCharacters((prev) =>
                        prev.map((c) =>
                          c.id === char.id ? { ...c, name: e.target.value } : c
                        )
                      )
                    }
                  />
                  <input
                    type="file"
                    accept="image/*"
                    title="Imagen del personaje"
                    onChange={(e) => handleCharacterAvatarUpload(char.id, e)}
                  />
                  {characters.length > 1 && (
                    <button
                      type="button"
                      className="btn-party-ghost btn-sm"
                      onClick={() =>
                        setCharacters((prev) =>
                          prev.filter((c) => c.id !== char.id)
                        )
                      }
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="creator-section-header">
              <h3>Diálogos ({script.length})</h3>
              <button
                type="button"
                className="btn-party-primary btn-sm"
                onClick={handleAddDialogue}
              >
                + Añadir diálogo
              </button>
            </div>

            <div className="creator-script-list">
              {script.map((line, idx) => (
                <div key={line.id} className="creator-line-card">
                  <div className="creator-line-controls">
                    <select
                      value={line.character || ''}
                      onChange={(e) =>
                        setScript((prev) =>
                          prev.map((l) =>
                            l.id === line.id
                              ? {
                                  ...l,
                                  character: e.target.value,
                                  characters: e.target.value ? [e.target.value] : [],
                                }
                              : l
                          )
                        )
                      }
                    >
                      {characters.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      step="0.1"
                      value={line.start}
                      placeholder="Inicio"
                      onChange={(e) =>
                        setScript((prev) =>
                          prev.map((l) =>
                            l.id === line.id
                              ? { ...l, start: Number(e.target.value) }
                              : l
                          )
                        )
                      }
                    />
                    <input
                      type="number"
                      step="0.1"
                      value={line.end}
                      placeholder="Fin"
                      onChange={(e) =>
                        setScript((prev) =>
                          prev.map((l) =>
                            l.id === line.id
                              ? { ...l, end: Number(e.target.value) }
                              : l
                          )
                        )
                      }
                    />

                    <button
                      type="button"
                      className="btn-party-ghost btn-sm"
                      onClick={() => moveDialogue(idx, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn-party-ghost btn-sm"
                      onClick={() => moveDialogue(idx, 1)}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn-party-ghost btn-sm"
                      onClick={() =>
                        setScript((prev) => prev.filter((l) => l.id !== line.id))
                      }
                    >
                      🗑
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="Texto del diálogo..."
                    value={line.text}
                    onChange={(e) =>
                      setScript((prev) =>
                        prev.map((l) =>
                          l.id === line.id ? { ...l, text: e.target.value } : l
                        )
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="dubbing-modal-footer">
          <button type="button" className="btn-party-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn-party-primary"
            disabled={saving}
            onClick={handleSaveCustomScene}
          >
            {saving ? 'Guardando...' : '💾 Guardar escena'}
          </button>
        </div>
      </div>
    </div>
  );
}