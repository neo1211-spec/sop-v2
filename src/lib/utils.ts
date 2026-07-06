import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(val: number, currency = '$'): string {
  if (Math.abs(val) >= 1000000) return `${currency}${(val / 1000000).toFixed(2)}M`;
  if (Math.abs(val) >= 1000) return `${currency}${(val / 1000).toFixed(1)}K`;
  return `${currency}${val.toFixed(2)}`;
}

export function formatPercent(val: number): string {
  return `${(val * 100).toFixed(2)}%`;
}

export function formatNumber(val: number): string {
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
  if (val >= 1000) return `${(val / 1000).toFixed(1)}K`;
  return val.toLocaleString();
}
