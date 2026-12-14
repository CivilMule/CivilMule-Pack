import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import type { ScoutOpportunity } from './src/types/pack';
import { extractScoutWebhookPayload } from './src/utils/scoutSync';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const PORT = process.env.PORT || 3000;
const SCOUT_INBOX_DIR = path.join(__dirname, '.data');
const SCOUT_INBOX_FILE = path.join(SCOUT_INBOX_DIR, 'scout-pursuits-inbox.json');

function readScoutInbox(): ScoutOpportunity[] {
  try {
    if (!fs.existsSync(SCOUT_INBOX_FILE)) return [];
    const raw = fs.readFileSync(SCOUT_INBOX_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScoutOpportunity[]) : [];
  } catch {
    return [];
  }
}

function writeScoutInbox(items: ScoutOpportunity[]): void {
  try {
    fs.mkdirSync(SCOUT_INBOX_DIR, { recursive: true });
    fs.writeFileSync(SCOUT_INBOX_FILE, JSON.stringify(items.slice(0, 100), null, 2));
  } catch (err) {
    console.error('Failed to persist Scout webhook inbox:', err);
  }
}

const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    })
  : null;

function cleanHtmlResponse(raw: string): string {
  const withoutFences = raw
    .replace(/^```html\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return withoutFences;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(ai) });
});

app.use('/api/pursuits', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.get('/api/pursuits', (_req, res) => {
  res.json({ pursuits: readScoutInbox() });
});

app.post('/api/pursuits', (req, res) => {
  const result = extractScoutWebhookPayload(req.body);
  if (!result.ok) {
    return res.status(400).json({ ok: false, error: result.error });
  }

  const existing = readScoutInbox();
  const deduped = existing.filter(
    (item) => item.rfpNumber !== result.opp.rfpNumber && item.id !== result.opp.id
  );
  const next = [result.opp, ...deduped];
  writeScoutInbox(next);

  return res.status(201).json({
    ok: true,
    id: result.opp.id,
    pursuit: result.opp,
  });
});

app.delete('/api/pursuits/:id', (req, res) => {
  const targetId = String(req.params.id || '');
  const existing = readScoutInbox();
  const next = existing.filter((item) => item.id !== targetId);
  writeScoutInbox(next);
  res.json({ ok: true, remaining: next.length });
});

app.post('/api/ai-brain-dump', async (req, res) => {
  try {
    const {
      brainDump,
      tone = 'Detailed Technical',
      sectionRole = 'Technical Approach',
      actionMode = 'generate',
      existingText = '',
      rfpContext = {},
    } = req.body || {};

    if (!brainDump && !existingText) {
      return res.status(400).json({
        error: 'Please enter engineering notes or shorthand before generating.',
      });
    }

    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Secrets to enable AI Brain Dump generation.',
      });
    }

    let taskDirective =
      'Transform the engineer’s rough brain dump notes into polished, persuasive, formal civil engineering RFP proposal prose.';
    if (actionMode === 'shorter') {
      taskDirective =
        'Condense and tighten the current draft into sharper, higher-impact civil engineering RFP prose (roughly 35-45% shorter) while keeping every concrete technical credential and metric.';
    } else if (actionMode === 'more-technical') {
      taskDirective =
        'Elevate the technical depth of the current draft with rigorous civil engineering terminology, QA/QC methodology, and standards-based execution details grounded in the RFP context.';
    }

    const toneGuidance =
      tone === 'Concise'
        ? 'Keep output crisp, scannable, and concise (1 short heading + 1-2 short paragraphs or 3-4 focused bullets).'
        : tone === 'Executive Summary'
          ? 'Write at a principal executive level emphasizing client risk reduction, schedule certainty, and lifecycle value (1 heading + 2 crisp paragraphs + key bullet takeaways).'
          : 'Write thorough, authoritative civil engineering technical prose (1-2 headings + detailed paragraphs and structured bullet points where helpful).';

    const prompt = `You are a Principal Civil Engineering Proposal Strategist writing directly for a municipal/public-works RFP evaluation panel.

${taskDirective}

GLOBAL RFP CONTEXT (automatically tailor every claim to this exact pursuit without making the user repeat it):
- Project Title: ${rfpContext.projectTitle || 'Civil Engineering Infrastructure Project'}
- Client / Agency: ${rfpContext.clientAgency || 'Public Agency'}
- RFP Number: ${rfpContext.rfpNumber || 'N/A'}
- Due Date: ${rfpContext.dueDate || 'N/A'}
- Scope Summary: ${rfpContext.scopeSummary || 'Civil infrastructure engineering and PS&E delivery'}
- Key Requirements: ${rfpContext.keyRequirements || 'Standard municipal engineering criteria'}
- Submitting Firm: ${rfpContext.firmName || 'Engineering Partner Firm'}
- Local Office: ${rfpContext.localOffice || 'Regional Office'}
- Firm Strengths: ${rfpContext.firmStrengths || 'Senior PE-led delivery and rigorous QA/QC'}

TARGET SECTION ROLE: ${sectionRole}
TONE & LENGTH: ${tone} — ${toneGuidance}

ENGINEER BRAIN DUMP / SHORTHAND NOTES:
${brainDump || '(No new notes — refine existing draft below)'}

${existingText ? `CURRENT DRAFT TO REFINE:\n${existingText}\n` : ''}
OUTPUT FORMAT RULES (CRITICAL):
1. Return ONLY clean semantic HTML using ONLY these tags: <h2>, <h3>, <p>, <strong>, <em>, <ul>, <ol>, <li>.
2. NEVER output Markdown syntax (no #, ##, **, *, or code fences).
3. Do not include <html>, <body>, <style>, or inline style attributes.
4. Preserve every specific project, tool, metric, or location mentioned in the engineer's notes without inventing fake statistics.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });

    const generated = cleanHtmlResponse(response.text || '');
    if (!generated) {
      return res.status(502).json({
        error: 'Gemini returned an empty response. Please try again.',
      });
    }

    res.json({ html: generated });
  } catch (error: unknown) {
    let message =
      error instanceof Error ? error.message : 'Failed to generate proposal prose';
    let statusCode = 500;
    try {
      const parsed = JSON.parse(message);
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
      if (typeof parsed?.error?.code === 'number') {
        statusCode = parsed.error.code;
      }
    } catch {
      // message is already plain text
    }
    console.error('AI Brain Dump error:', error);
    res.status(statusCode).json({ error: message });
  }
});

app.post('/api/client-insights', async (req, res) => {
  try {
    const { clientAgency, interactions = [], pursuits = [] } = req.body || {};

    if (!clientAgency || !Array.isArray(interactions) || interactions.length === 0) {
      return res.status(400).json({
        error: 'At least one logged client interaction is required to generate insights.',
      });
    }

    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Secrets to enable AI Client Insights.',
      });
    }

    const prompt = `You are a Principal Civil Engineering Business Development & Proposal Strategist inside CivilMule PACK.
Analyze all logged client meetings and active pursuits for "${clientAgency}" and synthesize concrete, actionable intelligence for upcoming client interactions and RFP proposals.

LOGGED CLIENT INTERACTIONS:
${JSON.stringify(interactions, null, 2)}

LINKED ACTIVE PURSUITS FOR THIS CLIENT:
${JSON.stringify(pursuits, null, 2)}

Return strictly grounded insights based ONLY on the facts in the logged meetings and pursuits above.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            decisionDrivers: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            risksToAddress: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            nextMeetingTalkingPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            winThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'decisionDrivers',
            'risksToAddress',
            'nextMeetingTalkingPoints',
            'winThemes',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      clientAgency,
      generatedAt: new Date().toISOString(),
      decisionDrivers: Array.isArray(parsed.decisionDrivers) ? parsed.decisionDrivers : [],
      risksToAddress: Array.isArray(parsed.risksToAddress) ? parsed.risksToAddress : [],
      nextMeetingTalkingPoints: Array.isArray(parsed.nextMeetingTalkingPoints)
        ? parsed.nextMeetingTalkingPoints
        : [],
      winThemes: Array.isArray(parsed.winThemes) ? parsed.winThemes : [],
    });
  } catch (error: unknown) {
    let message =
      error instanceof Error ? error.message : 'Failed to synthesize client insights';
    let statusCode = 500;
    try {
      const parsed = JSON.parse(message);
      if (parsed?.error?.message) message = parsed.error.message;
      if (typeof parsed?.error?.code === 'number') statusCode = parsed.error.code;
    } catch {
      // plain text
    }
    console.error('Client Insights error:', error);
    res.status(statusCode).json({ error: message });
  }
});

if (process.env.NODE_ENV !== 'production') {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`RFP Package Builder server running on port ${PORT}`);
});
