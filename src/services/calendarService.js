import { getTimeZone, normalizeCalendarId } from '../utils/constants';
import { ensureOauthScope, getCalendarId, googleFetch, isDemoMode } from './googleApi';
import * as mock from './mockBackend';

const splitEmails = (value) =>
  String(value || '')
    .split(/[,\s;]+/)
    .map((email) => email.trim().toLowerCase())
    .filter((email, index, list) => email.includes('@') && list.indexOf(email) === index);

const toEventTimes = (start, end) => ({
  start: { dateTime: new Date(start).toISOString(), timeZone: getTimeZone() },
  end: { dateTime: new Date(end).toISOString(), timeZone: getTimeZone() },
});

const attendeeObjects = (attendees, names = {}) =>
  splitEmails(attendees).map((email) => {
    const displayName = names[email] || names[email.toLowerCase()] || '';
    return displayName
      ? { email, displayName, responseStatus: 'needsAction' }
      : { email, responseStatus: 'needsAction' };
  });

const isAttendeeDelegationError = (error) =>
  /domain-wide delegation|cannot invite attendees/i.test(String(error?.message || error || ''));

const isInvalidConferenceError = (error) =>
  /invalid conference type|conference type not supported|conferenceData/i.test(String(error?.message || error || ''));

const buildEventResource = ({
  title,
  start,
  end,
  attendees,
  attendeeNames,
  description,
  inviteAttendees = false,
  withConference = false,
}) => {
  const guestEmails = splitEmails(attendees);
  const guestNote = !inviteAttendees && guestEmails.length ? `\n\nParticipants: ${guestEmails.join(', ')}` : '';
  const resource = {
    summary: title,
    description: `${description || ''}${guestNote}`.trim(),
    ...toEventTimes(start, end),
    reminders: { useDefault: true },
  };
  if (withConference) {
    resource.conferenceData = {
      createRequest: {
        requestId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    };
  }
  if (inviteAttendees && guestEmails.length) {
    resource.attendees = attendeeObjects(attendees, attendeeNames);
    resource.guestsCanModify = false;
    resource.guestsCanInviteOthers = false;
    resource.guestsCanSeeOtherGuests = true;
  }
  return resource;
};

const resolveCalendar = (calendarId) =>
  normalizeCalendarId(calendarId || getCalendarId() || 'primary') || 'primary';

const postCalendarEvent = (calendarId, resource, sendUpdates) => {
  const encoded = encodeURIComponent(calendarId);
  const conferenceVersion = resource.conferenceData ? '1' : '0';
  return googleFetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encoded}/events?conferenceDataVersion=${conferenceVersion}&sendUpdates=${sendUpdates}`,
    { method: 'POST', body: JSON.stringify(resource) }
  );
};

export const createCalendarEvent = async ({ title, start, end, attendees, attendeeNames, description, calendarId }) => {
  if (isDemoMode()) {
    return mock.mockCreateCalendarEvent({ title, start, end, attendees });
  }

  const target = resolveCalendar(calendarId);
  const payload = { title, start, end, attendees, attendeeNames, description };
  const attempts = [
    { inviteAttendees: true, withConference: true, sendUpdates: 'all' },
    { inviteAttendees: false, withConference: true, sendUpdates: 'none' },
    { inviteAttendees: false, withConference: false, sendUpdates: 'none' },
  ];
  let lastError;
  for (const attempt of attempts) {
    try {
      return await postCalendarEvent(
        target,
        buildEventResource({ ...payload, ...attempt }),
        attempt.sendUpdates
      );
    } catch (error) {
      lastError = error;
      const dropInvite = isAttendeeDelegationError(error) && attempt.inviteAttendees;
      const dropMeet = isInvalidConferenceError(error) && attempt.withConference;
      if (dropInvite || dropMeet) continue;
      throw error;
    }
  }
  throw lastError;
};

export const patchCalendarEvent = async (eventId, { start, end, title, attendees, attendeeNames, calendarId }) => {
  if (!eventId) throw new Error('Calendar event id is missing.');
  if (isDemoMode()) return mock.mockPatchCalendarEvent(eventId, { start, end });

  const resource = {
    ...(title ? { summary: title } : {}),
    ...(start && end ? toEventTimes(start, end) : {}),
  };

  const target = resolveCalendar(calendarId);
  const encoded = encodeURIComponent(target);

  return googleFetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encoded}/events/${encodeURIComponent(eventId)}?sendUpdates=none`,
    { method: 'PATCH', body: JSON.stringify(resource) }
  );
};

export const eventMeetLink = (event) =>
  String(
    event?.hangoutLink ||
      event?.conferenceData?.entryPoints?.find((entry) => String(entry?.uri || '').includes('meet.google'))?.uri ||
      event?.conferenceData?.entryPoints?.[0]?.uri ||
      ''
  ).trim();

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const readCalendarError = async (response) => {
  try {
    const body = await response.json();
    return body.error?.message || (typeof body.error === 'string' ? body.error : '') || response.statusText;
  } catch {
    return response.statusText || 'Google Calendar request failed.';
  }
};

const userCalendarFetch = async (url, options = {}) => {
  const token = await ensureOauthScope('https://www.googleapis.com/auth/calendar.events');
  if (!token || token === 'demo-token') {
    throw new Error('Google Calendar sign-in is required to create a Google Meet.');
  }
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!response.ok) throw new Error(await readCalendarError(response));
  if (response.status === 204) return null;
  return response.json();
};

const eventUrl = (calendarId, eventId = '') => {
  const calendar = encodeURIComponent(calendarId || 'primary');
  const base = `https://www.googleapis.com/calendar/v3/calendars/${calendar}/events`;
  if (!eventId) return `${base}?conferenceDataVersion=1&sendUpdates=all`;
  return `${base}/${encodeURIComponent(eventId)}?conferenceDataVersion=1`;
};

const waitForMeetLink = async (calendarId, event) => {
  let current = event;
  let link = eventMeetLink(current);
  if (link) return { event: current, link };
  const eventId = current?.id;
  if (!eventId) return { event: current, link: '' };
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await delay(400 + attempt * 250);
    current = await userCalendarFetch(eventUrl(calendarId, eventId), { method: 'GET' });
    link = eventMeetLink(current);
    if (link) return { event: current, link };
    const status = String(current?.conferenceData?.createRequest?.status?.statusCode || '').toLowerCase();
    if (status && status !== 'pending' && status !== 'success') break;
  }
  return { event: current, link: eventMeetLink(current) };
};

const uniqueCalendars = (calendarId) => {
  const primary = 'primary';
  const target = resolveCalendar(calendarId);
  return [...new Set([target, primary].filter(Boolean))];
};

export const createMeetCalendarEvent = async ({
  title,
  start,
  end,
  attendees,
  attendeeNames,
  description,
  calendarId,
} = {}) => {
  if (isDemoMode()) {
    return mock.mockCreateCalendarEvent({ title, start, end, attendees });
  }
  if (!start || !end) throw new Error('Set a date and time for the Google Meet.');

  const payload = { title, start, end, attendees, attendeeNames, description };
  const attempts = [
    { inviteAttendees: true, withConference: true, sendUpdates: 'all' },
    { inviteAttendees: false, withConference: true, sendUpdates: 'none' },
  ];
  let lastError;
  for (const target of uniqueCalendars(calendarId)) {
    for (const attempt of attempts) {
      try {
        const event = await userCalendarFetch(
          `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(target)}/events?conferenceDataVersion=1&sendUpdates=${attempt.sendUpdates}`,
          {
            method: 'POST',
            body: JSON.stringify(buildEventResource({ ...payload, ...attempt })),
          }
        );
        const waited = await waitForMeetLink(target, event);
        return { ...(waited.event || event), hangoutLink: waited.link || eventMeetLink(event) };
      } catch (error) {
        lastError = error;
        const dropInvite = isAttendeeDelegationError(error) && attempt.inviteAttendees;
        if (dropInvite) continue;
        break;
      }
    }
  }
  throw lastError || new Error('Could not create a Google Meet on Google Calendar.');
};

export const createGoogleMeetLink = async ({ title, start, end, attendees, attendeeNames, description, calendarId } = {}) => {
  if (isDemoMode() || !start || !end) return '';
  try {
    const event = await createMeetCalendarEvent({
      title,
      start,
      end,
      attendees,
      attendeeNames,
      description,
      calendarId,
    });
    return eventMeetLink(event);
  } catch {
    return '';
  }
};
