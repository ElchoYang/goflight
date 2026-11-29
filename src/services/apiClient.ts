import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, API_KEY } from '../config/api';

const TOKEN_KEY = 'goflight.apiToken';

interface CachedToken {
  token: string;
  /** 毫秒时间戳，提前 60 秒视为过期，避免临界点请求被打回 401 */
  expiresAt: number;
}

let memoryCache: CachedToken | null = null;

async function readCache(): Promise<CachedToken | null> {
  if (memoryCache) return memoryCache;
  const raw = await AsyncStorage.getItem(TOKEN_KEY);
  if (!raw) return null;
  try {
    memoryCache = JSON.parse(raw) as CachedToken;
    return memoryCache;
  } catch {
    return null;
  }
}

/** 用 API Key 换 JWT，带本地缓存；force=true 时跳过缓存（401 后重试用） */
export async function getApiToken(force = false): Promise<string> {
  const cached = await readCache();
  if (!force && cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.token;
  }

  const res = await fetch(`${API_BASE_URL}/api/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey: API_KEY }),
  });

  if (!res.ok) {
    throw new Error(`换取 JWT 失败: HTTP ${res.status} ${await res.text()}`);
  }

  const body = (await res.json()) as { token: string; expiresIn: number };
  memoryCache = {
    token: body.token,
    expiresAt: Date.now() + body.expiresIn * 1000,
  };
  await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify(memoryCache));
  return body.token;
}

/**
 * 带 Bearer 的请求封装：
 * - 自动补 token
 * - 遇到 401 清缓存重换一次（服务端改密钥/重启后不会一直失败）
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const send = async (token: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(init.headers ?? {}),
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

  let res = await send(await getApiToken());
  if (res.status === 401) {
    res = await send(await getApiToken(true));
  }

  if (!res.ok) {
    throw new Error(`${init.method ?? 'GET'} ${path} -> HTTP ${res.status} ${await res.text()}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}
