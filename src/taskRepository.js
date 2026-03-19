class TaskRepository {
  constructor(db) {
    this.db = db;
  }

  rowToTask(row) {
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      status: row.status,
      dueDateTime: row.due_date_time,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  create(task) {
    const timestamp = new Date().toISOString();
    const statement = this.db.prepare(`
      INSERT INTO tasks (title, description, status, due_date_time, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = statement.run(
      task.title,
      task.description,
      task.status,
      task.dueDateTime,
      timestamp,
      timestamp
    );

    return this.getById(Number(result.lastInsertRowid));
  }

  getById(id) {
    const statement = this.db.prepare(`
      SELECT id, title, description, status, due_date_time, created_at, updated_at
      FROM tasks
      WHERE id = ?
    `);

    return this.rowToTask(statement.get(id));
  }

  getAll() {
    const statement = this.db.prepare(`
      SELECT id, title, description, status, due_date_time, created_at, updated_at
      FROM tasks
      ORDER BY datetime(due_date_time) ASC, id ASC
    `);

    return statement.all().map((row) => this.rowToTask(row));
  }

  updateStatus(id, status) {
    const statement = this.db.prepare(`
      UPDATE tasks
      SET status = ?, updated_at = ?
      WHERE id = ?
    `);
    const timestamp = new Date().toISOString();
    const result = statement.run(status, timestamp, id);

    if (result.changes === 0) {
      return null;
    }

    return this.getById(id);
  }

  delete(id) {
    const statement = this.db.prepare(`
      DELETE FROM tasks
      WHERE id = ?
    `);

    const result = statement.run(id);
    return result.changes > 0;
  }
}

module.exports = TaskRepository;

