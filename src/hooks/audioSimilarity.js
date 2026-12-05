// src/utils/audioSimilarity.js

async function decodeToMonoPCM(audioCtx, source) {
  let arrayBuffer;
  if (source instanceof Blob) {
    arrayBuffer = await source.arrayBuffer();
  } else {
    const res = await fetch(source);
    arrayBuffer = await res.arrayBuffer();
  }

  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  const numChannels = audioBuffer.numberOfChannels;
  const length = audioBuffer.length;
  const mono = new Float32Array(length);

  for (let ch = 0; ch < numChannels; ch++) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      mono[i] += channelData[i] / numChannels;
    }
  }

  return { samples: mono, sampleRate: audioBuffer.sampleRate };
}

// Recorta silencios muertos al principio y al final para alinear las tomas
function trimSilence(samples, sampleRate, thresholdRatio = 0.06) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }

  // Si el audio es prácticamente silencio total (micrófono muteado)
  if (peak < 0.015) return new Float32Array(0);

  const threshold = peak * thresholdRatio;
  const pad = Math.floor(sampleRate * 0.04); // 40ms de margen

  let start = 0;
  while (start < samples.length && Math.abs(samples[start]) < threshold) {
    start++;
  }

  let end = samples.length - 1;
  while (end > start && Math.abs(samples[end]) < threshold) {
    end--;
  }

  start = Math.max(0, start - pad);
  end = Math.min(samples.length - 1, end + pad);

  return samples.slice(start, end + 1);
}

// Estima el tono fundamental (Hz) de un fragmento mediante autocorrelación
function detectPitchHz(frame, sampleRate) {
  const minFreq = 75;  // Voz grave (~D2)
  const maxFreq = 500; // Voz aguda (~B4)
  const minLag = Math.floor(sampleRate / maxFreq);
  const maxLag = Math.min(Math.floor(sampleRate / minFreq), Math.floor(frame.length / 2));

  let rms = 0;
  for (let i = 0; i < frame.length; i++) {
    rms += frame[i] * frame[i];
  }
  rms = Math.sqrt(rms / frame.length);
  if (rms < 0.015) return 0; // Fragmento sin voz

  let bestLag = -1;
  let bestCorr = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    let normA = 0;
    let normB = 0;
    const limit = frame.length - lag;

    for (let i = 0; i < limit; i++) {
      corr += frame[i] * frame[i + lag];
      normA += frame[i] * frame[i];
      normB += frame[i + lag] * frame[i + lag];
    }

    const denom = Math.sqrt(normA * normB);
    const normalizedCorr = denom > 0 ? corr / denom : 0;

    if (normalizedCorr > bestCorr) {
      bestCorr = normalizedCorr;
      bestLag = lag;
    }
  }

  return bestCorr > 0.45 && bestLag > 0 ? sampleRate / bestLag : 0;
}

// Extrae vectores característicos en N ventanas de tiempo normalizadas
function extractFeatures(samples, sampleRate, numFrames = 64) {
  const frameSize = Math.floor(samples.length / numFrames);
  const rmsEnvelope = new Float32Array(numFrames);
  const zcrContour = new Float32Array(numFrames);
  const crestContour = new Float32Array(numFrames);
  const pitchContour = new Float32Array(numFrames);

  for (let f = 0; f < numFrames; f++) {
    const offset = f * frameSize;
    const frame = samples.subarray(offset, offset + frameSize);

    let sumSq = 0;
    let peak = 0;
    let zeroCrossings = 0;

    for (let i = 0; i < frame.length; i++) {
      const val = frame[i];
      const abs = Math.abs(val);
      sumSq += val * val;
      if (abs > peak) peak = abs;
      if (i > 0 && ((frame[i - 1] >= 0 && val < 0) || (frame[i - 1] < 0 && val >= 0))) {
        zeroCrossings++;
      }
    }

    const rms = Math.sqrt(sumSq / frame.length);
    rmsEnvelope[f] = rms;
    zcrContour[f] = zeroCrossings / frame.length;
    crestContour[f] = rms > 0.0001 ? Math.min(10, peak / rms) : 0;
    pitchContour[f] = detectPitchHz(frame, sampleRate);
  }

  return {
    durationSec: samples.length / sampleRate,
    rmsEnvelope,
    zcrContour,
    crestContour,
    pitchContour,
  };
}

function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? Math.max(0, Math.min(1, dot / denom)) : 0;
}

/**
 * Compara el audio original con la imitación y devuelve:
 * { totalPoints: 0..1000, toneScore: 0..100, rhythmScore: 0..100, waveformScore: 0..100 }
 */
export async function evaluateVoiceSimilarity(originalSource, imitationSource) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();

  try {
    const [origPCM, imitPCM] = await Promise.all([
      decodeToMonoPCM(audioCtx, originalSource),
      decodeToMonoPCM(audioCtx, imitationSource),
    ]);

    const trimmedOrig = trimSilence(origPCM.samples, origPCM.sampleRate);
    const trimmedImit = trimSilence(imitPCM.samples, imitPCM.sampleRate);

    if (trimmedOrig.length < 400 || trimmedImit.length < 400) {
      return { totalPoints: 0, toneScore: 0, rhythmScore: 0, waveformScore: 0 };
    }

    const featOrig = extractFeatures(trimmedOrig, origPCM.sampleRate);
    const featImit = extractFeatures(trimmedImit, imitPCM.sampleRate);

    // 1. RITMO (40%): Envolvente de energía + precisión de duración
    const envelopeSim = cosineSimilarity(featOrig.rmsEnvelope, featImit.rmsEnvelope);
    const minDur = Math.min(featOrig.durationSec, featImit.durationSec);
    const maxDur = Math.max(featOrig.durationSec, featImit.durationSec);
    const durationRatio = maxDur > 0 ? minDur / maxDur : 0;
    const rawRhythm = envelopeSim * 0.72 + durationRatio * 0.28;

    // 2. TONO / ENTONACIÓN (35%): Contorno melódico en semitonos relativos
    const origSemitones = [];
    const imitSemitones = [];
    for (let i = 0; i < featOrig.pitchContour.length; i++) {
      if (featOrig.pitchContour[i] > 0 && featImit.pitchContour[i] > 0) {
        origSemitones.push(12 * Math.log2(featOrig.pitchContour[i] / 100));
        imitSemitones.push(12 * Math.log2(featImit.pitchContour[i] / 100));
      }
    }

    let rawTone = 0.5;
    if (origSemitones.length >= 4) {
      const meanO = origSemitones.reduce((a, b) => a + b, 0) / origSemitones.length;
      const meanI = imitSemitones.reduce((a, b) => a + b, 0) / imitSemitones.length;

      let diffSum = 0;
      for (let i = 0; i < origSemitones.length; i++) {
        const relO = origSemitones[i] - meanO;
        const relI = imitSemitones[i] - meanI;
        diffSum += Math.abs(relO - relI);
      }
      const avgSemitoneError = diffSum / origSemitones.length;
      // 0 semitonos de error = 1.0; >= 8 semitonos = 0.0
      rawTone = Math.max(0, Math.min(1, 1 - avgSemitoneError / 8));
    } else {
      // Fallback para sonidos percusivos o susurros sin tono claro
      rawTone = envelopeSim * 0.85;
    }

    // 3. FORMA DE ONDA (25%): Cruces por cero (ZCR) + dinámica de cresta
    const zcrSim = cosineSimilarity(featOrig.zcrContour, featImit.zcrContour);
    const crestSim = cosineSimilarity(featOrig.crestContour, featImit.crestContour);
    const rawWaveform = zcrSim * 0.6 + crestSim * 0.4;

    // Ajuste de curva jugable (recompensa buenas imitaciones sin regalar puntos por ruido)
    const toPercent = (val) => Math.round(Math.min(100, Math.max(0, Math.pow(val, 0.85) * 100)));

    const rhythmScore = toPercent(rawRhythm);
    const toneScore = toPercent(rawTone);
    const waveformScore = toPercent(rawWaveform);

    const weighted = rhythmScore * 0.4 + toneScore * 0.35 + waveformScore * 0.25;
    const totalPoints = Math.round(weighted * 10); // Escala 0 a 1000 puntos por ronda

    return {
      totalPoints,
      toneScore,
      rhythmScore,
      waveformScore,
    };
  } finally {
    if (audioCtx.state !== 'closed') {
      await audioCtx.close().catch(() => {});
    }
  }
}