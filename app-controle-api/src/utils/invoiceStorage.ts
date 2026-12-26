import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";

const root = path.resolve(env.UPLOADS_DIR);

// <uploads>/<client id>/<invoice id>.pdf. Both ids must come from the database, never from the request
function clientDir(clientId: string) {
  return path.join(root, clientId);
}

export const invoiceStorage = {
  pathOf(clientId: string, invoiceId: string) {
    return path.join(clientDir(clientId), `${invoiceId}.pdf`);
  },

  async save(clientId: string, invoiceId: string, content: Buffer) {
    await mkdir(clientDir(clientId), { recursive: true });
    await writeFile(this.pathOf(clientId, invoiceId), content, { flag: "wx" });
  },

  async remove(clientId: string, invoiceId: string) {
    await rm(this.pathOf(clientId, invoiceId), { force: true });
  },

  async removeAll(clientId: string) {
    await rm(clientDir(clientId), { recursive: true, force: true });
  },
};
