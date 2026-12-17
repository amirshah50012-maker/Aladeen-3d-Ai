import type {
  AladeenDirectorResult,
  CameraAngle,
  CameraMotion,
  CharacterAction,
  CharacterMove,
  CharacterPosition,
  CharacterPresetId,
  ClipInfo,
  FacialExpression,
  MusicMood,
  SceneActor,
  ScenePropObject,
  SfxType,
  StageBackground,
  StageEnvironment,
  StoryScene,
  TimeOfDay,
  VoiceOption,
} from '../types/studio';
import { createPropObjectData } from '../three/propsBuilder';

const ANGLE_CYCLE: CameraAngle[] = ['hero', 'front', 'closeup', 'wide', 'low'];
const MOTION_CYCLE: CameraMotion[] = ['push_in', 'static', 'orbit', 'pan_right'];
const POS_CYCLE: CharacterPosition[] = ['center', 'left', 'center', 'right'];

export function categorizeClipName(name: string): ClipInfo['category'] {
  const lower = name.toLowerCase();
  if (/idle|wait|rest|breath/.test(lower)) return 'idle';
  if (/stand|pose/.test(lower)) return 'stand';
  if (/sit|chair|seat/.test(lower)) return 'sit';
  if (/jump|leap|hop|bounce/.test(lower)) return 'jump';
  if (/wave|greet|hello|hi|salam/.test(lower)) return 'wave';
  if (/run|sprint|dash|jog|chase|peecha|bhaag/.test(lower)) return 'run';
  if (/walk|step|stroll|march|move|nikla|gaya/.test(lower)) return 'walk';
  if (/laugh|hansa|smile|giggle/.test(lower)) return 'laugh';
  if (/cry|roya|weep|sob/.test(lower)) return 'cry';
  if (/fight|punch|kick|battle|lada|pakda/.test(lower)) return 'fight';
  if (/dance|nacha|party|groove/.test(lower)) return 'dance';
  if (/talk|speak|chat|dialog|mouth|say|sing|bola|kaha/.test(lower)) return 'talk';
  return 'other';
}

export function inferEnvironment(text: string): StageEnvironment {
  const lower = text.toLowerCase();
  if (/bazaar|bazar|market|shop|dukaan|dukandar|vendor|سبزی|بازار|دکان|बाज़ार/.test(lower)) {
    return 'bazaar';
  }
  if (/ghar|home|house|village|gaon|mohalla|گھر|گاؤں|محلہ|घर|गाँव/.test(lower)) {
    return 'village';
  }
  if (/forest|tree|jungle|woods|garden|جنگل|درخت|باغ|जंगल|बगीचा/.test(lower)) return 'forest';
  if (/city|street|road|tower|building|bridge|شہر|سڑک|پل|مینار|शहर|सड़क|पुल/.test(lower)) {
    return 'city';
  }
  if (/desert|sand|dune|oasis|pyramid|صحرا|ریت|रेगिस्तान|रेत/.test(lower)) return 'desert';
  if (/castle|palace|king|queen|gate|throne|محل|قلعہ|دروازہ|महल|किला/.test(lower)) {
    return 'castle';
  }
  if (/space|star|planet|moon|rocket|galaxy|آسمان|ستار|خلا|अंतरिक्ष|तारे|चांद/.test(lower)) {
    return 'space';
  }
  if (/school|class|desk|teacher|book|اسکول|کلاس|کتاب|स्कूल|कक्षा|किताब/.test(lower)) {
    return 'classroom';
  }
  return 'village';
}

export function inferTimeOfDay(text: string): TimeOfDay {
  const lower = text.toLowerCase();
  if (/midnight|night|dark|moon|stars|raat|رات|اندھیرا|आधी रात|रात/.test(lower)) return 'night';
  if (/sunset|evening|dusk|golden|shaam|شام|غروب|शाम/.test(lower)) return 'sunset';
  return 'day';
}

export function inferExpression(text: string): FacialExpression {
  const lower = text.toLowerCase();
  if (/smile|happy|joy|laugh|excited|khush|hansa|مسکرا|خوش|मुस्कुरा|खुश/.test(lower)) return 'happy';
  if (/sudden|wow|shock|surprise|wonder|chor|thief|achanak|حیرت|اچانک|अचानक|हैरान|!/.test(lower)) {
    return 'surprised';
  }
  if (/sad|cry|lonely|sorry|udas|roya|اداس|رویا|उदास/.test(lower)) return 'sad';
  if (/angry|shout|fierce|mad|fight|lada|pakad|غصہ|गुस्सा/.test(lower)) return 'angry';
  return 'neutral';
}

export function inferMusicMood(storyText: string): MusicMood {
  const lower = storyText.toLowerCase();
  if (/chase|run|chor|thief|peecha|bhaag|bike|adventure|castle|دوڑ|مینار|दौड़/.test(lower)) {
    return 'adventure';
  }
  if (/mystery|secret|midnight|dark|shadow|raat|راز|اندھیرا|रहस्य/.test(lower)) return 'mystery';
  if (/calm|peace|sleep|garden|sukoon|سکون|शांति/.test(lower)) return 'calm';
  return 'cheerful';
}

function envToFallbackBackground(env: StageEnvironment, time: TimeOfDay): StageBackground {
  if (time === 'sunset') return 'sunset';
  if (time === 'night') return 'midnight';
  if (env === 'forest' || env === 'village') return 'forest';
  if (env === 'space' || env === 'city' || env === 'bazaar') return 'cyber';
  if (env === 'desert') return 'sunset';
  return 'daylight';
}

function inferSfx(text: string, action: CharacterAction): SfxType {
  const lower = text.toLowerCase();
  if (/bike|car|horn|gaadi|bazaar|bazar/.test(lower)) return 'horn';
  if (/jump|kood|pop|achanak|mila/.test(lower)) return 'pop';
  if (action === 'run' || action === 'fight' || /peecha|chase/.test(lower)) return 'whoosh';
  if (action === 'walk') return 'footsteps';
  if (action === 'dance' || action === 'laugh' || action === 'wave') return 'cheer';
  return 'none';
}

export function inferActionForText(text: string): { action: CharacterAction; move: CharacterMove } {
  const lower = text.toLowerCase();
  if (/\b(fight|fought|punch|battle|pakda|lada|ladai|larte|maar|dhar)\b|لڑ/.test(lower)) {
    return { action: 'fight', move: 'chase' };
  }
  if (/\b(dance|danced|party|naach|nacha|nach|nache|nachne)\b|ناچ/.test(lower)) {
    return { action: 'dance', move: 'stay' };
  }
  if (/\b(laugh|laughed|hansa|hansi|hanse|haste|haha)\b|ہنس/.test(lower)) {
    return { action: 'laugh', move: 'stay' };
  }
  if (/\b(cry|cried|weep|roya|royi|rona|rote|rone|aansu)\b|رویا/.test(lower)) {
    return { action: 'cry', move: 'stay' };
  }
  if (/\b(sit|sat|baitha|baithe|baitho|baith|kursi|chair)\b|بیٹھ/.test(lower)) {
    return { action: 'sit', move: 'stay' };
  }
  if (/\b(jump|jumped|leap|hop|kooda|kood|chhalang)\b|کود|چھلانگ|कूद/.test(lower)) {
    return { action: 'jump', move: 'hop' };
  }
  if (/\b(run|running|ran|sprint|dash|chase|peecha|bhaag|bhaga)\b|دوڑ|بھاگ|दौड़|भाग/.test(lower)) {
    return {
      action: 'run',
      move: /peecha|chase/.test(lower) ? 'chase' : 'walk_across',
    };
  }
  if (/\b(wave|waved|greet|hello|bye|salam|alvida)\b|سلام|ہاتھ ہلا|नमस्ते/.test(lower)) {
    return { action: 'wave', move: 'stay' };
  }
  if (/["“”«»']|\b(said|asked|replied|shouted|bola|kaha|poocha|boli)\b|کہا|بولا|پوچھا|बोला|कहा/.test(text)) {
    return { action: 'talk', move: 'stay' };
  }
  if (/\b(walk|walked|nikla|gaya|gaye|chala|aaya|travel|went|go)\b|چل|گیا|चल|गया/.test(lower)) {
    return { action: 'walk', move: 'enter_left' };
  }
  if (/\b(stand|stood|khada|ruka)\b|کھڑا/.test(lower)) {
    return { action: 'stand', move: 'stay' };
  }
  return { action: 'idle', move: 'stay' };
}

function pickRealClipForText(
  text: string,
  availableClips: ClipInfo[],
): { clip: string | null; action: CharacterAction; move: CharacterMove } {
  const { action, move } = inferActionForText(text);
  if (availableClips.length === 0) return { clip: null, action, move };

  const findByCategory = (cat: ClipInfo['category']) =>
    availableClips.find((c) => c.category === cat)?.name ?? null;

  const exact = findByCategory(action);
  if (exact) return { clip: exact, action, move };

  const fallbackClip =
    findByCategory('walk') ?? findByCategory('idle') ?? availableClips[0]?.name ?? null;
  return { clip: fallbackClip, action, move };
}

function splitSentencesMultiScript(paragraph: string): string[] {
  const parts = paragraph
    .split(/(?<=[.!?۔؟।]["”»']*)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length <= 1) return parts;

  const merged: string[] = [];
  for (const part of parts) {
    if (merged.length > 0 && part.length < 18) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`;
    } else {
      merged.push(part);
    }
  }
  return merged;
}

export function splitStoryIntoScenes(
  storyText: string,
  availableClips: ClipInfo[],
  defaultBackground: StageBackground = 'midnight',
): StoryScene[] {
  const cleaned = storyText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const rawBeats: string[] = [];
  for (const para of paragraphs) {
    const sentences = splitSentencesMultiScript(para);
    if (sentences.length <= 1) {
      rawBeats.push(para);
    } else {
      for (const s of sentences) {
        rawBeats.push(s);
      }
    }
  }

  return rawBeats.map((text, index) => {
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const estimatedDuration = Math.min(12, Math.max(3, Math.round(wordCount * 0.42 + 2.4)));
    const isDialogue = /["“”«»':]|\b(bola|kaha|said|asked)\b/i.test(text);
    const environment = inferEnvironment(text);
    const timeOfDay = inferTimeOfDay(text);
    const expression = inferExpression(text);
    const { clip, action, move } = pickRealClipForText(text, availableClips);
    const cameraAngle: CameraAngle = isDialogue
      ? 'closeup'
      : ANGLE_CYCLE[index % ANGLE_CYCLE.length];

    return {
      id: `scene-${Date.now()}-${index + 1}`,
      title: `Scene ${index + 1}: ${environment[0].toUpperCase()}${environment.slice(1)}`,
      text,
      duration: estimatedDuration,
      environment,
      timeOfDay,
      cameraAngle,
      cameraMotion: isDialogue ? 'push_in' : MOTION_CYCLE[index % MOTION_CYCLE.length],
      background:
        index === 0 && environment === 'studio'
          ? defaultBackground
          : envToFallbackBackground(environment, timeOfDay),
      animationClip: clip,
      expression,
      characterPosition: move === 'stay' ? POS_CYCLE[index % POS_CYCLE.length] : 'center',
      characterMove: move,
      sfx: inferSfx(text, action),
    };
  });
}

function detectCharactersAndProps(prompt: string): {
  cast: AladeenDirectorResult['cast'];
  props: ScenePropObject[];
} {
  const lower = prompt.toLowerCase();
  const cast: AladeenDirectorResult['cast'] = [];
  const usedNames = new Set<string>();

  const addCast = (
    name: string,
    presetId: CharacterPresetId,
    voice: VoiceOption,
    roleNote?: string,
  ) => {
    if (usedNames.has(name.toLowerCase())) return;
    usedNames.add(name.toLowerCase());
    cast.push({ name, presetId, voice, roleNote });
  };

  if (/\bmotu\b/.test(lower)) addCast('Motu', 'fat_funny', 'Charon', 'Chubby comic friend');
  if (/\bpatlu\b/.test(lower)) addCast('Patlu', 'thin_clever', 'Puck', 'Clever glasses buddy');
  if (/\b(chor|thief|dakoo|villain)\b/.test(lower)) addCast('Chor', 'villain', 'Fenrir', 'Sneaky rival');
  if (/\b(chotu|bacha|kid|boy|child)\b/.test(lower)) addCast('Chotu', 'child', 'Puck', 'Kid explorer');
  if (/\b(sana|girl|ladki|queen|woman|heroine)\b/.test(lower)) addCast('Sana', 'woman', 'Kore', 'Heroine');
  if (/\b(chacha|baba|elder|uncle|old man)\b/.test(lower)) addCast('Chacha', 'old_man', 'Zephyr', 'Wise elder');
  if (/\b(cat|billi|kitty)\b/.test(lower)) addCast('Billi', 'animal_cat', 'Kore', 'Cartoon cat');
  if (/\b(bear|bhalu)\b/.test(lower)) addCast('Bhalu', 'animal_bear', 'Charon', 'Friendly bear');

  if (cast.length === 0) {
    addCast('Aladeen Hero', 'hero', 'Puck', 'Main hero');
  }

  const props: ScenePropObject[] = [];
  if (/\b(bike|motorcycle|scooter)\b/.test(lower)) {
    props.push(createPropObjectData('bike', { id: 'prop-story-bike', name: 'Story Bike', position: [1.35, 0, 0.25] }));
  }
  if (/\b(car|gaadi|taxi)\b/.test(lower)) {
    props.push(createPropObjectData('car', { id: 'prop-story-car', name: 'Story Car', position: [-1.8, 0, -0.4] }));
  }
  if (/\b(ghar|home|house)\b/.test(lower)) {
    props.push(createPropObjectData('house', { id: 'prop-story-house', name: 'Home Cottage', position: [-2.4, 0, -1.6] }));
  }
  if (/\b(tree|ped|jungle|forest)\b/.test(lower)) {
    props.push(createPropObjectData('tree', { id: 'prop-story-tree', name: 'Stage Tree', position: [2.4, 0, -1.2] }));
  }
  if (/\b(chair|kursi)\b/.test(lower)) {
    props.push(createPropObjectData('chair', { id: 'prop-story-chair', name: 'Stage Chair', position: [0.8, 0, -0.3] }));
  }

  return { cast, props };
}

export function directStoryOffline(
  prompt: string,
  availableClips: ClipInfo[],
  existingActors: SceneActor[] = [],
): AladeenDirectorResult {
  const { cast, props } = detectCharactersAndProps(prompt);
  const scenes = splitStoryIntoScenes(prompt, availableClips, 'midnight');
  const musicMood = inferMusicMood(prompt);

  const actorsForMapping =
    cast.length > 0
      ? cast.map((c, idx) => ({ id: `cast-${idx}`, name: c.name }))
      : existingActors.map((a) => ({ id: a.id, name: a.name }));

  const enrichedScenes: StoryScene[] = scenes.map((scene, sIdx) => {
    const lower = scene.text.toLowerCase();
    const matchedSpeaker =
      actorsForMapping.find((a) => lower.includes(a.name.toLowerCase()))?.name ??
      actorsForMapping[sIdx % Math.max(1, actorsForMapping.length)]?.name;

    return {
      ...scene,
      speakerName: matchedSpeaker,
      voice: cast.find((c) => c.name === matchedSpeaker)?.voice ?? 'Puck',
    };
  });

  const isRomanUrdu = /\b(nikla|gaya|gaye|wahan|aur|dono|uska|peecha|ghar|chor|kiya|mila|mera|meri)\b/i.test(prompt);
  const castNames = cast.map((c) => c.name).join(', ');
  const replyMessage = isRomanUrdu
    ? `Ji bilkul! Aladeen ne ${enrichedScenes.length} 3D scenes, ${castNames} characters aur animations tayyar kar diye hain.`
    : `Done! Aladeen built ${enrichedScenes.length} animated 3D scenes with ${castNames}.`;

  return {
    replyMessage,
    musicMood,
    cast,
    props,
    scenes: enrichedScenes,
  };
}

export const SAMPLE_STORIES: Array<{ id: string; label: string; text: string }> = [
  {
    id: 'roman-ur',
    label: 'Roman Urdu (Motu & Patlu)',
    text: `Motu ghar se nikla, Patlu ke ghar gaya.\nDono bike par bazaar gaye.\nWahan ek chor mila aur dono ne uska peecha kiya.`,
  },
  {
    id: 'en',
    label: 'English Adventure',
    text: `Aladeen Hero walked from his village home under a bright morning sky.\n"Let's ride the bike to the lively bazaar!" he shouted happily.\nSuddenly a sneaky villain ran past the market stalls and everyone chased him down the street!\nAt sunset, the friends danced and cheered together in victory.`,
  },
  {
    id: 'ur',
    label: 'Urdu Story',
    text: `الہ دین گھر سے نکلا اور بازار کی طرف چلا گیا۔\n"کیا اس بازار میں کوئی نیا راز چھپا ہے؟" اس نے حیرت سے پوچھا۔\nاچانک ایک چور بھاگا اور سب نے اس کا پیچھا کیا۔\nشام کے وقت سب نے خوشی سے ہاتھ ہلا کر جشن منایا۔`,
  },
  {
    id: 'hi',
    label: 'Hindi Story',
    text: `अलादीन सुबह घर से निकला और बाज़ार की ओर चल पड़ा।\n"क्या यहाँ कोई नया रोमांच है?" उसने मुस्कुराकर पूछा।\nतभी अचानक एक चोर भागा और सबने उसका पीछा किया।\nआखिर में सबने खुशी से नाचकर जीत का जश्न मनाया।`,
  },
];
