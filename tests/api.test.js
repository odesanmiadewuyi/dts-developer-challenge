const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createApp } = require("../src/app");

async function startTestServer() {
  const app = createApp({ dbPath: ":memory:" });
  const server = http.createServer(app.handler);

  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    app,
    server,
    baseUrl,
  };
}

async function stopTestServer(context) {
  await new Promise((resolve) => {
    context.server.close(resolve);
  });
  context.app.close();
}

test("API task lifecycle: create, read, list, update status, delete", async (t) => {
  const context = await startTestServer();
  t.after(() => stopTestServer(context));

  const createResponse = await fetch(`${context.baseUrl}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: "Review case notes",
      description: "Check all exhibits",
      status: "pending",
      dueDateTime: "2026-08-10T09:30:00.000Z",
    }),
  });

  assert.equal(createResponse.status, 201);
  const createPayload = await createResponse.json();
  const createdTaskId = createPayload.task.id;
  assert.equal(createPayload.task.title, "Review case notes");

  const getByIdResponse = await fetch(`${context.baseUrl}/api/tasks/${createdTaskId}`);
  assert.equal(getByIdResponse.status, 200);
  const getByIdPayload = await getByIdResponse.json();
  assert.equal(getByIdPayload.task.id, createdTaskId);

  const getAllResponse = await fetch(`${context.baseUrl}/api/tasks`);
  assert.equal(getAllResponse.status, 200);
  const getAllPayload = await getAllResponse.json();
  assert.equal(getAllPayload.tasks.length, 1);

  const updateResponse = await fetch(`${context.baseUrl}/api/tasks/${createdTaskId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      status: "completed",
    }),
  });
  assert.equal(updateResponse.status, 200);
  const updatePayload = await updateResponse.json();
  assert.equal(updatePayload.task.status, "completed");

  const deleteResponse = await fetch(`${context.baseUrl}/api/tasks/${createdTaskId}`, {
    method: "DELETE",
  });
  assert.equal(deleteResponse.status, 204);

  const getDeletedResponse = await fetch(`${context.baseUrl}/api/tasks/${createdTaskId}`);
  assert.equal(getDeletedResponse.status, 404);
});

test("API returns validation errors for invalid create request", async (t) => {
  const context = await startTestServer();
  t.after(() => stopTestServer(context));

  const response = await fetch(`${context.baseUrl}/api/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: "",
      status: "not_valid",
      dueDateTime: "not-a-date",
    }),
  });

  assert.equal(response.status, 400);
  const payload = await response.json();
  assert.equal(payload.error, "Validation failed.");
  assert.ok(Array.isArray(payload.details));
  assert.ok(payload.details.length >= 1);
});

