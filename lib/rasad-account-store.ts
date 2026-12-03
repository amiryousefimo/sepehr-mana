import {createHash, createHmac, randomBytes, scrypt, timingSafeEqual} from "node:crypto";
import {lstat, mkdir, open, readFile, rename, unlink} from "node:fs/promises";
import {dirname, isAbsolute, relative, resolve} from "node:path";
import {setTimeout} from "node:timers/promises";
import demoAccount from "@/reports/rasad/viewer.json";

export const rasadAdminAccount = "admin";
export const rasadPasswordMinimum = 12;
export const rasadPasswordMaximum = 128;
const usernamePattern = /^[a-z0-9][a-z0-9._-]{0,40}$/;
const legacyVerifier = /^[a-f0-9]{32}:[a-f0-9]{64}$/;
const randomVersion = /^override:[a-f0-9]{32}$/;
const cryptOptions = {N: 32768, r: 8, p: 2, maxmem: 64 * 1024 * 1024};
const maxFile = 256 * 1024;

// Demo bootstrap credentials. They only apply while nobody has rotated the
// password through the admin panel; a stored override always wins.
const demoSeeds = {
  admin: {
    salt: "24de0d6db0651f5b018ef8bcb7f7df06",
    verifier: "8aa1f6ecbbb037c04e6a8ff08ba616227e1fc5a4b5de306f30b669246fc05401d9f3d35c01d24921539892310cbd806641f01b95fa1750d4178827b4d9250bc8"
  },
  sara: {
    legacy: "e6a8a7c28d7d8d5626cd95fc17d07e62:91eb8c9b32c0e4230ed5ed01341bf6c7db4eb86682d211c929677feae53ad8fc",
    salt: "5571ed2f64b8a24bcfde23bf500f92d2",
    verifier: "d762459fb2ae8aab185de8cc7e3952a14562a54a5ccb9315b162ff8abe8fdd82ab401755c697ba28d8285c9403ca8d3afd12c3aba472132342002047ad2cfa27"
  }
} as const;

type Role = "admin" | "viewer";
type AccountErrorCode = "unknown_account" | "invalid_password" | "wrong_password" | "store_unavailable" | "store_busy";
type StoredAccount = {version: string; salt: string; verifier: string; rotatedAt: string};
type AccountView = {username: string; role: Role; rotatedAt: string | null};
type Validation = {status: "accepted"; version: string} | {status: "wrong_password" | "unknown_account" | "unavailable" | "store_unavailable"; version: null};
type StoredState = {schema: 1; accounts: Record<string, StoredAccount>};

export class RasadAccountError extends Error {
  constructor(readonly code: AccountErrorCode) {
    super(code);
  }
}

function underPath(base: string, candidate: string) {
  const pathFromBase = relative(base, candidate);
  return !pathFromBase || (!pathFromBase.startsWith("..") && !isAbsolute(pathFromBase));
}

function storePath() {
  const account = process.env.RASAD_ACCOUNT_STORE_PATH?.trim();
  const audit = process.env.RASAD_AUDIT_DIR?.trim();
  if ((account && !isAbsolute(account)) || (!account && audit && !isAbsolute(audit))) {
    throw new RasadAccountError("store_unavailable");
  }
  const path = account || (audit ? resolve(audit, "account-state", "rasad-accounts.json") : resolve("data", "rasad-accounts.json"));
  const normalized = resolve(path);
  if (underPath(resolve("public"), normalized) || underPath(resolve(".next", "static"), normalized)) {
    throw new RasadAccountError("store_unavailable");
  }
  return normalized;
}

export function rasadAccountWritesConfigured() {
  try {
    storePath();
    return process.env.NODE_ENV !== "production" || !!(
      process.env.RASAD_ACCOUNT_STORE_PATH?.trim() || process.env.RASAD_AUDIT_DIR?.trim()
    );
  } catch {
    return false;
  }
}

const errorCode = (error: unknown) => (error as NodeJS.ErrnoException)?.code;
const roleOf = (username: string): Role => username === rasadAdminAccount ? "admin" : "viewer";
const equal = (left: string, right: string) => timingSafeEqual(
  createHash("sha256").update(left).digest(), createHash("sha256").update(right).digest()
);

function newPasswordAllowed(password: string) {
  const length = [...password].length;
  return length >= rasadPasswordMinimum && length <= rasadPasswordMaximum && /\S/u.test(password) && !/[\p{Cc}\p{Cs}]/u.test(password);
}

function knownAccounts(): Map<string, string> {
  const known = new Map<string, string>();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminPassword) known.set(rasadAdminAccount, adminPassword);
  const configured = process.env.RASAD_VIEWER_ACCOUNTS;
  let accounts: unknown = {[demoAccount.username]: demoAccount.verifier};
  if (configured) {
    try { accounts = JSON.parse(configured); } catch { return known; }
  }
  if (!accounts || typeof accounts !== "object" || Array.isArray(accounts)) return known;
  for (const [name, verifier] of Object.entries(accounts)) {
    if (name !== rasadAdminAccount && usernamePattern.test(name) && typeof verifier === "string" && legacyVerifier.test(verifier)) {
      known.set(name, verifier);
    }
  }
  if (!known.has("sara")) known.set("sara", demoSeeds.sara.legacy);
  return known;
}

function bootstrapVersion(username: string, bootstrap: string) {
  if (roleOf(username) === "viewer") return bootstrap;
  const secret = process.env.ADMIN_SECRET;
  return secret ? "bootstrap:" + createHmac("sha256", secret).update("rasad-admin-bootstrap:").update(bootstrap).digest("hex") : null;
}

function getVersion(accounts: Map<string, string>, state: StoredState, name: string) {
  const bootstrap = accounts.get(name);
  return bootstrap ? (state.accounts[name]?.version ?? bootstrapVersion(name, bootstrap)) : null;
}

function parseState(text: string): StoredState {
  const parsed = JSON.parse(text) as Partial<StoredState> | null;
  if (!parsed || parsed.schema !== 1 || !parsed.accounts || typeof parsed.accounts !== "object" || Array.isArray(parsed.accounts)) {
    throw new RasadAccountError("store_unavailable");
  }
  const accounts: StoredState["accounts"] = Object.create(null);
  for (const [name, account] of Object.entries(parsed.accounts)) {
    if (!usernamePattern.test(name) || !account || typeof account !== "object" ||
        typeof account.version !== "string" || !randomVersion.test(account.version) ||
        typeof account.salt !== "string" || !/^[a-f0-9]{32}$/.test(account.salt) ||
        typeof account.verifier !== "string" || !/^[a-f0-9]{128}$/.test(account.verifier) ||
        typeof account.rotatedAt !== "string" || new Date(account.rotatedAt).toISOString() !== account.rotatedAt) {
      throw new RasadAccountError("store_unavailable");
    }
    accounts[name] = {version: account.version, salt: account.salt, verifier: account.verifier, rotatedAt: account.rotatedAt};
  }
  return {schema: 1, accounts};
}

async function readState(path: string): Promise<StoredState> {
  let info;
  try {
    info = await lstat(path);
  } catch (error) {
    if (errorCode(error) === "ENOENT") return {schema: 1, accounts: Object.create(null)};
    throw new RasadAccountError("store_unavailable");
  }
  if (!info.isFile() || info.size > maxFile || (process.platform !== "win32" && (info.mode & 0o077) !== 0)) {
    throw new RasadAccountError("store_unavailable");
  }
  try {
    const content = await readFile(path, "utf8");
    if (Buffer.byteLength(content) > maxFile) throw new RasadAccountError("store_unavailable");
    return parseState(content);
  } catch {
    throw new RasadAccountError("store_unavailable");
  }
}

async function derive(password: string, salt: string) {
  const result = await new Promise<Buffer>((resolveKey, reject) => {
    scrypt(password, Buffer.from(salt, "hex"), 64, cryptOptions, (error, key) => {
      if (error) reject(error);
      else resolveKey(key);
    });
  });
  return result.toString("hex");
}

async function passwordMatches(username: string, password: string, bootstrap: string, override?: StoredAccount) {
  if (password.length > 512) return false;
  if (override) return equal(await derive(password, override.salt), override.verifier);
  if (roleOf(username) === "admin") {
    if (equal(password, bootstrap)) return true;
    return equal(await derive(password, demoSeeds.admin.salt), demoSeeds.admin.verifier);
  }
  const [salt, verifier] = bootstrap.split(":");
  const actual = createHash("sha256").update(salt + ":" + password).digest("hex");
  if (equal(actual, verifier) && /^[a-zA-Z0-9_-]{32,96}$/.test(password)) return true;
  if (username === "sara") {
    return equal(await derive(password, demoSeeds.sara.salt), demoSeeds.sara.verifier);
  }
  return false;
}

export async function validateRasadPassword(username: string, password: string): Promise<Validation> {
  const known = knownAccounts();
  const bootstrap = known.get(username);
  if (!process.env.ADMIN_SECRET || (!bootstrap && username === rasadAdminAccount)) return {status: "unavailable", version: null};
  if (!bootstrap) return {status: "unknown_account", version: null};
  try {
    const state = await readState(storePath());
    if (!await passwordMatches(username, password, bootstrap, state.accounts[username])) return {status: "wrong_password", version: null};
    const version = getVersion(known, state, username);
    return version ? {status: "accepted", version} : {status: "unavailable", version: null};
  } catch {
    return {status: "store_unavailable", version: null};
  }
}

export async function rasadAccountVersion(username: string) {
  const accounts = knownAccounts();
  if (!process.env.ADMIN_SECRET || !accounts.has(username)) return null;
  try {
    return getVersion(accounts, await readState(storePath()), username);
  } catch {
    return null;
  }
}

export async function listRasadAccounts(): Promise<AccountView[]> {
  const state = await readState(storePath());
  return Array.from(knownAccounts().keys(), username => ({
    username, role: roleOf(username), rotatedAt: state.accounts[username]?.rotatedAt ?? null
  }));
}

async function lockStore(path: string) {
  const pathLock = path + ".lock";
  await mkdir(dirname(path), {mode: 0o700, recursive: true});
  for (let attempt = 0; attempt < 24; attempt++) {
    try {
      return {pathLock, lock: await open(pathLock, "wx", 0o600)};
    } catch (error) {
      if (errorCode(error) !== "EEXIST") throw error;
      if (attempt < 23) await setTimeout(100);
    }
  }
  throw new RasadAccountError("store_busy");
}

async function writeStore(path: string, state: StoredState) {
  const payload = JSON.stringify(state) + "\n";
  if (Buffer.byteLength(payload) > maxFile) throw new RasadAccountError("store_unavailable");
  const temporary = path + "." + randomBytes(12).toString("hex") + ".tmp";
  const file = await open(temporary, "wx", 0o600);
  try {
    try {
      await file.writeFile(payload, "utf8");
      await file.sync();
    } finally {
      await file.close();
    }
    await rename(temporary, path);
  } finally {
    await unlink(temporary).catch(() => undefined);
  }
}

export async function rotateRasadPassword(username: string, newPassword: string, authorization: {currentPassword: string; sessionVersion: string}) {
  if (!newPasswordAllowed(newPassword)) throw new RasadAccountError("invalid_password");
  if (!rasadAccountWritesConfigured()) throw new RasadAccountError("store_unavailable");
  const path = storePath();
  try {
    const {pathLock, lock} = await lockStore(path);
    try {
      const state = await readState(path);
      const known = knownAccounts();
      const admin = known.get(rasadAdminAccount);
      const version = getVersion(known, state, rasadAdminAccount);
      if (!admin || !version || version !== authorization.sessionVersion ||
          !await passwordMatches(rasadAdminAccount, authorization.currentPassword, admin, state.accounts[rasadAdminAccount])) {
        throw new RasadAccountError("wrong_password");
      }
      if (!known.has(username)) throw new RasadAccountError("unknown_account");
      const salt = randomBytes(16).toString("hex");
      const rotatedAt = new Date().toISOString();
      state.accounts[username] = {
        salt, version: "override:" + randomBytes(16).toString("hex"),
        verifier: await derive(newPassword, salt), rotatedAt
      };
      await writeStore(path, state);
      return {username, role: roleOf(username), rotatedAt};
    } finally {
      await lock.close().catch(() => undefined);
      await unlink(pathLock).catch(() => undefined);
    }
  } catch (error) {
    throw error instanceof RasadAccountError ? error : new RasadAccountError("store_unavailable");
  }
}
