import type { Customer, Driver, Duty, Vehicle } from "./model";

const TOKEN_KEY = "vt_auth_token";
const API_BASE = (import.meta.env["VITE_API_BASE_URL"] as string | undefined) || "/api";

export class ApiClientError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

let onUnauthorizedCallback: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorizedCallback = fn;
}

type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const payload = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!res.ok) {
    if (res.status === 401 && path !== "/auth/login" && path !== "/auth/register") {
      setStoredToken(null);
      onUnauthorizedCallback?.();
    }
    throw new ApiClientError(
      res.status,
      payload?.message ?? `Request failed with status ${res.status}`,
    );
  }

  if (!payload || !payload.success) {
    throw new ApiClientError(res.status, payload?.message ?? "Unexpected API response.");
  }

  return payload.data;
}

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: "admin" | "driver";
  driverId: string | null;
};

export type AuthPayload = {
  token: string;
  user: AuthUser;
};

export type ExpenseReportRow = {
  id: string;
  company: string;
  driverName: string;
  startDate: string;
  status: string;
  distanceKm: number | null;
  fuel: number;
  parking: number;
  toll: number;
  other: number;
  total: number;
};

export type ExpenseReportResult = {
  rows: ExpenseReportRow[];
  summary: {
    dutyCount: number;
    completedCount: number;
    fuelTotal: number;
    grandTotal: number;
  };
};

export const api = {
  auth: {
    login: (body: { email: string; password: string }) =>
      request<AuthPayload>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
    register: (body: {
      fullName: string;
      email: string;
      password: string;
      mobile: string;
      license: string;
    }) => request<AuthPayload>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
    me: () => request<{ user: AuthUser }>("/auth/me"),
    logout: () => request<null>("/auth/logout", { method: "POST" }),
  },
  drivers: {
    list: () => request<Driver[]>("/drivers"),
    create: (body: Omit<Driver, "id">) =>
      request<Driver>("/drivers", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: Omit<Driver, "id">) =>
      request<Driver>(`/drivers/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    remove: (id: string) =>
      request<null>(`/drivers/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
  vehicles: {
    list: () => request<Vehicle[]>("/vehicles"),
    create: (body: Omit<Vehicle, "id">) =>
      request<Vehicle>("/vehicles", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: Omit<Vehicle, "id">) =>
      request<Vehicle>(`/vehicles/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    remove: (id: string) =>
      request<null>(`/vehicles/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
  customers: {
    list: () => request<Customer[]>("/customers"),
    create: (body: Omit<Customer, "id">) =>
      request<Customer>("/customers", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: Omit<Customer, "id">) =>
      request<Customer>(`/customers/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    remove: (id: string) =>
      request<null>(`/customers/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
  duties: {
    list: () => request<Duty[]>("/duties"),
    nextCode: () => request<{ id: string }>("/duties/next-code"),
    getOne: (id: string) => request<Duty>(`/duties/${encodeURIComponent(id)}`),
    create: (body: Partial<Duty> & { id: string }) =>
      request<Duty>("/duties", { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: Partial<Duty> & { id: string }) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    cancel: (id: string) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/cancel`, { method: "POST" }),
    remove: (id: string) =>
      request<null>(`/duties/${encodeURIComponent(id)}`, { method: "DELETE" }),
    start: (id: string, km: number) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/start`, {
        method: "POST",
        body: JSON.stringify({ km }),
      }),
    stop: (id: string, km: number) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/stop`, {
        method: "POST",
        body: JSON.stringify({ km }),
      }),
    addFuel: (
      id: string,
      body: { litres: number; amount: number; date: string; station: string; receipt: string },
    ) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/fuel`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    deleteFuel: (id: string, fuelId: string) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/fuel/${encodeURIComponent(fuelId)}`, {
        method: "DELETE",
      }),
    addExpense: (
      id: string,
      body: {
        kind: "Parking" | "Toll" | "Other";
        amount: number;
        description: string;
        receipt: string;
      },
    ) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/expenses`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    deleteExpense: (id: string, expenseId: string) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/expenses/${encodeURIComponent(expenseId)}`, {
        method: "DELETE",
      }),
    saveSignature: (id: string, image: string, signerName?: string) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/signature`, {
        method: "PUT",
        body: JSON.stringify({ image, signerName }),
      }),
    complete: (id: string) =>
      request<Duty>(`/duties/${encodeURIComponent(id)}/complete`, { method: "POST" }),
  },
  reports: {
    expenses: (from?: string, to?: string) => {
      const qs = new URLSearchParams();
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const queryStr = qs.toString();
      return request<ExpenseReportResult>(`/reports/expenses${queryStr ? `?${queryStr}` : ""}`);
    },
  },
  uploads: {
    uploadReceipt: async (file: File): Promise<{ url: string }> => {
      const formData = new FormData();
      formData.append("file", file);
      return request<{ url: string }>("/uploads", { method: "POST", body: formData });
    },
    downloadReceipt: async (url: string, fallbackName = "receipt.png"): Promise<void> => {
      if (url.startsWith("data:")) {
        const link = document.createElement("a");
        link.href = url;
        link.download = fallbackName;
        link.click();
        return;
      }
      const token = getStoredToken();
      const targetUrl =
        url.startsWith("/api/") && API_BASE !== "/api" ? `${API_BASE}${url.slice(4)}` : url;
      const res = await fetch(targetUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error("Could not download receipt.");
      }
      const blob = await res.blob();
      const ext = url.split(".").pop() || "png";
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `receipt.${ext}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    },
  },
};
