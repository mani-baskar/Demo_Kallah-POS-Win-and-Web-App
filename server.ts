import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Server-side customer retention analysis endpoint using Gemini high thinking
  app.post('/api/customers/insights', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'Gemini API key is not configured in Settings > Secrets. Add a key to generate retention briefs.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const snapshot = req.body ?? {};
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this single-branch retail bakery POS customer snapshot and produce a concise, actionable branch manager retention brief:\n${JSON.stringify(
          snapshot,
        )}`,
        config: {
          systemInstruction:
            'You are a senior retail POS operations advisor for an Indian bakery & café branch. Keep every sentence crisp, concrete, and grounded strictly in the provided customer metrics, open complaints, and feedback. Never invent customer names or numbers.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: {
                type: Type.STRING,
                description: '2-3 sentence summary of current customer health and repeat behavior.',
              },
              priorityActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concrete next actions for the branch supervisor today.',
              },
              riskWatch: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-3 specific service, credit, or churn risks observed in the data.',
              },
            },
            required: ['executiveSummary', 'priorityActions', 'riskWatch'],
          },
        },
      });

      const text = (response.text ?? '').trim();
      const parsed = JSON.parse(text);
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate branch retention brief.';
      res.status(500).json({ error: message });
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
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kallah POS Customer Workspace running on http://localhost:${PORT}`);
  });
}

startServer();
