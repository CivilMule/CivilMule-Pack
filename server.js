// server.ts
import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

// src/utils/scoutSync.ts
var PACK_APP_ID = "4f1bdc3e-4d09-4c8c-b120-cfcc221e50ce";
function clampString(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}
function parseTargetBidQuarterToIsoDate(targetBidQuarter, fallback = "2027-01-30") {
  const raw = clampString(targetBidQuarter, 40);
  if (!raw) return fallback;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  const qFirst = raw.match(/Q([1-4])\s*[-/]?\s*(20\d{2})/i);
  const yFirst = raw.match(/(20\d{2})\s*[-/]?\s*Q([1-4])/i);
  const quarter = qFirst ? Number(qFirst[1]) : yFirst ? Number(yFirst[2]) : null;
  const year = qFirst ? Number(qFirst[2]) : yFirst ? Number(yFirst[1]) : null;
  if (quarter && year) {
    const monthEndDay = {
      1: "03-15",
      2: "06-15",
      3: "09-15",
      4: "12-15"
    };
    return `${year}-${monthEndDay[quarter] || "01-30"}`;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return fallback;
}
function formatEstimatedMillionsToFee(value) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    if (value >= 1) {
      const formatted = Number.isInteger(value) ? value.toFixed(0) : value.toFixed(2).replace(/\.?0+$/, "");
      return `$${formatted}M`;
    }
    return `$${Math.round(value * 1e3).toLocaleString("en-US")}K`;
  }
  const str = clampString(value, 40);
  if (!str) return "TBD";
  const asNum = Number(str);
  if (Number.isFinite(asNum) && asNum > 0) {
    return formatEstimatedMillionsToFee(asNum);
  }
  return str;
}
function mapScoutPackPursuitToOpportunity(docId, raw, origin = "firestore") {
  if (!raw || typeof raw !== "object") return null;
  const title = clampString(raw.title ?? raw.projectTitle, 240);
  if (!title) return null;
  const projectId = clampString(raw.projectId ?? raw.rfpNumber, 80) || docId;
  const agencyOwner = clampString(raw.agencyOwner ?? raw.clientAgency, 180) || "Public Agency";
  const stateCode = clampString(raw.stateCode, 10);
  const stateName = clampString(raw.stateName, 80);
  const market = clampString(raw.market, 100);
  const stage = clampString(raw.stage, 80);
  const pursuitStage = clampString(raw.pursuitStage, 80);
  const targetBidQuarter = clampString(raw.targetBidQuarter, 40);
  const fundingSource = clampString(raw.fundingSource, 120);
  const fundingStatus = clampString(raw.fundingStatus, 80);
  const incumbentEngineer = clampString(raw.incumbentEngineer, 120);
  const summary = clampString(raw.summary ?? raw.scopeSummary, 1600);
  const scoutBrief = clampString(raw.scoutBrief, 2400);
  const sourceOrigin = clampString(raw.sourceOrigin, 120);
  const sourceUrl = clampString(raw.sourceUrl, 500);
  const playbookAgencyId = clampString(raw.playbookAgencyId, 120);
  const notes = clampString(raw.notes, 1600);
  const explicitDueDate = clampString(raw.dueDate, 40);
  const locationParts = [stateName, stateCode ? `(${stateCode})` : ""].filter(Boolean);
  const location = locationParts.join(" ") || clampString(raw.location, 100) || "Regional";
  const combinedScope = [summary, scoutBrief].filter(Boolean).join("\n\n").slice(0, 3200) || "Imported from CivilMule SCOUT.";
  const reqParts = [];
  if (market) reqParts.push(`Market: ${market}`);
  if (fundingSource) {
    reqParts.push(
      `Funding: ${fundingSource}${fundingStatus ? ` (${fundingStatus})` : ""}`
    );
  }
  if (incumbentEngineer) reqParts.push(`Incumbent: ${incumbentEngineer}`);
  if (targetBidQuarter) reqParts.push(`Target Bid: ${targetBidQuarter}`);
  if (playbookAgencyId) reqParts.push(`Playbook ID: ${playbookAgencyId}`);
  const signals = [];
  if (market) signals.push(`Market: ${market}`);
  if (stage || pursuitStage) {
    signals.push(`SCOUT Stage: ${pursuitStage || stage}`);
  }
  if (fundingSource) {
    signals.push(
      `Funding: ${fundingSource}${fundingStatus ? ` \u2014 ${fundingStatus}` : ""}`
    );
  }
  if (incumbentEngineer) signals.push(`Incumbent: ${incumbentEngineer}`);
  if (targetBidQuarter) signals.push(`Target Quarter: ${targetBidQuarter}`);
  if (sourceOrigin) signals.push(`Source: ${sourceOrigin}`);
  if (signals.length === 0) {
    signals.push(
      origin === "webhook" ? "Received via Scout Webhook" : "Synced from Scout packPursuits"
    );
  }
  const rawScore = Number(raw.scoutFitScore);
  const scoutFitScore = Number.isFinite(rawScore) && rawScore > 0 ? Math.min(100, Math.max(1, Math.round(rawScore))) : 90;
  return {
    id: `${origin}-${docId}`,
    rfpNumber: projectId,
    projectTitle: title,
    clientAgency: agencyOwner,
    dueDate: explicitDueDate ? parseTargetBidQuarterToIsoDate(explicitDueDate) : parseTargetBidQuarterToIsoDate(targetBidQuarter),
    estimatedFee: raw.estimatedValueMillions !== void 0 && raw.estimatedValueMillions !== null ? formatEstimatedMillionsToFee(raw.estimatedValueMillions) : clampString(raw.estimatedFee, 40) || "TBD",
    scoutFitScore,
    location,
    scopeSummary: combinedScope,
    keyRequirements: clampString(raw.keyRequirements, 800) || reqParts.join(" \xB7 ") || "Standard public agency engineering RFP requirements.",
    scoutSignals: signals,
    origin,
    sourceUrl: sourceUrl || void 0,
    scoutNotes: notes || void 0
  };
}
function extractScoutWebhookPayload(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const envelope = body;
  const targetAppId = clampString(envelope.targetAppId, 80);
  if (targetAppId && targetAppId !== PACK_APP_ID) {
    return {
      ok: false,
      error: `targetAppId "${targetAppId}" does not match CivilMule PACK (${PACK_APP_ID}).`
    };
  }
  const pursuitCandidate = envelope.pursuit && typeof envelope.pursuit === "object" ? envelope.pursuit : envelope;
  const docId = clampString(pursuitCandidate.projectId ?? pursuitCandidate.id, 80) || `wh-${Date.now().toString(36)}`;
  const opp = mapScoutPackPursuitToOpportunity(docId, pursuitCandidate, "webhook");
  if (!opp) {
    return {
      ok: false,
      error: 'Pursuit payload must include a non-empty "title" (or "projectTitle").'
    };
  }
  return { ok: true, opp, raw: pursuitCandidate };
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
var PORT = process.env.PORT || 3e3;
var PACK_WEBHOOK_SECRET = process.env.PACK_WEBHOOK_SECRET?.trim() || "";
var SCOUT_INBOX_DIR = path.join(__dirname, ".data");
var SCOUT_INBOX_FILE = path.join(SCOUT_INBOX_DIR, "scout-pursuits-inbox.json");
function readScoutInbox() {
  try {
    if (!fs.existsSync(SCOUT_INBOX_FILE)) return [];
    const raw = fs.readFileSync(SCOUT_INBOX_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function writeScoutInbox(items) {
  try {
    fs.mkdirSync(SCOUT_INBOX_DIR, { recursive: true });
    fs.writeFileSync(SCOUT_INBOX_FILE, JSON.stringify(items.slice(0, 100), null, 2));
  } catch (err) {
    console.error("Failed to persist Scout webhook inbox:", err);
  }
}
var apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
var ai = apiKey ? new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" }
  }
}) : null;
function cleanHtmlResponse(raw) {
  const withoutFences = raw.replace(/^```html\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
  return withoutFences;
}
function verifyWebhookSecret(req) {
  if (!PACK_WEBHOOK_SECRET) return true;
  const authHeader = req.get("authorization") || "";
  const bearerToken = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  const headerSecret = (req.get("x-pack-secret") || "").trim();
  const candidate = bearerToken || headerSecret;
  if (!candidate) return false;
  const expectedHash = crypto.createHash("sha256").update(PACK_WEBHOOK_SECRET).digest();
  const actualHash = crypto.createHash("sha256").update(candidate).digest();
  return crypto.timingSafeEqual(expectedHash, actualHash);
}
var apiRouter = express.Router();
apiRouter.get("/health", (_req, res) => {
  res.json({ ok: true, aiConfigured: Boolean(ai), webhookProtected: Boolean(PACK_WEBHOOK_SECRET) });
});
apiRouter.use("/pursuits", (req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Pack-Secret");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});
apiRouter.get("/pursuits", (_req, res) => {
  res.json({ pursuits: readScoutInbox() });
});
apiRouter.post("/pursuits", (req, res) => {
  if (!verifyWebhookSecret(req)) {
    return res.status(401).json({ ok: false, error: "Unauthorized webhook request." });
  }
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
    pursuit: result.opp
  });
});
apiRouter.delete("/pursuits/:id", (req, res) => {
  if (!verifyWebhookSecret(req)) {
    return res.status(401).json({ ok: false, error: "Unauthorized webhook request." });
  }
  const targetId = String(req.params.id || "");
  const existing = readScoutInbox();
  const next = existing.filter((item) => item.id !== targetId);
  writeScoutInbox(next);
  res.json({ ok: true, remaining: next.length });
});
apiRouter.post("/ai-brain-dump", async (req, res) => {
  try {
    const {
      brainDump,
      tone = "Detailed Technical",
      sectionRole = "Technical Approach",
      actionMode = "generate",
      existingText = "",
      rfpContext = {}
    } = req.body || {};
    if (!brainDump && !existingText) {
      return res.status(400).json({
        error: "Please enter engineering notes or shorthand before generating."
      });
    }
    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Secrets to enable AI Brain Dump generation."
      });
    }
    let taskDirective = "Transform the engineer\u2019s rough brain dump notes into polished, persuasive, formal civil engineering RFP proposal prose.";
    if (actionMode === "shorter") {
      taskDirective = "Condense and tighten the current draft into sharper, higher-impact civil engineering RFP prose (roughly 35-45% shorter) while keeping every concrete technical credential and metric.";
    } else if (actionMode === "more-technical") {
      taskDirective = "Elevate the technical depth of the current draft with rigorous civil engineering terminology, QA/QC methodology, and standards-based execution details grounded in the RFP context.";
    }
    const toneGuidance = tone === "Concise" ? "Keep output crisp, scannable, and concise (1 short heading + 1-2 short paragraphs or 3-4 focused bullets)." : tone === "Executive Summary" ? "Write at a principal executive level emphasizing client risk reduction, schedule certainty, and lifecycle value (1 heading + 2 crisp paragraphs + key bullet takeaways)." : "Write thorough, authoritative civil engineering technical prose (1-2 headings + detailed paragraphs and structured bullet points where helpful).";
    const prompt = `You are a Principal Civil Engineering Proposal Strategist writing directly for a municipal/public-works RFP evaluation panel.

${taskDirective}

GLOBAL RFP CONTEXT (automatically tailor every claim to this exact pursuit without making the user repeat it):
- Project Title: ${rfpContext.projectTitle || "Civil Engineering Infrastructure Project"}
- Client / Agency: ${rfpContext.clientAgency || "Public Agency"}
- RFP Number: ${rfpContext.rfpNumber || "N/A"}
- Due Date: ${rfpContext.dueDate || "N/A"}
- Scope Summary: ${rfpContext.scopeSummary || "Civil infrastructure engineering and PS&E delivery"}
- Key Requirements: ${rfpContext.keyRequirements || "Standard municipal engineering criteria"}
- Submitting Firm: ${rfpContext.firmName || "Engineering Partner Firm"}
- Local Office: ${rfpContext.localOffice || "Regional Office"}
- Firm Strengths: ${rfpContext.firmStrengths || "Senior PE-led delivery and rigorous QA/QC"}

TARGET SECTION ROLE: ${sectionRole}
TONE & LENGTH: ${tone} \u2014 ${toneGuidance}

ENGINEER BRAIN DUMP / SHORTHAND NOTES:
${brainDump || "(No new notes \u2014 refine existing draft below)"}

${existingText ? `CURRENT DRAFT TO REFINE:
${existingText}
` : ""}
OUTPUT FORMAT RULES (CRITICAL):
1. Return ONLY clean semantic HTML using ONLY these tags: <h2>, <h3>, <p>, <strong>, <em>, <ul>, <ol>, <li>.
2. NEVER output Markdown syntax (no #, ##, **, *, or code fences).
3. Do not include <html>, <body>, <style>, or inline style attributes.
4. Preserve every specific project, tool, metric, or location mentioned in the engineer's notes without inventing fake statistics.`;
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt
    });
    const generated = cleanHtmlResponse(response.text || "");
    if (!generated) {
      return res.status(502).json({
        error: "Gemini returned an empty response. Please try again."
      });
    }
    res.json({ html: generated });
  } catch (error) {
    let message = error instanceof Error ? error.message : "Failed to generate proposal prose";
    let statusCode = 500;
    try {
      const parsed = JSON.parse(message);
      if (parsed?.error?.message) {
        message = parsed.error.message;
      }
      if (typeof parsed?.error?.code === "number") {
        statusCode = parsed.error.code;
      }
    } catch {
    }
    console.error("AI Brain Dump error:", error);
    res.status(statusCode).json({ error: message });
  }
});
apiRouter.post("/client-insights", async (req, res) => {
  try {
    const { clientAgency, interactions = [], pursuits = [] } = req.body || {};
    if (!clientAgency || !Array.isArray(interactions) || interactions.length === 0) {
      return res.status(400).json({
        error: "At least one logged client interaction is required to generate insights."
      });
    }
    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured on the server. Add GEMINI_API_KEY in Secrets to enable AI Client Insights."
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
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            decisionDrivers: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            risksToAddress: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            nextMeetingTalkingPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            winThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: [
            "decisionDrivers",
            "risksToAddress",
            "nextMeetingTalkingPoints",
            "winThemes"
          ]
        }
      }
    });
    const parsed = JSON.parse(response.text || "{}");
    res.json({
      clientAgency,
      generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      decisionDrivers: Array.isArray(parsed.decisionDrivers) ? parsed.decisionDrivers : [],
      risksToAddress: Array.isArray(parsed.risksToAddress) ? parsed.risksToAddress : [],
      nextMeetingTalkingPoints: Array.isArray(parsed.nextMeetingTalkingPoints) ? parsed.nextMeetingTalkingPoints : [],
      winThemes: Array.isArray(parsed.winThemes) ? parsed.winThemes : []
    });
  } catch (error) {
    let message = error instanceof Error ? error.message : "Failed to synthesize client insights";
    let statusCode = 500;
    try {
      const parsed = JSON.parse(message);
      if (parsed?.error?.message) message = parsed.error.message;
      if (typeof parsed?.error?.code === "number") statusCode = parsed.error.code;
    } catch {
    }
    console.error("Client Insights error:", error);
    res.status(statusCode).json({ error: message });
  }
});
apiRouter.use((_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});
app.use("/api", apiRouter);
app.use("/pack/api", apiRouter);
if (process.env.NODE_ENV !== "production") {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== "true" }
  });
  app.use(vite.middlewares);
} else {
  const distDir = path.join(__dirname, "dist");
  const indexFile = path.join(distDir, "index.html");
  app.get("/pack", (req, res, next) => {
    if (!req.originalUrl.split("?")[0].endsWith("/")) {
      const qs = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : "";
      return res.redirect(301, `/pack/${qs}`);
    }
    return next();
  });
  app.use("/pack", express.static(distDir));
  app.use(express.static(distDir));
  app.get(["/pack", "/pack/*", "*"], (_req, res) => {
    res.sendFile(indexFile);
  });
}
app.listen(Number(PORT), "0.0.0.0", () => {
  console.log(`RFP Package Builder server running on port ${PORT}`);
});
