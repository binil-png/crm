import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, GripVertical } from 'lucide-react';
import useNow from '../../hooks/useNow';
import {
  appendStageComment,
  formatDdMmYyyy,
  formatDdMmYyyyHm,
  getCallScheduleState,
  getDemoScheduleState,
  getLeadScheduleAt,
  isBookedSoftwareDemo,
  isClosedStatus,
  leadDisplayName,
  leadKey,
  leadMatchesSearch,
  parseSheetDate,
  pipelineColor,
} from '../../utils/constants';
import DropLoadingOverlay from '../shared/DropLoadingOverlay';

const START_HOUR = 8;
const END_HOUR = 20;
const SLOT_MINUTES = 30;
const ROW_HEIGHT = 28;
const DAY_COUNT = 7;
const CALL_MINUTES = 30;
const DEMO_MINUTES = 60;
const DRAG_THRESHOLD_PX = 6;
const DAY_HEADER_PX = 44;
const VISIBLE_HOURS = 8;
const MIN_CALENDAR_PX = VISIBLE_HOURS * (60 / SLOT_MINUTES) * ROW_HEIGHT + DAY_HEADER_PX;
const GRID_MINUTES = (END_HOUR - START_HOUR) * 60;

const slotCount = GRID_MINUTES / SLOT_MINUTES;
const slots = Array.from({ length: slotCount }, (_, index) => {
  const minutes = START_HOUR * 60 + index * SLOT_MINUTES;
  return { hour: Math.floor(minutes / 60), minute: minutes % 60, index };
});

const startOfWeek = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  const weekday = date.getDay();
  date.setDate(date.getDate() + (weekday === 0 ? -6 : 1 - weekday));
  return date;
};

const addDays = (value, days) => {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
};

const sameDate = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const atSlot = (day, hour, minute) => {
  const date = new Date(day);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const minutesFromStart = (date) => date.getHours() * 60 + date.getMinutes() - START_HOUR * 60;

const formatClock = (hour, minute) => {
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
};

const formatClockLabel = (hour, minute) => {
  if (minute !== 0) return '';
  const period = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 || 12} ${period}`;
};

const addClockMinutes = (hour, minute, extra) => {
  const total = hour * 60 + minute + extra;
  const wrapped = ((total % (24 * 60)) + 24 * 60) % (24 * 60);
  return { hour: Math.floor(wrapped / 60), minute: wrapped % 60 };
};

const leadDetailParts = (lead) => {
  const place = [lead?.City, lead?.State].map((item) => String(item || '').trim()).filter(Boolean).join(', ');
  return [lead?.['Contact Number'], lead?.['Email ID'], place, lead?.Specialization, lead?.Source, lead?.['Source(Remarks)']]
    .map((item) => String(item || '').trim())
    .filter(Boolean);
};

const scheduleKindOf = (lead) => {
  if (!lead || isClosedStatus(lead.Status)) return '';
  if (isBookedSoftwareDemo(lead)) return 'demo';
  if (!getLeadScheduleAt(lead)) return '';
  if (getCallScheduleState(lead) === 'none') return '';
  return 'call';
};

const blockBox = (start, minutes) => {
  const raw = minutesFromStart(start);
  const topMin = Math.max(0, Math.min(GRID_MINUTES - SLOT_MINUTES, raw));
  const endMin = Math.min(GRID_MINUTES, Math.max(topMin + SLOT_MINUTES, raw + minutes));
  return {
    top: (topMin / SLOT_MINUTES) * ROW_HEIGHT + 2,
    height: Math.max(ROW_HEIGHT - 4, ((endMin - topMin) / SLOT_MINUTES) * ROW_HEIGHT - 4),
  };
};

const layoutDayEvents = (events) => {
  const sorted = [...events].sort((a, b) => a.start - b.start);
  const active = [];
  const placed = sorted.map((event) => {
    const startMin = event.start.getHours() * 60 + event.start.getMinutes();
    const endMin = startMin + event.minutes;
    for (let index = active.length - 1; index >= 0; index -= 1) {
      if (active[index].endMin <= startMin) active.splice(index, 1);
    }
    const used = new Set(active.map((item) => item.lane));
    let lane = 0;
    while (used.has(lane)) lane += 1;
    const item = { ...event, lane, endMin };
    active.push(item);
    return item;
  });
  const laneCount = placed.reduce((max, item) => Math.max(max, item.lane + 1), 1);
  return placed.map((item) => ({ ...item, laneCount }));
};

const slotFromPointer = (clientY, column) => {
  const rect = column.getBoundingClientRect();
  const index = Math.max(0, Math.min(slotCount - 1, Math.floor((clientY - rect.top) / ROW_HEIGHT)));
  return slots[index];
};

const slotFromClientPoint = (clientX, clientY, calendarEl) => {
  if (!calendarEl) return null;
  const columns = calendarEl.querySelectorAll('[data-day-column]');
  for (const column of columns) {
    const rect = column.getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right) continue;
    const clampedY = Math.min(Math.max(clientY, rect.top), rect.bottom - 1);
    const slot = slotFromPointer(clampedY, column);
    return {
      dayKey: column.getAttribute('data-day-column'),
      dayIndex: Number(column.getAttribute('data-day-index')),
      hour: slot.hour,
      minute: slot.minute,
    };
  }
  return null;
};

const scrollCalendarTowardPointer = (scroller, clientY) => {
  if (!scroller) return;
  const rect = scroller.getBoundingClientRect();
  if (clientY < rect.top + 36) scroller.scrollTop -= 20;
  else if (clientY > rect.bottom - 36) scroller.scrollTop += 20;
};

export default function SalesScheduleCalendar({
  leads,
  allLeads,
  canEdit,
  onOpenLead,
  scheduleCall,
  scheduleSoftwareDemo,
  updateLead,
}) {
  const now = useNow(60000);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [newKind, setNewKind] = useState('call');
  const [kindByLead, setKindByLead] = useState({});
  const [selectedKey, setSelectedKey] = useState('');
  const [leadQuery, setLeadQuery] = useState('');
  const [hoverSlot, setHoverSlot] = useState(null);
  const [dragItem, setDragItem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const previewRef = useRef(null);
  const previewPos = useRef({ x: 0, y: 0 });
  const calendarRef = useRef(null);
  const pointerDragRef = useRef(null);
  const hoverSlotRef = useRef(null);
  const dropHandledRef = useRef(false);
  const dragSeqRef = useRef(0);
  const daysRef = useRef([]);
  const placeAtRef = useRef(async () => {});
  const dropAtPointRef = useRef(() => {});
  const endDragRef = useRef(() => {});
  const updateHoverSlotRef = useRef(() => {});
  const busyRef = useRef(false);

  const days = useMemo(() => Array.from({ length: DAY_COUNT }, (_, index) => addDays(weekStart, index)), [weekStart]);
  const today = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);

  const scheduleLeads = allLeads || leads;

  const events = useMemo(() => {
    const weekEnd = addDays(weekStart, DAY_COUNT);
    return scheduleLeads.flatMap((lead) => {
      const kind = scheduleKindOf(lead);
      const start = getLeadScheduleAt(lead);
      if (!kind || !start || start < weekStart || start >= weekEnd) return [];
      const state = kind === 'demo' ? getDemoScheduleState(lead, now) : getCallScheduleState(lead, now);
      return [
        {
          id: leadKey(lead),
          lead,
          name: leadDisplayName(lead) || 'Lead',
          kind,
          start,
          minutes: kind === 'demo' ? DEMO_MINUTES : CALL_MINUTES,
          state,
          sheet: lead._sheet || '',
        },
      ];
    });
  }, [scheduleLeads, weekStart, now]);

  const listedLeads = useMemo(() => {
    const needle = leadQuery.trim();
    const pool = scheduleLeads;
    return pool
      .filter((lead) => {
        if (isClosedStatus(lead.Status)) return false;
        return leadMatchesSearch(lead, needle);
      })
      .sort((a, b) => {
        const aAt = getLeadScheduleAt(a)?.getTime() || 0;
        const bAt = getLeadScheduleAt(b)?.getTime() || 0;
        if (aAt !== bAt) return (aAt || Number.MAX_SAFE_INTEGER) - (bAt || Number.MAX_SAFE_INTEGER);
        const time = (parseSheetDate(b.Date)?.getTime() || 0) - (parseSheetDate(a.Date)?.getTime() || 0);
        if (time) return time;
        const row = (Number(b._row) || Number(b['Sl No']) || 0) - (Number(a._row) || Number(a['Sl No']) || 0);
        return row;
      });
  }, [scheduleLeads, leadQuery]);
  const listedWithTime = listedLeads.filter((lead) => getLeadScheduleAt(lead)).length;

  const hoverKey = hoverSlot ? `${hoverSlot.dayKey}-${hoverSlot.hour}-${hoverSlot.minute}` : '';

  const movePreview = (x, y) => {
    if (!x && !y) return;
    previewPos.current = { x, y };
    if (!previewRef.current) return;
    previewRef.current.style.transform = `translate(${x + 14}px, ${y + 14}px)`;
  };

  const updateHoverSlot = (next) => {
    hoverSlotRef.current = next || null;
    setHoverSlot((prev) => {
      if (!next) return null;
      if (prev && prev.dayKey === next.dayKey && prev.hour === next.hour && prev.minute === next.minute) return prev;
      return next;
    });
  };

  const endDrag = () => {
    dragSeqRef.current += 1;
    pointerDragRef.current = null;
    hoverSlotRef.current = null;
    setDragItem(null);
    setHoverSlot(null);
  };

  const resolveDropSlot = (clientX, clientY) => {
    const found = slotFromClientPoint(clientX, clientY, calendarRef.current);
    if (found) return found;
    const hovered = hoverSlotRef.current;
    if (!hovered) return null;
    return {
      dayKey: hovered.dayKey,
      dayIndex: daysRef.current.findIndex((item) => item.toDateString() === hovered.dayKey),
      hour: hovered.hour,
      minute: hovered.minute,
    };
  };

  const dropAtPoint = (clientX, clientY, payload) => {
    if (dropHandledRef.current || !payload) return;
    dropHandledRef.current = true;
    const found = resolveDropSlot(clientX, clientY);
    endDrag();
    if (!found) return;
    const day =
      Number.isInteger(found.dayIndex) && found.dayIndex >= 0
        ? daysRef.current[found.dayIndex]
        : daysRef.current.find((entry) => entry.toDateString() === found.dayKey);
    if (day) placeAtRef.current(day, found.hour, found.minute, payload);
  };

  const startPointerDrag = (event, item) => {
    if (!canEdit || event.button !== 0 || busyRef.current) return;
    dropHandledRef.current = false;
    pointerDragRef.current = {
      item,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
    };
  };

  const placeAt = async (day, hour, minute, payload) => {
    if (!canEdit || busyRef.current || !payload?.id) return;
    const lead =
      (allLeads || leads).find((item) => leadKey(item) === payload.id) ||
      leads.find((item) => leadKey(item) === payload.id);
    if (!lead) {
      setError('That lead is no longer in this list.');
      return;
    }
    const start = atSlot(day, hour, minute);
    const kind = payload.scheduleKind === 'demo' ? 'demo' : 'call';
    if (payload.kind === 'schedule') {
      const current = getLeadScheduleAt(lead);
      if (current && current.getTime() === start.getTime()) return;
    }
    busyRef.current = true;
    setBusy(true);
    setError('');
    const when = formatDdMmYyyyHm(start);
    try {
      if (payload.kind === 'schedule' && kind === 'demo') {
        await updateLead(lead, {
          'Scheduled Date': when,
          Comments: appendStageComment(lead.Comments, `Software demo rescheduled for ${when}`, lead.Status),
        });
        return;
      }
      if (payload.kind === 'schedule' || kind === 'call') {
        const note =
          payload.kind === 'schedule' ? `Call rescheduled for ${when}` : `Call scheduled for ${when}`;
        await scheduleCall(lead, {
          start,
          end: new Date(start.getTime() + CALL_MINUTES * 60 * 1000),
          note,
        });
        if (payload.kind !== 'schedule') setSelectedKey('');
        return;
      }
      await scheduleSoftwareDemo(lead, {
        start,
        end: new Date(start.getTime() + DEMO_MINUTES * 60 * 1000),
        note: `Software demo scheduled for ${when}`,
      });
      setSelectedKey('');
    } catch (err) {
      setError(err.message || 'Could not save that schedule.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  daysRef.current = days;
  placeAtRef.current = placeAt;
  dropAtPointRef.current = dropAtPoint;
  endDragRef.current = endDrag;
  updateHoverSlotRef.current = updateHoverSlot;

  useEffect(() => {
    const node = calendarRef.current;
    if (!node) return;
    const minutes = new Date().getHours() * 60 + new Date().getMinutes() - START_HOUR * 60 - 60;
    node.scrollTop = Math.max(0, (minutes / SLOT_MINUTES) * ROW_HEIGHT);
  }, []);

  useEffect(() => {
    if (!dragItem) return undefined;
    const previousUserSelect = document.body.style.userSelect;
    const previousCursor = document.body.style.cursor;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'grabbing';
    return () => {
      document.body.style.userSelect = previousUserSelect;
      document.body.style.cursor = previousCursor;
    };
  }, [dragItem]);

  useEffect(() => {
    const hoverFromPoint = (clientX, clientY) => {
      const found = slotFromClientPoint(clientX, clientY, calendarRef.current);
      if (!found) {
        updateHoverSlotRef.current(null);
        return;
      }
      const day =
        Number.isInteger(found.dayIndex) && found.dayIndex >= 0
          ? daysRef.current[found.dayIndex]
          : daysRef.current.find((item) => item.toDateString() === found.dayKey);
      updateHoverSlotRef.current({
        day,
        dayKey: found.dayKey,
        hour: found.hour,
        minute: found.minute,
      });
    };

    const onMove = (event) => {
      const drag = pointerDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (!drag.active) {
        if (distance < DRAG_THRESHOLD_PX) return;
        drag.active = true;
        previewPos.current = { x: event.clientX, y: event.clientY };
        setDragItem(drag.item);
      }
      if (event.cancelable) event.preventDefault();
      movePreview(event.clientX, event.clientY);
      scrollCalendarTowardPointer(calendarRef.current, event.clientY);
      hoverFromPoint(event.clientX, event.clientY);
    };

    const finish = (event) => {
      const drag = pointerDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const active = drag.active;
      const item = drag.item;
      pointerDragRef.current = null;
      if (!active) {
        endDragRef.current();
        return;
      }
      const eatNextClick = (clickEvent) => {
        clickEvent.preventDefault();
        clickEvent.stopPropagation();
        window.removeEventListener('click', eatNextClick, true);
      };
      window.addEventListener('click', eatNextClick, true);
      dropAtPointRef.current(event.clientX, event.clientY, item);
    };

    const cancelPointerDrag = (event) => {
      const drag = pointerDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      pointerDragRef.current = null;
      endDragRef.current();
    };

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (!pointerDragRef.current) return;
      pointerDragRef.current = null;
      endDragRef.current();
    };

    window.addEventListener('pointermove', onMove, { passive: false, capture: true });
    window.addEventListener('pointerup', finish, true);
    window.addEventListener('pointercancel', cancelPointerDrag, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointermove', onMove, { capture: true });
      window.removeEventListener('pointerup', finish, true);
      window.removeEventListener('pointercancel', cancelPointerDrag, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const weekLabel = `${formatDdMmYyyy(days[0])} – ${formatDdMmYyyy(days[6])}`;
  const dragTimeSlot = dragItem && hoverSlot;
  const dragTimeLabel = dragTimeSlot
    ? `${dragTimeSlot.day ? `${dragTimeSlot.day.toLocaleDateString(undefined, { weekday: 'short' })} ${dragTimeSlot.day.getDate()} · ` : ''}${formatClock(
        dragTimeSlot.hour,
        dragTimeSlot.minute
      )} – ${formatClock(
        addClockMinutes(dragTimeSlot.hour, dragTimeSlot.minute, dragItem.minutes || CALL_MINUTES).hour,
        addClockMinutes(dragTimeSlot.hour, dragTimeSlot.minute, dragItem.minutes || CALL_MINUTES).minute
      )}`
    : 'Drop on a time slot';
  const nowMinutes = minutesFromStart(now);
  const showNowLine = nowMinutes >= 0 && nowMinutes <= GRID_MINUTES;

  return (
    <section className="relative flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-800">
            {events.length === 1 ? '1 schedule this week' : `${events.length} schedules this week`}
          </p>
          <p className="text-xs text-slate-500">
            Set Call or Demo on a lead, then drag it onto a time. Drag a block to reschedule it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BookingKindToggle
            value={newKind}
            disabled={!canEdit}
            onChange={(kind) => {
              setNewKind(kind);
              setKindByLead({});
            }}
          />
          <button
            type="button"
            className="rounded border border-slate-300 bg-white px-2 py-1.5"
            onClick={() => setWeekStart((value) => addDays(value, -7))}
            aria-label="Previous week"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
            onClick={() => setWeekStart(startOfWeek(new Date()))}
          >
            Today
          </button>
          <button
            type="button"
            className="rounded border border-slate-300 bg-white px-2 py-1.5"
            onClick={() => setWeekStart((value) => addDays(value, 7))}
            aria-label="Next week"
          >
            <ChevronRight size={16} />
          </button>
          <p className="min-w-[180px] text-sm font-medium">{weekLabel}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-[11px]">
        <span className="rounded bg-sky-100 px-2 py-1 text-sky-900">Call</span>
        <span className="rounded bg-indigo-100 px-2 py-1 text-indigo-900">Demo</span>
        <span className="rounded bg-rose-100 px-2 py-1 text-rose-900">Overdue</span>
      </div>

      {error ? <p className="rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p> : null}

      <div
        className="grid min-h-0 items-stretch gap-4 lg:grid-cols-[300px_minmax(0,1fr)]"
        style={{ minHeight: MIN_CALENDAR_PX, height: `max(${MIN_CALENDAR_PX}px, calc(100vh - 18rem))` }}
      >
        <aside className="flex min-h-0 flex-col rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-sm font-medium">Leads</p>
          <p className="mb-2 text-xs text-slate-500">
            {listedLeads.length} {listedLeads.length === 1 ? 'lead' : 'leads'}
            {listedWithTime ? ` · ${listedWithTime} with a time` : ''}
          </p>
          <input
            className="mb-2 w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            placeholder="Search leads"
            value={leadQuery}
            onChange={(event) => setLeadQuery(event.target.value)}
          />
          <div className="min-h-0 flex-1 space-y-2 overflow-auto">
            {listedLeads.length === 0 ? (
              <p className="rounded border border-dashed border-slate-300 p-3 text-sm text-slate-500">
                No leads in the current filters.
              </p>
            ) : null}
            {listedLeads.length > 80 ? (
              <p className="text-[11px] text-slate-400">Showing 80 of {listedLeads.length}. Search to narrow the list.</p>
            ) : null}
            {listedLeads.slice(0, 80).map((lead) => (
              <LeadChip
                key={leadKey(lead)}
                lead={lead}
                selected={selectedKey === leadKey(lead)}
                canEdit={canEdit}
                dragging={dragItem?.id === leadKey(lead)}
                bookingKind={kindByLead[leadKey(lead)] || scheduleKindOf(lead) || newKind}
                onBookingKind={(kind) =>
                  setKindByLead((current) => ({ ...current, [leadKey(lead)]: kind }))
                }
                onSelect={() => setSelectedKey((current) => (current === leadKey(lead) ? '' : leadKey(lead)))}
                onPointerDown={(event) => {
                  const scheduleKind = kindByLead[leadKey(lead)] || scheduleKindOf(lead) || newKind;
                  startPointerDrag(event, {
                    kind: 'lead',
                    id: leadKey(lead),
                    name: leadDisplayName(lead) || lead['Contact Number'] || 'Lead',
                    scheduleKind,
                    minutes: scheduleKind === 'demo' ? DEMO_MINUTES : CALL_MINUTES,
                  });
                }}
              />
            ))}
          </div>
        </aside>

        <div ref={calendarRef} className="min-h-0 overflow-auto rounded-lg border border-slate-300 bg-white">
          <div className="grid min-w-[900px]" style={{ gridTemplateColumns: `56px repeat(${DAY_COUNT}, minmax(0, 1fr))` }}>
            <div className="sticky top-0 z-10 border-b border-slate-300 bg-slate-50" />
            {days.map((day) => (
              <div
                key={day.toISOString()}
                className={`sticky top-0 z-10 border-b border-l border-slate-300 bg-slate-50 px-2 py-2 text-center text-xs ${
                  sameDate(day, today) ? 'font-semibold text-sky-800' : 'text-slate-600'
                }`}
              >
                <p className="uppercase">{day.toLocaleDateString(undefined, { weekday: 'short' })}</p>
                <p className="text-sm">{day.getDate()}</p>
              </div>
            ))}

            <div>
              {slots.map((slot) => (
                <div
                  key={`label-${slot.index}`}
                  className="border-t border-slate-200 px-2 text-[11px] text-slate-400"
                  style={{ height: ROW_HEIGHT }}
                >
                  {formatClockLabel(slot.hour, slot.minute)}
                </div>
              ))}
            </div>

            {days.map((day, index) => (
              <DayColumn
                key={day.toISOString()}
                day={day}
                dayIndex={index}
                isToday={sameDate(day, today)}
                hoverKey={hoverKey}
                canEdit={canEdit}
                selectedKey={selectedKey}
                newKind={kindByLead[selectedKey] || newKind}
                dragItem={dragItem}
                events={layoutDayEvents(events.filter((event) => sameDate(event.start, day)))}
                nowTop={sameDate(day, today) && showNowLine ? (nowMinutes / SLOT_MINUTES) * ROW_HEIGHT : null}
                onHover={updateHoverSlot}
                onPlace={(hour, minute, payload) => placeAt(day, hour, minute, payload)}
                onOpen={(event) => onOpenLead(event.lead, event.kind === 'demo' ? 'demo' : 'history')}
                onBeginDrag={(pointerEvent, event) =>
                  startPointerDrag(pointerEvent, {
                    kind: 'schedule',
                    id: event.id,
                    name: event.name,
                    scheduleKind: event.kind,
                    minutes: event.minutes,
                  })
                }
              />
            ))}
          </div>
        </div>
      </div>

      <DropLoadingOverlay show={busy} label="Saving schedule…" />

      {dragItem ? (
        <div
          ref={previewRef}
          className={`pointer-events-none fixed top-0 left-0 z-[80] w-52 rounded-lg border bg-white px-2.5 py-2 shadow-lg ${
            dragItem.scheduleKind === 'demo' ? 'border-indigo-400' : 'border-sky-300'
          }`}
          style={{ transform: `translate(${previewPos.current.x + 14}px, ${previewPos.current.y + 14}px)` }}
        >
          <p className="truncate text-sm font-medium text-slate-800">{dragItem.name}</p>
          <p className="truncate text-[11px] text-slate-500">
            {dragItem.kind === 'schedule' ? 'Reschedule' : 'New'} · {dragItem.scheduleKind === 'demo' ? 'Demo' : 'Call'}
          </p>
          <p className={`mt-1 text-sm font-semibold ${dragItem.scheduleKind === 'demo' ? 'text-indigo-800' : 'text-sky-800'}`}>
            {dragTimeLabel}
          </p>
        </div>
      ) : null}
    </section>
  );
}

function BookingKindToggle({ value, onChange, disabled = false, compact = false }) {
  const buttonClass = compact ? 'rounded px-1.5 py-0.5 text-[10px]' : 'rounded-md px-2.5 py-1.5 text-sm';
  return (
    <div
      className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5"
      role="group"
      aria-label="Call or demo"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange('call')}
        className={`${buttonClass} disabled:opacity-50 ${value === 'call' ? 'bg-sky-700 text-white' : 'text-slate-600'}`}
      >
        Call
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange('demo')}
        className={`${buttonClass} disabled:opacity-50 ${value === 'demo' ? 'bg-indigo-700 text-white' : 'text-slate-600'}`}
      >
        Demo
      </button>
    </div>
  );
}

function LeadChip({ lead, selected, canEdit, dragging, bookingKind, onBookingKind, onSelect, onPointerDown }) {
  const name = leadDisplayName(lead);
  const status = String(lead.Status || '').trim();
  const details = leadDetailParts(lead);
  const executive = String(lead._sheet || lead.Executive || '').trim();
  const scheduledAt = getLeadScheduleAt(lead);
  const scheduleKind = scheduleKindOf(lead);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      onPointerDown={onPointerDown}
      className={`flex w-full touch-none items-start gap-2 rounded-lg border px-2 py-2 text-left select-none ${
        canEdit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      } ${dragging ? 'opacity-60' : ''} ${
        selected ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
      }`}
    >
      <GripVertical size={14} className="pointer-events-none mt-1 shrink-0 text-slate-400" />
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-sm font-medium leading-snug text-slate-900">{name || 'No name'}</span>
          <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${pipelineColor(status)}`}>
            {status || 'No status'}
          </span>
        </span>
        {canEdit ? (
          <span className="mt-1 block">
            <BookingKindToggle compact value={bookingKind} onChange={onBookingKind} />
          </span>
        ) : null}
        <span className="mt-1 line-clamp-3 block text-xs leading-snug text-slate-600">
          {details.length ? details.join(' · ') : 'No contact details'}
        </span>
        {scheduledAt ? (
          <span className="mt-0.5 block truncate text-[10px] font-medium text-slate-600">
            {scheduleKind === 'demo' ? 'Demo' : 'Call'} · {formatDdMmYyyyHm(scheduledAt)}
          </span>
        ) : (
          <span className="mt-0.5 block truncate text-[10px] text-slate-400">No time scheduled</span>
        )}
        <span className="mt-0.5 block truncate text-[10px] text-slate-400">
          {[lead.Date ? formatDdMmYyyy(lead.Date) : '', executive].filter(Boolean).join(' · ')}
        </span>
      </span>
    </div>
  );
}

function DayColumn({
  day,
  dayIndex,
  isToday,
  hoverKey,
  canEdit,
  selectedKey,
  newKind,
  dragItem,
  events,
  nowTop,
  onHover,
  onPlace,
  onOpen,
  onBeginDrag,
}) {
  const dayKey = day.toDateString();
  const hoverThisDay = hoverKey.startsWith(`${dayKey}-`);
  const ghostMinutes = dragItem?.minutes || CALL_MINUTES;
  const ghostSlot = hoverThisDay && dragItem ? slots.find((slot) => hoverKey === `${dayKey}-${slot.hour}-${slot.minute}`) : null;
  const ghostEnd = ghostSlot ? addClockMinutes(ghostSlot.hour, ghostSlot.minute, ghostMinutes) : null;

  return (
    <div
      data-day-column={dayKey}
      data-day-index={dayIndex}
      className={`relative border-l border-slate-200 ${isToday ? 'bg-sky-50/40' : ''}`}
    >
      {slots.map((slot) => {
        const key = `${dayKey}-${slot.hour}-${slot.minute}`;
        return (
          <div
            key={key}
            className={`border-t border-slate-100 ${hoverKey === key ? 'bg-sky-100' : selectedKey ? 'hover:bg-sky-50' : 'hover:bg-slate-50'}`}
            style={{ height: ROW_HEIGHT }}
            onClick={() => {
              if (!canEdit || !selectedKey) return;
              onPlace(slot.hour, slot.minute, {
                kind: 'lead',
                id: selectedKey,
                scheduleKind: newKind,
                minutes: newKind === 'demo' ? DEMO_MINUTES : CALL_MINUTES,
              });
            }}
          />
        );
      })}

      {nowTop != null ? (
        <div className="pointer-events-none absolute right-0 left-0 z-20 border-t-2 border-rose-500" style={{ top: nowTop }} />
      ) : null}

      {events.map((event) => {
        const box = blockBox(event.start, event.minutes);
        const tone =
          event.state === 'overdue'
            ? 'bg-rose-100 text-rose-900'
            : event.kind === 'demo'
              ? 'bg-indigo-100 text-indigo-900'
              : 'bg-sky-100 text-sky-900';
        const width = `calc((100% - 8px) / ${event.laneCount} - 2px)`;
        const left = `calc(4px + ${event.lane} * ((100% - 8px) / ${event.laneCount}))`;
        return (
          <div
            key={event.id}
            role="button"
            tabIndex={0}
            title={`${event.name} · ${event.kind === 'demo' ? 'Demo' : 'Call'} · ${formatDdMmYyyyHm(event.start)}${
              event.sheet ? ` · ${event.sheet}` : ''
            }`}
            onClick={(clickEvent) => {
              clickEvent.stopPropagation();
              onOpen(event);
            }}
            onKeyDown={(keyEvent) => {
              if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
                keyEvent.preventDefault();
                onOpen(event);
              }
            }}
            onPointerDown={(pointerEvent) => {
              pointerEvent.stopPropagation();
              onBeginDrag(pointerEvent, event);
            }}
            className={`absolute z-10 overflow-hidden rounded px-1.5 py-0.5 text-left text-[11px] shadow-sm ${tone} ${
              canEdit ? 'cursor-grab touch-none select-none active:cursor-grabbing' : 'cursor-pointer'
            } ${dragItem?.id === event.id ? 'pointer-events-none ring-2 ring-sky-400 ring-offset-1' : ''}`}
            style={{ top: box.top, height: box.height, left, width }}
          >
            <span className="block truncate font-medium">{event.name}</span>
            <span className="block truncate opacity-80">
              {event.kind === 'demo' ? 'Demo' : 'Call'} · {formatClock(event.start.getHours(), event.start.getMinutes())}
              {event.sheet ? ` · ${event.sheet}` : ''}
            </span>
          </div>
        );
      })}

      {ghostSlot && dragItem ? (
        <div
          className={`pointer-events-none absolute z-20 overflow-hidden rounded border-2 border-dashed px-1.5 py-0.5 text-left text-[11px] shadow-sm ${
            dragItem.scheduleKind === 'demo'
              ? 'border-indigo-500 bg-indigo-100/90 text-indigo-900'
              : 'border-sky-500 bg-sky-100/90 text-sky-900'
          }`}
          style={{
            top: (minutesFromStart(atSlot(day, ghostSlot.hour, ghostSlot.minute)) / SLOT_MINUTES) * ROW_HEIGHT + 2,
            height: Math.max(ROW_HEIGHT - 4, (ghostMinutes / SLOT_MINUTES) * ROW_HEIGHT - 4),
            left: 4,
            right: 4,
          }}
        >
          <span className="block truncate font-medium">{dragItem.name}</span>
          <span className="block truncate">
            {dragItem.scheduleKind === 'demo' ? 'Demo' : 'Call'} · {formatClock(ghostSlot.hour, ghostSlot.minute)} –{' '}
            {formatClock(ghostEnd.hour, ghostEnd.minute)}
          </span>
        </div>
      ) : null}
    </div>
  );
}
