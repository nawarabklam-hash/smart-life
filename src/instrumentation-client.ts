/**
 * Runs in the browser before the app starts. zod tests whether it may build code from text (eval),
 * which our Content-Security-Policy does not allow (next.config.ts), so every page with a form
 * reported a breach in the console. `jitless` skips that test; the checks themselves are the same.
 * Set on the global zod reads, not through `z.config()`: importing zod here would load it on every page.
 */
declare global {
  var __zod_globalConfig: { jitless?: boolean } | undefined;
}

globalThis.__zod_globalConfig = { ...globalThis.__zod_globalConfig, jitless: true };

export {};
