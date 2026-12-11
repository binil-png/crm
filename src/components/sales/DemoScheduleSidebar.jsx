import { useMemo, useState } from 'react';
import useNow from '../../hooks/useNow';
import {
  formatScheduleRelative,
  getDemoMeetLink,
  getDemoScheduleState,
  getLeadScheduleAt,
  leadKey,
} from '../../utils/constants';

const pad = (n) => String(n).padStart(2, '0');

const formatDemoTime12h = (value) => {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const hours = date.getHours();
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${hour12}:${pad(date.getMinutes())} ${period}`;
};

const GROUPS = [
  { id: 'overdue', label: 'Overdue', empty: 'No overdue demos.' },
  { id: 'soon', label: 'Starting soon', empty: 'No demos in the next 5 minutes.' },
  { id: 'upcoming', label: 'Upcoming', empty: 'No upcoming demos.' },
];

const tone = {
  overdue: 'border-rose-200 bg-rose-50',
  soon: 'border-amber-200 bg-amber-50',
  upcoming: 'border-indigo-200 bg-indigo-50',
};

const badge = {
  overdue: 'bg-rose-100 text-rose-800',
  soon: 'bg-amber-100 text-amber-800',
  upcoming: 'bg-indigo-100 text-indigo-800',
};

export default function DemoScheduleSidebar({ leads, onSelect }) {
  const now = useNow(30000);
  const grouped = useMemo(() => {
    const next = { overdue: [], soon: [], upcoming: [] };
    leads.forEach((lead) => {
      const state = getDemoScheduleState(lead, now);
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
  const [openKey, setOpenKey] = useState('');
  const activeId = GROUPS.some((group) => group.id === tab) ? tab : defaultTab;
  const active = GROUPS.find((group) => group.id === activeId) || GROUPS[0];
  const rows = grouped[active.id] || [];
  const scheduledCount = grouped.overdue.length + grouped.soon.length + grouped.upcoming.length;

  return (
    <aside className="rounded-lg border border-slate-300 bg-white p-3 shadow-sm">
      <div className="mb-3">
        <h3 className="text-sm font-semibold">Scheduled demos</h3>
        <p className="text-xs text-slate-500">
          {scheduledCount === 1 ? '1 software demo booked' : `${scheduledCount} software demos booked`}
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
            const meetLink = getDemoMeetLink(lead);
            const key = leadKey(lead);
            const open = openKey === key;
            return (
              <div
                key={key}
                className={`w-full rounded-lg border px-2.5 py-2 text-left ${tone[active.id]}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setOpenKey(open ? '' : key);
                    onSelect?.(lead);
                  }}
                  className="w-full text-left"
                >
                  <p className="truncate text-sm font-medium">{lead['Customer Name']}</p>
                  <p className="truncate text-xs text-slate-600">
                    {lead.Status}
                    {lead._sheet ? ` · ${lead._sheet}` : ''}
                  </p>
                  <p className="mt-1 text-xs font-medium">{formatDemoTime12h(at)}</p>
                  <p className="text-[11px] text-slate-500">{formatScheduleRelative(at, now)}</p>
                </button>
                {open ? (
                  <div className="mt-2 space-y-1 border-t border-slate-200/80 pt-2 text-xs text-slate-700">
                    <p>
                      <span className="font-medium">When:</span> {formatDemoTime12h(at)}
                    </p>
                    {lead.Executive && lead.Executive !== lead._sheet ? (
                      <p>
                        <span className="font-medium">Attended:</span> {lead.Executive}
                      </p>
                    ) : null}
                    {lead['Contact Number'] ? (
                      <p>
                        <span className="font-medium">Phone:</span> {lead['Contact Number']}
                      </p>
                    ) : null}
                    {lead['Email ID'] ? (
                      <p className="break-all">
                        <span className="font-medium">Email:</span> {lead['Email ID']}
                      </p>
                    ) : null}
                    {meetLink ? (
                      <p className="break-all">
                        <span className="font-medium">Meet:</span> {meetLink}
                      </p>
                    ) : (
                      <p>No Google Meet link stored on this lead.</p>
                    )}
                  </div>
                ) : null}
                {meetLink ? (
                  <a
                    href={meetLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex rounded bg-indigo-700 px-2 py-1 text-xs font-medium text-white"
                    onClick={(event) => event.stopPropagation()}
                  >
                    Join Google Meet
                  </a>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
