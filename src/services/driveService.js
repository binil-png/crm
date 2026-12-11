import {
  getConfigSpreadsheetId,
  getEmployeesSpreadsheetId,
  getSpreadsheetId,
  getTrainingSpreadsheetId,
  googleFetch,
  isDemoMode,
} from './googleApi';

const driveFileUrl = (fileId) =>
  `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=modifiedTime,version&supportsAllDrives=true`;

const stampFromPayload = (data) => `${data?.modifiedTime || ''}:${data?.version || ''}`;

const stampForFile = async (fileId) => {
  if (!fileId) return '';
  return stampFromPayload(await googleFetch(driveFileUrl(fileId)));
};

export const getSpreadsheetStamp = async () => {
  if (isDemoMode()) return 'demo';
  try {
    const salesId = getSpreadsheetId();
    const training = getTrainingSpreadsheetId();
    const employees = getEmployeesSpreadsheetId();
    const config = getConfigSpreadsheetId();
    const [sales, extra, people, registry] = await Promise.all([
      stampForFile(salesId),
      training && training !== salesId ? stampForFile(training) : Promise.resolve(''),
      employees && employees !== salesId && employees !== training
        ? stampForFile(employees)
        : Promise.resolve(''),
      config && config !== salesId && config !== training && config !== employees
        ? stampForFile(config)
        : Promise.resolve(''),
    ]);
    return `${sales}|${extra}|${people}|${registry}`;
  } catch (error) {
    console.warn('Drive change check skipped.', error);
    return '';
  }
};
