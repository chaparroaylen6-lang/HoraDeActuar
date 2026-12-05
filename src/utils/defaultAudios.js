// src/utils/defaultAudios.js

const IMPORTED_AUDIO_MODULES = import.meta.glob('../audios/*.{mp3,wav,ogg,m4a}', {
  eager: true,
  import: 'default',
});

const resolveDefaultAudioUrl = (url = '') => {
  if (!url) return '';
  const fileName = url.split('/').pop();
  const importedAudio = Object.entries(IMPORTED_AUDIO_MODULES).find(([filePath]) =>
    filePath.endsWith(`/${fileName}`)
  )?.[1];

  return importedAudio || url;
};

export const DEFAULT_AUDIOS = [
  {
    id: 'preset-te-tomaste-todo',
    title: 'Te la tomaste toda, chinwenwencha',
    category: 'Virales',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/te-tomaste-todo.mp3',
    isPreset: true,
  },
  {
    id: 'preset-bueeeeenas',
    title: '¡Bueeeeenas!',
    category: 'Memes',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/bueeeeenas.mp3',
    isPreset: true,
  },
  {
    id: 'preset-para-entender-la-historia-de-fnf',
    title: 'Para entender la historia de FNF',
    category: 'Videojuegos',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/para-entender-la-historia-de-fnf.mp3',
    isPreset: true,
  },
  {
    id: 'preset-peladin-y-boton-gaspi',
    title: 'Peladín y botón (Gaspi)',
    category: 'Virales',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/peladin-y-boton-gaspi.mp3',
    isPreset: true,
  },
  {
    id: 'preset-ay-ay-necesito-pito',
    title: '¡Ay, ay, necesito pito!',
    category: 'Memes',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/ay-ay-necesito-pito.mp3',
    isPreset: true,
  },
  {
    id: 'preset-que-olor-a-puto',
    title: '¡Qué olor a puto!',
    category: 'Memes',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/que-olor-a-puto.mp3',
    isPreset: true,
  },
  {
    id: 'preset-ayyy-ayyy-ayyy-scream',
    title: '¡Ayyy, ayyy, ayyy! (Scream)',
    category: 'Efectos',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/ayyy-ayyy-ayyy-scream.mp3',
    isPreset: true,
  },
  {
    id: 'preset-me-encanta-esta-vaina',
    title: '¡Me encanta esta vaina!',
    category: 'Memes',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/me-encanta-esta-vaina.mp3',
    isPreset: true,
  },
  {
    id: 'preset-dama',
    title: '¿Cuál dama? (Candy Candy)',
    category: 'Novelas',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/dama.mp3',
    isPreset: true,
  },
  {
    id: 'preset-deeeam',
    title: '¡Deeeam! (DAMN Meme)',
    category: 'Memes',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/deeeeam.mp3',
    isPreset: true,
  },
  {
    id: 'preset-doofenshmirtz',
    title: 'Doofenshmirtz Malvados y Asociados',
    category: 'Caricaturas',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/Doofenshmirtz-Malvado- y-Asociados.mp3',
    isPreset: true,
  },
  {
    id: 'preset-paralizado',
    title: 'Estaba paralizado con mucho miedo',
    category: 'Virales',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/estaba-paralizado.mp3',
    isPreset: true,
  },
  {
    id: 'preset-esta-perra',
    title: '¡Esta perra está loca!',
    category: 'Memes',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/Esta-perra-esta-loca.mp3',
    isPreset: true,
  },
  {
    id: 'preset-jarona',
    title: 'Flowery Jarona (Efecto de Sonido)',
    category: 'Efectos',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/jarona.mp3',
    isPreset: true,
  },
  {
    id: 'preset-leave-me-alone',
    title: '¡Leave me alone! (Akira)',
    category: 'Anime',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/leave-me-alone.mp3',
    isPreset: true,
  },
  {
    id: 'preset-policia',
    title: '¡Por favor llamen a la policía!',
    category: 'Virales',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/llamen-a-la-policia.mp3',
    isPreset: true,
  },
  {
    id: 'preset-primera-chamba',
    title: 'Mi primera chamba',
    category: 'Canciones',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/mi-primera-chamba.mp3',
    isPreset: true,
  },
  {
    id: 'preset-no-lo-se-rick',
    title: 'No lo sé Rick, parece falso',
    category: 'TV',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/no-lo-se-rick-parece-falso.mp3',
    isPreset: true,
  },
  {
    id: 'preset-here-we-go',
    title: 'Ah shit, here we go again',
    category: 'Videojuegos',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/oh-shit-here-we-go-again.mp3',
    isPreset: true,
  },
  {
    id: 'preset-anthony',
    title: '¡Otra vez Anthony! (Celos)',
    category: 'Novelas',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/otra-vez-anthony.mp3',
    isPreset: true,
  },
  {
    id: 'preset-sacame-foto',
    title: '¡Pero sacame foto!',
    category: 'Virales',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/pero-sacame-foto.mp3',
    isPreset: true,
  },
  {
    id: 'preset-unico-arbol',
    title: '¡Qué choto que sos! (El único árbol)',
    category: 'Virales',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/que-choto-que-sos.mp3',
    isPreset: true,
  },
  {
    id: 'preset-victor-joel',
    title: 'Víctor le dice a Joel (Jovani Vázquez)',
    category: 'Virales',
    ownerId: 'system-pack',
    ownerName: 'Paquete Oficial',
    url: '/audios/victor-le-dice-a-joel.mp3',
    isPreset: true,
  },
].map((audio) => ({ ...audio, url: resolveDefaultAudioUrl(audio.url) }));

/**
 * Construye el banco predeterminado priorizando los audios importados desde src/audios/
 * (si existen) y usando DEFAULT_AUDIOS (/audios/*.mp3) como respaldo.
 */
export function buildDefaultAudioPool(customCatalog = []) {
  if (Array.isArray(customCatalog) && customCatalog.length > 0) {
    return customCatalog
      .filter((item) => item?.url || item?.audioUrl)
      .map((item, idx) => ({
        id: item.id || `preset-catalog-${idx}`,
        title: item.title || item.name || `Audio #${idx + 1}`,
        ownerId: 'system-pack',
        ownerName: 'Paquete Oficial',
        url: item.url || item.audioUrl,
        isPreset: true,
      }));
  }

  return DEFAULT_AUDIOS;
}

/**
 * Lee la duración real en segundos (redondeada a 1 decimal) de cualquier URL o Blob de audio.
 */
export const getAudioDurationSec = (url) =>
  new Promise((resolve) => {
    if (!url) {
      resolve(10);
      return;
    }

    const audio = new Audio();
    audio.preload = 'metadata';

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        resolve(Math.max(0.8, Math.ceil(audio.duration * 10) / 10));
      } else {
        resolve(10);
      }
    };

    audio.onerror = () => resolve(10);
    audio.src = url;
  });