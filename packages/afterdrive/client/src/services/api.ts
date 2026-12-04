const TOKEN_KEY = 'afterdrive_token';

interface ApiError {
  error: string;
}

export interface FileMetadata {
  id: number;
  original_name: string;
  uploader: string;
  size: number;
  mime_type: string | null;
  created_at: number;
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

export async function fetchFiles(): Promise<FileMetadata[]> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error('Not authenticated');

  const res = await fetch('/api/files', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error('Failed to fetch files');

  const { files } = await res.json() as { files: FileMetadata[] };
  return files;
}

export async function uploadFile(file: File): Promise<FileMetadata> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error('Not authenticated');

  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch('/api/files', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!res.ok) {
    const data: ApiError = await res.json();
    throw new Error(data.error || 'Upload failed');
  }

  const { file: uploaded } = await res.json() as { file: FileMetadata };
  return uploaded;
}

export async function downloadFile(fileId: number, filename: string): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`/api/files/${fileId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error('Download failed');

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.click();

  URL.revokeObjectURL(objectUrl);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}
