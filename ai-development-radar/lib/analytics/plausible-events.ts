declare global {
  interface Window {
    plausible?: ((
      event: string,
      options?: {
        callback?: () => void;
        props?: Record<string, string | number | boolean>;
      },
    ) => void) & {
      q?: unknown[];
    };
  }
}

export function trackPlausibleEvent(
  name: string,
  props?: Record<string, string | number | boolean>,
): void {
  if (typeof window === "undefined") return;
  try {
    window.plausible?.(name, props ? { props } : undefined);
  } catch {
    /* analytics optional */
  }
}
