import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { Message } from "./types";

const apiHost = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const API_BASE = `${apiHost}/api/messages`;

const normalizeDate = (value: string) => `${value.replace(" ", "T")}Z`;

const formatDate = (value: string) => {
  const date = new Date(normalizeDate(value));
  return date.toLocaleString();
};

type ReplyHandler = (parentId: number, content: string) => Promise<void>;

type DeleteHandler = (id: number) => Promise<void>;

interface MessageItemProps {
  message: Message;
  onReply: ReplyHandler;
  onDelete: DeleteHandler;
  isChild?: boolean;
}

function MessageItem({ message, onReply, onDelete, isChild = false }: MessageItemProps) {
  const [isReplying, setIsReplying] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = replyContent.trim();
    if (!trimmed) {
      setError("回复内容不能为空");
      return;
    }
    setSubmitting(true);
    try {
      await onReply(message.id, trimmed);
      setReplyContent("");
      setIsReplying(false);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("回复失败，请稍后再试");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    if (!window.confirm("确定要删除这条吐槽及其所有回复吗？")) {
      return;
    }
    await onDelete(message.id);
  };

  return (
    <article className={isChild ? "message-item child" : "message-item"}>
      <header className="message-header">
        <div className="message-meta">
          <strong>家庭成员</strong>
          <time dateTime={normalizeDate(message.createdAt)}>{formatDate(message.createdAt)}</time>
        </div>
        {!isChild && (
          <div className="actions">
            <button
              type="button"
              className="menu-button"
              aria-label="更多操作"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              ⋯
            </button>
            {menuOpen && (
              <div className="menu">
                <button type="button" onClick={handleDelete}>
                  删除吐槽
                </button>
              </div>
            )}
          </div>
        )}
      </header>
      <p className="message-content">{message.content}</p>
      {!isChild && (
        <div className="message-actions">
          <button type="button" onClick={() => setIsReplying((prev) => !prev)}>
            {isReplying ? "取消回复" : "回复"}
          </button>
        </div>
      )}
      {isReplying && !isChild && (
        <form className="reply-form" onSubmit={handleReply}>
          <textarea
            value={replyContent}
            onChange={(event) => setReplyContent(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="写下你的回复..."
            required
          />
          {error && <span className="error-text">{error}</span>}
          <div className="reply-actions">
            <button type="submit" disabled={submitting}>
              {submitting ? "发送中..." : "发送回复"}
            </button>
          </div>
        </form>
      )}
      {message.replies.length > 0 && (
        <div className="children">
          {message.replies.map((reply) => (
            <article key={reply.id} className="message-item child">
              <header className="message-header">
                <div className="message-meta">
                  <strong>家庭成员</strong>
                  <time dateTime={normalizeDate(reply.createdAt)}>{formatDate(reply.createdAt)}</time>
                </div>
              </header>
              <p className="message-content">{reply.content}</p>
            </article>
          ))}
        </div>
      )}
    </article>
  );
}

function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(API_BASE);
      if (!response.ok) {
        throw new Error(`加载失败: ${response.status}`);
      }
      const data = (await response.json()) as Message[];
      setMessages(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("加载失败，请稍后刷新页面");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const handlePost = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = content.trim();
      if (!trimmed) {
        setError("内容不能为空");
        return;
      }
      setPosting(true);
      try {
        const response = await fetch(API_BASE, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: trimmed })
        });
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.error ?? "提交失败");
        }
        setContent("");
        await loadMessages();
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : "提交失败，请稍后再试");
      } finally {
        setPosting(false);
      }
    },
    [content, loadMessages]
  );

  const handleReply = useCallback<ReplyHandler>(
    async (parentId, replyContent) => {
      const response = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyContent, parentId })
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error ?? "回复失败");
      }
      await loadMessages();
    },
    [loadMessages]
  );

  const handleDelete = useCallback<DeleteHandler>(
    async (id) => {
      const response = await fetch(`${API_BASE}/${id}`, {
        method: "DELETE"
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error ?? "删除失败");
      }
      await loadMessages();
    },
    [loadMessages]
  );

  const contentLength = content.trim().length;
  const remaining = useMemo(() => 1000 - contentLength, [contentLength]);

  return (
    <main className="app">
      <header className="hero">
        <h1>房房黄黄树洞吐槽墙</h1>
        <p>随时倾诉，家人随时聆听。</p>
      </header>

      <section className="composer">
        <h2>发表吐槽</h2>
        <form onSubmit={handlePost}>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={4}
            maxLength={1000}
            placeholder={`写下让你想吐槽的事...\n（内容会即时展示给所有家庭成员）`}
            required
          />
          <div className="composer-actions">
            <span className={remaining < 0 ? "limit exceeded" : "limit"}>剩余 {remaining} 字</span>
            <button type="submit" disabled={posting}>
              {posting ? "发布中..." : "发布吐槽"}
            </button>
          </div>
        </form>
      </section>

      <section className="timeline">
        <div className="timeline-header">
          <h2>最新吐槽</h2>
          <button type="button" onClick={() => void loadMessages()} disabled={loading}>
            {loading ? "刷新中..." : "手动刷新"}
          </button>
        </div>
        {error && <p className="error-text">{error}</p>}
        {loading ? (
          <p className="placeholder">加载中...</p>
        ) : messages.length === 0 ? (
          <p className="placeholder">还没有吐槽，快来打破沉默吧！</p>
        ) : (
          <div className="message-list">
            {messages.map((message) => (
              <MessageItem key={message.id} message={message} onReply={handleReply} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
