# NodeLink

NodeLink 是一个自托管的 mihomo / Clash.Meta 订阅转换工具。将单个或多个 VLESS、VMess、Trojan 分享链接粘贴到中文页面，即可预览 YAML、下载配置文件，或生成由自己 Cloudflare 账号托管的订阅地址。

不需要 VPS，不依赖第三方转换网站。项目仅处理输入文本，不主动连接节点服务器，也不提供 GitHub 或任意 URL 反向代理。
![页面预览](./image\image.jpg "页面预览")

## 功能

- 每行粘贴一个 `vless://`、`vmess://` 或 `trojan://` 链接，支持批量转换。
- 浏览器本地即时预览，Worker 在保存订阅前再次校验。
- 下载标准 mihomo YAML 文件。
- 自定义订阅名称，支持中文；Clash Verge 导入时显示该名称。
- 自定义有效期，默认 30 天，支持 `1–999999999999` 天的整数。
- 使用加密安全随机数生成 64 位十六进制订阅路径。
- 每次生成独立 KV 记录，旧订阅在其有效期内继续可用，不因再次生成而失效。
- 页面仅显示本次生成的结果，不提供历史列表或历史查询接口。
- 深色响应式中文界面，支持桌面和手机浏览器。

支持常见 TCP、WebSocket、gRPC、TLS、REALITY、Vision，以及 VLESS 的 HTTPUpgrade / XHTTP 子集。无法可靠映射的参数会明确报错，不静默删除。VMess 仅支持 Base64 JSON 分享格式；原版 Clash 不一定支持 VLESS 或 REALITY，请使用 mihomo 内核。

## 方式一：直接在 Cloudflare Workers 编辑器部署

这是最简单的部署方式，**不需要安装 Node.js、npm、Python，也不需要 Pages 或 VPS**。

### 1. 创建 Worker

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/)。
2. 打开 **Workers 和 Pages / Workers & Pages**。
3. 点击 **创建应用程序 / Create application**，选择 **Worker**，然后选择从 Hello World 模板开始。
4. 设置一个 Worker 名称，例如 `nodelink`。名称只影响默认的 `workers.dev` 地址，不影响订阅名称。
5. 创建后进入该 Worker 的 **编辑代码 / Edit code**。

如果已有使用本项目的 Worker，直接进入它的代码编辑器即可，不必新建。

### 2. 粘贴完整 Worker 代码

1. 打开本仓库的 [worker-single-file.js](worker-single-file.js)，点击 GitHub 文件页面的 **Raw**。
2. 全选并复制整个文件。Windows 用户也可在本地双击 `复制单文件Worker.bat` 自动复制。
3. 回到 Cloudflare 编辑器，删除编辑器内的示例代码，粘贴完整文件。
4. 点击 **部署 / Deploy**。仅保存版本不等于已经发布，必须确认部署完成。

单文件已内嵌页面、样式、转换器和 API，**不需要上传其他文件**。代码末尾的 `export default` 是 Worker 入口，不能删除。

编辑器可能提示 `Tokenization is skipped for long lines`，这只是长行跳过高亮，不是运行错误。

### 3. 创建 KV 命名空间

如果只需要转换、预览和下载 YAML，可以跳过 KV；如果需要生成可导入客户端的在线订阅 URL，则必须配置 KV。

1. 在 Cloudflare 控制台打开 **存储和数据库 / Storage & Databases → Workers KV**。
2. 点击 **创建命名空间 / Create namespace**。
3. 输入名称，例如 `nodelink-subscriptions` 或 `v2ray`，然后创建。
4. **不要手动添加 KV 条目**。页面成功生成订阅后，Worker 会自动写入数据。

KV 命名空间可以任意命名；真正不能写错的是下一步的绑定变量名。

### 4. 将 KV 绑定到 Worker

1. 回到 **Workers 和 Pages → 你的 Worker → 设置 / Settings → 绑定 / Bindings**。
2. 点击 **添加绑定 / Add binding → KV 命名空间 / KV namespace**。
3. 按以下内容填写：

   | 设置项 | 应填写的内容 |
   | --- | --- |
   | **变量名称 / Variable name** | `SUBSCRIPTIONS` |
   | **KV 命名空间** | 刚创建的命名空间，例如 `nodelink-subscriptions` |
   | **预览** | 可选择使用生产值，便于在控制台预览中测试 |

4. `SUBSCRIPTIONS` 必须完全大写，不能写成 `KV`、`subscriptions` 或其他名字。它是代码访问 KV 的变量名，不是密码，也不是 KV 命名空间的显示名称。
5. 点击 **添加绑定**，再按控制台提示保存并部署。如果页面显示未发布的设置变更，请部署后再测试。

对于直接粘贴的单文件版，不要在代码中填写 KV ID，也不要添加名为 `ASSETS` 的绑定；单文件版不需要这些。

### 5. 检查 KV 是否配置成功

将 `nodelink.example.com` 替换为你的实际 Worker 域名，打开：

```text
https://nodelink.example.com/api/status
```

已正确绑定 KV 时，应返回：

```json
{"storage":true}
```

如果返回：

```json
{"storage":false}
```

说明当前部署版本没有识别到 KV。请检查：

- 是否绑定到了**当前正在访问的 Worker**，而不是另一个 Worker 或 Pages 项目。
- 变量名称是否严格为 `SUBSCRIPTIONS`。
- 绑定后是否已保存并部署。
- 是否打开了正确的自定义域名或 `workers.dev` 地址。

若仍显示 `false`，应检查 Worker 的“设置 → 绑定”，不需要修改转换器代码。

### 6. 绑定域名或启用 workers.dev

**绑定自己的域名：**

1. 打开 Worker 的 **设置 → 域和路由 / Domains & Routes**。
2. 选择 **添加 → 自定义域 / Custom Domain**。
3. 输入要使用的完整域名，例如 `sub.example.com`。
4. 按 Cloudflare 提示完成域名和 DNS 设置；域名已在 Cloudflare 托管时通常可直接添加。

**使用默认地址：**

在 **设置 → 域和路由** 中确认该 Worker 的 `workers.dev` 路由已启用。自定义域名和 `workers.dev` 是两项独立配置；自定义域名可用并不代表默认地址一定可用。

订阅 URL 根据访问时的域名自动生成，不需要修改代码。绑定新域名后，请在新域名下生成新的订阅；已有订阅仍指向它生成时使用的域名。

## 使用订阅

1. 每行输入一个节点链接。
2. 确认 YAML 预览和节点数量无误。
3. 填写订阅名称，默认“我的订阅”；名称最长 60 个字符，支持中文。
4. 填写有效期天数，默认 `30`。
5. 点击 **生成订阅链接**，复制完整地址：

   ```text
   https://你的域名/s/<64位随机十六进制ID>
   ```

6. 在 Clash Verge 等使用 mihomo 内核的客户端中，新建远程订阅并粘贴地址。

Clash Verge 中已经导入的配置不会因 Worker 代码更新而自动改名。使用新名称重新生成并导入，或在客户端中手动重命名。

## KV 中如何保存数据

每次生成都会新增一个独立键：

```text
subscription:<64位随机十六进制ID>
```

记录包含转换后的 YAML、订阅名称、节点数量、创建时间和有效期。新生成订阅不会覆盖、删除或禁用旧订阅。

- 预览和下载 YAML 不写入 KV。
- 页面不提供订阅列表、按名称查询、按序号查询或旧记录检索 API。
- 知道完整随机 URL 的人可以读取该订阅；没有该 URL 的人不能通过页面列出历史记录。
- Cloudflare 账号管理员仍可在 **Workers KV → 命名空间 → KV 对** 中查看或删除全部记录。删除某条记录后，对应订阅将无法读取。

### 有效期规则

- 不超过 **36500 天**：Worker 设置 KV 自动到期，并在读取时另外检查到期时间。
- 超过 **36500 天**：天数和到期秒数以十进制字符串精确保存，由 Worker 在每次读取时判断是否过期，避免超大时间戳溢出。此类记录在到期后不会自动清理，可在 KV 控制台手动删除。
- KV 读取缓存为 60 秒，订阅响应使用 `private, no-store`；平台、客户端和中间网络设备仍可能有自己的缓存行为。

## 安全说明

- 订阅链接包含节点凭据，随机路径不是登录系统。**不要公开分享完整订阅 URL。**
- 建议只在 HTTPS 域名下使用，不要将包含凭据的订阅直接暴露在公网 HTTP 上。
- Worker 异常日志只记录路径和异常类型，不主动记录节点正文或 YAML。
- API 校验浏览器 `Origin`、`application/json`、请求大小、单条链接长度和节点数量，但不等于完整的防扫描、防爆破或限流系统。公开服务可按需在 Cloudflare 配置 WAF、速率限制或 Access。
- 生成配置包含 `PROXY` 手动选择组、`AUTO` 自动测速组和 `MATCH,PROXY` 兜底规则；复杂分流请自行修改 YAML。
- 转换成功不代表节点可连接，请自行确认节点服务可用。

## 方式二：使用 Wrangler 部署多文件版本

适合需要本地开发、运行测试或继续修改源码的用户。单文件粘贴部署不需要执行本节命令。

### 环境要求

- Node.js 18+，建议当前 LTS。
- 一个 Cloudflare 账号。
- 项目源码位于本仓库根目录，不需要进入额外子目录。

### 安装、登录并创建 KV

```bash
npm install
npx wrangler login
npx wrangler kv namespace create SUBSCRIPTIONS
```

最后一条命令会输出 KV 命名空间的 `id`。将它填入 [wrangler.jsonc](wrangler.jsonc)：

```jsonc
"kv_namespaces": [
  {
    "binding": "SUBSCRIPTIONS",
    "id": "你的_KV_命名空间_ID"
  }
]
```

使用真实的 `id`，不要把 `preview_id` 或占位符 `REPLACE_WITH_YOUR_KV_NAMESPACE_ID` 直接用于生产部署。本地开发默认使用本机模拟 KV，不会写入云端数据。

### 本地预览、检查和部署

```bash
npm run dev
npm run check
npm run deploy
```

本地预览默认打开 `http://127.0.0.1:8787`。`npm run check` 只执行部署 dry-run，不会发布。

Wrangler 部署会根据配置文件管理资源；如果之后改用控制台手动绑定 KV，需避免下一次命令行部署将手动绑定覆盖。建议选择一种方式持续维护同一 Worker。

## 项目结构

```text
.
├── public/
│   ├── index.html            # 中文页面
│   ├── styles.css            # 响应式深色样式
│   ├── app.js                # 浏览器交互与 API 调用
│   ├── converter.js          # 转发共享转换模块
│   ├── converter.shared.js   # 浏览器与 Worker 共用转换实现
│   ├── _headers              # 静态资源安全头
│   └── favicon.svg
├── src/worker.js             # API、KV 存取、名称与到期校验
├── tests/                    # 单元、Worker 和浏览器测试
├── worker-single-file.js     # 可直接粘贴部署的完整 Worker
├── build_single_file.py      # 从多文件源码生成单文件版
├── 复制单文件Worker.bat       # Windows 一键复制完整 Worker
├── wrangler.jsonc            # 多文件部署配置
├── wrangler.single.jsonc     # 单文件本地预览配置
└── package.json
```

修改多文件源码后，需要重新生成单文件，避免两种部署方式内容不一致：

```bash
python -I build_single_file.py
```

该命令会调用 Node.js 对生成文件执行语法检查。普通用户直接部署仓库中已生成的 `worker-single-file.js`，无需运行构建。

## 测试

```bash
npm install
npm test
npm run check
```

测试覆盖三种协议、URI 特殊字符、YAML 解析、重复节点名称、非法输入、跨源拒绝、KV 创建与读取、自定义中文名称、有效期校验、最大天数的精确时间戳、过期读取、旧记录兼容和多个独立订阅。

如需运行浏览器测试：

```bash
npm run dev
# 在另一个终端执行
npm run test:ui
```

测试使用虚构节点，不需要真实订阅。浏览器测试会查找系统 Chrome/Chromium，也可用 `CHROME_PATH` 指定浏览器。

## 许可证

[Apache License 2.0](LICENSE)
