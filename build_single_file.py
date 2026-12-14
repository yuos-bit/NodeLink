"""Build and validate the one-file Workers distribution from the tested modules."""

import argparse
import json
import pathlib
import subprocess


def build() -> str:
    root = pathlib.Path(__file__).resolve().parent
    html = (root / "public/index.html").read_text(encoding="utf-8")
    css = (root / "public/styles.css").read_text(encoding="utf-8")
    converter = (root / "public/converter.shared.js").read_text(encoding="utf-8")
    app = (root / "public/app.js").read_text(encoding="utf-8").replace(
        'import { convertText } from "/converter.js";', ""
    )
    html = html.replace('<link rel="stylesheet" href="/styles.css">', "<style>\n" + css + "\n</style>")
    html = html.replace('<link rel="icon" type="image/svg+xml" href="/favicon.svg">', '<link rel="icon" href="data:,">')
    html = html.replace('<script type="module" src="/app.js"></script>', "<script type=\"module\">\n" + converter + "\n" + app + "\n</script>")
    header = '''/*
 * NodeLink 单文件版 | VLESS / VMess / Trojan -> mihomo
 * 直接全选本文件，粘贴到 Cloudflare Workers 编辑器并部署。
 * 生成订阅前，创建 KV 命名空间，并绑定变量名 SUBSCRIPTIONS。
 * 未绑定 KV 时仍可在页面转换、预览和下载 YAML。
 * 不代理 GitHub 或任意网址，不连接节点服务器。
 */

'''
    template = (root / "src/worker.js").read_text(encoding="utf-8").replace(
        'import { ConversionError, convertText } from "../public/converter.shared.js";',
        converter,
    )
    marker = "export default {"
    template = template.replace(marker, "const apiWorker = {", 1)
    single = header + html_to_javascript(html) + "\n" + template + r'''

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
'''
    (root / "worker-single-file.js").write_text(single, encoding="utf-8", newline="\n")
    subprocess.run(["node", "--check", str(root / "worker-single-file.js")], check=True)
    return single


def html_to_javascript(html: str) -> str:
    # Encode the whole document as JSON: no interpolation of user-controlled data.
    return "const PAGE_HTML = " + json.dumps(html, ensure_ascii=False) + ";\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.parse_args()
    result = build()
    print(f"worker-single-file.js generated: {len(result.encode('utf-8'))} bytes")
