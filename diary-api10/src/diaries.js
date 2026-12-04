import { Router } from "express";
import { db } from "./db.js";
import { requireAuth } from "./auth.js";

export const diaries = Router();
diaries.use(requireAuth);

function input(body = {}) {
    const title = String(body.title ?? "").trim();
    const date = String(body.diary_date ?? "");
    const text = String(body.body ?? "").trim();
    const mood = String(body.mood ?? " ");
    const parsed = new Date(date + "T00:00:00Z");
    if (!title || title.length > 150 || !text ||
          text.length > 15000 || mood.length > 20 ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isFinite(parsed.getTime()) ||
          parsed.toISOString().slice(0,10) !== date) return null;
    return [title, date, text, mood];
}

async function find(id, userId) {
    const [rows] = await db.execute(
       "SELECT * FROM diaries WHERE id=? AND user_id=?", [id, userId]
    );
    return rows[0];
}

diaries.get("/", async (req, res) => {
    const [rows] = await db.execute(
       "SELECT * FROM diaries WHERE user_id=? ORDER BY id DESC",
       [req.userId]
    );
    res.json(rows);
});

diaries.get("/:id", async (req, res) => {
    const row = await find(req.params.id, req.userId);
    if (!row) return res.status(404).json({ message: "Diary tidak ada" });
    res.json(row);
});

diaries.post("/", async (req, res) => {
    const data = input(req.body);
    if (!data) return res.status(400).json({ message: "Data tidak valid" });
    const [result] = await db.execute(
       `INSERT INTO diaries (user_id,title,diary_date,body,mood)
         VALUES (?,?,?,?,?)`, [req.userId, ...data]
    );
    res.status(201).json(await find(result.insertId, req.userId));
});

diaries.put("/:id", async (req, res) => {
    const data = input(req.body);
    if (!data) return res.status(400).json({ message: "Data tidak valid" });
    const [result] = await db.execute(
       `UPDATE diaries SET title=?,diary_date=?,body=?,mood=?
         WHERE id=? AND user_id=?`,
       [...data, req.params.id, req.userId]
    );
    if (!result.affectedRows) {
       return res.status(404).json({ message: "Diary tidak ada" });
    }
    res.json(await find(req.params.id, req.userId));
});

diaries.delete("/:id", async (req, res) => {
    const [result] = await db.execute(
       "DELETE FROM diaries WHERE id=? AND user_id=?",
       [req.params.id, req.userId]
    );
    if (!result.affectedRows) {
       return res.status(404).json({ message: "Diary tidak ada" });
    }
    res.json({ message: "Diary dihapus" });
});
