# DTS Developer Technical Test Solution

This repository contains a complete task-tracking system for caseworkers:

- Backend API with validation and error handling
- SQLite database persistence
- Frontend web app to create, view, update, and delete tasks
- Unit and integration tests
- API endpoint documentation

## Tech Stack

- Backend: Node.js HTTP server (no external backend framework)
- Database: SQLite via Node's built-in `node:sqlite`
- Frontend: Vanilla HTML/CSS/JavaScript
- Tests: Node built-in test runner (`node:test`)

## Prerequisites

- Node.js `>= 22.0.0`

## Run Locally

1. Start the app:

```bash
npm start
```

2. Open:

```text
http://localhost:3000
```

The SQLite file is created automatically at `data/tasks.db`.

## Run Tests

```bash
npm test
```

## API Documentation

Base URL: `http://localhost:3000`

### 1. Create task

- Method: `POST`
- Path: `/api/tasks`
- Body:

```json
{
  "title": "Review bundle",
  "description": "Optional description",
  "status": "pending",
  "dueDateTime": "2026-08-10T09:30:00.000Z"
}
```

- Success response: `201 Created`

```json
{
  "task": {
    "id": 1,
    "title": "Review bundle",
    "description": "Optional description",
    "status": "pending",
    "dueDateTime": "2026-08-10T09:30:00.000Z",
    "createdAt": "2026-03-19T12:00:00.000Z",
    "updatedAt": "2026-03-19T12:00:00.000Z"
  }
}
```

### 2. Get all tasks

- Method: `GET`
- Path: `/api/tasks`
- Success response: `200 OK`

```json
{
  "tasks": []
}
```

### 3. Get task by ID

- Method: `GET`
- Path: `/api/tasks/:id`
- Success response: `200 OK`
- Not found: `404 Not Found`

### 4. Update task status

- Method: `PATCH`
- Path: `/api/tasks/:id/status`
- Body:

```json
{
  "status": "completed"
}
```

- Success response: `200 OK`
- Not found: `404 Not Found`

### 5. Delete task

- Method: `DELETE`
- Path: `/api/tasks/:id`
- Success response: `204 No Content`
- Not found: `404 Not Found`

## Validation Rules

- `title`: required, non-empty string, max 120 chars
- `description`: optional string, max 1000 chars
- `status`: required, one of:
  - `pending`
  - `in_progress`
  - `completed`
- `dueDateTime`: required valid ISO 8601 date string

Invalid payloads return `400` with:

```json
{
  "error": "Validation failed.",
  "details": ["..."]
}
```

## Project Structure

```text
.
├── data/
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── src/
│   ├── app.js
│   ├── constants.js
│   ├── db.js
│   ├── http.js
│   ├── server.js
│   ├── taskRepository.js
│   └── validation.js
└── tests/
    ├── api.test.js
    └── validation.test.js
```

## Notes

- This implementation stores data in SQLite and serves the frontend from the same Node.js server.
- The frontend supports creating, listing, status updates, and deletion.
- Tests include validation unit tests and end-to-end API lifecycle coverage.

