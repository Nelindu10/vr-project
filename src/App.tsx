import { useCallback, useEffect, useRef, useState } from 'react';
import { OfficeScene } from './components/three/OfficeScene';
import { ChatDrawer } from './components/ui/ChatDrawer';
import { OfficeHUD } from './components/ui/OfficeHUD';
import { CHLOE_PROFILE, EMPLOYEES } from './data/employees';
import {
  getEmployeeVoiceConfig,
  getRandomCoworkerGreeting,
  isSpeechCurrentlySpeaking,
  speakGreeting,
} from './scene/voiceGreeting';
import type {
  AmbientToastMessage,
  BackgroundNpcProfile,
  ChatMessage,
  EmployeeId,
  EmployeeProfile,
  InternshipDay,
  NearbyTarget,
  PlanEvaluationResult,
  SubtitleMessage,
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
    chloe: [
      {
        id: 'chloe-welcome',
        role: 'model',
        text: CHLOE_PROFILE.initialGreeting,
        timestamp: formatTime(),
      },
    ],
  };
}

export default function App() {
  const [currentDay, setCurrentDay] = useState<InternshipDay>(1);
  const [activeEmployeeId, setActiveEmployeeId] = useState<EmployeeId | null>(null);
  const [nearbyTarget, setNearbyTarget] = useState<NearbyTarget | null>(null);
  const [histories, setHistories] = useState<Record<EmployeeId, ChatMessage[]>>(
    createInitialHistories,
  );
  const [visitedEmployees, setVisitedEmployees] = useState<Record<EmployeeId, boolean>>({
    sarah: false,
    david: false,
    chloe: false,
  });
  const [clarifiedDay2Scope, setClarifiedDay2Scope] = useState(false);

  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [day1PlanResult, setDay1PlanResult] = useState<PlanEvaluationResult | null>(null);
  const [day2PlanResult, setDay2PlanResult] = useState<PlanEvaluationResult | null>(null);
  const [isEvaluatingPlan, setIsEvaluatingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [ambientToast, setAmbientToast] = useState<AmbientToastMessage | null>(null);
  const [subtitle, setSubtitle] = useState<SubtitleMessage | null>(null);
  const [voiceMuted, setVoiceMuted] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const subtitleTimerRef = useRef<number | null>(null);
  const lastGreetedAtRef = useRef<Record<string, number>>({});
  const lastCoworkerLineRef = useRef<string | undefined>(undefined);

  const currentDayRef = useRef<InternshipDay>(currentDay);
  currentDayRef.current = currentDay;
  const activeEmployeeIdRef = useRef<EmployeeId | null>(activeEmployeeId);
  activeEmployeeIdRef.current = activeEmployeeId;
  const isSendingRef = useRef(isSending);
  isSendingRef.current = isSending;
  const voiceMutedRef = useRef(voiceMuted);
  voiceMutedRef.current = voiceMuted;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (subtitleTimerRef.current !== null) {
        window.clearTimeout(subtitleTimerRef.current);
      }
    };
  }, []);

  const showSpokenSubtitle = useCallback(
    ({
      speakerId,
      speakerName,
      speakerRole,
      accentHex,
      gender,
      pitch,
      text,
    }: {
      speakerId: string;
      speakerName: string;
      speakerRole: string;
      accentHex: string;
      gender: 'female' | 'male';
      pitch?: number;
      text: string;
    }) => {
      if (subtitleTimerRef.current !== null) {
        window.clearTimeout(subtitleTimerRef.current);
        subtitleTimerRef.current = null;
      }

      const subtitleId = `${speakerId}-${Date.now()}`;
      setSubtitle({
        id: subtitleId,
        speakerName,
        speakerRole,
        text,
        accentHex,
      });

      const clearMatchingSubtitle = () => {
        setSubtitle((current) => (current?.id === subtitleId ? null : current));
      };

      const { startedSpeech, fallbackMs } = speakGreeting({
        speakerId,
        gender,
        text,
        pitch,
        muted: voiceMutedRef.current,
        onFinish: () => {
          if (subtitleTimerRef.current !== null) {
            window.clearTimeout(subtitleTimerRef.current);
          }
          subtitleTimerRef.current = window.setTimeout(() => {
            clearMatchingSubtitle();
            subtitleTimerRef.current = null;
          }, 700);
        },
      });

      const timeoutDuration = startedSpeech ? fallbackMs + 1200 : fallbackMs;
      if (timeoutDuration > 0) {
        subtitleTimerRef.current = window.setTimeout(() => {
          clearMatchingSubtitle();
          subtitleTimerRef.current = null;
        }, timeoutDuration);
      }
    },
    [],
  );

  const handleToggleVoiceMute = useCallback(() => {
    setVoiceMuted((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  }, []);

  const handleProximityGreet = useCallback(
    (target: NearbyTarget) => {
      // Never interrupt active AI chat or active speech
      if (activeEmployeeIdRef.current !== null || isSendingRef.current) {
        return;
      }
      if (isSpeechCurrentlySpeaking()) {
        return;
      }

      const characterId = target.kind === 'employee' ? target.employee.id : target.npc.id;
      const now = Date.now();
      const lastGreeted = lastGreetedAtRef.current[characterId] ?? 0;
      if (now - lastGreeted < 30_000) {
        return;
      }

      lastGreetedAtRef.current[characterId] = now;

      if (target.kind === 'employee') {
        const cfg = getEmployeeVoiceConfig(
          target.employee.id === 'chloe' ? 'sarah' : target.employee.id,
        );
        showSpokenSubtitle({
          speakerId: characterId,
          speakerName: target.employee.name,
          speakerRole: target.employee.role,
          accentHex: target.employee.accentHex,
          gender: cfg.gender,
          pitch: cfg.pitch,
          text: cfg.text,
        });
      } else {
        const line = getRandomCoworkerGreeting(lastCoworkerLineRef.current);
        lastCoworkerLineRef.current = line;
        showSpokenSubtitle({
          speakerId: characterId,
          speakerName: target.npc.name,
          speakerRole: target.npc.role,
          accentHex: target.npc.jacketColor,
          gender: target.npc.gender ?? 'male',
          text: line,
        });
      }
    },
    [showSpokenSubtitle],
  );

  const handleSelectEmployee = useCallback(
    (employee: EmployeeProfile) => {
      setActiveEmployeeId(employee.id);
      setChatError(null);
      setPlanError(null);

      setVisitedEmployees((prev) => {
        const firstVisit = !prev[employee.id];
        if (employee.id === 'chloe' && firstVisit) {
          showSpokenSubtitle({
            speakerId: 'chloe',
            speakerName: CHLOE_PROFILE.name,
            speakerRole: CHLOE_PROFILE.role,
            accentHex: CHLOE_PROFILE.accentHex,
            gender: 'female',
            pitch: 1.07,
            text: CHLOE_PROFILE.initialGreeting,
          });
        }
        return firstVisit ? { ...prev, [employee.id]: true } : prev;
      });
    },
    [showSpokenSubtitle],
  );

  const handleSwitchDay = useCallback((day: InternshipDay) => {
    setCurrentDay(day);
    setActiveEmployeeId(null);
    setChatError(null);
    setPlanError(null);
  }, []);

  const handleSelectBackgroundNpc = useCallback(
    (npc: BackgroundNpcProfile) => {
      if (npc.id === 'chloe' && currentDayRef.current === 2) {
        handleSelectEmployee(CHLOE_PROFILE);
        return;
      }

      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setAmbientToast({
        id: `${npc.id}-${Date.now()}`,
        npcName: npc.name,
        npcRole: npc.role,
        text: npc.greeting,
        accentHex: npc.jacketColor,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setAmbientToast(null);
        toastTimerRef.current = null;
      }, 5200);
    },
    [handleSelectEmployee],
  );

  const handleInteractNearby = useCallback(() => {
    if (!nearbyTarget) return;
    if (nearbyTarget.kind === 'employee') {
      handleSelectEmployee(nearbyTarget.employee);
    } else {
      handleSelectBackgroundNpc(nearbyTarget.npc);
    }
  }, [nearbyTarget, handleSelectEmployee, handleSelectBackgroundNpc]);

  // Game-style [E] key interaction & Escape to close chat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.code === 'Escape') {
          setActiveEmployeeId(null);
        }
        return;
      }

      if (e.code === 'KeyE' && !e.repeat && nearbyTarget) {
        e.preventDefault();
        handleInteractNearby();
      } else if (e.code === 'Escape' && activeEmployeeId) {
        setActiveEmployeeId(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nearbyTarget, activeEmployeeId, handleInteractNearby]);

  const handleDismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setAmbientToast(null);
  }, []);

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!activeEmployeeId) return;

      if (activeEmployeeId === 'chloe') {
        setClarifiedDay2Scope(true);
      }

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

        if (activeEmployeeId === 'chloe') {
          showSpokenSubtitle({
            speakerId: 'chloe',
            speakerName: CHLOE_PROFILE.name,
            speakerRole: CHLOE_PROFILE.role,
            accentHex: CHLOE_PROFILE.accentHex,
            gender: 'female',
            pitch: 1.07,
            text: data.reply,
          });
        }
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Network error sending message.');
      } finally {
        setIsSending(false);
      }
    },
    [activeEmployeeId, histories, showSpokenSubtitle],
  );

  const handleSubmitPlan = useCallback(
    async (planText: string) => {
      const targetDay: InternshipDay = activeEmployeeId === 'chloe' ? 2 : 1;
      const targetEmployeeId: EmployeeId = targetDay === 2 ? 'chloe' : 'sarah';
      setIsEvaluatingPlan(true);
      setPlanError(null);

      try {
        const res = await fetch('/api/evaluate-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ planText, day: targetDay }),
        });

        const data = (await res.json()) as {
          passed?: boolean;
          score?: number;
          feedback?: string;
          error?: string;
        };

        if (!res.ok || typeof data.passed !== 'boolean') {
          throw new Error(data.error || 'Unable to evaluate submission.');
        }

        const defaultPassScore = targetDay === 2 ? 96 : 95;
        const resultObj: PlanEvaluationResult = {
          passed: data.passed,
          score: data.score ?? (data.passed ? defaultPassScore : 50),
          feedback: data.feedback ?? '',
          submittedPlan: planText,
        };

        if (targetDay === 2) {
          setDay2PlanResult(resultObj);
        } else {
          setDay1PlanResult(resultObj);
        }

        const feedbackLine = data.passed
          ? `Task Completed! Score: ${resultObj.score}/100 — ${resultObj.feedback}`
          : `I reviewed your draft (${resultObj.score}/100): ${resultObj.feedback}`;

        const noteMessage: ChatMessage = {
          id: `${targetEmployeeId}-eval-${Date.now()}`,
          role: 'model',
          text: feedbackLine,
          timestamp: formatTime(),
        };
        setHistories((prev) => ({
          ...prev,
          [targetEmployeeId]: [...prev[targetEmployeeId], noteMessage],
        }));

        if (targetDay === 2) {
          showSpokenSubtitle({
            speakerId: 'chloe',
            speakerName: CHLOE_PROFILE.name,
            speakerRole: CHLOE_PROFILE.role,
            accentHex: CHLOE_PROFILE.accentHex,
            gender: 'female',
            pitch: 1.07,
            text: feedbackLine,
          });
        }
      } catch (err) {
        setPlanError(err instanceof Error ? err.message : 'Failed to submit for evaluation.');
      } finally {
        setIsEvaluatingPlan(false);
      }
    },
    [activeEmployeeId, showSpokenSubtitle],
  );

  const activeEmployee = activeEmployeeId ? EMPLOYEES[activeEmployeeId] : null;
  const activePlanResult = activeEmployeeId === 'chloe' ? day2PlanResult : day1PlanResult;

  return (
    <main className="w-screen h-screen overflow-hidden relative bg-slate-950">
      <OfficeScene
        activeEmployeeId={activeEmployeeId}
        nearbyTarget={nearbyTarget}
        onNearbyChange={setNearbyTarget}
        onProximityGreet={handleProximityGreet}
        onSelectEmployee={handleSelectEmployee}
        onSelectBackgroundNpc={handleSelectBackgroundNpc}
      />

      <OfficeHUD
        currentDay={currentDay}
        activeEmployeeId={activeEmployeeId}
        nearbyTarget={nearbyTarget}
        visitedEmployees={visitedEmployees}
        clarifiedDay2Scope={clarifiedDay2Scope}
        day1PlanResult={day1PlanResult}
        day2PlanResult={day2PlanResult}
        ambientToast={ambientToast}
        subtitle={subtitle}
        voiceMuted={voiceMuted}
        onSwitchDay={handleSwitchDay}
        onToggleVoiceMute={handleToggleVoiceMute}
        onSelectEmployee={handleSelectEmployee}
        onInteractNearby={handleInteractNearby}
        onDismissToast={handleDismissToast}
      />

      <ChatDrawer
        employee={activeEmployee}
        messages={activeEmployeeId ? histories[activeEmployeeId] : []}
        isSending={isSending}
        errorMessage={chatError}
        planResult={activePlanResult}
        isEvaluatingPlan={isEvaluatingPlan}
        planError={planError}
        onClose={() => setActiveEmployeeId(null)}
        onSendMessage={handleSendMessage}
        onSubmitPlan={handleSubmitPlan}
      />
    </main>
  );
}
