import fs from 'fs';
import os from 'os';
import path from 'path';
import { AgqConfig, HudFormat, SignalMode } from './types.js';

export const DEFAULT_SIGNAL_MODE: SignalMode = 'smart';
export const DEFAULT_HUD_FORMAT: HudFormat = 'accordion';

/**
 * Returns the default path for the user configuration file (~/.gemini/config/agq-hud.json).
 */
export function getDefaultConfigPath(): string {
  return path.join(os.homedir(), '.gemini', 'config', 'agq-hud.json');
}

/**
 * Normalizes and validates a raw signal mode string.
 * Returns undefined if the value is missing or invalid.
 */
export function parseSignalMode(raw?: unknown): SignalMode | undefined {
  if (typeof raw !== 'string') return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'smart' || normalized === 'threshold') {
    return normalized;
  }
  return undefined;
}

/**
 * Normalizes and validates a raw HUD format string.
 * Returns undefined if the value is missing or invalid.
 */
export function parseHudFormat(raw?: unknown): HudFormat | undefined {
  if (typeof raw !== 'string') return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'accordion' || normalized === 'compact' || normalized === 'table') {
    return normalized;
  }
  return undefined;
}

/**
 * Reads and parses the JSON config file safely.
 * Returns an empty config object when the file does not exist or cannot be parsed.
 */
export function loadConfig(configPath: string = getDefaultConfigPath()): AgqConfig {
  try {
    if (!fs.existsSync(configPath)) {
      return {};
    }
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }

    const config: AgqConfig = {};
    const parsedMode = parseSignalMode(parsed.signalMode);
    if (parsedMode) {
      config.signalMode = parsedMode;
    }
    const parsedFormat = parseHudFormat(parsed.hudFormat);
    if (parsedFormat) {
      config.hudFormat = parsedFormat;
    }
    return config;
  } catch {
    return {};
  }
}

export interface ResolveSignalModeOptions {
  cliMode?: string;
  envMode?: string;
  configPath?: string;
}

/**
 * Resolves the effective signal mode using the precedence:
 * CLI flag (--signal) > environment variable (AGQ_SIGNAL_MODE) > config file > default ('smart').
 */
export function resolveSignalMode(options?: ResolveSignalModeOptions): SignalMode {
  const fromCli = parseSignalMode(options?.cliMode);
  if (fromCli) return fromCli;

  const envRaw = options?.envMode !== undefined ? options.envMode : process.env.AGQ_SIGNAL_MODE;
  const fromEnv = parseSignalMode(envRaw);
  if (fromEnv) return fromEnv;

  const config = loadConfig(options?.configPath);
  if (config.signalMode) return config.signalMode;

  return DEFAULT_SIGNAL_MODE;
}

export interface ResolveHudFormatOptions {
  cliFormat?: string;
  envFormat?: string;
  configPath?: string;
}

/**
 * Resolves the effective HUD format using the precedence:
 * CLI flag / parameter > environment variable (AGQ_HUD_FORMAT) > config file > default ('accordion').
 */
export function resolveHudFormat(options?: ResolveHudFormatOptions): HudFormat {
  const fromCli = parseHudFormat(options?.cliFormat);
  if (fromCli) return fromCli;

  const envRaw = options?.envFormat !== undefined ? options.envFormat : process.env.AGQ_HUD_FORMAT;
  const fromEnv = parseHudFormat(envRaw);
  if (fromEnv) return fromEnv;

  const config = loadConfig(options?.configPath);
  if (config.hudFormat) return config.hudFormat;

  return DEFAULT_HUD_FORMAT;
}
