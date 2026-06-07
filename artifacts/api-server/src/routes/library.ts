import { Router } from "express";
import { db, librarySongsTable, insertLibrarySongSchema } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/library", async (req, res) => {
  const songs = await db.select().from(librarySongsTable).orderBy(librarySongsTable.createdAt);
  res.json(songs);
});

router.post("/library", async (req, res) => {
  const parsed = insertLibrarySongSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [song] = await db.insert(librarySongsTable).values(parsed.data).returning();
  res.status(201).json(song);
});

router.delete("/library/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const deleted = await db.delete(librarySongsTable).where(eq(librarySongsTable.id, id)).returning();
  if (deleted.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({ message: "Deleted" });
});

export default router;
