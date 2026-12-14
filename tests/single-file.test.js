import assert from "node:assert/strict";
import worker from "../worker-single-file.js";

const link = "trojan://example-password@198.51.100.12:443?security=tls&type=grpc&serviceName=ExampleService&sni=example.com#Test";
const request = new Request("https://example.com/api/convert", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ links: link })
});
const response = await worker.fetch(request, {});
assert.equal(response.status, 200);
assert.equal((await response.json()).count, 1);
const status = await worker.fetch(new Request("https://example.com/api/status"), {});
assert.deepEqual(await status.json(), { storage: false });
const page = await worker.fetch(new Request("https://example.com/"), {});
assert.equal(page.status, 200);
assert.match(await page.text(), /NodeLink/);
const create = await worker.fetch(new Request("https://example.com/api/subscriptions", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ links: link })
}), {});
assert.equal(create.status, 503);
console.log("Single-file no-KV conversion and storage-status test passed");
