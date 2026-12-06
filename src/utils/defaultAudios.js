// src/utils/defaultAudios.js

const IMPORTED_AUDIO_MODULES = import.meta.glob('../audios/*.{mp3,wav,ogg,m4a}', {
  eager: true,
  import: 'default',
});

const CUSTOM_AUDIOS_STORAGE_KEY = 'hda_custom_imitation_audios_v1';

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
 * Catálogo maestro de metadatos y transcripciones.
 */
export const AUDIO_METADATA_CATALOG = [
  {
    match: 'te-tomaste-todo',
    title: 'Te la tomaste toda, chinwenwencha',
    category: 'Frases graciosas',
    emoji: '🍷',
    color: '#BC4AC6',
    description: 'Reclamá con indignación viral como en el clásico video argentino.',
    transcript: 'Te la tomaste toda, chinwenwencha...',
  },
  {
    match: 'bueeeeenas',
    title: '¡Bueeeeenas!',
    category: 'Voces exageradas',
    emoji: '👋',
    color: '#6BBBF6',
    description: 'Alargá el saludo con toda la onda y el acento característico.',
    transcript: '¡Bueeeeenas!',
  },
  {
    match: 'para-entender-la-historia-de-fnf',
    title: 'Para entender la historia de FNF',
    category: 'Personajes famosos de ficción',
    emoji: '🐻',
    color: '#FFD166',
    description: 'Narrá con tono de documental serio como si explicaras todo el lore.',
    transcript:
      'Para entender la historia de Five Nights at Freddy’s hay que olvidarse que estos son juegos y quiero que tomen realmente a esta saga como lo que es. terror? si, pero sobre todo: ciencia ficción',
  },
  {
    match: 'peladin-y-boton-gaspi',
    title: 'Peladín y botón (Gaspi)',
    category: 'Voces de personajes',
    emoji: '🕶️',
    color: '#4ECDC4',
    description: 'Imitá la voz grave, pausada y bien porteña de Gaspi.',
    transcript: 'Peladín peladín, Peladín y botón.',
  },
  {
    match: 'ay-ay-necesito-pito',
    title: '¡Ay, ay, necesito pito!',
    category: 'Voces exageradas',
    emoji: '😫',
    color: '#FF6B6B',
    description: 'Imitá el tono desesperado y exagerado del audio original.',
    transcript: '¡Ay, ay, necesito pito!',
  },
  {
    match: 'que-olor-a-puto',
    title: '¡Qué olor a puto!',
    category: 'Emociones',
    emoji: '🤢',
    color: '#ADF1C6',
    description: 'Soltá la frase con total indignación y cara de asco.',
    transcript: ' *sniff sniff sniff* ¡Qué olor a puto! *sniff sniff* Aaaah sos vos jojo, *sniff sniff sniff* alto puto',
  },
  {
    match: 'ayyy-ayyy-ayyy-scream',
    title: '¡Ayyy, ayyy, ayyy! (Scream)',
    category: 'Sonidos y expresiones',
    emoji: '😱',
    color: '#FF4D6D',
    description: 'Pegá ese grito agudo y dramático con toda la potencia del micrófono.',
    transcript: '¡Ayyy, ayyy, ayyy, aaay!',
  },
  {
    match: 'me-encanta-esta-vaina',
    title: '¡Me encanta esta vaina!',
    category: 'Emociones',
    emoji: '🤩',
    color: '#FFD166',
    description: 'Ponele todo el entusiasmo y el sabor caribeño a la frase.',
    transcript: 'Un video ma gente, me encanta esta vaina',
  },
  {
    match: 'dama',
    title: '¿Cuál dama? (Candy Candy)',
    category: 'Personajes famosos de ficción',
    emoji: '🎀',
    color: '#F472B6',
    description: '¡Ponele todo el drama telenovelesco de Candy Candy!',
    transcript: 'Maldita... te obligare a hablar!, Vas a pegarle a una dama? Dama? Quien es la dama aquí? Tu eres una zorra disfrazada de dama!',
  },
  {
    match: 'deeeam',
    title: '¡Deeeam! (DAMN Meme)',
    category: 'Sonidos y expresiones',
    emoji: '😲',
    color: '#38BDF8',
    description: 'Alargá ese "¡Deeeaaam!" con toda la sorpresa del mundo.',
    transcript: '¡Deeeaaam!',
  },
  {
    match: 'doofenshmirtz',
    title: 'Doofenshmirtz Malvados y Asociados',
    category: 'Personajes famosos de ficción',
    emoji: '🧪',
    color: '#A78BFA',
    description: 'Cantá el jingle oficial del Dr. Doofenshmirtz.',
    transcript: '¡Doofenshmirtz Malvados y Asociados!',
  },
  {
    match: 'estaba-paralizado',
    title: 'Estaba paralizado con mucho miedo',
    category: 'Emociones',
    emoji: '😨',
    color: '#6BBBF6',
    description: 'Relatá el susto con voz temblorosa y épica.',
    transcript: 'Estaba paralizado con mucho miedo y no me podía mover... enfrente de mi estaba una criatura demasiado horrible, es decir estamos hablando del mismisimo momo',
  },
  {
    match: 'esta-perra',
    title: '¡Esta perra está loca!',
    category: 'Frases graciosas',
    emoji: '💅',
    color: '#BC4AC6',
    description: 'Imitá el tono exacto de indignación absoluta.',
    transcript: '¡Esta perra está loca!',
  },
  {
    match: 'jarona',
    title: 'Flowery Jarona (Efecto de Sonido)',
    category: 'Sonidos y expresiones',
    emoji: '🎺',
    color: '#ADF1C6',
    description: 'Reproducí este efecto sonoro con tu mejor boca-FX.',
    transcript: 'JaRona!',
  },
  {
    match: 'leave-me-alone',
    title: '¡Leave me alone! (Akira)',
    category: 'Personajes famosos de ficción',
    emoji: '🧠',
    color: '#FF6B6B',
    description: 'Gritá con desesperación psíquica estilo Akira.',
    transcript: '¡Leave me alone! ... ¡ÁÁÁH! (akira...akira) AAAAH!',
  },
  {
    match: 'llamen-a-la-policia',
    title: '¡Por favor llamen a la policía!',
    category: 'Emociones',
    emoji: '🚨',
    color: '#38BDF8',
    description: 'Pedí ayuda con el tono más icónico de internet.',
    transcript: '¡Por favor llamen a la policía! Me estan matandoOOOO!',
  },
  {
    match: 'mi-primera-chamb',
    title: 'Mi primera chamba',
    category: 'Frases graciosas',
    emoji: '👷',
    color: '#FFD166',
    description: 'Entoná el clásico himno de los accidentes laborales.',
    transcript: 'Mi primera chamba, me acuerdo el día en que de la chamba yo me enamoré...',
  },
  {
    match: 'no-lo-se-rick',
    title: 'No lo sé Rick, parece falso',
    category: 'Voces de personajes',
    emoji: '🧐',
    color: '#4ECDC4',
    description: 'Ponele cara y voz de experto desconfiado.',
    transcript: 'No lo sé Rick, parece falso.',
  },
  {
    match: 'oh-shit-here-we-go',
    title: 'Ah shit, here we go again',
    category: 'Personajes famosos de ficción',
    emoji: '🚶',
    color: '#ADF1C6',
    description: 'Caminá por Grove Street con resignación total.',
    transcript: 'Ah shit, here we go again.',
  },
  {
    match: 'otra-vez-anthony',
    title: '¡Otra vez Anthony! (Celos)',
    category: 'Emociones',
    emoji: '💔',
    color: '#F472B6',
    description: 'Reclamá con celos dramáticos estilo novela.',
    transcript: '¡Otra vez Anthony! Deja de compararnos, quieres?... Pero terry...Esta muerto, se cayo de una caballo, Basta Terry!',
  },
  {
    match: 'pero-sacame-foto',
    title: '¡Pero sacame foto!',
    category: 'Frases graciosas',
    emoji: '📸',
    color: '#6BBBF6',
    description: 'Imitá la energía y el acento del viral.',
    transcript: '...Dala que me kgo quemando, bueno la cámara querías, ¡y sácame foto! que pelotuda que sos',
  },
  {
    match: 'que-choto-que-sos',
    title: '¡Qué choto que sos! (El único árbol)',
    category: 'Frases graciosas',
    emoji: '🌳',
    color: '#FFD166',
    description: 'Indignate como si hubieran chocado el único árbol.',
    transcript: 'Vamo nano, muy bien nano dale...¡Ay Qué choto que sos! ¡El único árbol que hay y te lo venís a tragar! Pero hay que ser pelotudo',
  },
  {
    match: 'victor-le-dice-a-joel',
    title: 'Víctor le dice a Joel (Jovani Vázquez)',
    category: 'Voces exageradas',
    emoji: '🎤',
    color: '#BC4AC6',
    description: 'Soltá la frase con toda la actitud de Jovani.',
    transcript: 'Víctor le dice a Joel, móntate en mi motOora... pero de momento Joel le dice a Victor: Desayuna con huevo!',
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
    category: rawItem.category || meta?.category || 'Frases graciosas',
    emoji: rawItem.emoji || meta?.emoji || '🎙️',
    color: rawItem.color || meta?.color || '#6BBBF6',
    description:
      rawItem.description ||
      meta?.description ||
      'Escuchá con atención e imitalo lo mejor posible.',
    transcript: (rawItem.transcript ?? meta?.transcript ?? '').trim(),
    url,
    audioUrl: url,
    duration: rawItem.duration || null,
    isPreset: rawItem.isPreset ?? true,
    isCustom: Boolean(rawItem.isCustom),
    uploadedBy: rawItem.uploadedBy || '',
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

export function getStoredCustomAudios() {
  try {
    const raw = localStorage.getItem(CUSTOM_AUDIOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item?.url || item?.audioUrl)
      .map((item, idx) => enrichAudioEntry({ ...item, isCustom: true }, idx));
  } catch {
    return [];
  }
}

export function saveStoredCustomAudio(audioEntry) {
  if (!audioEntry?.url) return;
  try {
    // Evitar guardar DataURLs gigantes en localStorage
    if (audioEntry.url.startsWith('data:') && audioEntry.url.length > 1_500_000) {
      return;
    }
    const existing = getStoredCustomAudios();
    const filtered = existing.filter((item) => item.id !== audioEntry.id);
    const updated = [enrichAudioEntry({ ...audioEntry, isCustom: true }, 0), ...filtered].slice(
      0,
      30
    );
    localStorage.setItem(CUSTOM_AUDIOS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignorar si localStorage está lleno
  }
}

export function buildDefaultAudioPool(customCatalog = []) {
  const baseSource =
    Array.isArray(customCatalog) && customCatalog.length > 0
      ? customCatalog
      : DEFAULT_AUDIOS;

  const storedCustom = getStoredCustomAudios();
  const merged = [...storedCustom, ...baseSource];
  const seenIds = new Set();

  return merged
    .filter((item) => {
      const hasUrl = Boolean(item?.url || item?.audioUrl);
      const key = item?.id || item?.url || item?.audioUrl;
      if (!hasUrl || seenIds.has(key)) return false;
      seenIds.add(key);
      return true;
    })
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