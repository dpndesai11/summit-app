import { useState } from 'react';
import { Crosshair, Minus, Plus, X, ClipboardList, Timer, Trash2 } from 'lucide-react';
import { BottomSheet } from '@summit/core';
import { TYPE_META, cycleExerciseType, parseExerciseItem, parseRx } from '../lib/exercises';
import { findEntry, matchKey, similarEntries } from '../lib/library';
import { FOCUS_BY_ID, MUSCLE_LABEL, exercisesForFocus, muscleInfo, suggestionsForFocus, workoutMuscles } from '../lib/muscles';
import FocusChips from './FocusChips';
import MuscleMap from './MuscleMap';

const inputClass = 'w-full bg-gray-100 dark:bg-violet-400/10 rounded-xl px-4 py-3 text-base text-black dark:text-white outline-none focus:ring-2 focus:ring-focus-ring';

// Create or edit a workout (template): its name and exercises. Same builder
// behaviour as before — paste a list or add one at a time, tap an exercise's
// type to cycle weight / bodyweight / cardio — but in a sheet with full-size
// inputs, and exercise names shown cleanly (prescription split out for display;
// the stored name is unchanged).
export default function TemplateSheet({ w }) {
  const {
    builder, setBuilder, builderOpen, editingTemplateId, closeBuilder, saveTemplate,
    addDraftExercise, addBulkExercises, deleteTemplate, library, addExerciseToBuilder,
  } = w;
  const draft = builder.draftName.trim();
  const draftKey = matchKey(draft);
  const exact = draft ? findEntry(library, draft) : null;
  const similar = draft && !exact ? similarEntries(library, draft) : [];
  const suggestions = draftKey
    ? library.filter(e => (matchKey(e.name).includes(draftKey) || draftKey.split(' ').every(t => matchKey(e.name).includes(t)))
        && !builder.exercises.some(x => x.name === e.name)).slice(0, 5)
    : [];
  const patchExercise = (i, patch) => setBuilder(prev => ({
    ...prev,
    exercises: prev.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)),
  }));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [targetOpen, setTargetOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [focus, setFocus] = useState(null);
  const inWorkout = new Set(builder.exercises.map(e => e.name));
  const targetMatches = focus ? exercisesForFocus(library, focus).filter(e => !inWorkout.has(e.name)) : [];
  const targetSuggestions = focus ? suggestionsForFocus(library, focus) : [];
  const addMatch = (e) => addExerciseToBuilder(e.name, e.type, { sets: 3 });
  const load = workoutMuscles(builder.exercises, library);
  const loadMain = Object.keys(load).filter(id => load[id].primary > 0);
  const loadHelp = Object.keys(load).filter(id => load[id].primary === 0);
  const close = () => { setConfirmDelete(false); closeBuilder(); };

  return (
    <BottomSheet open={builderOpen} onClose={close} title={editingTemplateId ? 'Edit workout' : 'New workout'}>
      <div className="space-y-4 pb-2">
        <label className="block">
          <span className="block text-base font-bold text-black dark:text-white mb-1.5">Name</span>
          <input
            value={builder.name}
            onChange={e => setBuilder(p => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Gym 1 — Push + Pull"
            className={inputClass}
          />
        </label>

        <div>
          <span className="block text-base font-bold text-black dark:text-white mb-1.5">Exercises</span>
          {builder.exercises.length === 0 ? (
            <p className="text-base text-black dark:text-white mb-2">None yet — add some below.</p>
          ) : (
            <ul className="mb-2 divide-y divide-gray-100 dark:divide-violet-400/15">
              {builder.exercises.map((ex, i) => {
                const meta = TYPE_META[ex.type] || TYPE_META.weight;
                const Icon = meta.icon;
                const p = parseExerciseItem(ex);
                const setSets = (n) => setBuilder(prev => ({
                  ...prev,
                  exercises: prev.exercises.map((e, j) => (j === i ? { ...e, sets: Math.min(12, Math.max(1, n)) } : e)),
                }));
                return (
                  <li key={i} className="flex flex-wrap items-center gap-x-2 min-h-[48px] py-1">
                    <button
                      onClick={() => setBuilder(prev => ({
                        ...prev,
                        exercises: prev.exercises.map((e, j) => (j === i ? { ...e, type: cycleExerciseType(e.type) } : e)),
                      }))}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                      title="Tap to change type"
                    >
                      <Icon className={`w-5 h-5 flex-shrink-0 ${meta.iconText}`} />
                      <span className="min-w-0">
                        <span className="block text-base font-medium text-black dark:text-white truncate">{p.label}</span>
                        {p.prescription && <span className="block text-sm text-black dark:text-white">{p.prescription}</span>}
                      </span>
                    </button>
                    <span className="text-sm font-semibold text-black dark:text-white flex-shrink-0 flex items-center gap-1">
                      {ex.type === 'bodyweight' && <Timer className="w-4 h-4 text-primary" aria-hidden="true" />}
                      {meta.label}
                    </span>
                    <button
                      onClick={() => setBuilder(prev => ({ ...prev, exercises: prev.exercises.filter((_, j) => j !== i) }))}
                      aria-label={`Remove ${p.label}`}
                      className="w-10 h-10 flex items-center justify-center text-black dark:text-white active:text-danger flex-shrink-0"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <div className="w-full flex items-center gap-2 pl-[30px] pb-1">
                      <span className="text-sm font-semibold text-black dark:text-white">Sets</span>
                      <button onClick={() => setSets((p.sets ?? 0) - 1)} disabled={!p.sets || p.sets <= 1} aria-label={`Fewer sets of ${p.label}`}
                        className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-violet-400/10 flex items-center justify-center text-black dark:text-white disabled:opacity-40">
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="w-8 text-center text-base font-bold text-black dark:text-white tabular-nums" aria-label={`${p.label} sets`}>{p.sets ?? '–'}</span>
                      <button onClick={() => setSets((p.sets ?? 0) + 1)} disabled={p.sets >= 12} aria-label={`More sets of ${p.label}`}
                        className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-violet-400/10 flex items-center justify-center text-black dark:text-white disabled:opacity-40">
                        <Plus className="w-5 h-5" />
                      </button>
                      <input
                        value={ex.rx ?? ''}
                        onChange={e => patchExercise(i, { rx: e.target.value })}
                        placeholder="Reps or hold, e.g. 8, 6–8, 10/side, 45s"
                        aria-label={`Reps or hold for ${p.label}`}
                        className={`${inputClass} !py-2 flex-1 min-w-0 ${ex.rx && !parseRx(ex.rx) ? 'ring-2 ring-danger' : ''}`}
                      />
                    </div>
                    <div className="w-full pl-[30px] pb-2">
                      <input
                        value={ex.note ?? ''}
                        onChange={e => patchExercise(i, { note: e.target.value })}
                        placeholder="Note, e.g. about 45 kg, build toward 6 reps at 70 kg"
                        aria-label={`Note for ${p.label}`}
                        className={`${inputClass} !py-2`}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {builder.exercises.length > 0 && loadMain.length + loadHelp.length > 0 && (
            <div className="mb-3">
              <button
                onClick={() => setMapOpen(o => !o)}
                aria-expanded={mapOpen}
                className="w-full min-h-[48px] px-4 rounded-xl bg-gray-100 dark:bg-violet-400/10 text-base font-semibold text-black dark:text-white flex items-center justify-between"
              >
                <span>Muscles this workout works</span>
                <span className="text-sm">{loadMain.slice(0, 3).map(id => MUSCLE_LABEL[id]).join(', ')}{loadMain.length > 3 ? ` +${loadMain.length - 3}` : ''}</span>
              </button>
              <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${mapOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden"><div className="pt-3"><MuscleMap primary={loadMain} secondary={loadHelp} /></div></div>
              </div>
            </div>
          )}

          <div className="mb-3">
            <button
              onClick={() => setTargetOpen(o => !o)}
              aria-expanded={targetOpen}
              className="w-full min-h-[48px] px-4 rounded-xl border-2 border-primary text-base font-bold text-black dark:text-white flex items-center justify-center gap-2"
            >
              <Crosshair className="w-5 h-5 text-primary" aria-hidden="true" /> Add by muscle target
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${targetOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <div className="overflow-hidden">
                <div className="pt-3 space-y-3">
                  <p className="text-sm text-black dark:text-white">What are you training? Pick a target to see the drills that work it.</p>
                  <FocusChips value={focus} onChange={setFocus} allLabel="None" />
                  {focus && (
                    <div className="space-y-2">
                      {targetMatches.length > 0 && (
                        <button
                          onClick={() => targetMatches.forEach(addMatch)}
                          className="w-full min-h-[48px] rounded-xl bg-primary text-on-primary text-base font-bold"
                        >
                          Add all {targetMatches.length} {FOCUS_BY_ID[focus].label.toLowerCase()} exercise{targetMatches.length === 1 ? '' : 's'}
                        </button>
                      )}
                      {targetMatches.map(e => (
                        <div key={e.id} className="flex items-center gap-3 rounded-xl border border-gray-200 dark:border-violet-400/15 px-3 py-2">
                          <span className="flex-1 min-w-0">
                            <span className="block text-base font-semibold text-black dark:text-white truncate">{e.name}</span>
                            <span className="block text-sm text-black dark:text-white">{muscleInfo(e).primary.map(id => MUSCLE_LABEL[id]).join(', ')}</span>
                          </span>
                          <button onClick={() => addMatch(e)} aria-label={`Add ${e.name}`}
                            className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center flex-shrink-0">
                            <Plus className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                      {targetMatches.length === 0 && (
                        <p className="text-sm text-black dark:text-white">Everything in your library for this target is already in the workout.</p>
                      )}
                      {targetSuggestions.length > 0 && (
                        <>
                          <p className="text-base font-bold text-black dark:text-white pt-1">More to try</p>
                          {targetSuggestions.map(sg => (
                            <div key={sg.name} className="flex items-center gap-3 rounded-xl border border-dashed border-border-strong px-3 py-2">
                              <span className="flex-1 min-w-0">
                                <span className="block text-base font-semibold text-black dark:text-white truncate">{sg.name}</span>
                                <span className="block text-sm text-black dark:text-white">{sg.muscles.primary.map(id => MUSCLE_LABEL[id]).join(', ')}</span>
                              </span>
                              <button onClick={() => addExerciseToBuilder(sg.name, sg.type, { sets: 3 }, sg.muscles)} aria-label={`Add ${sg.name}`}
                                className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center flex-shrink-0">
                                <Plus className="w-5 h-5" />
                              </button>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex bg-gray-100 dark:bg-violet-400/10 rounded-xl p-1 mb-3">
            {[['list', 'Paste a list'], ['single', 'One at a time']].map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setBuilder(p => ({ ...p, mode }))}
                className={`flex-1 min-h-[40px] text-sm font-semibold rounded-lg ${
                  builder.mode === mode ? 'bg-white dark:bg-[#211b34] text-black dark:text-white shadow-sm' : 'text-black dark:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {builder.mode === 'list' ? (
            <div className="space-y-2">
              <textarea
                value={builder.bulkText}
                onChange={e => setBuilder(p => ({ ...p, bulkText: e.target.value }))}
                placeholder={'One exercise per line, or comma-separated:\nSquat\nLeg Press, Calf Raise'}
                rows={4}
                className={`${inputClass} resize-none`}
              />
              <div className="flex gap-2">
                <button
                  onClick={() => setBuilder(p => ({ ...p, bulkType: cycleExerciseType(p.bulkType) }))}
                  className="min-h-[48px] px-4 rounded-xl bg-gray-100 dark:bg-violet-400/10 text-base font-semibold text-black dark:text-white flex items-center gap-2 flex-shrink-0"
                  title="Tap to change type for the whole list"
                >
                  {(() => { const Icon = TYPE_META[builder.bulkType].icon; return <Icon className={`w-5 h-5 ${TYPE_META[builder.bulkType].iconText}`} />; })()}
                  {TYPE_META[builder.bulkType].label}
                  {builder.bulkType === 'bodyweight' && <Timer className="w-4 h-4 text-primary" aria-hidden="true" />}
                </button>
                <button
                  onClick={addBulkExercises}
                  disabled={!builder.bulkText.trim()}
                  className="flex-1 min-h-[48px] rounded-xl bg-primary text-on-primary text-base font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  <ClipboardList className="w-5 h-5" /> Add list
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
            <div className="flex gap-2">
              <input
                value={builder.draftName}
                onChange={e => setBuilder(p => ({ ...p, draftName: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && addDraftExercise()}
                placeholder="Exercise"
                className={`${inputClass} flex-1 min-w-0`}
              />
              <button
                onClick={() => setBuilder(p => ({ ...p, draftType: cycleExerciseType(p.draftType) }))}
                className="min-h-[48px] px-3 rounded-xl bg-gray-100 dark:bg-violet-400/10 text-sm font-semibold text-black dark:text-white flex items-center gap-1.5 flex-shrink-0"
              >
                {(() => { const Icon = TYPE_META[builder.draftType].icon; return <Icon className={`w-5 h-5 ${TYPE_META[builder.draftType].iconText}`} />; })()}
                {TYPE_META[builder.draftType].label}
                {builder.draftType === 'bodyweight' && <Timer className="w-4 h-4 text-primary" aria-hidden="true" />}
              </button>
              <button onClick={addDraftExercise} aria-label="Add exercise"
                className="w-12 min-h-[48px] rounded-xl bg-primary text-on-primary flex items-center justify-center flex-shrink-0">
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {exact && (
              <p className="text-sm text-black dark:text-white">
                Already in your library as <span className="font-bold">{exact.name}</span> — adding it reuses that exercise, so its history stays together.
              </p>
            )}
            {!exact && similar.length > 0 && (
              <div className="rounded-xl border border-warning p-2 space-y-1">
                <p className="text-sm font-semibold text-black dark:text-white">Similar exercises already in your library — use one to avoid a duplicate:</p>
                {similar.map(e => (
                  <button key={e.id} onClick={() => { addExerciseToBuilder(e.name, e.type, { sets: 3 }); setBuilder(p => ({ ...p, draftName: '' })); }}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-gray-100 dark:bg-violet-400/10 text-left text-base font-semibold text-black dark:text-white">
                    Use “{e.name}”
                  </button>
                ))}
              </div>
            )}
            {suggestions.length > 0 && (
              <div className="rounded-xl border border-gray-200 dark:border-violet-400/15 divide-y divide-gray-100 dark:divide-violet-400/15 overflow-hidden">
                {suggestions.map(e => (
                  <button key={e.id} onClick={() => { addExerciseToBuilder(e.name, e.type, { sets: 3 }); setBuilder(p => ({ ...p, draftName: '' })); }}
                    className="w-full min-h-[44px] px-3 flex items-center justify-between gap-2 text-left text-base text-black dark:text-white">
                    <span className="font-semibold truncate">{e.name}</span>
                    <span className="text-sm flex-shrink-0">{TYPE_META[e.type]?.label}</span>
                  </button>
                ))}
              </div>
            )}
            </div>
          )}
        </div>

        <button
          onClick={() => { saveTemplate(); setConfirmDelete(false); }}
          disabled={!builder.name.trim() || builder.exercises.length === 0}
          className="w-full min-h-[52px] rounded-xl bg-primary text-on-primary text-base font-bold disabled:opacity-40"
        >
          {editingTemplateId ? 'Save changes' : 'Create workout'}
        </button>

        {editingTemplateId && (
          <button
            onClick={() => {
              if (!confirmDelete) { setConfirmDelete(true); return; }
              deleteTemplate(editingTemplateId);
              close();
            }}
            className="w-full min-h-[48px] rounded-xl border border-red-500 text-black dark:text-white text-base font-semibold flex items-center justify-center gap-2"
          >
            <Trash2 className="w-5 h-5 text-danger" />
            {confirmDelete ? 'Tap again to delete this workout' : 'Delete workout'}
          </button>
        )}
      </div>
    </BottomSheet>
  );
}
