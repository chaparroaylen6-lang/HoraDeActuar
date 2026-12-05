// src/components/cinema/SceneCatalog.jsx
import React, { useState, useMemo } from 'react';
import {
  getActiveCharacters,
  auditScript,
  secondsToTimecode,
} from '../../data/dubbingScenes';

export function SceneCatalog({
  scenes,
  isHost,
  onSelectScene,
  onOpenScriptEditor,
  onOpenCustomCreator,
  onLeaveRoom,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [playerFilter, setPlayerFilter] = useState('all'); // 'all' | '2' | '3' | '4' | '5' | '6+'
  const [durations, setDurations] = useState({});
  const [previewScene, setPreviewScene] = useState(null);

  const filteredScenes = useMemo(() => {
    return scenes.filter((scene) => {
      const activeCount = getActiveCharacters(scene).length;

      if (playerFilter === '2' && activeCount !== 2) return false;
      if (playerFilter === '3' && activeCount !== 3) return false;
      if (playerFilter === '4' && activeCount !== 4) return false;
      if (playerFilter === '5' && activeCount !== 5) return false;
      if (playerFilter === '6+' && activeCount < 6) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchMovie = scene.movieTitle.toLowerCase().includes(q);
        const matchScene = scene.sceneTitle.toLowerCase().includes(q);
        const matchChar = scene.characters.some((c) =>
          c.name.toLowerCase().includes(q)
        );
        return matchMovie || matchScene || matchChar;
      }

      return true;
    });
  }, [scenes, playerFilter, searchTerm]);

  return (
    <div className="dubbing-catalog-screen">
      <header className="dubbing-header">
        <div>
          <span className="dubbing-badge">🎬 MODO DOBLAJE</span>
          <h1>Elegí una escena para doblar</h1>
          <p className="dubbing-subtitle">
            {isHost
              ? 'Seleccioná una escena del catálogo o creá una propia para abrir el reparto de personajes.'
              : 'Esperando que el anfitrión elija la escena. Podés explorar el catálogo y los guiones mientras tanto.'}
          </p>
        </div>

        <div className="dubbing-header-actions">
          <button
            type="button"
            className="btn-party-primary"
            onClick={onOpenCustomCreator}
          >
            + Crear escena propia
          </button>
          <button
            type="button"
            className="btn-party-ghost"
            onClick={onLeaveRoom}
          >
            Salir de sala
          </button>
        </div>
      </header>

      {/* Barra de búsqueda y filtros por participantes */}
      <div className="dubbing-filters-bar">
        <input
          type="search"
          className="dubbing-search-input"
          placeholder="Buscar por película, escena o personaje..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="dubbing-filter-pills">
          {[
            { id: 'all', label: 'Todas' },
            { id: '2', label: '2 personas' },
            { id: '3', label: '3 personas' },
            { id: '4', label: '4 personas' },
            { id: '5', label: '5 personas' },
            { id: '6+', label: '6 o más' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-pill ${playerFilter === f.id ? 'active' : ''}`}
              onClick={() => setPlayerFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cuadrícula de tarjetas */}
      <div className="dubbing-scenes-grid">
        {filteredScenes.map((scene) => {
          const activeChars = getActiveCharacters(scene);
          const scriptAudit = auditScript(scene.script);
          const durationSec = durations[scene.id];

          return (
            <article key={scene.id} className="scene-card">
              <div className="scene-thumbnail-wrapper">
                {scene.coverUrl ? (
                  <img
                    src={scene.coverUrl}
                    alt={scene.sceneTitle}
                    className="scene-thumbnail"
                  />
                ) : scene.videoUrl ? (
                  <video
                    src={`${scene.videoUrl}#t=${(scene.clipStart || 0) + 1}`}
                    className="scene-thumbnail"
                    preload="metadata"
                    muted
                    playsInline
                    onLoadedMetadata={(e) => {
                      const rawDur = e.currentTarget.duration;
                      const effectiveDur =
                        scene.clipEnd && scene.clipEnd > scene.clipStart
                          ? scene.clipEnd - (scene.clipStart || 0)
                          : rawDur;
                      setDurations((prev) => ({
                        ...prev,
                        [scene.id]: effectiveDur,
                      }));
                    }}
                  />
                ) : (
                  <div className="scene-thumbnail-placeholder">
                    Video no encontrado: {scene.videoFileName}
                  </div>
                )}

                <span className="scene-duration-badge">
                  ⏱ {durationSec ? secondsToTimecode(durationSec) : '--:--'}
                </span>
                <span className="scene-players-badge">
                  👥 {activeChars.length}{' '}
                  {activeChars.length === 1 ? 'persona' : 'personas'}
                </span>
                {scene.isCustom && (
                  <span className="scene-custom-badge">Personalizada</span>
                )}
              </div>

              <div className="scene-card-body">
                <span className="scene-movie-title">{scene.movieTitle}</span>
                <h3 className="scene-title">{scene.sceneTitle}</h3>

                <div className="scene-cast-chips">
                  {activeChars.map((c) => (
                    <span
                      key={c.id}
                      className="cast-chip"
                      style={{ borderColor: c.color }}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>

                {scriptAudit.hasIssues && (
                  <div className="scene-audit-warning">
                    ⚠️ Guion con puntos para revisar (
                    {scriptAudit.unassignedIds.length} sin personaje,{' '}
                    {scriptAudit.incompleteTimeIds.length} sin tiempo completo)
                  </div>
                )}

                <div className="scene-card-actions">
                  <button
                    type="button"
                    className="btn-party-secondary"
                    onClick={() => setPreviewScene(scene)}
                  >
                    ▶ Vista previa
                  </button>
                  <button
                    type="button"
                    className="btn-party-ghost"
                    onClick={() => onOpenScriptEditor(scene)}
                    title="Revisar o editar guion"
                  >
                    📝 Guion ({scene.script.length})
                  </button>
                  {isHost && (
                    <button
                      type="button"
                      className="btn-party-primary"
                      onClick={() => onSelectScene(scene)}
                    >
                      Seleccionar
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal de vista previa rápida */}
      {previewScene && (
        <div
          className="dubbing-modal-backdrop"
          onClick={() => setPreviewScene(null)}
        >
          <div
            className="dubbing-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dubbing-modal-header">
              <div>
                <small>{previewScene.movieTitle}</small>
                <h2>{previewScene.sceneTitle}</h2>
              </div>
              <button
                type="button"
                className="btn-party-ghost"
                onClick={() => setPreviewScene(null)}
              >
                ✕
              </button>
            </div>

            <video
              src={previewScene.videoUrl}
              controls
              autoPlay
              className="preview-video-player"
            />

            <div className="dubbing-modal-footer">
              <button
                type="button"
                className="btn-party-secondary"
                onClick={() => {
                  const target = previewScene;
                  setPreviewScene(null);
                  onOpenScriptEditor(target);
                }}
              >
                📝 Abrir editor de guion
              </button>
              {isHost && (
                <button
                  type="button"
                  className="btn-party-primary"
                  onClick={() => {
                    const target = previewScene;
                    setPreviewScene(null);
                    onSelectScene(target);
                  }}
                >
                  Usar esta escena
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}