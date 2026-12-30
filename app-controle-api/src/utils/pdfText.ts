import { getDocumentProxy } from "unpdf";

export type Item = { text: string; x: number; y: number }; // y grows upwards

export const LINE = 2; // vertical tolerance for texts on the same line

/** Texts of each page, in reading order. Empty when the PDF is damaged or password-protected. */
export async function readPages(content: Buffer, maxPages: number): Promise<Item[][]> {
  try {
    const pdf = await getDocumentProxy(new Uint8Array(content));
    try {
      const pages: Item[][] = [];
      for (let number = 1; number <= Math.min(pdf.numPages, maxPages); number++) {
        const { items } = await (await pdf.getPage(number)).getTextContent();
        pages.push(
          items
            .flatMap((i) => ("str" in i && i.str.trim() ? [{ text: i.str.trim(), x: i.transform[4], y: i.transform[5] }] : []))
            .sort((a, b) => (Math.abs(a.y - b.y) > LINE ? b.y - a.y : a.x - b.x)),
        );
      }
      return pages;
    } finally {
      await pdf.loadingTask.destroy();
    }
  } catch {
    return [];
  }
}
