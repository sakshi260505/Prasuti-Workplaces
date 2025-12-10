import { getDiscoveryClient } from "./discovery-client";

export interface AppConfig {
  DATABASE_URL?: string;
  OPENAI_API_KEY?: string;
  SESSION_SECRET?: string;
  REPLIT_DOMAINS?: string;
  ISSUER_URL?: string;
  [key: string]: string | undefined;
}

let appConfig: AppConfig = {};
let configInitialized = false;

export function initializeConfig(discoveryConfigs: Record<string, string>): void {
  appConfig = { ...discoveryConfigs };
  configInitialized = true;
  
  console.log("[Config] Application configuration initialized");
  console.log("[Config] Available keys:", Object.keys(appConfig).filter(k => appConfig[k]));
}

export function getConfig(key: string): string | undefined {
  if (!configInitialized) {
    console.warn(`[Config] Accessing config '${key}' before initialization, falling back to env`);
    return process.env[key];
  }
  
  const discoveryValue = appConfig[key];
  if (discoveryValue !== undefined) {
    return discoveryValue;
  }
  
  return process.env[key];
}

export function getAllConfig(): AppConfig {
  return { ...appConfig };
}

export function getDatabaseUrl(): string | undefined {
  return getConfig("DATABASE_URL");
}

export function getOpenAIApiKey(): string | undefined {
  return getConfig("OPENAI_API_KEY");
}

export function getSessionSecret(): string | undefined {
  return getConfig("SESSION_SECRET") || "prasuti-workplaces-session-secret";
}

export function getReplitDomains(): string | undefined {
  return getConfig("REPLIT_DOMAINS") || process.env.REPLIT_DOMAINS;
}

export function getIssuerUrl(): string | undefined {
  return getConfig("ISSUER_URL") || process.env.ISSUER_URL || "https://replit.com/oidc";
}

export function refreshConfigFromDiscovery(): void {
  const client = getDiscoveryClient();
  const configs = client.getAllConfigs();
  Object.assign(appConfig, configs);
}
