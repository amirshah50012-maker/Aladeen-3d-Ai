import {
  Box,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  HardDrive,
  Layers,
  Palette,
  Plus,
  Save,
  Sun,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type {
  LeftSidebarSection,
  SavedCharacterPresetEntry,
  SceneActor,
  SceneObjectType,
  ScenePropObject,
  StageEnvironment,
  StoredProjectMeta,
  TimeOfDay,
} from '../types/studio';
import { CHARACTER_PRESETS } from '../three/cartoonCharacterBuilder';
import { PROP_CATALOG } from '../three/propsBuilder';
import { ENVIRONMENT_LABELS } from '../three/environmentBuilder';
import type { SelectedStageTarget } from './Viewport3D';

interface LeftAssetSidebarProps {
  activeSection: LeftSidebarSection;
  actors: SceneActor[];
  propsList: ScenePropObject[];
  selectedTarget: SelectedStageTarget;
  characterLibrary: SavedCharacterPresetEntry[];
  environment: StageEnvironment;
  timeOfDay: TimeOfDay;
  projectName: string;
  projects: StoredProjectMeta[];
  currentProjectId: string;
  isSaving: boolean;
  saveFeedback: string | null;
  storageInfo: { usedMB: number; quotaMB: number } | null;
  isExportingGlb: boolean;
  onSectionChange: (section: LeftSidebarSection) => void;
  onSelectTarget: (target: SelectedStageTarget) => void;
  onAddActorFromPreset: (presetId: (typeof CHARACTER_PRESETS)[number]['id']) => void;
  onAddActorFromLibrary: (entry: SavedCharacterPresetEntry) => void;
  onDeleteLibraryEntry: (id: string) => void;
  onDuplicateActor: (actorId: string) => void;
  onDeleteActor: (actorId: string) => void;
  onAddProp: (type: SceneObjectType) => void;
  onDuplicateProp: (propId: string) => void;
  onDeleteProp: (propId: string) => void;
  onTogglePropVisible: (propId: string) => void;
  onUpdatePropMaterial: (
    propId: string,
    patch: Partial<Pick<ScenePropObject, 'color' | 'roughness' | 'metalness'>>,
  ) => void;
  onEnvironmentChange: (env: StageEnvironment) => void;
  onTimeOfDayChange: (tod: TimeOfDay) => void;
  onProjectNameChange: (name: string) => void;
  onSaveProject: () => void;
  onNewProject: () => void;
  onLoadSampleProject: () => void;
  onLoadProject: (proj: StoredProjectMeta) => void;
  onDuplicateProject: (proj: StoredProjectMeta) => void;
  onDeleteProject: (id: string) => void;
  onExportProjectJson: () => void;
  onImportProjectJsonClick: () => void;
  onImportGlbClick: () => void;
  onExportGlb: (scope: 'selected' | 'scene') => void;
}

const NAV_ITEMS: Array<{ id: LeftSidebarSection; label: string; icon: typeof Users }> = [
  { id: 'characters', label: 'Chars', icon: Users },
  { id: 'objects', label: 'Objects', icon: Box },
  { id: 'environments', label: 'Sets', icon: Sun },
  { id: 'materials', label: 'Materials', icon: Palette },
  { id: 'projects', label: 'Projects', icon: FolderOpen },
  { id: 'assets', label: 'GLB', icon: Layers },
];

const MATERIAL_SWATCHES = [
  '#EF4444',
  '#F59E0B',
  '#22C55E',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#E2E8F0',
  '#1E293B',
];

export function LeftAssetSidebar({
  activeSection,
  actors,
  propsList,
  selectedTarget,
  characterLibrary,
  environment,
  timeOfDay,
  projectName,
  projects,
  currentProjectId,
  isSaving,
  saveFeedback,
  storageInfo,
  isExportingGlb,
  onSectionChange,
  onSelectTarget,
  onAddActorFromPreset,
  onAddActorFromLibrary,
  onDeleteLibraryEntry,
  onDuplicateActor,
  onDeleteActor,
  onAddProp,
  onDuplicateProp,
  onDeleteProp,
  onTogglePropVisible,
  onUpdatePropMaterial,
  onEnvironmentChange,
  onTimeOfDayChange,
  onProjectNameChange,
  onSaveProject,
  onNewProject,
  onLoadSampleProject,
  onLoadProject,
  onDuplicateProject,
  onDeleteProject,
  onExportProjectJson,
  onImportProjectJsonClick,
  onImportGlbClick,
  onExportGlb,
}: LeftAssetSidebarProps) {
  const selectedProp =
    selectedTarget?.kind === 'prop'
      ? propsList.find((p) => p.id === selectedTarget.id) ?? null
      : null;

  return (
    <div className="flex flex-col h-full bg-[#0B1221] border-r border-white/10">
      {/* Section Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1.5 bg-[#0F172A] border-b border-white/10 shrink-0">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSectionChange(item.id)}
              className={`min-h-[36px] px-2 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                active
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-4">
        {activeSection === 'characters' && (
          <>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                  Stage Actors ({actors.length})
                </h3>
              </div>
              <div className="space-y-1.5">
                {actors.map((actor) => {
                  const isSel = selectedTarget?.kind === 'actor' && selectedTarget.id === actor.id;
                  return (
                    <div
                      key={actor.id}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs ${
                        isSel
                          ? 'bg-blue-950/50 border-blue-500/50 text-white'
                          : 'bg-slate-900/70 border-white/5 text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectTarget({ kind: 'actor', id: actor.id })}
                        className="flex-1 text-left font-medium truncate"
                      >
                        {actor.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateActor(actor.id)}
                        aria-label={`Duplicate ${actor.name}`}
                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {actors.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteActor(actor.id)}
                          aria-label={`Delete ${actor.name}`}
                          className="p-1.5 rounded-lg hover:bg-rose-950/60 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                Add Cartoon Preset
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {CHARACTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onAddActorFromPreset(preset.id)}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-left text-[11px] font-medium text-slate-200 flex items-center gap-1.5"
                  >
                    <Plus className="w-3 h-3 text-blue-400 shrink-0" />
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                Personal Character Library ({characterLibrary.length})
              </h3>
              {characterLibrary.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  Save custom characters from the Character Inspector to reuse across stories.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {characterLibrary.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/70 border border-white/10 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onAddActorFromLibrary(entry)}
                        className="flex-1 text-left text-blue-200 hover:text-white truncate font-medium"
                      >
                        + {entry.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLibraryEntry(entry.id)}
                        aria-label={`Delete saved character ${entry.name}`}
                        className="p-1 text-rose-400 hover:bg-rose-950/60 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeSection === 'objects' && (
          <>
            <div>
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                Add 3D Objects & Props
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {PROP_CATALOG.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => onAddProp(item.type)}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-white/10 text-[11px] font-medium text-slate-200 flex items-center gap-1.5"
                  >
                    <Plus className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                Scene Hierarchy ({propsList.length})
              </h3>
              {propsList.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  Tap any 3D object above to place it in the 3D viewport.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {propsList.map((prop) => {
                    const isSel = selectedTarget?.kind === 'prop' && selectedTarget.id === prop.id;
                    return (
                      <div
                        key={prop.id}
                        className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl border text-xs ${
                          isSel
                            ? 'bg-blue-950/50 border-blue-500/50 text-white'
                            : 'bg-slate-900/70 border-white/5 text-slate-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectTarget({ kind: 'prop', id: prop.id })}
                          className="flex-1 text-left font-medium truncate"
                        >
                          {prop.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePropVisible(prop.id)}
                          aria-label={`Toggle ${prop.name} visibility`}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
                        >
                          {prop.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateProp(prop.id)}
                          aria-label={`Duplicate ${prop.name}`}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProp(prop.id)}
                          aria-label={`Delete ${prop.name}`}
                          className="p-1.5 rounded-lg hover:bg-rose-950/60 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {activeSection === 'environments' && (
          <>
            <div>
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                3D Environment Sets
              </h3>
              <div className="grid grid-cols-1 gap-1.5">
                {(Object.keys(ENVIRONMENT_LABELS) as StageEnvironment[]).map((env) => (
                  <button
                    key={env}
                    type="button"
                    onClick={() => onEnvironmentChange(env)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium text-left flex items-center justify-between ${
                      environment === env
                        ? 'bg-blue-600/25 border-blue-500 text-white'
                        : 'bg-slate-900/75 border-white/10 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span>{ENVIRONMENT_LABELS[env]}</span>
                    {environment === env && <Check className="w-3.5 h-3.5 text-blue-400" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2">
                Time of Day
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {(['day', 'sunset', 'night'] as TimeOfDay[]).map((tod) => (
                  <button
                    key={tod}
                    type="button"
                    onClick={() => onTimeOfDayChange(tod)}
                    className={`min-h-[36px] rounded-xl border text-xs font-medium capitalize ${
                      timeOfDay === tod
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900/75 border-white/10 text-slate-300'
                    }`}
                  >
                    {tod}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeSection === 'materials' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              Object Material Editor
            </h3>
            {!selectedProp ? (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-3 text-xs text-slate-400">
                Select a 3D Object or Prop (like a Bike, House, or Cube) in the viewport or Objects tab to customize its color, roughness, and metalness.
              </div>
            ) : (
              <div className="space-y-3 rounded-xl bg-slate-900/80 border border-white/10 p-3">
                <p className="text-xs font-semibold text-blue-300">{selectedProp.name}</p>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Base Color</label>
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="color"
                      value={selectedProp.color}
                      onChange={(e) => onUpdatePropMaterial(selectedProp.id, { color: e.target.value })}
                      className="w-10 h-9 rounded bg-transparent border border-slate-700 cursor-pointer"
                    />
                    <span className="font-mono-num text-xs text-slate-300">{selectedProp.color}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MATERIAL_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => onUpdatePropMaterial(selectedProp.id, { color: swatch })}
                        aria-label={`Color ${swatch}`}
                        className="w-6 h-6 rounded-md border border-white/20"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Roughness</span>
                    <span className="font-mono-num">{selectedProp.roughness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={selectedProp.roughness}
                    onChange={(e) =>
                      onUpdatePropMaterial(selectedProp.id, { roughness: Number(e.target.value) })
                    }
                    className="w-full accent-blue-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Metalness</span>
                    <span className="font-mono-num">{selectedProp.metalness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={selectedProp.metalness}
                    onChange={(e) =>
                      onUpdatePropMaterial(selectedProp.id, { metalness: Number(e.target.value) })
                    }
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === 'projects' && (
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Active Project Name
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => onProjectNameChange(e.target.value)}
                className="w-full rounded-xl bg-[#060A13] border border-slate-700 focus:border-blue-500 px-3 py-2 text-xs text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={onSaveProject}
                className="min-h-[38px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving…' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={onNewProject}
                className="min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New</span>
              </button>
              <button
                type="button"
                onClick={onExportProjectJson}
                className="min-h-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={onImportProjectJsonClick}
                className="min-h-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 text-[11px] font-medium flex items-center justify-center gap-1"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Import JSON</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onLoadSampleProject}
              className="w-full min-h-[36px] rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-300 text-xs font-medium"
            >
              Load Sample: Motu & Patlu Bazaar Chase
            </button>

            {saveFeedback && (
              <p className="text-[11px] text-blue-200 bg-blue-950/50 border border-blue-500/30 rounded-xl px-2.5 py-2">
                {saveFeedback}
              </p>
            )}

            <div>
              <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Saved Offline Projects ({projects.length})
              </h4>
              <div className="space-y-1.5">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl border text-xs ${
                      p.id === currentProjectId
                        ? 'bg-blue-950/40 border-blue-500/40 text-white'
                        : 'bg-slate-900/70 border-white/10 text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadProject(p)}
                      className="flex-1 text-left truncate"
                    >
                      <div className="font-medium truncate">{p.name}</div>
                      <div className="text-[10px] text-slate-500">{p.scenes.length} scenes</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(p)}
                      aria-label={`Duplicate ${p.name}`}
                      className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 rounded hover:bg-rose-950/60 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'assets' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              3D GLB / GLTF Assets
            </h3>
            <button
              type="button"
              onClick={onImportGlbClick}
              className="w-full min-h-[42px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Import GLB / GLTF Character</span>
            </button>

            <button
              type="button"
              disabled={isExportingGlb}
              onClick={() => onExportGlb('selected')}
              className="w-full min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center justify-center gap-2 border border-white/10"
            >
              <Download className="w-4 h-4 text-blue-400" />
              <span>{isExportingGlb ? 'Exporting…' : 'Export Selected Character (.GLB)'}</span>
            </button>

            <button
              type="button"
              disabled={isExportingGlb}
              onClick={() => onExportGlb('scene')}
              className="w-full min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center justify-center gap-2 border border-white/10"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>Export Complete 3D Scene (.GLB)</span>
            </button>

            {storageInfo && (
              <div className="rounded-xl bg-slate-900/75 border border-white/10 p-3 flex items-center gap-2 text-[11px] text-slate-400">
                <HardDrive className="w-4 h-4 text-blue-400 shrink-0" />
                <span>
                  Offline IndexedDB Used:{' '}
                  <strong className="font-mono-num text-slate-200">{storageInfo.usedMB} MB</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
