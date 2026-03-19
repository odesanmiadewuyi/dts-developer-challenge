const test = require("node:test");
const assert = require("node:assert/strict");
const {
  validateCreateTaskPayload,
  validateStatusUpdatePayload,
  normalizeCreateTaskPayload,
} = require("../src/validation");

test("validateCreateTaskPayload returns errors for missing required fields", () => {
  const result = validateCreateTaskPayload({});

  assert.equal(result.isValid, false);
  assert.match(result.errors.join(" "), /Title is required/);
  assert.match(result.errors.join(" "), /Status must be one of/);
  assert.match(result.errors.join(" "), /Due date\/time must be a valid ISO 8601 date string/);
});

test("validateCreateTaskPayload accepts a valid payload", () => {
  const result = validateCreateTaskPayload({
    title: "Prepare witness statement",
    description: "Coordinate with legal team",
    status: "pending",
    dueDateTime: "2026-12-24T09:00:00.000Z",
  });

  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, []);
});

test("validateStatusUpdatePayload rejects unknown statuses", () => {
  const result = validateStatusUpdatePayload({
    status: "blocked",
  });

  assert.equal(result.isValid, false);
  assert.match(result.errors[0], /Status must be one of/);
});

test("normalizeCreateTaskPayload trims and normalizes fields", () => {
  const result = normalizeCreateTaskPayload({
    title: "  Draft response  ",
    description: "  Include timeline. ",
    status: "in_progress",
    dueDateTime: "2026-04-01T14:00:00.000Z",
  });

  assert.equal(result.title, "Draft response");
  assert.equal(result.description, "Include timeline.");
  assert.equal(result.status, "in_progress");
  assert.equal(result.dueDateTime, "2026-04-01T14:00:00.000Z");
});

