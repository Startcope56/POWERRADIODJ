import { Router } from "express";
import { db } from "@workspace/db";
import { jinglesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateJingleBody, DeleteJingleParams } from "@workspace/api-zod";

const JINGLE_LIMIT = 4;

const router = Router();

router.get("/jingles", async (req, res) => {
  try {
    const jingles = await db.select().from(jinglesTable).orderBy(jinglesTable.createdAt);
    res.json(jingles.map((j) => ({
      id: j.id,
      title: j.title,
      objectPath: j.objectPath,
      durationSeconds: j.durationSeconds ?? null,
      createdAt: j.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list jingles");
    res.status(500).json({ error: "Failed to list jingles" });
  }
});

router.post("/jingles", async (req, res) => {
  const parsed = CreateJingleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  try {
    const existing = await db.select().from(jinglesTable);
    if (existing.length >= JINGLE_LIMIT) {
      res.status(400).json({ error: `Maximum of ${JINGLE_LIMIT} jingles allowed` });
      return;
    }
    const [jingle] = await db.insert(jinglesTable).values({
      title: parsed.data.title,
      objectPath: parsed.data.objectPath,
      durationSeconds: parsed.data.durationSeconds ?? null,
    }).returning();
    res.status(201).json({
      id: jingle.id,
      title: jingle.title,
      objectPath: jingle.objectPath,
      durationSeconds: jingle.durationSeconds ?? null,
      createdAt: jingle.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create jingle" );
    res.status(500).json({ error: "Failed to create jingle" });
  }
});

router.delete("/jingles/:id", async (req, res) => {
  const parsed = DeleteJingleParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [deleted] = await db.delete(jinglesTable).where(eq(jinglesTable.id, parsed.data.id)).returning();
    if (!deleted) {
      res.status(404).json({ error: "Jingle not found" });
      return;
    }
    res.json({ message: "Jingle deleted" });
  } catch (err) {
    req.log.error({ err }, "Failed to delete jingle");
    res.status(500).json({ error: "Failed to delete jingle" });
  }
});

export default router;
