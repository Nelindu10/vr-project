import { useCallback, useState } from 'react';
import { OfficeScene } from './components/three/OfficeScene';
import { ChatDrawer } from './components/ui/ChatDrawer';
import { OfficeHUD } from './components/ui/OfficeHUD';
import { EMPLOYEES } from './data/employees';
import type {
  ChatMessage,
  EmployeeId,
  EmployeeProfile,
  PlanEvaluationResult,
} from './types/office';

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createInitialHistories(): Record<EmployeeId, ChatMessage[]> {
  return {
    sarah: [
      {
        id: 'sarah-welcome',
        role: 'model',
        text: EMPLOYEES.sarah.initialGreeting,
        timestamp: formatTime(),
      },
    ],
    david: [
      {
        id: 'david-welcome',
        role: 'model',
        text: EMPLOYEES.david.initialGreeting,
        timestamp: formatTime(),
      },
    ],
  };
}

export default function App() {
  const [activeEmployeeId, setActiveEmployeeId] = useState<EmployeeId | null>(null);
  const [nearbyEmployeeId, setNearbyEmployeeId] = useState<EmployeeId | null>(null);
  const [histories, setHistories] = useState<Record<EmployeeId, ChatMessage[]>>(
    createInitialHistories,
  );
  const [visitedEmployees, setVisitedEmployees] = useState<Record<EmployeeId, boolean>>({
    sarah: false,
    david: false,
  });

  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [planResult, setPlanResult] = useState<PlanEvaluationResult | null>(null);
  const [isEvaluatingPlan, setIsEvaluatingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const handleSelectEmployee = useCallback((employee: EmployeeProfile) => {
    setActiveEmployeeId(employee.id);
    setChatError(null);
    setVisitedEmployees((prev) =>
      prev[employee.id] ? prev : { ...prev, [employee.id]: true },
    );
  }, []);

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!activeEmployeeId) return;

      const userMessage: ChatMessage = {
        id: `${activeEmployeeId}-u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: formatTime(),
      };

      const nextMessages = [...histories[activeEmployeeId], userMessage];
      setHistories((prev) => ({
        ...prev,
        [activeEmployeeId]: nextMessages,
      }));
      setIsSending(true);
      setChatError(null);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employeeId: activeEmployeeId,
            messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          }),
        });

        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok || !data.reply) {
          throw new Error(data.error || 'Unable to get a response right now.');
        }

        const replyMessage: ChatMessage = {
          id: `${activeEmployeeId}-m-${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: formatTime(),
        };

        setHistories((prev) => ({
          ...prev,
          [activeEmployeeId]: [...prev[activeEmployeeId], replyMessage],
        }));
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Network error sending message.');
      } finally {
        setIsSending(false);
      }
    },
    [activeEmployeeId, histories],
  );

  const handleSubmitPlan = useCallback(async (planText: string) => {
    setIsEvaluatingPlan(true);
    setPlanError(null);

    try {
      const res = await fetch('/api/evaluate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planText }),
      });

      const data = (await res.json()) as {
        passed?: boolean;
        score?: number;
        feedback?: string;
        error?: string;
      };

      if (!res.ok || typeof data.passed !== 'boolean') {
        throw new Error(data.error || 'Unable to evaluate action plan.');
      }

      setPlanResult({
        passed: data.passed,
        score: data.score ?? (data.passed ? 95 : 50),
        feedback: data.feedback ?? '',
        submittedPlan: planText,
      });

      // Also record Sarah's review reply in the chat thread
      const sarahNote: ChatMessage = {
        id: `sarah-eval-${Date.now()}`,
        role: 'model',
        text: data.passed
          ? `Task Completed! Score: ${data.score ?? 95}/100 — ${data.feedback}`
          : `I reviewed your draft (${data.score ?? 50}/100): ${data.feedback}`,
        timestamp: formatTime(),
      };
      setHistories((prev) => ({
        ...prev,
        sarah: [...prev.sarah, sarahNote],
      }));
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Failed to submit action plan.');
    } finally {
      setIsEvaluatingPlan(false);
    }
  }, []);

  const activeEmployee = activeEmployeeId ? EMPLOYEES[activeEmployeeId] : null;

  return (
    <main className="w-screen h-screen overflow-hidden relative bg-slate-100">
      <OfficeScene
        activeEmployeeId={activeEmployeeId}
        nearbyEmployeeId={nearbyEmployeeId}
        onNearbyChange={setNearbyEmployeeId}
        onSelectEmployee={handleSelectEmployee}
      />

      <OfficeHUD
        activeEmployeeId={activeEmployeeId}
        visitedEmployees={visitedEmployees}
        planResult={planResult}
        onSelectEmployee={handleSelectEmployee}
      />

      <ChatDrawer
        employee={activeEmployee}
        messages={activeEmployeeId ? histories[activeEmployeeId] : []}
        isSending={isSending}
        errorMessage={chatError}
        planResult={planResult}
        isEvaluatingPlan={isEvaluatingPlan}
        planError={planError}
        onClose={() => setActiveEmployeeId(null)}
        onSendMessage={handleSendMessage}
        onSubmitPlan={handleSubmitPlan}
      />
    </main>
  );
}
