import axios, { AxiosError } from "axios";

import { env } from "@/lib/env";
import { useAppStore } from "@/store/useAppStore";
import type { ApiErrorEnvelope } from "@/types/api";

export class NormalizedApiError extends Error {
  public readonly status?: number;
  public readonly code: string;
  public readonly module?: string | null;
  public readonly requestId?: string | null;

  constructor(
    message: string,
    options?: {
      status?: number;
      code?: string;
      module?: string | null;
      requestId?: string | null;
    },
  ) {
    super(message);
    this.name = "NormalizedApiError";
    this.status = options?.status;
    this.code = options?.code ?? "NETWORK_ERROR";
    this.module = options?.module;
    this.requestId = options?.requestId;
  }
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach active QDS participant role header for backend audit attribution
apiClient.interceptors.request.use((config) => {
  const role = useAppStore.getState().selectedRole ?? "researcher";
  config.headers["X-QuantumEye-Role"] = role;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorEnvelope>) => {
    const payload = error.response?.data;
    if (payload?.error) {
      return Promise.reject(
        new NormalizedApiError(payload.error.message, {
          status: error.response?.status,
          code: payload.error.code,
          module: payload.error.module,
          requestId: payload.request_id,
        }),
      );
    }

    return Promise.reject(
      new NormalizedApiError(
        error.message || "Unable to reach the QuantumEye backend API.",
        {
          status: error.response?.status,
          code: error.code ?? "NETWORK_ERROR",
        },
      ),
    );
  },
);
