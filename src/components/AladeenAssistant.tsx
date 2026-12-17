import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Clapperboard,
  Film,
  Layers,
  Mic,
  MicOff,
  Play,
  Send,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { RobotState } from '../types/studio';
import { SAMPLE_STORIES } from '../utils/storySplitter';

interface AladeenAssistantProps {
  open: boolean;
  embedded?: boolean;
  robotState: RobotState;
  promptText: string;
  replyMessage: string | null;
  taskSteps: string[];
  aiConfigured: boolean;
  isBusy: boolean;
  canPreview: boolean;
  onToggleOpen: () => void;
  onPromptChange: (val: string) => void;
  onGenerateStory: (prompt: string) => void;
  onCreateCharacters: (prompt: string) => void;
  onBuildScenes: (prompt: string) => void;
  onAnimateStory: () => void;
  onPreviewStory: () => void;
  onRenderVideo: () => void;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function RobotFace({
  state,
  compact = false,
}: {
  state: RobotState;
  compact?: boolean;
}) {
  const [mouthPulse, setMouthPulse] = useState(0);

  useEffect(() => {
    if (state !== 'talking' && state !== 'thinking' && state !== 'listening') {
      setMouthPulse(0);
      return;
    }
    const id = window.setInterval(() => {
      setMouthPulse((p) => (p + 1) % 4);
    }, 170);
    return () => window.clearInterval(id);
  }, [state]);

  const eyeHeight = state === 'thinking' ? 4 : state === 'listening' ? 11 : 8;
  const mouthHeight =
    state === 'talking' ? 4 + (mouthPulse % 3) * 3 : state === 'listening' ? 6 : 3;
  const visorBorder =
    state === 'listening'
      ? '#22D3EE'
      : state === 'thinking'
      ? '#F59E0B'
      : state === 'talking'
      ? '#38BDF8'
      : '#3B82F6';

  return (
    <svg
      viewBox="0 0 84 68"
      className={compact ? 'w-10 h-8 shrink-0' : 'w-14 h-11 shrink-0'}
      aria-label={`Aladeen AI Robot (${state})`}
    >
      {/* Antenna */}
      <line x1="42" y1="12" x2="42" y2="4" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
      <circle
        cx="42"
        cy="4"
        r="3.2"
        fill={state === 'thinking' ? '#FBBF24' : state === 'listening' ? '#22D3EE' : '#38BDF8'}
      />
      {/* Head Shell */}
      <rect x="10" y="12" width="64" height="50" rx="16" fill="#0F172A" stroke="#3B82F6" strokeWidth="2.2" />
      {/* Side Ears */}
      <rect x="4" y="27" width="6" height="20" rx="3" fill="#1D4ED8" />
      <rect x="74" y="27" width="6" height="20" rx="3" fill="#1D4ED8" />
      {/* Glowing Screen Visor */}
      <rect x="17" y="20" width="50" height="34" rx="10" fill="#050B16" stroke={visorBorder} strokeWidth="1.6" />
      {/* Eyes */}
      <rect x="26" y={32 - eyeHeight / 2} width="9" height={eyeHeight} rx="4" fill="#38BDF8" />
      <rect x="49" y={32 - eyeHeight / 2} width="9" height={eyeHeight} rx="4" fill="#38BDF8" />
      {/* Mouth / Voice Meter */}
      <rect
        x="32"
        y={45 - mouthHeight / 2}
        width="20"
        height={mouthHeight}
        rx="2"
        fill={state === 'talking' ? '#22D3EE' : '#60A5FA'}
      />
    </svg>
  );
}

export function AladeenAssistant({
  open,
  embedded = false,
  robotState,
  promptText,
  replyMessage,
  taskSteps,
  aiConfigured,
  isBusy,
  canPreview,
  onToggleOpen,
  onPromptChange,
  onGenerateStory,
  onCreateCharacters,
  onBuildScenes,
  onAnimateStory,
  onPreviewStory,
  onRenderVideo,
}: AladeenAssistantProps) {
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecLike | null>(null);

  const toggleVoiceInput = () => {
    if (isListeningVoice && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListeningVoice(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote('Voice dictation is unavailable in this browser; type your story below.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        onPromptChange(promptText.trim() ? `${promptText.trim()} ${transcript}` : transcript);
        setVoiceNote(`Heard: "${transcript}"`);
      }
    };
    rec.onerror = () => {
      setVoiceNote('Could not capture microphone speech. Check mic permission or type below.');
      setIsListeningVoice(false);
    };
    rec.onend = () => {
      setIsListeningVoice(false);
    };
    recognitionRef.current = rec;
    setVoiceNote('Listening… speak in Roman Urdu or English.');
    setIsListeningVoice(true);
    rec.start();
  };

  if (!open && !embedded) {
    return null;
  }

  return (
    <section
      aria-label="Aladeen AI Robot Assistant"
      className={
        embedded
          ? 'h-full flex flex-col bg-[#0A1120] overflow-hidden'
          : 'fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-40 rounded-2xl bg-[#0A1120] border border-blue-500/40 shadow-2xl shadow-black/80 overflow-hidden'
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0F172A] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <RobotFace state={isListeningVoice ? 'listening' : robotState} compact={embedded} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xs sm:text-sm font-bold text-white tracking-tight truncate">
                ALADEEN AI Robot
              </h2>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30 whitespace-nowrap">
                {aiConfigured ? 'Gemini Ready' : 'Offline Director'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Roman Urdu & English Story-to-3D Director
            </p>
          </div>
        </div>
        {!embedded && (
          <button
            type="button"
            onClick={onToggleOpen}
            aria-label="Minimize Aladeen Assistant"
            className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div
        className={`p-3 space-y-2.5 overflow-y-auto studio-scroll ${
          embedded ? 'flex-1 min-h-0' : 'max-h-[72vh]'
        }`}
      >
        {/* Sample Prompt Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {SAMPLE_STORIES.slice(0, 2).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onPromptChange(s.text)}
              className="shrink-0 text-[11px] px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-blue-300 border border-white/10 transition-colors"
            >
              Load: {s.label}
            </button>
          ))}
        </div>

        {/* Prompt Input */}
        <div className="relative">
          <textarea
            value={promptText}
            onChange={(e) => onPromptChange(e.target.value)}
            rows={3}
            dir="auto"
            placeholder="Aladeen, meri story ki 3D animation bana do..."
            className="w-full rounded-xl bg-[#060A13] border border-slate-700 focus:border-blue-500 focus:outline-none px-3 py-2.5 pr-12 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 resize-none"
          />
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={isListeningVoice ? 'Stop voice input' : 'Voice prompt input'}
            className={`absolute right-2 bottom-2 min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors ${
              isListeningVoice
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-blue-300'
            }`}
          >
            {isListeningVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        {voiceNote && (
          <p className="text-[11px] text-cyan-300 bg-cyan-950/30 border border-cyan-500/20 rounded-lg px-2.5 py-1.5">
            {voiceNote}
          </p>
        )}

        {/* Primary Action */}
        <button
          type="button"
          disabled={isBusy || !promptText.trim()}
          onClick={() => onGenerateStory(promptText)}
          className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-blue-950/50 transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>{isBusy ? 'Aladeen Directing 3D World…' : 'Generate Complete 3D Story'}</span>
          <Send className="w-3.5 h-3.5" />
        </button>

        {/* Pipeline Step Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={isBusy || !promptText.trim()}
            onClick={() => onCreateCharacters(promptText)}
            className="min-h-[38px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-45 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1.5 border border-white/5"
          >
            <Users className="w-3.5 h-3.5 text-blue-400" />
            <span>Create Cast</span>
          </button>

          <button
            type="button"
            disabled={isBusy || !promptText.trim()}
            onClick={() => onBuildScenes(promptText)}
            className="min-h-[38px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-45 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1.5 border border-white/5"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>Build Scenes</span>
          </button>

          <button
            type="button"
            disabled={!canPreview}
            onClick={onAnimateStory}
            className="min-h-[38px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-45 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1.5 border border-white/5"
          >
            <Clapperboard className="w-3.5 h-3.5 text-emerald-400" />
            <span>Animate Story</span>
          </button>

          <button
            type="button"
            disabled={!canPreview}
            onClick={onPreviewStory}
            className="min-h-[38px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-45 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1.5 border border-white/5"
          >
            <Play className="w-3.5 h-3.5 text-blue-400" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            disabled={!canPreview}
            onClick={onRenderVideo}
            className="col-span-2 sm:col-span-2 min-h-[38px] px-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-45 text-emerald-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 border border-emerald-500/30"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Render & Export Video</span>
          </button>
        </div>

        {/* Robot Reply & Executed Actions */}
        {(replyMessage || taskSteps.length > 0) && (
          <div className="rounded-xl bg-[#0F172A] border border-blue-500/25 p-2.5 space-y-1.5">
            {replyMessage && (
              <p dir="auto" className="text-xs text-slate-100 leading-relaxed font-medium">
                {replyMessage}
              </p>
            )}
            {taskSteps.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {taskSteps.map((step, i) => (
                  <span
                    key={`${step}-${i}`}
                    className="inline-flex items-center gap-1 text-[10px] text-blue-200 bg-blue-950/60 border border-blue-500/25 rounded px-1.5 py-0.5"
                  >
                    <Film className="w-2.5 h-2.5" />
                    {step}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
