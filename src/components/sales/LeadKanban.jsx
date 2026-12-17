import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Check, GripVertical, PanelRight, Plus, Table2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useAuth } from '../../context/AuthContext';
import { useCrmStore } from '../../store/crmStore';
import {
  LEAD_HEADERS,
  LEAD_SOURCES,
  LANGUAGES,
  PIPELINE_STATUSES,
  REGIONS,
  SPECIALIZATIONS,
  STATUS_GROUPS,
  STATUS_OPT_GROUPS,
  VISIBLE_PIPELINE_STATUSES,
  appendStageComment,
  findClientForLead,
  formatDate,
  formatDdMmYyyy,
  formatDdMmYyyyHm,
  formatScheduleRelative,
  getCallScheduleState,
  getDemoScheduleState,
  getLeadScheduleAt,
  isBookedSoftwareDemo,
  isCompletedLead,
  leadKey,
  leadMatchesSearch,
  mapStagesToStatus,
  normalizeTrainingStatus,
  normalizeUserType,
  parseSheetDate,
  parseStageComments,
  pipelineColor,
  statusFilterBucket,
  statusInList,
  statusesMatch,
  setCompletedLeadDrag,
} from '../../utils/constants';
import LeadModal from './LeadModal';
import SalesCloseModal from './SalesCloseModal';
import CallScheduleSidebar from './CallScheduleSidebar';
import DemoScheduleSidebar from './DemoScheduleSidebar';
import SalesScheduleCalendar from './SalesScheduleCalendar';
import TrainingDropBox from './TrainingDropBox';
import ScheduleDateTimeFields from './ScheduleDateTimeFields';
import DatePickerField from '../shared/DatePickerField';
import Modal from '../shared/Modal';
import Drawer from '../shared/Drawer';
import DropLoadingOverlay from '../shared/DropLoadingOverlay';
import PhoneActions from './PhoneActions';

const PAGE_SIZE = 50;
const TABLE_TOP_RANK = {
  Enquiry: 0,
  'Enquiry (Not called)': 0,
  Interested: 1,
  Intrested: 1,
  'Fixed Demo': 2,
  'Demo fixed': 2,
  'Demo Fixed': 2,
  'Demo Scheduled': 2,
  'No Response': 3,
};

const tableTopRank = (lead) => {
  const bucket = statusFilterBucket(lead?.Status);
  if (bucket && TABLE_TOP_RANK[bucket] !== undefined) return TABLE_TOP_RANK[bucket];
  const raw = String(lead?.Status || '').trim();
  if (TABLE_TOP_RANK[raw] !== undefined) return TABLE_TOP_RANK[raw];
  return 4;
};
const SALES_TABLE_HEADERS = [
  'Comments',
  'Customer Name',
  'Contact Number',
  'Scheduled Date',
  'Status',
  'Sheet',
  ...LEAD_HEADERS.filter(
    (header) =>
      header !== 'Comments' &&
      header !== 'Customer Name' &&
      header !== 'Contact Number' &&
      header !== 'Scheduled Date' &&
      header !== 'Status'
  ),
];

export default function LeadKanban() {
  const { user, privileges, directory } = useAuth();
  const {
    leads,
    leadSheets,
    createLead,
    clients,
    updateLead,
    scheduleCall,
    scheduleSoftwareDemo,
    completeCall,
    users,
    loadLeadsFromSheet,
    loadLeadSheetNames,
    refreshAll,
    leadCountsBySheet,
  } = useCrmStore(
    useShallow((state) => ({
      leads: state.leads,
      leadSheets: state.leadSheets,
      createLead: state.createLead,
      clients: state.clients,
      updateLead: state.updateLead,
      scheduleCall: state.scheduleCall,
      scheduleSoftwareDemo: state.scheduleSoftwareDemo,
      completeCall: state.completeCall,
      users: state.users,
      loadLeadsFromSheet: state.loadLeadsFromSheet,
      loadLeadSheetNames: state.loadLeadSheetNames,
      refreshAll: state.refreshAll,
      leadCountsBySheet: state.leadCountsBySheet,
    }))
  );
  const [group, setGroup] = useState('All');
  const [status, setStatus] = useState('All');
  const mySheet = String(directory?.sheetName || '').trim();
  const defaultedSheet = useRef(Boolean(mySheet));
  const [sheet, setSheet] = useState(mySheet || 'All');
  const [source, setSource] = useState('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [leadFocus, setLeadFocus] = useState('history');
  const [commentsLead, setCommentsLead] = useState(null);
  const [closing, setClosing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [statusBusy, setStatusBusy] = useState('');
  const [tableError, setTableError] = useState('');
  const [boardView, setBoardView] = useState('table');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('demos');
  const [dropBusy, setDropBusy] = useState(false);
  const [sheetBusy, setSheetBusy] = useState(false);
  const skipRowClick = useRef(false);
  const previousSheet = useRef(sheet);

  const sheetOptions = useMemo(() => {
    const names = [];
    const seen = new Set();
    const fromUsers = (users || []).map((row) => String(row['Sheet Name'] || row.sheetName || '').trim());
    [...leadSheets, ...leads.map((lead) => lead._sheet), ...fromUsers, mySheet].forEach((name) => {
      const title = String(name || '').trim();
      if (!title) return;
      const key = title.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      names.push(title);
    });
    return names.sort((a, b) => a.localeCompare(b));
  }, [leadSheets, leads, users, mySheet]);

  useEffect(() => {
    if (!mySheet) return;
    const matched =
      sheetOptions.find((name) => String(name).trim().toLowerCase() === mySheet.toLowerCase()) || mySheet;
    if (!defaultedSheet.current) {
      setSheet(matched);
      defaultedSheet.current = true;
      return;
    }
    if (sheet !== 'All' && sheet !== matched && sheet.toLowerCase() === matched.toLowerCase()) {
      setSheet(matched);
    }
  }, [mySheet, sheetOptions, sheet]);

  useEffect(() => {
    if (leadSheets.length) return;
    loadLeadSheetNames().catch(() => {});
  }, [leadSheets.length, loadLeadSheetNames]);

  useEffect(() => {
    const previous = previousSheet.current;
    previousSheet.current = sheet;
    let cancelled = false;
    setTableError('');
    if (!sheet || sheet === 'All') {
      if (previous && previous !== 'All') {
        setSheetBusy(true);
        refreshAll({ silent: true, force: true })
          .catch((err) => {
            if (!cancelled) setTableError(err.message || 'Could not load executives.');
          })
          .finally(() => {
            if (!cancelled) setSheetBusy(false);
          });
      }
      return () => {
        cancelled = true;
      };
    }
    setSheetBusy(true);
    loadLeadsFromSheet(sheet)
      .catch((err) => {
        if (!cancelled) setTableError(err.message || 'Could not load that executive tab.');
      })
      .finally(() => {
        if (!cancelled) setSheetBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sheet, loadLeadsFromSheet, refreshAll]);

  const latestLead = (lead) => leads.find((item) => leadKey(item) === leadKey(lead)) || lead;

  const openLead = useCallback((lead, focus = 'history') => {
    setCommentsLead(null);
    setLeadFocus(focus);
    setSelected(lead);
  }, []);

  const openComments = useCallback((event, lead) => {
    event.stopPropagation();
    setSelected(null);
    setCommentsLead(lead);
  }, []);

  const markCallDone = useCallback(
    async (lead) => {
      if (!privileges.canEditLead) return;
      skipRowClick.current = true;
      setTableError('');
      try {
        const saved = await completeCall(lead);
        setSelected((current) => (current && leadKey(current) === leadKey(saved) ? saved : current));
      } catch (err) {
        setTableError(err.message || 'Could not update the call.');
      }
    },
    [completeCall, privileges.canEditLead]
  );

  const changeStatus = useCallback(
    async (lead, nextStatus) => {
      if (!privileges.canEditLead) return;
      if (!nextStatus || nextStatus === lead.Status) return;
      skipRowClick.current = true;
      setStatusBusy(leadKey(lead));
      setTableError('');
      try {
        const saved = await updateLead(lead, {
          Status: nextStatus,
          Comments: appendStageComment(lead.Comments, `Status changed to ${nextStatus}`, nextStatus),
        });
        setSelected((current) => (current && leadKey(current) === leadKey(saved) ? saved : current));
        setCommentsLead((current) => (current && leadKey(current) === leadKey(saved) ? saved : current));
      } catch (err) {
        setTableError(err.message || 'Could not update status.');
      } finally {
        setStatusBusy('');
      }
    },
    [privileges.canEditLead, updateLead]
  );

  const handlePassDrag = useCallback((event, lead) => {
    skipRowClick.current = true;
    setCompletedLeadDrag(event, lead);
    setDrawerTab('training');
    setDrawerOpen(true);
  }, []);

  const executives = useMemo(() => {
    const names = new Set();
    leads.forEach((lead) => {
      const name = String(lead.Executive || '').trim();
      if (name) names.add(name);
    });
    (users || []).forEach((row) => {
      const type = normalizeUserType(row['User Type']);
      if (type === 'Technical support') return;
      const name = String(row.Username || '').trim();
      if (name) names.add(name);
    });
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [leads, users]);
  const sources = useMemo(
    () => [...new Set(leads.map((lead) => lead.Source).filter(Boolean))].sort(),
    [leads]
  );

  const sheetCountLookup = useMemo(() => {
    const map = new Map();
    Object.entries(leadCountsBySheet || {}).forEach(([key, value]) => {
      map.set(key.toLowerCase(), value);
    });
    return map;
  }, [leadCountsBySheet]);

  const executiveTotal = useMemo(
    () => Object.values(leadCountsBySheet || {}).reduce((sum, value) => sum + Number(value || 0), 0) || leads.length,
    [leadCountsBySheet, leads.length]
  );

  const countForSheet = (name) => {
    if (name === 'All') return executiveTotal;
    const wanted = String(name || '').trim().toLowerCase();
    if (sheetCountLookup.has(wanted)) return sheetCountLookup.get(wanted);
    return leads.filter((lead) => String(lead._sheet || '').trim().toLowerCase() === wanted).length;
  };

  const filterStats = useMemo(() => {
    const statusMap = {};
    const sourceMap = {};
    const groupMap = { All: leads.length, 'To Qualify': 0, Qualified: 0, Other: 0 };
    leads.forEach((lead) => {
      const bucket = statusFilterBucket(lead.Status);
      if (bucket) statusMap[bucket] = (statusMap[bucket] || 0) + 1;
      const sourceValue = String(lead.Source || '').trim();
      if (sourceValue) sourceMap[sourceValue] = (sourceMap[sourceValue] || 0) + 1;
      if (STATUS_GROUPS['To Qualify']?.includes(bucket)) groupMap['To Qualify'] += 1;
      else if (STATUS_GROUPS.Qualified?.includes(bucket)) groupMap.Qualified += 1;
      else if (STATUS_GROUPS.Other?.includes(bucket)) groupMap.Other += 1;
    });
    return { statusMap, sourceMap, groupMap };
  }, [leads]);

  const statusCounts = filterStats.statusMap;
  const sourceCounts = filterStats.sourceMap;
  const groupCounts = filterStats.groupMap;

  const visible = useMemo(() => {
    const groupStatuses = STATUS_GROUPS[group] || PIPELINE_STATUSES;
    const needle = query.trim();
    const wantedSheet = sheet === 'All' ? '' : sheet.trim().toLowerCase();
    return leads
      .filter((lead) => {
        if (needle) return leadMatchesSearch(lead, needle);
        if (wantedSheet && String(lead._sheet || '').trim().toLowerCase() !== wantedSheet) return false;
        const bucket = statusFilterBucket(lead.Status);
        if (status !== 'All' && bucket !== status && !statusesMatch(status, lead.Status)) return false;
        if (status === 'All' && group !== 'All' && !groupStatuses.includes(bucket)) return false;
        if (source !== 'All' && lead.Source !== source) return false;
        return true;
      })
      .map((lead) => ({
        lead,
        rank: needle ? 0 : tableTopRank(lead),
        time: parseSheetDate(lead.Date)?.getTime() || 0,
        row: Number(lead._row) || Number(lead['Sl No']) || 0,
      }))
      .sort((left, right) => {
        if (left.rank !== right.rank) return left.rank - right.rank;
        if (right.time !== left.time) return right.time - left.time;
        return right.row - left.row;
      })
      .map((item) => item.lead);
  }, [leads, group, status, source, query, sheet]);

  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const rows = visible.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);
  const overdueCount = useMemo(
    () => leads.filter((lead) => getCallScheduleState(lead, new Date()) === 'overdue').length,
    [leads]
  );
  const demoCount = useMemo(
    () => leads.filter((lead) => isBookedSoftwareDemo(lead)).length,
    [leads]
  );
  const demoOverdueCount = useMemo(
    () => leads.filter((lead) => getDemoScheduleState(lead, new Date()) === 'overdue').length,
    [leads]
  );
  const readyToPassCount = useMemo(
    () =>
      privileges.canPassToTraining
        ? leads.filter((lead) => isCompletedLead(lead) && !findClientForLead(clients, lead)).length
        : 0,
    [leads, clients, privileges.canPassToTraining]
  );
  const drawerView = drawerTab === 'training' && !privileges.canPassToTraining ? 'calls' : drawerTab;

  return (
    <section className="relative w-full min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Sales leads</h2>
          <p className="text-sm text-slate-500">
            {visible.length} of {leads.length}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5" role="group" aria-label="Leads view">
            <button
              type="button"
              onClick={() => setBoardView('table')}
              aria-pressed={boardView === 'table'}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm ${
                boardView === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <Table2 size={15} />
              Table
            </button>
            <button
              type="button"
              onClick={() => setBoardView('calendar')}
              aria-pressed={boardView === 'calendar'}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm ${
                boardView === 'calendar' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              <CalendarDays size={15} />
              Calendar
            </button>
          </div>
          {privileges.canAddLead ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-2 text-sm text-white"
            >
              <Plus size={16} />
              Add lead
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {Object.keys(STATUS_GROUPS).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setGroup(key);
              setStatus('All');
              setPage(0);
            }}
            className={`rounded px-3 py-1 text-sm ${group === key ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white'}`}
          >
            {key} ({groupCounts[key] ?? 0})
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <label className="text-xs font-medium text-slate-600">
          Search
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800"
            placeholder="Name, phone, email"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label className="text-xs font-medium text-slate-600">
          Executive
          <select
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800"
            value={sheet}
            disabled={sheetBusy}
            onChange={(e) => {
              setSheet(e.target.value);
              setPage(0);
            }}
          >
            <option value="All">All executives ({countForSheet('All')})</option>
            {sheetOptions.map((name) => (
              <option key={name} value={name}>
                {name} ({countForSheet(name)})
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Status
          <select
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setGroup('All');
              setPage(0);
            }}
          >
            <option value="All">All statuses ({leads.length})</option>
            {STATUS_OPT_GROUPS.map((group) => (
              <optgroup key={group.label} label={`${group.label} (${groupCounts[group.label] ?? 0})`}>
                {group.statuses.map((item) => (
                  <option key={item} value={item}>
                    {item} ({statusCounts[item] || 0})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-slate-600">
          Source
          <select
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal text-slate-800"
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(0);
            }}
          >
            <option value="All">All sources ({leads.length})</option>
            {sources.map((item) => (
              <option key={item} value={item}>
                {item} ({sourceCounts[item] || 0})
              </option>
            ))}
          </select>
        </label>
      </div>

      {tableError ? <p className="mb-3 rounded bg-rose-50 p-2 text-sm text-rose-700">{tableError}</p> : null}

      {boardView === 'calendar' ? (
        <SalesScheduleCalendar
          leads={visible}
          allLeads={leads}
          canEdit={privileges.canEditLead}
          onOpenLead={openLead}
          scheduleCall={scheduleCall}
          scheduleSoftwareDemo={scheduleSoftwareDemo}
          updateLead={updateLead}
        />
      ) : (
      <div className="w-full min-w-0">
      <div className="max-h-[calc(100vh-13rem)] w-full min-w-0 overflow-x-auto overflow-y-auto rounded border border-slate-300 bg-white">
        <table className="w-max min-w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              {SALES_TABLE_HEADERS.map((header) => (
                <th key={header} className="whitespace-nowrap border border-slate-300 px-3 py-2.5">
                  {header === 'Scheduled Date'
                    ? 'Schedule'
                    : header === 'Sheet'
                      ? 'Executive'
                      : header === 'Executive'
                        ? 'Attended Executive'
                        : header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((lead) => (
              <LeadTableLeadRows
                key={leadKey(lead)}
                lead={lead}
                clients={clients}
                canEditLead={privileges.canEditLead}
                canPassToTraining={privileges.canPassToTraining}
                busy={statusBusy === leadKey(lead)}
                skipRowClick={skipRowClick}
                onOpenLead={openLead}
                onOpenComments={openComments}
                onPassDrag={handlePassDrag}
                onChangeStatus={changeStatus}
                onCompleteCall={markCallDone}
              />
            ))}
            {rows.length === 0 ? (
              <tr>
                <td className="border border-slate-300 px-3 py-6 text-slate-500" colSpan={SALES_TABLE_HEADERS.length}>
                  No leads match these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <p className="text-slate-500">
          Page {currentPage + 1} of {pages}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
            disabled={currentPage === 0}
            onClick={() => setPage((n) => Math.max(0, n - 1))}
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
            disabled={currentPage >= pages - 1}
            onClick={() => setPage((n) => n + 1)}
          >
            Next
          </button>
        </div>
      </div>
      </div>
      )}

      <Drawer
        title="Schedule"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onOpen={() => setDrawerOpen(true)}
        wide
        edgeLabel="Schedule"
        edgeBadge={overdueCount + demoOverdueCount + readyToPassCount}
      >
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDrawerTab('demos')}
              className={`rounded px-3 py-1.5 text-sm ${
                drawerView === 'demos' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white'
              }`}
            >
              Scheduled demos
              {demoCount ? ` (${demoCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('calls')}
              className={`rounded px-3 py-1.5 text-sm ${
                drawerView === 'calls' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white'
              }`}
            >
              Call schedules
              {overdueCount ? ` (${overdueCount})` : ''}
            </button>
            {privileges.canPassToTraining ? (
              <button
                type="button"
                onClick={() => setDrawerTab('training')}
                className={`rounded px-3 py-1.5 text-sm ${
                  drawerView === 'training' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white'
                }`}
              >
                Trainings
                {readyToPassCount ? ` (${readyToPassCount})` : ''}
              </button>
            ) : null}
          </div>
          {drawerView === 'training' ? <TrainingDropBox leads={leads} onBusyChange={setDropBusy} /> : null}
          {drawerView === 'calls' ? (
            <CallScheduleSidebar
              leads={leads}
              onSelect={(lead) => {
                setDrawerOpen(false);
                openLead(lead);
              }}
              canEdit={privileges.canEditLead}
              onCompleteCall={markCallDone}
              onChangeStatus={changeStatus}
            />
          ) : null}
          {drawerView === 'demos' ? (
            <DemoScheduleSidebar
              leads={leads}
              onSelect={(lead) => {
                setDrawerOpen(false);
                openLead(lead, 'demo');
              }}
            />
          ) : null}
        </div>
      </Drawer>

      {creating ? (
        <CreateLeadModal
          user={user}
          directory={directory}
          leadSheets={sheetOptions.length ? sheetOptions : leadSheets}
          activeSheet={sheet}
          executives={executives}
          onClose={() => setCreating(false)}
          onCreate={async (payload) => {
            const { callMinutes, ...leadPayload } = payload;
            const lead = await createLead({
              ...leadPayload,
              Comments: leadPayload.Comments ? appendStageComment('', leadPayload.Comments) : '',
            });
            const start = parseSheetDate(leadPayload['Scheduled Date']);
            if (start) {
              await scheduleCall(lead, {
                start,
                end: new Date(start.getTime() + (Number(callMinutes) || 30) * 60 * 1000),
                note: `Call scheduled for ${formatDdMmYyyyHm(start)}`,
              });
            }
            setCreating(false);
          }}
        />
      ) : null}

      {selected ? (
        <LeadModal
          lead={latestLead(selected)}
          initialFocus={leadFocus}
          onClose={() => {
            setSelected(null);
            setLeadFocus('history');
          }}
          onCloseDeal={(lead) => {
            setSelected(null);
            setLeadFocus('history');
            setClosing(lead);
          }}
        />
      ) : null}

      {commentsLead ? (
        <LeadModal
          lead={latestLead(commentsLead)}
          mode="comments"
          onClose={() => setCommentsLead(null)}
        />
      ) : null}

      {closing ? <SalesCloseModal lead={closing} onClose={() => setClosing(null)} /> : null}
      <DropLoadingOverlay
        show={dropBusy || sheetBusy}
        label={sheetBusy ? `Loading ${sheet === 'All' ? 'executives' : sheet}…` : 'Passing to training…'}
      />
    </section>
  );
}

const LeadTableLeadRows = memo(function LeadTableLeadRows({
  lead,
  clients,
  canEditLead,
  canPassToTraining,
  busy,
  skipRowClick,
  onOpenLead,
  onOpenComments,
  onPassDrag,
  onChangeStatus,
  onCompleteCall,
}) {
  const comments = mapStagesToStatus(parseStageComments(lead.Comments), lead.Status);
  const stages = comments.length ? comments : [{ raw: '—', num: 0, message: '' }];
  const span = stages.length;
  const trainingClient = findClientForLead(clients, lead);
  const canPass = canPassToTraining && isCompletedLead(lead) && !trainingClient;
  return stages.map((comment, index) => (
    <tr
      key={`${leadKey(lead)}-${comment.num || index}`}
      className={`hover:bg-slate-50 ${canPass ? 'bg-emerald-50/60' : 'cursor-pointer'}`}
      onClick={() => {
        if (skipRowClick.current) {
          skipRowClick.current = false;
          return;
        }
        onOpenLead(lead);
      }}
    >
      {index === 0
        ? SALES_TABLE_HEADERS.map((header) =>
            header === 'Comments' ? (
              <CommentCell
                key={`${leadKey(lead)}-c-${index}`}
                comment={comment}
                onOpen={(event) => onOpenComments(event, lead)}
                canPass={canPass}
                onPassDrag={(event) => onPassDrag(event, lead)}
              />
            ) : (
              <td
                key={header}
                rowSpan={span}
                className="whitespace-nowrap border border-slate-300 px-3 py-2.5 align-top"
              >
                {header === 'Sheet' ? (
                  <span className="text-xs text-slate-500">{lead._sheet}</span>
                ) : header === 'Scheduled Date' ? (
                  <ScheduleStamp lead={lead} canEdit={canEditLead} onComplete={onCompleteCall} />
                ) : header === 'Status' ? (
                  <StatusSelect
                    lead={lead}
                    busy={busy}
                    trainingClient={trainingClient}
                    canPass={canPass}
                    readOnly={!canEditLead}
                    onChange={onChangeStatus}
                  />
                ) : header === 'Contact Number' ? (
                  <PhoneActions value={lead['Contact Number']} compact />
                ) : header === 'Date' ? (
                  formatDate(lead.Date)
                ) : (
                  String(lead[header] || '—')
                )}
              </td>
            )
          )
        : (
          <CommentCell comment={comment} onOpen={(event) => onOpenComments(event, lead)} />
        )}
    </tr>
  ));
});

const CommentCell = memo(function CommentCell({ comment, onOpen, canPass = false, onPassDrag }) {
  return (
    <td
      className="min-w-[280px] max-w-[420px] cursor-pointer whitespace-pre-wrap border border-slate-300 px-2 py-2 align-top hover:bg-sky-50"
      title="View comments"
      onClick={onOpen}
    >
      <div className="flex items-start gap-1">
        {canPass ? (
          <span
            draggable
            title="Drag this completed lead to training"
            className="mt-0.5 inline-flex cursor-grab rounded p-0.5 text-emerald-700 active:cursor-grabbing"
            onClick={(event) => event.stopPropagation()}
            onDragStart={onPassDrag}
          >
            <GripVertical size={16} />
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-medium text-slate-500">
            Stage {comment.num}
            {comment.status ? ` · ${comment.status}` : ''}
            {comment.isStatusChange ? ' · Status change' : ''}
          </span>
          <span className="block">{comment.message || comment.raw}</span>
        </span>
      </div>
    </td>
  );
});

const StatusSelect = memo(function StatusSelect({ lead, busy, trainingClient, canPass, readOnly, onChange }) {
  const current = lead.Status || 'New';
  return (
    <div
      className="min-w-[160px]"
      onClick={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <select
        disabled={busy || readOnly}
        className={`w-full max-w-[190px] rounded border border-slate-200 px-1.5 py-1 text-xs ${pipelineColor(current)}`}
        value={current}
        onChange={(event) => onChange(lead, event.target.value)}
      >
        {VISIBLE_PIPELINE_STATUSES.includes(current) ? null : <option value={current}>{current}</option>}
        {STATUS_OPT_GROUPS.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {trainingClient ? (
        <p className="mt-1 text-[11px] text-sky-700">
          Passed to training
          {trainingClient.Training_Status ? ` · ${normalizeTrainingStatus(trainingClient.Training_Status)}` : ''}
        </p>
      ) : canPass ? (
        <p className="mt-1 text-[11px] text-emerald-700">Drag the handle to training</p>
      ) : null}
    </div>
  );
});

function ScheduleStamp({ lead, canEdit, onComplete }) {
  const now = new Date();
  const at = getLeadScheduleAt(lead);
  const state = getCallScheduleState(lead, now);
  if (!lead['Scheduled Date']) return '—';
  return (
    <div>
      <p>{at ? formatDdMmYyyy(at) : lead['Scheduled Date']}</p>
      {at ? <p className="text-xs font-medium text-slate-700">{at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p> : null}
      {state === 'overdue' ? (
        <div className="mt-1">
          <p className="text-[11px] font-medium text-rose-700">Overdue · {formatScheduleRelative(at, now)}</p>
          {canEdit ? (
            <button
              type="button"
              className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-medium text-white"
              onClick={(event) => {
                event.stopPropagation();
                onComplete?.(lead);
              }}
            >
              <Check size={11} />
              Mark call done
            </button>
          ) : null}
        </div>
      ) : null}
      {state === 'soon' ? (
        <p className="mt-1 text-[11px] font-medium text-amber-700">Starts {formatScheduleRelative(at, now)}</p>
      ) : null}
      {state === 'upcoming' ? (
        <p className="mt-1 text-[11px] text-sky-700">{formatScheduleRelative(at, now)}</p>
      ) : null}
    </div>
  );
}

function CreateLeadModal({ user, directory, leadSheets, activeSheet, executives, onClose, onCreate }) {
  const preferred = String(directory?.sheetName || '').trim();
  const viewing = activeSheet && activeSheet !== 'All' && leadSheets.includes(activeSheet) ? activeSheet : '';
  const defaultSheet =
    viewing || (preferred && leadSheets.includes(preferred) ? preferred : leadSheets[0]) || 'ANWAR';
  const [form, setForm] = useState({
    _sheet: defaultSheet,
    Executive: defaultSheet,
    Date: formatDdMmYyyy(new Date()),
    'Customer Name': '',
    'Email ID': '',
    'Contact Number': '',
    Source: 'Online leads',
    'Source(Remarks)': '',
    Country: '',
    State: '',
    Language: '',
    City: '',
    Specialization: '',
    Region: 'Domestic',
    Status: 'Enquiry (Not called)',
    Comments: '',
    'Scheduled Date': '',
    callMinutes: 30,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!form['Customer Name'].trim()) {
      setError('Customer Name is required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onCreate(form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Add lead" onClose={onClose} screen>
      <form
        onSubmit={submit}
        className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]"
      >
        <section className="min-h-0 overflow-y-auto pr-1">
          {error ? <p className="mb-3 rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p> : null}
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              Executive
              <select
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                value={form._sheet}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((prev) => ({ ...prev, _sheet: name, Executive: name }));
                }}
              >
                {leadSheets.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <DatePickerField
              label="Date"
              value={form.Date}
              onChange={(next) => setForm((prev) => ({ ...prev, Date: next }))}
            />
            {[
              ['Customer Name', 'Customer Name'],
              ['Executive', 'Attended Executive'],
              ['Email ID', 'Email ID'],
              ['Contact Number', 'Contact Number'],
              ['Country', 'Country'],
              ['State', 'State'],
              ['City', 'City'],
              ['Source(Remarks)', 'Source(Remarks)'],
            ].map(([key, label]) => (
              <label key={key} className="block text-sm">
                {label}
                <input
                  className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                  value={form[key] || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  required={key === 'Customer Name'}
                />
                {key === 'Contact Number' && form[key] ? (
                  <div className="mt-1">
                    <PhoneActions value={form[key]} showNumber={false} />
                  </div>
                ) : null}
              </label>
            ))}
            <label className="block text-sm">
              Source
              <select
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                value={form.Source || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, Source: e.target.value }))}
              >
                {LEAD_SOURCES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Specialization
              <select
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                value={form.Specialization}
                onChange={(e) => setForm((prev) => ({ ...prev, Specialization: e.target.value }))}
              >
                <option value=""></option>
                {SPECIALIZATIONS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Language
              <select
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                value={form.Language}
                onChange={(e) => setForm((prev) => ({ ...prev, Language: e.target.value }))}
              >
                <option value=""></option>
                {LANGUAGES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Region
              <select
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                value={form.Region || 'Domestic'}
                onChange={(e) => setForm((prev) => ({ ...prev, Region: e.target.value }))}
              >
                {REGIONS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm md:col-span-2">
              Status
              <select
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                value={form.Status}
                onChange={(e) => setForm((prev) => ({ ...prev, Status: e.target.value }))}
              >
                {STATUS_OPT_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.statuses.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block text-sm md:col-span-2">
              Comments
              <textarea
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                rows={3}
                value={form.Comments}
                onChange={(e) => setForm((prev) => ({ ...prev, Comments: e.target.value }))}
                placeholder="Add an opening comment"
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="rounded bg-slate-900 px-4 py-2 text-white">
              {busy ? 'Saving…' : 'Save lead'}
            </button>
          </div>
        </section>
        <aside className="min-h-0 overflow-y-auto">
          <div className="h-full space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-sm font-semibold text-slate-800">Schedule</p>
              <p className="text-xs text-slate-500">Call times and software demo (Google Meet).</p>
            </div>
            <div className="rounded border border-slate-200 bg-white p-3">
              <p className="text-sm font-medium">Schedule a call</p>
              <p className="text-xs text-slate-500">Saves the time on the lead and creates a calendar event.</p>
              <div className="mt-2 grid gap-3 md:grid-cols-2">
                <div className="md:col-span-2">
                  <ScheduleDateTimeFields
                    value={form['Scheduled Date']}
                    onChange={(next) => setForm((prev) => ({ ...prev, 'Scheduled Date': next }))}
                    dateLabel="Call date"
                    timeLabel="Call time"
                  />
                </div>
                <label className="text-sm">
                  Duration
                  <select
                    className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
                    value={form.callMinutes}
                    onChange={(e) => setForm((prev) => ({ ...prev, callMinutes: Number(e.target.value) }))}
                  >
                    {[15, 30, 45, 60].map((item) => (
                      <option key={item} value={item}>
                        {item} min
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>
        </aside>
      </form>
    </Modal>
  );
}
