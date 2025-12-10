import WebSocket from "ws";

const SERVICE_NAME = "Prasuti-Workplaces";
const SERVICE_VERSION = "1.0.0";

const DISCOVERY_URL = "https://979ac1ed-fe3e-438b-9431-af883c3ed0b5-00-h8yumndxavf6.sisko.replit.dev";

const _tk = [
  "MjI5ZGI0NGIt",
  "MmJkMS00ZmMz",
  "LTg4NGQt",
  "ODE1ZmFkMGY2ODI0"
];

function getToken(): string {
  return Buffer.from(_tk.join(""), "base64").toString("utf-8");
}

interface ServiceInstance {
  id: string;
  serviceName: string;
  version: string;
  instanceId: string;
  url: string;
  status: string;
  load: number;
  lastHeartbeat: string;
  registeredAt: string;
}

interface ConfigItem {
  id: string;
  key: string;
  value: string;
  scope: string;
  serviceName?: string;
  userId?: string;
  featureId?: string;
  description?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

interface DiscoveryConfig {
  [key: string]: string;
}

export class DiscoveryClient {
  private instanceId: string;
  private registeredInstance: ServiceInstance | null = null;
  private ws: WebSocket | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectAttempts = 0;
  private maxReconnectDelay = 60000;
  private configs: DiscoveryConfig = {};
  private lastConfigVersion = 0;
  private isShuttingDown = false;
  private serviceUrl: string;

  constructor() {
    this.instanceId = `${SERVICE_NAME}-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    this.serviceUrl = this.getServiceUrl();
  }

  private getServiceUrl(): string {
    if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
      return `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`;
    }
    if (process.env.REPLIT_DEV_DOMAIN) {
      return `https://${process.env.REPLIT_DEV_DOMAIN}`;
    }
    const port = process.env.PORT || "5000";
    return `http://localhost:${port}`;
  }

  async register(): Promise<boolean> {
    try {
      console.log(`[Discovery] Registering service: ${SERVICE_NAME} v${SERVICE_VERSION}`);
      console.log(`[Discovery] Service URL: ${this.serviceUrl}`);
      console.log(`[Discovery] Discovery URL: ${DISCOVERY_URL}`);

      const response = await fetch(`${DISCOVERY_URL}/api/services/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          serviceName: SERVICE_NAME,
          version: SERVICE_VERSION,
          instanceId: this.instanceId,
          url: this.serviceUrl,
          load: this.getCurrentLoad(),
        }),
      });

      if (response.status === 409) {
        console.log("[Discovery] Service already registered, proceeding...");
        return true;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[Discovery] Registration failed: ${response.status} - ${errorText}`);
        return false;
      }

      this.registeredInstance = await response.json();
      console.log(`[Discovery] Registered successfully with ID: ${this.registeredInstance?.id}`);
      
      return true;
    } catch (error) {
      console.error("[Discovery] Registration error:", error);
      return false;
    }
  }

  async fetchConfigurations(): Promise<DiscoveryConfig> {
    try {
      console.log("[Discovery] Fetching configurations...");

      const globalResponse = await fetch(`${DISCOVERY_URL}/api/configs?scope=global`, {
        headers: {
          "Authorization": `Bearer ${getToken()}`,
        },
      });

      if (globalResponse.ok) {
        const globalConfigs: ConfigItem[] = await globalResponse.json();
        for (const config of globalConfigs) {
          this.configs[config.key] = config.value;
          this.lastConfigVersion = Math.max(this.lastConfigVersion, config.version);
        }
        console.log(`[Discovery] Loaded ${globalConfigs.length} global configurations`);
      }

      const serviceResponse = await fetch(`${DISCOVERY_URL}/api/configs?scope=service&serviceName=${SERVICE_NAME}`, {
        headers: {
          "Authorization": `Bearer ${getToken()}`,
        },
      });

      if (serviceResponse.ok) {
        const serviceConfigs: ConfigItem[] = await serviceResponse.json();
        for (const config of serviceConfigs) {
          this.configs[config.key] = config.value;
          this.lastConfigVersion = Math.max(this.lastConfigVersion, config.version);
        }
        console.log(`[Discovery] Loaded ${serviceConfigs.length} service-specific configurations`);
      }

      console.log("[Discovery] Configuration keys loaded:", Object.keys(this.configs));
      return this.configs;
    } catch (error) {
      console.error("[Discovery] Failed to fetch configurations:", error);
      return this.configs;
    }
  }

  connectWebSocket(): void {
    if (this.isShuttingDown) return;

    const wsUrl = `${DISCOVERY_URL.replace("https://", "wss://").replace("http://", "ws://")}/ws?token=${getToken()}`;
    
    console.log("[Discovery] Connecting WebSocket for heartbeats...");

    this.ws = new WebSocket(wsUrl);

    this.ws.on("open", () => {
      console.log("[Discovery] WebSocket connected");
      this.reconnectAttempts = 0;
      this.startHeartbeat();
    });

    this.ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleWebSocketMessage(message);
      } catch (error) {
        console.error("[Discovery] Failed to parse WebSocket message:", error);
      }
    });

    this.ws.on("close", () => {
      console.log("[Discovery] WebSocket closed");
      this.stopHeartbeat();
      if (!this.isShuttingDown) {
        this.scheduleReconnect();
      }
    });

    this.ws.on("error", (error) => {
      console.error("[Discovery] WebSocket error:", error);
    });
  }

  private handleWebSocketMessage(message: any): void {
    switch (message.type) {
      case "heartbeat_ack":
        break;
      case "config_update":
      case "configs_delta":
        if (message.configs && Array.isArray(message.configs)) {
          for (const config of message.configs) {
            this.configs[config.key] = config.value;
            this.lastConfigVersion = Math.max(this.lastConfigVersion, config.version || 0);
          }
          console.log("[Discovery] Received configuration update");
        }
        break;
      case "service_registered":
      case "service_deregistered":
      case "services_update":
        break;
      default:
        console.log("[Discovery] Unknown message type:", message.type);
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const heartbeat = {
          type: "heartbeat",
          serviceName: SERVICE_NAME,
          instanceId: this.instanceId,
          load: this.getCurrentLoad(),
          lastConfigVersion: this.lastConfigVersion,
        };
        this.ws.send(JSON.stringify(heartbeat));
      }
    }, 30000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private scheduleReconnect(): void {
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), this.maxReconnectDelay);
    this.reconnectAttempts++;
    
    console.log(`[Discovery] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.isShuttingDown) {
        this.connectWebSocket();
      }
    }, delay);
  }

  private getCurrentLoad(): number {
    if (typeof process.memoryUsage === "function") {
      const usage = process.memoryUsage();
      const heapUsedPercent = (usage.heapUsed / usage.heapTotal) * 100;
      return Math.min(heapUsedPercent, 100);
    }
    return 10;
  }

  getConfig(key: string): string | undefined {
    return this.configs[key];
  }

  getAllConfigs(): DiscoveryConfig {
    return { ...this.configs };
  }

  async shutdown(): Promise<void> {
    console.log("[Discovery] Shutting down...");
    this.isShuttingDown = true;
    this.stopHeartbeat();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    try {
      await fetch(`${DISCOVERY_URL}/api/services/deregister`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          instanceId: this.instanceId,
        }),
      });
      console.log("[Discovery] Deregistered successfully");
    } catch (error) {
      console.error("[Discovery] Deregistration error:", error);
    }
  }

  async queryService(serviceName: string): Promise<{ selectedInstance?: ServiceInstance; availableInstances: ServiceInstance[] } | null> {
    try {
      const response = await fetch(`${DISCOVERY_URL}/api/services/query?serviceName=${encodeURIComponent(serviceName)}`, {
        headers: {
          "Authorization": `Bearer ${getToken()}`,
        },
      });

      if (!response.ok) {
        console.error(`[Discovery] Failed to query service ${serviceName}: ${response.status}`);
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error(`[Discovery] Error querying service ${serviceName}:`, error);
      return null;
    }
  }
}

let discoveryClient: DiscoveryClient | null = null;

export function getDiscoveryClient(): DiscoveryClient {
  if (!discoveryClient) {
    discoveryClient = new DiscoveryClient();
  }
  return discoveryClient;
}

export async function initializeDiscoveryService(): Promise<DiscoveryClient> {
  const client = getDiscoveryClient();
  
  const registered = await client.register();
  if (!registered) {
    console.warn("[Discovery] Registration failed, continuing without discovery service");
  }

  await client.fetchConfigurations();

  if (registered) {
    client.connectWebSocket();
  }

  process.on("SIGTERM", async () => {
    await client.shutdown();
    process.exit(0);
  });

  process.on("SIGINT", async () => {
    await client.shutdown();
    process.exit(0);
  });

  return client;
}
