import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "./db.js";

export const auth = Router();
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("GANTI")) {
    throw new Error("JWT_SECRET belum dikonfigurasi");
}

function credentials(body) {
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = body.password;
    return { email, password };
}

// Register: simpan hash, bukan password asli
auth.post("/register", async (req, res) => {
    const { email, password } = credentials(req.body ?? {});
    const name = String(req.body?.name ?? "").trim();
    if (!name || name.length > 100 || email.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          typeof password !== "string" || password.length < 8 ||
          Buffer.byteLength(password, "utf8") > 72) {
       return res.status(400).json({ message: "Input tidak valid" });
    }
    const hash = await bcrypt.hash(password, 12);
    try {
       const [result] = await db.execute(
          "INSERT INTO users (name,email,password_hash) VALUES (?,?,?)",
          [name, email, hash]
       );
       res.status(201).json({ id: result.insertId, name, email });
    } catch (error) {
       if (error.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ message: "Email sudah terdaftar" });
       }
       throw error;
    }
});

auth.post("/login", async (req, res) => {
    const { email, password } = credentials(req.body ?? {});
    if (typeof password !== "string" ||
          Buffer.byteLength(password, "utf8") > 72) {
       return res.status(401).json({ message: "Login gagal" });
    }
    const [rows] = await db.execute(
       "SELECT * FROM users WHERE email = ?", [email]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
       return res.status(401).json({ message: "Email/password salah" });
    }
    const token = jwt.sign({ sub: String(user.id) }, secret,
       { algorithm: "HS256", expiresIn: "1h" });
    res.json({ token, user: {
       id: user.id, name: user.name, email: user.email
    }});
});

export function requireAuth(req, res, next) {
    const header = req.get("Authorization") || "";
    if (!header.startsWith("Bearer ")) {
       return res.status(401).json({ message: "Token diperlukan" });
    }
    try {
       const payload = jwt.verify(header.slice(7), secret,
          { algorithms: ["HS256"] });
       const id = Number(payload.sub);
       if (!Number.isSafeInteger(id) || id < 1) throw new Error();
       req.userId = id;
    } catch {
       return res.status(401).json({ message: "Token tidak valid/expired" });
    }
    next();
}

auth.get("/me", requireAuth, async (req, res) => {
    const [rows] = await db.execute(
       "SELECT id,name,email FROM users WHERE id = ?", [req.userId]
    );
    if (!rows[0]) return res.status(401).json({ message: "Akun tidak ada" });
    res.json(rows[0]);
});
