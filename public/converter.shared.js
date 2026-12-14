/*
 * Port of the local converter's supported, tested URI subset to JavaScript.
 * No outbound fetch: it only converts input strings into config and YAML.
 */


export class ConversionError extends Error {
  constructor(message, line = null) {
    super(message);
    this.name = "ConversionError";
    this.line = line;
  }
}

function fail(message) { throw new ConversionError(message); }
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function base64Decode(value, label) {
  try {
    const normalized = value.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(normalized + "=".repeat((-normalized.length) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
  } catch {
    fail(`${label} 不是有效的 UTF-8 Base64 内容。`);
  }
}

function query(url) {
  const result = {};
  for (const [key, value] of url.searchParams) {
    if (Object.hasOwn(result, key)) fail(`重复参数：${key}。`);
    result[key] = value;
  }
  return result;
}

function port(value) {
  const text = String(value ?? "");
  if (!/^\d{1,5}$/.test(text)) fail("端口必须是 1 到 65535 的整数。");
  const number = Number(text);
  if (number < 1 || number > 65535) fail("端口必须在 1 到 65535 之间。");
  return number;
}

function uuid(value) {
  if (!uuidPattern.test(String(value ?? ""))) fail("账号必须是有效的 UUID。");
  return String(value).toLowerCase();
}

function host(value) {
  if (typeof value !== "string" || !value.trim()) fail("缺少服务器地址。");
  const clean = value.trim();
  if (/[\s@/\\\x00-\x1f]/.test(clean)) fail("服务器地址格式无效。");
  return clean;
}

function bool(params, key) {
  const value = (params[key] ?? "").toLowerCase();
  if (!["", "0", "1", "true", "false"].includes(value)) fail(`${key} 必须是 0、1、true 或 false。`);
  return ["1", "true"].includes(value);
}

function tlsFlag(params) {
  const value = (params.tls ?? "").toLowerCase();
  if (!["", "0", "1", "true", "false", "tls"].includes(value)) fail("tls 参数无效。");
  return ["1", "true", "tls"].includes(value);
}

function addTls(proxy, params, protocol) {
  const security = (params.security ?? (protocol === "trojan" ? "tls" : "none")).toLowerCase();
  const enabled = ["tls", "reality"].includes(security) || tlsFlag(params);
  if (!enabled) {
    if (!["", "none", "0", "false"].includes(security)) fail(`不支持的 security：${security}。`);
    return;
  }
  if (protocol === "trojan") {
    proxy.sni = params.sni ?? params.peer ?? "";
  } else {
    proxy.tls = true;
    if (params.sni || params.peer) proxy.servername = params.sni ?? params.peer;
  }
  if (params.alpn) proxy.alpn = params.alpn.split(",").map(x => x.trim()).filter(Boolean);
  if (bool(params, "allowInsecure") || bool(params, "insecure")) proxy["skip-cert-verify"] = true;
  if (params.fp) proxy["client-fingerprint"] = params.fp;
  if (security === "reality") {
    if (!params.pbk || !/^[A-Za-z0-9_-]{43}=?$/.test(params.pbk)) {
      fail("REALITY pbk 必须是 Base64URL 编码的 32 字节公钥。");
    }
    proxy["reality-opts"] = { "public-key": params.pbk.replace(/=$/, "") };
    if (params.sid) {
      if (!/^[0-9a-f]{1,16}$/i.test(params.sid)) fail("REALITY sid 必须是最多 16 位十六进制字符串。");
      proxy["reality-opts"]["short-id"] = params.sid;
    }
    // Xray spiderX has no mihomo reality-opts equivalent; it is not emitted.
  }
}

function jsonObject(value, label) {
  let parsed;
  try { parsed = JSON.parse(value); } catch { fail(`${label} 必须是 JSON 对象。`); }
  if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") fail(`${label} 必须是 JSON 对象。`);
  return parsed;
}

function addTransport(proxy, params, protocol) {
  let network = (params.type ?? "tcp").toLowerCase();
  if (params.network) {
    const explicit = params.network.toLowerCase();
    if (explicit !== network && network !== "tcp") fail("type 与 network 参数不一致。");
    network = explicit;
  }
  const supported = new Set(["tcp", "ws", "grpc"]);
  if (["vless", "vmess"].includes(protocol)) ["http", "h2"].forEach(x => supported.add(x));
  if (protocol === "vless") ["httpupgrade", "xhttp"].forEach(x => supported.add(x));
  if (!supported.has(network)) fail(`mihomo 的 ${protocol} 不支持该传输方式：${network}。`);
  if (protocol === "trojan" && !proxy.sni && params.host) proxy.sni = params.host;
  if (network === "tcp" && (params.headerType ?? "").toLowerCase() === "http") network = "http";
  if (network === "tcp") {
    if (!["", "none"].includes((params.headerType ?? "none").toLowerCase())) fail(`不支持的 TCP headerType：${params.headerType}。`);
    return;
  }
  proxy.network = network;
  if (network === "ws") {
    const options = { path: params.path ?? "/", headers: {} };
    if (params.host) options.headers.Host = params.host;
    if (params.ed) {
      if (!/^\d+$/.test(params.ed) || Number(params.ed) > 1048576) fail("WebSocket ed 超出支持范围。");
      options["max-early-data"] = Number(params.ed);
      options["early-data-header-name"] = params.eh ?? "Sec-WebSocket-Protocol";
    }
    proxy["ws-opts"] = options;
  } else if (network === "grpc") {
    const service = params.serviceName ?? params.service;
    if (!service) fail("gRPC 缺少 serviceName。");
    if (!["", "gun"].includes((params.mode ?? "gun").toLowerCase())) fail("该 gRPC mode 在 mihomo 中没有等价配置。");
    proxy["grpc-opts"] = { "grpc-service-name": service };
  } else if (network === "http") {
    proxy["http-opts"] = { path: [params.path ?? "/"], headers: params.host ? { Host: [params.host] } : {} };
  } else if (network === "h2") {
    proxy["h2-opts"] = { host: (params.host ?? "").split(",").map(x => x.trim()).filter(Boolean), path: params.path ?? "/" };
  } else if (network === "httpupgrade") {
    const options = { path: params.path ?? "/", "v2ray-http-upgrade": true };
    if (params.host) options.headers = { Host: params.host };
    proxy["ws-opts"] = options;
  } else if (network === "xhttp") {
    const options = { path: params.path ?? "/", mode: params.mode ?? "auto" };
    if (params.host) options.host = params.host;
    if (params.extra) {
      const extra = jsonObject(params.extra, "XHTTP extra");
      if (Object.hasOwn(extra, "downloadSettings") || Object.hasOwn(extra, "download-settings")) {
        fail("XHTTP downloadSettings 请使用独立 downloadSettings 参数。");
      }
      const known = {
        noGRPCHeader: "no-grpc-header", xPaddingBytes: "x-padding-bytes",
        xPaddingObfsMode: "x-padding-obfs-mode", xPaddingKey: "x-padding-key",
        xPaddingHeader: "x-padding-header", xPaddingPlacement: "x-padding-placement",
        xPaddingMethod: "x-padding-method", scMaxEachPostBytes: "sc-max-each-post-bytes",
        scMinPostsIntervalMs: "sc-min-posts-interval-ms", uplinkHTTPMethod: "uplink-http-method",
        sessionPlacement: "session-placement", sessionKey: "session-key",
        sessionTable: "session-table", sessionLength: "session-length",
        seqPlacement: "seq-placement", seqKey: "seq-key",
        uplinkDataPlacement: "uplink-data-placement", uplinkDataKey: "uplink-data-key",
        uplinkChunkSize: "uplink-chunk-size", maxReceiveBufferPerStream: "max-receive-buffer-per-stream",
        xmux: "reuse-settings"
      };
      for (const [key, value] of Object.entries(extra)) {
        if (!Object.hasOwn(known, key)) fail(`暂不支持 XHTTP extra 参数：${key}。`);
        options[known[key]] = value;
      }
    }
    if (params.downloadSettings) options["download-settings"] = jsonObject(params.downloadSettings, "XHTTP downloadSettings");
    proxy["xhttp-opts"] = options;
  }
}

function parseVlessOrTrojan(link) {
  let url;
  try { url = new URL(link); } catch { fail("链接格式无效。"); }
  const protocol = url.protocol.slice(0, -1).toLowerCase();
  const schemeEnd = link.indexOf("://");
  const authority = link.slice(schemeEnd + 3).split(/[/?#]/, 1)[0];
  const at = authority.lastIndexOf("@");
  if (schemeEnd < 0 || at < 1) fail(`${protocol} 链接需要 userinfo@server:port 格式。`);
  const encodedIdentity = authority.slice(0, at);
  let identity;
  try { identity = decodeURIComponent(encodedIdentity); } catch { fail("账号的百分号编码无效。"); }
  if (encodedIdentity.includes(":")) fail(`${protocol} 账号中的冒号必须使用百分号编码。`);
  const server = host(url.hostname);
  const endpoint = port(url.port);
  const name = url.hash ? decodeURIComponent(url.hash.slice(1)).trim() : `${protocol.toUpperCase()} ${server}:${endpoint}`;
  const proxy = { name, type: protocol, server, port: endpoint, udp: true };
  const params = query(url);
  if (protocol === "vless") {
    proxy.uuid = uuid(identity);
    if ((params.encryption ?? "none") !== "none") proxy.encryption = params.encryption;
    if (params.flow) proxy.flow = params.flow;
    if (params.packetEncoding) {
      const encoding = params.packetEncoding.toLowerCase();
      if (!["packetaddr", "xudp"].includes(encoding)) fail(`不支持的 packetEncoding：${encoding}。`);
      proxy["packet-encoding"] = encoding;
    }
  } else {
    if (/[\x00-\x1f]/.test(identity)) fail("Trojan 密码包含控制字符。");
    proxy.password = identity;
  }
  addTls(proxy, params, protocol);
  addTransport(proxy, params, protocol);
  return proxy;
}

function parseVmess(link) {
  let config;
  try { config = JSON.parse(base64Decode(link.slice(8), "VMess 链接")); } catch (error) {
    if (error instanceof ConversionError) throw error;
    fail("VMess 必须是 Base64 编码的 JSON 对象。");
  }
  if (!config || Array.isArray(config) || typeof config !== "object") fail("VMess JSON 必须是对象。");
  const server = host(config.add);
  const cipher = String(config.scy ?? config.cipher ?? "auto").toLowerCase();
  if (!["auto", "aes-128-gcm", "chacha20-poly1305", "none", "zero"].includes(cipher)) fail(`不支持的 VMess cipher：${cipher}。`);
  const aid = Number(config.aid ?? 0);
  if (!Number.isInteger(aid) || aid < 0 || aid > 65535) fail("VMess aid 必须是 0 到 65535 的整数。");
  const proxy = {
    name: String(config.ps || `VMess ${server}:${config.port ?? ""}`),
    type: "vmess", server, port: port(config.port), uuid: uuid(config.id), alterId: aid, cipher, udp: true
  };
  const params = { type: String(config.net ?? "tcp").toLowerCase() };
  for (const key of ["host", "path", "sni", "alpn", "fp"]) {
    if (config[key] !== undefined && config[key] !== null && config[key] !== "") params[key] = String(config[key]);
  }
  if (["tls", "1", "true"].includes(String(config.tls ?? "").toLowerCase())) params.security = "tls";
  if (["1", "true"].includes(String(config.allowInsecure ?? "").toLowerCase())) params.allowInsecure = "1";
  if (params.type === "tcp" && !["", "none"].includes(String(config.type ?? "none").toLowerCase())) {
    if (String(config.type).toLowerCase() !== "http") fail(`不支持的 VMess TCP 伪装：${config.type}。`);
    params.headerType = "http";
  }
  if (config.wsSettings && typeof config.wsSettings === "object" && !Array.isArray(config.wsSettings)) {
    if (config.wsSettings.path) params.path = String(config.wsSettings.path);
    const headers = config.wsSettings.headers;
    if (headers && typeof headers === "object" && headers.Host) params.host = String(headers.Host);
  }
  if (config.grpcSettings && typeof config.grpcSettings === "object" && config.grpcSettings.serviceName) {
    params.serviceName = String(config.grpcSettings.serviceName);
  }
  if (config.httpSettings && typeof config.httpSettings === "object" && !Array.isArray(config.httpSettings)) {
    if (config.httpSettings.path) params.path = String(config.httpSettings.path);
    if (config.httpSettings.host) params.host = Array.isArray(config.httpSettings.host) ? config.httpSettings.host.join(",") : String(config.httpSettings.host);
  }
  addTls(proxy, params, "vmess");
  addTransport(proxy, params, "vmess");
  return proxy;
}

export function parseLink(link) {
  if (typeof link !== "string") fail("链接必须是字符串。");
  link = link.trim();
  if (!link || /[\r\n\x00]/.test(link)) fail("每条链接必须独占一行，且不能包含控制字符。");
  if (link.length > 16384) fail("单条链接不能超过 16384 个字符。");
  const protocol = link.slice(0, link.indexOf(":")).toLowerCase();
  if (protocol === "vmess") return parseVmess(link);
  if (["vless", "trojan"].includes(protocol)) return parseVlessOrTrojan(link);
  fail(`不支持的协议：${protocol || "缺少协议"}。`);
}

export function parseLinks(text) {
  if (typeof text !== "string") fail("节点输入必须是文本。");
  if (text.length > 262144) fail("节点输入不能超过 256 KiB。");
  const proxies = [], errors = [], names = new Set();
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    try {
      const proxy = parseLink(line);
      const base = String(proxy.name).trim() || "Unnamed proxy";
      let name = base, suffix = 2;
      while (names.has(name)) name = `${base} (${suffix++})`;
      proxy.name = name;
      names.add(name);
      proxies.push(proxy);
    } catch (error) {
      if (!(error instanceof ConversionError)) throw error;
      errors.push({ line: index + 1, message: error.message });
    }
  }
  if (!proxies.length) fail(errors.length ? `没有可转换的节点。\n${errors.map(e => `第 ${e.line} 行：${e.message}`).join("\n")}` : "请粘贴至少一个节点链接。");
  if (proxies.length > 100) fail("每个订阅最多支持 100 个节点。");
  return { proxies, errors };
}

function scalar(value) {
  if (typeof value === "string") return JSON.stringify(value);
  if (value === true) return "true";
  if (value === false) return "false";
  if (value === null) return "null";
  if (["number", "bigint"].includes(typeof value)) return String(value);
  throw new TypeError("Unsupported YAML scalar");
}

function yaml(value, indent = 0) {
  const pad = " ".repeat(indent);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const lines = [];
    for (const [key, item] of Object.entries(value)) {
      if (item && typeof item === "object") {
        if (!Object.keys(item).length) lines.push(`${pad}${scalar(key)}: ${Array.isArray(item) ? "[]" : "{}"}`);
        else lines.push(`${pad}${scalar(key)}:`, ...yaml(item, indent + 2));
      } else lines.push(`${pad}${scalar(key)}: ${scalar(item)}`);
    }
    return lines.length ? lines : [pad + "{}"];
  }
  if (Array.isArray(value)) {
    const lines = [];
    for (const item of value) {
      if (item && typeof item === "object" && Object.keys(item).length) {
        const child = yaml(item, indent + 2);
        lines.push(pad + "- " + child[0].trimStart(), ...child.slice(1));
      } else if (item && typeof item === "object") lines.push(pad + `- ${Array.isArray(item) ? "[]" : "{}"}`);
      else lines.push(pad + "- " + scalar(item));
    }
    return lines.length ? lines : [pad + "[]"];
  }
  return [pad + scalar(value)];
}

export function dumpYaml(value) { return yaml(value).join("\n") + "\n"; }

export function buildSubscription(proxies) {
  const names = proxies.map(proxy => proxy.name);
  return {
    "mixed-port": 7890, "allow-lan": false, mode: "rule", "log-level": "info", ipv6: true,
    proxies,
    "proxy-groups": [
      { name: "PROXY", type: "select", proxies: ["AUTO", ...names, "DIRECT"] },
      { name: "AUTO", type: "url-test", url: "https://www.gstatic.com/generate_204", interval: 300, tolerance: 50, proxies: names }
    ],
    rules: ["MATCH,PROXY"]
  };
}

export function convertText(text) {
  const result = parseLinks(text);
  return { ...result, yaml: dumpYaml(buildSubscription(result.proxies)) };
}
