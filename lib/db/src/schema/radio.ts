import { pgTable, text, serial, real, timestamp } from "drizzle-orm/pg-core";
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
