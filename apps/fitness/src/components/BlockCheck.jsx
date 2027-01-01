import { holdWeek } from '../lib/block';

// Nothing progresses until this is answered.
export default function BlockCheck({ w, block, monday }) {
  const { weekPlans, updateWeekPlans, trainingBlocks, updateTrainingBlocks, showToast } = w;
  const answer = (value) => {
    if (value === 'repeat') updateWeekPlans(holdWeek(weekPlans, block.ladderWeeks || [], monday));
    updateTrainingBlocks(trainingBlocks.map(b => (b.id === block.id ? { ...b, checks: { ...b.checks, [monday]: value } } : b)));
    showToast(value === 'repeat' ? 'Repeating last week' : 'Progressing this week');
  };
  return (
    <div className="rounded-2xl border-2 border-warning bg-warning/10 p-4" role="group" aria-label="Weekly check">
      <h2 className="text-lg font-bold text-black dark:text-white">Before this week’s run and legs</h2>
      <p className="text-base text-black dark:text-white mt-1">{block.checkQuestion || 'Ready to progress?'}</p>
      <div className="flex gap-2 mt-3">
        <button onClick={() => answer('progress')} className="flex-1 min-h-[52px] rounded-xl bg-primary text-on-primary text-base font-bold">Progress</button>
        <button onClick={() => answer('repeat')} className="flex-1 min-h-[52px] rounded-xl bg-white dark:bg-[#211b34] border border-warning text-black dark:text-white text-base font-bold">Repeat last week</button>
      </div>
    </div>
  );
}
