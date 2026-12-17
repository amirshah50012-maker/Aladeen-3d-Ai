import { CheckCircle2, Gauge, Settings, ShieldCheck, Trash2, WifiOff, X } from 'lucide-react';
import type { GraphicsQuality, StudioSettings, VoiceOption } from '../types/studio';
import { GRAPHICS_PROFILES, GRAPHICS_QUALITY_ORDER } from '../three/graphicsProfiles';

interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  aiConfigured: boolean;
  storageInfo: { usedMB: number; quotaMB: number } | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onClearStorage: () => void;
}

const VOICES: Array<{ id: VoiceOption; label: string }> = [
  { id: 'Puck', label: 'Puck (Animated Youth)' },
  { id: 'Kore', label: 'Kore (Clear Storyteller)' },
  { id: 'Zephyr', label: 'Zephyr (Warm Narrator)' },
  { id: 'Charon', label: 'Charon (Deep Comic)' },
  { id: 'Fenrir', label: 'Fenrir (Bold Hero)' },
];

export function SettingsModal({
  open,
  settings,
  aiConfigured,
  storageInfo,
  onClose,
  onUpdateSettings,
  onClearStorage,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#0B1221] border border-blue-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#0F172A] border-b border-white/10">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-blue-400" />
            <h2 className="font-display text-base font-bold text-white">Studio Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[36px] min-w-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto studio-scroll text-xs">
          {/* Server-side AI Key Status */}
          <div className="rounded-xl bg-[#060A13] border border-white/10 p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                Gemini Server Proxy Status
              </span>
              {aiConfigured ? (
                <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                  <WifiOff className="w-3.5 h-3.5" /> Offline Fallback Active
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              API credentials remain protected server-side via <code className="text-blue-300">GEMINI_API_KEY</code> in AI Studio Secrets or <code className="text-blue-300">.env</code>. Offline Roman Urdu/English story directing, 3D modeling, timeline editing, and video export work without internet.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Gemini AI Model
              </label>
              <select
                value={settings.geminiModel}
                onChange={(e) =>
                  onUpdateSettings({
                    geminiModel: e.target.value as StudioSettings['geminiModel'],
                  })
                }
                className="w-full rounded-xl bg-[#060A13] border border-slate-700 px-3 py-2 text-slate-100"
              >
                <option value="gemini-4-hydrogen">Gemini 4 (Creative Director)</option>
                <option value="gemini-3.5-flash-lite">Gemini Flash Lite (Fast)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Story Language Preference
              </label>
              <select
                value={settings.language}
                onChange={(e) =>
                  onUpdateSettings({
                    language: e.target.value as StudioSettings['language'],
                  })
                }
                className="w-full rounded-xl bg-[#060A13] border border-slate-700 px-3 py-2 text-slate-100"
              >
                <option value="auto">Auto (Roman Urdu / English / Urdu / Hindi)</option>
                <option value="roman-urdu">Roman Urdu</option>
                <option value="english">English</option>
                <option value="urdu">Urdu Script</option>
                <option value="hindi">Hindi Script</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Default Narrator Voice
              </label>
              <select
                value={settings.defaultVoice}
                onChange={(e) =>
                  onUpdateSettings({ defaultVoice: e.target.value as VoiceOption })
                }
                className="w-full rounded-xl bg-[#060A13] border border-slate-700 px-3 py-2 text-slate-100"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Video Render Quality
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={settings.resolution}
                  onChange={(e) =>
                    onUpdateSettings({
                      resolution: e.target.value as StudioSettings['resolution'],
                    })
                  }
                  className="rounded-xl bg-[#060A13] border border-slate-700 px-2.5 py-2 text-slate-100"
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p FHD</option>
                </select>
                <select
                  value={settings.fps}
                  onChange={(e) =>
                    onUpdateSettings({
                      fps: Number(e.target.value) as 24 | 30,
                    })
                  }
                  className="rounded-xl bg-[#060A13] border border-slate-700 px-2.5 py-2 text-slate-100"
                >
                  <option value={24}>24 FPS</option>
                  <option value={30}>30 FPS</option>
                </select>
              </div>
            </div>
          </div>

          {/* 3D Viewport Graphics Performance Mode */}
          <div className="rounded-xl bg-[#060A13] border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-cyan-400" />
                3D Viewport Graphics Mode
              </span>
              <span className="text-[10px] font-medium text-cyan-300">
                {GRAPHICS_PROFILES[settings.graphicsQuality].label}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {GRAPHICS_QUALITY_ORDER.map((qId: GraphicsQuality) => {
                const profile = GRAPHICS_PROFILES[qId];
                const active = settings.graphicsQuality === qId;
                return (
                  <button
                    key={qId}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsQuality: qId })}
                    className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900/70 border-white/10 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {profile.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {GRAPHICS_PROFILES[settings.graphicsQuality].description}
            </p>
          </div>

          <label className="flex items-center justify-between rounded-xl bg-slate-900/75 border border-white/10 px-3 py-2.5 cursor-pointer">
            <div>
              <span className="font-semibold text-slate-200 block">Autosave Projects Locally</span>
              <span className="text-[11px] text-slate-400">
                Automatically saves your 3D stage and scenes to IndexedDB every 10s
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.autosave}
              onChange={(e) => onUpdateSettings({ autosave: e.target.checked })}
              className="w-4 h-4 accent-blue-500"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl bg-slate-900/75 border border-white/10 px-3 py-2.5">
            <div>
              <span className="font-semibold text-slate-200 block">Local Storage Management</span>
              <span className="text-[11px] text-slate-400">
                {storageInfo
                  ? `Currently using ${storageInfo.usedMB} MB of ${storageInfo.quotaMB} MB browser quota`
                  : 'IndexedDB offline cache active'}
              </span>
            </div>
            <button
              type="button"
              onClick={onClearStorage}
              className="min-h-[36px] px-3 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/35 text-rose-300 font-medium flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Cache</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
