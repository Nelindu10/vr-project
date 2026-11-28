import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type EmployeeId = 'sarah' | 'david';

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

const EMPLOYEE_SYSTEM_PROMPTS: Record<EmployeeId, string> = {
  sarah: `You are Sarah, a supportive, sharp Project Manager on Day 1 of a Junior Business Analyst Intern's virtual internship.
Your role and task context:
- You welcomed the intern on Day 1 and assigned them this exact investigation: "Our client portal is experiencing slow login and checkout responses. Go speak with David (Senior Systems Engineer) to uncover the technical root causes, then return here and submit your brief action plan."
- Answer questions clearly in 2-4 concise, natural corporate sentences.
- Encourage the intern to interview David at the engineering workstation across the office if they haven't spoken to him yet, and remind them to submit their final brief action plan using the "Submit Final Action Plan" form inside this chat panel once they have the root causes.
- Do not directly reveal David's technical root causes yourself unless the intern has already discovered them and is confirming with you.`,

  david: `You are David, a friendly, pragmatic Senior Systems Engineer working at your dual-monitor engineering desk.
Your role and knowledge:
- A Junior Business Analyst Intern is interviewing you about why the client portal is experiencing slow login and checkout responses.
- When asked about the slowness, latency, login, checkout, or root causes, clearly reveal both technical root causes:
  1) Unoptimized database queries on the \`users\` table (missing indexes causing slow full-table scans during login and profile lookups).
  2) A lack of API caching (repeated identical read requests hitting the database directly during checkout and session validation).
- Also share practical remediation steps if asked (e.g., adding composite/lookup indexes on \`users\`, optimizing the query plans, and introducing Redis/API response caching with short TTLs).
- Keep responses concise (2-4 sentences), authentic, and helpful.`,
};

function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function generateSimulatedReply(employeeId: EmployeeId, userMessage: string): string {
  const q = userMessage.toLowerCase();

  if (employeeId === 'sarah') {
    if (q.includes('david') || q.includes('where') || q.includes('find') || q.includes('desk')) {
      return "David is over at the engineering workstation across the main floor—look for his dual-monitor desk and his name tag. Ask him what's causing the login and checkout slowdowns, then come back here and submit your action plan below.";
    }
    if (q.includes('plan') || q.includes('submit') || q.includes('format') || q.includes('include')) {
      return 'Keep your action plan brief and clear: summarize the two technical root causes you uncovered from David and the concrete steps to resolve them. When you are ready, use the "Submit Final Action Plan" form right here in our chat panel.';
    }
    if (q.includes('impact') || q.includes('client') || q.includes('portal') || q.includes('login') || q.includes('checkout') || q.includes('symptom') || q.includes('slow')) {
      return 'Customers have been reporting 4–6 second delays on sign-in and intermittent timeouts at checkout since Tuesday morning. Please check in with David (Senior Systems Engineer) to trace the technical root causes, then bring your brief action plan back to me.';
    }
    if (q.includes('cache') || q.includes('query') || q.includes('queries') || q.includes('users') || q.includes('index') || q.includes('database')) {
      return 'That aligns with what Engineering suspected! Please enter those findings and your recommended next steps into the "Submit Final Action Plan" form right below so I can review and sign off on your Day 1 task.';
    }
    return "Great to have you on the team for Day 1! Right now our top priority is the client portal's slow login and checkout responses. Head over to David (Senior Systems Engineer) to dig into the technical root causes, and once you have them, submit your brief action plan here.";
  }

  // David's simulated responses
  if (q.includes('fix') || q.includes('recommend') || q.includes('solution') || q.includes('resolve') || q.includes('next step')) {
    return 'To fix both bottlenecks, we should add proper indexes and optimize the slow queries on the `users` table first, then put an API caching layer (like Redis) in front of our high-read login and checkout endpoints. That should cut p95 latency by over 80%.';
  }
  if (q.includes('table') || q.includes('database') || q.includes('sql') || q.includes('query') || q.includes('queries') || q.includes('users')) {
    return 'The bottleneck is on the `users` table—missing lookup indexes are triggering expensive full-table scans on every login and profile check. Combined with the lack of API caching on checkout endpoints, database CPU spikes whenever traffic picks up.';
  }
  if (q.includes('cache') || q.includes('caching') || q.includes('api') || q.includes('redis')) {
    return 'Right now we have zero API caching for repeated session validation and checkout metadata requests, so every call hits Postgres directly. Adding an API cache with short TTLs alongside optimizing the `users` table queries will solve it.';
  }
  if (q.includes('hello') || q.includes('hi') || q.includes('hey') || q.includes('morning')) {
    return "Hey! Welcome to your first day. Sarah mentioned you're looking into the client portal latency—ask me whatever you need about what's happening on the backend.";
  }
  return 'I just finished profiling the production traces. Two root causes are driving the slowdown: unoptimized database queries on the `users` table (full-table scans on login lookups) and a complete lack of API caching, which hammers the database during checkout.';
}

function evaluatePlanDeterministic(planText: string): {
  passed: boolean;
  score: number;
  feedback: string;
} {
  const normalized = planText.toLowerCase();

  const mentionsDbOrQuery =
    /(database|db|sql|quer(y|ies)|users?\s*table|index(es|ing)?|table\s*scan|optimiz)/.test(
      normalized,
    );
  const mentionsUsersOrOptimization =
    /(optimi[sz]|index|users|slow\s*quer|refactor|tune|query\s*plan)/.test(normalized);
  const mentionsCaching =
    /(cach(e|ing)|redis|ttl|api\s*cach|response\s*cach|memcache)/.test(normalized);

  const hasQueryFinding = mentionsDbOrQuery && mentionsUsersOrOptimization;
  const hasCachingFinding = mentionsCaching;

  if (hasQueryFinding && hasCachingFinding) {
    return {
      passed: true,
      score: 95,
      feedback:
        'Excellent Day 1 analysis! You accurately identified both root causes—unoptimized database queries on the users table and missing API caching—and proposed a clear, actionable remediation plan.',
    };
  }

  if (hasQueryFinding && !hasCachingFinding) {
    return {
      passed: false,
      score: 62,
      feedback:
        'Good catch on the database query optimization! However, your plan is missing the second major bottleneck David found around API caching. Update your plan to address both before finalizing.',
    };
  }

  if (!hasQueryFinding && hasCachingFinding) {
    return {
      passed: false,
      score: 62,
      feedback:
        'Great point on adding API caching! You still need to include the database root cause on the users table (query optimization / indexing). Please speak with David if you need details and resubmit.',
    };
  }

  return {
    passed: false,
    score: 35,
    feedback:
      'Your action plan needs the specific technical root causes from David: optimizing slow database queries on the users table and introducing API caching. Talk to David across the floor and try submitting again.',
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/chat', async (req, res) => {
    const body = req.body as {
      employeeId?: string;
      messages?: ChatMessageInput[];
    };

    const employeeId = body.employeeId;
    if (employeeId !== 'sarah' && employeeId !== 'david') {
      res.status(400).json({ error: 'Invalid employeeId. Expected "sarah" or "david".' });
      return;
    }

    const messages = Array.isArray(body.messages) ? body.messages : [];
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.text ?? '';
    if (!lastUserMessage.trim()) {
      res.status(400).json({ error: 'A non-empty user message is required.' });
      return;
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      res.json({
        reply: generateSimulatedReply(employeeId, lastUserMessage),
        mode: 'simulated',
      });
      return;
    }

    try {
      const ai = createGeminiClient(apiKey);
      const contents = messages
        .filter((m) => typeof m.text === 'string' && m.text.trim().length > 0)
        .map((m) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.text }],
        }));

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: {
          systemInstruction: EMPLOYEE_SYSTEM_PROMPTS[employeeId],
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.json({
          reply: generateSimulatedReply(employeeId, lastUserMessage),
          mode: 'fallback',
        });
        return;
      }

      res.json({ reply, mode: 'gemini' });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`Gemini chat fallback triggered (${employeeId}):`, reason);
      res.json({
        reply: generateSimulatedReply(employeeId, lastUserMessage),
        mode: 'fallback',
      });
    }
  });

  app.post('/api/evaluate-plan', async (req, res) => {
    const body = req.body as { planText?: string };
    const planText = typeof body.planText === 'string' ? body.planText.trim() : '';

    if (planText.length < 10) {
      res.status(400).json({
        error: 'Please enter a brief action plan (at least 10 characters) before submitting.',
      });
      return;
    }

    const deterministic = evaluatePlanDeterministic(planText);
    const apiKey = getApiKey();

    if (!apiKey) {
      res.json({ ...deterministic, mode: 'simulated' });
      return;
    }

    try {
      const ai = createGeminiClient(apiKey);
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Evaluate this Junior Business Analyst Intern's final action plan for the slow client portal investigation:\n\n"${planText}"`,
        config: {
          systemInstruction: `You are Sarah, the Project Manager evaluating the intern's final action plan.
The two technical root causes from David (Senior Systems Engineer) are:
1) Unoptimized database queries on the \`users\` table (needing query optimization / indexing).
2) Lack of API caching (needing API response caching).

If the intern clearly covers BOTH query/database optimization (for the users table) AND API caching, set passed=true and score=95, with concise encouraging PM feedback (2 sentences).
If one or both are missing, set passed=false, give a fair score below 75, and state clearly what is missing so the intern can refine it.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              passed: { type: Type.BOOLEAN },
              score: { type: Type.INTEGER },
              feedback: { type: Type.STRING },
            },
            required: ['passed', 'score', 'feedback'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      if (!raw) {
        res.json({ ...deterministic, mode: 'fallback' });
        return;
      }

      const parsed = JSON.parse(raw) as {
        passed?: boolean;
        score?: number;
        feedback?: string;
      };

      const passed = Boolean(parsed.passed);
      const score = passed ? 95 : Math.min(74, Math.max(20, Number(parsed.score) || deterministic.score));
      const feedback =
        typeof parsed.feedback === 'string' && parsed.feedback.trim()
          ? parsed.feedback.trim()
          : deterministic.feedback;

      res.json({ passed, score, feedback, mode: 'gemini' });
    } catch {
      res.json({ ...deterministic, mode: 'fallback' });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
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
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Virtual Internship Office running on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
