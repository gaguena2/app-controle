// "Linha digitável": the number typed to pay a boleto. Two kinds exist:
// - bank boleto: 47 digits;
// - "arrecadação" (utilities and taxes): 48 digits, starting with 8.
// Check digits follow the FEBRABAN rules, so a misread digit is caught.

const DAY = 24 * 60 * 60 * 1000;

function mod10(digits: string) {
  let sum = 0;
  let weight = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    const product = Number(digits[i]) * weight;
    sum += product > 9 ? product - 9 : product;
    weight = weight === 2 ? 1 : 2;
  }
  return (10 - (sum % 10)) % 10;
}

/** Remainder of the sum with weights from 2 to 9, right to left. */
function mod11Rest(digits: string) {
  let sum = 0;
  let weight = 2;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += Number(digits[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  return sum % 11;
}

function isValidBankLine(line: string) {
  const fields = [line.slice(0, 10), line.slice(10, 21), line.slice(21, 32)];
  if (!fields.every((f) => mod10(f.slice(0, -1)) === Number(f.at(-1)))) return false;
  // The barcode without its own check digit, which is printed alone as the 4th field
  const barcode = line.slice(0, 4) + line.slice(33) + line.slice(4, 9) + line.slice(10, 20) + line.slice(21, 31);
  const digit = 11 - mod11Rest(barcode);
  return (digit > 9 ? 1 : digit) === Number(line[32]);
}

function isValidCollectionLine(line: string) {
  const digitOf = (digits: string) => {
    if (line[2] === "6" || line[2] === "7") return mod10(digits);
    const rest = mod11Rest(digits);
    return rest < 2 ? 0 : 11 - rest;
  };
  if (!/^8\d[6-9]/.test(line)) return false;
  const blocks = [0, 12, 24, 36].map((start) => line.slice(start, start + 12));
  if (!blocks.every((b) => digitOf(b.slice(0, 11)) === Number(b[11]))) return false;
  const barcode = blocks.map((b) => b.slice(0, 11)).join("");
  return digitOf(barcode.slice(0, 3) + barcode.slice(4)) === Number(barcode[3]);
}

/** Expects digits only. */
export function isValidDigitableLine(line: string) {
  if (/^\d{47}$/.test(line)) return isValidBankLine(line);
  return /^\d{48}$/.test(line) && isValidCollectionLine(line);
}

/** Amount and due date carried by a valid line. Null when it does not have them. */
export function decodeDigitableLine(line: string, today: string) {
  if (line.length === 48) {
    // Only 6 and 8 mean an amount in reais. The due date has no standard position
    const cents = line[2] === "6" || line[2] === "8" ? Number(line.slice(4, 11) + line.slice(12, 16)) : 0;
    return { amount: cents ? cents / 100 : null, dueDate: null };
  }
  const cents = Number(line.slice(37));
  return { amount: cents ? cents / 100 : null, dueDate: dueDateOf(Number(line.slice(33, 37)), today) };
}

/**
 * Days since 1997-10-07. After 9999 (2025-02-21) it went back to 1000, so each
 * factor stands for dates 9000 days apart: the closest to today is the right one.
 */
function dueDateOf(factor: number, today: string) {
  if (factor < 1000) return null;
  const now = Date.parse(today);
  let date = Date.UTC(1997, 9, 7) + factor * DAY;
  while (Math.abs(date + 9000 * DAY - now) < Math.abs(date - now)) date += 9000 * DAY;
  return new Date(date).toISOString().slice(0, 10);
}

/** Every valid line printed in a text, without repetition (the same one is usually printed twice). */
export function findDigitableLines(text: string) {
  const patterns = [
    /(?<!\d)\d{5}[.\s]*\d{5}[.\s]*\d{5}[.\s]*\d{6}[.\s]*\d{5}[.\s]*\d{6}\s*\d\s*\d{14}(?!\d)/g,
    /(?<!\d)8\d{10}[-.\s]*\d(?:\s*\d{11}[-.\s]*\d){3}(?!\d)/g,
  ];
  const found = patterns.flatMap((pattern) => text.match(pattern) ?? []).map((line) => line.replace(/\D/g, ""));
  return [...new Set(found)].filter(isValidDigitableLine);
}
