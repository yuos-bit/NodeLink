# 单文件直接粘贴版

[worker-single-file.js](worker-single-file.js) 是**完整的 Cloudflare Worker**，页面、样式、转换器和订阅 API 都在这一个文件中。

## 只需要 YAML 文件（不用 KV）

1. 打开 Cloudflare Dashboard → **Workers & Pages**。
2. 创建一个 **Worker**，进入代码编辑器。
3. 删除编辑器原有代码，将 `worker-single-file.js` **全部复制粘贴进去**。
4. 点击 **Deploy / 部署**，访问分配给你的 `workers.dev` 地址。
5. 粘贴节点、预览并下载 YAML。

不需要 npm、不需要安装依赖、不需要 Pages 静态目录。订阅功能需要下一步的 KV。

## 需要生成在线订阅 URL（只配置一次）

1. 在 Cloudflare Dashboard 打开 **Storage & Databases → KV**，创建一个命名空间，例如 `nodelink-subscriptions`。
2. 回到你的 Worker → **Settings → Bindings → Add binding → KV namespace**。
3. **Variable name / 变量名称**必须填写：

   ```text
   SUBSCRIPTIONS
   ```

4. KV namespace 选择刚创建的 `nodelink-subscriptions`，保存并重新部署。
5. 打开页面，填写订阅名称和有效期，转换后点击“生成订阅链接”。

名称支持中文，默认“我的订阅”，最长 60 个字符；它通过 UTF-8 `Content-Disposition` 返回，Clash Verge 导入时会显示该名称。有效期支持 1–999999999999 天。每次生成都会新建独立 KV 记录，**不会删除或禁用旧订阅**；页面只显示本次结果，不提供历史查询接口。

不超过 36500 天的订阅会设置 KV 自动到期。更长的订阅精确保存到期秒数，由 Worker 在读取时校验是否过期，到期后不自动清理 KV 记录，可在 Cloudflare 控制台手动删除。

这里的 KV 不是变量值或密码，而是 Cloudflare 的键值存储绑定。`SUBSCRIPTIONS` 是代码访问它的变量名，不能改成其他名字，除非你同步修改代码。

## 绑定自己的域名

Worker → **Settings → Domains & Routes → Add → Custom Domain**。添加你的域名，按 Dashboard 提示修改 DNS。生成的订阅地址会使用访问时的域名，不需要改代码。

## 为什么还需要 KV？

GitHub 代理只负责转发，访问什么地址就取什么内容，不保存数据。这里的订阅 URL 是随机的，例如 `/s/<64位ID>`，Workers 必须通过某个存储查出它对应的 YAML。单文件只代表**代码打包方式**，不能让存储消失。

如果完全不要 KV，可以直接在页面下载 YAML 并导入 mihomo；只是不会有一个短的在线订阅 URL。

## 单文件与完整版区别

- 功能、转换器、YAML 和 KV 结构相同。
- 单文件把页面内嵌到 Worker，适合 Cloudflare 编辑器直接粘贴。
- 完整版将静态文件、Worker 和测试分开，适合继续开发和 Git 管理。
- 修改完整版源码后，在此目录运行 `python -I build_single_file.py` 重新生成单文件。
- 不要把单文件与完整版部署到同一个域名并期待自动同步，它们是两种分发方式。

所有测试均使用虚构节点。部署到 Cloudflare 和绑定域名需由你在自己的账号中执行。
