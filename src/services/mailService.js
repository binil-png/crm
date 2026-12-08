import { ensureGmailSendToken, googleFetch, isDemoMode } from './googleApi';
import { formatDdMmYyyyHm } from '../utils/constants';
import * as mock from './mockBackend';

const toBase64Url = (value) => {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const buildMime = ({ to, cc, subject, body }) => {
  const lines = [`To: ${to}`];
  if (cc) lines.push(`Cc: ${cc}`);
  lines.push(
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    '',
    body
  );
  return lines.join('\r\n');
};

const gmailSendHint = (message) => {
  const text = String(message || '');
  if (/has not been used in project|is disabled/i.test(text)) {
    return `${text} Enable Gmail API for project 324570128708, wait a few minutes, then sign out of CRM and sign in again.`;
  }
  if (/insufficient.*scope|access_denied|gmail.send/i.test(text)) {
    return `${text} Sign out, sign in again, and allow Send email on your behalf. Put the app in Testing and add this Google account as a test user if Google blocks Gmail.`;
  }
  return text;
};

export const sendMail = async ({ to, cc, subject, body }) => {
  const address = String(to || '').trim();
  if (!address || !address.includes('@')) {
    throw new Error('A recipient email is required to send this notification.');
  }
  const copy = String(cc || '').trim();
  if (isDemoMode()) {
    return mock.mockSendMail({ to: address, cc: copy, subject, body });
  }
  await ensureGmailSendToken();
  try {
    return await googleFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      body: JSON.stringify({
        raw: toBase64Url(buildMime({ to: address, cc: copy.includes('@') ? copy : '', subject, body })),
      }),
    });
  } catch (error) {
    throw new Error(gmailSendHint(error.message));
  }
};

export const sendTrainingSessionEmail = async ({
  to,
  cc,
  clientName,
  title,
  sessionType,
  start,
  end,
  trainerEmail,
  meetLink,
}) => {
  const address = String(to || '').trim();
  if (!address || !address.includes('@')) return null;
  const when = formatDdMmYyyyHm(start);
  const until = end ? formatDdMmYyyyHm(end) : '';
  const lines = [
    `A ${sessionType || 'training'} session has been scheduled.`,
    '',
    `Client: ${clientName || '—'}`,
    `Session: ${title || sessionType || 'Training'}`,
    `When: ${when}${until ? ` – ${until}` : ''}`,
  ];
  if (trainerEmail) lines.push(`Trainer: ${trainerEmail}`);
  lines.push('', `Meeting link: ${meetLink || 'Not created for this session'}`);
  if (meetLink) lines.push('Join this link at the session time.');
  lines.push('', 'This message was sent from Pappyjoe CRM.');
  return sendMail({
    to: address,
    cc,
    subject: `${title || sessionType || 'Training'} scheduled${clientName ? ` · ${clientName}` : ''}`,
    body: lines.join('\n'),
  });
};

export const sendLeaveDecisionEmail = async ({ to, status, date, reason, reviewedBy }) => {
  const decision = String(status || '').trim();
  const lines = [
    `Your leave request for ${date || 'the selected date'} has been ${decision.toLowerCase()}.`,
  ];
  if (reason) lines.push('', `Leave reason: ${reason}`);
  if (reviewedBy) lines.push('', `Reviewed by: ${reviewedBy}`);
  lines.push('', 'This message was sent from Sheets CRM.');
  return sendMail({ to, subject: `Leave request ${decision}`, body: lines.join('\n') });
};
