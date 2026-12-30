import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";

// <uploads>/bills/<bill id>.pdf. The id must come from the database, never from the request
const dir = path.resolve(env.UPLOADS_DIR, "bills");

export const billStorage = {
  pathOf(billId: string) {
    return path.join(dir, `${billId}.pdf`);
  },

  /** Replaces the current file only after the new one is completely written. */
  async save(billId: string, content: Buffer) {
    await mkdir(dir, { recursive: true });
    const temporary = `${this.pathOf(billId)}.tmp`;
    await writeFile(temporary, content);
    await rename(temporary, this.pathOf(billId));
  },

  async remove(billId: string) {
    await rm(this.pathOf(billId), { force: true });
  },
};
