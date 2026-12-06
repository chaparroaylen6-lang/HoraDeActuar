// src/hooks/useMultiplayerRoom.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient';

export function useMultiplayerRoom({
  roomCode,
  currentPlayer,
  isCreator = false,
  gameMode = 'imitation',
  roomSyncState = {},
  onEvent,
}) {
  const normalizedRoomCode = (roomCode || '').trim().toUpperCase();

  const [onlinePlayers, setOnlinePlayers] = useState(() =>
    normalizedRoomCode
      ? [
          {
            id: currentPlayer.playerId,
            name: currentPlayer.name,
            avatar: currentPlayer.avatar,
            isHost: isCreator,
            isReady: false,
            score: 0,
            joinedAt: Date.now(),
          },
        ]
      : []
  );
  const [lastEvent, setLastEvent] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState(
    isSupabaseConfigured ? 'connecting' : 'offline'
  );

  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const channelRef = useRef(null);
  const amIHostRef = useRef(isCreator);
  const currentPlayerAvatarKey = JSON.stringify(currentPlayer.avatar);

  const latestGameModeRef = useRef(gameMode);
  latestGameModeRef.current = gameMode;

  const latestSyncStateRef = useRef(roomSyncState);
  latestSyncStateRef.current = roomSyncState;

  const joinedAtRef = useRef(isCreator ? 0 : Date.now());
  const myPresenceDataRef = useRef({
    isReady: false,
    score: 0,
  });

  useEffect(() => {
    if (!normalizedRoomCode) {
      setOnlinePlayers([]);
      setConnectionStatus('offline');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      console.warn('[Realtime] Supabase no está configurado. Revisa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
      setConnectionStatus('offline');
      setOnlinePlayers([
        {
          id: currentPlayer.playerId,
          name: currentPlayer.name,
          avatar: currentPlayer.avatar,
          isHost: true,
          isReady: false,
          score: 0,
          joinedAt: 0,
        },
      ]);
      return;
    }

    joinedAtRef.current = isCreator ? 0 : Date.now();
    myPresenceDataRef.current = { isReady: false, score: 0 };

    const channel = supabase.channel(`room:${normalizedRoomCode}`, {
      config: {
        presence: { key: currentPlayer.playerId },
        broadcast: { self: false },
      },
    });

    channelRef.current = channel;

    // 1. Sincronización de jugadores conectados
    channel.on('presence', { event: 'sync' }, () => {
      const presenceState = channel.presenceState();
      const flatList = [];

      Object.values(presenceState).forEach((presences) => {
        if (presences && presences.length > 0) {
          flatList.push(presences[0]);
        }
      });

      flatList.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));

      const normalized = flatList.map((p, idx) => ({
        ...p,
        isHost: idx === 0,
      }));

      if (normalized.length > 0) {
        setOnlinePlayers(normalized);
        const me = normalized.find((p) => p.id === currentPlayer.playerId);
        if (me) {
          amIHostRef.current = me.isHost;
        }
      }
    });

    // Si entra un jugador nuevo y soy el anfitrión, enviarle el estado actual de la sala
    channel.on('presence', { event: 'join' }, ({ key }) => {
      if (amIHostRef.current && key !== currentPlayer.playerId) {
        channel.send({
          type: 'broadcast',
          event: 'game_event',
          payload: {
            type: 'FULL_ROOM_SYNC',
            senderId: currentPlayer.playerId,
            data: {
              gameMode: latestGameModeRef.current,
              ...latestSyncStateRef.current,
              targetPlayerId: key,
            },
          },
        });
      }
    });

    // 2. Eventos en tiempo real y sincronización de gameMode en FULL_ROOM_SYNC
    channel.on('broadcast', { event: 'game_event' }, ({ payload }) => {
      if (!payload) return;

      if (payload.type === 'REQUEST_ROOM_SYNC' && amIHostRef.current) {
        channel.send({
          type: 'broadcast',
          event: 'game_event',
          payload: {
            type: 'FULL_ROOM_SYNC',
            senderId: currentPlayer.playerId,
            data: {
              gameMode: latestGameModeRef.current,
              ...latestSyncStateRef.current,
              targetPlayerId: payload.senderId,
            },
          },
        });
      }

      setLastEvent({
        type: payload.type,
        data: payload.data,
        senderId: payload.senderId,
        receivedAt: Date.now(),
      });

      onEventRef.current?.(payload.type, payload.data, payload.senderId);
    });

    // 3. Suscribirse, anunciar presencia y diagnosticar errores si ocurren
    channel.subscribe(async (status, err) => {
      if (status === 'SUBSCRIBED') {
        setConnectionStatus('connected');
        await channel.track({
          id: currentPlayer.playerId,
          name: currentPlayer.name,
          avatar: currentPlayer.avatar,
          ...myPresenceDataRef.current,
          joinedAt: joinedAtRef.current,
        });

        if (!isCreator) {
          channel.send({
            type: 'broadcast',
            event: 'game_event',
            payload: {
              type: 'REQUEST_ROOM_SYNC',
              senderId: currentPlayer.playerId,
              data: {},
            },
          });
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.error(`[Realtime] Error conectando a la sala ${normalizedRoomCode}:`, status, err);
        setConnectionStatus('error');
      }
    });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [
    normalizedRoomCode,
    currentPlayer.playerId,
    currentPlayer.name,
    currentPlayerAvatarKey,
    isCreator,
  ]);

  const broadcastEvent = useCallback(
    async (type, data = {}) => {
      if (!channelRef.current || !isSupabaseConfigured) return;
      await channelRef.current.send({
        type: 'broadcast',
        event: 'game_event',
        payload: {
          type,
          senderId: currentPlayer.playerId,
          data,
        },
      });
    },
    [currentPlayer.playerId]
  );

  const updatePlayerPresence = useCallback(
    async (patch = {}) => {
      if (!channelRef.current || !isSupabaseConfigured) return;
      myPresenceDataRef.current = {
        ...myPresenceDataRef.current,
        ...patch,
      };
      await channelRef.current.track({
        id: currentPlayer.playerId,
        name: currentPlayer.name,
        avatar: currentPlayer.avatar,
        ...myPresenceDataRef.current,
        joinedAt: joinedAtRef.current,
      });
    },
    [currentPlayer.playerId, currentPlayer.name, currentPlayer.avatar]
  );

  const meInRoom = onlinePlayers.find((p) => p.id === currentPlayer.playerId);
  const amIHost = meInRoom ? meInRoom.isHost : isCreator;

  return {
    onlinePlayers,
    amIHost,
    lastEvent,
    connectionStatus,
    broadcastEvent,
    updatePlayerPresence,
  };
}