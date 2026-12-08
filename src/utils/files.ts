import { getApiBase, getOrigin } from '../config';
import { useAuth } from '../store/auth';

/** Backend returns relative signed links (/api/v1/files/download/...). Prefix the API origin. */
export const fileUrl = (rel?: string | null) => (!rel ? '' : /^(https?:|data:|file:)/i.test(rel) ? rel : `${getOrigin()}${rel}`);

export type DocKind = 'PHOTO' | 'AADHAAR' | 'OTHER';
export type StoredDoc = { key: string; kind: string; name: string; type: 'pdf' | 'image'; url: string; path?: string };
/** A saved picture: `data` is a small inline copy (always renders), `path` is the authenticated full-size download. */
export type StoredPhoto = { data?: string | null; path?: string | null; url?: string | null };

/**
 * Image source for a stored file. An inline data: copy is used when we have one; otherwise the file is requested from the
 * authenticated API path WITH the Bearer token (the old signed link inside <Image> came back blank when it was blocked).
 */
export const imageSource = (p?: StoredPhoto | null, preferFull = false): { uri: string; headers?: Record<string, string> } | null => {
  if (!p) return null;
  const { accessToken, propertyId } = useAuth.getState();
  const auth = p.path && accessToken ? { uri: `${getApiBase()}${p.path}`, headers: { Authorization: `Bearer ${accessToken}`, ...(propertyId ? { 'x-property-id': propertyId } : {}), 'X-Client': 'mobile' } } : null;
  if (preferFull && auth) return auth;
  if (p.data) return { uri: p.data };
  if (auth) return auth;
  return p.url ? { uri: fileUrl(p.url) } : null;
};
export type LocalFile = { uri: string; name: string; type: string };
export type PendingDocs = { photo: LocalFile | null; aadhaar: LocalFile[]; extras: LocalFile[] };
export const emptyDocs = (): PendingDocs => ({ photo: null, aadhaar: [], extras: [] });
