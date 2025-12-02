/**
 * Client-side Auth Helpers
 * Token management, API calls, and auth utilities
 */

export const getAccessToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
};

export const setAccessToken = (token: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('accessToken', token);
};

export const removeAccessToken = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('accessToken');
};

export const getAuthHeaders = (): HeadersInit => {
  const token = getAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

export const apiCall = async <T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = getAccessToken();
  
  // Build headers
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    // If 401, try to refresh token first
    if (response.status === 401) {
      try {
        const refreshResponse = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include',
        });

        if (refreshResponse.ok) {
          const data = await refreshResponse.json();
          if (data.accessToken) {
            setAccessToken(data.accessToken);
            // Retry the original request with new token
            const retryHeaders: HeadersInit = {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${data.accessToken}`,
              ...options.headers,
            };
            const retryResponse = await fetch(url, {
              ...options,
              headers: retryHeaders,
              credentials: 'include',
            });

            if (!retryResponse.ok) {
              const error = await retryResponse.json().catch(() => ({ error: 'Request failed' }));
              throw new Error(error.error || 'Request failed');
            }

            return retryResponse.json();
          }
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
      }
    }

    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `Request failed with status ${response.status}`);
  }

  return response.json();
};

