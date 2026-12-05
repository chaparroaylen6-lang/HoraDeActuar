// src/data/dubbingScenes.js

const VIDEO_MODULES = import.meta.glob('../videos/*.mp4', {
  eager: true,
  import: 'default',
});

function resolveVideoUrl(targetFileName) {
  const normalizedTarget = targetFileName.toLowerCase();
  for (const [rawPath, resolvedUrl] of Object.entries(VIDEO_MODULES)) {
    const decodedPath = decodeURIComponent(rawPath);
    const fileName = decodedPath.split('/').pop()?.toLowerCase();
    if (fileName === normalizedTarget) {
      return resolvedUrl;
    }
  }
  return '';
}

export function timecodeToSeconds(tc) {
  if (typeof tc === 'number' && !Number.isNaN(tc)) return tc;
  if (!tc || typeof tc !== 'string') return null;
  const parts = tc.trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(parts[0]);
}

export function secondsToTimecode(sec) {
  if (sec === null || sec === undefined || Number.isNaN(sec)) return '--:--';
  const total = Math.max(0, Math.floor(sec));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

const CHARACTER_COLORS = [
  '#FF6B6B',
  '#4ECDC4',
  '#FFD166',
  '#A78BFA',
  '#F472B6',
  '#38BDF8',
];

function makeCharacters(names) {
  return names.map((name, idx) => ({
    id: `char-${idx + 1}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    color: CHARACTER_COLORS[idx % CHARACTER_COLORS.length],
    avatarUrl: null,
  }));
}

function line(
  id,
  order,
  characterOrList,
  text,
  startTc,
  endTc,
  type = 'normal',
  extra = {}
) {
  const chars = Array.isArray(characterOrList)
    ? characterOrList
    : characterOrList
    ? [characterOrList]
    : [];

  return {
    id,
    order,
    character: chars[0] || null,
    characters: chars,
    text,
    startTimecode: startTc,
    endTimecode: endTc,
    start: timecodeToSeconds(startTc),
    end: timecodeToSeconds(endTc),
    type,
    needsReview: Boolean(extra.needsReview),
    reviewNotes: extra.reviewNotes || [],
  };
}

export const DEFAULT_DUBBING_SCENES = [
  // =========================================================================
  // ESCENA 1 — ¿Y DÓNDE ESTÁ EL FANTASMA? 2
  // =========================================================================
  {
    id: 'scene-1-donde-esta-el-fantasma-2',
    movieTitle: '¿Y dónde está el fantasma? 2',
    sceneTitle: 'Escena del jardinero',
    videoFileName: 'eso-fue-racista.mp4',
    videoUrl: resolveVideoUrl('eso-fue-racista.mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters(['Malcolm', 'Miguel']),
    // Pegar dentro de "¿Y dónde está el fantasma? 2 — Escena del jardinero" en src/data/dubbingScenes.js
    script: [
      line('s1-1', 1, 'Malcolm', 'Hola, ¿qué pasa, amigo?', '00:00', '00:00.2', 'normal'),
      line('s1-2', 2, 'Miguel', 'Hola, ¿qué pasó, hombre? Aquí nomás me tienen trabajando como negro, está cabrón.', '00:01.2', '00:04.4', 'normal'),
      line('s1-3', 3, 'Malcolm', 'No sé de qué habla este mexicano.', '00:04.6', '00:07', 'normal'),
      line('s1-4', 4, 'Miguel', 'Te estoy chingando (ríe).', '00:06', '00:09', 'risa'),
      line('s1-5', 5, 'Malcolm', 'Oh, cielos.', '00:09', '00:10', 'normal'),
      line('s1-6', 6, 'Miguel', 'Me gusta hacer eso cuando hablo con negritos.', '00:10', '00:11.4', 'normal'),
      line('s1-7', 7, 'Malcolm', '¿Negritos? ¿Me ha dicho negro? ¿Qué pasa, bro? Acabo de mudarme con mi chica aquí y nos preguntábamos si podías trabajar en nuestra casa.', '00:11.5', '00:17.1', 'normal'),
      line('s1-8', 8, 'Miguel', '¿Es en serio? Oye, yo vivo aquí. No jodas, es mi casa.', '00:17.2', '00:21', 'normal'),
      line('s1-9', 9, 'Malcolm', 'Oh, rayos. Es que asumí... perdón. Traías los guantes, el sombrero, la podadora, la camioneta...', '00:21', '00:26.9', 'normal'),
      line('s1-10', 10, 'Miguel', 'Ah, porque soy mexicano debo llamarme José', '00:27', '00:29', 'normal'),
      line('s1-11', 11, 'Malcolm', ' ¿sí?', '00:29.2', '00:29.9', 'normal'),
      line('s1-12', 12, 'Miguel', 'No, tonto. Mi nombre es Miguel.', '00:30', '00:30.9', 'normal'),
      line('s1-11', 13, 'Malcolm', '¿Es tu camioneta?', '00:31', '00:32', 'normal'),
      line('s1-12', 14, 'Miguel', 'Sí, es mi camioneta.', '00:32', '00:33', 'normal'),
      line('s1-13', 15, 'Malcolm', '¿Y quién es José?', '00:33', '00:34', 'normal'),
      line('s1-14', 16, 'Miguel', 'Es mi segundo nombre. ¿Quieres adivinar mi apellido? Por favor, ya estás aquí, ¿podrías intentarlo?', '00:34', '00:38.7', 'normal'),
      line('s1-15', 17, 'Malcolm', 'No lo sé... ¿Rodríguez?', '00:39.1', '00:40', 'normal'),
      line('s1-16', 18, 'Miguel', 'Eso es racista.', '00:40.1', '00:41.4', 'normal'),
      line('s1-17', 19, 'Malcolm', 'Bro, preguntaste...Él preguntó!', '00:41.5', '00:42.7', 'normal'),
      line('s1-18', 20, 'Miguel', 'Solo te estoy chingando. Que quede claro: mi nombre es Miguel José Jesús González Smith.', '00:43', '00:51.4', 'normal'),
      line('s1-19', 21, 'Malcolm', 'Aguarda, aguarda, aguarda. ¿Dices que tu apellido es Smith?', '00:51.5', '00:54.2', 'normal'),
      line('s1-20', 22, 'Miguel', 'Sí, soy mexicano por mi mamá.', '00:54.3', '00:55.8', 'normal'),
      line('s1-21', 23, 'Malcolm', '¿Y por qué dice González tu camioneta?', '00:56', '00:59.9', 'normal'),
      line('s1-22', 24, 'Miguel', '¿Le confiarías tu jardín a alguien que se apellide Smith?', '01:00', '01:02.4', 'normal'),
      line('s1-23', 25, 'Malcolm', 'Cierto. Ah, cierto. Me llamo Malcolm, amigo.', '01:02.7', '01:05.7', 'normal'),
      line('s1-24', 26, 'Miguel', 'Apuesto a que tu apellido es Johnson.', '01:05.9', '01:07.4', 'normal'),
      line('s1-25', 27, 'Malcolm', '¿Ves? Eso es racista... ', '01:07.5', '01:08.8', 'normal'),
      line('s1-28', 28, 'Miguel', 'tengo razón?', '01:08.9', '01:09.6', 'normal'),
      line('s1-29', 29, 'Malcolm', 'pero tienes razón!', '01:09.7', '01:11.2', 'normal'),
      line('s1-30', 30, ['Malcolm', 'Miguel'], '', '01:11.4', '01:13.9', 'risa'),
      line('s1-26', 31, 'Miguel', 'Sí, es un placer conocerlos. Los martes puedo cortar su césped. ¿Qué puedo decir? Soy jardinero por defecto étnico. Pórtate bien, negrito.', '01:13.6', '01:20.9', 'normal'),
      line('s1-27', 32, 'Malcolm', 'Cuídate.', '01:21.1', '01:24', 'normal'),
    ],
  },

  // =========================================================================
  // ESCENA 2 — BIG HERO 6 (Con actualización integrada sin duplicados)
  // =========================================================================
  {
    id: 'scene-2-big-hero-6',
    movieTitle: 'Big Hero 6',
    sceneTitle: 'Escapando del hombre misterioso',
    videoFileName: 'bighero-6-persecucion(6).mp4',
    videoUrl: resolveVideoUrl('bighero-6-persecucion(6).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters([
      'Wasabi',
      'Honey Lemon',
      'GoGo',
      'Fred',
      'Hiro',
      'Baymax',
    ]),
    script: [
      line('s2-1', 1, 'Wasabi', '...también aprendí karate.', '00:00', '00:02', 'normal', {
        needsReview: true,
        reviewNotes: ['Frase cortada al inicio'],
      }),
      line('s2-2', 2, 'Honey Lemon', 'Ya para de alejarnos, Hiro, estamos contigo. Por eso Baymax nos contactó; los que sufren una pérdida requieren apoyo de amigos y seres queridos.', '00:02', '00:12', 'normal'),
      line('s2-3', 3, 'GoGo', 'Sí, pero alguien comparta sus sentimientos primero.', '00:12', '00:15', 'normal'),
      line('s2-4', 4, 'Fred', 'Yo quiero. Okay, mi nombre es Fred y ya pasaron 30 días...', '00:15', '00:22', 'normal', {
        needsReview: true,
        reviewNotes: ['El audio automático cortó el resto de la frase'],
      }),
      line('s2-5', 5, 'Honey Lemon', 'También lo ven, ¿no?', '00:23', '00:31', 'normal'),
      line('s2-6', 6, 'Hiro', '¡No!', '00:32', '00:40', 'grito'),
      line('s2-7', 7, 'Baymax', 'Siendo salvados de la caída. Se encargará de él.', '00:41', '00:48', 'normal'),
      line('s2-8', 8, 'Hiro', '¡Oh, no!', '00:49', '00:56', 'grito'),
      line('s2-9', 9, 'Hiro', 'Quiero explicar esto... inició el fuego. Es un golpe directo.', '00:57', '01:18', 'normal'),
      line('s2-10', 10, 'Fred', '¡De ropa negra nos ataca un supervillano malvado! Ya vieron, es sensacional... también es terrorífico, pero es sensacional.', '01:28', '01:35', 'grito'),
      line('s2-11', 11, 'Wasabi', 'Hay luz roja.', '01:42', '01:44', 'normal'),
      line('s2-12', 12, 'Hiro', '¡Intenta asesinarnos!', '01:45', '01:52', 'grito'),
      line('s2-13', 13, 'Baymax', 'No sabemos demasiado, no es seguro.', '01:53', '01:56', 'normal'),
      line('s2-14', 14, 'Hiro', '¡Intenta asesinarnos!', '01:56', '02:00', 'grito'),
      line('s2-15', 15, 'Wasabi', '¡Debes indicar cuando giras, es la ley! ¡Baymax está aquí!', '02:05', '02:41', 'grito'),
      line('s2-16', 16, 'GoGo', 'Y yo paro el auto.', '02:42', '02:45', 'normal'),
      line('s2-17', 17, 'Wasabi', '¡Las bolsas de aire salvan vidas! ¡Siempre usa el cinturón!', '02:46', '02:53', 'grito', {
        reviewNotes: ['Actualización: "Siempre usa el cinturón" entra en 00:02:52'],
      }),
      line('s2-18', 18, null, '¡Qué haces, qué haces, qué haces!', '00:03:01', null, 'grito', {
        needsReview: true,
        reviewNotes: ['Personaje sin asignar', 'Tiempo de finalización incompleto'],
      }),
      line('s2-19', 19, 'Wasabi', '¡Los microbots! ¿Qué vas a hacer?', '03:02', '03:16', 'grito'),
      line('s2-20', 20, 'Wasabi', '¿Crees que lo perdimos?', '00:03:17', '03:26', 'normal', {
        reviewNotes: ['Variante en actualización: "¿Creen que lo perdimos?"'],
      }),
      line('s2-21', 21, null, '¡Adelante!', '00:03:18', null, 'grito', {
        needsReview: true,
        reviewNotes: ['Personaje sin asignar', 'Simultáneo con 03:17 - 03:26', 'Tiempo de finalización incompleto'],
      }),
      line('s2-22', 22, null, '¡Veinman, suéltate!', '00:03:24', null, 'grito', {
        needsReview: true,
        reviewNotes: ['Personaje sin asignar', 'Posible palabra dudosa ("Veinman" -> Baymax)', 'Tiempo de finalización incompleto'],
      }),
      line('s2-23', 23, 'Hiro', '¿Cómo vamos a lograrlo?', '00:03:27', '03:33', 'normal'),
      line('s2-24', 24, null, '¡No lo vamos a lograr!', '00:03:27', null, 'grito', {
        needsReview: true,
        reviewNotes: ['Personaje sin asignar', 'Simultáneo en 00:03:27', 'Tiempo de finalización incompleto'],
      }),
      line('s2-25', 25, ['GoGo', 'Wasabi', 'Honey Lemon', 'Fred', 'Hiro', 'Baymax'], '¡Lo logramos!', '00:03:34', '03:40', 'grito'),
    ],
  },

  // =========================================================================
  // ESCENA 3 — TOY STORY 2 (Frases verificadas conservadas + nota temporal)
  // =========================================================================
  {
    id: 'scene-3-toy-story-2',
    movieTitle: 'Toy Story 2',
    sceneTitle: 'Soy papá casada',
    videoFileName: 'papa-casada(4).mp4',
    videoUrl: resolveVideoUrl('papa-casada(4).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters([
      'Señor Cara de Papa',
      'Hamm',
      'Barbie Guía',
    ]),
    script: [
      line('s3-1', 1, 'Señor Cara de Papa', 'Este pasillo ya lo recorriste.', '00:00', '00:02', 'normal'),
      line('s3-2', 2, 'Hamm', 'No he pasado por el rosa, ¿lo ves?', '00:02', '00:07', 'normal'),
      line('s3-3', 3, 'Hamm', 'Disculpen, muñecas, ¿alguna de ustedes sabe dónde puedo encontrar a Al, el de la juguetería?', '00:20', '00:27', 'normal'),
      line('s3-4', 4, 'Barbie Guía', 'Soy la Barbie Guía. Mantengan los brazos y accesorios en el interior del auto y no tomen fotografías con flash.', '00:28', '00:36', 'normal', {
        reviewNotes: ['Referencia temporal: "Mantengan los brazos..." comienza aprox. en 00:00:30'],
      }),
      line('s3-5', 5, 'Señor Cara de Papa', '¡Soy papa casada! ¡Soy papa casada!', '00:36', '00:45', 'grito', {
        needsReview: true,
        reviewNotes: ['No detectado en el subtítulo automático por el grito'],
      }),
    ],
  },

  // =========================================================================
  // ESCENA 4 — SHREK 2
  // =========================================================================
  {
    id: 'scene-4-shrek-2',
    movieTitle: 'Shrek 2',
    sceneTitle: 'El Rey Harold, el Hada Madrina y Encantador',
    videoFileName: 'cajita-feliz-shrek(4).mp4',
    videoUrl: resolveVideoUrl('cajita-feliz-shrek(4).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters([
      'Rey Harold',
      'Hada Madrina',
      'Príncipe Encantador',
      'Empleado del autoservicio (voz en off)',
    ]),
    script: [
      line('s4-1', 1, 'Rey Harold', 'Nada, nada, querida. Esta lesión de los meniscos que no me ha quedado bien desde las batallas... fui a estirar las piernas un rato.', '00:00', '00:07', 'normal'),
      line('s4-2', 2, 'Hada Madrina', 'Sube a la carroza, tenemos que hablar.', '00:07', '00:10', 'normal'),
      line('s4-3', 3, 'Rey Harold', 'De hecho, mi querida, ya me iba a acostar para dormir.', '00:10', '00:16', 'normal'),
      line('s4-4', 4, 'Hada Madrina', 'Podría ser una visita muy rápida.', '00:16', '00:19', 'normal'),
      line('s4-5', 5, 'Rey Harold', 'Sí...', '00:19', '00:26', 'normal'),
      line('s4-6', 6, 'Hada Madrina', 'Y qué hay de nuevo... ¿recuerdas a mi hijo, el Príncipe Encantador?', '00:27', '00:32', 'normal'),
      line('s4-7', 7, 'Rey Harold', '¡Encantador! ¿Eres tú? Qué sorpresa, cómo pasan los años.', '00:32', '00:37', 'normal'),
      line('s4-8', 8, 'Príncipe Encantador', '¿Cuánto hace que regresaste? En realidad, hace cinco minutos. Soporté vientos despiadados, infernales desiertos, escalé hasta el último cuarto de la torre más alta...', '00:37', '00:48', 'normal'),
      line('s4-9', 9, 'Hada Madrina', 'Mami se encargará de esto. Soportó vientos despiadados, infernales desiertos, escalé hasta el último maldito cuarto de la maldita torre más alta, ¿y qué encontró? Un lobo de sexo dudoso que le dice que su princesa... nuestra princesa... ya está casada.', '00:48', '01:05', 'normal'),
      line('s4-10', 10, 'Rey Harold', 'Pero no fue culpa mía, él no llegó a tiempo.', '01:05', '01:11', 'normal'),
      line('s4-11', 11, 'Hada Madrina', 'Harold, me obligas a hacer algo que en verdad no quiero hacer.', '01:12', '01:18', 'normal'),
      line('s4-12', 12, 'Empleado del autoservicio (voz en off)', '...Renacimiento, su orden por favor.', '01:21', '01:24', 'normal'),
      line('s4-13', 13, 'Hada Madrina', 'Voy a romper mi dieta, ya estarás contento. Yo quiero dos tacos Renacimiento sin cebolla...', '01:24', '01:30', 'normal'),
      line('s4-14', 14, 'Príncipe Encantador', 'No, quiero una Cajita Medieval Feliz.', '01:30', '01:33', 'normal'),
      line('s4-15', 15, 'Hada Madrina', 'Una Cajita Medieval Feliz... y Harold...', '01:33', '01:36', 'normal'),
      line('s4-16', 16, 'Rey Harold', 'Paso, nada gracioso.', '01:36', '01:38', 'normal'),
      line('s4-17', 17, 'Hada Madrina', '¿O prefieres unos tacos? (A Encantador) Que quiero comer en orden, Encantador...', '01:38', '01:41', 'normal'),
      line('s4-18', 18, 'Empleado del autoservicio (voz en off)', 'Esto viene con la Cajita Medieval Feliz.', '01:41', '01:44', 'normal'),
      line('s4-19', 19, 'Hada Madrina', 'Ten, tesoro. (A Harold) Y no querrás que yo no cumpla con mi parte.', '01:44', '01:52', 'normal'),
      line('s4-20', 20, 'Rey Harold', 'Claro que no.', '01:52', '01:55', 'normal'),
      line('s4-21', 21, 'Hada Madrina', 'Así que Fiona y Encantador sí van a casarse.', '01:55', '01:59', 'normal'),
      line('s4-22', 22, 'Rey Harold', 'Sí.', '01:59', '02:00', 'normal'),
      line('s4-23', 23, 'Hada Madrina', 'Confía en mí, Harold, eso es lo mejor, no solo para tu hija, sino para tu reino.', '02:00', '02:08', 'normal'),
      line('s4-24', 24, 'Rey Harold', 'Ah... ¿y qué puedo hacer al respecto?', '02:09', '02:13', 'normal'),
      line('s4-25', 25, 'Hada Madrina', 'Usa tu imaginación.', '02:13', '02:16', 'normal'),
    ],
  },

  // =========================================================================
  // ESCENA 5 — LOS INCREÍBLES (5 personajes activos)
  // =========================================================================
  {
    id: 'scene-5-los-increibles',
    movieTitle: 'Los Increíbles',
    sceneTitle: 'Una tranquila cena',
    videoFileName: 'cena-familiar-los-increibles(4).mp4',
    videoUrl: resolveVideoUrl('cena-familiar-los-increibles(4).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters([
      'Helen',
      'Dash',
      'Bob',
      'Violeta',
      'Locutor de TV (voz en off)',
    ]),
    script: [
      line('s5-1', 1, 'Helen', 'Hola. Dash, otra vez haces caras raras. Amor, de verdad... mis hijos... ¿es muy necesario leer en la mesa? Y bocados pequeños. ¿Les ayudas al carnívoro a cortar su carne?', '00:00', '00:24', 'normal'),
      line('s5-2', 2, 'Helen', 'Dash, debes hablar de algo con tu padre respecto a la escuela.', '00:24', '00:29', 'normal'),
      line('s5-3', 3, 'Dash', 'Ah, nada.', '00:29', '00:31', 'normal'),
      line('s5-4', 4, 'Helen', 'La directora citó otra vez a Dash.', '00:31', '00:34', 'normal'),
      line('s5-5', 5, 'Dash', 'Te gustó.', '00:34', '00:35', 'normal'),
      line('s5-6', 6, 'Helen', 'No es malo que la directora citó otra vez a Dash...', '00:35', '00:39', 'normal'),
      line('s5-7', 7, 'Dash', 'Puse una chinche en la silla del maestro durante la clase. Pudieron verme en el video... no hay nada que tienen en video y aun así no lo notaron.', '00:39', '00:50', 'normal'),
      line('s5-8', 8, 'Bob', '¿Cuál? ¡Uff, debiste haber volado! ¿A qué velocidad?', '00:50', '00:54', 'normal'),
      line('s5-9', 9, 'Helen', 'No se trata de incitarlo.', '00:54', '00:56', 'normal'),
      line('s5-10', 10, 'Bob', 'No lo incito, me interesa la velocidad de la voz... Me gusta.', '00:56', '01:02', 'normal'),
      line('s5-11', 11, 'Helen', 'Primero el auto y ahora hay que pagar para que el auto...', '01:02', '01:06', 'normal'),
      line('s5-12', 12, 'Bob', 'Por otro plato. Ahora lo más bonito...', '01:06', '01:10', 'normal'),
      line('s5-13', 13, 'Helen', '¿Qué me dices, Vi? ¿Qué tal la escuela?', '01:10', '01:14', 'normal'),
      line('s5-14', 14, 'Violeta', 'Nada que reportar.', '01:14', '01:16', 'normal'),
      line('s5-15', 15, 'Helen', 'Casi no has tocado tu comida.', '01:16', '01:18', 'normal'),
      line('s5-16', 16, 'Violeta', 'Porque no tengo hambre de filete.', '01:18', '01:20', 'normal'),
      line('s5-17', 17, 'Helen', 'Bueno, es ya de recalentado... serví carne, pasta... ¿de qué tienes hambre?', '01:20', '01:25', 'normal'),
      line('s5-18', 18, 'Dash', 'Tony Rydinger. Y para eso quieres...', '01:25', '01:28', 'normal'),
      line('s5-19', 19, 'Violeta', '¡Cállate, cara de insecto! ¡Y eso qué!', '01:28', '01:31', 'grito'),
      line('s5-20', 20, 'Helen', '¡No se grita en la mesa, cielo!', '01:31', '01:35', 'grito'),
      line('s5-21', 21, 'Dash', 'Comería si le sirvieran filete de atún.', '01:36', '01:40', 'normal'),
      line('s5-22', 22, 'Locutor de TV (voz en off)', 'Simón J. Paladín, defensor de los derechos de los superhéroes, ha desaparecido.', '02:03', '02:10', 'normal'),
      line('s5-23', 23, ['Bob', 'Helen'], 'No, no...', '02:23', '02:29', 'normal'),
      line('s5-24', 24, 'Bob', 'El Torpedo... quiero darte la bienvenida...', '02:30', '02:35', 'normal'),
      line('s5-25', 25, 'Helen', 'Nunca lo había oído.', '02:36', '02:39', 'normal'),
      line('s5-26', 26, 'Bob', 'Aquí... me gusta cuando se deshace.', '02:40', '02:46', 'normal'),
    ],
  },

  // =========================================================================
  // ESCENA 6 — LAS LOCURAS DEL EMPERADOR
  // =========================================================================
  {
    id: 'scene-6-locuras-del-emperador',
    movieTitle: 'Las locuras del emperador',
    sceneTitle: 'Transformación de Kuzco',
    videoFileName: 'una-llama-pero-si-debia-morir(3).mp4',
    videoUrl: resolveVideoUrl('una-llama-pero-si-debia-morir(3).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters(['Kuzco', 'Yzma', 'Kronk']),
    script: [
      line('s6-1', 1, 'Kuzco', 'Y no lo digo por ofender...', '00:00', '00:02', 'normal'),
      line('s6-2', 2, 'Yzma', 'Es que... ¡una llama! ¡Pero si debía morir!', '00:02', '00:07', 'grito'),
      line('s6-3', 3, 'Yzma', 'Déjame ver ese... a mí... ¡Esto no es veneno, esto es extracto de llama!', '00:08', '00:16', 'grito'),
      line('s6-4', 4, 'Kronk', 'En mi opinión, todos tus venenos se parecen. Te recomendaría que cambiaras las etiquetas.', '00:16', '00:24', 'normal'),
      line('s6-5', 5, 'Yzma', 'Sácalo de la ciudad y termina el trabajo ahora.', '00:24', '00:28', 'normal'),
      line('s6-6', 6, 'Kronk', '¿Acabemos con él? Sí, no... que es un asunto importante el nuestro. En cuanto a comer postre, no nos hará daño y a propósito...', '00:28', '00:39', 'normal'),
      line('s6-7', 7, 'Yzma', 'Sí, sí, un cafecito; luego lo sacarás de la ciudad y terminarás el trabajo.', '00:39', '00:48', 'normal'),
    ],
  },

  // =========================================================================
  // ESCENA 7 — HARRY POTTER Y LA PIEDRA FILOSOFAL
  // =========================================================================
  {
    id: 'scene-7-harry-potter-1',
    movieTitle: 'Harry Potter y la piedra filosofal',
    sceneTitle: 'Harry y Ron conocen a Hermione',
    videoFileName: 'harry-ron-hermione(3).mp4',
    videoUrl: resolveVideoUrl('harry-ron-hermione(3).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters(['Harry', 'Ron', 'Hermione']),
    script: [
      line('s7-1', 1, 'Ron', 'Es patético, ¿no crees?', '00:00', '00:02', 'normal'),
      line('s7-2', 2, 'Harry', 'Solo un poco.', '00:02', '00:04', 'normal'),
      line('s7-3', 3, 'Ron', 'Fred me enseñó cómo hacerlo amarillo. ¿Te enseño?', '00:04', '00:07', 'normal'),
      line('s7-4', 4, 'Harry', 'Sí.', '00:07', '00:09', 'normal'),
      line('s7-5', 5, 'Hermione', '¿Por qué? Pero no estás haciendo magia... continúa.', '00:12', '00:25', 'normal'),
      line('s7-6', 6, 'Ron', 'Rayo de sol dorado, color de la mantequilla, convierte esta rata en amarillo.', '00:27', '00:37', 'normal'),
      line('s7-7', 7, 'Hermione', '¿Seguro que es un hechizo de verdad? Bueno, no funciona así. Claro que yo solo he probado hechizos sencillos, pero han funcionado bien. Por ejemplo... Oculus Reparo.', '00:38', '00:59', 'normal'),
      line('s7-8', 8, 'Hermione', 'Así está mejor, ¿no? ¡Caracoles hervidos, eres Harry Potter! Soy Hermione Granger. ¿Y tú eres...?', '01:00', '01:13', 'normal'),
      line('s7-9', 9, 'Ron', '(Con la boca llena) Ron Weasley.', '01:13', '01:15', 'normal'),
      line('s7-10', 10, 'Hermione', 'Un placer. Tienen que cambiarse, ya pronto llegaremos a la estación. (Pausa) Tienes tierra en la nariz, por cierto; quítatela ahí.', '01:15', '01:33', 'normal'),
    ],
  },

  // =========================================================================
  // ESCENA 8 — EL REY LEÓN (Con partes cantadas y simultáneas)
  // =========================================================================
  {
    id: 'scene-8-el-rey-leon',
    movieTitle: 'El Rey León',
    sceneTitle: 'Hakuna Matata',
    videoFileName: 'hakuna-matata(3).mp4',
    videoUrl: resolveVideoUrl('hakuna-matata(3).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters(['Timón', 'Pumba', 'Simba']),
    script: [
      line('s8-1', 1, 'Timón', 'Mira, chico, pasan cosas malas y no puedes poner el remedio, ¿cierto?', '00:00', '00:04', 'normal'),
      line('s8-2', 2, 'Simba', 'Cierto.', '00:04', '00:05', 'normal'),
      line('s8-3', 3, 'Timón', '¡Falso! Siempre que el mundo te dé la espalda, lo que tú debes hacer es darle la espalda al mundo.', '00:05', '00:11', 'normal'),
      line('s8-4', 4, 'Simba', 'No fue lo que me enseñaron.', '00:11', '00:13', 'normal'),
      line('s8-5', 5, 'Timón', 'Tal vez necesites nuevas lecciones. Repite conmigo: Hakuna matata.', '00:13', '00:19', 'normal'),
      line('s8-6', 6, 'Pumba', '¿Qué?', '00:19', '00:20', 'normal'),
      line('s8-7', 7, 'Timón', 'Hakuna matata. No te angusties.', '00:20', '00:25', 'normal'),
      line('s8-8', 8, 'Pumba', 'Hakuna matata. Una forma de ser.', '00:25', '00:30', 'normal'),
      line('s8-9', 9, 'Timón', 'Hakuna matata. Nada que temer.', '00:30', '00:36', 'normal'),
      line('s8-10', 10, 'Pumba', 'Sin preocuparse es como hay que vivir.', '00:36', '00:43', 'normal'),
      line('s8-11', 11, 'Timón', 'A vivir así yo aquí aprendí. Hakuna matata.', '00:43', '00:51', 'normal'),
      line('s8-12', 12, 'Simba', '¿Hakuna matata?', '00:51', '00:52', 'normal'),
      line('s8-13', 13, 'Pumba', 'Sí, es nuestra onda.', '00:52', '00:54', 'normal'),
      line('s8-14', 14, 'Simba', '¿Qué onda es esa?', '00:54', '00:56', 'normal'),
      line('s8-15', 15, 'Timón', 'Nada, ¿qué onda contigo? (Ríe) ¿Sabes qué? Esas dos palabras resolverán todos tus problemas.', '00:56', '01:01', 'risa'),
      line('s8-16', 16, 'Pumba', 'Es cierto. Pumba, por ejemplo. Cuando un joven era él...', '01:01', '01:08', 'normal'),
      line('s8-17', 17, 'Pumba', 'Cuando joven era yo...', '01:08', '01:11', 'canto'),
      line('s8-18', 18, 'Timón', 'Muy bien.', '01:11', '01:12', 'normal'),
      line('s8-19', 19, 'Pumba', 'Gracias.', '01:12', '01:14', 'normal'),
      line('s8-20', 20, 'Timón', 'Sintió que su aroma le dio mucha fama. Vació la sabana después de comer.', '01:14', '01:22', 'canto'),
      line('s8-21', 21, 'Pumba', 'Un alma sensible soy, aunque de cuero cubierto estoy. Y a mis amigos el viento se los llevó. ¡Qué vergüenza!', '01:22', '01:32', 'canto'),
      line('s8-22', 22, 'Timón', '¡Qué vergüenza!', '01:32', '01:33', 'normal'),
      line('s8-23', 23, 'Pumba', 'Mi nombre cambiar deseó.', '01:33', '01:35', 'canto'),
      line('s8-24', 24, 'Timón', 'Pues sin nombre te quedas.', '01:35', '01:37', 'normal'),
      line('s8-25', 25, 'Pumba', 'Y mucho sufrí yo.', '01:37', '01:38', 'canto'),
      line('s8-26', 26, 'Timón', 'Ay, cómo sufrió.', '01:38', '01:39', 'normal'),
      line('s8-27', 27, 'Pumba', 'Cada vez que yo...', '01:39', '01:41', 'canto'),
      line('s8-28', 28, 'Timón', '¡Pumba, no enfrente de los niños!', '01:41', '01:43', 'grito'),
      line('s8-29', 29, 'Pumba', 'Perdón.', '01:43', '01:44', 'normal'),
      line('s8-30', 30, ['Timón', 'Pumba'], 'Hakuna matata, una forma de ser. Hakuna matata, nada que temer.', '01:44', '01:55', 'canto'),
      line('s8-31', 31, 'Simba', 'Sin preocuparse es como hay que vivir.', '01:55', '02:01', 'canto'),
      line('s8-32', 32, 'Timón', 'Sí, canta.', '02:01', '02:02', 'normal'),
      line('s8-33', 33, ['Timón', 'Pumba', 'Simba'], 'A vivir así. Yo aquí aprendí. Hakuna matata.', '02:02', '02:10', 'canto'),
    ],
  },

  // =========================================================================
  // ESCENA 9 — MONSTERS, INC.
  // =========================================================================
  {
    id: 'scene-9-monsters-inc',
    movieTitle: 'Monsters, Inc.',
    sceneTitle: 'Llegada a la planta',
    videoFileName: 'randall-mike-sullivan(4).mp4',
    videoUrl: resolveVideoUrl('randall-mike-sullivan(4).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters([
      'Mike Wazowski',
      'Sulley',
      'Randall',
      'Roz',
    ]),
    script: [
      line('s9-1', 1, 'Mike Wazowski', 'Compadre, ella es... sí, es la chica.', '00:00', '00:03', 'normal'),
      line('s9-2', 2, 'Sulley', 'Muy bien por ti.', '00:03', '00:05', 'normal'),
      line('s9-3', 3, 'Mike Wazowski', 'Ay, gracias por conseguirme las reservaciones.', '00:05', '00:08', 'normal'),
      line('s9-4', 4, 'Sulley', 'No hay problema, están a nombre de Cuchurrumin.', '00:08', '00:11', 'normal'),
      line('s9-5', 5, 'Mike Wazowski', 'Ah, gran idea. Oye, ahórrate la bromita. (A Randall) ¿Qué pasa? Qué lindo, asusto a los niños y algunos monstruos.', '00:11', '00:25', 'normal'),
      line('s9-6', 6, 'Randall', 'No grité de susto, es alergia.', '00:26', '00:28', 'normal'),
      line('s9-7', 7, 'Mike Wazowski', 'Ajá, claro. Oye, prueba tus sustos en la planta, Randall.', '00:28', '00:32', 'normal'),
      line('s9-8', 8, 'Randall', 'Hoy estoy en la zona, Sullivan, y voy a dar varios sustotes. Pienso romper varias marcas.', '00:32', '00:40', 'normal'),
      line('s9-9', 9, 'Mike Wazowski', 'Wow, Randall, qué gusto; eso deberá humillarte más cuando rompamos el récord nosotros. ¿Escuchaste? Es la hora de su derrota. Es la hora de su derrota. Se pasa, de veras. Un día de estos voy a dejarte que le des una lección.', '00:40', '00:58', 'normal'),
      line('s9-10', 10, 'Sulley', '¡Buenos días, Roz!', '00:58', '01:00', 'normal'),
      line('s9-11', 11, 'Mike Wazowski', 'Buenos días, Roz, mi suculento caracol de jardín, ¿a quién vamos a asustar hoy?', '01:00', '01:07', 'normal'),
      line('s9-12', 12, 'Roz', 'Wazowski, no ordenaste tu papeleo anoche.', '01:07', '01:12', 'normal'),
      line('s9-13', 13, 'Mike Wazowski', 'Ay, ese papeleo... ¿no sería mejor mandarlo a volar?', '01:12', '01:18', 'normal'),
      line('s9-14', 14, 'Roz', 'Que no se repita.', '01:28', '01:32', 'normal'),
    ],
  },

  // =========================================================================
  // ESCENA 10 — SHREK (Interrogatorio al Hombre de Jengibre)
  // =========================================================================
  {
    id: 'scene-10-shrek-1',
    movieTitle: 'Shrek',
    sceneTitle: 'Interrogatorio al Hombre de Jengibre',
    videoFileName: 'Tú-conoces-a-Pin-Pon(2).mp4',
    videoUrl: resolveVideoUrl('Tú-conoces-a-Pin-Pon(2).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters([
      'Hombre de Jengibre (Jengi)',
      'Lord Farquaad',
    ]),
    script: [
      line('s10-1', 1, 'Hombre de Jengibre (Jengi)', 'Corre, corre, corre, que nadie te pueda alcanzar. ¡No me podrás atrapar! Soy el Hombre de Jengibre.', '00:00', '00:05', 'normal'),
      line('s10-2', 2, 'Lord Farquaad', '¡Tú eres un monstruo!', '00:05', '00:06', 'grito', {
        reviewNotes: ['Implícito antes de la respuesta de Jengi'],
      }),
      line('s10-3', 3, 'Hombre de Jengibre (Jengi)', 'Yo no soy el único monstruo aquí, eres tú.', '00:06', '00:08', 'normal'),
      line('s10-4', 4, 'Lord Farquaad', 'Tú y esos personajes de cuentos de hadas que arruinan mi mundo perfecto. Ahora dime, ¿dónde están los otros?', '00:08', '00:14', 'normal'),
      line('s10-5', 5, 'Hombre de Jengibre (Jengi)', '¡Púdrete!', '00:14', '00:16', 'grito'),
      line('s10-6', 6, 'Lord Farquaad', 'He tratado de ser paciente con ustedes, pero mi paciencia ha llegado a su límite. Dime o te arrancaré...', '00:16', '00:25', 'normal'),
      line('s10-7', 7, 'Hombre de Jengibre (Jengi)', '¡No, los botones no! ¡No mis botones de gomita!', '00:25', '00:27', 'grito'),
      line('s10-8', 8, 'Lord Farquaad', 'Entonces cuéntame, ¿quién los oculta?', '00:27', '00:30', 'normal'),
      line('s10-9', 9, 'Hombre de Jengibre (Jengi)', 'De acuerdo, te lo cuento... ¿Tú conoces a Pin Pon?', '00:30', '00:34', 'normal'),
      line('s10-10', 10, 'Lord Farquaad', '¿Pin Pon?', '00:34', '00:35', 'normal'),
      line('s10-11', 11, 'Hombre de Jengibre (Jengi)', 'Sí, es un muñeco muy guapo y de cartón.', '00:35', '00:39', 'normal'),
      line('s10-12', 12, 'Lord Farquaad', 'Sí, se lava su carita con agua y con jabón.', '00:39', '00:43', 'normal'),
      line('s10-13', 13, 'Hombre de Jengibre (Jengi)', '¡Con agua y con jabón!', '00:43', '00:45', 'grito'),
      line('s10-14', 14, 'Lord Farquaad', 'Se lava la carita con agua y con jabón...', '00:45', '00:48', 'normal'),
    ],
  },

  // =========================================================================
  // ESCENA 11 — TITANIC
  // =========================================================================
  {
    id: 'scene-11-titanic',
    movieTitle: 'Titanic',
    sceneTitle: '¡Vuelo, Jack!',
    videoFileName: 'jack-y-rose(2).mp4',
    videoUrl: resolveVideoUrl('jack-y-rose(2).mp4'),
    clipStart: 0,
    clipEnd: null,
    characters: makeCharacters(['Jack', 'Rose']),
    script: [
      line('s11-1', 1, 'Rose', 'Hola, Jack. Cambié de opinión. Dijeron que estarías aquí.', '00:07', '00:15', 'normal'),
      line('s11-2', 2, 'Jack', 'Dame tu mano. Ahora cierra los ojos.', '00:16', '00:24', 'normal'),
      line('s11-3', 3, 'Jack', 'Hazlo. Sube. Sostente de la barandilla. Los ojos cerrados, no espíes.', '00:38', '00:48', 'normal'),
      line('s11-4', 4, 'Rose', 'No lo haré.', '00:49', '00:53', 'normal'),
      line('s11-5', 5, 'Jack', 'Párate en la barandilla. Sostente. Sostente. Mantén los ojos cerrados. ¿Confías en mí?', '00:54', '01:05', 'normal'),
      line('s11-6', 6, 'Rose', 'Confío en ti.', '01:06', '01:09', 'normal'),
      line('s11-7', 7, 'Jack', 'Ahora, abre los ojos.', '01:10', '01:14', 'normal'),
      line('s11-8', 8, 'Rose', '¡Vuelo! Jack...', '01:15', '01:22', 'normal'),
    ],
  },
].map((scene) => ({
  ...scene,
  isCustom: false,
  originalScriptBackup: JSON.parse(JSON.stringify(scene.script)),
}));

export function getActiveCharacters(scene) {
  if (!scene) return [];
  const allChars = scene.characters || [];
  const scriptLines = scene.script || [];

  const activeRefs = new Set();
  scriptLines.forEach((l) => {
    if (Array.isArray(l.characters)) {
      l.characters.forEach((c) => c && activeRefs.add(c));
    }
    if (l.character) {
      activeRefs.add(l.character);
    }
  });

  if (activeRefs.size === 0) return allChars;

  const matched = allChars.filter(
    (char) => activeRefs.has(char.id) || activeRefs.has(char.name)
  );
  return matched.length > 0 ? matched : allChars;
}

export function auditScript(script = []) {
  const sorted = [...script].sort(
    (a, b) => (a.start ?? Number.MAX_SAFE_INTEGER) - (b.start ?? Number.MAX_SAFE_INTEGER)
  );

  const unassignedIds = [];
  const incompleteTimeIds = [];
  const overlappingPairs = [];
  const flaggedReviewIds = [];

  sorted.forEach((l, idx) => {
    const hasCharacter =
      Boolean(l.character) ||
      (Array.isArray(l.characters) && l.characters.length > 0);
    if (!hasCharacter) unassignedIds.push(l.id);

    const validTimes =
      typeof l.start === 'number' &&
      !Number.isNaN(l.start) &&
      typeof l.end === 'number' &&
      !Number.isNaN(l.end) &&
      l.end > l.start;
    if (!validTimes) incompleteTimeIds.push(l.id);

    if (l.needsReview) flaggedReviewIds.push(l.id);

    if (validTimes && idx < sorted.length - 1) {
      const next = sorted[idx + 1];
      if (typeof next.start === 'number' && next.start < l.end) {
        overlappingPairs.push({ firstId: l.id, secondId: next.id });
      }
    }
  });

  return {
    unassignedIds,
    incompleteTimeIds,
    overlappingPairs,
    flaggedReviewIds,
    hasIssues:
      unassignedIds.length > 0 ||
      incompleteTimeIds.length > 0 ||
      flaggedReviewIds.length > 0,
  };
}