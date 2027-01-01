import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Ellipsis, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { CollapsibleCard } from '@summit/core';
import { BottomSheet } from '@summit/core';
import DaySheet from '../components/DaySheet';
import CopyWeekSheet from '../components/CopyWeekSheet';
import { blockMondays, currentBlock } from '../lib/block';
import RouteThumb from '../components/RouteThumb';
import TemplateSheet from '../components/TemplateSheet';
import ExerciseLibrary from '../components/ExerciseLibrary';
import TrainingWeeks, { TypeBadge, WeekSheet } from '../components/TrainingWeeks';
import BlockBanner from '../components/BlockBanner';
import { mondayOf } from '../lib/stats';
import { actualKm, removeWeek, shiftISO, upsertWeeks, weekFor } from '../lib/training';
import { DAYS, DEFAULT_PLAN, REST_WEEK, dayList, formatShortDate } from '../lib/model';
import { parseExercise } from '../lib/exercises';
import { routeDistanceKm } from '../lib/geo';

// "Default" / "Rest week" replace the whole weekly plan, so they live behind a
// menu with a confirm step instead of sitting next to the plan as one-tap buttons.
function ResetWeekSheet({ open, onClose, onApply, options, title }) {
  const [pending, setPending] = useState(null);
  const close = () => { setPending(null); onClose(); };
  const chosen = options.find(o => o.id === pending);
  return (
    <BottomSheet open={open} onClose={close} title={title}>
      {!chosen ? (
        <div className="space-y-2 pb-2">
          {options.map(o => (
            <button key={o.id} onClick={() => (o.run ? (close(), o.run()) : setPending(o.id))}
              className="w-full text-left min-h-[56px] px-4 py-2 rounded-xl border border-gray-200 dark:border-violet-400/15 text-black dark:text-white">
              <span className="block text-base font-bold">{o.label}</span>
              <span className="block text-sm">{o.hint}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3 pb-2">
          <p className="text-base text-black dark:text-white">{chosen.confirm}</p>
          <button onClick={() => { onApply(chosen); close(); }}
            className="w-full min-h-[52px] rounded-xl bg-primary text-on-primary text-base font-bold">
            {chosen.cta || 'Replace plan'}
          </button>
          <button onClick={() => setPending(null)}
            className="w-full min-h-[48px] rounded-xl bg-gray-100 dark:bg-violet-400/10 text-base font-semibold text-black dark:text-white">
            Back
          </button>
        </div>
      )}
    </BottomSheet>
  );
}

// Plan: a compact week list (tap a day to edit it in a sheet), the workout
// templates as cards (tap one to edit it in a sheet), and saved routes.
// "8–14 Feb", or "29 Jan – 4 Feb" across two months.
const weekRange = (monday) => {
  const sunday = shiftISO(monday, 6);
  return monday.slice(5, 7) === sunday.slice(5, 7)
    ? `${Number(monday.slice(8))}–${formatShortDate(sunday)}`
    : `${formatShortDate(monday)} – ${formatShortDate(sunday)}`;
};

export default function PlanTab({ w, openDay, setOpenDay }) {
  const {
    templates, plan, routes, todayName, updatePlan, setBuilderOpen, startEditTemplate,
    setPlannerOpen, deleteRoute, startEditRoute, planWeek, setPlanWeek, weekPlans, trainingWeeks, todayISO,
    planFor, defaultPlan, updateWeekPlans, resetViewedWeekToDefault, updateTrainingWeeks, cardioLogs,
  } = w;
  const [resetOpen, setResetOpen] = useState(false);
  const isDefault = planWeek === 'default';
  const [editingWeek, setEditingWeek] = useState(null);
  const [weeksOpen, setWeeksOpen] = useState(false);
  const [copyFrom, setCopyFrom] = useState(null);
  const block = currentBlock(w.trainingBlocks, todayISO);
  // Dates a session can be moved to, or share a workout with.
  const mondays = isDefault ? [] : [...new Set([
    ...(block && block.end >= todayISO ? blockMondays(block) : []),
    shiftISO(planWeek, -7), planWeek, shiftISO(planWeek, 7),
  ])].sort();
  // The default plan has no date, so it edits the workout itself.
  const editTemplate = (name) => {
    setOpenDay(null);
    const t = templates.find(x => x.name === name);
    if (t) startEditTemplate(t);
  };
  const thisMonday = mondayOf(todayISO);
  const viewedWeek = isDefault ? null : weekFor(trainingWeeks, planWeek);
  const hasOwnPlan = !isDefault && Boolean(weekPlans[planWeek]);
  const stepWeek = (n) => setPlanWeek(shiftISO(isDefault ? thisMonday : planWeek, 7 * n));
  const weekLabel = isDefault ? 'Default plan'
    : planWeek === thisMonday ? 'This week'
    : weekRange(planWeek);
  const resetOptions = isDefault
    ? [
        { id: 'default', label: 'Starter plan', hint: 'Lower / Upper / Lower on Mon, Wed, Fri', plan: DEFAULT_PLAN,
          confirm: 'This replaces the default weekly plan with “Starter plan”. Weeks that have their own plan are not affected. Workout times are kept.' },
        { id: 'rest', label: 'Rest week', hint: 'Clears every day', plan: REST_WEEK,
          confirm: 'This clears every day of the default weekly plan. Weeks that have their own plan are not affected.' },
      ]
    : [
        hasOwnPlan && { id: 'usedefault', label: 'Use the default plan', hint: 'Drops this week’s own plan', action: 'default',
          confirm: 'This week goes back to following the default plan.', cta: 'Use default' },
        { id: 'copyprev', label: 'Copy last week’s plan', hint: 'Same sessions as the week before', action: 'copy',
          confirm: 'This replaces this week’s sessions with last week’s.', cta: 'Copy plan' },
        { id: 'rest', label: 'Make it a rest week', hint: 'Clears every day', plan: REST_WEEK,
          confirm: 'This clears every session in this week.', cta: 'Clear week' },
      ].filter(Boolean);
  const weekOptions = [
    !isDefault && { id: 'copyto', label: 'Copy this week to…', hint: 'Pick which weeks get the same plan', run: () => setCopyFrom(planWeek) },
    { id: 'weeks', label: 'All training weeks', hint: 'Plan weeks ahead, targets and block notes', run: () => setWeeksOpen(true) },
    ...resetOptions,
  ].filter(Boolean);
  const km = isDefault ? 0 : actualKm(cardioLogs, planWeek);
  const applyReset = (o) => {
    if (o.action === 'default') resetViewedWeekToDefault();
    else if (o.action === 'copy') updateWeekPlans({ ...weekPlans, [planWeek]: planFor(shiftISO(planWeek, -7)) });
    else updatePlan(o.plan);
  };

  return (
    <div className="space-y-6">
      <BlockBanner w={w} onEditWeek={() => setPlanWeek(thisMonday)} />
      {/* One card: the week picker sits on the days it controls. */}
      <section className="bg-white dark:bg-[#211b34] rounded-2xl border border-gray-200 dark:border-violet-400/15 overflow-hidden">
        <div className="flex items-start gap-2 pl-4 pr-2 pt-2">
          <div className="flex-1 min-w-0 pt-1">
            <h2 className="text-lg font-bold text-black dark:text-white">Weekly plan</h2>
            <div className="text-sm text-black dark:text-white flex items-center gap-2 flex-wrap">
              {!isDefault && (
                <button
                  onClick={() => setEditingWeek(viewedWeek || { weekStart: planWeek, type: 'load', label: '', targetKm: null, note: '' })}
                  aria-label="Change the week type"
                  className="min-h-[36px] px-2.5 rounded-full bg-gray-100 dark:bg-violet-400/10 flex items-center gap-1.5">
                  {viewedWeek ? <TypeBadge type={viewedWeek.type} /> : <span className="text-sm font-bold">Set week type</span>}
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
              {viewedWeek?.targetKm ? <span className="tabular-nums">{Math.round(km * 10) / 10} / {viewedWeek.targetKm} km</span> : null}
              {isDefault ? 'Used by weeks without their own plan' : hasOwnPlan ? 'Its own plan' : 'Following the default plan'}
            </div>
          </div>
          <button onClick={() => setResetOpen(true)} aria-label="Week options"
            className="w-11 h-11 flex items-center justify-center text-black dark:text-white">
            <Ellipsis className="w-6 h-6" />
          </button>
        </div>
        <div className="flex items-center gap-1 px-1 py-2 border-b border-gray-200 dark:border-violet-400/15">
          <button onClick={() => stepWeek(-1)} aria-label="Previous week"
            className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl text-black dark:text-white active:bg-primary-soft">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button onClick={() => setPlanWeek(thisMonday)} aria-pressed={!isDefault}
            className={`flex-1 min-w-0 min-h-[44px] rounded-xl text-sm font-bold text-black dark:text-white truncate ${!isDefault ? 'bg-primary-soft border-2 border-primary' : 'bg-gray-100 dark:bg-violet-400/10'}`}>
            {isDefault ? 'This week' : weekLabel}
          </button>
          <button onClick={() => setPlanWeek('default')} aria-pressed={isDefault}
            className={`flex-1 min-w-0 min-h-[44px] rounded-xl text-sm font-bold text-black dark:text-white truncate ${isDefault ? 'bg-primary-soft border-2 border-primary' : 'bg-gray-100 dark:bg-violet-400/10'}`}>
            Default plan
          </button>
          <button onClick={() => stepWeek(1)} aria-label="Next week"
            className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-xl text-black dark:text-white active:bg-primary-soft">
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-violet-400/15">
          {DAYS.map(day => {
            const assigned = dayList(plan[day]);
            const isToday = day === todayName && planWeek === thisMonday;
            // The default plan repeats every week, so only real weeks get dates.
            const date = isDefault ? null : formatShortDate(shiftISO(planWeek, DAYS.indexOf(day)));
            return (
              <button
                key={day}
                onClick={() => setOpenDay(day)}
                aria-label={`Edit ${day}`}
                className={`w-full flex items-center gap-3 px-4 py-3 min-h-[56px] text-left ${isToday ? 'bg-primary-soft' : ''}`}
              >
                <span className="w-14 flex-shrink-0">
                  <span className={`block text-base text-black dark:text-white ${isToday ? 'font-bold' : 'font-semibold'}`}>{day.slice(0, 3)}</span>
                  {date && <span className="block text-xs text-black dark:text-white whitespace-nowrap">{date}</span>}
                  {isToday && <span className="block text-xs font-bold text-primary">Today</span>}
                </span>
                <span className="flex-1 min-w-0 flex flex-wrap gap-1.5">
                  {assigned.length === 0 ? (
                    <span className="text-base text-black dark:text-white">Rest</span>
                  ) : assigned.map(name => (
                    <span key={name} className="text-sm font-medium text-black dark:text-white bg-primary-soft rounded-full px-3 py-1">
                      {name}
                    </span>
                  ))}
                </span>
                <ChevronRight className="w-5 h-5 text-black dark:text-white flex-shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-black dark:text-white">Workouts</h2>
          <button onClick={() => setBuilderOpen(true)}
            className="min-h-[40px] px-4 rounded-full bg-primary text-on-primary text-sm font-bold flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> New
          </button>
        </div>
        {templates.length === 0 ? (
          <p className="text-base text-black dark:text-white py-4 text-center">No workouts yet — create one.</p>
        ) : (
          <div className="space-y-2">
            {templates.map(t => {
              const labels = t.exercises.map(e => parseExercise(e.name).label);
              const shown = labels.slice(0, 3);
              return (
                <button
                  key={t.id}
                  onClick={() => startEditTemplate(t)}
                  aria-label={`Edit ${t.name}`}
                  className="w-full text-left bg-white dark:bg-[#211b34] rounded-2xl border border-gray-200 dark:border-violet-400/15 px-4 py-3 flex items-center gap-3"
                >
                  <span className="flex-1 min-w-0">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-base font-bold text-black dark:text-white truncate">{t.name}</span>
                      <span className="text-sm font-medium text-black dark:text-white flex-shrink-0">
                        {t.exercises.length} exercise{t.exercises.length === 1 ? '' : 's'}
                      </span>
                    </span>
                    <span className="block text-sm text-black dark:text-white truncate">
                      {shown.join(' · ')}{labels.length > shown.length ? ` · +${labels.length - shown.length} more` : ''}
                    </span>
                  </span>
                  <ChevronRight className="w-5 h-5 text-black dark:text-white flex-shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      <CollapsibleCard
        title="Routes"
        badge={routes.length > 0 ? `${routes.length}` : null}
        actions={
          <button onClick={() => setPlannerOpen(true)}
            className="min-h-[36px] px-3 rounded-full bg-primary text-on-primary text-sm font-bold flex items-center gap-1.5">
            <MapPin className="w-4 h-4" /> Plan route
          </button>
        }
      >
        {routes.length === 0 ? (
          <p className="text-base text-black dark:text-white text-center py-2">
            No routes yet — plan one to make logging repeat runs a two-tap action.
          </p>
        ) : (
          <div className="space-y-2">
            {routes.map(r => (
              <div key={r.id} className="flex items-center gap-3 border border-gray-200 dark:border-violet-400/15 rounded-xl p-2.5">
                <RouteThumb waypoints={r.waypoints} />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-semibold text-black dark:text-white truncate">{r.name}</div>
                  <div className="text-sm text-black dark:text-white">
                    {r.activity} · {routeDistanceKm(r).toFixed(2)} km · {r.waypoints.length} points
                  </div>
                </div>
                <button onClick={() => startEditRoute(r)} aria-label={`Edit ${r.name}`}
                  className="w-11 h-11 flex items-center justify-center text-black dark:text-white active:text-primary flex-shrink-0">
                  <Pencil className="w-5 h-5" />
                </button>
                <button onClick={() => deleteRoute(r.id)} aria-label={`Delete ${r.name}`}
                  className="w-11 h-11 flex items-center justify-center text-black dark:text-white active:text-danger flex-shrink-0">
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </CollapsibleCard>

      <DaySheet key={`${planWeek}-${openDay}`} w={w} day={openDay} monday={isDefault ? null : planWeek} mondays={mondays}
        onClose={() => setOpenDay(null)} onEditTemplate={editTemplate} />
      <TrainingWeeks w={w} open={weeksOpen} onClose={() => setWeeksOpen(false)} />
      <WeekSheet
        week={editingWeek}
        onClose={() => setEditingWeek(null)}
        onSave={(next) => updateTrainingWeeks(upsertWeeks(trainingWeeks, [next]))}
        onDelete={editingWeek && weekFor(trainingWeeks, editingWeek.weekStart) ? (start) => updateTrainingWeeks(removeWeek(trainingWeeks, start)) : null}
      />
      {copyFrom && <CopyWeekSheet w={w} from={copyFrom} onClose={() => setCopyFrom(null)} />}
      <TemplateSheet w={w} />
      <ExerciseLibrary w={w} />

      <ResetWeekSheet open={resetOpen} onClose={() => setResetOpen(false)} onApply={applyReset} options={weekOptions} title={isDefault ? 'Default plan' : 'This week’s plan'} />
    </div>
  );
}
