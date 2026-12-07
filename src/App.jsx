// src/App.jsx
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import './index.css';
import './styles/partyLobby.css';
import './styles/partyGame.css';

import {
  getPlayerSession,
  savePlayerProfile,
  DEFAULT_AVATAR,
} from './utils/playerSession';
import { useMultiplayerRoom } from './hooks/useMultiplayerRoom';
import { HomeScreen } from './components/home/HomeScreen';
import { AvatarEditor } from './components/avatar/AvatarEditor';
import { PartyLobby } from './components/lobby/PartyLobby';
import { ImitationGameRoom } from './components/stage/ImitationGameRoom';
import { DubbingGameRoom } from './components/cinema/DubbingGameRoom';
import { FinalPodium } from './components/game/FinalPodium';
import logoImg from './imgs/logo.png';
import { buildDefaultAudioPool } from './utils/defaultAudios';
import { getEconomyState } from './utils/economyStore';

// ============================================================================
// 1. CARGA AUTOMÁTICA DE AUDIOS EN src/audios/
// ============================================================================
const AUDIO_MODULES = import.meta.glob('./audios/*.{mp3,wav,ogg,m4a}', {
  eager: true,
  import: 'default',
});

const SOUND_METADATA = [
  { match: 'ay-ay-necesito-pito', title: '¡Ay, ay, necesito pito!', description: 'Imitá el tono desesperado y exagerado del audio original.' },
  { match: 'ayyy-ayyy-ayyy-scream', title: '¡Ayyy, ayyy, ayyy! (Scream)', description: 'Pegá ese grito agudo y dramático con toda la potencia del micrófono.' },
  { match: 'bueeeeenas', title: '¡Bueeeeenas!', description: 'Alargá el saludo con toda la onda y el acento característico del meme.' },
  { match: 'me-encanta-esta-vaina', title: '¡Me encanta esta vaina!', description: 'Ponele todo el entusiasmo y el sabor caribeño a la frase.' },
  { match: 'para-entender-la-historia-de-fnf', title: 'Para entender la historia de FNF', description: 'Narrá con tono de documental serio como si explicaras todo el lore.' },
  { match: 'peladin-y-boton-gaspi', title: 'Peladín y botón (Gaspi)', description: 'Imitá la voz grave, pausada y bien porteña de Gaspi.' },
  { match: 'que-olor-a-puto', title: '¡Qué olor a puto!', description: 'Soltá la frase con total indignación y cara de asco.' },
  { match: 'te-tomaste-todo', title: 'Te la tomaste toda, chinwenwencha', description: 'Reclamá con indignación viral como en el clásico video argentino.' },
  { match: 'dama', title: '¿Cuál dama? (Candy Candy)', description: '¡Ponele todo el drama telenovelesco de Candy Candy!' },
  { match: 'deeeam', title: '¡Deeeam! (DAMN Meme)', description: 'Alargá ese "¡Deeeaaam!" con toda la sorpresa del mundo.' },
  { match: 'doofenshmirtz', title: 'Doofenshmirtz Malvados y Asociados', description: 'Cantá el jingle oficial del Dr. Doofenshmirtz.' },
  { match: 'estaba-paralizado', title: 'Estaba paralizado con mucho miedo', description: 'Relatá el susto con voz temblorosa y épica.' },
  { match: 'esta-perra', title: '¡Esta perra está loca!', description: 'Imitá el tono exacto de indignación absoluta.' },
  { match: 'jarona', title: 'Flowery Jarona (Efecto de Sonido)', description: 'Reproducí este efecto sonoro con tu mejor boca-FX.' },
  { match: 'leave-me-alone', title: '¡Leave me alone! (Akira)', description: 'Gritá con desesperación psíquica estilo Akira.' },
  { match: 'llamen-a-la-policia', title: '¡Por favor llamen a la policía!', description: 'Pedí ayuda con el tono más icónico de internet.' },
  { match: 'mi-primera-chamb', title: 'Mi primera chamba', description: 'Entoná el clásico himno de los accidentes laborales.' },
  { match: 'no-lo-se-rick', title: 'No lo sé Rick, parece falso', description: 'Ponele cara y voz de experto desconfiado.' },
  { match: 'oh-shit-here-we-go', title: 'Ah shit, here we go again', description: 'Caminá por Grove Street con resignación total.' },
  { match: 'otra-vez-anthony', title: '¡Otra vez Anthony! (Celos)', description: 'Reclamá con celos dramáticos estilo novela.' },
  { match: 'pero-sacame-foto', title: '¡Pero sacame foto!', description: 'Imitá la energía y el acento del viral.' },
  { match: 'que-choto-que-sos', title: '¡Qué choto que sos! (El único árbol)', description: 'Indignate como si hubieran chocado el único árbol.' },
  { match: 'victor-le-dice-a-joe', title: 'Víctor le dice a Joel (Jovani Vázquez)', description: 'Soltá la frase con toda la actitud de Jovani.' },
];

function buildSoundCatalog() {
  const entries = Object.entries(AUDIO_MODULES);
  if (entries.length === 0) return [];

  return entries.map(([filePath, audioUrl], index) => {
    const fileName = filePath.split('/').pop() || `sonido-${index + 1}`;
    const baseKey = fileName.replace(/\.[^/.]+$/, '').toLowerCase();
    const meta = SOUND_METADATA.find((item) => baseKey.includes(item.match));

    return {
      id: `sound-${index}-${baseKey}`,
      name: meta?.title || baseKey.replace(/[-_]+/g, ' '),
      title: meta?.title || baseKey.replace(/[-_]+/g, ' '),
      description: meta?.description || 'Escuchá con atención e imitalo lo mejor posible.',
      url: audioUrl,
      audioUrl,
    };
  });
}

const SOUND_CATALOG = buildSoundCatalog();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function updateRoomQueryParam(code) {
  const url = new URL(window.location.href);
  if (code) {
    url.searchParams.set('sala', code);
  } else {
    url.searchParams.delete('sala');
  }
  window.history.replaceState({}, '', url.toString());
}

// ============================================================================
// 2. COMPONENTE PRINCIPAL APP
// ============================================================================
export default function App() {
  const [session] = useState(() => getPlayerSession());
  const [profile, setProfile] = useState(() => ({
    name: session.name || '',
    avatar: session.avatar || DEFAULT_AVATAR,
  }));
  const [equippedCosmetics, setEquippedCosmetics] = useState(
    () => getEconomyState().equipped
  );

  // Pantallas: 'HOME' | 'AVATAR' | 'LOBBY' | 'GAME' | 'PODIUM'
  const [screen, setScreen] = useState('HOME');
  const [avatarReturnScreen, setAvatarReturnScreen] = useState('HOME');

  // Estado de sala y modo ('imitation' | 'dubbing')
  const [roomCode, setRoomCode] = useState('');
  const [isRoomCreator, setIsRoomCreator] = useState(false);
  const [gameMode, setGameMode] = useState('imitation');
  const [activeAudioCatalog, setActiveAudioCatalog] = useState(() =>
    buildDefaultAudioPool(SOUND_CATALOG)
  );
  const [settings, setSettings] = useState({
    totalRounds: 4,
    recordSeconds: 60,
    wheelEnabled: true,
    votingEnabled: true,
    gameMode: 'imitation',
  });
  // Jugadores, puntajes y mejor clip para el podio
  const [localPlayerOverrides, setLocalPlayerOverrides] = useState({});
  const [bestClip, setBestClip] = useState(null);
  const [isBestClipPlaying, setIsBestClipPlaying] = useState(false);
  const audioPlayerRef = useRef(null);

  const currentPlayerInfo = useMemo(
    () => ({
      playerId: session.playerId,
      id: session.playerId,
      name: profile.name || 'Jugador',
      avatar: profile.avatar,
      equippedCosmetics,
    }),
    [session.playerId, profile.name, profile.avatar, equippedCosmetics]
  );

  // Manejar eventos entrantes de la sala
  const handleRoomEvent = useCallback(
    (type, data) => {
      if (type === 'SYNC_CUSTOM_AUDIOS' && Array.isArray(data?.audios)) {
        setActiveAudioCatalog((prev) =>
          buildDefaultAudioPool([...data.audios, ...prev])
        );
      }

      if (type === 'FULL_ROOM_SYNC' && data) {
        if (data.gameMode) {
          setGameMode(data.gameMode);
          setSettings((prev) => ({ ...prev, gameMode: data.gameMode }));
        }
        if (data.settings) {
          setSettings((prev) => ({ ...prev, ...data.settings }));
        }
        if (data.screen === 'GAME') {
          setScreen('GAME');
        }
      }

      if (type === 'START_GAME') {
        setGameMode((prevMode) => {
          const nextMode = data?.gameMode || prevMode;
          if (data?.settings) {
            setSettings((prev) => ({ ...prev, ...data.settings, gameMode: nextMode }));
          }
          return nextMode;
        });
        setBestClip(null);
        setScreen('GAME');
      }

      if (type === 'UPDATE_SETTINGS' && data?.settings) {
        setSettings((prev) => ({ ...prev, ...data.settings }));
        if (data.settings.gameMode) {
          setGameMode(data.settings.gameMode);
        }
      }

      if (type === 'GAME_FINISHED') {
        if (data?.scores) {
          setLocalPlayerOverrides((prev) => {
            const next = { ...prev };
            Object.entries(data.scores).forEach(([pid, score]) => {
              next[pid] = { ...(next[pid] || {}), score };
            });
            return next;
          });
        }
        if (data?.bestClip) {
          setBestClip(data.bestClip);
        }
        setScreen('PODIUM');
      }
    },
    []
  );

  const {
    onlinePlayers,
    amIHost,
    lastEvent,
    broadcastEvent,
    updatePlayerPresence,
  } = useMultiplayerRoom({
    roomCode,
    currentPlayer: currentPlayerInfo,
    isCreator: isRoomCreator,
    gameMode,
    roomSyncState: {
      gameMode,
      screen,
      settings,
      activeAudioCatalog,
    },
    onEvent: handleRoomEvent,
  });

  // El gameMode se actualiza directamente en handleRoomEvent
  // usando actualizaciones funcionales, por lo que no neede un useEffect de sincronización

  // Combinar jugadores conectados por Supabase con sus estados locales (listo / puntaje)
  const players = useMemo(() => {
    const baseList =
      onlinePlayers.length > 0
        ? onlinePlayers
        : [
            {
              id: session.playerId,
              name: profile.name || 'Jugador',
              avatar: profile.avatar,
              isHost: true,
              isReady: false,
              score: 0,
            },
          ];

    return baseList.map((p) => ({
      ...p,
      ...(localPlayerOverrides[p.id] || {}),
      name: p.id === session.playerId ? profile.name || p.name : p.name,
      avatar: p.id === session.playerId ? profile.avatar : p.avatar,
    }));
  }, [onlinePlayers, localPlayerOverrides, session.playerId, profile.name, profile.avatar]);

  const hostPlayer = players.find((p) => p.isHost) || players[0];
  const hostId = hostPlayer?.id || session.playerId;

  useEffect(() => {
    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, []);

  // --------------------------------------------------------------------------
  // ACCIONES DE SALA (CREAR / UNIRSE / LISTO / INICIAR / SALIR)
  // --------------------------------------------------------------------------
  const handleCreateRoom = (playerName, playerAvatar, chosenMode = 'imitation') => {
    const cleanName = playerName.trim() || 'Jugador';
    savePlayerProfile(cleanName, playerAvatar);
    setProfile({ name: cleanName, avatar: playerAvatar });

    const newCode = generateRoomCode();
    setRoomCode(newCode);
    setIsRoomCreator(true);
    setGameMode(chosenMode);
    setSettings((prev) => ({ ...prev, gameMode: chosenMode }));
    setLocalPlayerOverrides({});
    updateRoomQueryParam(newCode);
    setScreen('LOBBY');
  };

  const handleJoinRoom = (code, playerName, playerAvatar) => {
    const cleanName = playerName.trim() || 'Jugador';
    const cleanCode = code.trim().toUpperCase();
    savePlayerProfile(cleanName, playerAvatar);
    setProfile({ name: cleanName, avatar: playerAvatar });

    setRoomCode(cleanCode);
    setIsRoomCreator(false);
    setLocalPlayerOverrides({});
    updateRoomQueryParam(cleanCode);
    setScreen('LOBBY');
  };

  const handleToggleReady = (nextReady) => {
    setLocalPlayerOverrides((prev) => ({
      ...prev,
      [session.playerId]: { ...(prev[session.playerId] || {}), isReady: nextReady },
    }));
    updatePlayerPresence({ isReady: nextReady, equippedCosmetics });
  };

  const handleUpdateSettings = (nextSettings) => {
    setSettings(nextSettings);
    if (nextSettings.gameMode) {
      setGameMode(nextSettings.gameMode);
    }
    if (amIHost) {
      broadcastEvent('UPDATE_SETTINGS', { settings: nextSettings });
      broadcastEvent('FULL_ROOM_SYNC', {
        gameMode: nextSettings.gameMode || gameMode,
        screen,
        settings: nextSettings,
      });
    }
  };

  const handleStartGame = () => {
    const resetScores = {};
    players.forEach((p) => {
      resetScores[p.id] = { score: 0 };
    });
    setLocalPlayerOverrides(resetScores);
    setBestClip(null);
    setScreen('GAME');

    if (amIHost) {
      broadcastEvent('START_GAME', {
        gameMode,
        settings,
      });
    }
  };

  const handleGameFinished = useCallback(
    (finalResults = {}) => {
      if (finalResults.players) {
        const updatedMap = {};
        finalResults.players.forEach((p) => {
          updatedMap[p.id] = { score: p.score || 0 };
        });
        setLocalPlayerOverrides(updatedMap);
      } else if (finalResults.scores) {
        const updatedMap = {};
        Object.entries(finalResults.scores).forEach(([pid, score]) => {
          updatedMap[pid] = { score };
        });
        setLocalPlayerOverrides(updatedMap);
      }

      if (finalResults.bestClip) {
        setBestClip(finalResults.bestClip);
      }

      setScreen('PODIUM');

      if (amIHost) {
        broadcastEvent('GAME_FINISHED', {
          scores: finalResults.scores || null,
          bestClip: finalResults.bestClip || null,
        });
      }
    },
    [amIHost, broadcastEvent]
  );

  const handleLeaveRoom = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    setRoomCode('');
    setIsRoomCreator(false);
    setLocalPlayerOverrides({});
    updateRoomQueryParam('');
    setScreen('HOME');
  };

  const handlePlayBestClip = () => {
    if (!bestClip?.audioUrl) return;
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    const audio = new Audio(bestClip.audioUrl);
    audioPlayerRef.current = audio;
    audio.onplay = () => setIsBestClipPlaying(true);
    audio.onended = () => setIsBestClipPlaying(false);
    audio.play().catch(() => setIsBestClipPlaying(false));
  };

  const handlePlayAgain = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    setLocalPlayerOverrides({});
    setScreen('LOBBY');
  };

  // --------------------------------------------------------------------------
  // RENDERIZADO POR PANTALLA
  // --------------------------------------------------------------------------
  if (screen === 'AVATAR') {
    return (
      <AvatarEditor
        initialName={profile.name}
        initialAvatar={profile.avatar}
        onConfirm={(confirmedName, confirmedAvatar) => {
          const rawName =
            typeof confirmedName === 'object' && confirmedName !== null
              ? confirmedName.name
              : confirmedName;
          const nextAvatar =
            typeof confirmedName === 'object' && confirmedName !== null
              ? confirmedName.avatar
              : confirmedAvatar;

          const cleanName = (rawName || '').trim() || 'Jugador';
          const finalAvatar = nextAvatar || profile.avatar;

          savePlayerProfile(cleanName, finalAvatar);
          setProfile({ name: cleanName, avatar: finalAvatar });
          if (roomCode) {
            updatePlayerPresence({
              name: cleanName,
              avatar: finalAvatar,
              equippedCosmetics,
            });
          }
          setScreen(avatarReturnScreen);
        }}
      />
    );
  }

  if (screen === 'LOBBY') {
    return (
      <PartyLobby
        roomCode={roomCode}
        players={players}
        localPlayerId={session.playerId}
        hostId={hostId}
        maxPlayers={10}
        minPlayersToStart={1}
        settings={{ ...settings, gameMode }}
        audioCatalog={activeAudioCatalog}
        onUpdateAudioCatalog={(updatedPool, newlyAdded) => {
          setActiveAudioCatalog(updatedPool);
          if (newlyAdded?.length > 0) {
            broadcastEvent('SYNC_CUSTOM_AUDIOS', { audios: newlyAdded });
          }
        }}
        onToggleReady={handleToggleReady}
        onStartGame={handleStartGame}
        onEditAvatar={() => {
          setAvatarReturnScreen('LOBBY');
          setScreen('AVATAR');
        }}
        onUpdateSettings={handleUpdateSettings}
        onLeaveRoom={handleLeaveRoom}
      />
    );
  }

  if (screen === 'GAME') {
    const sharedGameProps = {
      roomCode,
      players,
      currentPlayer: currentPlayerInfo,
      localPlayerId: session.playerId,
      hostId,
      isHost: amIHost,
      amIHost,
      settings,
      initialAudios: activeAudioCatalog,
      soundCatalog: activeAudioCatalog,
      broadcastEvent,
      lastEvent,
      onGameEnd: handleGameFinished,
      onFinishGame: handleGameFinished,
      onLeaveRoom: handleLeaveRoom,
    };

    if (gameMode === 'dubbing') {
      return <DubbingGameRoom {...sharedGameProps} />;
    }

    return <ImitationGameRoom {...sharedGameProps} />;
  }

  if (screen === 'PODIUM') {
    return (
      <FinalPodium
        players={players}
        localPlayerId={session.playerId}
        isHost={amIHost}
        bestClip={
          bestClip
            ? {
                playerName: bestClip.playerName,
                soundTitle: bestClip.soundTitle,
                isPlaying: isBestClipPlaying,
              }
            : null
        }
        onPlayBestClip={handlePlayBestClip}
        onPlayAgain={handlePlayAgain}
        onBackToHome={handleLeaveRoom}
      />
    );
  }

  return (
    <HomeScreen
      logoSrc={logoImg}
      logoAlt="Hora de Actuar"
      logoClassName="mx-auto h-48 w-auto max-w-[320px] object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)] sm:h-56 sm:max-w-[420px] md:h-67"
      playerName={profile.name}
      playerAvatar={profile.avatar}
      defaultGameMode={gameMode}
      onChangeName={(name) => setProfile((prev) => ({ ...prev, name }))}
      onOpenAvatarEditor={() => {
        setAvatarReturnScreen('HOME');
        setScreen('AVATAR');
      }}
      onCreateRoom={handleCreateRoom}
      onJoinRoom={handleJoinRoom}
    />
  );
}