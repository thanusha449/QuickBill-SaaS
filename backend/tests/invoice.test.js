
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const createApp = require("../app");

let app;

before(async () => {
  app = await createApp();
});

after(() => {
  app.locals.database.db.close();
});

test("GET /api/health should return success", async () => {
  const response = await request(app)
    .get("/api/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

test("GET /api/invoices should return invoice list", async () => {
  const response = await request(app)
    .get("/api/invoices");

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.ok(Array.isArray(response.body.invoices));
});
