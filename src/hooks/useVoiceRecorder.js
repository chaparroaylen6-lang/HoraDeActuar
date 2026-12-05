// src/hooks/useVoiceRecorder.js
import { useState, useRef, useCallback, useEffect } from 'react';

function getSupportedMimeType() {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return types.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

export function useVoiceRecorder({ maxDurationSec = 15, threshold = 18 } = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [volume, setVolume] = useState(0); // 0 a 100 para barra visual
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeMaxSec, setActiveMaxSec] = useState(maxDurationSec);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const rafIdRef = useRef(null);
  const timerIdRef = useRef(null);
  const chunksRef = useRef([]);
  const lastSpokeTimeRef = useRef(0);
  const targetDurationRef = useRef(maxDurationSec);

  useEffect(() => {
    if (!isRecording) {
      setActiveMaxSec(maxDurationSec);
      targetDurationRef.current = maxDurationSec;
    }
  }, [maxDurationSec, isRecording]);

  const cleanupAudioNodes = useCallback(() => {
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (timerIdRef.current) {
      clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setIsSpeaking(false);
    setVolume(0);
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    cleanupAudioNodes();
  }, [cleanupAudioNodes]);

  const startRecording = useCallback(
    async (customMaxSec) => {
      setError(null);
      chunksRef.current = [];

      // Ignora el argumento si viene de un evento onClick de React
      const resolvedMaxSec =
        typeof customMaxSec === 'number' && Number.isFinite(customMaxSec) && customMaxSec > 0
          ? Math.round(customMaxSec * 10) / 10
          : maxDurationSec;

      targetDurationRef.current = resolvedMaxSec;
      setActiveMaxSec(resolvedMaxSec);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        streamRef.current = stream;

        // 1. Configurar Web Audio API para analizar volumen en vivo
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }
        audioContextRef.current = audioCtx;

        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.4;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateVolume = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          const normalizedVol = Math.min(100, Math.round((avg / 110) * 100));
          setVolume(normalizedVol);

          const now = performance.now();
          if (normalizedVol > threshold) {
            lastSpokeTimeRef.current = now;
            setIsSpeaking(true);
          } else if (now - lastSpokeTimeRef.current > 140) {
            setIsSpeaking(false);
          }

          rafIdRef.current = requestAnimationFrame(updateVolume);
        };
        updateVolume();

        // 2. Configurar MediaRecorder para guardar el archivo de audio
        const mimeType = getSupportedMimeType();
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            chunksRef.current.push(e.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          setAudioBlob(blob);
          setAudioUrl((prevUrl) => {
            if (prevUrl) URL.revokeObjectURL(prevUrl);
            return url;
          });
        };

        recorder.start(100);
        setIsRecording(true);
        setElapsedSec(0);

        // Temporizador de alta precisión (50ms) para corte exacto al finalizar la duración del audio
        const startedAt = Date.now();
        timerIdRef.current = setInterval(() => {
          const rawSecs = (Date.now() - startedAt) / 1000;
          const clampedSecs = Math.min(
            targetDurationRef.current,
            Math.round(rawSecs * 10) / 10
          );
          setElapsedSec(clampedSecs);

          if (rawSecs >= targetDurationRef.current) {
            stopRecording();
          }
        }, 50);
      } catch (err) {
        cleanupAudioNodes();
        setError('No se pudo acceder al micrófono. Revisa los permisos del navegador.');
      }
    },
    [cleanupAudioNodes, maxDurationSec, stopRecording, threshold]
  );

  const resetRecording = useCallback(() => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
    setElapsedSec(0);
    setError(null);
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      cleanupAudioNodes();
    };
  }, [cleanupAudioNodes]);

  const remainingSec = Math.max(0, Number((activeMaxSec - elapsedSec).toFixed(1)));
  const progressPercent =
    activeMaxSec > 0 ? Math.min(100, Math.round((elapsedSec / activeMaxSec) * 1000) / 10) : 0;

  return {
    isRecording,
    isSpeaking,
    volume,
    elapsedSec,
    remainingSec,
    activeMaxSec,
    progressPercent,
    audioUrl,
    audioBlob,
    error,
    startRecording,
    stopRecording,
    resetRecording,
  };
}