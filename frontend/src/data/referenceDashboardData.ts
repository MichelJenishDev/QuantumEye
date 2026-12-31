/**
 * Reference visual preview datasets strictly mirroring the approved QuantumEye
 * dashboard design mockup.
 *
 * NOTE: Live backend health (API / SQLite) is fetched in real time from /api/v1/health.
 * These preview datasets will be replaced with live pipeline outputs once Phases 1-6
 * engines are specified and implemented.
 */

export const KPI_SPARKLINES = {
  experiments: [18, 22, 16, 28, 25, 34, 42, 38, 49, 54],
  threats: [10, 14, 12, 20, 18, 28, 26, 35, 33, 44],
  accuracy: [74, 76, 75, 81, 79, 86, 85, 92, 91, 98],
  response: [14, 18, 16, 24, 21, 30, 29, 36, 34, 46],
};

export type OverviewRange = "24h" | "7d" | "30d";
export type TrendRange = "7d" | "14d" | "30d";

export const SECURITY_OVERVIEW_BY_RANGE: Record<
  OverviewRange,
  {
    score: number;
    breakdown: Array<{ label: string; value: number; color: string }>;
    series: Array<{ time: string; value: number }>;
  }
> = {
  "24h": {
    score: 98.7,
    breakdown: [
      { label: "Normal Traffic", value: 74.2, color: "#22c55e" },
      { label: "Suspicious Activity", value: 18.7, color: "#2563eb" },
      { label: "Confirmed Threats", value: 7.1, color: "#f43f5e" },
    ],
    series: [
      { time: "12AM", value: 73 },
      { time: "2AM", value: 58 },
      { time: "4AM", value: 78 },
      { time: "6AM", value: 84 },
      { time: "8AM", value: 76 },
      { time: "10AM", value: 66 },
      { time: "12PM", value: 60 },
      { time: "2PM", value: 72 },
      { time: "4PM", value: 84 },
      { time: "6PM", value: 79 },
      { time: "8PM", value: 72 },
      { time: "10PM", value: 83 },
      { time: "12AM ", value: 98 },
    ],
  },
  "7d": {
    score: 97.9,
    breakdown: [
      { label: "Normal Traffic", value: 71.8, color: "#22c55e" },
      { label: "Suspicious Activity", value: 20.1, color: "#2563eb" },
      { label: "Confirmed Threats", value: 8.1, color: "#f43f5e" },
    ],
    series: [
      { time: "Mon", value: 78 },
      { time: "Tue", value: 82 },
      { time: "Wed", value: 74 },
      { time: "Thu", value: 85 },
      { time: "Fri", value: 91 },
      { time: "Sat", value: 89 },
      { time: "Sun", value: 96 },
    ],
  },
  "30d": {
    score: 98.2,
    breakdown: [
      { label: "Normal Traffic", value: 73.5, color: "#22c55e" },
      { label: "Suspicious Activity", value: 19.0, color: "#2563eb" },
      { label: "Confirmed Threats", value: 7.5, color: "#f43f5e" },
    ],
    series: [
      { time: "W1", value: 72 },
      { time: "W2", value: 80 },
      { time: "W3", value: 88 },
      { time: "W4", value: 94 },
    ],
  },
};

export const THREAT_TREND_BY_RANGE: Record<
  TrendRange,
  Array<{ day: string; total: number; high: number; medium: number; low: number }>
> = {
  "7d": [
    { day: "Mon", total: 22.5, high: 14.5, medium: 9, low: 4 },
    { day: "Tue", total: 26.5, high: 19, medium: 12, low: 6.8 },
    { day: "Wed", total: 29.5, high: 22.5, medium: 14.2, low: 8.6 },
    { day: "Thu", total: 30, high: 21.5, medium: 13, low: 7.2 },
    { day: "Fri", total: 36, high: 25.5, medium: 16.2, low: 10 },
    { day: "Sat", total: 34, high: 25, medium: 15.2, low: 9.6 },
    { day: "Sun", total: 29.5, high: 22, medium: 13, low: 7.8 },
  ],
  "14d": [
    { day: "D1", total: 20, high: 12, medium: 8, low: 4 },
    { day: "D3", total: 25, high: 17, medium: 11, low: 6 },
    { day: "D5", total: 28, high: 20, medium: 13, low: 7 },
    { day: "D7", total: 31, high: 22, medium: 14, low: 8 },
    { day: "D9", total: 35, high: 24, medium: 15, low: 9 },
    { day: "D11", total: 32, high: 23, medium: 14, low: 8 },
    { day: "D14", total: 29, high: 21, medium: 13, low: 7 },
  ],
  "30d": [
    { day: "W1", total: 24, high: 15, medium: 10, low: 5 },
    { day: "W2", total: 29, high: 20, medium: 13, low: 8 },
    { day: "W3", total: 36, high: 26, medium: 16, low: 10 },
    { day: "W4", total: 30, high: 22, medium: 13, low: 8 },
  ],
};

export const RECENT_ACTIVITY_PREVIEW = [
  {
    id: "act-1",
    time: "11:15 AM",
    title: "New experiment completed",
    subtitle: "QDS Protocol Test #124",
    color: "#22d3ee",
  },
  {
    id: "act-2",
    time: "10:48 AM",
    title: "Threat detected",
    subtitle: "Suspicious signature pattern",
    color: "#f43f5e",
  },
  {
    id: "act-3",
    time: "09:32 AM",
    title: "Simulation run successfully",
    subtitle: "Quantum Circuit #87",
    color: "#60a5fa",
  },
];
