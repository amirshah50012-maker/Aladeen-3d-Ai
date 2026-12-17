import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
const ALLOWED_MODELS = new Set(['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);

function resolveModel(requested: unknown): string {
  return typeof requested === 'string' && ALLOWED_MODELS.has(requested)
    ? requested
    : 'gemini-4-hydrogen';
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/403|PERMISSION_DENIED|API_KEY_INVALID|401/i.test(raw)) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Configure GEMINI_API_KEY in AI Studio Secrets or .env.',
    };
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: raw || 'Upstream AI service returned an unexpected error.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/character-from-photo', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Online AI Photo-to-3D requires GEMINI_API_KEY. Use the offline customizer or local palette extractor instead.',
      });
      return;
    }

    const { imageBase64, mimeType, characterNameHint, model } = req.body ?? {};
    if (
      typeof imageBase64 !== 'string' ||
      !imageBase64 ||
      typeof mimeType !== 'string' ||
      !ALLOWED_IMAGE_MIME.has(mimeType)
    ) {
      res.status(400).json({ error: 'Please provide a valid PNG, JPEG, or WebP character image.' });
      return;
    }
    if (imageBase64.length > 14_000_000) {
      res.status(413).json({ error: 'Image is too large. Please upload an image under 10 MB.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: resolveModel(model),
        system_instruction:
          'You are a 3D cartoon character designer. Inspect the uploaded character image carefully and extract accurate hex colors and styling traits so a procedural 3D cartoon rig preserves the person/character face tone, eye color, hairstyle, headwear, glasses, facial hair, outfit style, clothing colors, and body proportions faithfully.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: 'text',
            text: `Analyze this character image and return a faithful 3D cartoon specification.${
              typeof characterNameHint === 'string' && characterNameHint.trim()
                ? ` Suggested name: ${characterNameHint.trim()}`
                : ''
            }`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              characterName: { type: 'string' },
              skinTone: { type: 'string', description: 'Hex color like #F2C2A0' },
              eyeColor: { type: 'string', description: 'Hex color like #1E3A8A' },
              hairStyle: {
                type: 'string',
                enum: [
                  'short_spiky',
                  'curly_afro',
                  'long_flowing',
                  'bob',
                  'hijab',
                  'cap',
                  'crown',
                  'bald',
                ],
              },
              hairColor: { type: 'string', description: 'Hex color like #1F2937' },
              facialHair: { type: 'string', enum: ['none', 'mustache', 'beard'] },
              glasses: { type: 'boolean' },
              glassesColor: { type: 'string', description: 'Hex color like #0F172A' },
              outfitStyle: {
                type: 'string',
                enum: ['tshirt', 'jacket', 'hoodie', 'robe', 'dress'],
              },
              topColor: { type: 'string', description: 'Hex color like #2563EB' },
              accentColor: { type: 'string', description: 'Hex color like #38BDF8' },
              bottomColor: { type: 'string', description: 'Hex color like #1E293B' },
              shoeColor: { type: 'string', description: 'Hex color like #0F172A' },
              accessory: { type: 'string', enum: ['none', 'cape', 'backpack', 'crown'] },
              bodyBuild: { type: 'string', enum: ['slim', 'average', 'fat', 'heroic', 'child', 'elderly'] },
              defaultExpression: { type: 'string', enum: ['neutral', 'happy', 'surprised'] },
              summary: { type: 'string', description: 'Short 1-sentence description of preserved traits.' },
            },
            required: [
              'characterName',
              'skinTone',
              'eyeColor',
              'hairStyle',
              'hairColor',
              'facialHair',
              'glasses',
              'glassesColor',
              'outfitStyle',
              'topColor',
              'accentColor',
              'bottomColor',
              'shoeColor',
              'accessory',
              'bodyBuild',
              'defaultExpression',
              'summary',
            ],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'AI returned an empty character description.' });
        return;
      }
      const spec = JSON.parse(rawJson);
      res.json({ spec });
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/aladeen-direct', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Aladeen Online AI Director requires GEMINI_API_KEY. Switching to Offline Story Engine.',
      });
      return;
    }

    const { prompt, model, language, existingActorNames } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Please write or speak a story prompt for Aladeen.' });
      return;
    }

    const actorsHint = Array.isArray(existingActorNames) && existingActorNames.length > 0
      ? `Existing characters currently on stage: ${existingActorNames.join(', ')}.`
      : 'No existing stage actors specified; cast fitting original cartoon characters from the story.';

    try {
      const interaction = await ai.interactions.create({
        model: resolveModel(model),
        system_instruction:
          'You are ALADEEN, a friendly intelligent AI 3D Animation Robot Director inside a 3D cartoon studio. ' +
          'You understand Roman Urdu, Urdu, Hindi, and English fluently. ' +
          'Given the user story prompt, respond with structured 3D production instructions to automatically cast characters, spawn props, build 3D environments, set camera angles, animate characters, add SFX, and generate narration in the same language as the prompt. ' +
          'Only use allowed preset IDs, environment IDs, prop types, and animation actions.',
        input: `Preferred language setting: ${language || 'auto'}\n${actorsHint}\n\nUser Story Prompt:\n${prompt.trim()}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              replyMessage: {
                type: 'string',
                description: 'Friendly 1-sentence confirmation from Aladeen Robot in Roman Urdu or English matching the user prompt.',
              },
              musicMood: {
                type: 'string',
                enum: ['cheerful', 'adventure', 'mystery', 'calm'],
              },
              cast: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    presetId: {
                      type: 'string',
                      enum: ['hero', 'fat_funny', 'thin_clever', 'child', 'old_man', 'woman', 'villain', 'animal_cat', 'animal_bear'],
                    },
                    voice: { type: 'string', enum: ['Puck', 'Kore', 'Charon', 'Fenrir', 'Zephyr'] },
                  },
                  required: ['name', 'presetId', 'voice'],
                },
              },
              propTypes: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: ['bike', 'car', 'house', 'tree', 'lamp', 'chair', 'rock'],
                },
              },
              scenes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    text: { type: 'string' },
                    speakerName: { type: 'string' },
                    duration: { type: 'integer' },
                    environment: {
                      type: 'string',
                      enum: ['studio', 'village', 'bazaar', 'forest', 'city', 'desert', 'castle', 'space', 'classroom'],
                    },
                    timeOfDay: { type: 'string', enum: ['day', 'sunset', 'night'] },
                    action: {
                      type: 'string',
                      enum: ['idle', 'walk', 'run', 'jump', 'sit', 'stand', 'talk', 'laugh', 'cry', 'fight', 'dance', 'wave'],
                    },
                    expression: {
                      type: 'string',
                      enum: ['neutral', 'happy', 'surprised', 'sad', 'angry'],
                    },
                    cameraAngle: { type: 'string', enum: ['hero', 'front', 'closeup', 'wide', 'low'] },
                    cameraMotion: { type: 'string', enum: ['static', 'push_in', 'orbit', 'pan_right'] },
                    characterPosition: { type: 'string', enum: ['left', 'center', 'right'] },
                    characterMove: { type: 'string', enum: ['stay', 'enter_left', 'walk_across', 'hop', 'chase'] },
                    sfx: { type: 'string', enum: ['none', 'pop', 'whoosh', 'footsteps', 'horn', 'cheer'] },
                  },
                  required: [
                    'title',
                    'text',
                    'duration',
                    'environment',
                    'timeOfDay',
                    'action',
                    'expression',
                    'cameraAngle',
                    'cameraMotion',
                    'characterPosition',
                    'characterMove',
                    'sfx',
                  ],
                },
              },
            },
            required: ['replyMessage', 'musicMood', 'cast', 'propTypes', 'scenes'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Aladeen AI returned empty scene instructions.' });
        return;
      }
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/story-to-cartoon', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Online AI Story Director requires GEMINI_API_KEY. Use Offline Split instead.',
      });
      return;
    }

    const { storyText, characterName, model } = req.body ?? {};
    if (typeof storyText !== 'string' || !storyText.trim()) {
      res.status(400).json({ error: 'Please write or paste a story first.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: resolveModel(model),
        system_instruction:
          'You are an animation director for 3D cartoon stories. Split the user story (in Roman Urdu, English, Urdu, Hindi, or any language) into 3 to 8 cinematic cartoon scenes. Keep narration/dialogue in the exact same language as the input story. Assign matching 3D environments, time of day, character animations, facial expressions, camera angles, camera motion, stage placement, and music mood.',
        input: `Character Name: ${typeof characterName === 'string' && characterName.trim() ? characterName.trim() : 'Aladeen'}\n\nStory:\n${storyText.trim()}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              musicMood: {
                type: 'string',
                enum: ['cheerful', 'adventure', 'mystery', 'calm'],
              },
              scenes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    text: { type: 'string', description: 'Scene dialogue or narration in original story language.' },
                    duration: { type: 'integer', description: 'Seconds between 3 and 12.' },
                    environment: {
                      type: 'string',
                      enum: ['studio', 'village', 'bazaar', 'forest', 'city', 'desert', 'castle', 'space', 'classroom'],
                    },
                    timeOfDay: {
                      type: 'string',
                      enum: ['day', 'sunset', 'night'],
                    },
                    action: {
                      type: 'string',
                      enum: ['idle', 'walk', 'run', 'jump', 'sit', 'stand', 'talk', 'laugh', 'cry', 'fight', 'dance', 'wave'],
                    },
                    expression: {
                      type: 'string',
                      enum: ['neutral', 'happy', 'surprised', 'sad', 'angry'],
                    },
                    cameraAngle: {
                      type: 'string',
                      enum: ['hero', 'front', 'closeup', 'wide', 'low'],
                    },
                    cameraMotion: {
                      type: 'string',
                      enum: ['static', 'push_in', 'orbit', 'pan_right'],
                    },
                    characterPosition: {
                      type: 'string',
                      enum: ['left', 'center', 'right'],
                    },
                    characterMove: {
                      type: 'string',
                      enum: ['stay', 'enter_left', 'walk_across', 'hop', 'chase'],
                    },
                  },
                  required: [
                    'title',
                    'text',
                    'duration',
                    'environment',
                    'timeOfDay',
                    'action',
                    'expression',
                    'cameraAngle',
                    'cameraMotion',
                    'characterPosition',
                    'characterMove',
                  ],
                },
              },
            },
            required: ['musicMood', 'scenes'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'AI returned an empty storyboard.' });
        return;
      }
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'AI Voice Narration requires GEMINI_API_KEY.',
      });
      return;
    }

    const { text, voice, language } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Narration text cannot be empty.' });
      return;
    }
    const chosenVoice = typeof voice === 'string' && ALLOWED_VOICES.has(voice) ? voice : 'Puck';
    const chosenLang = typeof language === 'string' && language.trim() ? language.trim() : 'en-US';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: text.trim().slice(0, 600),
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Expressive, clear animated cartoon storyteller',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: chosenLang,
              voice: chosenVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'TTS model returned no audio data.' });
        return;
      }
      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aladeen 3D Studio listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
