import { api } from './client';
import { DocKind, LocalFile, PendingDocs } from '../utils/files';

/** Multipart upload of one file. "kind" is appended BEFORE the file because the server reads it while parsing the stream. */
export async function uploadFile(path: string, file: LocalFile, fields: Record<string, string> = {}, headers: Record<string, string> = {}) {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
  fd.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
  await api.post(path, fd, { headers: { 'Content-Type': 'multipart/form-data', ...headers }, timeout: 90000, transformRequest: (d) => d });
}

export const uploadResidentDoc = (residentId: string, kind: DocKind, file: LocalFile) =>
  uploadFile(`/files/kyc/${residentId}`, file, { kind, label: file.name });

/**
 * Uploads everything chosen in the form ONE AFTER ANOTHER (photo first). Uploading them all at once made the server
 * overwrite one file with another, so the photo / Aadhaar sometimes never showed up. Returns the failure count plus the
 * first server message so the screen can show a real reason.
 */
export async function uploadAllDocs(residentId: string, docs: PendingDocs) {
  const jobs: Array<[DocKind, LocalFile]> = [];
  if (docs.photo) jobs.push(['PHOTO', docs.photo]);
  docs.aadhaar.forEach((f) => jobs.push(['AADHAAR', f]));
  docs.extras.forEach((f) => jobs.push(['OTHER', f]));
  let failed = 0; let reason = '';
  for (const [kind, file] of jobs) {
    try { await uploadResidentDoc(residentId, kind, file); }
    catch (e: any) { failed += 1; reason ||= e?.response?.data?.error || (e?.response ? '' : 'No connection to the server.'); }
  }
  return { failed, reason };
}
