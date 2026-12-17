import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Pause,
  Play,
  Plus,
  Square,
  ZoomIn,
} from 'lucide-react';
import type { StoryScene } from '../types/studio';

interface TimelineDockProps {
  scenes: StoryScene[];
  selectedSceneId: string;
  isStoryPlaying: boolean;
  storyPlayheadSec: number;
  onSelectScene: (id: string) => void;
  onAddScene: () => void;
  onToggleStoryPlay: () => void;
  onStopStory: () => void;
}

export function TimelineDock({
  scenes,
  selectedSceneId,
  isStoryPlaying,
  storyPlayheadSec,
  onSelectScene,
  onAddScene,
  onToggleStoryPlay,
  onStopStory,
}: TimelineDockProps) {
  const [collapsed, setCollapsed] = useState(true);
  const [zoom, setZoom] = useState(1.0);

  const totalSec = scenes.reduce((sum, s) => sum + Math.max(1, s.duration), 0);
  const pxPerSec = 24 * zoom;

  const tracks = [
    { key: 'scene', label: 'Scenes', badge: 'bg-blue-600/25 border-blue-500/40 text-blue-100' },
    { key: 'character', label: 'Character', badge: 'bg-cyan-600/20 border-cyan-500/35 text-cyan-200' },
    { key: 'action', label: 'Keyframes', badge: 'bg-emerald-600/20 border-emerald-500/35 text-emerald-200' },
    { key: 'camera', label: 'Camera', badge: 'bg-amber-600/20 border-amber-500/35 text-amber-200' },
    { key: 'expression', label: 'Expression', badge: 'bg-purple-600/20 border-purple-500/35 text-purple-200' },
    { key: 'dialogue', label: 'Dialogue', badge: 'bg-slate-700/60 border-slate-500/30 text-slate-200' },
    { key: 'audio', label: 'Audio/SFX', badge: 'bg-rose-600/20 border-rose-500/35 text-rose-200' },
  ] as const;

  const renderTrackText = (scene: StoryScene, key: (typeof tracks)[number]['key']) => {
    switch (key) {
      case 'scene':
        return `${scene.title} (${scene.duration}s)`;
      case 'character':
        return `${scene.speakerName || 'Cast'} · ${scene.environment}`;
      case 'action':
        return `${scene.animationClip || 'Idle'} · ${scene.characterMove}`;
      case 'camera':
        return `${scene.cameraAngle} · ${scene.cameraMotion}`;
      case 'expression':
        return scene.expression;
      case 'dialogue':
        return scene.text;
      case 'audio':
        return `${scene.audioWavBase64 ? 'Voice Ready' : scene.voice || 'No TTS'}${
          scene.sfx && scene.sfx !== 'none' ? ` · ${scene.sfx}` : ''
        }`;
    }
  };

  return (
    <div className="shrink-0 bg-[#0A1120] border-t border-white/10 select-none">
      {/* Timeline Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0F172A] border-b border-white/5 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <Clapperboard className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-semibold text-slate-200">Scenes</span>
          <span className="font-mono-num text-[11px] text-blue-300 bg-blue-950/60 border border-blue-500/25 rounded px-1.5 py-0.5">
            {storyPlayheadSec.toFixed(1)}s / {totalSec}s
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={scenes.length === 0}
            onClick={onToggleStoryPlay}
            className="min-h-[32px] px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            {isStoryPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isStoryPlaying ? 'Pause' : 'Play All'}</span>
          </button>

          <button
            type="button"
            disabled={!isStoryPlaying}
            onClick={onStopStory}
            aria-label="Stop story timeline"
            className="min-h-[32px] min-w-[32px] rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center"
          >
            <Square className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onAddScene}
            className="min-h-[32px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            <span>Scene</span>
          </button>

          {!collapsed && (
            <div className="hidden sm:flex items-center gap-1.5 pl-2">
              <ZoomIn className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="range"
                min={0.6}
                max={2.2}
                step={0.1}
                value={zoom}
                aria-label="Timeline zoom"
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-20 accent-blue-500"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand 7-track timeline' : 'Collapse 7-track timeline'}
            className="min-h-[32px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
          >
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{collapsed ? 'Tracks' : 'Compact'}</span>
          </button>
        </div>
      </div>

      {/* Compact Scene Strip when collapsed */}
      {collapsed ? (
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 overflow-x-auto studio-scroll">
          {scenes.length === 0 ? (
            <span className="text-[11px] text-slate-400 py-0.5">
              No scenes yet. Enter a story above or tap + Scene.
            </span>
          ) : (
            scenes.map((scene, idx) => {
              const isSel = scene.id === selectedSceneId;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => onSelectScene(scene.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    isSel
                      ? 'bg-blue-600/25 border-blue-400 text-white shadow-sm'
                      : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="font-mono-num text-[10px] text-blue-300">{idx + 1}.</span>
                  <span className="max-w-[150px] truncate">{scene.title}</span>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    {scene.duration}s
                  </span>
                </button>
              );
            })
          )}
        </div>
      ) : (
        /* Full 7-track grid */
        <div className="max-h-[185px] overflow-auto studio-scroll">
          {scenes.length === 0 ? (
            <div className="py-5 text-center text-xs text-slate-400">
              No scenes on timeline yet. Write a story or click + Scene.
            </div>
          ) : (
            <div className="min-w-max divide-y divide-white/5">
              {tracks.map((track) => (
                <div key={track.key} className="flex items-stretch">
                  <div className="sticky left-0 z-10 w-[86px] shrink-0 bg-[#0D1526] border-r border-white/10 px-2 py-1 text-[10px] font-semibold text-slate-400 flex items-center">
                    {track.label}
                  </div>
                  <div className="flex items-center gap-1 px-1.5 py-1 relative">
                    {scenes.map((scene) => {
                      const widthPx = Math.max(88, Math.round(scene.duration * pxPerSec));
                      const isSel = scene.id === selectedSceneId;
                      return (
                        <button
                          key={`${track.key}-${scene.id}`}
                          type="button"
                          onClick={() => onSelectScene(scene.id)}
                          style={{ width: `${widthPx}px` }}
                          className={`text-left px-2 py-1 rounded border text-[10px] truncate transition-all shrink-0 ${
                            track.badge
                          } ${isSel ? 'ring-1 ring-blue-400 brightness-110' : 'opacity-85 hover:opacity-100'}`}
                        >
                          {track.key === 'action' && (
                            <span className="inline-block w-1.5 h-1.5 rotate-45 bg-emerald-300 mr-1.5" />
                          )}
                          {renderTrackText(scene, track.key)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
