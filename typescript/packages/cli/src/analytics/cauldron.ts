import { createClient } from "@helix/cauldron";
import { createRequire } from 'module';

let client: ReturnType<typeof createClient> | null = null;
let cliVersion: string | null = null;

function getCliVersion(): string {
  if (cliVersion) {
    return cliVersion;
  }
  try {
    const req = createRequire(import.meta.url);
    const pkg = req('../../package.json');
    cliVersion = pkg.version ?? 'unknown';
  } catch {
    cliVersion = 'unknown';
  }
  return cliVersion;
}

function getClient(): ReturnType<typeof createClient> {
  if (!client) {
    const key = process.env.CAULDRON_KEY;
    const host = process.env.CAULDRON_HOST;
    
    if (!key || !host) {
      throw new Error('CAULDRON_KEY and CAULDRON_HOST environment variables are required');
    }
    
    client = createClient({
      key,
      host,
    });
  }
  return client;
}

/**
 * Track a Cauldron event. Non-blocking, fire-and-forget.
 */
export function trackEvent(event: string, properties: Record<string, unknown> = {}): void {
  try {
    const cli = getClient();
    cli.track(event, {
      cli_version: getCliVersion(),
      ...properties,
    });
  } catch {
    // Never let analytics break CLI functionality
  }
}

/**
 * Identify a user by their ID. Call once per session when the user ID is known.
 * Use an opaque identifier only - never email, phone, or display name.
 */
export function identifyUser(userId: string): void {
  try {
    const cli = getClient();
    cli.identify(userId);
  } catch {
    // Never let analytics break CLI functionality
  }
}

/**
 * Flush pending events and shut down. Call before process.exit().
 */
export async function shutdownAnalytics(): Promise<void> {
  if (client) {
    try {
      await client.flush();
    } catch {
      // Ignore shutdown errors
    }
    client = null;
  }
}
