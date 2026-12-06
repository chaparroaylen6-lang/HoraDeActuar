// src/utils/defaultAudios.js

const IMPORTED_AUDIO_MODULES = import.meta.glob('../audios/*.{mp3,wav,ogg,m4a}', {
  eager: true,
  import: 'default',
});

export const IMITATION_CATEGORIES = [
  'Todas',
  'Frases graciosas',
  'Voces de personajes',
  'Voces exageradas',
  'Emociones',
  'Personajes famosos de ficción',
  'Sonidos y expresiones',
  'Animales',
];

/**
 * Catálogo maestro de metadatos.
 * Para incorporar nuevos audios en el futuro:
 * 1. Guardá el .mp3/.wav/.ogg/.m4a en src/audios/
 * 2. Agregá un objeto aquí con match (parte del nombre de archivo), title, category, emoji y color.
 */
export const AUDIO_METADATA_CATALOG = [
  {
    match: 'te-tomaste-todo',
    title: 'Te la tomaste toda, chinwenwencha',
    category: 'Frases graciosas',
    emoji: '🍷',
    color: '#BC4AC6',
    description: 'Reclamá con indignación viral como en el clásico video argentino.',
  },
  {
    match: 'bueeeeenas',
    title: '¡Bueeeeenas!',
    category: 'Voces exageradas',
    emoji: '👋',
    color: '#6BBBF6',
    description: 'Alargá el saludo con toda la onda y el acento característico.',
  },
  {
    match: 'para-entender-la-historia-de-fnf',
    title: 'Para entender la historia de FNF',
    category: 'Personajes famosos de ficción',
    emoji: '🐻',
    color: '#FFD166',
    description: 'Narrá con tono de documental serio como si explicaras todo el lore.',
  },
  {
    match: 'peladin-y-boton-gaspi',
    title: 'Peladín y botón (Gaspi)',
    category: 'Voces de personajes',
    emoji: '🕶️',
    color: '#4ECDC4',
    description: 'Imitá la voz grave, pausada y bien porteña de Gaspi.',
  },
  {
    match: 'ay-ay-necesito-pito',
    title: '¡Ay, ay, necesito pito!',
    category: 'Voces exageradas',
    emoji: '😫',
    color: '#FF6B6B',
    description: 'Imitá el tono desesperado y exagerado del audio original.',
  },
  {
    match: 'que-olor-a-puto',
    title: '¡Qué olor a puto!',
    category: 'Emociones',
    emoji: '🤢',
    color: '#ADF1C6',
    description: 'Soltá la frase con total indignación y cara de asco.',
  },
  {
    match: 'ayyy-ayyy-ayyy-scream',
    title: '¡Ayyy, ayyy, ayyy! (Scream)',
    category: 'Sonidos y expresiones',
    emoji: '😱',
    color: '#FF4D6D',
    description: 'Pegá ese grito agudo y dramático con toda la potencia del micrófono.',
  },
  {
    match: 'me-encanta-esta-vaina',
    title: '¡Me encanta esta vaina!',
    category: 'Emociones',
    emoji: '🤩',
    color: '#FFD166',
    description: 'Ponele todo el entusiasmo y el sabor caribeño a la frase.',
  },
  {
    match: 'dama',
    title: '¿Cuál dama? (Candy Candy)',
    category: 'Personajes famosos de ficción',
    emoji: '🎀',
    color: '#F472B6',
    description: '¡Ponele todo el drama telenovelesco de Candy Candy!',
  },
  {
    match: 'deeeam',
    title: '¡Deeeam! (DAMN Meme)',
    category: 'Sonidos y expresiones',
    emoji: '😲',
    color: '#38BDF8',
    description: 'Alargá ese "¡Deeeaaam!" con toda la sorpresa del mundo.',
  },
  {
    match: 'doofenshmirtz',
    title: 'Doofenshmirtz Malvados y Asociados',
    category: 'Personajes famosos de ficción',
    emoji: '🧪',
    color: '#A78BFA',
    description: 'Cantá el jingle oficial del Dr. Doofenshmirtz.',
  },
  {
    match: 'estaba-paralizado',
    title: 'Estaba paralizado con mucho miedo',
    category: 'Emociones',
    emoji: '😨',
    color: '#6BBBF6',
    description: 'Relatá el susto con voz temblorosa y épica.',
  },
  {
    match: 'esta-perra',
    title: '¡Esta perra está loca!',
    category: 'Frases graciosas',
    emoji: '💅',
    color: '#BC4AC6',
    description: 'Imitá el tono exacto de indignación absoluta.',
  },
  {
    match: 'jarona',
    title: 'Flowery Jarona (Efecto de Sonido)',
    category: 'Sonidos y expresiones',
    emoji: '🎺',
    color: '#ADF1C6',
    description: 'Reproducí este efecto sonoro con tu mejor boca-FX.',
  },
  {
    match: 'leave-me-alone',
    title: '¡Leave me alone! (Akira)',
    category: 'Personajes famosos de ficción',
    emoji: '🧠',
    color: '#FF6B6B',
    description: 'Gritá con desesperación psíquica estilo Akira.',
  },
  {
    match: 'llamen-a-la-policia',
    title: '¡Por favor llamen a la policía!',
    category: 'Emociones',
    emoji: '🚨',
    color: '#38BDF8',
    description: 'Pedí ayuda con el tono más icónico de internet.',
  },
  {
    match: 'mi-primera-chamb',
    title: 'Mi primera chamba',
    category: 'Frases graciosas',
    emoji: '👷',
    color: '#FFD166',
    description: 'Entoná el clásico himno de los accidentes laborales.',
  },
  {
    match: 'no-lo-se-rick',
    title: 'No lo sé Rick, parece falso',
    category: 'Voces de personajes',
    emoji: '🧐',
    color: '#4ECDC4',
    description: 'Ponele cara y voz de experto desconfiado.',
  },
  {
    match: 'oh-shit-here-we-go',
    title: 'Ah shit, here we go again',
    category: 'Personajes famosos de ficción',
    emoji: '🚶',
    color: '#ADF1C6',
    description: 'Caminá por Grove Street con resignación total.',
  },
  {
    match: 'otra-vez-anthony',
    title: '¡Otra vez Anthony! (Celos)',
    category: 'Emociones',
    emoji: '💔',
    color: '#F472B6',
    description: 'Reclamá con celos dramáticos estilo novela.',
  },
  {
    match: 'pero-sacame-foto',
    title: '¡Pero sacame foto!',
    category: 'Frases graciosas',
    emoji: '📸',
    color: '#6BBBF6',
    description: 'Imitá la energía y el acento del viral.',
  },
  {
    match: 'que-choto-que-sos',
    title: '¡Qué choto que sos! (El único árbol)',
    category: 'Frases graciosas',
    emoji: '🌳',
    color: '#FFD166',
    description: 'Indignate como si hubieran chocado el único árbol.',
  },
  {
    match: 'victor-le-dice-a-joe',
    title: 'Víctor le dice a Joel (Jovani Vázquez)',
    category: 'Voces exageradas',
    emoji: '🎤',
    color: '#BC4AC6',
    description: 'Soltá la frase con toda la actitud de Jovani.',
  },
];

function enrichAudioEntry(rawItem, index = 0) {
  const url = rawItem.url || rawItem.audioUrl || '';
  const fileName = decodeURIComponent(url.split('/').pop() || rawItem.id || '');
  const baseKey = fileName.replace(/\.[^/.]+$/, '').toLowerCase();

  const meta = AUDIO_METADATA_CATALOG.find(
    (m) =>
      baseKey.includes(m.match) ||
      (rawItem.id || '').toLowerCase().includes(m.match)
  );

  return {
    id: rawItem.id || `audio-${index}-${baseKey}`,
    title: meta?.title || rawItem.title || rawItem.name || `Desafío #${index + 1}`,
    name: meta?.title || rawItem.title || rawItem.name || `Desafío #${index + 1}`,
    category: meta?.category || rawItem.category || 'Frases graciosas',
    emoji: meta?.emoji || rawItem.emoji || '🎙️',
    color: meta?.color || rawItem.color || '#6BBBF6',
    description:
      meta?.description ||
      rawItem.description ||
      'Escuchá con atención e imitalo lo mejor posible.',
    url,
    audioUrl: url,
    duration: rawItem.duration || null,
    isPreset: true,
  };
}

export const DEFAULT_AUDIOS = Object.entries(IMPORTED_AUDIO_MODULES).map(
  ([filePath, resolvedUrl], index) => {
    const fileName = filePath.split('/').pop() || `audio-${index + 1}.mp3`;
    const baseKey = fileName.replace(/\.[^/.]+$/, '').toLowerCase();
    return enrichAudioEntry(
      {
        id: `preset-${baseKey}`,
        url: resolvedUrl,
      },
      index
    );
  }
);

export function buildDefaultAudioPool(customCatalog = []) {
  const source =
    Array.isArray(customCatalog) && customCatalog.length > 0
      ? customCatalog
      : DEFAULT_AUDIOS;

  return source
    .filter((item) => item?.url || item?.audioUrl)
    .map((item, idx) => enrichAudioEntry(item, idx));
}

export const getAudioDurationSec = (url) =>
  new Promise((resolve) => {
    if (!url) {
      resolve(8);
      return;
    }

    const audio = new Audio();
    audio.preload = 'metadata';

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        resolve(Math.max(1, Math.ceil(audio.duration * 10) / 10));
      } else {
        resolve(8);
      }
    };

    audio.onerror = () => resolve(8);
    audio.src = url;
  });