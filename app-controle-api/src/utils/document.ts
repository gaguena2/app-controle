export type PersonType = "PF" | "PJ";

/** Removes punctuation. Letters are kept: CNPJs can be alphanumeric. */
export function cleanDocument(value: string) {
  return value.replace(/[^0-9a-z]/gi, "").toUpperCase();
}

export function personTypeOf(document: string): PersonType {
  return cleanDocument(document).length === 11 ? "PF" : "PJ";
}

/** Punctuated form, as documents may have been saved before normalization. */
export function formatDocument(document: string) {
  return document.length === 11
    ? document.replace(/^(.{3})(.{3})(.{3})(.{2})$/, "$1.$2.$3-$4")
    : document.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");
}

function checkDigit(base: string, maxWeight: number) {
  let weight = 2;
  let sum = 0;
  for (let i = base.length - 1; i >= 0; i--) {
    // "0"-"9" => 0-9, "A"-"Z" => 17-42 (Receita Federal rule)
    sum += (base.charCodeAt(i) - 48) * weight;
    weight = weight === maxWeight ? 2 : weight + 1;
  }
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

/** Expects a document already cleaned by `cleanDocument`. */
export function isValidDocument(doc: string) {
  const isCpf = /^\d{11}$/.test(doc);
  if (!isCpf && !/^[0-9A-Z]{12}\d{2}$/.test(doc)) return false;
  if (/^(.)\1+$/.test(doc)) return false;

  const maxWeight = isCpf ? 11 : 9;
  const base = doc.slice(0, -2);
  const first = checkDigit(base, maxWeight);
  const second = checkDigit(base + first, maxWeight);
  return doc.endsWith(`${first}${second}`);
}
