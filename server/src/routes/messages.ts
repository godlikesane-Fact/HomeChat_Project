import { Router } from "express";
import { createMessage, deleteMessage, getMessageById, listMessagesTree } from "../messagesRepository.js";

const router = Router();

router.get("/", (_, res) => {
  const messages = listMessagesTree();
  res.json(messages);
});

router.post("/", (req, res) => {
  const { content, parentId } = req.body ?? {};
  const trimmed = typeof content === "string" ? content.trim() : "";

  if (!trimmed) {
    return res.status(400).json({ error: "内容不能为空" });
  }

  if (trimmed.length > 1000) {
    return res.status(400).json({ error: "内容超出限制" });
  }

  let parent: number | null = null;
  if (parentId !== undefined && parentId !== null) {
    const parsed = Number(parentId);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return res.status(400).json({ error: "parentId 非法" });
    }

    const parentRecord = getMessageById(parsed);
    if (!parentRecord) {
      return res.status(404).json({ error: "父级不存在" });
    }

    if (parentRecord.parentId !== null) {
      return res.status(400).json({ error: "仅允许回复吐槽和第一层回复" });
    }

    parent = parsed;
  }

  try {
    const record = createMessage({ content: trimmed, parentId: parent });
    res.status(201).json(record);
  } catch (error) {
    console.error("Failed to create message", error);
    res.status(500).json({ error: "服务器内部错误" });
  }
});

router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "id 非法" });
  }

  const target = getMessageById(id);
  if (!target || target.parentId !== null) {
    return res.status(404).json({ error: "仅允许删除顶层吐槽" });
  }

  try {
    deleteMessage(id);
    res.status(204).send();
  } catch (error) {
    console.error("Failed to delete message", error);
    res.status(500).json({ error: "服务器内部错误" });
  }
});

export default router;
