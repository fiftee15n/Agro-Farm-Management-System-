export class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

/** Calls the server. Throws ApiError with code "offline" when it cannot be reached. */
export async function api<T>(method: string, path: string, body?: unknown, farmId?: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (farmId) headers['x-farm-id'] = farmId;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  } catch {
    throw new ApiError('offline', 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json === null) throw new ApiError(json?.error ?? 'server_error', res.status);
  return json as T;
}
