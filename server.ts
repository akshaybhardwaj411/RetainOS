import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

const GEMINI_MODEL = "gemini-4-hydrogen";

// Lazy initialize Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Simple in-memory response cache to reduce redundant API calls
const responseCache = new Map<string, { data: unknown; expiresAt: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000;

function getCached(key: string): unknown | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key: string, data: unknown): void {
  if (responseCache.size > 200) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
  responseCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function parseGeminiError(err: unknown): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = (err as { status?: number })?.status;

  if (statusMatch === 429 || raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      code: "RESOURCE_EXHAUSTED",
      message:
        "Gemini API rate or daily quota limit exceeded. Wait a moment or update your API key in Settings > Secrets.",
    };
  }
  if (
    statusMatch === 403 ||
    statusMatch === 401 ||
    raw.includes("PERMISSION_DENIED") ||
    raw.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      code: "API_KEY_INVALID",
      message: "Gemini API key is invalid or unauthorized. Please check Settings > Secrets.",
    };
  }
  if (statusMatch === 404 || raw.includes("NOT_FOUND")) {
    return {
      status: 404,
      code: "NOT_FOUND",
      message: "Requested Gemini model was not found.",
    };
  }

  return {
    status: 502,
    code: "GEMINI_UPSTREAM_ERROR",
    message: "Unable to generate AI response right now. Please try again shortly.",
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const parsed = parseGeminiError(err);
      // Do not retry quota/auth/404 errors
      if (parsed.status === 429 || parsed.status === 403 || parsed.status === 404) {
        throw err;
      }
      if (attempt < maxRetries) {
        const delayMs = 400 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// AI Generated Retention Email
app.post("/api/ai/generate-email", async (req, res) => {
  const { customerName, company, churnProbability, riskReasons, value, style, actionType } = req.body ?? {};
  const client = getGeminiClient();

  if (!client) {
    return res.status(503).json({
      error: "MISSING_API_KEY",
      message: "Gemini API key is not configured. Please check Settings > Secrets.",
    });
  }

  const cacheKey = JSON.stringify({
    route: "generate-email",
    customerName,
    company,
    churnProbability,
    riskReasons,
    style,
    actionType,
  });
  const cached = getCached(cacheKey);
  if (cached) {
    return res.json(cached);
  }

  try {
    const prompt = `You are a Customer Success Lead writing a concise, professional customer retention outreach message to an at-risk client.
Client: ${customerName || "Customer"} at ${company || "their organization"}
Current Churn Risk: ${churnProbability ?? 50}%
Account Value: ${value || "Annual Plan"}
Intervention Playbook: ${actionType || "personal-outreach"}
Key Risk Factors:
${(Array.isArray(riskReasons) ? riskReasons : []).map((r: string) => `- ${r}`).join("\n")}
Tone: ${style || "empathetic"}

Requirements:
1. Write a clear, natural subject line.
2. Address the client warmly and reference their observed usage or support challenges constructively.
3. Propose a concrete next step (such as a 15-minute workflow review or executive sync).
4. Suggest a concise follow-up step and optional retention offer.`;

    const response = await generateWithRetry(() =>
      client.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING },
              suggestedFollowUp: { type: Type.STRING },
              recommendedOffer: { type: Type.STRING },
            },
            required: ["subject", "body"],
          },
        },
      })
    );

    const text = (response.text ?? "").trim();
    if (!text) {
      return res.status(502).json({
        error: "EMPTY_RESPONSE",
        message: "Gemini returned an empty response.",
      });
    }

    const parsed = JSON.parse(text);
    setCached(cacheKey, parsed);
    return res.json(parsed);
  } catch (err) {
    const mapped = parseGeminiError(err);
    return res.status(mapped.status).json({
      error: mapped.code,
      message: mapped.message,
    });
  }
});

// AI Explain Risk
app.post("/api/ai/explain-risk", async (req, res) => {
  const { customerName, company, churnProbability, metrics, riskReasons, mlContributions } = req.body ?? {};
  const client = getGeminiClient();

  if (!client) {
    return res.status(503).json({
      error: "MISSING_API_KEY",
      message: "Gemini API key is not configured. Please check Settings > Secrets.",
    });
  }

  const cacheKey = JSON.stringify({
    route: "explain-risk",
    customerName,
    company,
    churnProbability,
    metrics,
    riskReasons,
    mlContributions,
  });
  const cached = getCached(cacheKey);
  if (cached) {
    return res.json(cached);
  }

  try {
    const prompt = `Analyze churn risk for customer "${customerName || "Account"}" (${company || "Organization"}).
Predicted Churn Probability: ${churnProbability ?? "N/A"}%
Telemetry Metrics: ${JSON.stringify(metrics ?? {})}
ML Model Feature Contributions: ${JSON.stringify(mlContributions ?? [])}
Observed Signals: ${JSON.stringify(riskReasons ?? [])}

Provide:
1. summary: A crisp 2-3 sentence root-cause explanation grounded in the telemetry and ML feature weights.
2. keyDrivers: 3 concrete, actionable risk drivers.
3. recommendedIntervention: Specific retention playbook and first step for the Customer Success Manager.
4. confidenceNote: 1 short sentence noting signal strength.`;

    const response = await generateWithRetry(() =>
      client.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              keyDrivers: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedIntervention: { type: Type.STRING },
              confidenceNote: { type: Type.STRING },
            },
            required: ["summary", "keyDrivers", "recommendedIntervention"],
          },
        },
      })
    );

    const text = (response.text ?? "").trim();
    if (!text) {
      return res.status(502).json({
        error: "EMPTY_RESPONSE",
        message: "Gemini returned an empty response.",
      });
    }

    const parsed = JSON.parse(text);
    setCached(cacheKey, parsed);
    return res.json(parsed);
  } catch (err) {
    const mapped = parseGeminiError(err);
    return res.status(mapped.status).json({
      error: mapped.code,
      message: mapped.message,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`RetainAI server running on port ${PORT}`);
  });
}

startServer();
