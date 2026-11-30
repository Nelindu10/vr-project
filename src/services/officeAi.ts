import type { EmployeeId, InternshipDay } from '../types/office';

export interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface ChatReplyResult {
  reply: string;
  mode: 'gemini' | 'fallback';
}

export interface EvaluationResult {
  passed: boolean;
  score: number;
  feedback: string;
  mode: 'gemini' | 'fallback';
}

async function safeParseJsonResponse<T>(res: Response): Promise<T | null> {
  if (!res.ok) {
    return null;
  }
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function generateSimulatedReply(employeeId: EmployeeId, userMessage: string): string {
  const q = userMessage.toLowerCase();

  if (employeeId === 'sarah') {
    if (q.includes('david') || q.includes('where') || q.includes('find') || q.includes('desk')) {
      return "David is over at the engineering workstation across the main floor—look for his dual-monitor desk and his name tag. Ask him what's causing the login and checkout slowdowns, then come back here and submit your action plan below.";
    }
    if (
      q.includes('plan') ||
      q.includes('submit') ||
      q.includes('format') ||
      q.includes('include') ||
      q.includes('cover')
    ) {
      return 'Keep your action plan brief and clear: summarize the two technical root causes you uncovered from David and the concrete steps to resolve them. When you are ready, use the "Submit Final Action Plan" form right here in our chat panel.';
    }
    if (
      q.includes('impact') ||
      q.includes('client') ||
      q.includes('portal') ||
      q.includes('login') ||
      q.includes('checkout') ||
      q.includes('symptom') ||
      q.includes('slow')
    ) {
      return 'Customers have been reporting 4–6 second delays on sign-in and intermittent timeouts at checkout since Tuesday morning. Please check in with David (Senior Systems Engineer) to trace the technical root causes, then bring your brief action plan back to me.';
    }
    if (
      q.includes('cache') ||
      q.includes('query') ||
      q.includes('queries') ||
      q.includes('users') ||
      q.includes('index') ||
      q.includes('database')
    ) {
      return 'That aligns with what Engineering suspected! Please enter those findings and your recommended next steps into the "Submit Final Action Plan" form right below so I can review and sign off on your Day 1 task.';
    }
    return "Great to have you on the team for Day 1! Right now our top priority is the client portal's slow login and checkout responses. Head over to David (Senior Systems Engineer) to dig into the technical root causes, and once you have them, submit your brief action plan here.";
  }

  if (employeeId === 'chloe') {
    if (
      q.includes('story') ||
      q.includes('stories') ||
      q.includes('backlog') ||
      q.includes('ticket') ||
      q.includes('list') ||
      q.includes('top')
    ) {
      return 'We have three main candidate stories: US-101 (Fast Login via users table indexing, 8 pts) and US-102 (Checkout & Session Redis Caching, 8 pts) are P0 Must-Haves, while US-103 (Profile Dark Themes & CSV Export Redesign, 13 pts) is lower-urgency P1 scope we can defer to protect sprint capacity.';
    }
    if (
      q.includes('p0') ||
      q.includes('p1') ||
      q.includes('priorit') ||
      q.includes('scope') ||
      q.includes('defer') ||
      q.includes('capacity')
    ) {
      return 'To protect our 42-point sprint capacity, let’s commit US-101 (Login indexing) and US-102 (Checkout API caching) as P0 Must-Haves right at the top of the backlog, and defer US-103 (Profile Themes / UI polish) to P1 next sprint until portal latency drops.';
    }
    if (
      q.includes('accept') ||
      q.includes('criteria') ||
      q.includes('metric') ||
      q.includes('test') ||
      q.includes('submit') ||
      q.includes('summary')
    ) {
      return 'For clear acceptance criteria: US-101 needs login p95 latency under 300ms on load tests, and US-102 needs at least an 85% Redis cache hit rate with zero checkout timeouts. Put your P0 vs P1 priorities and those criteria into the "Submit Sprint Backlog Summary" form below!';
    }
    return "Great to have you back on Day 2! Today we're turning yesterday's latency findings into a focused Q4 Sprint Backlog—ask me about our candidate user stories (US-101, US-102, US-103), P0 prioritization, or acceptance criteria, then submit your Sprint Backlog summary below.";
  }

  if (
    q.includes('fix') ||
    q.includes('recommend') ||
    q.includes('solution') ||
    q.includes('resolve') ||
    q.includes('next step')
  ) {
    return 'To fix both bottlenecks, we should add proper indexes and optimize the slow queries on the users table first, then put an API caching layer (like Redis) in front of our high-read login and checkout endpoints. That should cut p95 latency by over 80%.';
  }
  if (
    q.includes('table') ||
    q.includes('database') ||
    q.includes('sql') ||
    q.includes('query') ||
    q.includes('queries') ||
    q.includes('users')
  ) {
    return 'The bottleneck is on the users table—missing lookup indexes are triggering expensive full-table scans on every login and profile check. Combined with the lack of API caching on checkout endpoints, database CPU spikes whenever traffic picks up.';
  }
  if (q.includes('cache') || q.includes('caching') || q.includes('api') || q.includes('redis')) {
    return 'Right now we have zero API caching for repeated session validation and checkout metadata requests, so every call hits Postgres directly. Adding an API cache with short TTLs alongside optimizing the users table queries will solve it.';
  }
  if (q.includes('hello') || q.includes('hi') || q.includes('hey') || q.includes('morning')) {
    return "Hey! Welcome to your first day. Sarah mentioned you're looking into the client portal latency—ask me whatever you need about what's happening on the backend.";
  }
  return 'I just finished profiling the production traces. Two root causes are driving the slowdown: unoptimized database queries on the users table (full-table scans on login lookups) and a complete lack of API caching, which hammers the database during checkout.';
}

export function evaluatePlanDeterministic(planText: string): Omit<EvaluationResult, 'mode'> {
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

export function evaluateSprintBacklogDeterministic(
  planText: string,
): Omit<EvaluationResult, 'mode'> {
  const normalized = planText.toLowerCase();

  const mentionsPrioritizationAndStories =
    /(p0|p1|p2|must[\s-]?have|priorit|defer|us-101|us-102|us-103|story|stories|backlog|scope)/.test(
      normalized,
    );
  const mentionsLatencyStoriesOrCriteria =
    /(login|checkout|cach|index|users|accept|criteria|300\s*ms|latency|p95|timeout|hit\s*rate|capacity|point)/.test(
      normalized,
    );

  if (mentionsPrioritizationAndStories && mentionsLatencyStoriesOrCriteria) {
    return {
      passed: true,
      score: 96,
      feedback:
        'Strong Day 2 product prioritization! You prioritized the P0 portal latency and caching user stories cleanly, scoped out lower-urgency work, and included clear acceptance criteria.',
    };
  }

  if (mentionsPrioritizationAndStories || mentionsLatencyStoriesOrCriteria) {
    return {
      passed: false,
      score: 64,
      feedback:
        'Good start on the Sprint Backlog! Make sure you clearly specify both your P0 vs deferred P1 user stories (US-101/US-102 vs US-103) and measurable acceptance criteria (such as login < 300ms or cache hit rate).',
    };
  }

  return {
    passed: false,
    score: 38,
    feedback:
      'Your Sprint Backlog summary needs clear prioritization (P0 login & checkout fixes vs deferred P1 scope) along with acceptance criteria. Ask Chloe about the candidate user stories and resubmit.',
  };
}

export async function requestEmployeeChatReply(
  employeeId: EmployeeId,
  messages: ChatHistoryItem[],
): Promise<ChatReplyResult> {
  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.text ?? '';

  // Call server-side Gemini API endpoint with safe status and content-type validation
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId, messages }),
    });
    const data = await safeParseJsonResponse<{ reply?: string; mode?: string }>(res);
    const reply = data?.reply?.trim();
    if (reply) {
      return {
        reply,
        mode: data?.mode === 'gemini' ? 'gemini' : 'fallback',
      };
    }
  } catch {
    // Offline or static environment fallback
  }

  return {
    reply: generateSimulatedReply(employeeId, lastUserMessage),
    mode: 'fallback',
  };
}

export async function evaluateInternSubmission(
  planText: string,
  day: InternshipDay,
): Promise<EvaluationResult> {
  const trimmed = planText.trim();
  const deterministic =
    day === 2
      ? evaluateSprintBacklogDeterministic(trimmed)
      : evaluatePlanDeterministic(trimmed);

  // Call server-side Gemini evaluation endpoint with safe status and content-type validation
  try {
    const res = await fetch('/api/evaluate-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planText: trimmed, day }),
    });
    const data = await safeParseJsonResponse<{
      passed?: boolean;
      score?: number;
      feedback?: string;
      mode?: string;
    }>(res);

    if (data && typeof data.passed === 'boolean') {
      const defaultPassScore = day === 2 ? 96 : 95;
      return {
        passed: data.passed,
        score: data.score ?? (data.passed ? defaultPassScore : deterministic.score),
        feedback: data.feedback?.trim() || deterministic.feedback,
        mode: data.mode === 'gemini' ? 'gemini' : 'fallback',
      };
    }
  } catch {
    // Offline or static environment fallback
  }

  return {
    ...deterministic,
    mode: 'fallback',
  };
}
