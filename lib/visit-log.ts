import {appendFile, mkdir, open, readdir, unlink} from "node:fs/promises";
import {isIP} from "node:net";
import {basename, resolve} from "node:path";

export const visitDays = 30;
const maxRows = 500;
const readLimit = 256 * 1024;
const lineLimit = 1_024;
const filePattern = /^visit-(\d{4}-\d{2}-\d{2})\.jsonl$/;
const dayMs = 24 * 60 * 60 * 1000;
const dateKey = (time: number) => new Date(time).toISOString().slice(0, 10);
let lastPruned = "";

export type VisitEvent = {
  time: string;
  path: string;
  ip: string | null;
  ipSource: "forwarded_client" | "real_ip" | "cloudflare" | "unknown";
  referer: string | null;
  browser: string;
};

export type VisitInput = {
  path: string;
  referer: string | null;
  userAgent: string;
  ip: string | null;
  ipSource: VisitEvent["ipSource"];
};

function visitDirectory() {
  return resolve(process.env.VISIT_LOG_DIR || resolve(process.cwd(), "data", "visit-log"));
}

/** The project runs behind a reverse proxy, so the client address is the first XFF hop. */
export function visitorAddress(headers: Headers): Pick<VisitInput, "ip" | "ipSource"> {
  const cloudflare = headers.get("cf-connecting-ip")?.trim();
  if (cloudflare && isIP(cloudflare)) return {ip: cloudflare, ipSource: "cloudflare"};
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return {ip: realIp, ipSource: "real_ip"};
  const chain = headers.get("x-forwarded-for")?.split(",") ?? [];
  for (const hop of chain) {
    const candidate = hop.trim();
    if (!candidate) continue;
    const bare = candidate.startsWith("[") ? candidate.replace(/^\[|\](:\d+)?$/g, "") : candidate.replace(/:\d+$/, "");
    if (isIP(bare)) return {ip: bare, ipSource: "forwarded_client"};
  }
  return {ip: null, ipSource: "unknown"};
}

function normalizePath(raw: string) {
  const clean = raw.split(/[?#]/)[0].replace(/\/{2,}/g, "/").slice(0, 160);
  return clean.startsWith("/") ? clean : "/" + clean;
}

function normalizeReferer(raw: string | null) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.host.slice(0, 60) || null;
  } catch {
    return null;
  }
}

function describeBrowser(userAgent: string) {
  const ua = userAgent.slice(0, 300);
  const os = /Windows NT/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS"
    : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "—";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome"
    : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : /bot|crawl|spider|curl|python/i.test(ua) ? "ربات / اسکریپت" : "ناشناس";
  return browser + " · " + os;
}

async function prune(directory: string, now: number) {
  const day = dateKey(now);
  const key = directory + ":" + day;
  if (lastPruned === key) return;
  const earliest = dateKey(now - (visitDays - 1) * dayMs);
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const written = entry.isFile() ? filePattern.exec(entry.name)?.[1] : undefined;
    if (written && written < earliest) await unlink(resolve(directory, entry.name)).catch(() => undefined);
  }
  lastPruned = key;
}

export async function recordVisit(input: VisitInput) {
  const event: VisitEvent = {
    time: new Date().toISOString(),
    path: normalizePath(input.path),
    ip: input.ip,
    ipSource: input.ipSource,
    referer: normalizeReferer(input.referer),
    browser: describeBrowser(input.userAgent)
  };
  const line = JSON.stringify(event);
  try {
    const directory = visitDirectory();
    await mkdir(directory, {recursive: true, mode: 0o700});
    await appendFile(resolve(directory, `visit-${dateKey(Date.now())}.jsonl`), line + "\n", {mode: 0o600});
    await prune(directory, Date.now()).catch(() => undefined);
  } catch {
    console.error("[visit-log:storage-unavailable] " + line);
  }
  return event;
}

export async function readVisits() {
  const directory = visitDirectory();
  let unavailable = false;
  let names: string[];
  try {
    await mkdir(directory, {recursive: true, mode: 0o700});
    names = await readdir(directory);
  } catch {
    return {events: [] as VisitEvent[], unavailable: true};
  }
  const earliest = dateKey(Date.now() - (visitDays - 1) * dayMs);
  const latest = dateKey(Date.now());
  const entries = names.filter(name => {
    const day = filePattern.exec(name)?.[1];
    return day && day >= earliest && day <= latest && name === basename(name);
  }).sort().reverse();
  const events: VisitEvent[] = [];
  for (const name of entries) {
    try {
      const handle = await open(resolve(directory, name), "r");
      try {
        const {size} = await handle.stat();
        const offset = Math.max(0, size - readLimit);
        const buffer = Buffer.alloc(size - offset);
        const {bytesRead} = await handle.read(buffer, 0, buffer.byteLength, offset);
        const rows = buffer.subarray(0, bytesRead).toString("utf-8").trimEnd().split("\n");
        if (offset) rows.shift();
        for (const line of rows.reverse()) {
          if (!line || line.length > lineLimit) continue;
          try {
            events.push(JSON.parse(line) as VisitEvent);
          } catch {
            unavailable = true;
          }
          if (events.length >= maxRows) return {events, unavailable};
        }
      } finally {
        await handle.close();
      }
    } catch {
      unavailable = true;
    }
  }
  return {events, unavailable};
}
