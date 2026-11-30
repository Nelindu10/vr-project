import type { EmployeeId } from '../types/office';

export const SARAH_GREETING_LINE =
  "Good morning! Come on over whenever you're ready to go through today's project brief.";

export const DAVID_GREETING_LINE =
  'Hey there! Good morning—let me know if you need help checking the system logs.';

export const COWORKER_GREETING_LINES: readonly string[] = [
  "Good morning! Coffee machine's fresh if you need a cup.",
  'Hey, welcome to the team! Let me know if you get stuck.',
  'Morning! Busy sprint today, good luck with your tasks.',
  'Hey there! Great to have you helping out with the portal metrics today.',
  'Good morning! Feel free to look around the studio anytime.',
];

let cachedVoices: SpeechSynthesisVoice[] = [];
let listenerAttached = false;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  if (!listenerAttached) {
    listenerAttached = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      const updated = window.speechSynthesis.getVoices();
      if (updated.length > 0) {
        cachedVoices = updated;
      }
    });
  }
  return cachedVoices;
}

const FEMALE_VOICE_PATTERN =
  /female|samantha|victoria|karen|moira|tessa|fiona|veena|kate|serena|susan|zira|hazel|aria|jenny|libby|sonia|natasha|allison|ava|nicky|google us english/i;

const MALE_VOICE_PATTERN =
  /male|daniel|alex|fred|thomas|oliver|arthur|david|mark|george|ryan|guy|christopher|rishi|aaron|liam|eric|roger|steffan/i;

function pickEnglishVoice(
  gender: 'female' | 'male',
  variantSeed = 0,
): SpeechSynthesisVoice | null {
  const voices = refreshVoices();
  if (voices.length === 0) return null;

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  const preferredPattern = gender === 'female' ? FEMALE_VOICE_PATTERN : MALE_VOICE_PATTERN;
  const oppositePattern = gender === 'female' ? MALE_VOICE_PATTERN : FEMALE_VOICE_PATTERN;

  const exactMatches = pool.filter(
    (v) => preferredPattern.test(v.name) && !oppositePattern.test(v.name),
  );
  if (exactMatches.length > 0) {
    return exactMatches[Math.abs(variantSeed) % exactMatches.length];
  }

  const looseMatches = pool.filter((v) => preferredPattern.test(v.name));
  if (looseMatches.length > 0) {
    return looseMatches[Math.abs(variantSeed) % looseMatches.length];
  }

  return pool[Math.abs(variantSeed) % pool.length] ?? null;
}

export function getRandomCoworkerGreeting(lastLine?: string): string {
  const candidates =
    COWORKER_GREETING_LINES.length > 1 && lastLine
      ? COWORKER_GREETING_LINES.filter((line) => line !== lastLine)
      : COWORKER_GREETING_LINES;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export interface SpeakGreetingParams {
  speakerId: string;
  gender: 'female' | 'male';
  text: string;
  pitch?: number;
  rate?: number;
  muted?: boolean;
  interrupt?: boolean;
  onFinish?: () => void;
}

export function isSpeechCurrentlySpeaking(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  return window.speechSynthesis.speaking;
}

export function getEmployeeVoiceConfig(employeeId: EmployeeId): {
  gender: 'female' | 'male';
  pitch: number;
  text: string;
} {
  if (employeeId === 'sarah') {
    return {
      gender: 'female',
      pitch: 1.08,
      text: SARAH_GREETING_LINE,
    };
  }
  if (employeeId === 'chloe') {
    return {
      gender: 'female',
      pitch: 1.07,
      text: "Hey! Welcome to Day 2—whenever you're ready, let's prioritize our Q4 Sprint Backlog together.",
    };
  }
  return {
    gender: 'male',
    pitch: 0.92,
    text: DAVID_GREETING_LINE,
  };
}

export function getCoworkerPitch(speakerId: string, gender: 'female' | 'male'): number {
  let hash = 0;
  for (let i = 0; i < speakerId.length; i++) {
    hash = (hash * 31 + speakerId.charCodeAt(i)) | 0;
  }
  const offsets = [-0.04, 0, 0.04, 0.07];
  const offset = offsets[Math.abs(hash) % offsets.length];
  return (gender === 'female' ? 1.07 : 0.92) + offset;
}

export function speakGreeting({
  speakerId,
  gender,
  text,
  pitch,
  rate = 1.01,
  muted = false,
  interrupt = false,
  onFinish,
}: SpeakGreetingParams): { startedSpeech: boolean; fallbackMs: number } {
  const estimatedMs = Math.min(6200, Math.max(3600, text.length * 62 + 900));

  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { startedSpeech: false, fallbackMs: estimatedMs };
  }

  // Never interrupt active speech unless explicitly requested by a direct AI chat reply
  if (window.speechSynthesis.speaking) {
    if (interrupt) {
      window.speechSynthesis.cancel();
    } else {
      return { startedSpeech: false, fallbackMs: 0 };
    }
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    let seed = 0;
    for (let i = 0; i < speakerId.length; i++) {
      seed += speakerId.charCodeAt(i);
    }

    const voice = pickEnglishVoice(gender, seed);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-US';
    }

    utterance.pitch = pitch ?? getCoworkerPitch(speakerId, gender);
    utterance.rate = rate;
    utterance.volume = 0.95;

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      onFinish?.();
    };

    utterance.onend = finishOnce;
    utterance.onerror = finishOnce;

    window.speechSynthesis.speak(utterance);
    return { startedSpeech: true, fallbackMs: estimatedMs };
  } catch {
    return { startedSpeech: false, fallbackMs: estimatedMs };
  }
}
