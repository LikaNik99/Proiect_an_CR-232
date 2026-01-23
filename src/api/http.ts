export const getAccessToken = (): string | null => {
  try {
    return localStorage.getItem('access_token');
  } catch (_) {
    return null;
  }
};

export const setAccessToken = (token: string | null) => {
  try {
    if (!token) {
      localStorage.removeItem('access_token');
      return;
    }
    localStorage.setItem('access_token', token);
  } catch (_) {
    // ignore
  }
};

export const authHeaders = (): Record<string, string> => {
  const token = getAccessToken();
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
};

const API_BASE_URL = 
  (process.env.REACT_APP_API_BASE_URL as string) ||
  (process.env.API_BASE_URL as string) ||
  'http://localhost:5000';

export const apiFetch = async (path: string, init: RequestInit = {}) => {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers || {}),
        ...authHeaders(),
      },
    });
  } catch (err) {
    throw new Error(`Network error while calling API: ${url}`);
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {
    data = text;
  }

  if (!res.ok) {
    const message = (data && (data.error || data.message)) || 'Request failed';
    throw new Error(message);
  }

  return data;
};
