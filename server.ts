import "dotenv/config";
import crypto from "crypto";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ADMIN_USERNAME = "admin";
const ADMIN_SALT = "mango-apparel-vietnam-direct-salt";
const DEFAULT_ADMIN_HASH_HEX =
  "2b27b700058894865559f436cbe305905a035605d01125a04b68c94e02a1c7e9237214c5c6992281192b2a6a0c7adbf870386898f80ba3b7a4a0a0c29f8e79fb";

function verifyAdminPassword(inputPassword: string): boolean {
  const envPass = process.env.MANGO_ADMIN_PASSWORD;
  if (envPass && envPass.length > 0) {
    const a = Buffer.from(inputPassword, "utf8");
    const b = Buffer.from(envPass, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(inputPassword, ADMIN_SALT, 64);
  const expected = Buffer.from(DEFAULT_ADMIN_HASH_HEX, "hex");
  return crypto.timingSafeEqual(derived, expected);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.post("/api/admin/login", (req, res) => {
    const { username, password } = req.body as {
      username?: string;
      password?: string;
    };

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res
        .status(400)
        .json({ error: "관리자 아이디와 비밀번호를 모두 입력해 주세요." });
    }

    if (username.trim() !== ADMIN_USERNAME || !verifyAdminPassword(password)) {
      return res
        .status(401)
        .json({ error: "관리자 아이디 또는 비밀번호가 올바르지 않습니다." });
    }

    return res.json({
      authenticated: true,
      role: "admin",
      username: ADMIN_USERNAME,
    });
  });

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Mango Apparel server running at http://localhost:${PORT}`);
  });
}

startServer();
