import { create } from 'zustand';
import * as sheets from '../services/sheetsService';
import {
  createCalendarEvent,
  createGoogleMeetLink,
  createMeetCalendarEvent,
  eventMeetLink,
  patchCalendarEvent,
} from '../services/calendarService';
import { sendSoftwareDemoEmail, sendTrainingSessionEmail } from '../services/mailService';
import { getSpreadsheetStamp } from '../services/driveService';
import { cancelTimedPush, currentUserEmail, scheduleTimedPush } from '../services/pushNotifications';
import { notifyCallScheduled, notifyPassedToTraining } from '../services/notifications';
import {
  appendStageComment,
  createId,
  formatDdMmYyyy,
  calendarIdForEmail,
  calendarOwnerForLead,
  formatDdMmYyyyHm,
  leadKey,
  listTrainingTeam,
  nowIso,
  findClientForLead,
  findLeadForClient,
  isCompletedStatus,
  removeStageComment,
  todayInput,
  trainingLeadId,
} from '../utils/constants';

const replaceLead = (leads, next) =>
  leads.map((lead) => (leadKey(lead) === leadKey(next) ? next : lead));

const sheetTitleKey = (value) => String(value || '').trim().toLowerCase();

const pendingLeadsMissingFrom = (current = [], fetched = []) => {
  const fetchedKeys = new Set(fetched.map(leadKey));
  const fetchedIdentity = new Set(
    fetched.map((lead) => `${sheetTitleKey(lead._sheet)}#${String(lead['Sl No'] || '').trim()}`)
  );
  return current.filter((lead) => {
    if (!lead._pendingSync) return false;
    if (fetchedKeys.has(leadKey(lead))) return false;
    const serial = String(lead['Sl No'] || '').trim();
    if (serial && fetchedIdentity.has(`${sheetTitleKey(lead._sheet)}#${serial}`)) return false;
    return true;
  });
};

const withPendingLeads = (current = [], fetched = []) => {
  const pending = pendingLeadsMissingFrom(current, fetched);
  return pending.length ? [...pending, ...fetched] : fetched;
};

const countLeadsBySheet = (leads = []) => {
  const map = {};
  leads.forEach((lead) => {
    const name = String(lead._sheet || '').trim();
    if (!name) return;
    const existing = Object.keys(map).find((key) => key.toLowerCase() === name.toLowerCase());
    const key = existing || name;
    map[key] = (map[key] || 0) + 1;
  });
  return map;
};

const upsertSheetCount = (current = {}, title, count) => {
  const next = { ...current };
  const wanted = String(title || '').trim();
  if (!wanted) return next;
  Object.keys(next).forEach((key) => {
    if (key.toLowerCase() === wanted.toLowerCase()) delete next[key];
  });
  next[wanted] = count;
  return next;
};

let refreshPromise = null;
let sheetLoadToken = 0;

export const useCrmStore = create((set, get) => ({
  leads: [],
  leadSheets: [],
  leadCountsBySheet: {},
  focusedLeadSheet: '',
  clients: [],
  sessions: [],
  messages: [],
  worklogs: [],
  users: [],
  workbookConfig: null,
  loading: false,
  syncing: false,
  lastSyncedAt: 0,
  remoteStamp: '',
  error: '',

  setError: (error) => set({ error }),

  refreshAll: async ({ silent = false, force = false } = {}) => {
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      if (!silent) set({ loading: true, error: '' });
      try {
        const focused = force ? '' : String(get().focusedLeadSheet || '').trim();
        const stamp = await getSpreadsheetStamp();
        if (
          silent &&
          !force &&
          stamp &&
          stamp === get().remoteStamp &&
          (get().leads.length || get().clients.length || get().sessions.length)
        ) {
          return;
        }
        if (silent) set({ syncing: true });

        if (focused) {
          const rows = await sheets.getLeadsFromSheet(focused);
          if (String(get().focusedLeadSheet || '').trim() !== focused) {
            set({ loading: false, syncing: false });
            return;
          }
          const fetchedTitle = String(rows[0]?._sheet || focused).trim();
          set({
            leads: withPendingLeads(get().leads, rows),
            leadCountsBySheet: upsertSheetCount(get().leadCountsBySheet, fetchedTitle, rows.length),
            loading: false,
            syncing: false,
            lastSyncedAt: Date.now(),
            remoteStamp: stamp || get().remoteStamp,
            error: '',
          });
          return;
        }

        const snapshot = await sheets.loadCrmSnapshot();
        const focusedNow = String(get().focusedLeadSheet || '').trim();
        if (focusedNow && !force) {
          set({
            leadSheets: snapshot.leadSheets,
            leadCountsBySheet: countLeadsBySheet(snapshot.leads),
            clients: snapshot.clients,
            sessions: snapshot.sessions,
            messages: snapshot.messages,
            worklogs: snapshot.worklogs,
            users: snapshot.users || [],
            loading: false,
            syncing: false,
            lastSyncedAt: Date.now(),
            remoteStamp: stamp || get().remoteStamp,
            error: '',
          });
          return;
        }
        set({
          leads: withPendingLeads(get().leads, snapshot.leads),
          leadSheets: snapshot.leadSheets,
          leadCountsBySheet: countLeadsBySheet(snapshot.leads),
          clients: snapshot.clients,
          sessions: snapshot.sessions,
          messages: snapshot.messages,
          worklogs: snapshot.worklogs,
          users: snapshot.users || [],
          focusedLeadSheet: '',
          loading: false,
          syncing: false,
          lastSyncedAt: Date.now(),
          remoteStamp: stamp || get().remoteStamp,
          error: '',
        });
      } catch (error) {
        const quota = sheets.isSheetsQuotaError(error);
        const message = quota
          ? 'Google Sheets read limit reached. Sync paused and will retry automatically.'
          : error.message || 'Failed to load CRM data.';
        set({ loading: false, syncing: false, error: silent && !quota ? get().error : message });
        if (quota || !silent) throw error;
      }
    })().finally(() => {
      refreshPromise = null;
    });

    return refreshPromise;
  },

  loadLeadSheetNames: async () => {
    const current = get().leadSheets;
    if (current?.length) return current;
    const names = await sheets.getLeadSheets();
    if (!names?.length) return names || [];
    if (get().leadSheets?.length) return get().leadSheets;
    set({ leadSheets: names });
    return names;
  },

  loadLeadsFromSheet: async (sheetName) => {
    const wanted = String(sheetName || '').trim();
    if (!wanted || wanted === 'All') return [];
    const token = ++sheetLoadToken;
    set({ syncing: true, error: '' });
    try {
      const rows = await sheets.getLeadsFromSheet(wanted);
      if (token !== sheetLoadToken) return rows;
      const fetchedTitle = String(rows[0]?._sheet || wanted).trim();
      const nextSheets = [...get().leadSheets];
      [fetchedTitle, wanted].forEach((name) => {
        const title = String(name || '').trim();
        if (!title) return;
        if (nextSheets.some((item) => String(item).trim().toLowerCase() === title.toLowerCase())) return;
        nextSheets.push(title);
      });
      set({
        leads: withPendingLeads(get().leads, rows),
        leadSheets: nextSheets,
        leadCountsBySheet: upsertSheetCount(get().leadCountsBySheet, fetchedTitle, rows.length),
        focusedLeadSheet: fetchedTitle,
        syncing: false,
        lastSyncedAt: Date.now(),
        error: '',
      });
      return rows;
    } catch (error) {
      if (token !== sheetLoadToken) return [];
      const message = error.message || 'Could not load that executive tab.';
      set({ syncing: false, error: message });
      throw error;
    }
  },

  createLead: async (payload) => {
    const saved = await sheets.addLead({
      Executive: payload.Executive || payload._sheet,
      Date: payload.Date || formatDdMmYyyy(new Date()),
      'Customer Name': payload['Customer Name'],
      'Email ID': payload['Email ID'] || '',
      'Contact Number': payload['Contact Number'] || '',
      Source: payload.Source || 'Online leads',
      'Source(Remarks)': payload['Source(Remarks)'] || '',
      Country: payload.Country || '',
      State: payload.State || '',
      Language: payload.Language || '',
      City: payload.City || '',
      Specialization: payload.Specialization || '',
      Region: payload.Region || 'Domestic',
      Status: payload.Status || 'New',
      Comments: payload.Comments || '',
      'Scheduled Date': payload['Scheduled Date'] || '',
      _sheet: String(payload._sheet || payload.Executive || '').trim(),
    });
    const lead = { ...saved, _pendingSync: true };
    const sheetName = String(lead._sheet || '').trim();
    const current = get().leads;
    const nextLeads = [lead, ...current.filter((item) => leadKey(item) !== leadKey(lead))];
    const previousCount = Object.entries(get().leadCountsBySheet || {}).find(
      ([key]) => key.toLowerCase() === sheetName.toLowerCase()
    );
    set({
      leads: nextLeads,
      leadCountsBySheet: upsertSheetCount(
        get().leadCountsBySheet,
        sheetName,
        Number(previousCount?.[1] || 0) + 1
      ),
    });
    return lead;
  },

  updateLead: async (lead, patch) => {
    const next = await sheets.updateLead(lead, patch);
    set({ leads: replaceLead(get().leads, next) });
    return next;
  },

  scheduleCall: async (lead, { start, end, note }) => {
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date(startDate.getTime() + 30 * 60 * 1000);
    try {
      await createCalendarEvent({
        title: `Call - ${lead['Customer Name']}`,
        start: startDate,
        end: endDate,
        attendees: [lead['Email ID']].filter(Boolean).join(','),
        description: note || `Sales call with ${lead['Customer Name']}`,
      });
    } catch (error) {
      console.warn(error);
    }
    const scheduled = formatDdMmYyyyHm(startDate);
    const comments = appendStageComment(
      lead.Comments,
      note || `Call scheduled for ${scheduled}`,
      lead.Status
    );
    scheduleTimedPush({
      id: `call-${lead._sheet}-${lead['Sl No']}`,
      startAt: startDate,
      title: `Call with ${lead['Customer Name']}`,
      body: note || `Sales call at ${scheduled}`,
      emails: [currentUserEmail()].filter(Boolean),
    }).catch((error) => console.warn(error));
    notifyCallScheduled(lead, startDate).catch((error) => console.warn(error));
    return get().updateLead(lead, { 'Scheduled Date': scheduled, Comments: comments });
  },

  scheduleSoftwareDemo: async (lead, { start, end, note } = {}) => {
    const startDate = new Date(start);
    if (Number.isNaN(startDate.getTime())) throw new Error('Set a date and time for the demo.');
    const endDate = end ? new Date(end) : new Date(startDate.getTime() + 60 * 60 * 1000);
    const owner = calendarOwnerForLead(lead, get().users, currentUserEmail());
    const clientEmail = String(lead['Email ID'] || '').trim();
    const hasClientEmail = clientEmail.includes('@');
    const attendees = [hasClientEmail ? clientEmail : '', owner.email, currentUserEmail()]
      .filter(Boolean)
      .join(',');
    const title = `Software demo - ${lead['Customer Name']}`;
    const attendeeNames = {
      ...(hasClientEmail ? { [clientEmail.toLowerCase()]: lead['Customer Name'] } : {}),
      [String(owner.email || '').toLowerCase()]: owner.name || 'Sales',
    };
    const description = `Software demo for ${lead['Customer Name']}.`;
    let event;
    let calendarError = '';
    try {
      event = await createMeetCalendarEvent({
        title,
        start: startDate,
        end: endDate,
        attendees,
        attendeeNames,
        description,
        calendarId: owner.calendarId,
      });
    } catch (error) {
      calendarError = String(error.message || '').trim();
      try {
        event = await createCalendarEvent({
          title,
          start: startDate,
          end: endDate,
          attendees,
          attendeeNames,
          description,
          calendarId: owner.calendarId,
        });
      } catch (fallbackError) {
        if (!calendarError) calendarError = String(fallbackError.message || '').trim();
      }
    }
    let meetLink = eventMeetLink(event);
    if (!meetLink) {
      try {
        meetLink = await createGoogleMeetLink({
          title,
          start: startDate,
          end: endDate,
          attendees,
          attendeeNames,
          description,
          calendarId: owner.calendarId,
        });
      } catch (error) {
        if (!calendarError) calendarError = String(error.message || '').trim();
      }
    }
    const scheduled = formatDdMmYyyyHm(startDate);
    const meetNote = meetLink ? ` Google Meet: ${meetLink}` : '';
    const summary = `${note || `Software demo scheduled for ${scheduled}.`}${
      meetLink && !(note || '').includes(meetLink) ? meetNote : ''
    }`;
    const comments = appendStageComment(lead.Comments, summary, 'Fixed Demo');
    let emailSent = false;
    let emailError = '';
    if (hasClientEmail) {
      try {
        await sendSoftwareDemoEmail({
          to: clientEmail,
          cc: owner.email && owner.email.toLowerCase() !== clientEmail.toLowerCase() ? owner.email : '',
          clientName: lead['Customer Name'],
          start: startDate,
          end: endDate,
          executiveName: owner.name || owner.email,
          meetLink,
        });
        emailSent = true;
      } catch (error) {
        emailError = error.message || 'Gmail could not send the demo invite.';
      }
    }
    scheduleTimedPush({
      id: `demo-${lead._sheet}-${lead['Sl No']}`,
      startAt: startDate,
      title: `Demo with ${lead['Customer Name']}`,
      body: meetLink ? `Software demo · ${meetLink}` : `Software demo at ${scheduled}`,
      emails: [owner.email, currentUserEmail()].filter(Boolean),
    }).catch((error) => console.warn(error));
    const saved = await get().updateLead(lead, {
      Status: 'Fixed Demo',
      'Scheduled Date': scheduled,
      Comments: comments,
      ...(meetLink ? { 'Meet Link': meetLink } : {}),
    });
    if (!meetLink && calendarError) {
      throw new Error(
        `Demo saved on the lead, but Google Meet could not be created for ${owner.name || owner.email || 'the executive'} (${owner.calendarId}). ${calendarError}`
      );
    }
    return {
      lead: saved,
      meetLink,
      emailSent,
      emailError,
      calendarName: owner.name || owner.email,
      calendarError: meetLink ? '' : calendarError,
    };
  },

  completeCall: async (lead, { status, note } = {}) => {
    cancelTimedPush(`call-${lead._sheet}-${lead['Sl No']}`).catch(() => {});
    const comments = appendStageComment(
      lead.Comments,
      note || `Call completed on ${formatDdMmYyyyHm(new Date())}`
    );
    const patch = { Comments: comments };
    if (status) patch.Status = status;
    return get().updateLead(lead, patch);
  },

  deleteLeadComment: async (lead, num) => {
    const comments = removeStageComment(lead.Comments, num);
    return get().updateLead(lead, { Comments: comments });
  },

  closeLead: async (lead, { outcome, comment, passToTraining = false }) => {
    const comments = comment ? appendStageComment(lead.Comments, comment) : lead.Comments;
    const updated = await sheets.updateLead(lead, { Status: outcome, Comments: comments });
    set({ leads: replaceLead(get().leads, updated) });
    let client = null;
    if (passToTraining && isCompletedStatus(outcome)) {
      client = await get().passToTraining(updated);
    }
    return { lead: updated, client };
  },

  passToTraining: async (lead) => {
    const existing = findClientForLead(get().clients, lead);
    if (existing) return existing;

    const client = {
      Client_ID: createId('CL'),
      Lead_ID: trainingLeadId(lead),
      Client_Name: lead['Customer Name'],
      Contact_Email: lead['Email ID'] || '',
      Assigned_Trainer: '',
      Training_Status: 'Not started',
      Work_Type: 'Training',
      Completed_Date: '',
      Passed_At: formatDdMmYyyyHm(new Date()),
    };
    await sheets.addClient(client);
    const comments = appendStageComment(lead.Comments, 'Passed to training team');
    const nextLead = await sheets.updateLead(lead, { Comments: comments });
    set({
      clients: [client, ...get().clients],
      leads: replaceLead(get().leads, nextLead),
    });
    const trainingEmails = listTrainingTeam({
      users: get().users,
      clients: get().clients,
      sessions: get().sessions,
    }).map((member) => member.email);
    notifyPassedToTraining({ client, lead: nextLead, emails: trainingEmails }).catch((error) => console.warn(error));
    return client;
  },

  pickClient: async (clientId, trainerEmail) => {
    const next = await sheets.updateClient(clientId, {
      Assigned_Trainer: trainerEmail,
      Training_Status: 'Ongoing',
    });
    set({ clients: get().clients.map((client) => (client.Client_ID === clientId ? next : client)) });
    return next;
  },

  assignTrainer: async (clientId, trainerEmail) => {
    const next = await sheets.updateClient(clientId, { Assigned_Trainer: trainerEmail });
    set({ clients: get().clients.map((client) => (client.Client_ID === clientId ? next : client)) });
    return next;
  },

  updateClient: async (clientId, patch) => {
    const next = await sheets.updateClient(clientId, patch);
    set({ clients: get().clients.map((client) => (client.Client_ID === clientId ? next : client)) });
    return next;
  },

  setClientLeadEmail: async (clientId, email) => {
    const address = String(email || '').trim().toLowerCase();
    if (!address.includes('@') || !address.includes('.')) {
      throw new Error('Enter a valid email ID for this lead.');
    }
    const client = get().clients.find((item) => item.Client_ID === clientId);
    if (!client) throw new Error('Client was not found.');
    const lead = findLeadForClient(get().leads, client);
    const nextClient = await sheets.updateClient(clientId, { Contact_Email: address });
    set({ clients: get().clients.map((item) => (item.Client_ID === clientId ? nextClient : item)) });
    if (!lead) return nextClient;
    try {
      const nextLead = await sheets.updateLead(lead, { 'Email ID': address });
      set({ leads: replaceLead(get().leads, nextLead) });
    } catch (error) {
      throw new Error(
        `Saved the email on the training client, but the sales lead Email ID could not be updated. ${error.message || ''}`
      );
    }
    return nextClient;
  },

  scheduleSessions: async ({ client, trainerEmail, sessions, workType }) => {
    const created = [];
    const trainerCalendarId = calendarIdForEmail(trainerEmail, get().users);
    const sourceLead = findLeadForClient(get().leads, client);
    const leadEmail = String(client.Contact_Email || sourceLead?.['Email ID'] || '')
      .trim()
      .toLowerCase();
    const hasLeadEmail = leadEmail.includes('@');
    let emailError = '';
    for (const item of sessions) {
      const sessionType = item.sessionType || workType || client.Work_Type || 'Training';
      const attendees = [hasLeadEmail ? leadEmail : '', trainerEmail, currentUserEmail()].filter(Boolean).join(',');
      let event;
      try {
        event = await createCalendarEvent({
          title: item.title,
          start: item.start,
          end: item.end,
          attendees,
          attendeeNames: {
            ...(hasLeadEmail ? { [leadEmail]: client.Client_Name } : {}),
            [String(trainerEmail || '').toLowerCase()]: 'Trainer',
          },
          description: hasLeadEmail
            ? `${sessionType} session for ${client.Client_Name}. Google Calendar is sending this invitation to ${leadEmail}.`
            : `${sessionType} session for ${client.Client_Name}.`,
          calendarId: trainerCalendarId,
        });
      } catch (error) {
        const detail = String(error.message || '').trim();
        const needsShare = /not found|cannot open this google calendar|cannot edit this google calendar/i.test(detail);
        throw new Error(
          needsShare
            ? `Could not add this session to ${trainerEmail}'s calendar (${trainerCalendarId}). Share that calendar with crm-271@pappyjoe-crm.iam.gserviceaccount.com as Make changes to events, then try again. ${detail}`
            : `Could not add this session to ${trainerEmail}'s calendar (${trainerCalendarId}). ${detail}`
        );
      }
      const session = {
        Session_ID: createId('SS'),
        Client_ID: client.Client_ID,
        Calendar_Event_ID: event.id || '',
        Calendar_ID: trainerCalendarId,
        Session_Title: item.title,
        Start_Time: new Date(item.start).toISOString(),
        End_Time: new Date(item.end).toISOString(),
        Trainer_Email: trainerEmail,
        Status: 'Scheduled',
        Session_Type: sessionType,
        Meet_Link: eventMeetLink(event),
      };
      if (!session.Meet_Link) {
        session.Meet_Link = await createGoogleMeetLink({
          title: item.title,
          start: item.start,
          end: item.end,
        });
      }
      await sheets.addSession(session);
      created.push(session);
      if (hasLeadEmail) {
        try {
          await sendTrainingSessionEmail({
            to: leadEmail,
            cc: trainerEmail && String(trainerEmail).toLowerCase() !== leadEmail ? trainerEmail : '',
            clientName: client.Client_Name,
            title: item.title,
            sessionType,
            start: item.start,
            end: item.end,
            trainerEmail,
            meetLink: session.Meet_Link,
          });
        } catch (error) {
          emailError = error.message || 'Gmail could not send the invite.';
        }
      }
      scheduleTimedPush({
        id: `session-${session.Session_ID}`,
        startAt: item.start,
        title: item.title,
        body: `${sessionType} with ${client.Client_Name}`,
        emails: [trainerEmail, currentUserEmail()].filter(Boolean),
      }).catch((error) => console.warn(error));
    }

    const clientPatch = {
      Assigned_Trainer: trainerEmail,
      Training_Status: client.Training_Status === 'Completed' ? 'Completed' : 'Ongoing',
      Work_Type: client.Work_Type || workType || created[0]?.Session_Type || 'Training',
    };
    if (hasLeadEmail) clientPatch.Contact_Email = leadEmail;
    const nextClient = await sheets.updateClient(client.Client_ID, clientPatch);
    set({
      sessions: [...created, ...get().sessions],
      clients: get().clients.map((item) => (item.Client_ID === client.Client_ID ? nextClient : item)),
    });
    if (emailError) {
      throw new Error(
        `The session was added to the calendar, but the invite email could not be sent to ${leadEmail}. ${emailError} Allow Gmail send if Google asks, then try again.`
      );
    }
    return created;
  },

  updateSession: async (sessionId, patch) => {
    const payload = { ...patch };
    if (payload.Status === 'Cancelled' && !payload.Cancelled_At) {
      payload.Cancelled_At = formatDdMmYyyyHm(new Date());
    }
    const next = await sheets.updateSession(sessionId, payload);
    const sessions = get().sessions.map((session) => (session.Session_ID === sessionId ? next : session));
    set({ sessions });
    if (patch.Status === 'Cancelled' || patch.Status === 'Completed') {
      cancelTimedPush(`session-${sessionId}`).catch(() => {});
    }
    await get().maybeCompleteTraining(next.Client_ID, sessions);
    return next;
  },

  rescheduleSession: async (session, start, end) => {
    const nextStart = new Date(start);
    const nextEnd = new Date(end);
    if (session.Calendar_Event_ID) {
      const calendarId = session.Calendar_ID || calendarIdForEmail(session.Trainer_Email, get().users);
      try {
        const client = get().clients.find((item) => item.Client_ID === session.Client_ID);
        const sourceLead = findLeadForClient(get().leads, client);
        const leadEmail = String(client?.Contact_Email || sourceLead?.['Email ID'] || '').trim();
        await patchCalendarEvent(session.Calendar_Event_ID, {
          start: nextStart,
          end: nextEnd,
          calendarId,
          attendees: [leadEmail, session.Trainer_Email, currentUserEmail()].filter(Boolean).join(','),
          attendeeNames: leadEmail ? { [leadEmail.toLowerCase()]: client?.Client_Name } : {},
        });
      } catch (error) {
        console.warn(error);
      }
    }
    const next = await get().updateSession(session.Session_ID, {
      Start_Time: nextStart.toISOString(),
      End_Time: nextEnd.toISOString(),
      Status: session.Status === 'Completed' || session.Status === 'Cancelled' ? session.Status : 'Rescheduled',
    });
    scheduleTimedPush({
      id: `session-${session.Session_ID}`,
      startAt: nextStart,
      title: session.Session_Title || 'Training session',
      body: `Rescheduled session with ${session.Trainer_Email || 'the training team'}`,
      emails: [session.Trainer_Email, currentUserEmail()].filter(Boolean),
    }).catch((error) => console.warn(error));
    return next;
  },

  completeSession: async (session) => {
    return get().updateSession(session.Session_ID, { Status: 'Completed' });
  },

  maybeCompleteTraining: async (clientId, sessions = get().sessions) => {
    const related = sessions.filter((session) => session.Client_ID === clientId);
    if (!related.length) return;
    const allDone = related.every((session) => session.Status === 'Completed' || session.Status === 'Cancelled');
    if (!allDone) return;
    const client = get().clients.find((item) => item.Client_ID === clientId);
    if (!client || client.Training_Status === 'Completed') return;
    await get().updateClient(clientId, {
      Training_Status: 'Completed',
      Completed_Date: todayInput(),
    });
  },

  setClientTrainingStatus: async (clientId, status) => {
    const patch = { Training_Status: status };
    if (status === 'Completed') patch.Completed_Date = todayInput();
    if (status === 'Not started') patch.Completed_Date = '';
    return get().updateClient(clientId, patch);
  },

  addMessage: async (payload) => {
    const message = {
      Timestamp: nowIso(),
      'Sheet Name': payload['Sheet Name'] || payload.sheetName || '',
      'Client Name': payload['Client Name'] || payload.clientName || '',
      Executive: payload.Executive || '',
      Channel: payload.Channel || payload.Message_Type || 'Comment',
      Notes: payload.Notes || payload.Content || '',
      'Scheduled Date': payload['Scheduled Date'] || '',
    };
    await sheets.addMessage(message);
    set({ messages: [message, ...get().messages] });
    return message;
  },

  addWorklog: async (payload) => {
    const log = {
      Log_ID: createId('WL'),
      User_Email: payload.User_Email,
      Date: payload.Date || todayInput(),
      Entry_Type: payload.Entry_Type,
      Work_Summary: payload.Work_Summary || '',
      Leave_Reason: payload.Leave_Reason || '',
      Rescheduled_Sessions: payload.Rescheduled_Sessions || '',
      Leave_Status: payload.Leave_Status || (payload.Entry_Type === 'Leave' ? 'Pending' : ''),
      Reviewed_By: payload.Reviewed_By || '',
    };
    await sheets.addWorklog(log);
    set({ worklogs: [log, ...get().worklogs] });
    return log;
  },

  applyLeaveAndReschedule: async ({ userEmail, date, reason, updates }) => {
    const details = [];
    for (const item of updates) {
      if (item.Calendar_Event_ID) {
        await patchCalendarEvent(item.Calendar_Event_ID, {
          start: item.newStart,
          end: item.newEnd,
        });
      }
      const next = await sheets.updateSession(item.Session_ID, {
        Start_Time: new Date(item.newStart).toISOString(),
        End_Time: new Date(item.newEnd).toISOString(),
        Status: 'Rescheduled',
      });
      details.push({
        Session_ID: item.Session_ID,
        Session_Title: item.Session_Title,
        Old_Start: item.Start_Time,
        New_Start: next.Start_Time,
        New_End: next.End_Time,
      });
    }

    const sessions = get().sessions.map((session) => {
      const changed = details.find((item) => item.Session_ID === session.Session_ID);
      if (!changed) return session;
      return {
        ...session,
        Start_Time: changed.New_Start,
        End_Time: changed.New_End,
        Status: 'Rescheduled',
      };
    });

    const log = await get().addWorklog({
      User_Email: userEmail,
      Date: date,
      Entry_Type: 'Leave',
      Work_Summary: '',
      Leave_Reason: reason,
      Rescheduled_Sessions: JSON.stringify(details),
    });

    set({ sessions });
    return log;
  },

  updateWorklog: async (logId, patch) => {
    const next = await sheets.updateWorklog(logId, patch);
    set({
      worklogs: get().worklogs.map((item) => (item.Log_ID === logId ? next : item)),
    });
    return next;
  },

  rememberDirectoryUser: (row) => {
    const key = String(row?.Email || '').trim().toLowerCase();
    if (!key) return;
    const users = get().users;
    const exists = users.some((item) => String(item.Email || '').trim().toLowerCase() === key);
    set({
      users: exists
        ? users.map((item) => (String(item.Email || '').trim().toLowerCase() === key ? { ...item, ...row } : item))
        : [...users, row],
    });
  },

  updateDirectoryUser: async (email, patch) => {
    const next = await sheets.updateDirectoryUser(email, patch);
    set({
      users: get().users.map((row) => (String(row.Email || '').toLowerCase() === String(email || '').toLowerCase() ? next : row)),
    });
    return next;
  },

  saveWorkbookConfig: async (payload, userEmail) => {
    const next = await sheets.saveWorkbookConfig(payload, userEmail);
    set({ workbookConfig: next });
    await get().refreshAll({ force: true });
    return next;
  },
}));
