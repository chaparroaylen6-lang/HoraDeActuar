// src/utils/dubbingStorage.js
import { DEFAULT_DUBBING_SCENES } from '../data/dubbingScenes';

const SCRIPT_OVERRIDES_KEY = 'hda_dubbing_script_overrides_v1';
const CUSTOM_SCENES_META_KEY = 'hda_dubbing_custom_scenes_v1';
const DB_NAME = 'HoraDeActuarDubbingDB';
const STORE_NAME = 'customVideos';

function openVideoDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomVideoBlob(sceneId, fileOrBlob) {
  const db = await openVideoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(fileOrBlob, sceneId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCustomVideoUrl(sceneId) {
  const db = await openVideoDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(sceneId);
    req.onsuccess = () => {
      if (req.result instanceof Blob) {
        resolve(URL.createObjectURL(req.result));
      } else {
        resolve('');
      }
    };
    req.onerror = () => resolve('');
  });
}

export async function deleteCustomVideoBlob(sceneId) {
  const db = await openVideoDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(sceneId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export function getScriptOverrides() {
  try {
    return JSON.parse(localStorage.getItem(SCRIPT_OVERRIDES_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveSceneScriptOverride(sceneId, updatedScript) {
  const all = getScriptOverrides();
  all[sceneId] = updatedScript;
  localStorage.setItem(SCRIPT_OVERRIDES_KEY, JSON.stringify(all));
}

export function restoreOriginalSceneScript(sceneId) {
  const all = getScriptOverrides();
  delete all[sceneId];
  localStorage.setItem(SCRIPT_OVERRIDES_KEY, JSON.stringify(all));
}

export async function loadAllDubbingScenes() {
  const overrides = getScriptOverrides();
  const baseScenes = DEFAULT_DUBBING_SCENES.map((scene) => ({
    ...scene,
    script: overrides[scene.id] ? overrides[scene.id] : scene.script,
  }));

  let customMetas = [];
  try {
    customMetas = JSON.parse(localStorage.getItem(CUSTOM_SCENES_META_KEY) || '[]');
  } catch {
    customMetas = [];
  }

  const customScenes = await Promise.all(
    customMetas.map(async (meta) => {
      const videoUrl = await getCustomVideoUrl(meta.id);
      return {
        ...meta,
        videoUrl,
        isCustom: true,
        script: overrides[meta.id] ? overrides[meta.id] : meta.script,
        originalScriptBackup: meta.originalScriptBackup || meta.script,
      };
    })
  );

  return [...baseScenes, ...customScenes];
}

export async function saveCustomScene(sceneData, videoBlob) {
  if (videoBlob) {
    await saveCustomVideoBlob(sceneData.id, videoBlob);
  }
  let customMetas = [];
  try {
    customMetas = JSON.parse(localStorage.getItem(CUSTOM_SCENES_META_KEY) || '[]');
  } catch {
    customMetas = [];
  }

  const { videoUrl, ...serializableMeta } = sceneData;
  const idx = customMetas.findIndex((s) => s.id === sceneData.id);
  if (idx >= 0) {
    customMetas[idx] = serializableMeta;
  } else {
    customMetas.push(serializableMeta);
  }
  localStorage.setItem(CUSTOM_SCENES_META_KEY, JSON.stringify(customMetas));
}