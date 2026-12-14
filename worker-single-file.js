/*
 * NodeLink 单文件版 | VLESS / VMess / Trojan -> mihomo
 * 直接全选本文件，粘贴到 Cloudflare Workers 编辑器并部署。
 * 生成订阅前，创建 KV 命名空间，并绑定变量名 SUBSCRIPTIONS。
 * 未绑定 KV 时仍可在页面转换、预览和下载 YAML。
 * 不代理 GitHub 或任意网址，不连接节点服务器。
 */

const PAGE_HTML = "<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <meta name=\"color-scheme\" content=\"dark\">\n  <meta name=\"description\" content=\"在自己的 Cloudflare Workers 上将 VLESS、VMess、Trojan 转换为 mihomo 配置与订阅。\">\n  <title>NodeLink · mihomo 订阅工作台</title>\n  <link rel=\"icon\" href=\"data:,\">\n  <style>\n:root {\n  color-scheme: dark;\n  --bg: #080b13;\n  --surface: #101521;\n  --surface-raised: #151b2a;\n  --surface-input: #0b101b;\n  --text: #f1f5f9;\n  --text-secondary: #a2adbf;\n  --muted: #79869c;\n  --border: #263145;\n  --accent: #72e6b1;\n  --accent-hover: #96f0c7;\n  --on-accent: #09281d;\n  --danger: #fca5a5;\n  --focus: #b2f4d5;\n  --font-sans: \"IBM Plex Sans\", \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif;\n  --font-mono: \"JetBrains Mono\", \"Cascadia Code\", Consolas, monospace;\n}\n\n* { box-sizing: border-box; }\nbody { margin: 0; min-width: 320px; background: var(--bg); color: var(--text); font: 16px/1.65 var(--font-sans); }\nbody::before { content: \"\"; position: fixed; inset: 0; z-index: -1; pointer-events: none; background: radial-gradient(ellipse 60% 34% at 58% 0%, #172b2a66, transparent); }\nbutton, input, textarea, select { font: inherit; }\nbutton, select { cursor: pointer; }\nbutton { color: inherit; }\nbutton:disabled { cursor: not-allowed; opacity: .45; }\nbutton:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, summary:focus-visible, pre:focus-visible { outline: 2px solid var(--focus); outline-offset: 4px; }\na { color: inherit; text-decoration: none; }\nsvg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; flex: 0 0 auto; }\n.icon-definitions { position: absolute; width: 0; height: 0; overflow: hidden; }\n[hidden] { display: none !important; }\n.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n\n.site-header { max-width: 1280px; min-height: 84px; margin: 0 auto; padding: 0 36px; display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid var(--border); }\n.brand { display: inline-flex; gap: 11px; align-items: center; font-size: 22px; font-weight: 650; letter-spacing: -.6px; min-height: 44px; }\n.brand-mark { display: grid; place-items: center; width: 33px; height: 33px; border-radius: 9px; color: var(--accent); border: 1px solid #426255; background: #142a24; }\n.brand-mark svg { width: 21px; height: 21px; }\n.brand-dot { color: var(--accent); }\n.brand-badge { color: var(--muted); font: 10px var(--font-mono); letter-spacing: 1px; border: 1px solid var(--border); border-radius: 4px; padding: 3px 5px; margin-left: 3px; }\n.header-meta { display: flex; align-items: center; gap: 8px; color: var(--text-secondary); font-size: 13px; }\n.status-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 8px #72e6b133; }\n.status-dot.neutral { background: var(--muted); box-shadow: none; }\n\nmain { max-width: 1280px; margin: 0 auto; padding: 0 36px; }\n.intro { display: flex; align-items: flex-end; justify-content: space-between; gap: 32px; padding: 57px 0 38px; }\n.eyebrow { color: var(--accent); font: 11px/1.5 var(--font-mono); letter-spacing: 2px; margin: 0 0 13px; }\nh1 { font-size: clamp(31px, 3.6vw, 45px); line-height: 1.3; letter-spacing: -1.5px; font-weight: 650; margin: 0; }\nh1 span { color: var(--accent); }\n.intro-copy { color: var(--text-secondary); font-size: 15px; line-height: 1.9; margin: 16px 0 0; }\n.privacy-note { display: flex; gap: 12px; align-items: center; flex: 0 0 auto; padding: 14px 18px; border: 1px solid #2a4139; border-radius: 10px; background: #111d1e; margin-bottom: 3px; }\n.privacy-note > svg { color: var(--accent); width: 25px; height: 25px; }\n.privacy-note strong, .privacy-note span { display: block; }\n.privacy-note strong { font-size: 13px; font-weight: 600; }\n.privacy-note span { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }\n\n.workspace { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }\n.panel { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); overflow: hidden; min-width: 0; }\n.panel-heading { height: 61px; padding: 0 21px; display: flex; justify-content: space-between; gap: 10px; align-items: center; border-bottom: 1px solid var(--border); }\n.panel-title { display: flex; gap: 10px; align-items: center; }\n.panel-title > svg { color: var(--text-secondary); width: 18px; height: 18px; }\n.panel-title > svg, .privacy-note > svg, .field-help svg, .result-warning svg, .icon-label svg, .icon-button svg, summary svg { pointer-events: none; }\nh2 { font-size: 16px; margin: 0; font-weight: 600; }\n.panel-title h2 { font-size: 14px; }\n.count-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 20px; padding: 0 5px; background: var(--surface-raised); color: var(--text-secondary); border-radius: 5px; font: 11px var(--font-mono); }\n.format-label { font: 10px var(--font-mono); letter-spacing: 1px; color: var(--muted); border: 1px solid var(--border); padding: 1px 5px; border-radius: 4px; }\n.panel-actions { display: flex; align-items: center; gap: 10px; }\n.text-button { border: 0; background: none; min-height: 44px; padding: 8px 4px; font-size: 12px; color: var(--text-secondary); transition: color .18s; }\n.text-button:hover:not(:disabled) { color: var(--accent); }\n.icon-label { display: inline-flex; gap: 6px; align-items: center; }\n.icon-label svg { width: 15px; height: 15px; }\n.action-divider { width: 1px; height: 14px; background: var(--border); }\n.icon-button { border: 0; background: transparent; display: inline-flex; justify-content: center; align-items: center; min-width: 44px; min-height: 44px; padding: 10px; color: var(--muted); border-radius: 6px; transition: color .18s, background .18s; }\n.icon-button:hover { color: var(--danger); background: #ef444410; }\n.icon-button svg { width: 16px; height: 16px; }\n.editor-body { padding: 19px 21px 14px; }\n.field-label { display: block; font-size: 12px; color: var(--text-secondary); margin-bottom: 8px; }\ntextarea { width: 100%; height: 298px; resize: vertical; min-height: 150px; max-height: 600px; display: block; padding: 15px; color: #cbd5e1; caret-color: var(--accent); background: var(--surface-input); border: 1px solid var(--border); border-radius: 7px; font: 12px/1.9 var(--font-mono); transition: border-color .18s; }\ntextarea::placeholder { color: #697990; opacity: 1; }\ntextarea:hover { border-color: #3b4b63; }\ntextarea[aria-invalid=\"true\"] { border-color: var(--danger); }\n.field-help { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--muted); margin: 11px 0 0; }\n.field-help svg { width: 13px; height: 13px; }\n.field-error { color: var(--danger); font-size: 12px; white-space: pre-line; margin: 10px 0 0; }\n.editor-footer, .preview-footer { min-height: 48px; display: flex; align-items: center; justify-content: space-between; gap: 8px; border-top: 1px solid var(--border); padding: 0 21px; color: var(--muted); font-size: 10px; }\n.protocols { display: flex; gap: 7px; }\n.protocols span { padding: 3px 6px; border: 1px solid var(--border); border-radius: 4px; color: var(--text-secondary); font: 9px var(--font-mono); letter-spacing: .4px; }\n.code-window { height: 354px; background: var(--surface-input); margin: 0 21px; border: 1px solid var(--border); border-radius: 7px; overflow: hidden; position: relative; }\n.preview-empty { height: 100%; display: flex; align-items: center; justify-content: center; flex-direction: column; color: var(--muted); }\n.preview-empty svg { width: 34px; height: 34px; stroke-width: 1.1; color: #4f6076; margin-bottom: 12px; }\n.preview-empty p { font-size: 13px; color: var(--text-secondary); margin: 0; }\n.preview-empty span { font-size: 11px; margin-top: 4px; }\npre { margin: 0; height: 100%; overflow: auto; padding: 18px; font: 11px/1.75 var(--font-mono); color: #c4d0e1; tab-size: 2; }\n.preview-footer { border: 0; min-height: 52px; }\n.preview-footer > span:first-child { display: inline-flex; gap: 7px; align-items: center; }\n.preview-footer .status-dot { width: 5px; height: 5px; }\n\n.generate-section { margin-top: 24px; padding: 26px; border: 1px solid var(--border); border-radius: 12px; background: linear-gradient(110deg, #101821, #101521); }\n.section-heading { display: flex; gap: 14px; align-items: center; }\n.step-number { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid #355a4a; color: var(--accent); border-radius: 8px; font: 12px var(--font-mono); background: #12221c; }\n.section-heading p { margin: 3px 0 0; color: var(--text-secondary); font-size: 12px; }\n.storage-status { margin-top: 18px; color: var(--text-secondary); font-size: 12px; }\n.storage-status strong { color: var(--accent); font-weight: 500; }\n.storage-status code { font-family: var(--font-mono); color: var(--text); }\n.generate-controls { display: flex; align-items: flex-end; gap: 16px; margin-top: 22px; }\n.subscription-setting { flex: 1 1 0; min-width: 0; max-width: 300px; }\n.subscription-setting .field-label { margin-bottom: 6px; font-size: 12px; }\n.setting-input { display: block; width: 100%; height: 46px; padding: 8px 13px; border: 1px solid #3a485d; border-radius: 6px; background: var(--surface-input); color: var(--text); font-size: 14px; transition: border-color .18s; }\n.setting-input:hover { border-color: #526781; }\n.days-input { font-family: var(--font-mono); font-size: 13px; }\n.expiry-setting { flex: 0 1 250px; }\n.settings-help { margin: 10px 0 0; color: var(--muted); font-size: 11px; }\n.primary-button { min-height: 46px; margin-left: auto; display: inline-flex; gap: 30px; align-items: center; justify-content: center; border: 1px solid var(--accent); border-radius: 7px; background: var(--accent); color: var(--on-accent); padding: 10px 19px; font-weight: 650; font-size: 14px; transition: background .18s, transform .18s; }\n.primary-button svg { width: 17px; height: 17px; }\n.primary-button:hover:not(:disabled) { background: var(--accent-hover); }\n.primary-button:active:not(:disabled) { transform: translateY(1px); }\n.primary-button.loading svg { animation: pulse 1s infinite alternate; }\n.form-alert { margin-top: 18px; padding: 12px 15px; border: 1px solid #713e4b; border-radius: 7px; background: #351c26; color: #fecdd3; font-size: 13px; white-space: pre-line; }\n.subscription-result { margin-top: 24px; border-top: 1px solid var(--border); padding-top: 22px; animation: appear .25s ease-out; }\n.result-heading { display: flex; gap: 12px; align-items: center; margin-bottom: 18px; }\n.success-icon { color: var(--accent); width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: #17382b; }\n.result-heading h3 { font-size: 15px; margin: 0; font-weight: 600; }\n.result-heading p { margin: 2px 0 0; font-size: 12px; color: var(--text-secondary); }\n.ready-badge { margin-left: auto; font: 10px var(--font-mono); letter-spacing: 1.5px; color: var(--accent); }\n.subscription-field { display: flex; padding: 5px; border: 1px solid #3b5e50; background: #0b1614; border-radius: 8px; gap: 8px; }\n.subscription-field input { min-width: 0; flex: 1; height: 42px; padding: 0 13px; color: #b9e6d1; background: transparent; border: 0; font: 12px var(--font-mono); }\n.subscription-field input:focus-visible { outline-offset: 0; }\n.copy-button { display: flex; align-items: center; justify-content: center; gap: 7px; border: 0; border-radius: 5px; background: #203c31; color: var(--accent); font-size: 12px; min-width: 106px; min-height: 44px; transition: background .18s; }\n.copy-button:hover { background: #2b5040; }\n.copy-button svg { width: 16px; height: 16px; }\n.result-warning { display: flex; align-items: flex-start; gap: 6px; color: var(--text-secondary); font-size: 11px; margin: 12px 0 0; }\n.result-warning svg { width: 13px; height: 13px; margin-top: 3px; }\n\n.details-section { margin: 38px 0 48px; border-top: 1px solid var(--border); }\ndetails { border-bottom: 1px solid var(--border); }\nsummary { min-height: 59px; display: flex; justify-content: space-between; align-items: center; gap: 16px; font-size: 13px; color: var(--text-secondary); cursor: pointer; list-style: none; }\nsummary::-webkit-details-marker { display: none; }\nsummary svg { width: 16px; height: 16px; color: var(--muted); transition: transform .18s; }\ndetails[open] summary { color: var(--text); }\ndetails[open] summary svg { transform: rotate(45deg); }\n.details-content { max-width: 900px; padding: 0 0 18px; color: var(--text-secondary); font-size: 13px; }\n.details-content p { margin: 8px 0; }\n.details-content ol { margin: 8px 0; padding-left: 22px; }\nfooter { max-width: 1280px; padding: 24px 36px 32px; margin: 0 auto; border-top: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 20px; color: var(--muted); font-size: 11px; }\n.brand-footer { color: var(--text-secondary); font-weight: 600; margin-right: 8px; }\n.toast { position: fixed; z-index: 2; bottom: 26px; left: 50%; transform: translateX(-50%); max-width: calc(100% - 32px); background: #e5f8ef; color: #103627; padding: 12px 20px; border-radius: 8px; box-shadow: 0 6px 28px #0008; font-size: 13px; }\n.noscript { margin: 24px; padding: 20px; color: var(--danger); border: 1px solid var(--danger); }\n@keyframes appear { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }\n@keyframes pulse { from { opacity: .3; } to { opacity: 1; } }\n\n@media (min-width: 1450px) {\n  .site-header, main, footer { max-width: 1350px; }\n  .intro { padding-top: 64px; }\n}\n@media (max-width: 1020px) {\n  .intro { align-items: flex-start; flex-direction: column; gap: 22px; padding: 42px 0 28px; }\n  .privacy-note { margin: 0; }\n  .workspace { grid-template-columns: 1fr; }\n  .code-window { height: 350px; }\n}\n@media (max-width: 700px) {\n  .site-header, main, footer { padding-left: 20px; padding-right: 20px; }\n  .site-header { min-height: 72px; }\n  .header-meta { font-size: 11px; }\n  .brand-badge { display: none; }\n  h1 { letter-spacing: -.7px; }\n  .intro-copy br { display: none; }\n  .intro { padding-top: 34px; }\n  .panel-heading { padding-left: 16px; padding-right: 16px; }\n  .editor-body { padding: 15px 16px 12px; }\n  textarea { height: 220px; }\n  .code-window { margin: 15px 16px 0; height: 300px; }\n  .editor-footer, .preview-footer { padding-left: 16px; padding-right: 16px; }\n  .generate-section { padding: 20px 17px; }\n  .section-heading { align-items: flex-start; }\n  .section-heading p { font-size: 12px; }\n  .generate-controls { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }\n  .subscription-setting { max-width: none; width: 100%; }\n  .expiry-setting { width: 100%; }\n  .primary-button { grid-column: 1 / -1; width: 100%; margin-left: 0; }\n  .subscription-field { flex-direction: column; }\n  .subscription-field input { font-size: 11px; }\n  .copy-button { min-height: 44px; }\n  footer { align-items: flex-start; flex-direction: column; gap: 6px; }\n}\n@media (max-width: 400px) {\n  .header-meta { font-size: 0; gap: 0; }\n  .header-meta .status-dot { width: 8px; height: 8px; }\n  .site-header, main, footer { padding-left: 16px; padding-right: 16px; }\n  h1 { font-size: 29px; }\n  h1 span { display: block; }\n  .panel-actions { gap: 2px; }\n  .editor-footer > span:last-child { display: none; }\n  .ready-badge { display: none; }\n}\n@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }\n}\n\n</style>\n  <script type=\"module\">\n/*\n * Port of the local converter's supported, tested URI subset to JavaScript.\n * No outbound fetch: it only converts input strings into config and YAML.\n */\n\n\nexport class ConversionError extends Error {\n  constructor(message, line = null) {\n    super(message);\n    this.name = \"ConversionError\";\n    this.line = line;\n  }\n}\n\nfunction fail(message) { throw new ConversionError(message); }\nconst uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;\n\nfunction base64Decode(value, label) {\n  try {\n    const normalized = value.replace(/\\s/g, \"\").replace(/-/g, \"+\").replace(/_/g, \"/\");\n    const binary = atob(normalized + \"=\".repeat((-normalized.length) % 4));\n    return new TextDecoder(\"utf-8\", { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)));\n  } catch {\n    fail(`${label} 不是有效的 UTF-8 Base64 内容。`);\n  }\n}\n\nfunction query(url) {\n  const result = {};\n  for (const [key, value] of url.searchParams) {\n    if (Object.hasOwn(result, key)) fail(`重复参数：${key}。`);\n    result[key] = value;\n  }\n  return result;\n}\n\nfunction port(value) {\n  const text = String(value ?? \"\");\n  if (!/^\\d{1,5}$/.test(text)) fail(\"端口必须是 1 到 65535 的整数。\");\n  const number = Number(text);\n  if (number < 1 || number > 65535) fail(\"端口必须在 1 到 65535 之间。\");\n  return number;\n}\n\nfunction uuid(value) {\n  if (!uuidPattern.test(String(value ?? \"\"))) fail(\"账号必须是有效的 UUID。\");\n  return String(value).toLowerCase();\n}\n\nfunction host(value) {\n  if (typeof value !== \"string\" || !value.trim()) fail(\"缺少服务器地址。\");\n  const clean = value.trim();\n  if (/[\\s@/\\\\\\x00-\\x1f]/.test(clean)) fail(\"服务器地址格式无效。\");\n  return clean;\n}\n\nfunction bool(params, key) {\n  const value = (params[key] ?? \"\").toLowerCase();\n  if (![\"\", \"0\", \"1\", \"true\", \"false\"].includes(value)) fail(`${key} 必须是 0、1、true 或 false。`);\n  return [\"1\", \"true\"].includes(value);\n}\n\nfunction tlsFlag(params) {\n  const value = (params.tls ?? \"\").toLowerCase();\n  if (![\"\", \"0\", \"1\", \"true\", \"false\", \"tls\"].includes(value)) fail(\"tls 参数无效。\");\n  return [\"1\", \"true\", \"tls\"].includes(value);\n}\n\nfunction addTls(proxy, params, protocol) {\n  const security = (params.security ?? (protocol === \"trojan\" ? \"tls\" : \"none\")).toLowerCase();\n  const enabled = [\"tls\", \"reality\"].includes(security) || tlsFlag(params);\n  if (!enabled) {\n    if (![\"\", \"none\", \"0\", \"false\"].includes(security)) fail(`不支持的 security：${security}。`);\n    return;\n  }\n  if (protocol === \"trojan\") {\n    proxy.sni = params.sni ?? params.peer ?? \"\";\n  } else {\n    proxy.tls = true;\n    if (params.sni || params.peer) proxy.servername = params.sni ?? params.peer;\n  }\n  if (params.alpn) proxy.alpn = params.alpn.split(\",\").map(x => x.trim()).filter(Boolean);\n  if (bool(params, \"allowInsecure\") || bool(params, \"insecure\")) proxy[\"skip-cert-verify\"] = true;\n  if (params.fp) proxy[\"client-fingerprint\"] = params.fp;\n  if (security === \"reality\") {\n    if (!params.pbk || !/^[A-Za-z0-9_-]{43}=?$/.test(params.pbk)) {\n      fail(\"REALITY pbk 必须是 Base64URL 编码的 32 字节公钥。\");\n    }\n    proxy[\"reality-opts\"] = { \"public-key\": params.pbk.replace(/=$/, \"\") };\n    if (params.sid) {\n      if (!/^[0-9a-f]{1,16}$/i.test(params.sid)) fail(\"REALITY sid 必须是最多 16 位十六进制字符串。\");\n      proxy[\"reality-opts\"][\"short-id\"] = params.sid;\n    }\n    // Xray spiderX has no mihomo reality-opts equivalent; it is not emitted.\n  }\n}\n\nfunction jsonObject(value, label) {\n  let parsed;\n  try { parsed = JSON.parse(value); } catch { fail(`${label} 必须是 JSON 对象。`); }\n  if (!parsed || Array.isArray(parsed) || typeof parsed !== \"object\") fail(`${label} 必须是 JSON 对象。`);\n  return parsed;\n}\n\nfunction addTransport(proxy, params, protocol) {\n  let network = (params.type ?? \"tcp\").toLowerCase();\n  if (params.network) {\n    const explicit = params.network.toLowerCase();\n    if (explicit !== network && network !== \"tcp\") fail(\"type 与 network 参数不一致。\");\n    network = explicit;\n  }\n  const supported = new Set([\"tcp\", \"ws\", \"grpc\"]);\n  if ([\"vless\", \"vmess\"].includes(protocol)) [\"http\", \"h2\"].forEach(x => supported.add(x));\n  if (protocol === \"vless\") [\"httpupgrade\", \"xhttp\"].forEach(x => supported.add(x));\n  if (!supported.has(network)) fail(`mihomo 的 ${protocol} 不支持该传输方式：${network}。`);\n  if (protocol === \"trojan\" && !proxy.sni && params.host) proxy.sni = params.host;\n  if (network === \"tcp\" && (params.headerType ?? \"\").toLowerCase() === \"http\") network = \"http\";\n  if (network === \"tcp\") {\n    if (![\"\", \"none\"].includes((params.headerType ?? \"none\").toLowerCase())) fail(`不支持的 TCP headerType：${params.headerType}。`);\n    return;\n  }\n  proxy.network = network;\n  if (network === \"ws\") {\n    const options = { path: params.path ?? \"/\", headers: {} };\n    if (params.host) options.headers.Host = params.host;\n    if (params.ed) {\n      if (!/^\\d+$/.test(params.ed) || Number(params.ed) > 1048576) fail(\"WebSocket ed 超出支持范围。\");\n      options[\"max-early-data\"] = Number(params.ed);\n      options[\"early-data-header-name\"] = params.eh ?? \"Sec-WebSocket-Protocol\";\n    }\n    proxy[\"ws-opts\"] = options;\n  } else if (network === \"grpc\") {\n    const service = params.serviceName ?? params.service;\n    if (!service) fail(\"gRPC 缺少 serviceName。\");\n    if (![\"\", \"gun\"].includes((params.mode ?? \"gun\").toLowerCase())) fail(\"该 gRPC mode 在 mihomo 中没有等价配置。\");\n    proxy[\"grpc-opts\"] = { \"grpc-service-name\": service };\n  } else if (network === \"http\") {\n    proxy[\"http-opts\"] = { path: [params.path ?? \"/\"], headers: params.host ? { Host: [params.host] } : {} };\n  } else if (network === \"h2\") {\n    proxy[\"h2-opts\"] = { host: (params.host ?? \"\").split(\",\").map(x => x.trim()).filter(Boolean), path: params.path ?? \"/\" };\n  } else if (network === \"httpupgrade\") {\n    const options = { path: params.path ?? \"/\", \"v2ray-http-upgrade\": true };\n    if (params.host) options.headers = { Host: params.host };\n    proxy[\"ws-opts\"] = options;\n  } else if (network === \"xhttp\") {\n    const options = { path: params.path ?? \"/\", mode: params.mode ?? \"auto\" };\n    if (params.host) options.host = params.host;\n    if (params.extra) {\n      const extra = jsonObject(params.extra, \"XHTTP extra\");\n      if (Object.hasOwn(extra, \"downloadSettings\") || Object.hasOwn(extra, \"download-settings\")) {\n        fail(\"XHTTP downloadSettings 请使用独立 downloadSettings 参数。\");\n      }\n      const known = {\n        noGRPCHeader: \"no-grpc-header\", xPaddingBytes: \"x-padding-bytes\",\n        xPaddingObfsMode: \"x-padding-obfs-mode\", xPaddingKey: \"x-padding-key\",\n        xPaddingHeader: \"x-padding-header\", xPaddingPlacement: \"x-padding-placement\",\n        xPaddingMethod: \"x-padding-method\", scMaxEachPostBytes: \"sc-max-each-post-bytes\",\n        scMinPostsIntervalMs: \"sc-min-posts-interval-ms\", uplinkHTTPMethod: \"uplink-http-method\",\n        sessionPlacement: \"session-placement\", sessionKey: \"session-key\",\n        sessionTable: \"session-table\", sessionLength: \"session-length\",\n        seqPlacement: \"seq-placement\", seqKey: \"seq-key\",\n        uplinkDataPlacement: \"uplink-data-placement\", uplinkDataKey: \"uplink-data-key\",\n        uplinkChunkSize: \"uplink-chunk-size\", maxReceiveBufferPerStream: \"max-receive-buffer-per-stream\",\n        xmux: \"reuse-settings\"\n      };\n      for (const [key, value] of Object.entries(extra)) {\n        if (!Object.hasOwn(known, key)) fail(`暂不支持 XHTTP extra 参数：${key}。`);\n        options[known[key]] = value;\n      }\n    }\n    if (params.downloadSettings) options[\"download-settings\"] = jsonObject(params.downloadSettings, \"XHTTP downloadSettings\");\n    proxy[\"xhttp-opts\"] = options;\n  }\n}\n\nfunction parseVlessOrTrojan(link) {\n  let url;\n  try { url = new URL(link); } catch { fail(\"链接格式无效。\"); }\n  const protocol = url.protocol.slice(0, -1).toLowerCase();\n  const schemeEnd = link.indexOf(\"://\");\n  const authority = link.slice(schemeEnd + 3).split(/[/?#]/, 1)[0];\n  const at = authority.lastIndexOf(\"@\");\n  if (schemeEnd < 0 || at < 1) fail(`${protocol} 链接需要 userinfo@server:port 格式。`);\n  const encodedIdentity = authority.slice(0, at);\n  let identity;\n  try { identity = decodeURIComponent(encodedIdentity); } catch { fail(\"账号的百分号编码无效。\"); }\n  if (encodedIdentity.includes(\":\")) fail(`${protocol} 账号中的冒号必须使用百分号编码。`);\n  const server = host(url.hostname);\n  const endpoint = port(url.port);\n  const name = url.hash ? decodeURIComponent(url.hash.slice(1)).trim() : `${protocol.toUpperCase()} ${server}:${endpoint}`;\n  const proxy = { name, type: protocol, server, port: endpoint, udp: true };\n  const params = query(url);\n  if (protocol === \"vless\") {\n    proxy.uuid = uuid(identity);\n    if ((params.encryption ?? \"none\") !== \"none\") proxy.encryption = params.encryption;\n    if (params.flow) proxy.flow = params.flow;\n    if (params.packetEncoding) {\n      const encoding = params.packetEncoding.toLowerCase();\n      if (![\"packetaddr\", \"xudp\"].includes(encoding)) fail(`不支持的 packetEncoding：${encoding}。`);\n      proxy[\"packet-encoding\"] = encoding;\n    }\n  } else {\n    if (/[\\x00-\\x1f]/.test(identity)) fail(\"Trojan 密码包含控制字符。\");\n    proxy.password = identity;\n  }\n  addTls(proxy, params, protocol);\n  addTransport(proxy, params, protocol);\n  return proxy;\n}\n\nfunction parseVmess(link) {\n  let config;\n  try { config = JSON.parse(base64Decode(link.slice(8), \"VMess 链接\")); } catch (error) {\n    if (error instanceof ConversionError) throw error;\n    fail(\"VMess 必须是 Base64 编码的 JSON 对象。\");\n  }\n  if (!config || Array.isArray(config) || typeof config !== \"object\") fail(\"VMess JSON 必须是对象。\");\n  const server = host(config.add);\n  const cipher = String(config.scy ?? config.cipher ?? \"auto\").toLowerCase();\n  if (![\"auto\", \"aes-128-gcm\", \"chacha20-poly1305\", \"none\", \"zero\"].includes(cipher)) fail(`不支持的 VMess cipher：${cipher}。`);\n  const aid = Number(config.aid ?? 0);\n  if (!Number.isInteger(aid) || aid < 0 || aid > 65535) fail(\"VMess aid 必须是 0 到 65535 的整数。\");\n  const proxy = {\n    name: String(config.ps || `VMess ${server}:${config.port ?? \"\"}`),\n    type: \"vmess\", server, port: port(config.port), uuid: uuid(config.id), alterId: aid, cipher, udp: true\n  };\n  const params = { type: String(config.net ?? \"tcp\").toLowerCase() };\n  for (const key of [\"host\", \"path\", \"sni\", \"alpn\", \"fp\"]) {\n    if (config[key] !== undefined && config[key] !== null && config[key] !== \"\") params[key] = String(config[key]);\n  }\n  if ([\"tls\", \"1\", \"true\"].includes(String(config.tls ?? \"\").toLowerCase())) params.security = \"tls\";\n  if ([\"1\", \"true\"].includes(String(config.allowInsecure ?? \"\").toLowerCase())) params.allowInsecure = \"1\";\n  if (params.type === \"tcp\" && ![\"\", \"none\"].includes(String(config.type ?? \"none\").toLowerCase())) {\n    if (String(config.type).toLowerCase() !== \"http\") fail(`不支持的 VMess TCP 伪装：${config.type}。`);\n    params.headerType = \"http\";\n  }\n  if (config.wsSettings && typeof config.wsSettings === \"object\" && !Array.isArray(config.wsSettings)) {\n    if (config.wsSettings.path) params.path = String(config.wsSettings.path);\n    const headers = config.wsSettings.headers;\n    if (headers && typeof headers === \"object\" && headers.Host) params.host = String(headers.Host);\n  }\n  if (config.grpcSettings && typeof config.grpcSettings === \"object\" && config.grpcSettings.serviceName) {\n    params.serviceName = String(config.grpcSettings.serviceName);\n  }\n  if (config.httpSettings && typeof config.httpSettings === \"object\" && !Array.isArray(config.httpSettings)) {\n    if (config.httpSettings.path) params.path = String(config.httpSettings.path);\n    if (config.httpSettings.host) params.host = Array.isArray(config.httpSettings.host) ? config.httpSettings.host.join(\",\") : String(config.httpSettings.host);\n  }\n  addTls(proxy, params, \"vmess\");\n  addTransport(proxy, params, \"vmess\");\n  return proxy;\n}\n\nexport function parseLink(link) {\n  if (typeof link !== \"string\") fail(\"链接必须是字符串。\");\n  link = link.trim();\n  if (!link || /[\\r\\n\\x00]/.test(link)) fail(\"每条链接必须独占一行，且不能包含控制字符。\");\n  if (link.length > 16384) fail(\"单条链接不能超过 16384 个字符。\");\n  const protocol = link.slice(0, link.indexOf(\":\")).toLowerCase();\n  if (protocol === \"vmess\") return parseVmess(link);\n  if ([\"vless\", \"trojan\"].includes(protocol)) return parseVlessOrTrojan(link);\n  fail(`不支持的协议：${protocol || \"缺少协议\"}。`);\n}\n\nexport function parseLinks(text) {\n  if (typeof text !== \"string\") fail(\"节点输入必须是文本。\");\n  if (text.length > 262144) fail(\"节点输入不能超过 256 KiB。\");\n  const proxies = [], errors = [], names = new Set();\n  for (const [index, line] of text.split(/\\r?\\n/).entries()) {\n    if (!line.trim() || line.trimStart().startsWith(\"#\")) continue;\n    try {\n      const proxy = parseLink(line);\n      const base = String(proxy.name).trim() || \"Unnamed proxy\";\n      let name = base, suffix = 2;\n      while (names.has(name)) name = `${base} (${suffix++})`;\n      proxy.name = name;\n      names.add(name);\n      proxies.push(proxy);\n    } catch (error) {\n      if (!(error instanceof ConversionError)) throw error;\n      errors.push({ line: index + 1, message: error.message });\n    }\n  }\n  if (!proxies.length) fail(errors.length ? `没有可转换的节点。\\n${errors.map(e => `第 ${e.line} 行：${e.message}`).join(\"\\n\")}` : \"请粘贴至少一个节点链接。\");\n  if (proxies.length > 100) fail(\"每个订阅最多支持 100 个节点。\");\n  return { proxies, errors };\n}\n\nfunction scalar(value) {\n  if (typeof value === \"string\") return JSON.stringify(value);\n  if (value === true) return \"true\";\n  if (value === false) return \"false\";\n  if (value === null) return \"null\";\n  if ([\"number\", \"bigint\"].includes(typeof value)) return String(value);\n  throw new TypeError(\"Unsupported YAML scalar\");\n}\n\nfunction yaml(value, indent = 0) {\n  const pad = \" \".repeat(indent);\n  if (value && typeof value === \"object\" && !Array.isArray(value)) {\n    const lines = [];\n    for (const [key, item] of Object.entries(value)) {\n      if (item && typeof item === \"object\") {\n        if (!Object.keys(item).length) lines.push(`${pad}${scalar(key)}: ${Array.isArray(item) ? \"[]\" : \"{}\"}`);\n        else lines.push(`${pad}${scalar(key)}:`, ...yaml(item, indent + 2));\n      } else lines.push(`${pad}${scalar(key)}: ${scalar(item)}`);\n    }\n    return lines.length ? lines : [pad + \"{}\"];\n  }\n  if (Array.isArray(value)) {\n    const lines = [];\n    for (const item of value) {\n      if (item && typeof item === \"object\" && Object.keys(item).length) {\n        const child = yaml(item, indent + 2);\n        lines.push(pad + \"- \" + child[0].trimStart(), ...child.slice(1));\n      } else if (item && typeof item === \"object\") lines.push(pad + `- ${Array.isArray(item) ? \"[]\" : \"{}\"}`);\n      else lines.push(pad + \"- \" + scalar(item));\n    }\n    return lines.length ? lines : [pad + \"[]\"];\n  }\n  return [pad + scalar(value)];\n}\n\nexport function dumpYaml(value) { return yaml(value).join(\"\\n\") + \"\\n\"; }\n\nexport function buildSubscription(proxies) {\n  const names = proxies.map(proxy => proxy.name);\n  return {\n    \"mixed-port\": 7890, \"allow-lan\": false, mode: \"rule\", \"log-level\": \"info\", ipv6: true,\n    proxies,\n    \"proxy-groups\": [\n      { name: \"PROXY\", type: \"select\", proxies: [\"AUTO\", ...names, \"DIRECT\"] },\n      { name: \"AUTO\", type: \"url-test\", url: \"https://www.gstatic.com/generate_204\", interval: 300, tolerance: 50, proxies: names }\n    ],\n    rules: [\"MATCH,PROXY\"]\n  };\n}\n\nexport function convertText(text) {\n  const result = parseLinks(text);\n  return { ...result, yaml: dumpYaml(buildSubscription(result.proxies)) };\n}\n\n\n\nconst $ = id => document.getElementById(id);\nconst links = $(\"links\");\nconst preview = $(\"preview\");\nconst previewEmpty = $(\"preview-empty\");\nconst previewCode = preview.querySelector(\"code\");\nconst generateButton = $(\"generate-button\");\nconst copyButton = $(\"copy-button\");\nconst downloadButton = $(\"download-button\");\nconst subscriptionName = $(\"subscription-name\");\nconst subscriptionDays = $(\"subscription-days\");\nconst errorBox = $(\"links-error\");\nconst generationError = $(\"generation-error\");\nconst result = $(\"result\");\nlet conversion = null;\nlet timer = null;\nlet toastTimer = null;\nlet requestSerial = 0;\nlet generatedText = null;\nlet generationInProgress = false;\nlet storageReady = true;\n\nasync function loadStorageStatus() {\n  const element = $(\"storage-status\");\n  try {\n    const response = await fetch(\"/api/status\");\n    const data = await response.json();\n    storageReady = data.storage === true;\n    generateButton.disabled = !conversion || generationInProgress;\n    if (!storageReady) {\n      generateButton.disabled = true;\n      element.textContent = \"当前为仅转换模式：可以预览和下载 YAML。要生成订阅链接，请在 Workers 中绑定名为 SUBSCRIPTIONS 的 KV 命名空间。\";\n      element.hidden = false;\n    }\n  } catch {\n    element.textContent = \"订阅存储状态未知；预览和下载 YAML 不受影响。\";\n    element.hidden = false;\n  }\n}\n\nloadStorageStatus();\n\nfunction toast(message) {\n  clearTimeout(toastTimer);\n  $(\"toast\").textContent = message;\n  $(\"toast\").hidden = false;\n  toastTimer = setTimeout(() => { $(\"toast\").hidden = true; }, 2800);\n}\n\nfunction invalidateSubscription() {\n  generatedText = null;\n  result.hidden = true;\n  $(\"subscription-url\").value = \"\";\n}\n\nfunction setPreview(data, text) {\n  conversion = data;\n  previewCode.textContent = data.yaml;\n  preview.hidden = false;\n  previewEmpty.hidden = true;\n  $(\"preview-dot\").classList.remove(\"neutral\");\n  $(\"proxy-count\").textContent = `${data.count} 个节点`;\n  const counts = data.proxies.reduce((groups, proxy) => {\n    groups[proxy.type] = (groups[proxy.type] ?? 0) + 1;\n    return groups;\n  }, {});\n  const types = Object.entries(counts).map(([type, count]) => `${type.toUpperCase()} ${count}`).join(\" · \");\n  $(\"preview-status\").textContent = data.warnings.length ? `已跳过 ${data.warnings.length} 行 · ${types}` : types;\n  generateButton.disabled = !storageReady || generationInProgress;\n  downloadButton.disabled = false;\n  if (data.warnings.length) {\n    errorBox.textContent = data.warnings.map(warning => `第 ${warning.line} 行已跳过：${warning.message}`).join(\"\\n\");\n    errorBox.hidden = false;\n  } else errorBox.hidden = true;\n}\n\nfunction localPreview(text) {\n  // Instant local feedback while the Workers request is in flight. The server\n  // performs the same conversion again before storing a subscription.\n  const data = convertText(text);\n  setPreview({ ...data, warnings: data.errors, count: data.proxies.length }, text);\n  $(\"preview-status\").textContent = data.errors.length ? `已跳过 ${data.errors.length} 行 · 待校验` : \"本地预览 · 待校验\";\n}\n\nfunction failed(message) {\n  conversion = null;\n  generateButton.disabled = true;\n  downloadButton.disabled = true;\n  errorBox.textContent = message;\n  errorBox.hidden = false;\n  $(\"preview-status\").textContent = \"转换失败\";\n  $(\"preview-dot\").classList.add(\"neutral\");\n}\n\nasync function updatePreview() {\n  const text = links.value;\n  const serial = ++requestSerial;\n  errorBox.hidden = true;\n  $(\"line-count\").textContent = text.split(/\\r?\\n/).filter(line => line.trim() && !line.trimStart().startsWith(\"#\")).length;\n  if (text !== generatedText) invalidateSubscription();\n  if (!text.trim()) {\n    conversion = null;\n    preview.hidden = true;\n    previewEmpty.hidden = false;\n    previewCode.textContent = \"\";\n    $(\"preview-status\").textContent = \"尚未转换\";\n    $(\"preview-dot\").classList.add(\"neutral\");\n    $(\"proxy-count\").textContent = \"0 个节点\";\n    generateButton.disabled = true;\n    downloadButton.disabled = true;\n    return;\n  }\n  try { localPreview(text); }\n  catch (error) { failed(error.message); return; }\n  generateButton.disabled = true;\n  try {\n    const response = await fetch(\"/api/convert\", {\n      method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ links: text })\n    });\n    const data = await response.json();\n    if (serial !== requestSerial || text !== links.value) return;\n    if (!response.ok) { failed(data.error || \"无法转换链接。\"); return; }\n    setPreview(data, text);\n  } catch {\n    if (serial !== requestSerial) return;\n    generateButton.disabled = true;\n    $(\"preview-status\").textContent = \"本地预览 · 服务端暂不可用\";\n  }\n}\n\nfunction schedulePreview() {\n  clearTimeout(timer);\n  timer = setTimeout(updatePreview, 220);\n}\n\nlinks.addEventListener(\"input\", schedulePreview);\nlinks.addEventListener(\"blur\", schedulePreview);\nlinks.addEventListener(\"keydown\", event => {\n  if ((event.ctrlKey || event.metaKey) && event.key === \"Enter\") {\n    event.preventDefault();\n    if (!generateButton.disabled) generateButton.click();\n  }\n});\n\n$(\"clear-button\").addEventListener(\"click\", () => {\n  links.value = \"\";\n  schedulePreview();\n  links.focus();\n});\n\n$(\"example-button\").addEventListener(\"click\", () => {\n  const vmess = btoa(unescape(encodeURIComponent(JSON.stringify({\n    v: \"2\", ps: \"示例 VMess\", add: \"198.51.100.11\", port: \"443\",\n    id: \"12345678-1234-5678-1234-567812345678\", aid: \"0\", scy: \"auto\",\n    net: \"ws\", host: \"cdn.example.com\", path: \"/socket\", tls: \"tls\", sni: \"example.com\"\n  }))));\n  links.value = [\n    \"vless://12345678-1234-5678-1234-567812345678@198.51.100.10:443?security=reality&sni=example.com&fp=chrome&pbk=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA&sid=abcd1234&type=tcp&flow=xtls-rprx-vision&encryption=none#示例-VLESS\",\n    `vmess://${vmess}`,\n    \"trojan://example-password@198.51.100.12:443?security=tls&type=grpc&serviceName=ExampleService&sni=example.com#示例-Trojan\"\n  ].join(\"\\n\");\n  links.dispatchEvent(new Event(\"input\", { bubbles: true }));\n  toast(\"已填入虚构示例，不会连接真实服务器\");\n});\n\nfunction validateSettings() {\n  if (!subscriptionName.value.trim()) return \"请填写订阅名称。\";\n  if ([...subscriptionName.value.trim()].length > 60) return \"订阅名称不能超过 60 个字符。\";\n  if (!subscriptionName.value.isWellFormed() || /[\\x00-\\x1f\\x7f-\\x9f]/.test(subscriptionName.value)) return \"订阅名称不能包含换行、控制或无效字符。\";\n  if (!/^\\d{1,12}$/.test(subscriptionDays.value) || BigInt(subscriptionDays.value) < 1n || BigInt(subscriptionDays.value) > 999999999999n) {\n    return \"有效期必须是 1 到 999999999999 天的整数。\";\n  }\n  return \"\";\n}\n\nfor (const field of [subscriptionName, subscriptionDays]) {\n  field.addEventListener(\"input\", () => {\n    generationError.hidden = true;\n    field.removeAttribute(\"aria-invalid\");\n  });\n}\n\ngenerateButton.addEventListener(\"click\", async () => {\n  clearTimeout(timer);\n  const invalid = validateSettings();\n  if (invalid) {\n    generationError.textContent = invalid;\n    generationError.hidden = false;\n    generationError.focus();\n    return;\n  }\n  const name = subscriptionName.value.trim();\n  const days = subscriptionDays.value;\n  const text = links.value;\n  await updatePreview();\n  if (!conversion || generationInProgress) return;\n  generationInProgress = true;\n  generateButton.disabled = true;\n  generateButton.classList.add(\"loading\");\n  generateButton.querySelector(\"span\").textContent = \"正在生成…\";\n  generationError.hidden = true;\n  try {\n    const response = await fetch(\"/api/subscriptions\", {\n      method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ links: text, name, days })\n    });\n    const data = await response.json();\n    if (!response.ok) {\n      generationError.textContent = data.error || \"订阅生成失败，请稍后重试。\";\n      generationError.hidden = false;\n      generationError.focus();\n      return;\n    }\n    generatedText = text;\n    $(\"subscription-url\").value = data.url;\n    const expiry = data.expiresAt.startsWith(\"按设定保存\") ? `${data.expiresAt} · 长期保存` : `有效期至 ${new Date(data.expiresAt).toLocaleString(\"zh-CN\")}`;\n    $(\"result-description\").textContent = `${data.name} · ${data.count} 个节点 · ${expiry}`;\n    result.dataset.subscriptionId = data.id;\n    result.hidden = false;\n    result.scrollIntoView({ behavior: matchMedia(\"(prefers-reduced-motion: reduce)\").matches ? \"instant\" : \"smooth\", block: \"nearest\" });\n    toast(\"订阅链接已生成\");\n  } catch {\n    generationError.textContent = \"无法连接 Workers，请检查网络或本地预览是否已启动。\";\n    generationError.hidden = false;\n    generationError.focus();\n  } finally {\n    generationInProgress = false;\n    generateButton.classList.remove(\"loading\");\n    generateButton.querySelector(\"span\").textContent = \"生成订阅链接\";\n    generateButton.disabled = !storageReady || !conversion;\n  }\n});\n\ncopyButton.addEventListener(\"click\", async () => {\n  const input = $(\"subscription-url\");\n  try { await navigator.clipboard.writeText(input.value); }\n  catch { input.select(); document.execCommand(\"copy\"); }\n  copyButton.querySelector(\"span\").textContent = \"已复制\";\n  toast(\"订阅地址已复制，请勿公开分享\");\n  setTimeout(() => { copyButton.querySelector(\"span\").textContent = \"复制链接\"; }, 2000);\n});\n\ndownloadButton.addEventListener(\"click\", () => {\n  if (!conversion) return;\n  const blob = new Blob([conversion.yaml], { type: \"text/yaml;charset=utf-8\" });\n  const url = URL.createObjectURL(blob);\n  const anchor = document.createElement(\"a\");\n  anchor.href = url;\n  anchor.download = \"mihomo-subscription.yaml\";\n  document.body.appendChild(anchor);\n  anchor.click();\n  anchor.remove();\n  setTimeout(() => URL.revokeObjectURL(url), 1000);\n  toast(\"mihomo 配置已下载\");\n});\n\n</script>\n</head>\n<body>\n          <svg class=\"icon-definitions\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n    <symbol id=\"i-nodes\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"3\" width=\"6\" height=\"6\" rx=\"1.5\"/><rect x=\"15\" y=\"15\" width=\"6\" height=\"6\" rx=\"1.5\"/><path d=\"M9 6h5a4 4 0 0 1 4 4v5M15 18h-5a4 4 0 0 1-4-4V9\"/></symbol>\n    <symbol id=\"i-arrow\" viewBox=\"0 0 24 24\"><path d=\"M5 12h14m-5-5 5 5-5 5\"/></symbol>\n    <symbol id=\"i-shield\" viewBox=\"0 0 24 24\"><path d=\"m12 3 8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3Z\"/><path d=\"m8.5 12 2.3 2.3 4.7-4.6\"/></symbol>\n    <symbol id=\"i-link\" viewBox=\"0 0 24 24\"><path d=\"m9 15 6-6m-5 8-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m-1 10 1 1a4 4 0 0 0 6-6l-5-5a4 4 0 0 0-6 0\"/></symbol>\n    <symbol id=\"i-copy\" viewBox=\"0 0 24 24\"><rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2\"/></symbol>\n    <symbol id=\"i-download\" viewBox=\"0 0 24 24\"><path d=\"M12 3v12m-4-4 4 4 4-4M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4\"/></symbol>\n    <symbol id=\"i-file\" viewBox=\"0 0 24 24\"><path d=\"M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z\"/><path d=\"M14 3v6h6M8 13h8M8 17h5\"/></symbol>\n    <symbol id=\"i-code\" viewBox=\"0 0 24 24\"><path d=\"m8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14\"/></symbol>\n    <symbol id=\"i-check\" viewBox=\"0 0 24 24\"><path d=\"m5 12 4 4L19 6\"/></symbol>\n    <symbol id=\"i-info\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6M12 7h.01\"/></symbol>\n    <symbol id=\"i-trash\" viewBox=\"0 0 24 24\"><path d=\"M4 7h16M9 3h6l1 4H8l1-4Zm-3 4 1 14h10l1-14M10 11v6m4-6v6\"/></symbol>\n    <symbol id=\"i-plus\" viewBox=\"0 0 24 24\"><path d=\"M12 5v14M5 12h14\"/></symbol>\n  </svg>\n\n  <header class=\"site-header\">\n    <a class=\"brand\" href=\"/\" aria-label=\"NodeLink 首页\">\n      <span class=\"brand-mark\"><svg><use href=\"#i-nodes\"/></svg></span>\n      <span>NodeLink<span class=\"brand-dot\">.</span></span>\n      <span class=\"brand-badge\">BETA</span>\n    </a>\n    <div class=\"header-meta\"><span class=\"status-dot\"></span>自托管 · Cloudflare Workers</div>\n  </header>\n\n  <main>\n    <section class=\"intro\">\n      <div>\n        <p class=\"eyebrow\">MIHOMO SUBSCRIPTION WORKSPACE</p>\n        <h1>节点链接，<span>一步变成订阅。</span></h1>\n        <p class=\"intro-copy\">将 VLESS、VMess 和 Trojan 转换为可直接导入的 mihomo 配置。<br>你的链接由自己的 Workers 处理，不经过第三方转换站。</p>\n      </div>\n      <div class=\"privacy-note\">\n        <svg><use href=\"#i-shield\"/></svg>\n        <div><strong>你掌控自己的数据</strong><span>每条配置独立保存在你的 KV · 按设定时间到期</span></div>\n      </div>\n    </section>\n\n    <section class=\"workspace\" aria-label=\"订阅转换工作台\">\n      <div class=\"panel editor-panel\">\n        <div class=\"panel-heading\">\n          <div class=\"panel-title\"><svg><use href=\"#i-link\"/></svg><h2>节点链接</h2><span id=\"line-count\" class=\"count-badge\">0</span></div>\n          <div class=\"panel-actions\"><button id=\"example-button\" class=\"text-button\" type=\"button\">填入示例</button><span class=\"action-divider\"></span><button id=\"clear-button\" class=\"icon-button\" type=\"button\" aria-label=\"清空节点链接\" title=\"清空\"><svg><use href=\"#i-trash\"/></svg></button></div>\n        </div>\n        <div class=\"editor-body\">\n          <label class=\"field-label\" for=\"links\">粘贴节点链接</label>\n          <textarea id=\"links\" spellcheck=\"false\" autocomplete=\"off\" autocapitalize=\"off\" placeholder=\"vless://...&#10;vmess://...&#10;trojan://...&#10;&#10;每行粘贴一个链接，# 后可用作节点名称\" aria-describedby=\"links-help links-error\"></textarea>\n          <p id=\"links-help\" class=\"field-help\"><svg><use href=\"#i-info\"/></svg>支持单行或多行，重复名称将自动编号</p>\n          <p id=\"links-error\" class=\"field-error\" role=\"alert\" hidden></p>\n        </div>\n        <div class=\"editor-footer\">\n          <div class=\"protocols\" aria-label=\"支持的协议\"><span>VLESS</span><span>VMESS</span><span>TROJAN</span></div>\n          <span>不连接节点服务器</span>\n        </div>\n      </div>\n\n      <div class=\"panel preview-panel\">\n        <div class=\"panel-heading\">\n          <div class=\"panel-title\"><svg><use href=\"#i-code\"/></svg><h2>配置预览</h2><span class=\"format-label\">YAML</span></div>\n          <button id=\"download-button\" class=\"text-button icon-label\" type=\"button\" disabled><svg><use href=\"#i-download\"/></svg>下载配置</button>\n        </div>\n        <div class=\"code-window\" aria-live=\"polite\">\n          <div id=\"preview-empty\" class=\"preview-empty\"><svg><use href=\"#i-file\"/></svg><p>等待节点链接</p><span>配置预览将在这里生成</span></div>\n          <pre id=\"preview\" tabindex=\"0\" aria-label=\"mihomo YAML 配置预览\" hidden><code></code></pre>\n        </div>\n        <div class=\"preview-footer\"><span><span id=\"preview-dot\" class=\"status-dot neutral\"></span><span id=\"preview-status\">尚未转换</span></span><span id=\"proxy-count\">0 个节点</span></div>\n      </div>\n    </section>\n\n    <section class=\"generate-section\" aria-labelledby=\"generate-title\">\n      <div class=\"section-heading\"><span class=\"step-number\">02</span><div><h2 id=\"generate-title\">生成订阅</h2><p>将当前配置保存到你的 Workers，获得一个可导入的订阅地址</p></div></div>\n      <div id=\"storage-status\" class=\"storage-status\" hidden></div>\n      <div class=\"generate-controls\">\n        <div class=\"subscription-setting\">\n          <label class=\"field-label\" for=\"subscription-name\">订阅名称</label>\n          <input id=\"subscription-name\" class=\"setting-input name-input\" type=\"text\" value=\"我的订阅\" maxlength=\"60\" autocomplete=\"off\" aria-describedby=\"subscription-settings-help\">\n        </div>\n        <div class=\"subscription-setting expiry-setting\">\n          <label class=\"field-label\" for=\"subscription-days\">有效期（天）</label>\n          <input id=\"subscription-days\" class=\"setting-input days-input\" type=\"number\" value=\"30\" min=\"1\" max=\"999999999999\" step=\"1\" inputmode=\"numeric\" aria-describedby=\"subscription-settings-help\">\n        </div>\n        <button id=\"generate-button\" class=\"primary-button\" type=\"button\" disabled><span>生成订阅链接</span><svg><use href=\"#i-arrow\"/></svg></button>\n      </div>\n      <p id=\"subscription-settings-help\" class=\"settings-help\">名称会显示在 Clash Verge 中 · 支持 1–999999999999 天；超过 36500 天由 Worker 校验到期，不自动清理</p>\n      <div id=\"generation-error\" class=\"form-alert\" role=\"alert\" tabindex=\"-1\" hidden></div>\n      <div id=\"result\" class=\"subscription-result\" hidden>\n        <div class=\"result-heading\"><span class=\"success-icon\"><svg><use href=\"#i-check\"/></svg></span><div><h3>订阅已就绪</h3><p id=\"result-description\"></p></div><span class=\"ready-badge\">READY</span></div>\n        <div class=\"subscription-field\"><label class=\"sr-only\" for=\"subscription-url\">mihomo 订阅地址</label><input id=\"subscription-url\" type=\"text\" readonly spellcheck=\"false\"><button id=\"copy-button\" class=\"copy-button\" type=\"button\"><svg><use href=\"#i-copy\"/></svg><span>复制链接</span></button></div>\n        <p class=\"result-warning\"><svg><use href=\"#i-info\"/></svg>页面仅显示本次结果，不提供历史列表。已生成的订阅独立保存在 KV 中，后续生成不会使其失效。请勿公开分享完整链接。</p>\n      </div>\n    </section>\n\n    <section class=\"details-section\" aria-label=\"产品说明\">\n      <details><summary>如何导入 mihomo / Clash.Meta？<svg><use href=\"#i-plus\"/></svg></summary><div class=\"details-content\"><ol><li>复制上方生成的订阅地址。</li><li>在支持 mihomo 内核的客户端中，选择“配置 / 订阅”并新建远程配置。</li><li>粘贴地址，下载后启用。生成配置包含 PROXY 选择组和 AUTO 自动测速组。</li></ol><p>只转换节点配置，不保证节点本身可用。原版 Clash 不一定支持 VLESS 或 REALITY。</p></div></details>\n      <details><summary>链接保存在哪里？安全吗？<svg><use href=\"#i-plus\"/></svg></summary><div class=\"details-content\"><p>每次生成都会在 Cloudflare KV 中新建一条独立记录，默认 30 天到期，也可以自定义 1–999999999999 天。生成新订阅不会删除或禁用旧订阅；页面不保存历史列表。</p><p>不超过 36500 天会设置 KV 自动删除。更长的有效期精确保存到期秒数，由 Worker 在读取时校验是否过期，到期后可在控制台手动清理 KV。随机路径降低猜测风险，但不是用户登录系统。任何拿到完整 URL 的人都能读取配置，请勿公开分享。</p></div></details>\n      <details><summary>支持哪些协议与传输方式？<svg><use href=\"#i-plus\"/></svg></summary><div class=\"details-content\"><p>支持 VLESS、VMess、Trojan 的常见 TCP、WebSocket、gRPC 配置，以及 VLESS TLS / REALITY / Vision。无法可靠映射的少见参数会报错，不会悄悄生成错误配置。</p><p>不提供 SS、SSR、Hysteria 转换，也不代理任意 GitHub 或其他网址。</p></div></details>\n    </section>\n  </main>\n\n  <footer><span><span class=\"brand-footer\">NodeLink.</span> 一个由你掌控的订阅转换工具</span><span>Pages + Workers + KV</span></footer>\n  <div id=\"toast\" class=\"toast\" role=\"status\" aria-live=\"polite\" hidden></div>\n  <noscript><div class=\"noscript\">请启用 JavaScript，以使用订阅转换工作台。</div></noscript>\n</body>\n</html>\n";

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

const apiWorker = {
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


export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(PAGE_HTML, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-cache",
          "content-security-policy": "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
          "x-content-type-options": "nosniff",
          "referrer-policy": "no-referrer",
          "x-frame-options": "DENY"
        }
      });
    }
    if (url.pathname === "/favicon.ico") return new Response(null, { status: 204 });
    return apiWorker.fetch(request, env, ctx);
  }
};
