import { decodeDigitableLine, findDigitableLines } from "./digitableLine.js";
import { cleanDocument, isValidDocument } from "./document.js";
import { LINE, readPages, type Item } from "./pdfText.js";
import { today } from "./dates.js";

const MAX_PAGES = 60; // enough for a booklet of installments
const VALUE_HEIGHT = 24; // how far below its label a value may be

const SUPPLIER =
  /^(?:nome do )?(?:benefici[áa]rio|cedente)(?:\s+final)?(?:\s*[/(\-–]?\s*(?:cedente|benefici[áa]rio|nome|cpf|cnpj|endere[çc]o|raz[ãa]o social)\)?)*\s*(?::\s*(.*))?$/i;
const DUE_DATE = /^(?:data d[eo] )?vencimento\s*(?::\s*(.*))?$/i;
const AMOUNT = /^\(?=?\)?\s*valor (?:do documento|total|a pagar)\s*(?:\(?R\$\)?)?\s*(?::\s*(.*))?$/i;
const DOCUMENT_NUMBER = /^(?:n[ºo°.]*|n[úu]mero)\s*(?:do |de )?documento\s*(?::\s*(.*))?$/i;
const ANY_LABEL =
  /^(?:nome do )?(?:benefici|cedente|pagador|sacado|ag[êe]ncia|vencimento|data d|nosso n|n[ºo°.]* ?(?:do )?doc|n[úu]mero do doc|esp[ée]cie|aceite|carteira|quantidade|\(?[=\-+]?\)? ?valor|local de pag|uso do banco|instru[çc]|endere[çc]o|cpf|cnpj)/i;
const DOCUMENT = /[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}|\d{3}\.\d{3}\.\d{3}-\d{2}|(?<!\d)\d{14}(?!\d)/;

export type BoletoData = {
  supplierName: string | null;
  supplierDocument: string | null;
  documentNumber: string | null;
  digitableLine: string | null;
  dueDate: string | null;
  amount: number | null;
};

/**
 * Reads the boletos of a PDF: usually one, or several in a booklet. The amount
 * and due date come from the digitable line, which has check digits. The rest
 * depends on the layout of each bank. Always returns at least one item, with
 * nulls for what was not found.
 */
export async function readBoletos(content: Buffer): Promise<BoletoData[]> {
  const pages = await readPages(content, MAX_PAGES);
  const boletos = new Map<string, BoletoData>();

  for (const items of pages) {
    const lines = findDigitableLines(items.map((i) => i.text).join(" "));
    const printed = lines.length ? readPrinted(items) : null;
    for (const line of lines) {
      if (boletos.has(line)) continue;
      const decoded = decodeDigitableLine(line, today());
      // With several boletos on the page, there is no telling whose the printed values are
      const own = lines.length === 1 ? printed : null;
      boletos.set(line, {
        supplierName: printed!.supplierName,
        supplierDocument: printed!.supplierDocument,
        documentNumber: own?.documentNumber ?? null,
        digitableLine: line,
        dueDate: decoded.dueDate ?? own?.dueDate ?? null,
        amount: decoded.amount ?? own?.amount ?? null,
      });
    }
  }
  if (boletos.size) return [...boletos.values()];
  return [{ ...readPrinted(pages[0] ?? []), digitableLine: null }];
}

function readPrinted(items: Item[]) {
  return {
    ...readSupplier(items),
    documentNumber: valuesOf(items, DOCUMENT_NUMBER).find((v) => /\d/.test(v))?.slice(0, 50) ?? null,
    dueDate: firstMatch(valuesOf(items, DUE_DATE), toIsoDate),
    amount: firstMatch(valuesOf(items, AMOUNT), toAmount),
  };
}

function readSupplier(items: Item[]) {
  let supplierName: string | null = null;
  let supplierDocument: string | null = null;
  // "Beneficiário final" first: the other may be just the company that issues the boletos
  const labels = items.filter((i) => SUPPLIER.test(i.text)).sort((a, b) => Number(/final/i.test(b.text)) - Number(/final/i.test(a.text)));

  for (const label of labels) {
    const lines = valueLines(items, label, SUPPLIER);
    const name = lines.map(cleanName).find((text) => (text.match(/\p{L}/gu)?.length ?? 0) >= 3);
    if (!name || (supplierName && supplierName !== name)) continue;
    supplierName = name;
    // Either next to the name or in its own cell of the same row. Never elsewhere, as it could be the payer's
    const cell = items.find((i) => Math.abs(i.y - label.y) <= LINE && i.x > label.x && /^(?:cpf|cnpj)/i.test(i.text));
    const texts = [...lines, ...(cell ? [cell.text, ...valueLines(items, cell, /$^/)] : [])];
    supplierDocument ??= firstMatch(texts, toDocument);
    if (supplierDocument) break;
  }
  return { supplierName, supplierDocument };
}

/** "ACME LTDA - CNPJ: 11.222.333/0001-81 - Rua X" => "ACME LTDA" */
function cleanName(text: string) {
  const [before, after = ""] = text.split(DOCUMENT);
  const trim = (part: string) =>
    part
      .replace(/\b(?:CPF|CNPJ)\b[\s/:.]*/gi, " ")
      .replace(/\s+/g, " ")
      .replace(/^[\s\-–|/:,.]+|[\s\-–|/:,(]+$/g, "");
  return (trim(before) || trim(after)).slice(0, 150);
}

const valuesOf = (items: Item[], label: RegExp) =>
  items.filter((i) => label.test(i.text)).flatMap((i) => valueLines(items, i, label));

/** The value of a label: after its colon, or in the lines right below it, within its column. */
function valueLines(items: Item[], label: Item, pattern: RegExp) {
  const inline = label.text.match(pattern)?.[1]?.trim();
  if (inline) return [inline];
  const right = items.filter((i) => Math.abs(i.y - label.y) <= LINE && i.x > label.x + 5);
  if (label.text.endsWith(":") && right.length) return [right[0].text];

  const end = Math.min(...right.map((i) => i.x)) - 3;
  const below = items.filter((i) => i.x >= label.x - 5 && i.x < end && i.y < label.y - LINE && i.y > label.y - VALUE_HEIGHT);
  const lines: Item[][] = [];
  for (const item of below) {
    const last = lines.at(-1);
    if (last && Math.abs(last[0].y - item.y) <= LINE) last.push(item);
    else lines.push([item]);
  }
  const texts = lines.map((line) => line.map((i) => i.text).join(" "));
  const next = texts.findIndex((text) => ANY_LABEL.test(text));
  return next === -1 ? texts : texts.slice(0, next);
}

function firstMatch<T>(texts: string[], parse: (text: string) => T | null) {
  for (const text of texts) {
    const value = parse(text);
    if (value !== null) return value;
  }
  return null;
}

function toDocument(text: string) {
  const document = cleanDocument(text.match(DOCUMENT)?.[0] ?? "");
  return isValidDocument(document) ? document : null;
}

function toIsoDate(text: string) {
  const match = text.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

function toAmount(text: string) {
  const match = text.match(/(?<![\d.,])(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})(?!\d)/);
  return match ? Number(`${match[1].replaceAll(".", "")}.${match[2]}`) || null : null;
}
