import { useEffect, useRef, useState } from 'react';
import { History, Pencil } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import PhoneActions, { whatsappUrl } from './PhoneActions';
import LeadHistoryTree from './LeadHistoryTree';
import { useAuth } from '../../context/AuthContext';
import { useCrmStore } from '../../store/crmStore';
import { scheduleTimedPush } from '../../services/pushNotifications';
import {
  LEAD_SOURCES,
  LANGUAGES,
  PIPELINE_STATUSES,
  REGIONS,
  SPECIALIZATIONS,
  STATUS_OPT_GROUPS,
  VISIBLE_PIPELINE_STATUSES,
  appendStageComment,
  calendarOwnerForLead,
  categoryForStatus,
  findClientForLead,
  formatDdMmYyyyHm,
  formatScheduleRelative,
  fromLocalInput,
  getCallScheduleState,
  getDemoMeetLink,
  getDemoScheduleState,
  getLeadScheduleAt,
  isBookedSoftwareDemo,
  isClosedStatus,
  isCompletedStatus,
  isDemoStatus,
  leadKey,
  nextSalesActions,
  normalizeTrainingStatus,
  pad,
  parseStageComments,
  pipelineColor,
  toLocalInput,
} from '../../utils/constants';
import Modal from '../shared/Modal';
import DatePickerField from '../shared/DatePickerField';
import ScheduleDateTimeFields from './ScheduleDateTimeFields';

const leadFormPatch = (next = {}) => ({
  'Customer Name': next['Customer Name'] ?? '',
  Executive: next.Executive ?? '',
  'Email ID': next['Email ID'] ?? '',
  'Contact Number': next['Contact Number'] ?? '',
  Source: next.Source ?? '',
  'Source(Remarks)': next['Source(Remarks)'] ?? '',
  Country: next.Country ?? '',
  State: next.State ?? '',
  Language: next.Language ?? '',
  City: next.City ?? '',
  Specialization: next.Specialization ?? '',
  Region: next.Region ?? '',
  Status: next.Status ?? '',
  Date: next.Date ?? '',
  'Scheduled Date': next['Scheduled Date'] ?? '',
});

const formatDemoWhen = (date) => {
  if (!date) return '—';
  const hours = date.getHours();
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${hour12}:${pad(date.getMinutes())} ${period}`;
};

export default function LeadModal({ lead, onClose, onCloseDeal, mode = 'full', initialFocus = 'history' }) {
  const { user, privileges } = useAuth();
  const { updateLead, passToTraining, scheduleCall, scheduleSoftwareDemo, completeCall, deleteLeadComment, clients, users } =
    useCrmStore(
      useShallow((state) => ({
        updateLead: state.updateLead,
        passToTraining: state.passToTraining,
        scheduleCall: state.scheduleCall,
        scheduleSoftwareDemo: state.scheduleSoftwareDemo,
        completeCall: state.completeCall,
        deleteLeadComment: state.deleteLeadComment,
        clients: state.clients,
        users: state.users,
      }))
    );
  const commentsOnly = mode === 'comments';
  const [view, setView] = useState(initialFocus === 'edit' ? 'edit' : 'history');
  const [form, setForm] = useState({ ...lead });
  const [stageNote, setStageNote] = useState('');
  const [demoStart, setDemoStart] = useState(
    toLocalInput(lead['Scheduled Date']) || toLocalInput(new Date(Date.now() + 60 * 60 * 1000).toISOString())
  );
  const [demoMinutes, setDemoMinutes] = useState(60);
  const [demoResult, setDemoResult] = useState(null);
  const [callStart, setCallStart] = useState(
    toLocalInput(lead['Scheduled Date']) || toLocalInput(new Date(Date.now() + 30 * 60 * 1000).toISOString())
  );
  const [callMinutes, setCallMinutes] = useState(30);
  const [attendees, setAttendees] = useState([lead['Email ID'], user?.email].filter(Boolean).join(', '));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const scheduleRef = useRef(null);
  const openLeadKey = leadKey(lead);

  useEffect(() => {
    setForm({ ...lead });
    const scheduled = toLocalInput(lead['Scheduled Date']);
    if (scheduled) {
      setDemoStart(scheduled);
      setCallStart(scheduled);
    }
    setDemoResult(null);
  }, [lead]);

  useEffect(() => {
    setView(initialFocus === 'edit' ? 'edit' : 'history');
  }, [openLeadKey, initialFocus]);

  useEffect(() => {
    if (commentsOnly) return undefined;
    if (view !== 'edit' && initialFocus !== 'demo') return undefined;
    const node = scheduleRef.current;
    if (!node) return undefined;
    const focusField = () => {
      node.scrollIntoView({ block: 'start', behavior: 'smooth' });
      if (view !== 'edit') return;
      const field = node.querySelector('input:not([type="hidden"]), select, textarea');
      if (field && typeof field.focus === 'function') field.focus();
    };
    const frame = requestAnimationFrame(focusField);
    return () => cancelAnimationFrame(frame);
  }, [commentsOnly, view, initialFocus, openLeadKey]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const actions = nextSalesActions(form.Status);
  const closed = isClosedStatus(form.Status);
  const trainingClient = findClientForLead(clients, form);
  const scheduleAt = getLeadScheduleAt(form);
  const scheduleState = getCallScheduleState(form, new Date());
  const demoBooked = isBookedSoftwareDemo(form);
  const demoState = getDemoScheduleState(form, new Date());
  const demoMeetLink = getDemoMeetLink(form);
  const showHistory = commentsOnly || view === 'history';
  const demoOwner = calendarOwnerForLead(form, users, user?.email);

  const bookedDemoCard = demoBooked && scheduleAt ? (
    <div
      className={`rounded border p-3 text-sm ${
        demoState === 'overdue'
          ? 'border-rose-200 bg-rose-50 text-rose-900'
          : demoState === 'soon'
            ? 'border-amber-200 bg-amber-50 text-amber-950'
            : 'border-indigo-200 bg-indigo-50 text-indigo-950'
      }`}
    >
      <p className="font-medium">Scheduled software demo</p>
      <dl className="mt-2 space-y-1.5 text-sm">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">When</dt>
          <dd>{formatDemoWhen(scheduleAt)}</dd>
          <dd className="text-xs">{formatScheduleRelative(scheduleAt)}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Customer</dt>
          <dd>{form['Customer Name'] || '—'}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Executive</dt>
          <dd>
            {form._sheet || '—'}
            {form.Executive && form.Executive !== form._sheet ? ` · attended ${form.Executive}` : ''}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Status</dt>
          <dd>{form.Status || '—'}</dd>
        </div>
        {form['Contact Number'] ? (
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Phone</dt>
            <dd>
              <PhoneActions value={form['Contact Number']} compact />
            </dd>
          </div>
        ) : null}
        {form['Email ID'] ? (
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Email</dt>
            <dd className="break-all">{form['Email ID']}</dd>
          </div>
        ) : null}
      </dl>
      {demoMeetLink ? (
        <a
          href={demoMeetLink}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex rounded bg-indigo-700 px-2.5 py-1 text-xs font-medium text-white"
        >
          Join Google Meet
        </a>
      ) : (
        <p className="mt-2 text-xs">No Google Meet link stored on this lead.</p>
      )}
    </div>
  ) : null;

  const persist = async (next, note) => {
    const comments = note ? appendStageComment(next.Comments, note, next.Status) : next.Comments;
    const saved = await updateLead(lead, { ...leadFormPatch(next), Comments: comments });
    setForm(saved);
    return saved;
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await persist(form, stageNote);
      setStageNote('');
      setView('history');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const applyStatus = async (status) => {
    setBusy(true);
    setError('');
    try {
      if (status === 'Demo Scheduled') {
        await runSoftwareDemo();
        return;
      }
      const note = stageNote || `Status changed to ${status}`;
      await persist({ ...form, Status: status, 'Scheduled Date': form['Scheduled Date'] }, note);
      setStageNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const demoWhatsAppText = (meetLink, when, executiveName) => {
    const lines = [`Hello ${form['Customer Name'] || 'there'},`, `Your software demo is scheduled for ${when}.`];
    if (executiveName) lines.push(`Executive: ${executiveName}`);
    if (meetLink) lines.push(`Google Meet: ${meetLink}`);
    lines.push('Please join on time.');
    return lines.join('\n');
  };

  const openDemoWhatsApp = (meetLink, when, executiveName) => {
    const url = whatsappUrl(
      form['Contact Number'],
      demoWhatsAppText(meetLink, when, executiveName)
    );
    if (!url) return '';
    window.open(url, '_blank', 'noopener,noreferrer');
    return url;
  };

  const runSoftwareDemo = async () => {
    if (!demoStart) throw new Error('Set a date and time for the demo.');
    const start = fromLocalInput(demoStart);
    const end = new Date(new Date(start).getTime() + demoMinutes * 60 * 1000).toISOString();
    const result = await scheduleSoftwareDemo(form, {
      start,
      end,
      note: stageNote || `Software demo scheduled for ${formatDdMmYyyyHm(new Date(start))}`,
    });
    if (result.lead) setForm(result.lead);
    setStageNote('');
    const when = formatDdMmYyyyHm(new Date(start));
    const chatUrl = openDemoWhatsApp(result.meetLink, when, result.calendarName);
    setDemoResult({ ...result, when, chatUrl });
    if (result.emailError) setError(result.emailError);
    return result;
  };

  const bookDemo = async () => {
    setBusy(true);
    setError('');
    try {
      await runSoftwareDemo();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const bookCall = async () => {
    if (!callStart) {
      setError('Set a date and time for the call.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const start = fromLocalInput(callStart);
      const end = new Date(new Date(start).getTime() + callMinutes * 60 * 1000).toISOString();
      await scheduleCall(form, {
        start,
        end,
        note: stageNote || `Call scheduled for ${formatDdMmYyyyHm(new Date(start))}`,
      });
      const next = useCrmStore.getState().leads.find((item) => leadKey(item) === leadKey(form));
      if (next) setForm(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handOff = async () => {
    setBusy(true);
    setError('');
    try {
      await passToTraining(form);
      const next = useCrmStore.getState().leads.find((item) => leadKey(item) === leadKey(form));
      if (next) setForm(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteStage = async (stage) => {
    setBusy(true);
    setError('');
    try {
      const saved = await deleteLeadComment(form, stage.num);
      setForm(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const addStage = async () => {
    if (!stageNote.trim()) return;
    setBusy(true);
    setError('');
    try {
      await persist(form, stageNote.trim());
      setStageNote('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const scheduleSection = (
    <div ref={scheduleRef} className="h-full space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">Schedule</p>
        <p className="text-xs text-slate-500">Call times and software demo (Google Meet).</p>
      </div>
      {bookedDemoCard}
      {scheduleState === 'overdue' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-rose-200 bg-rose-50 p-2 text-sm text-rose-800">
          <p>
            Overdue: this call was scheduled for {formatDdMmYyyyHm(scheduleAt)} ({formatScheduleRelative(scheduleAt)}).
          </p>
          {privileges.canEditLead ? (
            <button
              type="button"
              disabled={busy}
              className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  const saved = await completeCall(form);
                  setForm(saved);
                } catch (err) {
                  setError(err.message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Mark call done
            </button>
          ) : null}
        </div>
      ) : null}
      {scheduleState === 'soon' ? (
        <p className="rounded border border-amber-200 bg-amber-50 p-2 text-sm text-amber-900">
          Starting soon: call {lead['Customer Name']} {formatScheduleRelative(scheduleAt)}.
        </p>
      ) : null}

      <div className="rounded border border-slate-200 bg-white p-3">
        <p className="text-sm font-medium">Schedule a call</p>
        <p className="text-xs text-slate-500">Saves the time on the lead and creates a calendar event.</p>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <ScheduleDateTimeFields
              value={callStart}
              onChange={(next) => {
                setCallStart(toLocalInput(next));
                setField('Scheduled Date', next);
              }}
              dateLabel="Call date"
              timeLabel="Call time"
            />
          </div>
          <label className="text-sm">
            Duration
            <select
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
              value={callMinutes}
              onChange={(e) => setCallMinutes(Number(e.target.value))}
            >
              {[15, 30, 45, 60].map((item) => (
                <option key={item} value={item}>
                  {item} min
                </option>
              ))}
            </select>
          </label>
        </div>
        {privileges.canEditLead ? (
          <button
            type="button"
            disabled={busy}
            onClick={bookCall}
            className="mt-3 rounded bg-sky-700 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            {busy ? 'Scheduling…' : 'Schedule call'}
          </button>
        ) : null}
      </div>

      <div className="rounded border border-indigo-200 bg-white p-3">
        <p className="text-sm font-medium">Schedule software demo</p>
        <p className="text-xs text-slate-500">
          Creates a Google Calendar event with Google Meet for {demoOwner.name || demoOwner.email || 'this executive'}
          {demoOwner.calendarId ? ` (${demoOwner.calendarId})` : ''} and saves the Meet link on the lead.
        </p>
        <div className="mt-2">
          <ScheduleDateTimeFields
            value={demoStart}
            onChange={setDemoStart}
            dateLabel="Demo date"
            timeLabel="Demo time"
          />
        </div>
        <label className="mt-3 block text-sm">
          Duration
          <select
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
            value={demoMinutes}
            onChange={(e) => setDemoMinutes(Number(e.target.value))}
          >
            {[30, 45, 60, 90].map((item) => (
              <option key={item} value={item}>
                {item} min
              </option>
            ))}
          </select>
        </label>
        <p className="mt-2 text-[11px] text-slate-500">
          {String(form['Email ID'] || '').includes('@')
            ? `Email invite will be sent to ${form['Email ID']}.`
            : 'No client email on this lead, so no email will be sent.'}{' '}
          {form['Contact Number']
            ? `WhatsApp will open for ${form['Contact Number']}.`
            : 'No phone number on this lead, so WhatsApp will not open.'}
        </p>
        {privileges.canEditLead ? (
          <button
            type="button"
            disabled={busy}
            onClick={bookDemo}
            className="mt-3 rounded bg-indigo-700 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            {busy ? 'Scheduling demo…' : 'Schedule demo'}
          </button>
        ) : null}
        {demoResult ? (
          <div className="mt-3 space-y-1 rounded border border-indigo-100 bg-indigo-50 p-2 text-xs text-indigo-950">
            <p>Demo saved for {demoResult.when}.</p>
            {demoResult.meetLink ? (
              <p>
                Google Meet:{' '}
                <a className="underline" href={demoResult.meetLink} target="_blank" rel="noreferrer">
                  {demoResult.meetLink}
                </a>
              </p>
            ) : (
              <p>Meet link was not created. Check calendar access, then schedule again.</p>
            )}
            <p>
              {demoResult.emailSent
                ? 'Email sent to the client.'
                : String(form['Email ID'] || '').includes('@')
                  ? `Email was not sent.${demoResult.emailError ? ` ${demoResult.emailError}` : ''}`
                  : 'No client email on file.'}
            </p>
            {demoResult.chatUrl ? (
              <p>
                <a className="font-medium underline" href={demoResult.chatUrl} target="_blank" rel="noreferrer">
                  Open WhatsApp message
                </a>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );

  const stageComposer = (
    <div className="mt-3 flex gap-2">
      <input
        className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
        value={stageNote}
        onChange={(e) => setStageNote(e.target.value)}
        placeholder={`Stage ${parseStageComments(form.Comments).reduce((max, item) => Math.max(max, item.num), 0) + 1} message`}
      />
      <button
        type="button"
        disabled={busy || !stageNote.trim()}
        onClick={addStage}
        className="rounded bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50"
      >
        Add comment
      </button>
    </div>
  );

  const headerActions =
    commentsOnly || !privileges.canEditLead ? null : showHistory ? (
      <button
        type="button"
        onClick={() => setView('edit')}
        className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
      >
        <Pencil size={14} />
        Edit
      </button>
    ) : (
      <button
        type="button"
        onClick={() => setView('history')}
        className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
      >
        <History size={14} />
        History
      </button>
    );

  return (
    <Modal
      title={`${form['Customer Name']} · ${form._sheet} #${form['Sl No']}`}
      onClose={onClose}
      screen
      headerActions={headerActions}
    >
      {error ? <p className="mb-3 shrink-0 rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p> : null}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.7fr)]">
      {showHistory ? (
        <section className="min-h-0 overflow-y-auto pr-1">
          {initialFocus === 'demo' ? (
            <div className="mb-4">
              <p className="mb-3 text-sm font-semibold text-slate-800">Demo details</p>
              {bookedDemoCard || (
                <p className="rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                  No software demo is booked on this lead.
                </p>
              )}
            </div>
          ) : null}
          <p className="mb-3 text-sm font-semibold text-slate-800">History</p>
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <span className={`rounded px-2 py-0.5 text-xs font-medium ${pipelineColor(form.Status)}`}>
              {form.Status || '—'}
            </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {categoryForStatus(form.Status)}
            </span>
            {form._sheet ? <span className="text-slate-500">{form._sheet}</span> : null}
            {form.Executive && form.Executive !== form._sheet ? (
              <span className="text-slate-500">Attended {form.Executive}</span>
            ) : null}
            {form['Contact Number'] ? <PhoneActions value={form['Contact Number']} compact /> : null}
          </div>
          {initialFocus === 'demo' ? null : bookedDemoCard ? <div className="mb-4">{bookedDemoCard}</div> : null}
          <LeadHistoryTree
            comments={form.Comments}
            currentStatus={form.Status}
            canDelete={privileges.canEditLead}
            busy={busy}
            onDelete={deleteStage}
          />
          {privileges.canEditLead ? stageComposer : null}
        </section>
      ) : (
        <section className="min-h-0 overflow-y-auto pr-1">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              Executive
              <input
                className="mt-1 w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-slate-700"
                value={form._sheet || ''}
                readOnly
              />
            </label>
            <DatePickerField
              label="Date"
              value={form.Date}
              onChange={(next) => setField('Date', next)}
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
                  onChange={(e) => setField(key, e.target.value)}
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
                onChange={(e) => setField('Source', e.target.value)}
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
                value={form.Specialization || ''}
                onChange={(e) => setField('Specialization', e.target.value)}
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
                value={form.Language || ''}
                onChange={(e) => setField('Language', e.target.value)}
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
                onChange={(e) => setField('Region', e.target.value)}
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
                onChange={(e) => setField('Status', e.target.value)}
              >
                {VISIBLE_PIPELINE_STATUSES.includes(form.Status) ? null : (
                  <option value={form.Status}>{form.Status}</option>
                )}
                {STATUS_OPT_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.statuses.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>

          {privileges.canEditLead ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={save} disabled={busy} className="rounded bg-slate-900 px-4 py-2 text-white">
                Save lead
              </button>
              {actions.map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={busy}
                  onClick={() => applyStatus(status)}
                  className="rounded border border-slate-300 px-3 py-2 text-sm"
                >
                  {status}
                </button>
              ))}
              {!closed ? (
                <button
                  type="button"
                  onClick={() => onCloseDeal(form)}
                  className="rounded bg-emerald-700 px-4 py-2 text-white"
                >
                  Close lead
                </button>
              ) : null}
              {privileges.canPassToTraining && isCompletedStatus(form.Status) && !trainingClient ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handOff}
                  className="rounded bg-sky-700 px-4 py-2 text-white disabled:opacity-50"
                >
                  {busy ? 'Passing…' : 'Pass to training team'}
                </button>
              ) : null}
              {trainingClient ? (
                <span className="self-center text-sm text-sky-800">
                  Passed to training · {normalizeTrainingStatus(trainingClient.Training_Status)}
                  {trainingClient.Assigned_Trainer ? ` · ${trainingClient.Assigned_Trainer}` : ''}
                </span>
              ) : null}
            </div>
          ) : null}
        </section>
      )}

      <aside className="min-h-0 overflow-y-auto">{scheduleSection}</aside>
      </div>
    </Modal>
  );
}
