import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import cors from "cors";
import multer from "multer";
import Stripe from "stripe";
import { MercadoPagoConfig, Preference } from 'mercadopago';
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Mercado Pago (Lazy)
let mpClient: MercadoPagoConfig | null = null;
const getMP = () => {
    if (!mpClient) {
        const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
        if (!token) {
            console.warn("MERCADOPAGO_ACCESS_TOKEN não configurada. Pagamentos falharão.");
        }
        mpClient = new MercadoPagoConfig({ accessToken: token || "" });
    }
    return mpClient;
};

// Initialize Stripe (Lazy)
let stripe: Stripe | null = null;
const getStripe = () => {
  if (!stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      console.warn("STRIPE_SECRET_KEY não configurada. Pagamentos falharão.");
    }
    stripe = new Stripe(key || "", {
      apiVersion: "2025-01-27.acacia" as any,
    });
  }
  return stripe;
};

// Ensure music directory exists
const musicPath = path.join(process.cwd(), "music");
if (!fs.existsSync(musicPath)) {
  fs.mkdirSync(musicPath, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, musicPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + "-" + file.originalname);
  },
});
const upload = multer({ storage });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Mercado Pago Preference creation
  app.post("/api/create-preference", async (req: express.Request, res: express.Response) => {
    try {
        if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
            return res.status(500).json({ error: "MERCADOPAGO_ACCESS_TOKEN não configurado no servidor." });
        }

        const { capsuleId, planId, title, price, userEmail } = req.body;

        const preference = new Preference(getMP());
        const response = await preference.create({
            body: {
                items: [
                    {
                        id: capsuleId,
                        title: title || "Ativação de Cápsula Jessy",
                        quantity: 1,
                        unit_price: Number(price) || 19.90,
                        currency_id: 'BRL'
                    }
                ],
                payer: {
                    email: userEmail
                },
                back_urls: {
                    success: `${req.headers.origin}/dashboard?payment=success&id=${capsuleId}&plan=${planId}`,
                    failure: `${req.headers.origin}/dashboard?payment=cancel`,
                    pending: `${req.headers.origin}/dashboard?payment=pending`
                },
                auto_return: "approved",
                metadata: {
                    capsule_id: capsuleId,
                    plan_id: planId,
                    user_email: userEmail
                },
                external_reference: capsuleId
            }
        });

        res.json({ id: response.id, url: response.init_point });
    } catch (error: any) {
        console.error("Erro ao criar preferência Mercado Pago:", error);
        res.status(500).json({ error: "Erro ao processar pagamento", details: error.message });
    }
  });

  // Stripe Checkout Session creation
  app.post("/api/create-checkout-session", async (req: express.Request, res: express.Response) => {
    try {
      if (!process.env.STRIPE_SECRET_KEY) {
        return res.status(500).json({ error: "STRIPE_SECRET_KEY não configurado no servidor." });
      }

      const { capsuleId, title, price, userEmail } = req.body;
      
      const session = await getStripe().checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "brl",
              product_data: {
                name: title || "Ativação de Cápsula Jessy",
              },
              unit_amount: Math.round(Number(price) * 100) || 1990, // Convert to cents
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        customer_email: userEmail,
        success_url: `${req.headers.origin}/dashboard?payment=success&id=${capsuleId}`,
        cancel_url: `${req.headers.origin}/dashboard?payment=cancel`,
        metadata: {
          capsule_id: capsuleId,
          user_email: userEmail,
        },
      });

      res.json({ id: session.id, url: session.url });
    } catch (error: any) {
      console.error("Erro ao criar sessão Stripe:", error);
      res.status(500).json({ error: "Erro ao processar pagamento", details: error.message });
    }
  });

  // Stripe Webhook (Optional but recommended for production)
  app.post("/api/webhook/stripe", express.raw({ type: "application/json" }), (req, res) => {
    const sig = req.headers["stripe-signature"];
    // Here you would verify the webhook signature with stripe.webhooks.constructEvent
    console.log("Recebida notificação Stripe Webhook");
    res.json({ received: true });
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Server is running" });
  });

  // Logging middleware
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  // Serve static music files
  app.use("/music", express.static(musicPath));

  // API Route: Upload any media file (music, photo, video)
  app.post("/api/upload-media", (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err) {
        console.error("Multer error:", err);
        return res.status(500).json({ error: "Multer upload failed", details: err.message });
      }
      next();
    });
  }, (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      const fileUrl = `/music/${encodeURIComponent(req.file.filename)}`;
      console.log("File uploaded successfully:", fileUrl);
      res.json({ 
        success: true, 
        url: fileUrl, 
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype
      });
    } catch (error) {
      console.error("Upload route error:", error);
      res.status(500).json({ error: "Failed to upload media" });
    }
  });

  // API Route: List internal music files
  app.get("/api/internal-music", (req, res) => {
    try {
      if (!fs.existsSync(musicPath)) {
        return res.json([]);
      }
      const files = fs.readdirSync(musicPath);
      const musicFiles = files
        .filter(file => {
          const lower = file.toLowerCase();
          return lower.endsWith(".mp3") || lower.endsWith(".wav") || lower.endsWith(".m4a");
        })
        .map(file => ({
          title: file.replace(/\.[^/.]+$/, ""),
          url: `/music/${encodeURIComponent(file)}`
        }));
      res.json(musicFiles);
    } catch (error) {
      console.error("Error reading music directory:", error);
      res.status(500).json({ error: "Failed to list music files" });
    }
  });

  // Global error handler to prevent HTML responses
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Global server error:", err);
    res.status(500).json({ 
      error: "Internal Server Error", 
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
