import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** True when the app can talk to Postgres. */
export const hasEnvVars = Boolean(process.env.DATABASE_URL);
