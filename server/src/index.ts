import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import messagesRouter from "./routes/messages.js";

const app = express();
const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? "0.0.0.0";

app.use(cors());
app.use(express.json());

app.get("/health", (_, res) => {
  res.json({ status: "ok" });
});

app.use("/api/messages", messagesRouter);

const clientDistPath = path.resolve(process.cwd(), "../client/dist");
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Home chat server listening on http://${HOST}:${PORT}`);
});
