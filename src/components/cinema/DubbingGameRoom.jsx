// src/components/cinema/DubbingGameRoom.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getActiveCharacters } from '../../data/dubbingScenes';
import {
  loadAllDubbingScenes,
  saveSceneScriptOverride,
  restoreOriginalSceneScript,
} from '../../utils/dubbingStorage';
import {
  sendTakeOverBroadcast,
  createRemoteTakeReceiver,
  revokeAllTakeUrls,
} from '../../utils/dubbingAudioTransfer';
import { SceneCatalog } from './SceneCatalog';
import { ScriptReviewEditor } from './ScriptReviewEditor';
import { CustomSceneCreator } from './CustomSceneCreator';
import { DubbingStage } from './DubbingStage';
import { DubbingReviewAndExport } from './DubbingReviewAndExport';
import '../../styles/dubbingMode.css';

export function DubbingGameRoom({
  roomCode,
  players,
  currentPlayer,
  localPlayerId,
  amIHost,
  broadcastEvent,
  lastEvent,
  onLeaveRoom,
}) {
  const [scenes, setScenes] = useState([]);
  // Fases: 'CATALOG' | 'CASTING' | 'RECORDING' | 'REVIEW'
  const [phase, setPhase] = useState('CATALOG');
  const [selectedScene, setSelectedScene] = useState(null);
  const [editingScriptScene, setEditingScriptScene] = useState(null);
  const [showCustomCreator, setShowCustomCreator] = useState(false);

  // Modalidad de grabación: 'chronological' | 'by_character'
  const [recordingStyle, setRecordingStyle] = useState('chronological');

  // Mapa { [characterId]: { playerId, playerName, playerAvatar, isReady } }
  const [characterAssignments, setCharacterAssignments] = useState({});
  // Timestamp sincronizado para arrancar grabación en todos los clientes
  const [recordingStartAt, setRecordingStartAt] = useState(null);
  // Grabaciones por diálogo: { [dialogueId]: { dialogueId, characterId, characterName, userId, userName, start, duration, audioBlob, audioUrl } }
  const [recordingsByDialogue, setRecordingsByDialogue] = useState({});

  const processedEventRef = useRef(null);
  const receiveRemoteTakeRef = useRef(null);
  if (!receiveRemoteTakeRef.current) {
    receiveRemoteTakeRef.current = createRemoteTakeReceiver((reconstructedTake) => {
      setRecordingsByDialogue((prev) => ({
        ...prev,
        [reconstructedTake.dialogueId]: reconstructedTake,
      }));
    });
  }

  const handleLeaveRoom = () => {
    revokeAllTakeUrls(recordingsByDialogue);
    onLeaveRoom();
  };

  useEffect(() => {
    loadAllDubbingScenes().then(setScenes);
  }, []);

  // Limpiar asignaciones si un jugador se desconecta de la sala
  useEffect(() => {
    const activeIds = new Set(players.map((p) => p.id));
    setCharacterAssignments((prev) => {
      let changed = false;
      const next = { ...prev };
      Object.entries(next).forEach(([charId, slot]) => {
        if (slot && !activeIds.has(slot.playerId)) {
          delete next[charId];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [players]);

  // Escuchar eventos en tiempo real de Supabase Broadcast
  useEffect(() => {
    if (!lastEvent || processedEventRef.current === lastEvent.receivedAt) return;
    processedEventRef.current = lastEvent.receivedAt;

    const { type, data } = lastEvent;
    if (receiveRemoteTakeRef.current?.(type, data)) return;

    if (type === 'DUBBING_SELECT_SCENE' && data?.scene) {
      setSelectedScene(data.scene);
      setCharacterAssignments({});
      setRecordingsByDialogue({});
      setPhase('CASTING');
    }

    if (type === 'DUBBING_SET_RECORDING_STYLE' && data?.recordingStyle) {
      setRecordingStyle(data.recordingStyle);
    }

    if (type === 'DUBBING_CLAIM_CHARACTER' && data) {
      setCharacterAssignments((prev) => {
        const next = { ...prev };
        // Liberar cualquier otro personaje que tuviera este jugador
        Object.keys(next).forEach((cid) => {
          if (next[cid]?.playerId === data.playerId) {
            delete next[cid];
          }
        });
        if (data.characterId) {
          // Evitar colisión si ya estaba ocupado por otro jugador
          if (!next[data.characterId] || next[data.characterId].playerId === data.playerId) {
            next[data.characterId] = {
              playerId: data.playerId,
              playerName: data.playerName,
              playerAvatar: data.playerAvatar,
              isReady: false,
            };
          }
        }
        return next;
      });
    }

    if (type === 'DUBBING_PLAYER_READY' && data) {
      setCharacterAssignments((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((cid) => {
          if (next[cid]?.playerId === data.playerId) {
            next[cid] = { ...next[cid], isReady: Boolean(data.isReady) };
          }
        });
        return next;
      });
    }

    if (type === 'DUBBING_START_RECORDING' && data?.startAt) {
      if (data.recordingStyle) {
        setRecordingStyle(data.recordingStyle);
      }
      setRecordingStartAt(data.startAt);
      setPhase('RECORDING');
    }

    if (type === 'DUBBING_FINISH_RECORDING') {
      setPhase('REVIEW');
    }
  }, [lastEvent]);

  const activeCharacters = useMemo(
    () => getActiveCharacters(selectedScene),
    [selectedScene]
  );

  // Personaje elegido por el jugador local
  const myAssignedCharacter = useMemo(() => {
    return (
      activeCharacters.find(
        (c) => characterAssignments[c.id]?.playerId === localPlayerId
      ) || null
    );
  }, [activeCharacters, characterAssignments, localPlayerId]);

  const myAssignmentSlot = myAssignedCharacter
    ? characterAssignments[myAssignedCharacter.id]
    : null;

  // Regla de inicio: todos los personajes activos ocupados Y todos preparados
  const allCharactersAssigned =
    activeCharacters.length > 0 &&
    activeCharacters.every((c) => Boolean(characterAssignments[c.id]));

  const allAssignedPlayersReady =
    allCharactersAssigned &&
    activeCharacters.every((c) => characterAssignments[c.id]?.isReady === true);

  const handleSelectScene = (scene) => {
    setSelectedScene(scene);
    setCharacterAssignments({});
    setRecordingsByDialogue({});
    setPhase('CASTING');
    broadcastEvent('DUBBING_SELECT_SCENE', { scene });
  };

  const handleChangeRecordingStyle = (nextStyle) => {
    if (!amIHost) return;
    setRecordingStyle(nextStyle);
    broadcastEvent('DUBBING_SET_RECORDING_STYLE', { recordingStyle: nextStyle });
  };

  const handleClaimCharacter = (character) => {
    const existing = characterAssignments[character.id];
    if (existing && existing.playerId !== localPlayerId) return;

    const nextCharId =
      existing?.playerId === localPlayerId ? null : character.id;

    setCharacterAssignments((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((cid) => {
        if (next[cid]?.playerId === localPlayerId) delete next[cid];
      });
      if (nextCharId) {
        next[nextCharId] = {
          playerId: localPlayerId,
          playerName: currentPlayer.name,
          playerAvatar: currentPlayer.avatar,
          isReady: false,
        };
      }
      return next;
    });

    broadcastEvent('DUBBING_CLAIM_CHARACTER', {
      characterId: nextCharId,
      playerId: localPlayerId,
      playerName: currentPlayer.name,
      playerAvatar: currentPlayer.avatar,
    });
  };

  const handleToggleReady = () => {
    if (!myAssignedCharacter) return;
    const nextReady = !myAssignmentSlot?.isReady;

    setCharacterAssignments((prev) => ({
      ...prev,
      [myAssignedCharacter.id]: {
        ...prev[myAssignedCharacter.id],
        isReady: nextReady,
      },
    }));

    broadcastEvent('DUBBING_PLAYER_READY', {
      playerId: localPlayerId,
      isReady: nextReady,
    });
  };

  const handleStartRecordingPhase = () => {
    if (!amIHost || !allAssignedPlayersReady) return;
    const startAt = Date.now() + 3000;
    setRecordingStartAt(startAt);
    setPhase('RECORDING');
    broadcastEvent('DUBBING_START_RECORDING', { startAt, recordingStyle });
  };

  const handleSaveEditedScript = (sceneId, updatedScript) => {
    saveSceneScriptOverride(sceneId, updatedScript);
    setScenes((prev) =>
      prev.map((s) => (s.id === sceneId ? { ...s, script: updatedScript } : s))
    );
    if (selectedScene?.id === sceneId) {
      const updatedScene = { ...selectedScene, script: updatedScript };
      setSelectedScene(updatedScene);
      if (amIHost) {
        broadcastEvent('DUBBING_SELECT_SCENE', { scene: updatedScene });
      }
    }
    setEditingScriptScene(null);
  };

  const handleRestoreScript = (sceneId) => {
    restoreOriginalSceneScript(sceneId);
    setScenes((prev) =>
      prev.map((s) =>
        s.id === sceneId
          ? { ...s, script: JSON.parse(JSON.stringify(s.originalScriptBackup || [])) }
          : s
      )
    );
  };

  // --------------------------------------------------------------------------
  // RENDERIZADO SEGÚN FASE
  // --------------------------------------------------------------------------
  if (phase === 'CATALOG') {
    return (
      <>
        <SceneCatalog
          scenes={scenes}
          isHost={amIHost}
          onSelectScene={handleSelectScene}
          onOpenScriptEditor={(scene) => setEditingScriptScene(scene)}
          onOpenCustomCreator={() => setShowCustomCreator(true)}
          onLeaveRoom={handleLeaveRoom}
        />
        {editingScriptScene && (
          <ScriptReviewEditor
            scene={editingScriptScene}
            onSaveScript={handleSaveEditedScript}
            onRestoreOriginal={handleRestoreScript}
            onClose={() => setEditingScriptScene(null)}
          />
        )}
        {showCustomCreator && (
          <CustomSceneCreator
            onCreated={(newScene) => {
              setScenes((prev) => [...prev, newScene]);
              setShowCustomCreator(false);
            }}
            onClose={() => setShowCustomCreator(false)}
          />
        )}
      </>
    );
  }

  if (phase === 'CASTING' && selectedScene) {
    return (
      <div className="dubbing-casting-screen">
        <header className="dubbing-header">
          <div>
            <span className="dubbing-badge">🎭 SALA {roomCode} — REPARTO</span>
            <h1>
              {selectedScene.movieTitle}: {selectedScene.sceneTitle}
            </h1>
            <p className="dubbing-subtitle">
              Se necesitan {activeCharacters.length} personajes para esta escena.
              Elegí el tuyo y marcate como listo.
            </p>
          </div>
          <div className="dubbing-header-actions">
            <button
              type="button"
              className="btn-party-secondary"
              onClick={() => setEditingScriptScene(selectedScene)}
            >
              📝 Ver / Editar Guion
            </button>
            {amIHost && (
              <button
                type="button"
                className="btn-party-ghost"
                onClick={() => setPhase('CATALOG')}
              >
                Cambiar escena
              </button>
            )}
          </div>
        </header>

        {/* Selector de modalidad de grabación */}
        <section className="recording-style-selector-box">
          <h3>Modalidad de grabación</h3>
          <div className="recording-style-cards">
            <button
              type="button"
              disabled={!amIHost}
              className={`style-option-card ${
                recordingStyle === 'chronological' ? 'active' : ''
              }`}
              onClick={() => handleChangeRecordingStyle('chronological')}
            >
              <span className="style-option-icon">🎭</span>
              <div>
                <strong>En Vivo / Cronológico</strong>
                <p>
                  La escena avanza de corrido. Ideal para mantener coherencia entre participantes e improvisar o distorsionar diálogos juntos.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={!amIHost}
              className={`style-option-card ${
                recordingStyle === 'by_character' ? 'active' : ''
              }`}
              onClick={() => handleChangeRecordingStyle('by_character')}
            >
              <span className="style-option-icon">🎙️</span>
              <div>
                <strong>Por Personaje / Toma por Toma</strong>
                <p>
                  Cada jugador escucha cada fragmento con un botón y graba sus diálogos con otro botón para lograr el doblaje más fiel.
                </p>
              </div>
            </button>
          </div>
        </section>

        <div className="casting-characters-grid">
          {activeCharacters.map((char) => {
            const slot = characterAssignments[char.id];
            const isMine = slot?.playerId === localPlayerId;
            const isTakenByOther = Boolean(slot && !isMine);

            return (
              <div
                key={char.id}
                className={`casting-card ${isMine ? 'mine' : ''} ${
                  isTakenByOther ? 'taken' : ''
                }`}
                style={{ borderColor: char.color }}
              >
                <div
                  className="casting-avatar-circle"
                  style={{ backgroundColor: char.color }}
                >
                  {char.avatarUrl ? (
                    <img src={char.avatarUrl} alt={char.name} />
                  ) : (
                    <span>{char.name.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>

                <h3>{char.name}</h3>

                {slot ? (
                  <div className="casting-occupant">
                    <strong>{slot.playerName}</strong>
                    <span
                      className={`ready-tag ${slot.isReady ? 'ready' : 'waiting'}`}
                    >
                      {slot.isReady ? '✅ Preparado' : '⏳ Eligiendo...'}
                    </span>
                  </div>
                ) : (
                  <p className="casting-free-label">Plaza libre</p>
                )}

                <button
                  type="button"
                  className={isMine ? 'btn-party-secondary' : 'btn-party-primary'}
                  disabled={isTakenByOther}
                  onClick={() => handleClaimCharacter(char)}
                >
                  {isMine
                    ? 'Soltar personaje'
                    : isTakenByOther
                    ? 'Ocupado'
                    : 'Elegir personaje'}
                </button>
              </div>
            );
          })}
        </div>

        <footer className="casting-footer-bar">
          <button
            type="button"
            className="btn-party-secondary"
            disabled={!myAssignedCharacter}
            onClick={handleToggleReady}
          >
            {myAssignmentSlot?.isReady
              ? 'Cancelar listo'
              : '🙋 Estoy preparado'}
          </button>

          {amIHost ? (
            <button
              type="button"
              className="btn-party-primary btn-start-dubbing"
              disabled={!allAssignedPlayersReady}
              onClick={handleStartRecordingPhase}
            >
              🎬 COMENZAR DOBLAJE
            </button>
          ) : (
            <span className="waiting-host-hint">
              {allAssignedPlayersReady
                ? 'Todos listos. Esperando que el anfitrión presione COMENZAR...'
                : 'Faltan personajes por asignar o jugadores por marcar listo.'}
            </span>
          )}
        </footer>

        {editingScriptScene && (
          <ScriptReviewEditor
            scene={editingScriptScene}
            onSaveScript={handleSaveEditedScript}
            onRestoreOriginal={handleRestoreScript}
            onClose={() => setEditingScriptScene(null)}
          />
        )}
      </div>
    );
  }

  if (phase === 'RECORDING' && selectedScene) {
    return (
      <DubbingStage
        scene={selectedScene}
        recordingStyle={recordingStyle}
        myCharacter={myAssignedCharacter}
        currentPlayer={currentPlayer}
        startAt={recordingStartAt}
        recordingsByDialogue={recordingsByDialogue}
        amIHost={amIHost}
        onSaveTake={(takeData) => {
          setRecordingsByDialogue((prev) => ({
            ...prev,
            [takeData.dialogueId]: takeData,
          }));
          sendTakeOverBroadcast(takeData, broadcastEvent);
        }}
        onFinishRecording={() => {
          setPhase('REVIEW');
          if (amIHost) {
            broadcastEvent('DUBBING_FINISH_RECORDING', {});
          }
        }}
      />
    );
  }

  return (
    <DubbingReviewAndExport
      scene={selectedScene}
      activeCharacters={activeCharacters}
      characterAssignments={characterAssignments}
      recordingsByDialogue={recordingsByDialogue}
      onRepeatDubbing={() => {
        revokeAllTakeUrls(recordingsByDialogue);
        setRecordingsByDialogue({});
        setPhase('CASTING');
      }}
      onBackToMenu={handleLeaveRoom}
    />
  );
}