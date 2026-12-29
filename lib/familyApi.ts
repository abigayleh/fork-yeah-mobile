import { authedFetch } from './authedFetch';

// Family membership changes run server-side (the rules freeze familyId on the
// client), so these surface the route's own error message to the user.
const call = async (path: string, method = 'GET', body?: unknown) => {
  const response = await authedFetch(path, {
    method,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || `Something went wrong (${response.status})`);
  return data;
};

export const fetchFamilyCode = async (): Promise<string | null> =>
  (await call('/api/family/code'))?.code ?? null;

export const regenerateFamilyCode = async (): Promise<string | null> =>
  (await call('/api/family/code', 'POST', {}))?.code ?? null;

export const joinFamilyByCode = (code: string, name?: string) =>
  call('/api/family/join', 'POST', { code, name });

export const removeFamilyMember = (memberUserId: string) =>
  call('/api/family/removeMember', 'POST', { memberUserId });
