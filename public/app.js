import { convertText } from "/converter.js";

const $ = id => document.getElementById(id);
const links = $("links");
const preview = $("preview");
const previewEmpty = $("preview-empty");
const previewCode = preview.querySelector("code");
const generateButton = $("generate-button");
const copyButton = $("copy-button");
const downloadButton = $("download-button");
const subscriptionName = $("subscription-name");
const subscriptionDays = $("subscription-days");
const errorBox = $("links-error");
const generationError = $("generation-error");
const result = $("result");
let conversion = null;
let timer = null;
let toastTimer = null;
let requestSerial = 0;
let generatedText = null;
let generationInProgress = false;
let storageReady = true;

async function loadStorageStatus() {
  const element = $("storage-status");
  try {
    const response = await fetch("/api/status");
    const data = await response.json();
    storageReady = data.storage === true;
    generateButton.disabled = !conversion || generationInProgress;
    if (!storageReady) {
      generateButton.disabled = true;
      element.textContent = "当前为仅转换模式：可以预览和下载 YAML。要生成订阅链接，请在 Workers 中绑定名为 SUBSCRIPTIONS 的 KV 命名空间。";
      element.hidden = false;
    }
  } catch {
    element.textContent = "订阅存储状态未知；预览和下载 YAML 不受影响。";
    element.hidden = false;
  }
}

loadStorageStatus();

function toast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 2800);
}

function invalidateSubscription() {
  generatedText = null;
  result.hidden = true;
  $("subscription-url").value = "";
}

function setPreview(data, text) {
  conversion = data;
  previewCode.textContent = data.yaml;
  preview.hidden = false;
  previewEmpty.hidden = true;
  $("preview-dot").classList.remove("neutral");
  $("proxy-count").textContent = `${data.count} 个节点`;
  const counts = data.proxies.reduce((groups, proxy) => {
    groups[proxy.type] = (groups[proxy.type] ?? 0) + 1;
    return groups;
  }, {});
  const types = Object.entries(counts).map(([type, count]) => `${type.toUpperCase()} ${count}`).join(" · ");
  $("preview-status").textContent = data.warnings.length ? `已跳过 ${data.warnings.length} 行 · ${types}` : types;
  generateButton.disabled = !storageReady || generationInProgress;
  downloadButton.disabled = false;
  if (data.warnings.length) {
    errorBox.textContent = data.warnings.map(warning => `第 ${warning.line} 行已跳过：${warning.message}`).join("\n");
    errorBox.hidden = false;
  } else errorBox.hidden = true;
}

function localPreview(text) {
  // Instant local feedback while the Workers request is in flight. The server
  // performs the same conversion again before storing a subscription.
  const data = convertText(text);
  setPreview({ ...data, warnings: data.errors, count: data.proxies.length }, text);
  $("preview-status").textContent = data.errors.length ? `已跳过 ${data.errors.length} 行 · 待校验` : "本地预览 · 待校验";
}

function failed(message) {
  conversion = null;
  generateButton.disabled = true;
  downloadButton.disabled = true;
  errorBox.textContent = message;
  errorBox.hidden = false;
  $("preview-status").textContent = "转换失败";
  $("preview-dot").classList.add("neutral");
}

async function updatePreview() {
  const text = links.value;
  const serial = ++requestSerial;
  errorBox.hidden = true;
  $("line-count").textContent = text.split(/\r?\n/).filter(line => line.trim() && !line.trimStart().startsWith("#")).length;
  if (text !== generatedText) invalidateSubscription();
  if (!text.trim()) {
    conversion = null;
    preview.hidden = true;
    previewEmpty.hidden = false;
    previewCode.textContent = "";
    $("preview-status").textContent = "尚未转换";
    $("preview-dot").classList.add("neutral");
    $("proxy-count").textContent = "0 个节点";
    generateButton.disabled = true;
    downloadButton.disabled = true;
    return;
  }
  try { localPreview(text); }
  catch (error) { failed(error.message); return; }
  generateButton.disabled = true;
  try {
    const response = await fetch("/api/convert", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ links: text })
    });
    const data = await response.json();
    if (serial !== requestSerial || text !== links.value) return;
    if (!response.ok) { failed(data.error || "无法转换链接。"); return; }
    setPreview(data, text);
  } catch {
    if (serial !== requestSerial) return;
    generateButton.disabled = true;
    $("preview-status").textContent = "本地预览 · 服务端暂不可用";
  }
}

function schedulePreview() {
  clearTimeout(timer);
  timer = setTimeout(updatePreview, 220);
}

links.addEventListener("input", schedulePreview);
links.addEventListener("blur", schedulePreview);
links.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    if (!generateButton.disabled) generateButton.click();
  }
});

$("clear-button").addEventListener("click", () => {
  links.value = "";
  schedulePreview();
  links.focus();
});

$("example-button").addEventListener("click", () => {
  const vmess = btoa(unescape(encodeURIComponent(JSON.stringify({
    v: "2", ps: "示例 VMess", add: "198.51.100.11", port: "443",
    id: "12345678-1234-5678-1234-567812345678", aid: "0", scy: "auto",
    net: "ws", host: "cdn.example.com", path: "/socket", tls: "tls", sni: "example.com"
  }))));
  links.value = [
    "vless://12345678-1234-5678-1234-567812345678@198.51.100.10:443?security=reality&sni=example.com&fp=chrome&pbk=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA&sid=abcd1234&type=tcp&flow=xtls-rprx-vision&encryption=none#示例-VLESS",
    `vmess://${vmess}`,
    "trojan://example-password@198.51.100.12:443?security=tls&type=grpc&serviceName=ExampleService&sni=example.com#示例-Trojan"
  ].join("\n");
  links.dispatchEvent(new Event("input", { bubbles: true }));
  toast("已填入虚构示例，不会连接真实服务器");
});

function validateSettings() {
  if (!subscriptionName.value.trim()) return "请填写订阅名称。";
  if ([...subscriptionName.value.trim()].length > 60) return "订阅名称不能超过 60 个字符。";
  if (!subscriptionName.value.isWellFormed() || /[\x00-\x1f\x7f-\x9f]/.test(subscriptionName.value)) return "订阅名称不能包含换行、控制或无效字符。";
  if (!/^\d{1,12}$/.test(subscriptionDays.value) || BigInt(subscriptionDays.value) < 1n || BigInt(subscriptionDays.value) > 999999999999n) {
    return "有效期必须是 1 到 999999999999 天的整数。";
  }
  return "";
}

for (const field of [subscriptionName, subscriptionDays]) {
  field.addEventListener("input", () => {
    generationError.hidden = true;
    field.removeAttribute("aria-invalid");
  });
}

generateButton.addEventListener("click", async () => {
  clearTimeout(timer);
  const invalid = validateSettings();
  if (invalid) {
    generationError.textContent = invalid;
    generationError.hidden = false;
    generationError.focus();
    return;
  }
  const name = subscriptionName.value.trim();
  const days = subscriptionDays.value;
  const text = links.value;
  await updatePreview();
  if (!conversion || generationInProgress) return;
  generationInProgress = true;
  generateButton.disabled = true;
  generateButton.classList.add("loading");
  generateButton.querySelector("span").textContent = "正在生成…";
  generationError.hidden = true;
  try {
    const response = await fetch("/api/subscriptions", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ links: text, name, days })
    });
    const data = await response.json();
    if (!response.ok) {
      generationError.textContent = data.error || "订阅生成失败，请稍后重试。";
      generationError.hidden = false;
      generationError.focus();
      return;
    }
    generatedText = text;
    $("subscription-url").value = data.url;
    const expiry = data.expiresAt.startsWith("按设定保存") ? `${data.expiresAt} · 长期保存` : `有效期至 ${new Date(data.expiresAt).toLocaleString("zh-CN")}`;
    $("result-description").textContent = `${data.name} · ${data.count} 个节点 · ${expiry}`;
    result.dataset.subscriptionId = data.id;
    result.hidden = false;
    result.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "nearest" });
    toast("订阅链接已生成");
  } catch {
    generationError.textContent = "无法连接 Workers，请检查网络或本地预览是否已启动。";
    generationError.hidden = false;
    generationError.focus();
  } finally {
    generationInProgress = false;
    generateButton.classList.remove("loading");
    generateButton.querySelector("span").textContent = "生成订阅链接";
    generateButton.disabled = !storageReady || !conversion;
  }
});

copyButton.addEventListener("click", async () => {
  const input = $("subscription-url");
  try { await navigator.clipboard.writeText(input.value); }
  catch { input.select(); document.execCommand("copy"); }
  copyButton.querySelector("span").textContent = "已复制";
  toast("订阅地址已复制，请勿公开分享");
  setTimeout(() => { copyButton.querySelector("span").textContent = "复制链接"; }, 2000);
});

downloadButton.addEventListener("click", () => {
  if (!conversion) return;
  const blob = new Blob([conversion.yaml], { type: "text/yaml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "mihomo-subscription.yaml";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("mihomo 配置已下载");
});
