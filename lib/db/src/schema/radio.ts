import { pgTable, text, serial, real, bigint, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const songsTable = pgTable("songs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  artist: text("artist"),
  objectPath: text("object_path").notNull(),
  durationSeconds: real("duration_seconds"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSongSchema = createInsertSchema(songsTable).omit({ id: true, createdAt: true });
export type InsertSong = z.infer<typeof insertSongSchema>;
export type Song = typeof songsTable.$inferSelect;

export const jinglesTable = pgTable("jingles", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  objectPath: text("object_path").notNull(),
  durationSeconds: real("duration_seconds"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertJingleSchema = createInsertSchema(jinglesTable).omit({ id: true, createdAt: true });
export type InsertJingle = z.infer<typeof insertJingleSchema>;
export type Jingle = typeof jinglesTable.$inferSelect;

export const librarySongsTable = pgTable("library_songs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  artist: text("artist"),
  artworkUrl: text("artwork_url"),
  previewUrl: text("preview_url").notNull(),
  durationMs: bigint("duration_ms", { mode: "number" }),
  source: text("source").notNull().default("itunes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertLibrarySongSchema = createInsertSchema(librarySongsTable).omit({ id: true, createdAt: true });
export type InsertLibrarySong = z.infer<typeof insertLibrarySongSchema>;
export type LibrarySong = typeof librarySongsTable.$inferSelect;
