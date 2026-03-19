const fs = require("node:fs/promises");
const path = require("node:path");
const { initDatabase } = require("./db");
const {
  validateCreateTaskPayload,
  validateStatusUpdatePayload,
  normalizeCreateTaskPayload,
  normalizeStatusPayload,
} = require("./validation");
const {
  HttpError,
  sendJson,
  sendText,
  sendNoContent,
  parseJsonBody,
} = require("./http");
const TaskRepository = require("./taskRepository");

const PUBLIC_DIRECTORY = path.resolve(__dirname, "..", "public");
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

function toFilePathFromUrlPathname(pathname) {
  const pathnameWithoutSlashes = pathname.replace(/^\/+/, "");
  const safeRelativePath = pathnameWithoutSlashes === "" ? "index.html" : pathnameWithoutSlashes;
  const resolvedPath = path.resolve(PUBLIC_DIRECTORY, safeRelativePath);

  if (!resolvedPath.startsWith(PUBLIC_DIRECTORY)) {
    throw new HttpError(403, "Access denied.");
  }

  return resolvedPath;
}

async function serveStaticFile(response, pathname) {
  const filePath = toFilePathFromUrlPathname(pathname);

  try {
    const fileContent = await fs.readFile(filePath);
    const extension = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[extension] || "application/octet-stream";
    sendText(response, 200, fileContent, contentType);
  } catch (error) {
    if (error.code === "ENOENT") {
      sendText(response, 404, "Not found");
      return;
    }

    throw error;
  }
}

async function handleCreateTask(request, response, repository) {
  const payload = await parseJsonBody(request);
  const validation = validateCreateTaskPayload(payload);

  if (!validation.isValid) {
    sendJson(response, 400, {
      error: "Validation failed.",
      details: validation.errors,
    });
    return;
  }

  const normalizedPayload = normalizeCreateTaskPayload(payload);
  const createdTask = repository.create(normalizedPayload);

  sendJson(response, 201, {
    task: createdTask,
  });
}

function handleGetAllTasks(response, repository) {
  sendJson(response, 200, {
    tasks: repository.getAll(),
  });
}

function handleGetTaskById(response, repository, id) {
  const task = repository.getById(id);

  if (!task) {
    sendJson(response, 404, {
      error: `Task ${id} was not found.`,
    });
    return;
  }

  sendJson(response, 200, {
    task,
  });
}

async function handleUpdateTaskStatus(request, response, repository, id) {
  const payload = await parseJsonBody(request);
  const validation = validateStatusUpdatePayload(payload);

  if (!validation.isValid) {
    sendJson(response, 400, {
      error: "Validation failed.",
      details: validation.errors,
    });
    return;
  }

  const normalizedPayload = normalizeStatusPayload(payload);
  const updatedTask = repository.updateStatus(id, normalizedPayload.status);

  if (!updatedTask) {
    sendJson(response, 404, {
      error: `Task ${id} was not found.`,
    });
    return;
  }

  sendJson(response, 200, {
    task: updatedTask,
  });
}

function handleDeleteTask(response, repository, id) {
  const deleted = repository.delete(id);

  if (!deleted) {
    sendJson(response, 404, {
      error: `Task ${id} was not found.`,
    });
    return;
  }

  sendNoContent(response);
}

async function handleApiRequest(request, response, repository, pathname) {
  if (request.method === "POST" && pathname === "/api/tasks") {
    await handleCreateTask(request, response, repository);
    return;
  }

  if (request.method === "GET" && pathname === "/api/tasks") {
    handleGetAllTasks(response, repository);
    return;
  }

  const singleTaskMatch = pathname.match(/^\/api\/tasks\/(\d+)$/);
  if (singleTaskMatch) {
    const taskId = Number(singleTaskMatch[1]);

    if (request.method === "GET") {
      handleGetTaskById(response, repository, taskId);
      return;
    }

    if (request.method === "DELETE") {
      handleDeleteTask(response, repository, taskId);
      return;
    }
  }

  const statusUpdateMatch = pathname.match(/^\/api\/tasks\/(\d+)\/status$/);
  if (statusUpdateMatch && request.method === "PATCH") {
    const taskId = Number(statusUpdateMatch[1]);
    await handleUpdateTaskStatus(request, response, repository, taskId);
    return;
  }

  sendJson(response, 404, {
    error: "Endpoint not found.",
  });
}

function createApp(options = {}) {
  const dbPath = options.dbPath || path.resolve(__dirname, "..", "data", "tasks.db");
  const db = initDatabase(dbPath);
  const repository = new TaskRepository(db);

  const handler = async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

      if (url.pathname.startsWith("/api/")) {
        await handleApiRequest(request, response, repository, url.pathname);
        return;
      }

      if (request.method !== "GET") {
        sendJson(response, 405, {
          error: "Method not allowed.",
        });
        return;
      }

      await serveStaticFile(response, url.pathname);
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(response, error.statusCode, {
          error: error.message,
        });
        return;
      }

      console.error(error);
      sendJson(response, 500, {
        error: "Internal server error.",
      });
    }
  };

  return {
    handler,
    close() {
      db.close();
    },
  };
}

module.exports = {
  createApp,
};

