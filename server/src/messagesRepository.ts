import db from "./db.js";
import type { MessageNode, MessageRecord } from "./types.js";

interface CreateMessageInput {
  content: string;
  parentId: number | null;
}

const selectAllStatement = db.prepare(
  `SELECT id, parent_id AS parentId, content, created_at AS createdAt
   FROM messages
   ORDER BY created_at ASC`
);

const selectByIdStatement = db.prepare(
  `SELECT id, parent_id AS parentId, content, created_at AS createdAt
   FROM messages
   WHERE id = ?`
);

const insertStatement = db.prepare(
  `INSERT INTO messages (parent_id, content)
   VALUES (@parentId, @content)`
);

const deleteByIdStatement = db.prepare(
  `DELETE FROM messages WHERE id = ?`
);

export function listMessagesTree(): MessageNode[] {
  const rows = selectAllStatement.all() as MessageRecord[];
  const lookup = new Map<number, MessageNode>();
  const roots: MessageNode[] = [];

  for (const row of rows) {
    lookup.set(row.id, { ...row, replies: [] });
  }

  for (const row of rows) {
    const node = lookup.get(row.id)!;
    if (row.parentId == null) {
      roots.push(node);
    } else {
      const parent = lookup.get(row.parentId);
      if (parent && parent.parentId === null) {
        parent.replies.push(node);
      }
    }
  }

  for (const root of roots) {
    if (root.replies.length > 0) {
      root.replies.sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1));
      for (const reply of root.replies) {
        reply.replies = [];
      }
    }
  }

  roots.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return roots;
}

export function createMessage(input: CreateMessageInput): MessageRecord {
  const info = insertStatement.run(input);
  const newId = Number(info.lastInsertRowid);
  return selectByIdStatement.get(newId) as MessageRecord;
}

export function getMessageById(id: number): MessageRecord | undefined {
  return selectByIdStatement.get(id) as MessageRecord | undefined;
}

export function deleteMessage(id: number): void {
  deleteByIdStatement.run(id);
}
