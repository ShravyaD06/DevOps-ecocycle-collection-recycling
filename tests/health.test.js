const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../server");

test("health endpoint responds with service status", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.service, "ewaste-api");
  } finally {
    server.close();
  }
});
