export function getEnv(key: string, fallback?: string): string | undefined {
  const value = process.env[key];
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  return value.trim();
}

export function requireEnv(key: string): string {
  const value = getEnv(key);
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export function getPort(key: string, fallback: number): number {
  const raw = getEnv(key);
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid port value for ${key}: "${raw}"`);
  }
  return parsed;
}

export function getBooleanEnv(key: string, fallback = false): boolean {
  const raw = getEnv(key);
  if (!raw) return fallback;
  return raw.toLowerCase() === 'true' || raw === '1';
}

export function getCsvEnv(key: string, fallback: string[] = []): string[] {
  const raw = getEnv(key);
  if (!raw) return fallback;
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
