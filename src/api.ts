import type {AuthResponse, ChatMessage, ChatRoom, ThemeMode, UserProfile} from './types';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof (payload as {error: unknown}).error === 'string'
        ? (payload as {error: string}).error
        : `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const data = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({email, password}),
  });
  setAuthToken(data.token);
  return data;
}

export async function signup(payload: {
  email: string;
  password: string;
  displayName: string;
  title?: string;
}): Promise<AuthResponse> {
  const data = await request<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(data.token);
  return data;
}

export async function startDemoSession(): Promise<AuthResponse> {
  const data = await request<AuthResponse>('/api/auth/demo-session', {
    method: 'POST',
  });
  setAuthToken(data.token);
  return data;
}

export async function logout(): Promise<void> {
  try {
    if (inMemoryToken) {
      await request<void>('/api/auth/logout', {method: 'POST'});
    }
  } finally {
    setAuthToken(null);
  }
}

export async function fetchRooms(): Promise<ChatRoom[]> {
  const data = await request<{rooms: ChatRoom[]}>('/api/rooms');
  return data.rooms;
}

export async function fetchMessages(roomId: string, query?: string): Promise<ChatMessage[]> {
  const params = new URLSearchParams({roomId});
  if (query && query.trim()) {
    params.set('q', query.trim());
  }
  const data = await request<{messages: ChatMessage[]}>(`/api/messages?${params.toString()}`);
  return data.messages;
}

export async function sendMessage(roomId: string, body: string): Promise<ChatMessage> {
  const data = await request<{message: ChatMessage}>('/api/messages', {
    method: 'POST',
    body: JSON.stringify({roomId, body}),
  });
  return data.message;
}

export async function fetchUserProfile(userId: string): Promise<UserProfile> {
  const data = await request<{user: UserProfile}>(`/api/users/${encodeURIComponent(userId)}`);
  return data.user;
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<{
    displayName: string;
    title: string;
    bio: string;
    theme: ThemeMode;
  }>,
): Promise<UserProfile> {
  const data = await request<{user: UserProfile}>(`/api/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  return data.user;
}

export {ApiError};
