#!/usr/bin/env node
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  buildHookOutput: () => buildHookOutput
});
module.exports = __toCommonJS(index_exports);

// src/client.ts
var import_http = __toESM(require("http"));
function fetchUserStatus(conn, timeoutMs = 3e3) {
  return new Promise((resolve, reject) => {
    let host;
    let port = 80;
    if (conn.address.includes(":")) {
      const parts = conn.address.split(":");
      host = parts[0] || "localhost";
      port = Number(parts[1]) || 80;
    } else {
      host = conn.address || "localhost";
    }
    const postData = "{}";
    const req = import_http.default.request(
      {
        hostname: host,
        port,
        path: "/exa.language_server_pb.LanguageServerService/GetUserStatus",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-codeium-csrf-token": conn.csrfToken,
          "Content-Length": Buffer.byteLength(postData)
        },
        timeout: timeoutMs
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              const data = JSON.parse(body);
              resolve(data);
            } catch (err) {
              reject(new Error(`Failed to parse response JSON: ${err.message}`));
            }
          } else {
            reject(new Error(`RPC returned status code ${res.statusCode}: ${body.slice(0, 100)}`));
          }
        });
      }
    );
    req.on("error", (err) => reject(err));
    req.on("timeout", () => {
      req.destroy();
      reject(new Error(`Request timed out after ${timeoutMs}ms`));
    });
    req.write(postData);
    req.end();
  });
}
function fetchUserQuotaSummary(conn, timeoutMs = 3e3) {
  return new Promise((resolve) => {
    let host;
    let port = 80;
    if (conn.address.includes(":")) {
      const parts = conn.address.split(":");
      host = parts[0] || "localhost";
      port = Number(parts[1]) || 80;
    } else {
      host = conn.address || "localhost";
    }
    const postData = JSON.stringify({
      metadata: {
        ideName: "antigravity",
        extensionName: "antigravity",
        locale: "en"
      }
    });
    const req = import_http.default.request(
      {
        hostname: host,
        port,
        path: "/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Connect-Protocol-Version": "1",
          "x-codeium-csrf-token": conn.csrfToken,
          "Content-Length": Buffer.byteLength(postData)
        },
        timeout: timeoutMs
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              const data = JSON.parse(body);
              resolve(data);
            } catch {
              resolve(void 0);
            }
          } else {
            resolve(void 0);
          }
        });
      }
    );
    req.on("error", () => resolve(void 0));
    req.on("timeout", () => {
      req.destroy();
      resolve(void 0);
    });
    req.write(postData);
    req.end();
  });
}
async function fetchFullQuota(conn, timeoutMs = 3e3) {
  const [statusResult, summaryResult] = await Promise.allSettled([
    fetchUserStatus(conn, timeoutMs),
    fetchUserQuotaSummary(conn, timeoutMs)
  ]);
  if (statusResult.status === "rejected") {
    throw statusResult.reason;
  }
  const statusData = statusResult.value;
  const quotaSummaryData = summaryResult.status === "fulfilled" ? summaryResult.value : void 0;
  return { statusData, quotaSummaryData };
}
function parseModelFamily(label) {
  const match = label.match(/^(.*?)(?:\s*\((Low|Medium|High)\))?$/i);
  if (match) {
    return {
      family: match[1].trim(),
      variant: match[2] || ""
    };
  }
  return { family: label, variant: "" };
}
function parseServerQuotaGroups(quotaSummary, now = /* @__PURE__ */ new Date()) {
  const rawGroups = quotaSummary?.response?.groups || [];
  const result = [];
  for (const g of rawGroups) {
    const displayName = g.displayName || "Unknown Group";
    const buckets = [];
    let limit5h;
    let limitWeekly;
    for (const b of g.buckets || []) {
      const bucketId = b.bucketId || "unknown";
      const bDisplayName = b.displayName || bucketId;
      const window = (b.window || "").toLowerCase();
      const fraction = b.remainingFraction ?? 1;
      const remainingPercentage = Math.round(fraction * 1e3) / 10;
      let resetDate;
      let timeUntilResetMs;
      if (b.resetTime) {
        resetDate = new Date(b.resetTime);
        timeUntilResetMs = Math.max(0, resetDate.getTime() - now.getTime());
      }
      const bucketInfo = {
        bucketId,
        displayName: bDisplayName,
        description: b.description,
        window: window === "weekly" ? "weekly" : window === "5h" ? "5h" : window,
        remainingFraction: fraction,
        remainingPercentage,
        resetTime: b.resetTime,
        resetDate,
        timeUntilResetMs
      };
      buckets.push(bucketInfo);
      if (window === "5h" || bucketId.includes("5h")) {
        limit5h = bucketInfo;
      } else if (window === "weekly" || window === "1w" || bucketId.includes("weekly") || bucketId.includes("1w")) {
        limitWeekly = bucketInfo;
      }
    }
    result.push({
      displayName,
      buckets,
      limit5h,
      limitWeekly
    });
  }
  return result;
}
function findServerGroupForFamily(family, groups) {
  const f = family.toLowerCase().trim();
  if (f.includes("argon")) {
    return groups.find((g) => g.displayName.toLowerCase().includes("argon"));
  }
  if (f.includes("gemini")) {
    return groups.find(
      (g) => g.displayName.toLowerCase().includes("gemini") && !g.displayName.toLowerCase().includes("argon")
    );
  }
  if (f.includes("claude") || f.includes("gpt")) {
    return groups.find(
      (g) => g.displayName.toLowerCase().includes("claude") || g.displayName.toLowerCase().includes("gpt")
    );
  }
  return groups.find((g) => {
    const d = g.displayName.toLowerCase();
    return d.includes(f) || f.includes(d);
  });
}
function parseQuotaSummary(data, quotaSummaryData) {
  const userStatus = data.userStatus;
  const userTierName = userStatus?.userTier?.name || userStatus?.planStatus?.planInfo?.planName || "Standard";
  const planName = userStatus?.planStatus?.planInfo?.planName;
  const userEmail = userStatus?.email;
  const rawConfigs = userStatus?.cascadeModelConfigData?.clientModelConfigs || [];
  const now = /* @__PURE__ */ new Date();
  const parsedServerGroups = parseServerQuotaGroups(quotaSummaryData, now);
  const allModels = rawConfigs.filter((c) => c.quotaInfo !== void 0).map((c) => {
    const { family, variant } = parseModelFamily(c.label);
    const remainingFraction = c.quotaInfo.remainingFraction;
    const remainingPercentage = Math.round(remainingFraction * 1e3) / 10;
    let resetDate;
    let timeUntilResetMs;
    if (c.quotaInfo.resetTime) {
      resetDate = new Date(c.quotaInfo.resetTime);
      timeUntilResetMs = Math.max(0, resetDate.getTime() - now.getTime());
    }
    const serverGroup = findServerGroupForFamily(family, parsedServerGroups);
    return {
      label: c.label,
      modelId: c.modelId,
      family,
      tierVariant: variant,
      remainingPercentage,
      resetTime: c.quotaInfo.resetTime,
      resetDate,
      timeUntilResetMs,
      limit5h: serverGroup?.limit5h,
      limitWeekly: serverGroup?.limitWeekly
    };
  });
  const groupMap = /* @__PURE__ */ new Map();
  for (const m of allModels) {
    if (!groupMap.has(m.family)) {
      groupMap.set(m.family, []);
    }
    groupMap.get(m.family).push(m);
  }
  const groups = [];
  for (const [family, models] of groupMap.entries()) {
    const rep = models[0];
    const serverGroup = findServerGroupForFamily(family, parsedServerGroups);
    const primaryPercentage = serverGroup?.limit5h?.remainingPercentage ?? rep.remainingPercentage;
    const primaryResetTime = serverGroup?.limit5h?.resetTime ?? rep.resetTime;
    const primaryResetMs = serverGroup?.limit5h?.timeUntilResetMs ?? rep.timeUntilResetMs;
    groups.push({
      family,
      remainingPercentage: primaryPercentage,
      resetTime: primaryResetTime,
      timeUntilResetMs: primaryResetMs,
      models,
      limit5h: serverGroup?.limit5h,
      limitWeekly: serverGroup?.limitWeekly,
      buckets: serverGroup?.buckets || []
    });
  }
  return {
    userTierName,
    planName,
    userEmail,
    groups,
    allModels
  };
}

// src/config.ts
var import_fs = __toESM(require("fs"));
var import_os = __toESM(require("os"));
var import_path = __toESM(require("path"));
var DEFAULT_SIGNAL_MODE = "smart";
var DEFAULT_HUD_FORMAT = "accordion";
function getDefaultConfigPath() {
  return import_path.default.join(import_os.default.homedir(), ".gemini", "config", "agq-hud.json");
}
function parseSignalMode(raw) {
  if (typeof raw !== "string") return void 0;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "smart" || normalized === "threshold") {
    return normalized;
  }
  return void 0;
}
function parseHudFormat(raw) {
  if (typeof raw !== "string") return void 0;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "accordion" || normalized === "compact" || normalized === "table") {
    return normalized;
  }
  return void 0;
}
function loadConfig(configPath = getDefaultConfigPath()) {
  try {
    if (!import_fs.default.existsSync(configPath)) {
      return {};
    }
    const raw = import_fs.default.readFileSync(configPath, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const config = {};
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
function resolveSignalMode(options) {
  const fromCli = parseSignalMode(options?.cliMode);
  if (fromCli) return fromCli;
  const envRaw = options?.envMode !== void 0 ? options.envMode : process.env.AGQ_SIGNAL_MODE;
  const fromEnv = parseSignalMode(envRaw);
  if (fromEnv) return fromEnv;
  const config = loadConfig(options?.configPath);
  if (config.signalMode) return config.signalMode;
  return DEFAULT_SIGNAL_MODE;
}
function resolveHudFormat(options) {
  const fromCli = parseHudFormat(options?.cliFormat);
  if (fromCli) return fromCli;
  const envRaw = options?.envFormat !== void 0 ? options.envFormat : process.env.AGQ_HUD_FORMAT;
  const fromEnv = parseHudFormat(envRaw);
  if (fromEnv) return fromEnv;
  const config = loadConfig(options?.configPath);
  if (config.hudFormat) return config.hudFormat;
  return DEFAULT_HUD_FORMAT;
}

// src/detector.ts
var import_child_process = require("child_process");
var import_fs2 = __toESM(require("fs"));
var import_http2 = __toESM(require("http"));
var import_os2 = __toESM(require("os"));
var import_path2 = __toESM(require("path"));
function probePort(port, csrfToken, timeoutMs = 400) {
  return new Promise((resolve) => {
    const req = import_http2.default.request(
      {
        hostname: "127.0.0.1",
        port,
        path: "/healthz",
        method: "GET",
        timeout: timeoutMs
      },
      (res) => {
        if (res.statusCode === 200) {
          resolve(true);
        } else {
          probeRpc(port, csrfToken, timeoutMs).then(resolve);
        }
      }
    );
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
    req.end();
  });
}
function probeRpc(port, csrfToken, timeoutMs = 400) {
  return new Promise((resolve) => {
    const postData = "{}";
    const req = import_http2.default.request(
      {
        hostname: "127.0.0.1",
        port,
        path: "/exa.language_server_pb.LanguageServerService/GetUserStatus",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-codeium-csrf-token": csrfToken,
          "Content-Length": Buffer.byteLength(postData)
        },
        timeout: timeoutMs
      },
      (res) => {
        resolve(res.statusCode === 200);
      }
    );
    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
    req.write(postData);
    req.end();
  });
}
function findWindowsProcesses() {
  const results = [];
  try {
    const psCmd = `powershell -NoProfile -NonInteractive -Command "Get-CimInstance Win32_Process -Filter \\"name like '%language_server%' or name like '%agy%'\\" | Select-Object ProcessId, CommandLine | ConvertTo-Json"`;
    const output = (0, import_child_process.execSync)(psCmd, { encoding: "utf8", timeout: 3e3, stdio: ["ignore", "pipe", "ignore"] });
    if (!output.trim()) return results;
    const parsed = JSON.parse(output);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of items) {
      if (!item || !item.ProcessId || !item.CommandLine) continue;
      const pid = Number(item.ProcessId);
      const commandLine = String(item.CommandLine);
      const tokenMatch = commandLine.match(/--csrf_token\s+([a-f0-9-]+)/i);
      results.push({
        pid,
        commandLine,
        csrfToken: tokenMatch ? tokenMatch[1] : void 0
      });
    }
  } catch {
    try {
      const wmicOutput = (0, import_child_process.execSync)(`wmic process where "name like '%language_server%'" get ProcessId,CommandLine /format:csv`, {
        encoding: "utf8",
        timeout: 3e3,
        stdio: ["ignore", "pipe", "ignore"]
      });
      const lines = wmicOutput.split(/\r?\n/).filter(Boolean);
      for (const line of lines) {
        const match = line.match(/.*?,(.*?),(\d+)$/);
        if (match) {
          const commandLine = match[1];
          const pid = Number(match[2]);
          const tokenMatch = commandLine.match(/--csrf_token\s+([a-f0-9-]+)/i);
          results.push({
            pid,
            commandLine,
            csrfToken: tokenMatch ? tokenMatch[1] : void 0
          });
        }
      }
    } catch {
    }
  }
  return results;
}
function findWindowsListeningPorts(pid) {
  const ports = [];
  try {
    const netstatOut = (0, import_child_process.execSync)(`netstat -ano | findstr "${pid}"`, {
      encoding: "utf8",
      timeout: 2e3,
      stdio: ["ignore", "pipe", "ignore"]
    });
    const lines = netstatOut.split(/\r?\n/);
    for (const line of lines) {
      if (line.includes("LISTENING") || line.includes("LISTENER")) {
        const portMatch = line.match(/(?:127\.0\.0\.1|0\.0\.0\.0|\[::\]):(\d+)\s+/);
        if (portMatch) {
          const p = Number(portMatch[1]);
          if (!ports.includes(p)) {
            ports.push(p);
          }
        }
      }
    }
  } catch {
  }
  return ports;
}
function findUnixProcesses() {
  const results = [];
  try {
    const psOut = (0, import_child_process.execSync)("ps -eo pid,command", {
      encoding: "utf8",
      timeout: 3e3,
      stdio: ["ignore", "pipe", "ignore"]
    });
    const lines = psOut.split(/\n/);
    for (const line of lines) {
      if ((line.includes("language_server") || /\bagy\b/.test(line)) && !line.includes("grep")) {
        const match = line.trim().match(/^(\d+)\s+(.+)$/);
        if (match) {
          const pid = Number(match[1]);
          const commandLine = match[2];
          const tokenMatch = commandLine.match(/--csrf_token\s+([a-f0-9-]+)/i);
          results.push({
            pid,
            commandLine,
            csrfToken: tokenMatch ? tokenMatch[1] : void 0
          });
        }
      }
    }
  } catch {
  }
  return results;
}
function findUnixListeningPorts(pid) {
  const ports = [];
  try {
    const lsofOut = (0, import_child_process.execSync)(`lsof -a -iTCP -sTCP:LISTEN -n -P -p ${pid} 2>/dev/null`, {
      encoding: "utf8",
      timeout: 2e3,
      stdio: ["ignore", "pipe", "ignore"]
    });
    const lines = lsofOut.split(/\n/);
    for (const line of lines) {
      const match = line.match(/:(\d+)\s+\(LISTEN\)/i);
      if (match) {
        const p = Number(match[1]);
        if (!ports.includes(p)) {
          ports.push(p);
        }
      }
    }
  } catch {
    try {
      const ssOut = (0, import_child_process.execSync)(`ss -tlnp 2>/dev/null | grep "${pid}"`, {
        encoding: "utf8",
        timeout: 2e3,
        stdio: ["ignore", "pipe", "ignore"]
      });
      const lines = ssOut.split(/\n/);
      for (const line of lines) {
        const match = line.match(/:(\d+)\s+/);
        if (match) {
          const p = Number(match[1]);
          if (!ports.includes(p)) {
            ports.push(p);
          }
        }
      }
    } catch {
    }
  }
  return ports;
}
function getDefaultDaemonDir() {
  const appDataDir = process.env.ANTIGRAVITY_APP_DATA_DIR || import_path2.default.join(import_os2.default.homedir(), ".gemini", "antigravity");
  return import_path2.default.join(appDataDir, "daemon");
}
function parseHubJsonFile(filePath, pid, options = {}) {
  try {
    const raw = import_fs2.default.readFileSync(filePath, "utf8");
    const data = JSON.parse(raw);
    if (!data || typeof data.csrfToken !== "string" || !data.csrfToken) {
      return null;
    }
    if (options.requirePid) {
      if (data.pid !== pid) return null;
    } else if (data.pid !== void 0 && data.pid !== pid) {
      return null;
    }
    const ports = [];
    for (const candidate of [data.httpPort, options.extraPort]) {
      if (typeof candidate === "number" && Number.isInteger(candidate) && candidate > 0 && candidate <= 65535 && !ports.includes(candidate)) {
        ports.push(candidate);
      }
    }
    return { csrfToken: data.csrfToken, ports };
  } catch {
    return null;
  }
}
function readHubDaemonInfo(pid, commandLine, daemonDir = getDefaultDaemonDir()) {
  const hubPortMatch = commandLine.match(/--hub-port[=\s]+(\d+)/i);
  if (hubPortMatch) {
    const hubPort = Number(hubPortMatch[1]);
    const info = parseHubJsonFile(import_path2.default.join(daemonDir, `hub_${hubPort}.json`), pid, { extraPort: hubPort });
    if (info) return info;
  }
  try {
    const files = import_fs2.default.readdirSync(daemonDir);
    for (const file of files) {
      if (!file.startsWith("hub_") || !file.endsWith(".json")) continue;
      const filePath = import_path2.default.join(daemonDir, file);
      const info = parseHubJsonFile(filePath, pid, { requirePid: true });
      if (info) return info;
    }
  } catch {
  }
  return null;
}
async function detectConnection() {
  const envAddress = process.env.ANTIGRAVITY_LS_ADDRESS;
  const envToken = process.env.ANTIGRAVITY_CSRF_TOKEN;
  if (envAddress && envToken) {
    return {
      address: envAddress,
      csrfToken: envToken,
      source: "env"
    };
  }
  const isWin = process.platform === "win32";
  const procs = isWin ? findWindowsProcesses() : findUnixProcesses();
  for (const proc of procs) {
    let csrfToken = proc.csrfToken;
    const candidatePorts = [];
    if (!csrfToken) {
      const hubInfo = readHubDaemonInfo(proc.pid, proc.commandLine);
      if (!hubInfo) continue;
      csrfToken = hubInfo.csrfToken;
      candidatePorts.push(...hubInfo.ports);
    }
    const listeningPorts = isWin ? findWindowsListeningPorts(proc.pid) : findUnixListeningPorts(proc.pid);
    for (const p of listeningPorts) {
      if (!candidatePorts.includes(p)) {
        candidatePorts.push(p);
      }
    }
    for (const port of candidatePorts) {
      const ok = await probePort(port, csrfToken);
      if (ok) {
        return {
          address: `localhost:${port}`,
          csrfToken,
          source: "process"
        };
      }
    }
  }
  return null;
}

// src/formatter.ts
var WEEKLY_WINDOW_MS = 7 * 24 * 60 * 60 * 1e3;
var SMART_WARMUP_W0 = 15;
var SMART_GREEN_HOLD_RATIO = 0.9;
var SMART_YELLOW_HOLD_RATIO = 0.6;
var THRESHOLD_GREEN_PCT = 60;
var THRESHOLD_YELLOW_PCT = 25;
var PCT_DISPLAY_WIDTH = 6;
function formatPercentage(percentage) {
  return `${percentage.toFixed(1)}%`.padStart(PCT_DISPLAY_WIDTH);
}
function formatTimeRemaining(ms) {
  if (ms === void 0 || isNaN(ms)) return "Unknown";
  if (ms <= 0) return "Reset now";
  const totalMinutes = Math.floor(ms / (1e3 * 60));
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;
  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m`;
  }
  return "< 1m";
}
function makeProgressBar(percentage, width = 10) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const filledCount = Math.round(clamped / 100 * width);
  const emptyCount = width - filledCount;
  return "\u2588".repeat(filledCount) + "\u2591".repeat(emptyCount);
}
function getThresholdBadge(percentage) {
  if (percentage <= 0) {
    return { emoji: "\u{1F534}", text: "Empty", colorCode: "\x1B[31m" };
  }
  if (percentage < THRESHOLD_YELLOW_PCT) {
    return { emoji: "\u{1F534}", text: "Low", colorCode: "\x1B[31m" };
  }
  if (percentage < THRESHOLD_GREEN_PCT) {
    return { emoji: "\u{1F7E1}", text: "Fair", colorCode: "\x1B[33m" };
  }
  return { emoji: "\u{1F7E2}", text: "Good", colorCode: "\x1B[32m" };
}
function calculateWeeklyHoldRatio(remainingPercentage, timeUntilResetMs) {
  const remaining = Math.max(0, Math.min(100, remainingPercentage));
  if (remaining <= 0) {
    return 0;
  }
  const remainingTimePct = Math.max(0, Math.min(100, timeUntilResetMs / WEEKLY_WINDOW_MS * 100));
  if (remainingTimePct <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  const elapsedPct = 100 - remainingTimePct;
  const usedPct = 100 - remaining;
  const smoothedPace = (usedPct + SMART_WARMUP_W0) / (elapsedPct + SMART_WARMUP_W0);
  return remaining / smoothedPace / remainingTimePct;
}
function getSmartWeeklyBadge(percentage, timeUntilResetMs) {
  if (percentage <= 0) {
    return { emoji: "\u{1F534}", text: "Empty", colorCode: "\x1B[31m" };
  }
  if (timeUntilResetMs === void 0 || Number.isNaN(timeUntilResetMs)) {
    return getThresholdBadge(percentage);
  }
  const holdRatio = calculateWeeklyHoldRatio(percentage, timeUntilResetMs);
  if (holdRatio >= SMART_GREEN_HOLD_RATIO) {
    return { emoji: "\u{1F7E2}", text: "Good", colorCode: "\x1B[32m" };
  }
  if (holdRatio >= SMART_YELLOW_HOLD_RATIO) {
    return { emoji: "\u{1F7E1}", text: "Fair", colorCode: "\x1B[33m" };
  }
  return { emoji: "\u{1F534}", text: "Low", colorCode: "\x1B[31m" };
}
function getStatusBadge(percentage, options) {
  const mode = options?.signalMode ?? "smart";
  const win = (options?.window || "").toLowerCase();
  const isWeekly = win === "weekly" || win === "1w";
  if (mode === "smart" && isWeekly) {
    return getSmartWeeklyBadge(percentage, options?.timeUntilResetMs);
  }
  return getThresholdBadge(percentage);
}
function getBucketBadge(bucket, signalMode, fallbackWindow) {
  return getStatusBadge(bucket.remainingPercentage, {
    signalMode,
    window: bucket.window || fallbackWindow,
    timeUntilResetMs: bucket.timeUntilResetMs
  });
}
function findMatchingGroup(groups, currentModelName) {
  if (!currentModelName) return void 0;
  const raw = currentModelName.trim().toLowerCase();
  if (!raw || raw === "inherit") return void 0;
  const normalize = (s) => s.toLowerCase().replace(/[-_.]/g, " ").replace(/\s+/g, " ").trim();
  const normalizedRaw = normalize(raw);
  for (const group of groups) {
    for (const m of group.models) {
      const normLabel = normalize(m.label);
      const normId = normalize(m.modelId);
      if (normLabel === normalizedRaw || normId === normalizedRaw || normLabel.includes(normalizedRaw) || normalizedRaw.includes(normLabel) || normId.includes(normalizedRaw) || normalizedRaw.includes(normId)) {
        return group;
      }
    }
  }
  for (const group of groups) {
    const normFamily = normalize(group.family);
    if (normFamily === normalizedRaw || normFamily.includes(normalizedRaw) || normalizedRaw.includes(normFamily)) {
      return group;
    }
  }
  const tokens = normalizedRaw.split(" ").filter((t) => t.length > 2);
  for (const group of groups) {
    const normFamily = normalize(group.family);
    if (tokens.some((token) => normFamily.includes(token))) {
      return group;
    }
  }
  return void 0;
}
function formatCompactHookMarkdown(group, userTierName, signalMode = "smart") {
  const tier = userTierName ? ` &nbsp;\xB7&nbsp; \`${userTierName}\`` : "";
  if (group.limit5h && group.limitWeekly) {
    const badge5h = getBucketBadge(group.limit5h, signalMode, "5h");
    const badgeW = getBucketBadge(group.limitWeekly, signalMode, "weekly");
    const reset5h = formatTimeRemaining(group.limit5h.timeUntilResetMs);
    const resetW = formatTimeRemaining(group.limitWeekly.timeUntilResetMs);
    return `> \u{1F4CA} **${group.family}** &nbsp;\xB7&nbsp; 5h: \`${group.limit5h.remainingPercentage.toFixed(1)}%\` ${badge5h.emoji} (${reset5h}) &nbsp;\xB7&nbsp; 1w: \`${group.limitWeekly.remainingPercentage.toFixed(1)}%\` ${badgeW.emoji} (${resetW})${tier}`;
  }
  if (group.limitWeekly && !group.limit5h) {
    const badgeW = getBucketBadge(group.limitWeekly, signalMode, "weekly");
    const bar2 = makeProgressBar(group.limitWeekly.remainingPercentage, 10);
    const resetW = formatTimeRemaining(group.limitWeekly.timeUntilResetMs);
    return `> \u{1F4CA} **${group.family}** &nbsp;\xB7&nbsp; 1w: \`${group.limitWeekly.remainingPercentage.toFixed(1)}%\` ${badgeW.emoji} \`${bar2}\` &nbsp;\xB7&nbsp; Reset: **${resetW}**${tier}`;
  }
  const badge = getStatusBadge(group.remainingPercentage, { signalMode });
  const bar = makeProgressBar(group.remainingPercentage, 10);
  const resetStr = formatTimeRemaining(group.timeUntilResetMs);
  const pctDisplay = `\`${group.remainingPercentage.toFixed(1)}%\``;
  return `> \u{1F4CA} **${group.family}** &nbsp;\xB7&nbsp; ${pctDisplay} ${badge.emoji} \`${bar}\` &nbsp;\xB7&nbsp; Reset: **${resetStr}**${tier}`;
}
function formatAccordionHookMarkdown(group, userTierName, signalMode = "smart") {
  const tierLine = userTierName ? `  
> *Tier: ${userTierName}*` : "";
  if (group.limit5h && group.limitWeekly) {
    const badge5h = getBucketBadge(group.limit5h, signalMode, "5h");
    const badgeW = getBucketBadge(group.limitWeekly, signalMode, "weekly");
    const bar5h = makeProgressBar(group.limit5h.remainingPercentage, 10);
    const barW = makeProgressBar(group.limitWeekly.remainingPercentage, 10);
    const reset5h = formatTimeRemaining(group.limit5h.timeUntilResetMs);
    const resetW = formatTimeRemaining(group.limitWeekly.timeUntilResetMs);
    return `<details>
<summary>\u{1F4CA} <b>${group.family}</b> &nbsp;\xB7&nbsp; 5h ${badge5h.emoji} &nbsp;\xB7&nbsp; 1w ${badgeW.emoji}</summary>

> **5h**: \`${formatPercentage(group.limit5h.remainingPercentage)}\` ${badge5h.emoji} \`${bar5h}\` (Reset: ${reset5h})  
> **1w**: \`${formatPercentage(group.limitWeekly.remainingPercentage)}\` ${badgeW.emoji} \`${barW}\` (Reset: ${resetW})${tierLine}

</details>`;
  }
  if (group.limitWeekly && !group.limit5h) {
    const badgeW = getBucketBadge(group.limitWeekly, signalMode, "weekly");
    const barW = makeProgressBar(group.limitWeekly.remainingPercentage, 10);
    const resetW = formatTimeRemaining(group.limitWeekly.timeUntilResetMs);
    return `<details>
<summary>\u{1F4CA} <b>${group.family}</b> &nbsp;\xB7&nbsp; 1w ${badgeW.emoji}</summary>

> **1w**: \`${formatPercentage(group.limitWeekly.remainingPercentage)}\` ${badgeW.emoji} \`${barW}\` (Reset: ${resetW})${tierLine}

</details>`;
  }
  const badge = getStatusBadge(group.remainingPercentage, { signalMode });
  const bar = makeProgressBar(group.remainingPercentage, 10);
  const resetStr = formatTimeRemaining(group.timeUntilResetMs);
  return `<details>
<summary>\u{1F4CA} <b>${group.family}</b> &nbsp;\xB7&nbsp; ${badge.emoji}</summary>

> **Remaining**: \`${formatPercentage(group.remainingPercentage)}\` ${badge.emoji} \`${bar}\` (Reset: ${resetStr})${tierLine}

</details>`;
}
function formatHookTitle(summary, currentModelName, options) {
  const forceAll = options?.forceAll ?? process.env.AGQ_SHOW_ALL === "1";
  const signalMode = options?.signalMode ?? "smart";
  const matchedGroup = !forceAll ? findMatchingGroup(summary.groups, currentModelName) : void 0;
  if (matchedGroup) {
    if (matchedGroup.limit5h && matchedGroup.limitWeekly) {
      const b5h = getBucketBadge(matchedGroup.limit5h, signalMode, "5h").emoji;
      const bW = getBucketBadge(matchedGroup.limitWeekly, signalMode, "weekly").emoji;
      return `\u26A1 Quota: ${matchedGroup.family} \xB7 5h: ${matchedGroup.limit5h.remainingPercentage.toFixed(1)}% ${b5h} \xB7 1w: ${matchedGroup.limitWeekly.remainingPercentage.toFixed(1)}% ${bW}`;
    }
    if (matchedGroup.limitWeekly && !matchedGroup.limit5h) {
      const bW = getBucketBadge(matchedGroup.limitWeekly, signalMode, "weekly").emoji;
      return `\u26A1 Quota: ${matchedGroup.family} \xB7 1w: ${matchedGroup.limitWeekly.remainingPercentage.toFixed(1)}% ${bW}`;
    }
    const b = getStatusBadge(matchedGroup.remainingPercentage, { signalMode }).emoji;
    return `\u26A1 Quota: ${matchedGroup.family} \xB7 ${matchedGroup.remainingPercentage.toFixed(1)}% ${b}`;
  }
  const tier = summary.userTierName ? ` (${summary.userTierName})` : "";
  return `\u26A1 Model Quota HUD${tier}`;
}
function formatHookMarkdown(summary, currentModelName, options) {
  const forceAll = options?.forceAll ?? process.env.AGQ_SHOW_ALL === "1";
  const hudFormat = resolveHudFormat({ cliFormat: options?.format });
  const signalMode = options?.signalMode ?? "smart";
  const matchedGroup = !forceAll ? findMatchingGroup(summary.groups, currentModelName) : void 0;
  if (matchedGroup && hudFormat !== "table") {
    if (hudFormat === "compact") {
      return formatCompactHookMarkdown(matchedGroup, summary.userTierName, signalMode);
    }
    return formatAccordionHookMarkdown(matchedGroup, summary.userTierName, signalMode);
  }
  const targetGroups = matchedGroup ? [matchedGroup] : summary.groups;
  const tier = summary.userTierName || "Standard";
  const hasMultiWindow = targetGroups.some((g) => g.limit5h !== void 0 || g.limitWeekly !== void 0);
  const lines = [];
  lines.push(`> \u{1F4CA} **AI Model Quota** &nbsp;\xB7&nbsp; \`${tier}\``);
  lines.push(`> `);
  if (hasMultiWindow) {
    lines.push(`> | Model | 5h Limit | 1w Limit | Reset (5h) | Reset (1w) |`);
    lines.push(`> | :--- | :--- | :--- | :--- | :--- |`);
    for (const group of targetGroups) {
      const isCurrent = matchedGroup ? true : currentModelName && (group.models.some((m) => currentModelName.toLowerCase().includes(m.family.toLowerCase())) || currentModelName.toLowerCase().includes(group.family.toLowerCase()));
      const nameDisplay = isCurrent && targetGroups.length > 1 ? `**${group.family}** \u{1F3AF}` : `**${group.family}**`;
      const p5h = group.limit5h ? `\`${formatPercentage(group.limit5h.remainingPercentage)}\` ${getBucketBadge(group.limit5h, signalMode, "5h").emoji}` : "-";
      const pW = group.limitWeekly ? `\`${formatPercentage(group.limitWeekly.remainingPercentage)}\` ${getBucketBadge(group.limitWeekly, signalMode, "weekly").emoji}` : "-";
      const reset5h = group.limit5h ? formatTimeRemaining(group.limit5h.timeUntilResetMs) : "-";
      const resetW = group.limitWeekly ? formatTimeRemaining(group.limitWeekly.timeUntilResetMs) : "-";
      lines.push(`> | ${nameDisplay} | ${p5h} | ${pW} | ${reset5h} | ${resetW} |`);
    }
  } else {
    lines.push(`> | Model | Remaining | Bar | Reset In |`);
    lines.push(`> | :--- | :--- | :--- | :--- |`);
    for (const group of targetGroups) {
      const isCurrent = matchedGroup ? true : currentModelName && (group.models.some((m) => currentModelName.toLowerCase().includes(m.family.toLowerCase())) || currentModelName.toLowerCase().includes(group.family.toLowerCase()));
      const badge = getStatusBadge(group.remainingPercentage, { signalMode });
      const bar = makeProgressBar(group.remainingPercentage, 10);
      const resetStr = formatTimeRemaining(group.timeUntilResetMs);
      const nameDisplay = isCurrent && targetGroups.length > 1 ? `**${group.family}** \u{1F3AF}` : `**${group.family}**`;
      const pctDisplay = `\`${formatPercentage(group.remainingPercentage)}\``;
      lines.push(`> | ${nameDisplay} | ${pctDisplay} ${badge.emoji} | \`${bar}\` | ${resetStr} |`);
    }
  }
  return lines.join("\n");
}
function formatCliTable(summary, verbose = false, isTty = true, filter, signalMode = "smart") {
  const resetCode = isTty ? "\x1B[0m" : "";
  const boldCode = isTty ? "\x1B[1m" : "";
  const dimCode = isTty ? "\x1B[2m" : "";
  const out = [];
  out.push("");
  out.push(`${boldCode}\u26A1 AGQ HUD \u2014 Model Quota Monitor${resetCode}`);
  out.push(`${dimCode}Tier: ${resetCode}${boldCode}${summary.userTierName || "Standard"}${resetCode}${summary.userEmail ? ` ${dimCode}(${summary.userEmail})${resetCode}` : ""}`);
  out.push("");
  let targetList = verbose ? summary.allModels.map((m) => ({
    name: m.label,
    percentage: m.remainingPercentage,
    resetMs: m.timeUntilResetMs,
    limit5h: m.limit5h,
    limitWeekly: m.limitWeekly
  })) : summary.groups.map((g) => ({
    name: g.family,
    percentage: g.remainingPercentage,
    resetMs: g.timeUntilResetMs,
    limit5h: g.limit5h,
    limitWeekly: g.limitWeekly
  }));
  if (filter) {
    const f = filter.toLowerCase().trim();
    targetList = targetList.filter((item) => item.name.toLowerCase().includes(f));
    if (targetList.length === 0) {
      out.push(`${dimCode}No models matched filter: "${filter}"${resetCode}`);
      out.push("");
      return out.join("\n");
    }
  }
  const hasMultiWindow = targetList.some((item) => item.limit5h !== void 0 || item.limitWeekly !== void 0);
  if (hasMultiWindow) {
    const maxNameLen = Math.max(16, ...targetList.map((item) => item.name.length));
    const colName = maxNameLen + 2;
    const col5h = 14;
    const col1w = 14;
    const colReset5h = 14;
    const colReset1w = 14;
    const sep = "\u2500".repeat(colName + col5h + col1w + colReset5h + colReset1w + 5);
    out.push(sep);
    out.push(
      ` ${"Model".padEnd(colName)}${"5h Limit".padEnd(col5h)}${"Weekly Limit".padEnd(col1w)}${"Reset (5h)".padEnd(
        colReset5h
      )}${"Reset (1w)".padEnd(colReset1w)}`
    );
    out.push(sep);
    for (const item of targetList) {
      const nameCol = item.name.padEnd(colName);
      let p5hStr = "-";
      let color5h = "";
      if (item.limit5h) {
        const badge = getBucketBadge(item.limit5h, signalMode, "5h");
        color5h = isTty ? badge.colorCode : "";
        p5hStr = `${formatPercentage(item.limit5h.remainingPercentage)} ${badge.emoji}`;
      }
      const col5hText = `${color5h}${p5hStr.padEnd(col5h)}${resetCode}`;
      let pWStr = "-";
      let colorW = "";
      if (item.limitWeekly) {
        const badge = getBucketBadge(item.limitWeekly, signalMode, "weekly");
        colorW = isTty ? badge.colorCode : "";
        pWStr = `${formatPercentage(item.limitWeekly.remainingPercentage)} ${badge.emoji}`;
      }
      const col1wText = `${colorW}${pWStr.padEnd(col1w)}${resetCode}`;
      const reset5hStr = item.limit5h ? formatTimeRemaining(item.limit5h.timeUntilResetMs) : "-";
      const resetWStr = item.limitWeekly ? formatTimeRemaining(item.limitWeekly.timeUntilResetMs) : "-";
      const reset5hCol = reset5hStr.padEnd(colReset5h);
      const resetWCol = resetWStr.padEnd(colReset1w);
      out.push(` ${nameCol}${col5hText}${col1wText}${reset5hCol}${resetWCol}`);
    }
    out.push(sep);
  } else {
    const maxNameLen = Math.max(16, ...targetList.map((item) => item.name.length));
    const colName = maxNameLen + 2;
    const colPct = 10;
    const colBar = 14;
    const colReset = 14;
    const sep = "\u2500".repeat(colName + colPct + colBar + colReset + 5);
    out.push(sep);
    out.push(
      ` ${"Model".padEnd(colName)}${"Remaining".padEnd(colPct)}${"Gauge".padEnd(colBar)}${"Resets In".padEnd(colReset)}`
    );
    out.push(sep);
    for (const item of targetList) {
      const badge = getStatusBadge(item.percentage, { signalMode });
      const color = isTty ? badge.colorCode : "";
      const bar = `[${makeProgressBar(item.percentage, 10)}]`;
      const pctStr = formatPercentage(item.percentage);
      const resetStr = formatTimeRemaining(item.resetMs);
      const nameCol = item.name.padEnd(colName);
      const pctCol = `${color}${pctStr.padEnd(colPct)}${resetCode}`;
      const barCol = `${color}${bar.padEnd(colBar)}${resetCode}`;
      const resetCol = resetStr.padEnd(colReset);
      out.push(` ${nameCol}${pctCol}${barCol}${resetCol}`);
    }
    out.push(sep);
  }
  if (!verbose && !filter && summary.allModels.length > summary.groups.length) {
    out.push(`${dimCode}Tip: Run with -v or --verbose to view all model sub-variants.${resetCode}`);
  }
  out.push("");
  return out.join("\n");
}

// src/hook.ts
function buildHookOutput(summary, modelName, options) {
  const markdown = formatHookMarkdown(summary, modelName, {
    forceAll: options?.forceAll,
    signalMode: options?.signalMode,
    format: options?.format
  });
  const title = formatHookTitle(summary, modelName, {
    forceAll: options?.forceAll,
    signalMode: options?.signalMode
  });
  return {
    injectSteps: [
      {
        systemMessage: {
          systemMessage: markdown,
          renderInfo: {
            title,
            markdown
          }
        }
      }
    ],
    terminationBehavior: ""
  };
}

// src/index.ts
async function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    if (process.stdin.isTTY) {
      resolve("");
      return;
    }
    const timeout = setTimeout(() => {
      resolve(data);
    }, 1e3);
    process.stdin.on("data", (chunk) => {
      data += chunk;
    });
    process.stdin.on("end", () => {
      clearTimeout(timeout);
      resolve(data);
    });
    process.stdin.on("error", () => {
      clearTimeout(timeout);
      resolve(data);
    });
  });
}
async function handleHookMode(flags) {
  try {
    const rawInput = await readStdin();
    let hookInput = {};
    if (rawInput.trim()) {
      try {
        hookInput = JSON.parse(rawInput);
      } catch {
      }
    }
    const conn = await detectConnection();
    if (!conn) {
      process.stdout.write("{}\n");
      return;
    }
    const { statusData, quotaSummaryData } = await fetchFullQuota(conn, 2500);
    const summary = parseQuotaSummary(statusData, quotaSummaryData);
    const output = buildHookOutput(summary, hookInput.modelName, {
      forceAll: flags.showAll || void 0,
      signalMode: flags.signalMode,
      format: flags.format
    });
    process.stdout.write(JSON.stringify(output) + "\n");
  } catch {
    process.stdout.write("{}\n");
  }
}
async function handleCliMode(flags) {
  try {
    const conn = await detectConnection();
    if (!conn) {
      console.error("\u274C Could not connect to Antigravity Language Server.");
      console.error("   Please ensure Antigravity 2.0 / CLI / IDE is currently running.");
      process.exit(1);
    }
    const { statusData, quotaSummaryData } = await fetchFullQuota(conn, 4e3);
    const summary = parseQuotaSummary(statusData, quotaSummaryData);
    if (flags.json) {
      console.log(JSON.stringify(summary, null, 2));
      return;
    }
    const isTty = process.stdout.isTTY ?? true;
    const table = formatCliTable(summary, flags.verbose, isTty, flags.filter, flags.signalMode);
    console.log(table);
  } catch (err) {
    console.error(`\u274C Error fetching quota: ${err.message}`);
    process.exit(1);
  }
}
var VERSION = "1.0.0";
function printHelp() {
  console.log(`
agq-hud - Antigravity AI Model Quota HUD & CLI (v${VERSION})

USAGE:
  agq-hud [OPTIONS] [FILTER]

ARGUMENTS:
  [FILTER]               Filter models by name or family (e.g., 'flash', 'claude')

OPTIONS:
  --hook                 Run in Lifecycle Hook mode (PreInvocation JSON contract)
  --all                  Display all models in HUD (disables active model filter)
  --signal <mode>        Signal display mode: 'smart' (default) or 'threshold'
  --format <format>      HUD display format: 'accordion' (default), 'compact', or 'table'
  -v, --verbose          Display all model sub-variants and detailed breakdown
  --json                 Output quota summary in raw JSON format
  -V, --version          Show version number
  -h, --help             Show this help message

CONFIGURATION:
  Precedence: CLI flag > environment variable > ~/.gemini/config/agq-hud.json > default

EXAMPLES:
  agq-hud                    Show concise quota summary table in terminal
  agq-hud --signal threshold Use fixed percentage thresholds instead of smart mode
  agq-hud flash              Show quota for models matching 'flash'
  agq-hud -v                 Show detailed quota table with all variants
  agq-hud --json             Get machine-readable quota data
`);
}
function parseCliArgs(args) {
  const parsed = {
    showVersion: false,
    showHelp: false,
    hook: false,
    showAll: false,
    verbose: false,
    json: false,
    signalMissingValue: false,
    formatMissingValue: false
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--version" || arg === "-V") {
      parsed.showVersion = true;
    } else if (arg === "--help" || arg === "-h") {
      parsed.showHelp = true;
    } else if (arg === "--hook") {
      parsed.hook = true;
    } else if (arg === "--all" || arg === "-a") {
      parsed.showAll = true;
    } else if (arg === "-v" || arg === "--verbose") {
      parsed.verbose = true;
    } else if (arg === "--json") {
      parsed.json = true;
    } else if (arg === "--signal") {
      const next = args[i + 1];
      if (next !== void 0 && !next.startsWith("-")) {
        parsed.signalRaw = next;
        i++;
      } else {
        parsed.signalMissingValue = true;
      }
    } else if (arg.startsWith("--signal=")) {
      parsed.signalRaw = arg.slice("--signal=".length);
    } else if (arg === "--format") {
      const next = args[i + 1];
      if (next !== void 0 && !next.startsWith("-")) {
        parsed.formatRaw = next;
        i++;
      } else {
        parsed.formatMissingValue = true;
      }
    } else if (arg.startsWith("--format=")) {
      parsed.formatRaw = arg.slice("--format=".length);
    } else if (!arg.startsWith("-") && parsed.filter === void 0) {
      parsed.filter = arg;
    }
  }
  return parsed;
}
async function main() {
  const parsed = parseCliArgs(process.argv.slice(2));
  if (parsed.showVersion) {
    console.log(`agq-hud v${VERSION}`);
    return;
  }
  if (parsed.showHelp) {
    printHelp();
    return;
  }
  if (!parsed.hook && (parsed.signalMissingValue || parsed.signalRaw !== void 0 && !parseSignalMode(parsed.signalRaw))) {
    const detail = parsed.signalMissingValue ? "Missing value for --signal." : `Invalid --signal value: "${parsed.signalRaw}".`;
    console.error(`\u274C ${detail} Expected 'smart' or 'threshold'.`);
    process.exit(1);
  }
  if (!parsed.hook && (parsed.formatMissingValue || parsed.formatRaw !== void 0 && !parseHudFormat(parsed.formatRaw))) {
    const detail = parsed.formatMissingValue ? "Missing value for --format." : `Invalid --format value: "${parsed.formatRaw}".`;
    console.error(`\u274C ${detail} Expected 'accordion', 'compact', or 'table'.`);
    process.exit(1);
  }
  const signalMode = resolveSignalMode({ cliMode: parsed.signalRaw });
  const hudFormat = resolveHudFormat({ cliFormat: parsed.formatRaw });
  if (parsed.hook) {
    await handleHookMode({ showAll: parsed.showAll, signalMode, format: hudFormat });
    return;
  }
  await handleCliMode({
    verbose: parsed.verbose,
    json: parsed.json,
    filter: parsed.filter,
    signalMode
  });
}
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  buildHookOutput
});
