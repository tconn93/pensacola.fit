"use client";

let getToken: (() => string | null) | null = null;

export function setTokenGetter(fn: () => string | null) {
  getToken = fn;
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  const token = getToken?.();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    if (typeof window !== "undefined") {
      window.location.href = "/auth/login";
    }
    throw new Error("Unauthorized");
  }
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || error.message || `Request failed with status ${res.status}`);
  }
  return res.json();
}

export const api = {
  async get<T>(url: string): Promise<T> {
    const res = await fetch(url, {
      headers: await getAuthHeaders(),
    });
    return handleResponse<T>(res);
  },

  async post<T>(url: string, data?: unknown): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      headers: await getAuthHeaders(),
      body: data ? JSON.stringify(data) : undefined,
    });
    return handleResponse<T>(res);
  },

  async put<T>(url: string, data?: unknown): Promise<T> {
    const res = await fetch(url, {
      method: "PUT",
      headers: await getAuthHeaders(),
      body: data ? JSON.stringify(data) : undefined,
    });
    return handleResponse<T>(res);
  },

  async patch<T>(url: string, data?: unknown): Promise<T> {
    const res = await fetch(url, {
      method: "PATCH",
      headers: await getAuthHeaders(),
      body: data ? JSON.stringify(data) : undefined,
    });
    return handleResponse<T>(res);
  },

  async delete<T>(url: string): Promise<T> {
    const res = await fetch(url, {
      method: "DELETE",
      headers: await getAuthHeaders(),
    });
    return handleResponse<T>(res);
  },
};

export function initApiClient(getTokenFn: () => string | null) {
  setTokenGetter(getTokenFn);
}
