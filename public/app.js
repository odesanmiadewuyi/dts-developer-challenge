const form = document.querySelector("#task-form");
const formMessage = document.querySelector("#form-message");
const listMessage = document.querySelector("#list-message");
const tasksList = document.querySelector("#tasks-list");
const emptyState = document.querySelector("#empty-state");
const refreshButton = document.querySelector("#refresh-button");
const taskTemplate = document.querySelector("#task-template");
const dueDateInput = document.querySelector("#dueDateTime");
const statusInput = document.querySelector("#status");

const STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In Progress",
  completed: "Completed",
};

function setMessage(element, text, variant) {
  if (!text) {
    element.textContent = "";
    element.className = "message hidden";
    return;
  }

  element.textContent = text;
  element.className = `message ${variant}`;
}

function formatDateTime(dateString) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function toIsoStringFromLocalDate(localDateString) {
  const date = new Date(localDateString);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

function toLocalDateInputValue(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return [
    date.getFullYear(),
    "-",
    pad(date.getMonth() + 1),
    "-",
    pad(date.getDate()),
    "T",
    pad(date.getHours()),
    ":",
    pad(date.getMinutes()),
  ].join("");
}

function setDefaultDueDate() {
  const date = new Date();
  date.setHours(date.getHours() + 1);
  dueDateInput.value = toLocalDateInputValue(date);
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const validationDetails = Array.isArray(payload.details)
      ? ` ${payload.details.join(" ")}`
      : "";
    throw new Error((payload.error || "Request failed.") + validationDetails);
  }

  return payload;
}

async function loadTasks() {
  try {
    setMessage(listMessage, "", "success");
    const payload = await request("/api/tasks");
    renderTasks(payload.tasks || []);
  } catch (error) {
    setMessage(listMessage, error.message, "error");
  }
}

function renderTasks(tasks) {
  tasksList.innerHTML = "";

  if (tasks.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  tasks.forEach((task) => {
    tasksList.appendChild(buildTaskElement(task));
  });
}

function buildTaskElement(task) {
  const fragment = taskTemplate.content.cloneNode(true);
  const card = fragment.querySelector(".task-card");
  const title = fragment.querySelector(".task-title");
  const description = fragment.querySelector(".task-description");
  const meta = fragment.querySelector(".task-meta");
  const statusChip = fragment.querySelector(".status-chip");
  const statusSelect = fragment.querySelector(".task-status-select");
  const deleteButton = fragment.querySelector(".task-delete-button");

  card.dataset.status = task.status;
  title.textContent = task.title;
  description.textContent = task.description || "No description provided.";
  meta.textContent = `Due: ${formatDateTime(task.dueDateTime)} | Created: ${formatDateTime(task.createdAt)}`;
  statusChip.textContent = STATUS_LABELS[task.status] || task.status;
  statusSelect.value = task.status;

  statusSelect.addEventListener("change", async () => {
    const previousStatus = task.status;
    const selectedStatus = statusSelect.value;

    try {
      const payload = await request(`/api/tasks/${task.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: selectedStatus }),
      });
      const updatedTask = payload.task;
      task.status = updatedTask.status;
      card.dataset.status = updatedTask.status;
      statusChip.textContent = STATUS_LABELS[updatedTask.status] || updatedTask.status;
      setMessage(listMessage, "Task status updated.", "success");
    } catch (error) {
      statusSelect.value = previousStatus;
      setMessage(listMessage, error.message, "error");
    }
  });

  deleteButton.addEventListener("click", async () => {
    try {
      await request(`/api/tasks/${task.id}`, {
        method: "DELETE",
      });
      setMessage(listMessage, "Task deleted.", "success");
      await loadTasks();
    } catch (error) {
      setMessage(listMessage, error.message, "error");
    }
  });

  return fragment;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(formMessage, "", "success");

  try {
    const formData = new FormData(form);
    const payload = {
      title: String(formData.get("title") || "").trim(),
      description: String(formData.get("description") || "").trim(),
      status: String(formData.get("status") || "pending"),
      dueDateTime: toIsoStringFromLocalDate(String(formData.get("dueDateTime") || "")),
    };

    await request("/api/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    form.reset();
    statusInput.value = "pending";
    setDefaultDueDate();
    setMessage(formMessage, "Task created.", "success");
    await loadTasks();
  } catch (error) {
    setMessage(formMessage, error.message, "error");
  }
});

refreshButton.addEventListener("click", async () => {
  await loadTasks();
});

setDefaultDueDate();
void loadTasks();
