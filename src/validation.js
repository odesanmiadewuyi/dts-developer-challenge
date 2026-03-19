const { TASK_STATUSES } = require("./constants");

const TITLE_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 1000;

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateDateString(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function validateCreateTaskPayload(payload) {
  const errors = [];

  if (!isPlainObject(payload)) {
    return {
      isValid: false,
      errors: ["Payload must be a JSON object."],
    };
  }

  if (typeof payload.title !== "string" || payload.title.trim().length === 0) {
    errors.push("Title is required and must be a non-empty string.");
  } else if (payload.title.trim().length > TITLE_MAX_LENGTH) {
    errors.push(`Title must be ${TITLE_MAX_LENGTH} characters or fewer.`);
  }

  if (payload.description !== undefined && payload.description !== null) {
    if (typeof payload.description !== "string") {
      errors.push("Description must be a string.");
    } else if (payload.description.length > DESCRIPTION_MAX_LENGTH) {
      errors.push(
        `Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer.`
      );
    }
  }

  if (typeof payload.status !== "string" || !TASK_STATUSES.includes(payload.status)) {
    errors.push(`Status must be one of: ${TASK_STATUSES.join(", ")}.`);
  }

  if (!validateDateString(payload.dueDateTime)) {
    errors.push("Due date/time must be a valid ISO 8601 date string.");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

function validateStatusUpdatePayload(payload) {
  const errors = [];

  if (!isPlainObject(payload)) {
    return {
      isValid: false,
      errors: ["Payload must be a JSON object."],
    };
  }

  if (typeof payload.status !== "string" || !TASK_STATUSES.includes(payload.status)) {
    errors.push(`Status must be one of: ${TASK_STATUSES.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

function normalizeCreateTaskPayload(payload) {
  return {
    title: payload.title.trim(),
    description:
      typeof payload.description === "string" && payload.description.trim().length > 0
        ? payload.description.trim()
        : null,
    status: payload.status,
    dueDateTime: new Date(payload.dueDateTime).toISOString(),
  };
}

function normalizeStatusPayload(payload) {
  return {
    status: payload.status,
  };
}

module.exports = {
  validateCreateTaskPayload,
  validateStatusUpdatePayload,
  normalizeCreateTaskPayload,
  normalizeStatusPayload,
  TITLE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
};

