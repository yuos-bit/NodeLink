import { ConversionError, convertText } from "../public/converter.shared.js";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const MAX_BODY_BYTES = 300 * 1024;
const MAX_DAYS = 999999999999n;
const MAX_DATE_MILLISECONDS = 8640000000000000n;
// Keep KV's integer timestamp within a conservative, interoperable 100-year range.
const MAX_AUTOMATIC_DAYS = 36500n;
const DEFAULT_NAME = "我的订阅";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try { return new URL(origin).origin === new URL(request.url).origin; }
  catch { return false; }
}

function requireSameOrigin(request) {
  if (!sameOrigin(request)) return json({ error: "仅允许同源页面提交转换请求。" }, 403);
  const contentType = request.headers.get("Content-Type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") return json({ error: "请求必须使用 application/json。" }, 415);
  return null;
}

async function subscriptionId() {
  const digest = await crypto.subtle.digest("SHA-256", crypto.getRandomValues(new Uint8Array(32)));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function subscriptionName(value) {
  if (value === undefined) return DEFAULT_NAME;
  if (typeof value !== "string" || !value.trim()) throw new ConversionError("订阅名称不能为空。");
  const name = value.trim();
  if ([...name].length > 60) throw new ConversionError("订阅名称不能超过 60 个字符。");
  // C0/C1 controls can break header parsers; ordinary Chinese and spaces are safe.
  if (/[\x00-\x1f\x7f-\x9f]/.test(name)) throw new ConversionError("订阅名称不能包含换行或控制字符。");
  if (!name.isWellFormed()) throw new ConversionError("订阅名称包含无效字符。");
  return name;
}

function subscriptionDays(value) {
  const days = String(value ?? "30");
  if (!/^\d{1,12}$/.test(days) || BigInt(days) < 1n || BigInt(days) > MAX_DAYS) {
    throw new ConversionError("订阅有效期必须是 1 到 999999999999 天的整数。");
  }
  return BigInt(days);
}

function contentDisposition(name) {
  // Clash Verge uses the UTF-8 filename as the profile title, including without .yaml.
  return `inline; filename="mihomo-subscription.yaml"; filename*=UTF-8''${encodeURIComponent(name).replace(/[!'()*]/g, char => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)}`;
}

function publicExpiry(expiresAt) {
  if (expiresAt === null) return "长期有效";
  const milliseconds = BigInt(expiresAt.epochSeconds) * 1000n;
  if (milliseconds > MAX_DATE_MILLISECONDS) return `按设定保存 ${expiresAt.days} 天`;
  return new Date(Number(milliseconds)).toISOString();
}

async function convertRequest(request) {
  const rejected = requireSameOrigin(request);
  if (rejected) return rejected;
  const size = Number(request.headers.get("Content-Length") ?? 0);
  if (size > MAX_BODY_BYTES) return json({ error: "请求体不能超过 300 KiB。" }, 413);
  let input;
  try { input = await request.json(); }
  catch { return json({ error: "请求必须是有效的 JSON。" }, 400); }
  if (!input || typeof input !== "object" || Array.isArray(input) || typeof input.links !== "string") {
    return json({ error: "请求需要包含字符串字段 links。" }, 400);
  }
  try {
    const name = subscriptionName(input.name);
    const days = subscriptionDays(input.days);
    return { result: convertText(input.links), name, days };
  } catch (error) {
    if (error instanceof ConversionError) return json({ error: error.message }, 422);
    throw error;
  }
}

async function createSubscription(request, env) {
  if (!env.SUBSCRIPTIONS?.put) return json({ error: "尚未配置 SUBSCRIPTIONS KV 绑定，请先按部署说明创建并绑定 KV。" }, 503);
  const converted = await convertRequest(request);
  if (converted instanceof Response) return converted;
  const { result, name, days } = converted;
  const id = await subscriptionId();
  const now = Date.now();
  const nowSeconds = BigInt(Math.floor(now / 1000));
  const lifetimeSeconds = days * 86400n;
  const epochSeconds = nowSeconds + lifetimeSeconds;
  // KV's platform timestamp is an integer. For very long lifetimes, retain exact
  // decimal seconds in the record and enforce expiration during every read.
  const automaticExpiry = days <= MAX_AUTOMATIC_DAYS;
  const expiresAt = { days: days.toString(), epochSeconds: epochSeconds.toString() };
  const record = {
    version: 2,
    name,
    yaml: result.yaml,
    createdAt: new Date(now).toISOString(),
    expiresAt,
    count: result.proxies.length
  };
  // Independent keys preserve every subscription; a new creation never revokes an old URL.
  await env.SUBSCRIPTIONS.put(`subscription:${id}`, JSON.stringify(record), automaticExpiry ? { expiration: Number(epochSeconds) + 3600 } : {});
  const url = new URL(request.url);
  url.pathname = `/s/${id}`;
  url.search = "";
  url.hash = "";
  return json({
    url: url.toString(), id, name, days: days.toString(),
    expiresAt: publicExpiry(expiresAt), automaticExpiry,
    count: result.proxies.length, warnings: result.errors
  }, 201);
}

function validateSubscriptionPath(pathname) {
  const match = /^\/s\/([0-9a-f]{64})\/?$/.exec(pathname);
  return match?.[1] ?? null;
}

function subscriptionExpired(record) {
  // Versions 2+ use exact decimal timestamps. Version 1 ISO dates remain supported.
  if (record.expiresAt && typeof record.expiresAt === "object" && "epochSeconds" in record.expiresAt) {
    if (!/^\d+$/.test(record.expiresAt.epochSeconds) || !/^\d+$/.test(record.expiresAt.days)) return true;
    const days = BigInt(record.expiresAt.days);
    if (days < 1n || days > MAX_DAYS) return true;
    return BigInt(Math.floor(Date.now() / 1000)) >= BigInt(record.expiresAt.epochSeconds);
  }
  return !Number.isFinite(Date.parse(record.expiresAt)) || Date.parse(record.expiresAt) <= Date.now();
}

async function readSubscription(id, env) {
  if (!env.SUBSCRIPTIONS?.get) return json({ error: "尚未配置 SUBSCRIPTIONS KV 绑定。" }, 503);
  const value = await env.SUBSCRIPTIONS.get(`subscription:${id}`, { type: "json", cacheTtl: 60 });
  if (!value || typeof value.yaml !== "string" || subscriptionExpired(value)) {
    return json({ error: "订阅不存在或已过期。" }, 404);
  }
  let name = DEFAULT_NAME;
  try { name = subscriptionName(value.name); } catch { /* Compatible with existing records. */ }
  const headers = {
    "content-type": "text/yaml; charset=utf-8",
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
    "content-disposition": contentDisposition(name)
  };
  if (value.expiresAt && typeof value.expiresAt === "object" && /^\d+$/.test(value.expiresAt.epochSeconds) && BigInt(value.expiresAt.epochSeconds) <= (2n ** 64n - 1n)) {
    headers["subscription-userinfo"] = `upload=0; download=0; total=0; expire=${value.expiresAt.epochSeconds}`;
  }
  return new Response(value.yaml, { status: 200, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/status" && request.method === "GET") {
        return json({ storage: Boolean(env.SUBSCRIPTIONS?.put && env.SUBSCRIPTIONS?.get) });
      }
      if (url.pathname === "/api/convert" && request.method === "POST") {
        const converted = await convertRequest(request);
        if (converted instanceof Response) return converted;
        const { result } = converted;
        return json({ yaml: result.yaml, count: result.proxies.length, warnings: result.errors, proxies: result.proxies });
      }
      if (url.pathname === "/api/subscriptions" && request.method === "POST") return await createSubscription(request, env);
      const id = validateSubscriptionPath(url.pathname);
      if (id && request.method === "GET") return await readSubscription(id, env);
      if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/s/")) {
        return json({ error: "请求路径或方法不存在。" }, 404);
      }
      const assetResponse = await env.ASSETS.fetch(request);
      const headers = new Headers(assetResponse.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "no-referrer");
      headers.set("X-Frame-Options", "DENY");
      headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
      headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'");
      if (url.pathname === "/" || url.pathname.endsWith(".html")) headers.set("Cache-Control", "no-cache");
      return new Response(assetResponse.body, { status: assetResponse.status, headers });
    } catch (error) {
      // Do not echo request bodies, node links, YAML or stored credentials.
      console.error("Request failed", { path: url.pathname, name: error?.name ?? "Error" });
      return json({ error: "处理请求时发生错误，请稍后重试。" }, 500);
    }
  }
};
