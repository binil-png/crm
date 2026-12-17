import { useMemo, useState } from 'react';
import useNow from '../../hooks/useNow';
import {
  PIPELINE_STATUSES,
  STATUS_OPT_GROUPS,
  VISIBLE_PIPELINE_STATUSES,
  formatScheduleRelative,
  getCallScheduleState,
  getLeadScheduleAt,
} from '../../utils/constants';

const pad = (n) => String(n).padStart(2, '0');

const formatCallTime12h = (value) => {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const hours = date.getHours();
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${hour12}:${pad(date.getMinutes())} ${period}`;
};

const GROUPS = [
  { id: 'overdue', label: 'Overdue', empty: 'No overdue calls.' },
  { id: 'soon', label: 'Starting soon', empty: 'No calls in the next 5 minutes.' },
  { id: 'upcoming', label: 'Upcoming', empty: 'No upcoming calls.' },
];

const tone = {
  overdue: 'border-rose-200 bg-rose-50',
  soon: 'border-amber-200 bg-amber-50',
  upcoming: 'border-sky-200 bg-sky-50',
};

const badge = {
  overdue: 'bg-rose-100 text-rose-800',
  soon: 'bg-amber-100 text-amber-800',
  upcoming: 'bg-sky-100 text-sky-800',
};

export default function CallScheduleSidebar({
  leads,
  now: nowProp,
  onSelect,
  onCompleteCall,
  onChangeStatus,
  canEdit = false,
}) {
  const tick = useNow(30000);
  const now = nowProp || tick;
  const grouped = useMemo(() => {
    const next = { overdue: [], soon: [], upcoming: [] };
    leads.forEach((lead) => {
      const state = getCallScheduleState(lead, now);
      if (next[state]) next[state].push(lead);
    });
    Object.keys(next).forEach((key) => {
      next[key].sort((a, b) => (getLeadScheduleAt(a)?.getTime() || 0) - (getLeadScheduleAt(b)?.getTime() || 0));
    });
    return next;
  }, [leads, now]);

  const defaultTab =
    grouped.overdue.length > 0 ? 'overdue' : grouped.soon.length > 0 ? 'soon' : 'upcoming';
  const [tab, setTab] = useState(defaultTab);
  const activeId = GROUPS.some((group) => group.id === tab) ? tab : defaultTab;
  const active = GROUPS.find((group) => group.id === activeId) || GROUPS[0];
  const rows = grouped[active.id] || [];
  const scheduledCount = grouped.overdue.length + grouped.soon.length + grouped.upcoming.length;

  return (
    <aside className="rounded-lg border border-slate-300 bg-white p-3 shadow-sm">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">Call schedules</h3>
        <p className="text-xs text-slate-500">
          {scheduledCount === 1 ? '1 open lead with a time' : `${scheduledCount} open leads with a time`}
        </p>
      </div>

      <div className="mb-3 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
        {GROUPS.map((group) => {
          const selected = active.id === group.id;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => setTab(group.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium ${
                selected ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {group.label}
              <span className={`rounded px-1.5 py-0.5 text-[10px] ${badge[group.id]}`}>{grouped[group.id].length}</span>
            </button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-slate-400">{active.empty}</p>
      ) : (
        <div className="space-y-2">
          {rows.map((lead) => {
            const at = getLeadScheduleAt(lead);
            return (
              <div
                key={`${lead._sheet}-${lead['Sl No']}`}
                className={`w-full rounded-lg border px-2.5 py-2 text-left ${tone[active.id]}`}
              >
                <button type="button" onClick={() => onSelect(lead)} className="w-full text-left">
                  <p className="truncate text-sm font-medium">{lead['Customer Name']}</p>
                  <p className="truncate text-xs text-slate-600">
                    {lead.Status}
                    {lead['Contact Number'] ? ` · ${lead['Contact Number']}` : ''}
                  </p>
                  <p className="mt-1 text-xs font-medium">{formatCallTime12h(at)}</p>
                  <p className="text-[11px] text-slate-500">{formatScheduleRelative(at, now)}</p>
                </button>
                {canEdit && active.id === 'overdue' ? (
                  <div className="mt-2 space-y-2" onClick={(event) => event.stopPropagation()}>
                    <select
                      className="w-full rounded border border-rose-200 bg-white px-2 py-1 text-xs"
                      value={lead.Status || 'New'}
                      onChange={(event) => onChangeStatus?.(lead, event.target.value)}
                    >
                      {VISIBLE_PIPELINE_STATUSES.includes(lead.Status || 'New') ? null : (
                        <option value={lead.Status}>{lead.Status}</option>
                      )}
                      {STATUS_OPT_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.statuses.map((item) => (
                            <option key={item}>{item}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="w-full rounded bg-emerald-600 px-2 py-1 text-xs font-medium text-white"
                      onClick={() => onCompleteCall?.(lead)}
                    >
                      Mark call done
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
