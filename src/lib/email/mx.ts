import "server-only";
import { promises as dns } from "node:dns";

/**
 * Can this address's domain receive email at all? Mail to a domain that
 * doesn't exist, or that has no mail server, always hard-bounces, and bounces
 * are what get the SES account paused.
 *
 * Returns false only when DNS clearly says "no mail here". Timeouts and other
 * DNS hiccups return true (fail open) so a slow resolver never blocks a real user.
 */
const TIMEOUT_MS = 3000;
const cache = new Map<string, { ok: boolean; at: number }>();
const CACHE_MS = 10 * 60_000;

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(Object.assign(new Error("dns timeout"), { code: "ETIMEOUT" })), TIMEOUT_MS))]);
}

const NO_RECORD = new Set(["ENODATA", "ENOTFOUND"]);

async function lookup(domain: string): Promise<boolean> {
  try {
    const mx = await withTimeout(dns.resolveMx(domain));
    // RFC 7505 "null MX": a single empty exchange means the domain accepts no mail.
    if (mx.length === 1 && (mx[0].exchange === "" || mx[0].exchange === ".")) return false;
    if (mx.length > 0) return true;
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (code === "ENOTFOUND") return false; // the domain doesn't exist
    if (!NO_RECORD.has(code)) return true; // resolver trouble: don't block
  }
  // No MX record: SMTP falls back to the domain's own address (RFC 5321 §5.1).
  try {
    const a = await withTimeout(dns.resolve4(domain));
    return a.length > 0;
  } catch (err) {
    return !NO_RECORD.has((err as { code?: string }).code ?? "");
  }
}

export async function domainAcceptsMail(email: string): Promise<boolean> {
  const domain = String(email).trim().toLowerCase().split("@")[1] ?? "";
  if (!domain || !domain.includes(".")) return false;
  const hit = cache.get(domain);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.ok;
  const ok = await lookup(domain);
  if (cache.size > 5000) cache.clear();
  cache.set(domain, { ok, at: Date.now() });
  return ok;
}
