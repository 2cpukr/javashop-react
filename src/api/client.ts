import { serverUrl } from '../config';
import { loadTokens, saveTokens, Tokens } from './tokens';

/** A refused request: the server's reason, and per field when the form was wrong. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

type Options = { method?: string; json?: unknown; headers?: Record<string, string> };

let signedOutListener: () => void = () => {};

/** Called when the sign-in ran out and could not be renewed. */
export function onSignedOut(listener: () => void) {
  signedOutListener = listener;
}

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  let response = await send(path, options, await loadTokens());
  if (response.status === 401) {
    const renewed = await refresh();
    if (renewed) {
      response = await send(path, options, renewed);
    }
    if (response.status === 401) {
      await saveTokens(null);
      signedOutListener();
    }
  }
  return read<T>(response);
}

async function send(path: string, options: Options, tokens: Tokens | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (tokens) {
    headers.Authorization = `Bearer ${tokens.accessToken}`;
  }
  try {
    return await fetch(serverUrl + path, {
      method: options.method ?? 'GET',
      headers,
      body: options.json === undefined ? undefined : JSON.stringify(options.json),
    });
  } catch {
    throw new ApiError(0, '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
  }
}

async function read<T>(response: Response): Promise<T> {
  const text = await response.text();
  const body = text ? safeJson(text) : null;
  if (!response.ok) {
    const problem = (body ?? {}) as { detail?: string; message?: string; errors?: Record<string, string[] | string> };
    const fields: Record<string, string[]> = {};
    for (const [field, value] of Object.entries(problem.errors ?? {})) {
      fields[field] = Array.isArray(value) ? value : [value];
    }
    const message = problem.detail ?? problem.message ?? Object.values(fields)[0]?.[0];
    throw new ApiError(response.status, message ?? defaultMessage(response.status), fields);
  }
  return body as T;
}

function defaultMessage(status: number): string {
  if (status === 401) {
    return '다시 로그인해 주세요.';
  }
  if (status === 404) {
    return '찾을 수 없어요.';
  }
  return '잠시 뒤 다시 해 주세요.';
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

let refreshing: Promise<Tokens | null> | null = null;

/** New tokens from the refresh token (once at a time); null when the sign-in is over. */
function refresh(): Promise<Tokens | null> {
  refreshing ??= (async () => {
    const tokens = await loadTokens();
    if (!tokens) {
      return null;
    }
    const response = await send('/api/v1/auth/refresh', { method: 'POST', json: { refreshToken: tokens.refreshToken } }, null);
    if (!response.ok) {
      return null;
    }
    const renewed = (await response.json()) as Tokens;
    await saveTokens({ accessToken: renewed.accessToken, refreshToken: renewed.refreshToken });
    return renewed;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export async function signIn(username: string, password: string, deviceName: string) {
  const answer = await request<{ tokens: Tokens; member: Member }>('/api/v1/auth/login', {
    method: 'POST',
    json: { username, password, deviceName },
  });
  await saveTokens({ accessToken: answer.tokens.accessToken, refreshToken: answer.tokens.refreshToken });
  return answer.member;
}

export async function signOut() {
  try {
    await request('/api/v1/auth/logout', { method: 'POST' });
  } finally {
    await saveTokens(null);
  }
}

export type Member = { username: string; nickname: string };

export async function me(): Promise<Member | null> {
  if (!(await loadTokens())) {
    return null;
  }
  try {
    return await request<Member>('/api/v1/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}
