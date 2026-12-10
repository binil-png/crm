import { Trash2 } from 'lucide-react';
import { groupStageHistory, pipelineColor } from '../../utils/constants';

const CATEGORY_STYLE = {
  'To Qualify': {
    dot: 'bg-violet-500 ring-violet-200',
    node: 'ring-violet-400',
    line: 'border-violet-200',
    title: 'text-violet-800',
    chip: 'bg-violet-50 text-violet-800',
  },
  Qualified: {
    dot: 'bg-emerald-500 ring-emerald-200',
    node: 'ring-emerald-400',
    line: 'border-emerald-200',
    title: 'text-emerald-800',
    chip: 'bg-emerald-50 text-emerald-800',
  },
  Other: {
    dot: 'bg-slate-400 ring-slate-200',
    node: 'ring-slate-400',
    line: 'border-slate-200',
    title: 'text-slate-700',
    chip: 'bg-slate-100 text-slate-700',
  },
};

export default function LeadHistoryTree({ comments, currentStatus, canDelete, busy, onDelete }) {
  const groups = groupStageHistory(comments, currentStatus);

  return (
    <ol className="space-y-1">
      {groups.map((group) => {
        const style = CATEGORY_STYLE[group.label] || CATEGORY_STYLE.Other;
        const stageCount = group.statuses.reduce((sum, item) => sum + item.stages.length, 0);
        return (
          <li key={group.label} className="relative">
            <div className="flex items-center gap-2">
              <span className={`h-3 w-3 shrink-0 rounded-full ring-4 ${style.dot}`} />
              <h3 className={`text-sm font-semibold ${style.title}`}>{group.label}</h3>
              <span className={`rounded-full px-2 py-0.5 text-[11px] ${style.chip}`}>
                {stageCount} {stageCount === 1 ? 'stage' : 'stages'}
              </span>
            </div>
            <div className={`ml-[5px] border-l-2 ${style.line} pb-4 pl-5`}>
              {group.statuses.length === 0 ? (
                <p className="py-2 text-sm text-slate-400">No stages yet</p>
              ) : (
                group.statuses.map((entry) => (
                  <div key={entry.status} className="relative pt-3">
                    <span className={`absolute -left-[27px] top-4 h-2.5 w-2.5 rounded-full bg-white ring-2 ${style.node}`} />
                    <p
                      className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${pipelineColor(entry.status)}`}
                    >
                      {entry.status}
                    </p>
                    <ul className={`ml-1 mt-2 border-l ${style.line} pl-4`}>
                      {entry.stages.map((stage) => (
                        <li key={stage.num} className="relative py-1.5">
                          <span className="absolute -left-[21px] top-2.5 h-1.5 w-1.5 rounded-full bg-slate-400" />
                          <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                  Stage {stage.num}
                                </p>
                                {stage.status ? (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${pipelineColor(stage.status)}`}
                                  >
                                    {stage.status}
                                  </span>
                                ) : null}
                                {stage.isStatusChange ? (
                                  <span className="text-[11px] font-medium text-slate-500">Status change</span>
                                ) : null}
                              </div>
                              <p className="text-sm text-slate-800">{stage.message || '—'}</p>
                            </div>
                            {canDelete ? (
                              <button
                                type="button"
                                title="Delete comment"
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                                disabled={busy}
                                onClick={() => onDelete(stage)}
                              >
                                <Trash2 size={14} />
                              </button>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
