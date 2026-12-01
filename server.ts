import express from "express";
import path from "path";
import dns from "node:dns";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

// Prefer IPv4 to avoid IPv6 network connectivity issues on Render.
dns.setDefaultResultOrder("ipv4first");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "10mb" }));

// ==========================================
// DATABASE CONNECTION - SUPABASE POSTGRESQL
// ==========================================

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })
  : null;

let databaseReady = false;

async function initializeDatabase() {
  if (!pool) {
    console.warn("DATABASE_URL not configured.");
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  databaseReady = true;
  console.log("Supabase PostgreSQL connected.");
}

// ==========================================
// GEMINI AI
// ==========================================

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

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", async (_req, res) => {
  let database = "disconnected";

  if (pool) {
    try {
      await pool.query("SELECT 1");
      database = "connected";
    } catch (error) {
      console.error("Database health check failed:", error);
      database = "error";
    }
  }

  res.json({
    status: "ok",
    database,
    databaseInitialized: databaseReady,
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// DATABASE MIDDLEWARE
// ==========================================

function requireDatabase(
  _req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (!pool || !databaseReady) {
    return res.status(503).json({
      success: false,
      message: "Database is not available.",
    });
  }

  next();
}

// ==========================================
// CUSTOMER APIs
// ==========================================

// GET ALL CUSTOMERS
app.get("/api/customers", requireDatabase, async (_req, res) => {
  try {
    const result = await pool!.query(
      "SELECT data FROM customers ORDER BY created_at DESC"
    );

    res.json({
      success: true,
      count: result.rowCount,
      customers: result.rows.map((row) => row.data),
    });
  } catch (error) {
    console.error("Get customers error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve customers.",
    });
  }
});

// GET CUSTOMER BY ID
app.get("/api/customers/:id", requireDatabase, async (req, res) => {
  try {
    const result = await pool!.query(
      "SELECT data FROM customers WHERE id = $1",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    res.json({
      success: true,
      customer: result.rows[0].data,
    });
  } catch (error) {
    console.error("Get customer error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve customer.",
    });
  }
});

// CREATE CUSTOMER
app.post("/api/customers", requireDatabase, async (req, res) => {
  try {
    const customer = req.body.customer || req.body;

    if (
      !customer ||
      typeof customer.id !== "string" ||
      !customer.id.trim() ||
      typeof customer.name !== "string" ||
      !customer.name.trim() ||
      typeof customer.company !== "string" ||
      !customer.company.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid customer ID, name and company are required.",
      });
    }

    const result = await pool!.query(
      `INSERT INTO customers (id, data)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (id) DO NOTHING
       RETURNING data`,
      [customer.id, JSON.stringify(customer)]
    );

    if (result.rowCount === 0) {
      return res.status(409).json({
        success: false,
        message: "Customer with this ID already exists.",
      });
    }

    res.status(201).json({
      success: true,
      message: "Customer created successfully.",
      customer: result.rows[0].data,
    });
  } catch (error) {
    console.error("Create customer error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create customer.",
    });
  }
});

// UPDATE CUSTOMER
app.put("/api/customers/:id", requireDatabase, async (req, res) => {
  try {
    const customer = req.body.customer || req.body;

    if (
      !customer ||
      typeof customer !== "object" ||
      Array.isArray(customer) ||
      customer.id !== req.params.id ||
      typeof customer.name !== "string" ||
      !customer.name.trim() ||
      typeof customer.company !== "string" ||
      !customer.company.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid customer data with matching ID is required.",
      });
    }

    const result = await pool!.query(
      `UPDATE customers
       SET data = $2::jsonb, updated_at = NOW()
       WHERE id = $1
       RETURNING data`,
      [req.params.id, JSON.stringify(customer)]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    res.json({
      success: true,
      message: "Customer updated successfully.",
      customer: result.rows[0].data,
    });
  } catch (error) {
    console.error("Update customer error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update customer.",
    });
  }
});

// DELETE CUSTOMER
app.delete("/api/customers/:id", requireDatabase, async (req, res) => {
  try {
    const result = await pool!.query(
      "DELETE FROM customers WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    res.json({
      success: true,
      message: "Customer deleted successfully.",
    });
  } catch (error) {
    console.error("Delete customer error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete customer.",
    });
  }
});

// ==========================================
// AI GENERATED RETENTION EMAIL
// ==========================================

app.post("/api/ai/generate-email", async (req, res) => {
  const {
    customerName,
    company,
    churnProbability,
    riskReasons,
    value,
    style,
  } = req.body;

  const client = getGeminiClient();

  if (client) {
    try {
      const prompt = `You are a high-level Customer Success Executive at an enterprise SaaS platform.
Write a concise, empathetic and professional customer retention email.

Client: ${customerName} at ${company}
Current Churn Risk: ${churnProbability}%
Account Value: ${value}
Key Risk Factors:
${(riskReasons || []).map((r: string) => `- ${r}`).join("\n")}

Tone: ${style || "Empathetic, solution-oriented and professional"}

Return valid JSON with keys:
{
  "subject": "...",
  "body": "...",
  "suggestedFollowUp": "...",
  "recommendedOffer": "..."
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      if (response.text) {
        return res.json(JSON.parse(response.text));
      }
    } catch (error) {
      console.warn("Gemini email generation failed:", error);
    }
  }

  return res.status(503).json({
    success: false,
    message: "AI email generation is unavailable. Check Gemini API configuration.",
  });
});

// ==========================================
// AI EXPLAIN RISK
// ==========================================

app.post("/api/ai/explain-risk", async (req, res) => {
  const { customerName, metrics, riskReasons } = req.body;

  const client = getGeminiClient();

  if (client) {
    try {
      const prompt = `Analyze why customer "${customerName}" is at churn risk.

Metrics: ${JSON.stringify(metrics)}
Observed signals: ${JSON.stringify(riskReasons)}

Provide a 2-3 sentence root-cause synthesis and 3 concrete risk drivers.

Return JSON:
{
  "summary": "...",
  "keyDrivers": ["driver 1", "driver 2", "driver 3"],
  "recommendedIntervention": "..."
}`;

      const response = await client.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      if (response.text) {
        return res.json(JSON.parse(response.text));
      }
    } catch (error) {
      console.warn("Gemini risk analysis failed:", error);
    }
  }

  return res.status(503).json({
    success: false,
    message: "AI risk analysis is unavailable. Check Gemini API configuration.",
  });
});

// ==========================================
// SERVER STARTUP
// ==========================================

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

  if (pool) {
    try {
      await initializeDatabase();
    } catch (error) {
      databaseReady = false;
      console.error("Database initialization failed:", error);
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`RetainOS running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
