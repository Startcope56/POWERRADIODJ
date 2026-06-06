import { Router } from "express";
import { db } from "@workspace/db";
import { songsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateSongBody, DeleteSongParams } from "@workspace/api-zod";

const router = Router();

router.get("/songs", async (req, res) => {
  try {
    const songs = await db.select().from(songsTable).orderBy(songsTable.createdAt);
    res.json(songs.map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist ?? null,
      objectPath: s.objectPath,
      durationSeconds: s.durationSeconds ?? null,
      createdAt: s.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list songs");
    res.status(500).json({ error: "Failed to list songs" });
  }
});

router.post("/songs", async (req, res) => {
  const parsed = CreateSongBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  try {
    const [song] = await db.insert(songsTable).values({
      title: parsed.data.title,
      artist: parsed.data.artist ?? null,
      objectPath: parsed.data.objectPath,
      durationSeconds: parsed.data.durationSeconds ?? null,
    }).returning();
    res.status(201).json({
      id: song.id,
      title: song.title,
      artist: song.artist ?? null,
      objectPath: song.objectPath,
      durationSeconds: song.durationSeconds ?? null,
      createdAt: song.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create song");
    res.status(500).json({ error: "Failed to create song" });
  }
});

router.delete("/songs/:id", async (req, res) => {
  const parsed = DeleteSongParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    const [deleted] = await db.delete(songsTable).where(eq(songsTable.id, parsed.data.id)).returning();
    if (!deleted) {
      res.status(404).json({ error: "Song not found" });
      return;
    }
    res.json({ message: "Song deleted" });
  } catch (err) {
    req.log.error({ err }, "Failed to delete song");
    res.status(500).json({ error: "Failed to delete song" });
  }
});

export default router;
