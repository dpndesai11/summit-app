import { useState } from 'react';
import { ArrowLeftRight, Plus, Check, Moon, ChevronDown, X, AlertTriangle, Lock, Unlock, Timer as TimerIcon, Activity } from 'lucide-react';
import { formatSwiss } from '../lib/model';
import { TYPE_META, parseExerciseItem } from '../lib/exercises';
import { canonicalName } from '../lib/library';
import { sessionKey, sessionSetCount, lastSetFor, plannedInputs, formatSetText } from '../lib/stats';
import Stepper from '../components/Stepper';
import SetDots from '../components/SetDots';
import TimerPanel from '../components/TimerPanel';
import HeatMapCard from '../components/HeatMapCard';
import BlockCheck from '../components/BlockCheck';
import { currentBlock, pendingCheck } from '../lib/block';
import { HeroCard, ProgressCard } from '../components/TodayDashboard';
import { todayProgress } from '../lib/today';
import { completedNames, templateForSession, workoutGroups } from '../lib/completion';

const card = 'bg-white dark:bg-[#211b34] rounded-2xl border border-gray-200 dark:border-violet-400/15';

// Today: the muscle heat map, then today's session(s) with
// the quick-list logging (Add set / Lock / Unlock / Complete), recovery cards for
// unfinished sessions, and the rest-day card. Text is plain black/white; state is
// shown with icons, dots and the violet accent.
export default function TodayTab({ w }) {
  // Which side a per-side drill is on (0 = first side, 1 = the other), per exercise.
  // Not saved: it only guides the set you are in the middle of.
  const [sideStep, setSideStep] = useState({});
  const {
    templates, strengthLogs, statsLogs, library, cardioLogs, sessions, strengthInputs, setStrengthInputs,
    cardioInputs, setCardioInputs, justLogged, expandedWorkouts, setExpandedWorkouts,
    dismissedStray, setDismissedStray, resumedStray, setResumedStray, todayISO, todayName,
    plannedTemplates, inputKey, straySessions, patchSession, addSet, addTimedSet,
    removeSetFromSession, lockExercise, unlockExercise, completeWorkout, discardSession,
    logCardioFromPlan, timer, setCardioForm, setCardioSheetOpen, getWorkoutDuration, recallWorkout,
  } = w;

  const block = currentBlock(w.trainingBlocks, todayISO);
  const check = pendingCheck(block, todayISO);
  // The run and legs days wait for the answer; other sessions are unaffected.
  const held = Boolean(check) && (todayName === 'Thursday' || todayName === 'Friday');
  const inBlock = block && block.start <= todayISO && todayISO <= block.end;

  const renderExerciseCard = (session, template, ex) => {
    const sKey = sessionKey(session);
    const k = inputKey(sKey, ex.name);
    const logged = justLogged[k];
    const meta = TYPE_META[ex.type] || TYPE_META.weight;
    const Icon = meta.icon;
    const p = parseExerciseItem(ex);

    if (ex.type === 'cardio') {
      return (
        <div key={k} className={`${card} p-4`}>
          <div className="flex items-start gap-2.5 mb-3">
            <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${meta.iconText}`} />
            <span className="flex-1 min-w-0 text-base font-bold text-black dark:text-white">{p.label}</span>
            <span className="text-sm font-semibold text-black dark:text-white flex-shrink-0">Cardio</span>
          </div>
          {ex.note && <p className="text-base text-black dark:text-white mb-3">{ex.note}</p>}
          <div className="flex items-end gap-3">
            <Stepper label="Minutes" value={cardioInputs[k] ?? ex.minutes ?? 30} step={5}
              onChange={v => setCardioInputs(prev => ({ ...prev, [k]: v }))} />
            <button
              onClick={() => logCardioFromPlan(sKey, ex.name, ex.minutes)}
              className={`h-12 px-6 rounded-xl text-base font-bold transition-colors flex items-center gap-1.5 ${
                logged ? 'bg-success text-on-primary animate-success-pulse' : 'bg-primary text-on-primary'
              }`}
            >
              {logged ? <Check className="w-5 h-5" /> : null}
              {logged ? 'Logged' : 'Log'}
            </button>
          </div>
        </div>
      );
    }

    const isBodyweight = ex.type === 'bodyweight';
    const exSession = session.exercises[ex.name] || { sets: [], locked: false };
    const setCount = exSession.sets.length;
    const isLocked = exSession.locked;
    const isActive = session.activeExercise === ex.name && !isLocked;
    const hold = isBodyweight && p.holdSeconds ? { seconds: p.holdSeconds, perSide: p.perSide } : null;

    if (isLocked) {
      return (
        <div key={k} className={`${card} p-4`}>
          <div className="flex items-center gap-2.5">
            <Check className="w-5 h-5 text-success flex-shrink-0" />
            <span className="flex-1 min-w-0 text-base font-bold text-black dark:text-white truncate">{p.label}</span>
            <button
              onClick={() => unlockExercise(session, ex.name)}
              className="min-h-[40px] px-3 rounded-full bg-primary-soft text-sm font-semibold text-black dark:text-white flex items-center gap-1.5 flex-shrink-0"
            >
              <Unlock className="w-4 h-4" /> Unlock
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {exSession.sets.map(s => (
              <span key={s.setNumber} className="text-sm font-medium bg-gray-100 dark:bg-violet-400/10 rounded-full px-3 py-1 text-black dark:text-white">
                {formatSetText(s, isBodyweight)}
              </span>
            ))}
          </div>
        </div>
      );
    }

    if (!isActive) {
      return (
        <button
          key={k}
          onClick={() => patchSession(sKey, s => ({ ...s, activeExercise: ex.name }))}
          className={`${card} w-full text-left p-4 min-h-[64px] border-dashed`}
        >
          <div className="flex items-center gap-3">
            <Icon className={`w-5 h-5 flex-shrink-0 ${meta.iconText}`} />
            <span className="flex-1 min-w-0">
              <span className="block text-base font-semibold text-black dark:text-white truncate">{p.label}</span>
              {p.prescription && <span className="block text-sm text-black dark:text-white">{p.prescription}</span>}
            </span>
            <SetDots done={setCount} total={p.sets} />
          </div>
        </button>
      );
    }

    const last = lastSetFor(canonicalName(library, ex.name), statsLogs);
    const inp = strengthInputs[k] || plannedInputs(isBodyweight, last, ex);
    const setInp = (field, v) => setStrengthInputs(prev => ({ ...prev, [k]: { ...inp, [field]: v } }));
    const timerHere = timer.timer && timer.timer.key === k ? timer.timer : null;
    // Rep drills done one side then the other ("10/side") step through Left → Next side → Right → Log.
    const sided = p.perSide && !(isBodyweight && hold);
    const step = sideStep[k] || 0;
    return (
      <div key={k} className={`bg-white dark:bg-[#211b34] rounded-2xl border-2 p-4 ${meta.cardBorder}`}>
        <div className="flex items-start gap-2.5 mb-1">
          <Icon className={`w-5 h-5 mt-1 flex-shrink-0 ${meta.iconText}`} />
          <span className="flex-1 min-w-0">
            <span className="block text-lg font-bold text-black dark:text-white">{p.label}</span>
            {p.prescription && <span className="block text-base text-black dark:text-white">{p.prescription}</span>}
            {p.note && <span className="block text-sm text-black dark:text-white">{p.note}</span>}
          </span>
          <SetDots done={setCount} total={p.sets} />
        </div>
        {last && (
          <div className="text-sm text-black dark:text-white mb-3 ml-[30px]">
            Last time: <span className="font-semibold">{formatSetText(last, isBodyweight)}</span>
          </div>
        )}

        {setCount > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {exSession.sets.map((s, i) => (
              <span key={s.setNumber} className="text-sm font-medium bg-gray-100 dark:bg-violet-400/10 rounded-full pl-3 pr-1 py-1 text-black dark:text-white flex items-center gap-1">
                {formatSetText(s, isBodyweight)}
                <button onClick={() => removeSetFromSession(session, ex.name, i)} aria-label={`Remove set ${s.setNumber}`}
                  className="w-7 h-7 flex items-center justify-center text-black dark:text-white active:text-danger">
                  <X className="w-4 h-4" />
                </button>
              </span>
            ))}
          </div>
        )}

        {isBodyweight && (timerHere ? (
          <TimerPanel
            t={timerHere}
            remaining={timer.remaining}
            api={timer}
            onLog={(seconds, perSide) => addTimedSet(session, ex, seconds, perSide)}
          />
        ) : (
          <button
            onClick={() => timer.openTimer({ key: k, label: p.label, seconds: hold?.seconds ?? 30, perSide: hold?.perSide })}
            className="w-full min-h-[48px] mb-3 rounded-xl border border-border-strong text-base font-semibold text-black dark:text-white flex items-center justify-center gap-2"
          >
            <TimerIcon className="w-5 h-5 text-primary" />
            {hold ? `Timer · ${hold.seconds}s${hold.perSide ? ' per side' : ''}` : 'Timer'}
          </button>
        ))}

        {!(hold && isBodyweight) && (
          <div className="flex gap-2 mb-3">
            {!isBodyweight && (
              <Stepper label="Weight" unit="kg" value={inp.weight} step={2.5} onChange={v => setInp('weight', v)} />
            )}
            <Stepper label="Reps" value={inp.reps} onChange={v => setInp('reps', v)} />
          </div>
        )}
        {sided && (
          <div className="mb-3 rounded-xl border-2 border-primary px-3 py-2 flex items-center justify-between gap-2" aria-live="polite">
            <span className="text-base font-bold text-black dark:text-white">
              {step === 0 ? 'Left side' : 'Right side'}
            </span>
            <span className="text-sm text-black dark:text-white">
              {step === 0 ? 'Do your reps, then tap Next side' : 'Now the other side, then log the set'}
            </span>
          </div>
        )}
        <div className="flex gap-2">
          {!(hold && isBodyweight) && (
            <button
              onClick={() => {
                if (!sided) { addSet(session, ex); return; }
                if (step === 0) { setSideStep(prev => ({ ...prev, [k]: 1 })); return; }
                addSet(session, ex);
                setSideStep(prev => ({ ...prev, [k]: 0 }));
              }}
              className={`flex-1 min-h-[52px] rounded-xl text-base font-bold text-white flex items-center justify-center gap-2 ${meta.logBtn}`}
            >
              {!sided ? <><Plus className="w-5 h-5" /> Add set</>
                : step === 0 ? <><ArrowLeftRight className="w-5 h-5" /> Next side</>
                : <><Check className="w-5 h-5" /> Log set</>}
            </button>
          )}
          {sided && step === 1 && (
            <button
              onClick={() => setSideStep(prev => ({ ...prev, [k]: 0 }))}
              aria-label="Back to the first side"
              className="min-h-[52px] px-4 rounded-xl text-base font-bold bg-gray-100 dark:bg-violet-400/10 text-black dark:text-white"
            >
              Back
            </button>
          )}
          <button
            onClick={() => lockExercise(session, template, ex.name)}
            disabled={setCount === 0}
            className="flex-1 min-h-[52px] rounded-xl text-base font-bold bg-gray-900 dark:bg-white text-white dark:text-black disabled:opacity-40 flex items-center justify-center gap-2"
          >
            <Lock className="w-5 h-5" /> Lock set
          </button>
        </div>
      </div>
    );
  };

  const renderWorkoutCard = (session, { stray = false } = {}) => {
    const sKey = sessionKey(session);
    const template = templateForSession(session, templates);
    const editing = Boolean(session.recalled);
    const expanded = !!expandedWorkouts[sKey];
    const gymCount = template.exercises.filter(e => e.type !== 'cardio').length;
    const lockedCount = template.exercises.filter(e => session.exercises[e.name]?.locked).length;
    const setCount = sessionSetCount(session);

    return (
      <div key={sKey}>
        <button
          onClick={() => setExpandedWorkouts(prev => ({ ...prev, [sKey]: !expanded }))}
          aria-expanded={expanded}
          className={`block w-full text-left rounded-3xl ${stray ? 'ring-2 ring-warning' : ''}`}
        >
          <HeroCard
            eyebrow={editing ? `Editing · ${formatSwiss(session.date)}`
              : stray ? `Resumed · ${formatSwiss(session.date)}` : `Today’s workout · ${todayName}`}
            title={template.name}
            detail={[
              `${template.exercises.length} exercises`,
              stray ? null : `${getWorkoutDuration(todayName, template.name)} min`,
              setCount > 0 ? `${setCount} sets logged` : null,
              lockedCount > 0 ? `${lockedCount}/${gymCount} done` : null,
            ].filter(Boolean).join(' · ')}
            action={<>
              {expanded ? 'Hide exercises' : editing ? 'Show exercises' : setCount > 0 ? 'Continue workout' : 'Start workout'}
              <ChevronDown className={`w-5 h-5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </>}
          />
        </button>
        <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <div className="overflow-hidden">
            <div className="space-y-3 bg-transparent pt-3">
              {template.exercises.map(ex => renderExerciseCard(session, template, ex))}
              <button
                onClick={() => completeWorkout(session)}
                className="w-full min-h-[56px] rounded-xl text-base font-bold bg-success text-on-primary active:bg-success/90 flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" /> {editing ? 'Save changes' : 'Complete workout'}
              </button>
              {editing && (
                <>
                  <p className="text-sm text-black dark:text-white">Unlock an exercise to change its sets. Your saved log stays as it was until you save.</p>
                  <button
                    onClick={() => discardSession(session)}
                    className="w-full min-h-[48px] rounded-xl bg-gray-100 dark:bg-violet-400/10 text-base font-bold text-black dark:text-white"
                  >
                    Cancel edit
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const visibleStrays = straySessions.filter(s => !dismissedStray[sessionKey(s)]);
  const resumedSessions = straySessions.filter(s => resumedStray[sessionKey(s)]);
  const todaySessions = plannedTemplates
    .map(tpl => sessions.find(s => s.date === todayISO && s.templateName === tpl.name))
    .filter(Boolean);
  const completed = completedNames(strengthLogs, todayISO);
  const progress = todayProgress(plannedTemplates, sessions, strengthLogs, cardioLogs, todayISO, completed);
  // Completed workouts whose card has gone: named on the progress card, with a way back in.
  const finishedNames = plannedTemplates.map(t => t.name).filter(name => completed.has(name)
    && !sessions.some(s => s.date === todayISO && s.templateName === name));
  const editFinished = (name) => {
    const group = workoutGroups(strengthLogs.filter(l => l.date === todayISO), templates).filter(g => g.name === name).pop();
    if (group) recallWorkout(group);
  };
  const progressCard = progress.total > 0 && (
    <ProgressCard progress={progress} finished={finishedNames} onEdit={editFinished} />
  );
  const allDone = progress.total > 0 && progress.percent === 100;
  const cardioOnlyTemplates = plannedTemplates.filter(
    tpl => !tpl.exercises.some(e => e.type !== 'cardio')
  );

  return (
    <div className="space-y-4">
      {visibleStrays.filter(s => !resumedStray[sessionKey(s)]).map(s => {
        const sKey = sessionKey(s);
        return (
          <div key={sKey} className="bg-warning/10 border border-warning rounded-2xl p-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-warning mt-0.5 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-base font-bold text-black dark:text-white">{s.templateName} · {formatSwiss(s.date)}</div>
                <div className="text-sm text-black dark:text-white">{s.recalled ? 'You were editing this saved workout. Changes aren’t saved yet.' : `${sessionSetCount(s)} sets logged, never completed.`}</div>
              </div>
              <button
                onClick={() => setDismissedStray(prev => ({ ...prev, [sKey]: true }))}
                className="w-10 h-10 -mt-1 -mr-1 flex items-center justify-center text-black dark:text-white flex-shrink-0"
                aria-label="Dismiss"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => {
                  setResumedStray(prev => ({ ...prev, [sKey]: true }));
                  setExpandedWorkouts(prev => ({ ...prev, [sKey]: true }));
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-primary text-on-primary text-base font-bold"
              >
                {s.recalled ? 'Keep editing' : 'Resume'}
              </button>
              <button
                onClick={() => discardSession(s)}
                className="flex-1 min-h-[44px] rounded-xl bg-white dark:bg-[#211b34] border border-warning text-black dark:text-white text-base font-bold"
              >
                {s.recalled ? 'Cancel edit' : 'Discard'}
              </button>
            </div>
          </div>
        );
      })}

      <HeatMapCard strengthLogs={strengthLogs} sessions={sessions} library={library} todayISO={todayISO} />

      {allDone && progressCard}

      {check && <BlockCheck w={w} block={block} monday={check} />}

      {resumedSessions.map(s => renderWorkoutCard(s, { stray: true }))}

      {!held && todaySessions.map(s => renderWorkoutCard(s))}

      {inBlock && plannedTemplates.length > 0 && block.rules?.length > 0 && (
        <ul className={`${card} p-4 space-y-1 text-base text-black dark:text-white list-disc pl-8`} aria-label="Block rules">
          {block.rules.map(rule => <li key={rule}>{rule}</li>)}
        </ul>
      )}

      {!held && cardioOnlyTemplates.map(tpl => {
        const pseudo = { date: todayISO, templateName: tpl.name, exercises: {}, activeExercise: null };
        return (
          <div key={tpl.name} className="space-y-3">
            <HeroCard
              eyebrow={`Today’s workout · ${todayName}`}
              title={tpl.name}
              detail={`${tpl.exercises.length === 1 ? 'Cardio' : `${tpl.exercises.length} cardio exercises`} · ${getWorkoutDuration(todayName, tpl.name)} min`}
            />
            {tpl.exercises.map(ex => renderExerciseCard(pseudo, tpl, ex))}
          </div>
        );
      })}

      {plannedTemplates.length === 0 && resumedSessions.length === 0 && (
        <div className={`${card} !rounded-3xl p-6 text-center`}>
          <Moon className="w-7 h-7 text-primary mx-auto mb-2" />
          <div className="text-lg font-bold text-black dark:text-white">Rest day</div>
          <div className="text-base text-black dark:text-white mt-1">Nothing scheduled for {todayName}. Recovery counts too.</div>
        </div>
      )}

      <button
        onClick={() => {
          setCardioForm(prev => ({ ...prev, routeId: '' }));
          setCardioSheetOpen(true);
        }}
        className="w-full min-h-[52px] rounded-full border border-dashed border-primary-mid text-base font-bold text-black dark:text-white flex items-center justify-center gap-2"
      >
        <Activity className="w-5 h-5 text-primary" /> Log cardio
      </button>

      {!allDone && progressCard}
    </div>
  );
}
