import assert from "node:assert/strict";
import { test } from "node:test";
import yaml from "js-yaml";
import { convertText, dumpYaml, parseLink, parseLinks } from "../public/converter.shared.js";
import worker from "../src/worker.js";

const uuid = "12345678-1234-5678-1234-567812345678";
const vless = `vless://${uuid}@198.51.100.10:443?security=reality&sni=example.com&fp=chrome&pbk=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA&sid=abcd1234&type=tcp&flow=xtls-rprx-vision&encryption=none#Example%20VLESS`;
const vmess = "vmess://" + Buffer.from(JSON.stringify({ v: "2", ps: "Example VMess", add: "198.51.100.11", port: "443", id: uuid, aid: "0", scy: "auto", net: "ws", host: "cdn.example.com", path: "/socket?ed=2048", tls: "tls", sni: "example.com" })).toString("base64url");
const trojan = "trojan://p%40ss%3Aword@198.51.100.12:443?security=tls&type=grpc&serviceName=ExampleService&sni=example.com&allowInsecure=0#Example%20Trojan";
const links = [vless, vmess, trojan].join("\n");

class MemoryKV {
  constructor() { this.records = new Map(); }
  async put(key, value, options) { this.records.set(key, { value, options }); }
  async get(key, options) {
    const record = this.records.get(key);
    if (!record) return null;
    return options?.type === "json" ? JSON.parse(record.value) : record.value;
  }
}

function request(path, body, headers = {}) {
  return new Request(`https://sub.example.com${path}`, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body)
  });
}

test("three protocols produce valid YAML and unique names", () => {
  const result = convertText(`${links}\n${vless}`);
  assert.equal(result.proxies.length, 4);
  assert.equal(result.proxies[3].name, "Example VLESS (2)");
  const parsed = yaml.load(result.yaml);
  assert.equal(parsed.proxies[0]["reality-opts"]["short-id"], "abcd1234");
  assert.equal(parsed.proxies[1]["ws-opts"].headers.Host, "cdn.example.com");
  assert.equal(parsed.proxies[2]["grpc-opts"]["grpc-service-name"], "ExampleService");
  assert.equal(parsed.proxies[2].password, "p@ss:word");
  assert.equal(parsed.rules[0], "MATCH,PROXY");
});

test("case-sensitive parameters and YAML escaping are preserved", () => {
  const result = parseLink(`vless://${uuid}@example.com:443?type=tcp&headerType=http&security=tls&allowInsecure=1#yes%3A%20%23test%0Aquoted`);
  assert.equal(result.network, "http");
  assert.equal(result["skip-cert-verify"], true);
  const parsed = yaml.load(dumpYaml({ proxies: [result] }));
  assert.equal(parsed.proxies[0].name, "yes: #test\nquoted");
});

test("invalid input is rejected without arbitrary proxying", async () => {
  assert.throws(() => parseLink("https://github.com/example/project"), /不支持的协议/);
  assert.throws(() => parseLink("trojan://password@example.com:443?type=xhttp"), /不支持/);
  assert.throws(() => parseLinks("ss://bad\nss://also-bad"), /第 2 行/);
  const response = await worker.fetch(request("/api/convert", { links: "https://example.com" }), {});
  assert.equal(response.status, 422);
  assert.equal((await response.json()).error.includes("不支持的协议"), true);
});

test("Workers preserves independent subscriptions and returns a Chinese profile title", async () => {
  const env = { SUBSCRIPTIONS: new MemoryKV() };
  const preview = await worker.fetch(request("/api/convert", { links }), env);
  assert.equal(preview.status, 200);
  assert.equal((await preview.json()).count, 3);
  assert.equal(env.SUBSCRIPTIONS.records.size, 0);
  const before = Math.floor(Date.now() / 1000);
  const created = await worker.fetch(request("/api/subscriptions", { links, name: "我的中文机场", days: "45" }), env);
  assert.equal(created.status, 201);
  const data = await created.json();
  assert.match(data.url, /^https:\/\/sub\.example\.com\/s\/[0-9a-f]{64}$/);
  assert.equal(data.url.includes(uuid), false);
  assert.equal(data.name, "我的中文机场");
  assert.equal(data.days, "45");
  assert.equal(data.automaticExpiry, true);
  assert.equal(env.SUBSCRIPTIONS.records.size, 1);
  const stored = [...env.SUBSCRIPTIONS.records.values()][0];
  assert.ok(stored.options.expiration >= before + 45 * 86400 + 3600);
  assert.ok(stored.options.expiration <= Math.floor(Date.now() / 1000) + 45 * 86400 + 3600);
  assert.ok(Number.isSafeInteger(stored.options.expiration));
  const path = new URL(data.url).pathname;
  const response = await worker.fetch(new Request(`https://sub.example.com${path}`), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("content-disposition"), 'inline; filename="mihomo-subscription.yaml"; filename*=UTF-8\'\'%E6%88%91%E7%9A%84%E4%B8%AD%E6%96%87%E6%9C%BA%E5%9C%BA');
  assert.equal(response.headers.get("subscription-userinfo"), `upload=0; download=0; total=0; expire=${JSON.parse(stored.value).expiresAt.epochSeconds}`);
  const parsed = yaml.load(await response.text());
  assert.equal(parsed.proxies.length, 3);

  const second = await worker.fetch(request("/api/subscriptions", { links, name: "第二个订阅", days: 30 }), env);
  assert.equal(second.status, 201);
  const secondData = await second.json();
  assert.notEqual(secondData.id, data.id);
  assert.equal(env.SUBSCRIPTIONS.records.size, 2);
  const old = await worker.fetch(new Request(`https://sub.example.com${path}`), env);
  assert.equal(old.status, 200);
  assert.equal(yaml.load(await old.text()).proxies.length, 3);
  assert.equal((await worker.fetch(new Request("https://sub.example.com/s/" + "0".repeat(64)), env)).status, 404);
  assert.equal((await worker.fetch(new Request("https://sub.example.com/api/subscriptions"), env)).status, 404);
});

test("very long subscriptions retain exact expiry without numeric overflow", async () => {
  const env = { SUBSCRIPTIONS: new MemoryKV() };
  const created = await worker.fetch(request("/api/subscriptions", { links, name: "长期中文订阅", days: "999999999999" }), env);
  assert.equal(created.status, 201);
  const data = await created.json();
  assert.equal(data.automaticExpiry, false);
  assert.equal(data.expiresAt, "按设定保存 999999999999 天");
  const record = [...env.SUBSCRIPTIONS.records.values()][0];
  assert.deepEqual(record.options, {});
  const stored = JSON.parse(record.value);
  assert.equal(stored.name, "长期中文订阅");
  assert.equal(stored.expiresAt.days, "999999999999");
  assert.ok(BigInt(stored.expiresAt.epochSeconds) > BigInt(Number.MAX_SAFE_INTEGER));
  assert.equal(BigInt(stored.expiresAt.epochSeconds) - BigInt(Math.floor(Date.parse(stored.createdAt) / 1000)), 999999999999n * 86400n);
  const response = await worker.fetch(new Request(new URL(data.url)), env);
  assert.equal(response.status, 200);
  assert.equal(decodeURIComponent(response.headers.get("content-disposition").split("''")[1]), "长期中文订阅");
  assert.equal(response.headers.get("subscription-userinfo"), `upload=0; download=0; total=0; expire=${stored.expiresAt.epochSeconds}`);
  assert.equal(yaml.load(await response.text()).proxies.length, 3);
});

test("legacy subscriptions remain readable with a clean default title", async () => {
  const env = { SUBSCRIPTIONS: new MemoryKV() };
  const id = "a".repeat(64);
  await env.SUBSCRIPTIONS.put(`subscription:${id}`, JSON.stringify({ version: 1, yaml: convertText(links).yaml, expiresAt: new Date(Date.now() + 86400000).toISOString() }));
  const response = await worker.fetch(new Request(`https://sub.example.com/s/${id}`), env);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-disposition"), /filename\*=UTF-8''%E6%88%91%E7%9A%84%E8%AE%A2%E9%98%85$/);
});

test("subscription names and expiry are validated by the Worker", async () => {
  const env = { SUBSCRIPTIONS: new MemoryKV() };
  for (const input of [
    { name: "", days: 30 }, { name: "x".repeat(61), days: 30 }, { name: "bad\nname", days: 30 },
    { name: "ok", days: 0 }, { name: "ok", days: "1.5" }, { name: "ok", days: "-1" },
    { name: "ok", days: "1000000000000" }, { name: "ok", days: "1e6" }, { name: "ok", days: "9007199254740993" }
  ]) {
    const response = await worker.fetch(request("/api/subscriptions", { links, ...input }), env);
    assert.equal(response.status, 422, JSON.stringify(input));
  }
  assert.equal(env.SUBSCRIPTIONS.records.size, 0);
  const expired = await worker.fetch(request("/api/subscriptions", { links, name: "过期检查", days: "1" }), env);
  const { id, url } = await expired.json();
  const record = JSON.parse(env.SUBSCRIPTIONS.records.get(`subscription:${id}`).value);
  record.expiresAt.epochSeconds = String(Math.floor(Date.now() / 1000) - 1);
  await env.SUBSCRIPTIONS.put(`subscription:${id}`, JSON.stringify(record), {});
  assert.equal((await worker.fetch(new Request(url), env)).status, 404);
});

test("cross-origin browser requests and wrong content types are rejected", async () => {
  const env = { SUBSCRIPTIONS: new MemoryKV() };
  const crossOrigin = await worker.fetch(request("/api/subscriptions", { links }, { Origin: "https://attacker.example" }), env);
  assert.equal(crossOrigin.status, 403);
  const form = await worker.fetch(new Request("https://sub.example.com/api/subscriptions", { method: "POST", headers: { "Content-Type": "text/plain" }, body: "x" }), env);
  assert.equal(form.status, 415);
  assert.equal(env.SUBSCRIPTIONS.records.size, 0);
});

test("missing KV fails before writing a subscription", async () => {
  const response = await worker.fetch(request("/api/subscriptions", { links }), {});
  assert.equal(response.status, 503);
});
