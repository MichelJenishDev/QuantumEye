export const env = {
  apiBaseUrl:
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
    "http://127.0.0.1:8000/api/v1",
  appName: (import.meta.env.VITE_APP_NAME as string | undefined) || "QuantumEye",
  appEnv: (import.meta.env.VITE_APP_ENV as string | undefined) || "development",
} as const;
