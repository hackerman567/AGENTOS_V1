import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, GenerateVideosOperation } from "@google/genai";
import { createProxyMiddleware } from "http-proxy-middleware";

dotenv.config();

const app = express();
const PORT = 3000;
const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000";

// We apply express.json() ONLY to the studio routes.
// If it is applied globally, it consumes the POST body stream, breaking the proxy middleware.
app.use("/api/v1/studio", express.json({ limit: "50mb" }));

// The FastAPI backend proxy is registered AFTER all studio routes below.

// Setup Gemini Helper
function getGeminiClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.warn("GEMINI_API_KEY environment variable is not defined.");
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DYNAMIC PORTAL / DIMENSION CREATOR API (GEMINI & VEO)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// 1. Google Search Grounding with gemini-3.5-flash
app.post("/api/v1/studio/search-grounded", async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: "Query is required" });

  const aiClient = getGeminiClient();
  if (!aiClient) {
    return res.json({
      text: "Google Search grounding analysis cannot run because the GEMINI_API_KEY is not defined. Please add it to your project Secrets."
    });
  }

  try {
    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Perform a search grounded research report on this parallel-universe themed query, providing accurate real-world references where possible: "${query}"`,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    res.json({ text: response.text });
  } catch (err: any) {
    console.error("Search Grounding API Error:", err);
    res.status(500).json({ error: err?.message || "Search grounding query failed" });
  }
});

// 2. High-Quality Image Generation with gemini-3-pro-image-preview
app.post("/api/v1/studio/generate-image", async (req, res) => {
  const { prompt, imageSize, aspectRatio } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt is required" });

  const aiClient = getGeminiClient();
  if (!aiClient) {
    return res.status(400).json({ error: "GEMINI_API_KEY is missing." });
  }

  try {
    // Model: gemini-3-pro-image-preview
    const response = await aiClient.models.generateContent({
      model: "gemini-3-pro-image-preview",
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || "1:1",
          imageSize: imageSize || "1K"
        }
      }
    });

    let imageUrl: string | null = null;
    if (response?.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData?.data) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!imageUrl) {
      throw new Error("No image part returned in model response");
    }

    res.json({ imageUrl });
  } catch (err: any) {
    console.error("Pro Image Generation Error:", err);
    res.status(500).json({ error: err?.message || "High quality image generation failed" });
  }
});

// 3. Create & Edit Images using gemini-3.1-flash-image-preview
app.post("/api/v1/studio/edit-image", async (req, res) => {
  const { prompt, base64Image, mimeType, aspectRatio } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt is required" });

  const aiClient = getGeminiClient();
  if (!aiClient) {
    return res.status(400).json({ error: "GEMINI_API_KEY is missing." });
  }

  try {
    const partsArray: any[] = [];
    
    // If we have an image payload (for image-to-image or editing)
    if (base64Image) {
      // Base64 must be clean, strip potential header
      const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, "");
      partsArray.push({
        inlineData: {
          data: cleanBase64,
          mimeType: mimeType || "image/png"
        }
      });
    }

    partsArray.push({ text: prompt });

    const response = await aiClient.models.generateContent({
      model: "gemini-3.1-flash-image-preview",
      contents: {
        parts: partsArray
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || "1:1"
        }
      }
    });

    let imageUrl: string | null = null;
    if (response?.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData?.data) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!imageUrl) {
      throw new Error("No image response returned by the creation model");
    }

    res.json({ imageUrl });
  } catch (err: any) {
    console.error("Image Creation/Edit Error:", err);
    res.status(500).json({ error: err?.message || "Image creation failed" });
  }
});

// 4. Veo Video Generation: Start operation (veo-3.1-fast-generate-preview)
app.post("/api/v1/studio/generate-video", async (req, res) => {
  const { prompt, startImage, mimeType, aspectRatio } = req.body;
  
  const aiClient = getGeminiClient();
  if (!aiClient) {
    return res.status(400).json({ error: "GEMINI_API_KEY is missing." });
  }

  try {
    const videoParams: any = {
      model: "veo-3.1-fast-generate-preview",
      config: {
        numberOfVideos: 1,
        resolution: "720p",
        aspectRatio: aspectRatio || "16:9" // "16:9" or "9:16"
      }
    };

    if (prompt) {
      videoParams.prompt = prompt;
    }

    if (startImage) {
      // clean base64 format
      const cleanBase64 = startImage.replace(/^data:image\/\w+;base64,/, "");
      videoParams.image = {
        imageBytes: cleanBase64,
        mimeType: mimeType || "image/png"
      };
    }

    const operation = await aiClient.models.generateVideos(videoParams);
    res.json({ operationName: operation.name });
  } catch (err: any) {
    console.error("Veo video generation operation start error:", err);
    res.status(500).json({ error: err?.message || "Veo session start failed" });
  }
});

// 5. Veo Video Generation: Poll status
app.post("/api/v1/studio/video-status", async (req, res) => {
  const { operationName } = req.body;
  if (!operationName) return res.status(400).json({ error: "operationName is required" });

  const aiClient = getGeminiClient();
  if (!aiClient) return res.status(400).json({ error: "GEMINI_API_KEY is missing." });

  try {
    const op = new GenerateVideosOperation();
    op.name = operationName;
    const updated = await aiClient.operations.getVideosOperation({ operation: op });
    
    res.json({ done: updated.done });
  } catch (err: any) {
    console.error("Veo video status check failed:", err);
    res.status(500).json({ error: err?.message || "Video status query failed" });
  }
});

// 6. Veo Video Generation: Download / Proxy streaming back
app.post("/api/v1/studio/video-download", async (req, res) => {
  const { operationName } = req.body;
  if (!operationName) return res.status(400).json({ error: "operationName is required" });

  const aiClient = getGeminiClient();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!aiClient || !apiKey) return res.status(400).json({ error: "GEMINI_API_KEY is missing." });

  try {
    const op = new GenerateVideosOperation();
    op.name = operationName;
    const updated = await aiClient.operations.getVideosOperation({ operation: op });
    
    if (!updated.done) {
      return res.status(400).json({ error: "Video processing is not yet complete." });
    }

    const uri = updated.response?.generatedVideos?.[0]?.video?.uri;
    if (!uri) {
      return res.status(404).json({ error: "Video uri not found in model response." });
    }

    // Server-Side download proxying
    const videoRes = await fetch(uri, {
      headers: { "x-goog-api-key": apiKey }
    });

    if (!videoRes.ok) {
      throw new Error(`Failed to download VEO output from raw cloud storage: ${videoRes.statusText}`);
    }

    res.setHeader("Content-Type", "video/mp4");
    
    // Pipe response
    if (videoRes.body) {
      const reader = videoRes.body.getReader();
      const stream = new ReadableStream({
        async start(controller) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
          controller.close();
        }
      });
      
      const encoder = new TextEncoder();
      const responseStream = async () => {
        const r = videoRes.body;
        if (r) {
          // In standard express we can write directly or convert
          const rNodeStream = (r as any).pipe ? r : ReadableStreamToNodeStream(r);
          rNodeStream.pipe(res);
        }
      };

      // Helper because fetch uses web ReadableStream but node needs node-stream or pipeable
      const arrBuffer = await videoRes.arrayBuffer();
      res.send(Buffer.from(arrBuffer));
    } else {
      res.status(500).send("No video content stream available");
    }

  } catch (err: any) {
    console.error("Veo video download stream proxy failed:", err);
    res.status(500).json({ error: err?.message || "Video compilation stream failed" });
  }
});

// Helper for Fetch stream conversion back to Express routing
function ReadableStreamToNodeStream(readableStream: any) {
  const next = require("stream").Readable.from(readableStream);
  return next;
}

// Mount Vite in development, serve build static files in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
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
    console.log(`[AgentOS] Full-Stack Server routing active at http://localhost:${PORT}`);
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// FASTAPI BACKEND PROXY — catches all /api/* not handled above
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const backendProxy = createProxyMiddleware({
  target: BACKEND_URL,
  changeOrigin: true,
  on: {
    error: (err: any, _req: any, res: any) => {
      console.error("[Proxy] FastAPI backend unreachable:", err.message);
      if (res && typeof res.status === "function") {
        res.status(502).json({ error: "Backend unreachable. Ensure `python main.py` is running in the backend/ directory." });
      }
    }
  }
});

// Conditionally apply proxy to preserve the exact /api/... path for FastAPI
app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return backendProxy(req, res, next);
  }
  next();
});

startServer();
