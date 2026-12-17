export const ROLES = {
  SALES: 'sales',
  TRAINING: 'training',
  CONFIG: 'config',
};

export const ROLE_LABELS = {
  [ROLES.SALES]: 'Sales',
  [ROLES.TRAINING]: 'Technical support',
  [ROLES.CONFIG]: 'Configuration',
};

export const USER_TYPES = ['Sales', 'Technical support'];
export const USER_ROLES = ['Team member', 'Team lead', 'Admin'];

export const DEMO_ACCOUNTS = [
  {
    name: 'Admin User',
    email: 'admin@example.com',
    userType: 'Sales',
    userRole: 'Admin',
    label: 'Admin',
    description: 'Sales and training workspaces, users, and leave approval.',
  },
  {
    name: 'Sales Person',
    email: 'sales@example.com',
    userType: 'Sales',
    userRole: 'Team member',
    label: 'Sales person',
    description: 'Leads, call schedules, and passing clients to training.',
  },
  {
    name: 'Training Person',
    email: 'training@example.com',
    userType: 'Technical support',
    userRole: 'Team member',
    label: 'Training person',
    description: 'Calendar, sessions, assigned clients, and work log.',
  },
];

export const normalizeUserType = (value) => {
  const text = String(value || '').trim().toLowerCase();
  if (text.includes('technical') || text.includes('training') || text.includes('support')) return 'Technical support';
  if (text.includes('sales')) return 'Sales';
  return '';
};

export const normalizeUserRole = (value) => {
  const text = String(value || '').trim().toLowerCase();
  if (text.includes('admin')) return 'Admin';
  if (text.includes('lead')) return 'Team lead';
  if (text.includes('member')) return 'Team member';
  return 'Team member';
};

export const userTypeToAppRole = (value) =>
  normalizeUserType(value) === 'Technical support' ? ROLES.TRAINING : ROLES.SALES;

export const isAdminRole = (value) => normalizeUserRole(value) === 'Admin';
export const isLeadRole = (value) => {
  const role = normalizeUserRole(value);
  return role === 'Admin' || role === 'Team lead';
};

export const SYSTEM_SHEETS = {
  SETTINGS: 'Settings',
  AUDIT: 'Audit Log',
  ANALYTICS: 'CRM Analytics',
  INTERACTIONS: 'Interaction History',
  USERS: 'Users',
  WORKBOOK_CONFIG: 'Workbook_Config',
};

export const SHEETS = {
  ...SYSTEM_SHEETS,
  NO_RESPONSE: 'No Response-Sheet',
  CLIENTS: 'Training_Clients',
  SESSIONS: 'Training_Sessions',
  LOGS: 'Daily_Worklogs_Leaves',
};

export const TRAINING_WORKBOOK_SHEETS = [SHEETS.CLIENTS, SHEETS.SESSIONS, SHEETS.LOGS];

export const LEAD_HEADERS = [
  'Sl No',
  'Executive',
  'Date',
  'Customer Name',
  'Email ID',
  'Contact Number',
  'Source',
  'Source(Remarks)',
  'Country',
  'State',
  'Language',
  'City',
  'Specialization',
  'Region',
  'Status',
  'Comments',
  'Scheduled Date',
];

export const INTERACTION_HEADERS = [
  'Timestamp',
  'Sheet Name',
  'Client Name',
  'Executive',
  'Channel',
  'Notes',
  'Scheduled Date',
];

export const AUDIT_HEADERS = ['Timestamp', 'User Email', 'Action Taken', 'Client Reference'];

export const SETTINGS_HEADERS = ['Active CRM Sheets'];

export const WORKBOOK_KEYS = {
  SALES: 'Sales',
  TRAINING: 'Training',
  EMPLOYEES: 'Employees',
  USERS: 'Users',
};

export const HARDCODED_CONFIG_SPREADSHEET_ID = '16O-ay51W8RFyTNS-lokAciuAkxj_P5r9hbqWuefz45s';

export const WORKBOOK_CONFIG_HEADERS = [
  'Workbook',
  'Google Account',
  'Spreadsheet ID',
  'Updated At',
  'Updated By',
];

export const USER_HEADERS = [
  'Username',
  'Email',
  'User Type',
  'User Role',
  'Calendar ID',
  'Last Login',
  'Registered',
  'Sheet Name',
];

export const parseSpreadsheetId = (value) => {
  const text = String(value || '').trim();
  const fromUrl = text.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
  if (fromUrl) return fromUrl[1];
  return text.replace(/\s+/g, '');
};

export const normalizeRegistered = (value) => {
  const text = String(value || '').trim().toLowerCase();
  if (!text) return true;
  return ['yes', 'y', 'true', '1', 'registered'].includes(text);
};

export const HEADERS = {
  [SHEETS.SETTINGS]: SETTINGS_HEADERS,
  [SHEETS.WORKBOOK_CONFIG]: WORKBOOK_CONFIG_HEADERS,
  [SHEETS.AUDIT]: AUDIT_HEADERS,
  [SHEETS.INTERACTIONS]: INTERACTION_HEADERS,
  [SHEETS.NO_RESPONSE]: LEAD_HEADERS,
  [SHEETS.CLIENTS]: [
    'Client_ID',
    'Lead_ID',
    'Client_Name',
    'Contact_Email',
    'Assigned_Trainer',
    'Training_Status',
    'Completed_Date',
    'Work_Type',
    'Passed_At',
  ],
  [SHEETS.SESSIONS]: [
    'Session_ID',
    'Client_ID',
    'Calendar_Event_ID',
    'Session_Title',
    'Start_Time',
    'End_Time',
    'Trainer_Email',
    'Status',
    'Session_Type',
    'Cancel_Reason',
    'Calendar_ID',
    'Cancelled_At',
  ],
  [SHEETS.LOGS]: [
    'Log_ID',
    'User_Email',
    'Date',
    'Entry_Type',
    'Work_Summary',
    'Leave_Reason',
    'Rescheduled_Sessions',
    'Leave_Status',
    'Reviewed_By',
  ],
  [SHEETS.USERS]: USER_HEADERS,
};

export const TO_QUALIFY_STATUSES = [
  'Enquiry (Not called)',
  'Interested',
  'Not Interested',
  'Not a Doctor',
  'Job Enquiry',
  'Invalid Number',
  'Duplicate',
];

export const QUALIFIED_STATUSES = [
  'Fixed Demo',
  'Follow Up',
  'Follow Up For Demo',
  'Demo Done-(Not Interested)',
  'Demo Done-(Interested)',
  'Demo Done-(Purchased other software)',
  'Demo Done-(Closed)',
  'Project',
];

export const OTHER_STATUSES = [
  'No Response',
  'Demo Done-Postpone',
  'Paid for Trial',
  'In Follow up',
  'Follow up - 1 Month',
  'Follow up - 2 Month',
  'Follow up - 6 Months',
  'Follow up - 1 Year',
  'Existing user',
  'Existing Follow up',
];

export const HIDDEN_STATUSES = ['New', 'Enquiry', 'Demo Scheduled', 'Demo Done'];

export const VISIBLE_PIPELINE_STATUSES = [...TO_QUALIFY_STATUSES, ...QUALIFIED_STATUSES, ...OTHER_STATUSES];

export const PIPELINE_STATUSES = [...VISIBLE_PIPELINE_STATUSES, ...HIDDEN_STATUSES];

export const STATUS_OPT_GROUPS = [
  { label: 'To Qualify', statuses: TO_QUALIFY_STATUSES },
  { label: 'Qualified', statuses: QUALIFIED_STATUSES },
  { label: 'Other', statuses: OTHER_STATUSES },
];

export const STATUS_GROUPS = {
  All: PIPELINE_STATUSES,
  'To Qualify': TO_QUALIFY_STATUSES,
  Qualified: QUALIFIED_STATUSES,
  Other: OTHER_STATUSES,
};

export const HISTORY_CATEGORIES = ['To Qualify', 'Qualified', 'Other'];

export const categoryForStatus = (status) => {
  const value = normalizeStatus(status);
  if (TO_QUALIFY_STATUSES.includes(value)) return 'To Qualify';
  if (QUALIFIED_STATUSES.includes(value)) return 'Qualified';
  return 'Other';
};

export const COMPLETED_STATUS = 'Demo Done-(Closed)';

export const CLOSED_STATUSES = [
  'Not Interested',
  'Not a Doctor',
  'Invalid Number',
  'Duplicate',
  'Demo Done-(Not Interested)',
  'Demo Done-(Purchased other software)',
  'Demo Done-(Closed)',
];

export const STATUS_NEXT = {
  New: ['Enquiry (Not called)', 'Follow Up For Demo', 'Fixed Demo', 'No Response', 'Invalid Number'],
  'Enquiry (Not called)': ['Follow Up For Demo', 'Fixed Demo', 'Interested', 'Not Interested', 'No Response'],
  Enquiry: ['Enquiry (Not called)', 'Follow Up For Demo', 'Fixed Demo', 'Interested', 'Not Interested', 'No Response'],
  'Job Enquiry': ['Not a Doctor', 'Enquiry (Not called)', 'Not Interested'],
  'Follow Up For Demo': ['Fixed Demo', 'No Response', 'Not Interested'],
  'Fixed Demo': ['Demo Done-(Interested)', 'Demo Done', 'No Response', 'Demo Done-Postpone'],
  'Demo Scheduled': ['Fixed Demo', 'Demo Done-(Interested)', 'Demo Done', 'No Response', 'Demo Done-Postpone'],
  'Demo Done': [
    'Demo Done-(Interested)',
    'Interested',
    'Demo Done-(Closed)',
    'Demo Done-(Not Interested)',
    'Paid for Trial',
    'Demo Done-Postpone',
    'Demo Done-(Purchased other software)',
  ],
  'Demo Done-(Interested)': ['Demo Done-(Closed)', 'Follow Up', 'Project', 'Paid for Trial', 'Not Interested'],
  'Demo Done-Postpone': ['Fixed Demo', 'Demo Done-(Interested)', 'Demo Done', 'Not Interested'],
  Interested: ['Demo Done-(Closed)', 'Follow Up', 'In Follow up', 'Paid for Trial', 'Not Interested', 'Project'],
  'Paid for Trial': ['Demo Done-(Closed)', 'Follow Up', 'In Follow up', 'Not Interested'],
  'Follow Up': ['Demo Done-(Closed)', 'Follow up - 1 Month', 'Not Interested', 'Project'],
  'In Follow up': ['Demo Done-(Closed)', 'Follow up - 1 Month', 'Not Interested'],
  'Follow up - 1 Month': ['Follow up - 2 Month', 'Demo Done-(Closed)', 'Not Interested'],
  'Follow up - 2 Month': ['Follow up - 6 Months', 'Demo Done-(Closed)', 'Not Interested'],
  'Follow up - 6 Months': ['Follow up - 1 Year', 'Demo Done-(Closed)', 'Not Interested'],
  'Follow up - 1 Year': ['Demo Done-(Closed)', 'Not Interested', 'No Response'],
  'No Response': ['Follow Up For Demo', 'Fixed Demo', 'Invalid Number', 'Not Interested'],
  'Existing user': ['Existing Follow up', 'Demo Done-(Closed)', 'Not Interested'],
  'Existing Follow up': ['Demo Done-(Closed)', 'Follow up - 1 Month', 'Not Interested'],
  Project: ['Demo Done-(Closed)', 'Follow Up', 'Not Interested'],
};

export const CLOSE_OUTCOMES = [
  'Demo Done-(Closed)',
  'Not Interested',
  'Demo Done-(Not Interested)',
  'Demo Done-(Purchased other software)',
];

export const LEAD_SOURCES = [
  'Online leads',
  'Meta Ads',
  'Meta Form',
  'Google Ads',
  'Website',
  'Mobile App leads',
  'Mail',
  'Call',
  'Whatsapp',
  'Tawkto',
  'Tech Jocky',
  'Google Display Ads',
];

export const SPECIALIZATIONS = [
  'Dentistry',
  'Dermatology',
  'Gynecology',
  'Pediatrics',
  'Ayurveda',
  'Homeopathy',
  'ENT',
  'Orthopedics',
  'Ophthalmology',
  'Cardiology',
  'General',
  'Physiotherapy',
  'Psychiatry',
  'Veterinary',
  'None of the Above',
];

export const REGIONS = ['Domestic', 'International'];
export const LANGUAGES = ['English', 'Hindi', 'Malayalam', 'Tamil', 'Kannada', 'Telugu'];
export const INTERACTION_CHANNELS = ['Comment', 'Call', 'Whatsapp', 'Mail'];

export const TRAINING_TEAM = [
  { name: 'Training Person', email: 'training@example.com' },
  { name: 'Admin User', email: 'admin@example.com' },
];

const decodeCalendarValue = (value) => {
  const text = String(value || '').trim();
  if (!text) return '';
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

const calendarIdFromUrl = (value) => {
  const raw = String(value || '').trim();
  if (!/^https?:\/\//i.test(raw) && !/calendar\.google\.com/i.test(raw)) return decodeCalendarValue(raw);
  try {
    const url = new URL(raw);
    const fromQuery = url.searchParams.get('src') || url.searchParams.get('cid');
    if (fromQuery) {
      const decoded = decodeCalendarValue(fromQuery);
      if (decoded.includes('@') || decoded.toLowerCase() === 'primary') return decoded;
      try {
        const fromBase64 = atob(decoded);
        if (fromBase64.includes('@')) return fromBase64.trim();
      } catch {
        return decoded;
      }
      return decoded;
    }
    const ical = raw.match(/\/calendar\/ical\/([^/]+)/i);
    if (ical) return decodeCalendarValue(ical[1]);
  } catch {
    return decodeCalendarValue(raw);
  }
  return decodeCalendarValue(raw);
};

export const normalizeCalendarId = (value, email = '') => {
  const address = String(email || '').trim();
  const stored = calendarIdFromUrl(value);
  if (stored && stored.toLowerCase() !== 'primary') return stored;
  return address || stored || 'primary';
};

export const calendarIdForEmail = (email, users = [], fallback = 'primary') => {
  const key = String(email || '').trim().toLowerCase();
  const row = users.find((item) => String(item.Email || '').trim().toLowerCase() === key);
  if (row) return normalizeCalendarId(row['Calendar ID'], row.Email);
  return String(email || '').trim() || fallback;
};

export const calendarOwnerForLead = (lead, users = [], fallbackEmail = '') => {
  const sheet = String(lead?._sheet || '').trim().toLowerCase();
  const row = sheet
    ? users.find(
        (item) => String(item['Sheet Name'] || item.sheetName || '').trim().toLowerCase() === sheet
      ) ||
      users.find((item) => String(item.Username || '').trim().toLowerCase() === sheet)
    : null;
  if (row) {
    const email = String(row.Email || '').trim();
    return {
      email,
      name: String(row.Username || email).trim(),
      calendarId: normalizeCalendarId(row['Calendar ID'], email),
    };
  }
  const email = String(fallbackEmail || '').trim();
  return {
    email,
    name: email,
    calendarId: calendarIdForEmail(email, users),
  };
};

export const sameEmail = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase() && Boolean(String(a || '').trim());

export const listTrainingTeam = ({ clients = [], sessions = [], users = [], extra = [], currentEmail = '' } = {}) => {
  const map = new Map();
  users.forEach((row) => {
    const type = normalizeUserType(row['User Type']);
    if (type && type !== 'Technical support' && !isAdminRole(row['User Role'])) return;
    const email = String(row.Email || '').trim();
    if (!email) return;
    map.set(email.toLowerCase(), {
      name: row.Username || email,
      email,
      calendarId: normalizeCalendarId(row['Calendar ID'], email),
    });
  });
  if (!users.length) {
    TRAINING_TEAM.forEach((member) => {
      if (!map.has(member.email.toLowerCase())) {
        map.set(member.email.toLowerCase(), { ...member, calendarId: member.email });
      }
    });
  }
  extra.filter(Boolean).forEach((email) => {
    const key = String(email).trim().toLowerCase();
    if (key && !map.has(key)) map.set(key, { name: email, email, calendarId: calendarIdForEmail(email, users, email) });
  });
  clients.forEach((client) => {
    const email = String(client.Assigned_Trainer || '').trim();
    const key = email.toLowerCase();
    if (email && !map.has(key)) map.set(key, { name: email, email, calendarId: calendarIdForEmail(email, users, email) });
  });
  sessions.forEach((session) => {
    const email = String(session.Trainer_Email || '').trim();
    const key = email.toLowerCase();
    if (email && !map.has(key)) map.set(key, { name: email, email, calendarId: calendarIdForEmail(email, users, email) });
  });
  const current = String(currentEmail || '').trim().toLowerCase();
  return [...map.values()].sort((a, b) => {
    const aMine = a.email.toLowerCase() === current;
    const bMine = b.email.toLowerCase() === current;
    if (aMine && !bMine) return -1;
    if (bMine && !aMine) return 1;
    return String(a.name || a.email).localeCompare(String(b.name || b.email));
  });
};

export const trainerLabel = (email) => {
  const member = TRAINING_TEAM.find((item) => item.email.toLowerCase() === String(email || '').trim().toLowerCase());
  return member ? `${member.name} (${member.email})` : email || 'Unassigned';
};

export const TRAINING_STATUSES = ['Not started', 'Ongoing', 'Completed'];
export const WORK_TYPES = ['Training', 'Doubt clarification'];
export const SESSION_STATUSES = ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'];

export const normalizeTrainingStatus = (status = '') => {
  const value = String(status).trim();
  const map = {
    'Pending Assignment': 'Not started',
    Pending: 'Not started',
    'Not Started': 'Not started',
    'In Progress': 'Ongoing',
    'In progress': 'Ongoing',
  };
  return map[value] || TRAINING_STATUSES.find((item) => item === value) || 'Not started';
};

export const normalizeWorkType = (value = '') => {
  const raw = String(value).trim().toLowerCase();
  if (raw.includes('doubt')) return 'Doubt clarification';
  return 'Training';
};

export const NEW_TRAINING_MS = 4 * 60 * 60 * 1000;

export const clientAddedAt = (client) => {
  const stamped = parseSheetDate(String(client?.Passed_At || '').trim());
  if (stamped) return stamped;
  const parts = String(client?.Client_ID || '').split('-');
  if (parts.length < 2) return null;
  const ms = parseInt(parts[1], 36);
  if (!Number.isFinite(ms) || ms < 1e12 || ms > 2e13) return null;
  return new Date(ms);
};

export const compareClientsNewestFirst = (left, right) => {
  const a = clientAddedAt(left)?.getTime() || 0;
  const b = clientAddedAt(right)?.getTime() || 0;
  return b - a;
};

export const isNewTrainingClient = (client, { now = new Date(), dismissedIds } = {}) => {
  if (!client) return false;
  const id = String(client.Client_ID || '');
  if (id && dismissedIds?.has?.(id)) return false;
  const added = clientAddedAt(client);
  if (!added) return false;
  const age = now.getTime() - added.getTime();
  return age >= 0 && age < NEW_TRAINING_MS;
};

export const isTrainingNotStarted = (client) => normalizeTrainingStatus(client?.Training_Status) === 'Not started';
export const isTrainingOngoing = (client) => normalizeTrainingStatus(client?.Training_Status) === 'Ongoing';
export const isTrainingCompleted = (client) => normalizeTrainingStatus(client?.Training_Status) === 'Completed';

export const clientWorkType = (client) => normalizeWorkType(client?.Work_Type);
export const sessionWorkType = (session) => normalizeWorkType(session?.Session_Type || session?.Work_Type);

export const sessionTitleForType = (type, clientName) =>
  normalizeWorkType(type) === 'Doubt clarification'
    ? `Doubt clarification · ${clientName}`
    : `Training · ${clientName}`;
export const MESSAGE_TYPES = INTERACTION_CHANNELS;
export const SENDER_TEAMS = ['Sales', 'Training'];
export const ENTRY_TYPES = {
  WORK: 'Work Log',
  LEAVE: 'Leave',
};
export const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected'];

export const leaveStatusOf = (log = {}) => {
  if (String(log.Entry_Type || '') !== ENTRY_TYPES.LEAVE) return '';
  const value = String(log.Leave_Status || '').trim();
  return LEAVE_STATUSES.includes(value) ? value : 'Pending';
};

export const leaveStatusColor = (status) => {
  const map = {
    Pending: 'bg-amber-100 text-amber-800',
    Approved: 'bg-emerald-100 text-emerald-800',
    Rejected: 'bg-rose-100 text-rose-800',
  };
  return map[status] || 'bg-slate-100 text-slate-600';
};

export const SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar.events',
].join(' ');

export const DISCOVERY_DOCS = [
  'https://sheets.googleapis.com/$discovery/rest?version=v4',
  'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest',
];

export const POLL_INTERVAL_MS = 60000;
export const POLL_MAX_BACKOFF_MS = 5 * 60 * 1000;

export const STORAGE_KEYS = {
  TOKEN: 'crm_access_token',
  TOKEN_EXP: 'crm_token_exp',
  USER: 'crm_user',
  ROLE: 'crm_role',
  CLIENT_ID: 'crm_google_client_id',
  API_KEY: 'crm_google_api_key',
  SPREADSHEET_ID: 'crm_spreadsheet_id',
  TRAINING_SPREADSHEET_ID: 'crm_training_spreadsheet_id',
  EMPLOYEES_SPREADSHEET_ID: 'crm_employees_spreadsheet_id',
  CONFIG_SPREADSHEET_ID: 'crm_config_spreadsheet_id',
  SALES_GOOGLE_ACCOUNT: 'crm_sales_google_account',
  TRAINING_GOOGLE_ACCOUNT: 'crm_training_google_account',
  EMPLOYEES_GOOGLE_ACCOUNT: 'crm_employees_google_account',
  CALENDAR_ID: 'crm_calendar_id',
  DEMO_MODE: 'crm_demo_mode',
  MOCK_DB: 'crm_mock_db_v8',
  DIRECTORY: 'crm_directory_user',
  NOTIFICATIONS: 'crm_notifications',
  NOTIFICATION_FIRED: 'crm_notification_fired',
  NOTIFICATION_SEEN_HANDOFFS: 'crm_notification_seen_handoffs',
  TRAINING_NEW_SEEN: 'crm_training_new_seen',
};

export const createId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

export const nowIso = () => new Date().toISOString();

export const pad = (n) => String(n).padStart(2, '0');

export const parseSheetDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const raw = String(value).trim();
  if (!raw) return null;

  const localIso = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (localIso) {
    const date = new Date(
      Number(localIso[1]),
      Number(localIso[2]) - 1,
      Number(localIso[3]),
      Number(localIso[4] || 0),
      Number(localIso[5] || 0),
      Number(localIso[6] || 0)
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const dmy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (dmy) {
    const year = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    const date = new Date(
      year,
      Number(dmy[2]) - 1,
      Number(dmy[1]),
      Number(dmy[4] || 0),
      Number(dmy[5] || 0),
      Number(dmy[6] || 0)
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (/^\d{5}(\.\d+)?$/.test(raw)) {
    const serial = Number(raw);
    if (serial >= 20000 && serial <= 80000) {
      const date = new Date(Date.UTC(1899, 11, 30) + Math.round(serial * 86400000));
      return Number.isNaN(date.getTime())
        ? null
        : new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds());
    }
  }

  const iso = new Date(raw);
  return Number.isNaN(iso.getTime()) ? null : iso;
};

export const formatDdMmYyyy = (value = new Date()) => {
  const date = value instanceof Date ? value : parseSheetDate(value);
  if (!date || Number.isNaN(date.getTime())) return String(value || '');
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
};

export const formatDdMmYyyyHm = (value = new Date()) => {
  const date = value instanceof Date ? value : parseSheetDate(value);
  if (!date) return String(value || '');
  return `${formatDdMmYyyy(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const todayInput = () => formatDdMmYyyy(new Date());

export const CALL_SOON_MS = 5 * 60 * 1000;
export const CALL_OVERDUE_NOTIFY_DAYS = 21;

export const hasClockTime = (value) => /\d{1,2}:\d{2}/.test(String(value || ''));

const SHEET_DATE_HEADERS = new Set(['Date', 'Scheduled Date']);

export const toSheetDateValue = (value) => {
  if (value == null || value === '') return '';
  const raw = String(value).trim();
  if (raw.startsWith('=')) return raw;
  const date = value instanceof Date ? value : parseSheetDate(value);
  if (!date || Number.isNaN(date.getTime())) return String(value);
  const timed =
    hasClockTime(value) || (value instanceof Date && (date.getHours() || date.getMinutes() || date.getSeconds()));
  if (timed) {
    const text = formatDdMmYyyyHm(date);
    return text.startsWith("'") ? text : `'${text}`;
  }
  return `=DATE(${date.getFullYear()},${date.getMonth() + 1},${date.getDate()})`;
};

export const getLeadScheduleAt = (lead) => {
  const raw = lead?.['Scheduled Date'];
  if (!raw) return null;
  const date = parseSheetDate(raw);
  if (!date) return null;
  if (!hasClockTime(raw)) date.setHours(9, 0, 0, 0);
  return date;
};

export const isCallCompleted = (lead) => {
  const items = parseStageComments(lead?.Comments);
  let last = '';
  items.forEach((item) => {
    const message = String(item.message || '');
    if (/^call scheduled/i.test(message) || /^call completed/i.test(message) || /^call done/i.test(message)) {
      last = message;
    }
  });
  return /^call completed|^call done/i.test(last);
};

export const isRecentCallForNotify = (lead, now = new Date()) => {
  const at = getLeadScheduleAt(lead);
  if (!at) return false;
  const oldest = now.getTime() - CALL_OVERDUE_NOTIFY_DAYS * 24 * 60 * 60 * 1000;
  return at.getTime() >= oldest;
};

export const isBookedSoftwareDemo = (lead) => {
  if (!lead || isClosedStatus(lead.Status)) return false;
  if (!getLeadScheduleAt(lead)) return false;
  const status = normalizeStatus(lead.Status);
  if (status === 'Fixed Demo' || status === 'Demo Scheduled') return true;
  return /software demo scheduled/i.test(String(lead.Comments || ''));
};

export const getDemoMeetLink = (lead) => {
  const text = String(lead?.Comments || '');
  const match = text.match(/https:\/\/meet\.google\.com\/[^\s<>"']+/i);
  return match ? match[0].replace(/[).,;]+$/g, '') : '';
};

export const getDemoScheduleState = (lead, now = new Date()) => {
  if (!isBookedSoftwareDemo(lead)) return 'none';
  const at = getLeadScheduleAt(lead);
  if (!at) return 'none';
  const diff = at.getTime() - now.getTime();
  if (diff < 0) return 'overdue';
  if (diff <= CALL_SOON_MS) return 'soon';
  return 'upcoming';
};

export const getCallScheduleState = (lead, now = new Date()) => {
  if (!lead || isClosedStatus(lead.Status) || isCallCompleted(lead) || isBookedSoftwareDemo(lead)) return 'none';
  const at = getLeadScheduleAt(lead);
  if (!at) return 'none';
  const diff = at.getTime() - now.getTime();
  if (diff < 0) return 'overdue';
  if (diff <= CALL_SOON_MS) return 'soon';
  return 'upcoming';
};

export const formatScheduleRelative = (date, now = new Date()) => {
  if (!date) return '—';
  const ms = date.getTime() - now.getTime();
  const mins = Math.round(Math.abs(ms) / 60000);
  if (mins < 1) return ms < 0 ? 'just passed' : 'now';
  if (mins < 60) return ms < 0 ? `${mins} min overdue` : `in ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return ms < 0 ? `${hours}h overdue` : `in ${hours}h`;
  const days = Math.round(hours / 24);
  return ms < 0 ? `${days}d overdue` : `in ${days}d`;
};

export const toLocalInput = (value) => {
  if (!value) return '';
  const date = parseSheetDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const toDateInput = (value) => {
  const date = value instanceof Date ? value : parseSheetDate(value);
  if (!date) return '';
  return formatDdMmYyyy(date);
};

export const toNativeDateValue = (value) => {
  const date = value instanceof Date ? value : parseSheetDate(value);
  if (!date) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const toTimeInput = (value) => {
  if (value instanceof Date) return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  if (!hasClockTime(value)) return '';
  const date = parseSheetDate(value);
  if (!date) return '';
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const combineDateAndTime = (dateInput, timeInput) => {
  if (!dateInput && !timeInput) return '';
  const datePart = dateInput || formatDdMmYyyy(new Date());
  const parsed = parseSheetDate(timeInput ? `${datePart} ${timeInput}` : datePart);
  if (!parsed) return datePart;
  return timeInput ? formatDdMmYyyyHm(parsed) : formatDdMmYyyy(parsed);
};

export const fromLocalInput = (value) => {
  const date = parseSheetDate(value);
  return date ? date.toISOString() : '';
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = parseSheetDate(value);
  if (!date) return String(value);
  return formatDdMmYyyyHm(date);
};

export const formatDate = (value) => {
  if (!value) return '—';
  const date = parseSheetDate(value);
  if (!date) return String(value);
  return formatDdMmYyyy(date);
};

export const sameDay = (left, right) => {
  const a = parseSheetDate(left);
  const b = parseSheetDate(right);
  if (!a || !b) return false;
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
};

export const getTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const headerKey = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');

const compactHeaderKey = (value) => headerKey(value).replace(/\s+/g, '');

const HEADER_ALIASES = {
  'Sl No': ['s no', 'si no', 'serial no', 'slno', 'sno'],
  Executive: ['attended executive', 'attended by', 'sales executive'],
  Date: ['lead date', 'created date', 'entry date'],
  'Customer Name': [
    'client name',
    'doctor name',
    'dr name',
    'patient name',
    'lead name',
    'full name',
    'name of customer',
    'name of doctor',
    'name of the doctor',
    'doctors name',
    'doctor s name',
    'name',
  ],
  'Email ID': ['email', 'email address', 'mail id', 'e mail'],
  'Contact Number': [
    'contact no',
    'phone number',
    'phone no',
    'mobile number',
    'mobile no',
    'whatsapp',
    'phone',
    'mobile',
    'contact',
  ],
  'Source(Remarks)': ['source remarks', 'source remark', 'source details'],
  Language: ['lang'],
  Specialization: ['specialisation', 'specialty', 'speciality'],
  Status: ['lead status'],
  Comments: ['comment'],
  'Scheduled Date': [
    'schedule date',
    'scheduled time',
    'follow up date',
    'followup date',
    'callback date',
    'next follow up',
    'appointment date',
  ],
};

const exactHeaderMatch = (cell, header) => {
  const wanted = headerKey(header);
  const key = headerKey(cell);
  if (!wanted || !key) return false;
  return key === wanted || compactHeaderKey(cell) === compactHeaderKey(header);
};

const aliasHeaderMatch = (cell, header) => {
  const key = headerKey(cell);
  if (!key) return false;
  return (HEADER_ALIASES[header] || []).some(
    (alias) => key === headerKey(alias) || compactHeaderKey(cell) === compactHeaderKey(alias)
  );
};

const headerMatches = (cell, header) => exactHeaderMatch(cell, header) || aliasHeaderMatch(cell, header);

const findHeaderColumn = (headerRow = [], header, used = new Set(), matcher = headerMatches) =>
  headerRow.findIndex((cell, index) => !used.has(index) && matcher(cell, header));

const exactNameKey = (key) => ['dr', 'dr.', 'doctor'].includes(String(key || '').toLowerCase().trim());

const looksLikeNameHeader = (cell) => {
  const key = headerKey(cell);
  if (!key) return false;
  if (exactNameKey(cell) || exactNameKey(key)) return true;
  if (!/name|doctor|patient|clinic|customer|client/.test(key)) return false;
  if (/source|user|sheet|file|status|number|email|date|remark/.test(key)) return false;
  return true;
};

const assignFallbackColumn = (headerRow, indexes, headers, used, header, matcher) => {
  const fieldIndex = headers.indexOf(header);
  if (fieldIndex < 0 || indexes[fieldIndex] >= 0) return;
  const index = headerRow.findIndex((cell, col) => !used.has(col) && matcher(cell));
  if (index < 0) return;
  indexes[fieldIndex] = index;
  used.add(index);
};

const columnIndexesForHeaders = (headerRow = [], headers = []) => {
  if (!headers.length) return [];
  if (!headerRow.length) return headers.map((_, col) => col);
  const used = new Set();
  const indexes = headers.map(() => -1);
  headers.forEach((header, i) => {
    const index = findHeaderColumn(headerRow, header, used, exactHeaderMatch);
    if (index < 0) return;
    indexes[i] = index;
    used.add(index);
  });
  headers.forEach((header, i) => {
    if (indexes[i] >= 0) return;
    const index = findHeaderColumn(headerRow, header, used, aliasHeaderMatch);
    if (index < 0) return;
    indexes[i] = index;
    used.add(index);
  });
  assignFallbackColumn(headerRow, indexes, headers, used, 'Customer Name', looksLikeNameHeader);
  return indexes;
};

export const isLeadHeaderRow = (row = []) => {
  const keys = row.map((cell) => headerKey(cell));
  const hasName = keys.some((key) =>
    ['customer name', 'client name', 'doctor name', 'patient name', 'lead name', 'name'].includes(key)
  );
  const hasStatus = keys.some((key) => key === 'status' || key === 'lead status');
  return hasName && hasStatus;
};

const headerMatchCount = (row = [], headers = []) => {
  if (!row.length || !headers.length) return 0;
  const used = new Set();
  let hits = 0;
  headers.forEach((header) => {
    const index = findHeaderColumn(row, header, used);
    if (index < 0) return;
    used.add(index);
    hits += 1;
  });
  return hits;
};

const findLeadHeaderIndex = (rows = [], headers = []) => {
  const limit = Math.min(rows.length, 40);
  let bestIndex = -1;
  let bestScore = 2;
  for (let index = 0; index < limit; index += 1) {
    const row = rows[index] || [];
    let score = headerMatchCount(row, headers);
    if (isLeadHeaderRow(row)) score += 5;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }
  return bestIndex;
};

export const bestLeadHeaderRow = (values = [], headers = LEAD_HEADERS) => {
  const index = findLeadHeaderIndex(values, headers);
  if (index >= 0) return values[index] || headers;
  return headers;
};

const unnamedLeadName = (lead) => {
  const direct = String(lead?.['Customer Name'] || '').trim();
  if (direct) return direct;
  for (const [key, value] of Object.entries(lead || {})) {
    if (key.startsWith('_')) continue;
    const label = key.toLowerCase();
    const exact = exactNameKey(key);
    if (!exact && !/name|doctor|patient|clinic|customer|client/.test(label)) continue;
    if (!exact && /source|user|sheet|file|status|number|email|date|remark/.test(label)) continue;
    const text = String(value || '').trim();
    if (text) return text;
  }
  return '';
};

const rowSearchText = (row = []) =>
  row
    .map((cell) => String(cell ?? '').replace(/[\u200b\u200c\u200d\ufeff\u00a0]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' ');

export const rowsToObjects = (rows = [], headers = []) => {
  if (!rows.length) return [];
  const headerIndex = findLeadHeaderIndex(rows, headers);
  const start = headerIndex >= 0 ? headerIndex + 1 : 0;
  const headerRow = headerIndex >= 0 ? rows[headerIndex] : [];
  const indexes = columnIndexesForHeaders(headerRow, headers);
  const objects = [];
  for (let i = start; i < rows.length; i += 1) {
    const row = rows[i] || [];
    if (!row.some((cell) => String(cell || '').trim() !== '')) continue;
    const obj = { _row: i + 1 };
    headers.forEach((header, col) => {
      const index = indexes[col];
      obj[header] = index >= 0 ? row[index] ?? '' : '';
    });
    if (headerRow.length) {
      const taken = new Set(indexes.filter((index) => index >= 0));
      headerRow.forEach((label, index) => {
        if (taken.has(index)) return;
        const key = String(label || '').trim();
        if (!key || Object.prototype.hasOwnProperty.call(obj, key)) return;
        const cell = row[index] ?? '';
        if (String(cell).trim() === '') return;
        obj[key] = cell;
      });
    }
    const searchText = rowSearchText(row);
    if (searchText) obj._searchText = searchText;
    if (!String(obj['Customer Name'] || '').trim()) {
      const display = unnamedLeadName(obj);
      if (display) obj['Customer Name'] = display;
    }
    objects.push(obj);
  }
  return objects;
};

export const objectToRow = (obj = {}, headers = []) => headers.map((header) => obj[header] ?? '');

export const objectToRowForHeaderRow = (
  obj = {},
  headerRow = [],
  existingRow = [],
  knownHeaders = [],
  textHeaders = []
) => {
  const labels = headerRow.length ? headerRow : knownHeaders;
  const fields = knownHeaders.length ? knownHeaders : labels;
  const indexes = columnIndexesForHeaders(headerRow.length ? headerRow : [], fields);
  const row = Array.from({ length: Math.max(labels.length, existingRow.length) }, (_, index) => existingRow[index] ?? '');
  const textSet = new Set(textHeaders);
  const writeCell = (header, index, cell) => {
    if (index < 0) return;
    while (row.length <= index) row.push('');
    if (SHEET_DATE_HEADERS.has(header) && cell !== '') {
      row[index] = toSheetDateValue(cell);
      return;
    }
    if (textSet.has(header) && cell !== '') {
      const text = String(cell);
      row[index] = text.startsWith("'") ? text : `'${text}`;
      return;
    }
    row[index] = cell ?? '';
  };
  const written = new Set();
  fields.forEach((header, col) => {
    if (!Object.prototype.hasOwnProperty.call(obj, header)) return;
    const index = indexes[col];
    writeCell(header, index, obj[header] ?? '');
    if (index >= 0) written.add(index);
  });
  labels.forEach((label, index) => {
    if (written.has(index)) return;
    const key = String(label || '').trim();
    if (!key || key.startsWith('_') || !Object.prototype.hasOwnProperty.call(obj, key)) return;
    writeCell(key, index, obj[key] ?? '');
    written.add(index);
  });
  return row;
};

const looksLikeHeader = (row = [], headers = []) => {
  if (!row.length || !headers.length) return false;
  const used = new Set();
  let hits = 0;
  headers.forEach((header) => {
    const index = findHeaderColumn(row, header, used);
    if (index < 0) return;
    used.add(index);
    hits += 1;
  });
  return hits >= Math.min(3, headers.length);
};

const STATUS_STOP_WORDS = new Set(['a', 'an', 'the']);

const compactStatusText = (status) =>
  String(status || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');

const significantStatusKey = (status) =>
  compactStatusText(status)
    .split(' ')
    .filter((token) => token && !STATUS_STOP_WORDS.has(token))
    .join(' ');

const STATUS_ALIASES = {
  'Follow up- 1 Month': 'Follow up - 1 Month',
  'Demo Done - Closed': 'Demo Done-(Closed)',
  'Demo Done-Closed': 'Demo Done-(Closed)',
  'Demo Done - Not Interested': 'Demo Done-(Not Interested)',
  'Demo Done-Not Interested': 'Demo Done-(Not Interested)',
  'Bought another software': 'Demo Done-(Purchased other software)',
  'Existing User': 'Existing user',
  Enquery: 'Enquiry',
  'Enquery (Not called)': 'Enquiry (Not called)',
  'Enquiry(Not called)': 'Enquiry (Not called)',
  'Enquery(Not called)': 'Enquiry (Not called)',
  'Job Enquery': 'Job Enquiry',
  Intrested: 'Interested',
  'Not Intrested': 'Not Interested',
  'Demo fixed': 'Fixed Demo',
  'Demo Fixed': 'Fixed Demo',
  'DemoFixed': 'Fixed Demo',
  'Not Doctor': 'Not a Doctor',
  'Not doctor': 'Not a Doctor',
  'Not a doctor': 'Not a Doctor',
  'not a doctor': 'Not a Doctor',
  'Follow up for Demo': 'Follow Up For Demo',
  'Follow up For Demo': 'Follow Up For Demo',
  'In follow up': 'In Follow up',
  'follow up': 'In Follow up',
};

const STATUS_ALIASES_LOWER = Object.fromEntries(
  Object.entries(STATUS_ALIASES).map(([key, value]) => [key.toLowerCase(), value])
);

let pipelineStatusLookup = null;

const getPipelineStatusLookup = () => {
  if (pipelineStatusLookup) return pipelineStatusLookup;
  const byExact = new Map();
  const byLower = new Map();
  const byCompact = new Map();
  const bySignificant = new Map();
  PIPELINE_STATUSES.forEach((item) => {
    byExact.set(item, item);
    byLower.set(item.toLowerCase(), item);
    byCompact.set(compactStatusText(item), item);
    bySignificant.set(significantStatusKey(item), item);
  });
  pipelineStatusLookup = { byExact, byLower, byCompact, bySignificant };
  return pipelineStatusLookup;
};

export const normalizeStatus = (status = '') => {
  const value = String(status).trim();
  if (!value) return '';
  if (STATUS_ALIASES[value]) return STATUS_ALIASES[value];
  const aliased = STATUS_ALIASES_LOWER[value.toLowerCase()];
  if (aliased) return aliased;
  const lookup = getPipelineStatusLookup();
  if (lookup.byExact.has(value)) return value;
  const lower = lookup.byLower.get(value.toLowerCase());
  if (lower) return lower;
  const compact = lookup.byCompact.get(compactStatusText(value));
  if (compact) return compact;
  const significant = lookup.bySignificant.get(significantStatusKey(value));
  return significant || value;
};

const compactStatusKey = (status) => compactStatusText(normalizeStatus(status) || status);

const isNotDoctorStatus = (value) => /\bnot\b(?:\s+a)?\s*\bdoctor\b/i.test(String(value || ''));

export const statusesMatch = (left, right) => {
  const rawLeft = String(left || '').trim();
  const rawRight = String(right || '').trim();
  if (!rawLeft || !rawRight) return false;
  if (rawLeft.toLowerCase() === rawRight.toLowerCase()) return true;

  const leftNorm = normalizeStatus(rawLeft);
  const rightNorm = normalizeStatus(rawRight);
  if (leftNorm && rightNorm && leftNorm.toLowerCase() === rightNorm.toLowerCase()) return true;
  if (isNotDoctorStatus(rawLeft) && isNotDoctorStatus(rawRight)) return true;
  if (isNotDoctorStatus(leftNorm) && isNotDoctorStatus(rightNorm)) return true;

  const significantLeft = significantStatusKey(leftNorm || rawLeft);
  const significantRight = significantStatusKey(rightNorm || rawRight);
  if (significantLeft && significantLeft === significantRight) return true;

  const a = compactStatusText(leftNorm || rawLeft);
  const b = compactStatusText(rightNorm || rawRight);
  if (!a || !b) return false;
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return long.startsWith(`${short} `);
};

export const statusInList = (status, list = []) => list.some((item) => statusesMatch(item, status));

const VISIBLE_STATUS_SET = new Set(VISIBLE_PIPELINE_STATUSES);
const VISIBLE_STATUS_LOWER = new Map(
  VISIBLE_PIPELINE_STATUSES.map((item) => [item.toLowerCase(), item])
);

const statusBucketCache = new Map();

export const statusFilterBucket = (leadStatus) => {
  const raw = String(leadStatus || '').trim();
  if (!raw) return '';
  const cached = statusBucketCache.get(raw);
  if (cached !== undefined) return cached;
  const normalized = normalizeStatus(raw);
  let bucket = '';
  if (VISIBLE_STATUS_SET.has(normalized)) bucket = normalized;
  else {
    const lowerExact =
      VISIBLE_STATUS_LOWER.get(raw.toLowerCase()) || VISIBLE_STATUS_LOWER.get(normalized.toLowerCase());
    bucket = lowerExact || VISIBLE_PIPELINE_STATUSES.find((item) => statusesMatch(item, raw)) || '';
  }
  statusBucketCache.set(raw, bucket);
  return bucket;
};

export const pipelineColor = (status) => {
  const normalized = normalizeStatus(status);
  const map = {
    New: 'bg-slate-100 text-slate-700',
    Enquiry: 'bg-violet-100 text-violet-800',
    'Enquiry (Not called)': 'bg-violet-100 text-violet-800',
    'Job Enquiry': 'bg-violet-100 text-violet-800',
    'No Response': 'bg-zinc-100 text-zinc-700',
    'Follow Up For Demo': 'bg-sky-100 text-sky-800',
    'Follow up for Demo': 'bg-sky-100 text-sky-800',
    'Fixed Demo': 'bg-indigo-100 text-indigo-800',
    'Demo Scheduled': 'bg-indigo-100 text-indigo-800',
    'Demo Done': 'bg-blue-100 text-blue-800',
    'Demo Done-(Interested)': 'bg-cyan-100 text-cyan-800',
    'Demo Done-Postpone': 'bg-amber-100 text-amber-800',
    Interested: 'bg-cyan-100 text-cyan-800',
    'Paid for Trial': 'bg-teal-100 text-teal-800',
    'Follow Up': 'bg-amber-100 text-amber-800',
    'In Follow up': 'bg-amber-100 text-amber-800',
    'Follow up - 1 Month': 'bg-amber-100 text-amber-800',
    'Follow up - 2 Month': 'bg-amber-100 text-amber-800',
    'Follow up - 6 Months': 'bg-orange-100 text-orange-800',
    'Follow up - 1 Year': 'bg-orange-100 text-orange-800',
    'Existing user': 'bg-slate-100 text-slate-700',
    'Existing Follow up': 'bg-slate-100 text-slate-700',
    Project: 'bg-emerald-100 text-emerald-800',
    'Demo Done-(Closed)': 'bg-emerald-100 text-emerald-800',
    'Demo Done-Closed': 'bg-emerald-100 text-emerald-800',
    'Not Interested': 'bg-rose-100 text-rose-800',
    'Demo Done-(Not Interested)': 'bg-rose-100 text-rose-800',
    'Demo Done-Not Interested': 'bg-rose-100 text-rose-800',
    'Demo Done-(Purchased other software)': 'bg-rose-100 text-rose-800',
    'Bought another software': 'bg-rose-100 text-rose-800',
    'Invalid Number': 'bg-zinc-200 text-zinc-700',
    'Not Doctor': 'bg-zinc-200 text-zinc-700',
    'Not a Doctor': 'bg-zinc-200 text-zinc-700',
    Duplicate: 'bg-zinc-200 text-zinc-700',
  };
  return map[normalized] || 'bg-slate-100 text-slate-700';
};

export const trainingColor = (status) => {
  const map = {
    'Not started': 'bg-amber-100 text-amber-800',
    Ongoing: 'bg-sky-100 text-sky-800',
    Completed: 'bg-emerald-100 text-emerald-800',
    'Pending Assignment': 'bg-amber-100 text-amber-800',
    'In Progress': 'bg-sky-100 text-sky-800',
  };
  return map[normalizeTrainingStatus(status)] || map[status] || 'bg-slate-100 text-slate-700';
};

export const workTypeColor = (type) =>
  normalizeWorkType(type) === 'Doubt clarification'
    ? 'bg-violet-100 text-violet-800'
    : 'bg-sky-100 text-sky-800';

export const sessionColor = (status) => {
  const map = {
    Scheduled: 'bg-sky-100 text-sky-800',
    Rescheduled: 'bg-amber-100 text-amber-800',
    Completed: 'bg-emerald-100 text-emerald-800',
    Cancelled: 'bg-rose-100 text-rose-800',
  };
  return map[status] || 'bg-slate-100 text-slate-700';
};

export const isCancelledSession = (session) => String(session?.Status || '').trim() === 'Cancelled';

export const sessionCancelReason = (session) => String(session?.Cancel_Reason || '').trim();

export const sessionCancelledAt = (session) => String(session?.Cancelled_At || '').trim();

export const sessionCancelTimeLabel = (session) => {
  const cancelledAt = sessionCancelledAt(session);
  if (cancelledAt && hasClockTime(cancelledAt)) {
    return formatDdMmYyyyHm(cancelledAt) || cancelledAt;
  }
  const start = String(session?.Start_Time || '').trim();
  const startLabel = start ? formatDdMmYyyyHm(start) || start : '';
  if (cancelledAt) {
    const datePart = formatDdMmYyyy(cancelledAt) || cancelledAt;
    const clock = hasClockTime(startLabel) ? toTimeInput(start) || startLabel.split(' ').pop() : '';
    return clock ? `${datePart} ${clock}` : datePart;
  }
  return startLabel;
};

export const nextPipelineStatus = (status) => (STATUS_NEXT[normalizeStatus(status)] || [])[0] || status;

export const nextSalesActions = (status) =>
  (STATUS_NEXT[normalizeStatus(status)] || []).filter((item) => VISIBLE_PIPELINE_STATUSES.includes(item));

export const isDemoStatus = (status) => {
  const value = normalizeStatus(status);
  return (
    value === 'Follow Up For Demo' ||
    value === 'Fixed Demo' ||
    value === 'New' ||
    value === 'Enquiry' ||
    value === 'Enquiry (Not called)' ||
    value === 'Demo Done-Postpone'
  );
};

export const isClosedStatus = (status) => CLOSED_STATUSES.includes(normalizeStatus(status));

export const isCompletedStatus = (status) => normalizeStatus(status) === COMPLETED_STATUS;

export const isCompletedLead = (lead) => isCompletedStatus(lead?.Status);

export const COMPLETED_LEAD_DRAG = 'application/x-crm-completed-lead';
export const COMPLETED_LEAD_DRAG_TEXT = 'text/x-completed-lead';

export const setCompletedLeadDrag = (event, lead) => {
  const payload = JSON.stringify({ kind: 'lead', key: leadKey(lead) });
  event.dataTransfer.setData(COMPLETED_LEAD_DRAG, leadKey(lead));
  event.dataTransfer.setData(COMPLETED_LEAD_DRAG_TEXT, leadKey(lead));
  event.dataTransfer.setData('text/plain', payload);
  event.dataTransfer.effectAllowed = 'copy';
};

export const isCompletedLeadDrag = (event) => {
  const types = Array.from(event.dataTransfer?.types || []);
  return types.includes(COMPLETED_LEAD_DRAG) || types.includes(COMPLETED_LEAD_DRAG_TEXT);
};

const parsedPipelineStatus = (value) => {
  const normalized = normalizeStatus(String(value || '').trim());
  return PIPELINE_STATUSES.includes(normalized) ? normalized : '';
};

const statusFromChangeNote = (message) => {
  const match = String(message || '').match(/^status changed to\s+(.+)$/i);
  return match ? parsedPipelineStatus(match[1]) || normalizeStatus(match[1]) : '';
};

export const formatStageComment = ({ num, status, message }) => {
  const text = String(message || '').trim();
  const label = parsedPipelineStatus(status) || String(status || '').trim();
  return label ? `Stage ${num} (${label}) ${text}`.trim() : `Stage ${num} ${text}`.trim();
};

export const parseStageComments = (value) => {
  const text = String(value || '')
    .replace(/\r\n/g, '\n')
    .trim();
  if (!text) return [];

  const chunks = text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?=Stage\s*\d+)/i))
    .map((line) => line.trim())
    .filter(Boolean);

  return chunks.map((chunk, index) => {
    const match = chunk.match(/^Stage\s*(\d+)\s*[:.\-]?\s*(.*)$/i);
    const num = match ? Number(match[1]) : index + 1;
    const rest = match ? match[2] : chunk;
    const tagged = rest.match(/^\(([^)]+)\)\s*(.*)$/);
    const status = tagged ? parsedPipelineStatus(tagged[1]) : '';
    const message = (status ? tagged[2] : rest).trim();
    const changedTo = statusFromChangeNote(message);
    return {
      num,
      status: status || changedTo,
      message,
      isStatusChange: Boolean(changedTo),
      raw: formatStageComment({ num, status: status || changedTo, message }),
    };
  });
};

export const mapStagesToStatus = (items = [], currentStatus) => {
  let cursor = '';
  const tagged = items.map((item) => {
    const explicit = parsedPipelineStatus(item.status) || statusFromChangeNote(item.message);
    if (explicit) cursor = explicit;
    return {
      ...item,
      status: explicit || cursor,
      isStatusChange: Boolean(statusFromChangeNote(item.message)),
    };
  });
  const hasMapped = tagged.some((item) => item.status);
  const fallback = hasMapped ? 'New' : normalizeStatus(currentStatus) || 'New';
  return tagged.map((item) => ({
    ...item,
    status: item.status || fallback,
    raw: formatStageComment({ num: item.num, status: item.status || fallback, message: item.message }),
  }));
};

export const groupStageHistory = (comments, currentStatus) => {
  const tagged = mapStagesToStatus(parseStageComments(comments), currentStatus);
  const byCategory = Object.fromEntries(HISTORY_CATEGORIES.map((label) => [label, []]));
  tagged.forEach((item) => {
    const category = categoryForStatus(item.status);
    const bucket = byCategory[category];
    let statusGroup = bucket.find((entry) => entry.status === item.status);
    if (!statusGroup) {
      statusGroup = { status: item.status, stages: [] };
      bucket.push(statusGroup);
    }
    statusGroup.stages.push(item);
  });

  return HISTORY_CATEGORIES.map((label) => ({
    label,
    statuses: byCategory[label],
  }));
};

export const appendStageComment = (existing, note, status) => {
  let message = String(note || '')
    .replace(/^Stage\s*\d+\s*/i, '')
    .trim();
  if (!message) return String(existing || '');
  const prefixed = message.match(/^\(([^)]+)\)\s*(.*)$/);
  let taggedStatus = '';
  if (prefixed && parsedPipelineStatus(prefixed[1])) {
    taggedStatus = parsedPipelineStatus(prefixed[1]);
    message = prefixed[2].trim();
  }
  const label =
    parsedPipelineStatus(status) || taggedStatus || statusFromChangeNote(message) || '';
  const items = mapStagesToStatus(parseStageComments(existing), label);
  const nextNum = items.reduce((max, item) => Math.max(max, Number(item.num) || 0), 0) + 1;
  const next = formatStageComment({
    num: nextNum,
    status: label || items[items.length - 1]?.status,
    message,
  });
  const current = items.map((item) => item.raw).join('\n');
  return `${current ? `${current}\n` : ''}${next}\n`;
};

export const removeStageComment = (existing, num) => {
  const remaining = mapStagesToStatus(parseStageComments(existing)).filter(
    (item) => Number(item.num) !== Number(num)
  );
  if (!remaining.length) return '';
  return `${remaining
    .map((item, index) => formatStageComment({ ...item, num: index + 1 }))
    .join('\n')}\n`;
};

export const leadKey = (lead) => `${lead._sheet || ''}#${lead._row || lead['Sl No']}`;

export const leadDisplayName = (lead) => unnamedLeadName(lead);

const searchDigits = (value) => String(value || '').replace(/\D/g, '');

const normalizeSearchText = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[\u200b\u200c\u200d\ufeff\u00a0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const compactSearchText = (value) => normalizeSearchText(value).replace(/[^a-z0-9]+/g, '');

export const leadMatchesSearch = (lead, query) => {
  const needle = normalizeSearchText(query);
  if (!needle) return true;
  const parts = [leadDisplayName(lead), lead?._searchText];
  Object.entries(lead || {}).forEach(([key, value]) => {
    if (key.startsWith('_') || value == null) return;
    parts.push(String(value));
  });
  const haystack = normalizeSearchText(parts.join(' '));
  if (haystack.includes(needle)) return true;
  const compactNeedle = compactSearchText(needle);
  if (compactNeedle.length >= 3 && compactSearchText(haystack).includes(compactNeedle)) return true;
  const needleDigits = searchDigits(needle);
  if (needleDigits.length < 4) return false;
  return searchDigits(haystack).includes(needleDigits);
};

export const leadExecutiveName = (lead) => String(lead?._sheet || '').trim();

export const trainingLeadId = (lead) => `${lead._sheet || ''}#${lead['Sl No']}`;

export const findClientForLead = (clients = [], lead) => {
  if (!lead) return null;
  const id = trainingLeadId(lead);
  return (
    clients.find((client) => client.Lead_ID === id) ||
    clients.find(
      (client) =>
        client.Client_Name === lead['Customer Name'] &&
        client.Contact_Email &&
        client.Contact_Email === lead['Email ID']
    ) ||
    null
  );
};

export const findLeadForClient = (leads = [], client) => {
  if (!client) return null;
  return (
    leads.find((lead) => trainingLeadId(lead) === client.Lead_ID) ||
    leads.find(
      (lead) =>
        lead['Customer Name'] === client.Client_Name &&
        (!client.Contact_Email || lead['Email ID'] === client.Contact_Email)
    ) ||
    null
  );
};

export const clientLeadEmail = (client, leads = []) =>
  String(client?.Contact_Email || findLeadForClient(leads, client)?.['Email ID'] || '')
    .trim()
    .toLowerCase();

export const isValidLeadEmail = (value) => {
  const email = String(value || '').trim();
  return email.includes('@') && email.includes('.');
};
