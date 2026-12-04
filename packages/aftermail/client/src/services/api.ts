const TOKEN_KEY = 'aftermail_token';

interface ApiError {
  error: string;
}

export async function register(username: string, password: string): Promise<void> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const data: ApiError = await res.json();
    throw new Error(data.error || 'Registration failed');
  }
}

export async function login(username: string, password: string): Promise<string> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const data: ApiError = await res.json();
    throw new Error(data.error || 'Login failed');
  }

  const { token } = await res.json() as { token: string };
  localStorage.setItem(TOKEN_KEY, token);
  return token;
}

export async function fetchUsers(): Promise<string[]> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error('Not authenticated');

  const res = await fetch('/api/users', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error('Failed to fetch users');

  const { users } = await res.json() as { users: string[] };
  return users;
}

export interface Message {
  id: number;
  sender: string;
  recipient: string;
  body: string;
  created_at: number;
}

export async function fetchMessages(peer: string): Promise<Message[]> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`/api/messages/${encodeURIComponent(peer)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error('Failed to fetch messages');

  const { messages } = await res.json() as { messages: Message[] };
  return messages;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}
