import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() || process.env.API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeHexColor(input: unknown, fallback: string): string {
  if (typeof input === 'string' && /^#[0-9A-Fa-f]{6}$/.test(input.trim())) {
    return input.trim().toUpperCase();
  }
  return fallback;
}

function sanitizeSvgMarkup(rawSvgBody: string): string {
  let body = rawSvgBody
    // Remove outer svg wrapper if the model included one
    .replace(/^\s*<svg[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  // Strictly strip unsafe tags and attributes
  body = body
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[^>]*>/gi, '')
    .replace(/<image[^>]*>/gi, '')
    .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/<text[\s\S]*?<\/text>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/https?:\/\//gi, '');

  const hasShapes = /<(path|circle|ellipse|rect|polygon|polyline|line)\b/i.test(body);
  if (!hasShapes) {
    throw new Error('Generated SVG did not include valid illustration shapes.');
  }

  const fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600" width="1200" height="1600"><rect width="1200" height="1600" fill="#FFFFFF"/>${body}</svg>`;
  if (fullSvg.length > 180000) {
    throw new Error('Generated artwork exceeded maximum size limit.');
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fullSvg)}`;
}

interface GenerateDesignPayload {
  prompt?: unknown;
  stylePreference?: unknown;
  currentDesignContext?: {
    name?: unknown;
    accentColor?: unknown;
    wideCoverStyle?: unknown;
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/designs/generate', async (req, res) => {
    try {
      const body = (req.body ?? {}) as GenerateDesignPayload;
      const rawPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (rawPrompt.length < 2 || rawPrompt.length > 400) {
        res.status(400).json({
          error: 'Please describe the birthday card design you want (2 to 400 characters).',
        });
        return;
      }

      const stylePreference =
        body.stylePreference === 'left-split' || body.stylePreference === 'bottom-arch'
          ? body.stylePreference
          : 'auto';

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured yet. Please check your key in the Settings > Secrets panel.',
        });
        return;
      }

      const layoutDirective =
        stylePreference === 'left-split'
          ? 'Use wideCoverStyle "left-split": concentrate the botanical/decorative SVG artwork primarily in the bottom-left and left 45% (x: 40..580, y: 200..1580) fading softly toward pure white on the right so cover text has crisp white space.'
          : stylePreference === 'bottom-arch'
            ? 'Use wideCoverStyle "bottom-arch": concentrate the botanical/decorative SVG artwork gracefully across the lower half (y: 680..1580) and gently up the outer left/right edges, keeping the upper center (x: 220..980, y: 120..760) open pure white for the cover typography.'
            : 'Choose either "left-split" or "bottom-arch" wideCoverStyle. In BOTH cases, keep the upper center or right-half spaciously open pure white (#FFFFFF) and anchor rich layered botanicals, fine-line leaves, watercolor washes (via soft SVG radial/linear gradients), or gold-foil geometric flourishes along the bottom and outer edges.';

      const remixContext =
        body.currentDesignContext &&
        typeof body.currentDesignContext.name === 'string'
          ? `Base remix inspiration: evolve from "${body.currentDesignContext.name.slice(0, 80)}" (accent ${String(body.currentDesignContext.accentColor ?? '#9A742B').slice(0, 16)}).`
          : '';

      const systemInstruction = `You are a master luxury stationery illustrator and art director designing printable 8.5 x 11 inch greeting card covers for a respected, hardworking female leader at Phifa.
Produce refined, gallery-grade editorial botanical, floral, organic abstract, or subtle metallic-inspired SVG vector artwork plus a matching 5-color palette.
CRITICAL RULES:
1. Never include ANY <text> elements or words inside svgBody. All typography is rendered separately on top.
2. Coordinate space of svgBody is strictly viewBox="0 0 1200 1600" on a pure #FFFFFF background. Leave generous pure-white breathing room near the margins (safe margins) and where cover typography sits.
3. ${layoutDirective}
4. Use rich, organic layered <path>, <ellipse>, <circle>, and <defs> with <radialGradient> / <linearGradient> (soft translucent washes, delicate vein lines, layered petals, fine metallic gold/champagne dot accents, and subtle botanical stems) so the artwork looks bespoke, delicate, and high-craft—never blocky clip-art.
5. Make sure svgBody uses valid XML self-closing tags and unique gradient IDs prefixed with "g_". Keep svgBody compact and expressive (roughly 20 to 65 clean vector shapes).
6. Return valid JSON matching the schema exactly.`;

      const userPrompt = `Create a bespoke birthday card cover design based on this request:
"${rawPrompt}"
${remixContext}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: 'Elegant 2-4 word design title (e.g. "Emerald & Champagne Laurel").',
              },
              shortLabel: {
                type: Type.STRING,
                description: 'Compact 2-3 word label (max 24 chars).',
              },
              tagline: {
                type: Type.STRING,
                description: 'Short editorial subtitle describing the aesthetic (max 50 chars).',
              },
              rationale: {
                type: Type.STRING,
                description: '1-2 sentence rationale why this design makes a memorable Happy Birthday card.',
              },
              paperSpec: {
                type: Type.STRING,
                description: 'Recommended cardstock spec (e.g. "80 lb Warm Ivory Matte Cardstock").',
              },
              wideCoverStyle: {
                type: Type.STRING,
                enum: ['left-split', 'bottom-arch'],
              },
              borderStyle: {
                type: Type.STRING,
                enum: ['single', 'double', 'none'],
              },
              inkColor: {
                type: Type.STRING,
                description: 'Deep high-contrast hex color for headline, e.g. #1C1917.',
              },
              mutedInkColor: {
                type: Type.STRING,
                description: 'Harmonious medium-dark hex color for subtitle/body, e.g. #57534E.',
              },
              accentColor: {
                type: Type.STRING,
                description: 'Refined metallic or jewel accent hex color, e.g. #9A742B.',
              },
              hairlineColor: {
                type: Type.STRING,
                description: 'Soft border hairline hex color, e.g. #D8CEBC.',
              },
              subtleFillColor: {
                type: Type.STRING,
                description: 'Light neutral tint hex color, e.g. #ECE6DA.',
              },
              svgBody: {
                type: Type.STRING,
                description:
                  'Inner SVG markup (<defs> gradients and layered <path>/<circle>/<ellipse> botanicals or flourishes) for viewBox 0 0 1200 1600 with NO <svg> wrapper and NO <text> tags.',
              },
            },
            required: [
              'name',
              'shortLabel',
              'tagline',
              'rationale',
              'paperSpec',
              'wideCoverStyle',
              'borderStyle',
              'inkColor',
              'mutedInkColor',
              'accentColor',
              'hairlineColor',
              'subtleFillColor',
              'svgBody',
            ],
          },
        },
      });

      const rawText = (response.text ?? '')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');
      if (!rawText) {
        throw new Error('Model returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const coverImage = sanitizeSvgMarkup(String(parsed.svgBody ?? ''));

      const cleanName = String(parsed.name ?? 'Custom Botanical Edition')
        .trim()
        .slice(0, 75);
      const cleanShortLabel = String(parsed.shortLabel ?? cleanName)
        .trim()
        .slice(0, 32);

      res.json({
        design: {
          name: cleanName || 'Custom Stationery',
          shortLabel: cleanShortLabel || 'Custom Design',
          tagline: String(parsed.tagline ?? 'Custom Phifa Birthday Edition')
            .trim()
            .slice(0, 95),
          rationale: String(
            parsed.rationale ??
              'Custom stationery artwork composed cleanly inside symmetric 0.45 in flat-sheet margins.'
          )
            .trim()
            .slice(0, 340),
          paperSpec: String(parsed.paperSpec ?? '80 lb Smooth White Cardstock')
            .trim()
            .slice(0, 75),
          wideCoverStyle:
            parsed.wideCoverStyle === 'bottom-arch' ? 'bottom-arch' : 'left-split',
          borderStyle:
            parsed.borderStyle === 'double' || parsed.borderStyle === 'none'
              ? parsed.borderStyle
              : 'single',
          coverImage,
          palette: {
            ink: sanitizeHexColor(parsed.inkColor, '#1C1917'),
            mutedInk: sanitizeHexColor(parsed.mutedInkColor, '#57534E'),
            accent: sanitizeHexColor(parsed.accentColor, '#9A742B'),
            hairline: sanitizeHexColor(parsed.hairlineColor, '#D8CEBC'),
            subtleFill: sanitizeHexColor(parsed.subtleFillColor, '#ECE6DA'),
          },
        },
      });
    } catch (error) {
      const rawMessage =
        error instanceof Error ? error.message : 'Unable to generate custom card design.';
      console.error('[api/designs/generate]', rawMessage);

      if (
        rawMessage.includes('PERMISSION_DENIED') ||
        rawMessage.includes('API_KEY_INVALID') ||
        rawMessage.includes('API key not valid')
      ) {
        res.status(403).json({
          error:
            'Gemini API key was rejected or is invalid. Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        res.status(429).json({
          error:
            'Gemini API quota exceeded. Please check your quota or billing-enabled API key in Settings > Secrets.',
        });
        return;
      }

      res.status(500).json({ error: rawMessage });
    }
  });

  app.post('/api/designs/compose', async (req, res) => {
    try {
      const ai = createGeminiClient();
      if (!ai) {
        res.json({ ok: false, fallback: true, suggestions: [] });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 400) : '';
      const occasion = typeof body.occasion === 'string' ? body.occasion.slice(0, 32) : 'christmas';
      const style = typeof body.style === 'string' ? body.style.slice(0, 32) : 'elegant-gold';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a refined greeting card copywriter. Return a JSON object with a "suggestions" array of 4 concise greeting card variations. Each item must have: title (max 45 chars), rationale (max 140 chars), headline (max 40 chars), subtitle (max 95 chars). Never return HTML or code.',
        input: `Write 4 distinct ${occasion} card copy variations in a ${style} style inspired by: "${prompt}".`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              suggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    rationale: { type: 'string' },
                    headline: { type: 'string' },
                    subtitle: { type: 'string' },
                  },
                  required: ['title', 'rationale', 'headline', 'subtitle'],
                },
              },
            },
            required: ['suggestions'],
          },
        },
      });

      const outText = (interaction.output_text ?? '')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');

      const parsed = outText ? (JSON.parse(outText) as { suggestions?: unknown[] }) : {};
      res.json({
        ok: true,
        fallback: false,
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 4) : [],
      });
    } catch (error) {
      console.error(
        '[api/designs/compose]',
        error instanceof Error ? error.message : 'Compose failed'
      );
      res.json({ ok: false, fallback: true, suggestions: [] });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Phifa Card Atelier listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
