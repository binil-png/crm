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

export const createGoogleMeetLink = async ({ title, start, end }) => {
  if (isDemoMode() || !start || !end) return '';
  const post = async (token) =>
    fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=none',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: title || 'Training session',
          ...toEventTimes(start, end),
          conferenceData: {
            createRequest: {
              requestId: `meet-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        }),
      }
    );

  const token = await ensureOauthScope('https://www.googleapis.com/auth/calendar.events');
  if (!token || token === 'demo-token') return '';
  const response = await post(token);
  if (!response.ok) return '';
  const event = await response.json();
  return eventMeetLink(event);
};
