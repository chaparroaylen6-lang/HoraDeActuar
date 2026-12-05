// server/dubbingExport.js
import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';

const router = express.Router();
const upload = multer({ dest: os.tmpdir() });

router.post('/export', upload.any(), (req, res) => {
  const files = req.files || [];
  const videoFile = files.find((f) => f.fieldname === 'video');
  if (!videoFile) {
    return res.status(400).json({ error: 'Falta el archivo de video.' });
  }

  const timeline = JSON.parse(req.body.timeline || '[]');
  const ambientVolume = Number(req.body.ambientVolume ?? 0.7);
  const outputPath = path.join(os.tmpdir(), `dubbing-${Date.now()}.mp4`);

  const args = ['-y', '-i', videoFile.path];
  const takeFiles = [];

  timeline.forEach((item) => {
    const f = files.find((file) => file.fieldname === item.fieldName);
    if (f) {
      args.push('-i', f.path);
      takeFiles.push({ ...item, path: f.path });
    }
  });

  // Construir filter_complex mezclando audio original (si existe) + voces sincronizadas con adelay
  const filterParts = [];
  const mixInputs = [];

  // Pista ambiental opcional del video original ([0:a?])
  filterParts.push(`[0:a?]volume=${ambientVolume}[amb]`);
  mixInputs.push('[amb]');

  takeFiles.forEach((take, idx) => {
    const inputIdx = idx + 1;
    const delayMs = Math.max(0, Math.round((Number(take.start) || 0) * 1000));
    const vol = Number(take.volume ?? 1);
    filterParts.push(
      `[${inputIdx}:a]adelay=${delayMs}|${delayMs},volume=${vol}[v${idx}]`
    );
    mixInputs.push(`[v${idx}]`);
  });

  if (takeFiles.length > 0) {
    filterParts.push(
      `${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0[aout]`
    );
    args.push(
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '0:v:0',
      '-map',
      '[aout]',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      outputPath
    );
  } else {
    args.push('-c', 'copy', outputPath);
  }

  execFile('ffmpeg', args, (err) => {
    // Limpiar temporales de entrada
    files.forEach((f) => fs.unlink(f.path, () => {}));

    if (err) {
      return res.status(500).json({ error: 'Error ejecutando FFmpeg', details: err.message });
    }

    res.download(outputPath, 'doblaje-final.mp4', () => {
      fs.unlink(outputPath, () => {});
    });
  });
});

export default router;