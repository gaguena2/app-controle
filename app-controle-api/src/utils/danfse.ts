import { getDocumentProxy } from "unpdf";
import { cleanDocument } from "./document.js";

type Item = { text: string; x: number; y: number }; // y grows upwards

const LINE = 2; // vertical tolerance for texts on the same line
const COLUMN_WIDTH = 140;
const CUSTOMER = "TOMADOR / ADQUIRENTE";

/**
 * Reads the national NFS-e layout (DANFSe), where each value is printed right
 * below its label. Fields not found come back as null, so an unknown layout or
 * a scanned document results in all nulls.
 */
export async function readDanfse(content: Buffer) {
  const items = await readItems(content);

  // Some labels repeat (provider and customer), so the search can start below a section title
  const find = (label: string, below?: string) => {
    const top = below ? items.find((i) => i.text === below)?.y : Infinity;
    if (top === undefined) return undefined;
    return items.find((i) => i.text === label && i.y <= top + LINE);
  };

  // `columns`: how many of the 4 columns the value may use. Goes up to 2 lines down, before the next label
  const value = (label: string, below?: string, columns = 1) => {
    const at = find(label, below);
    if (!at) return null;
    const column = items.filter((i) => i.x >= at.x - 3 && i.x < at.x + COLUMN_WIDTH * columns && i.y < at.y - LINE && i.y > at.y - 17);
    const text = column.map((i) => i.text).join(" ").trim();
    return text && text !== "-" ? text : null;
  };

  // The description may take several lines, up to the next section
  const description = () => {
    const start = find("Descrição do Serviço");
    const end = find("TRIBUTAÇÃO MUNICIPAL (ISSQN)");
    if (!start || !end) return null;
    const lines = items.filter((i) => i.y < start.y - LINE && i.y > end.y + LINE);
    return lines.map((i) => i.text).join(" ").trim().slice(0, 1000) || null;
  };

  // Printed without a label, between the service code and the description
  const serviceName = () => {
    const code = find("Código de Tributação Nacional/Municipal");
    const end = find("Descrição do Serviço");
    if (!code || !end) return null;
    const lines = items.filter((i) => i.y < code.y - 12 && i.y > end.y + LINE);
    return lines.map((i) => i.text).join(" ").trim().slice(0, 300) || null;
  };

  const withheld = value("Retenção do ISSQN");
  const accessKey = value("CHAVE DE ACESSO DA NFS-e")?.replace(/\s/g, "") ?? "";

  // The client in our records. Null when the invoice has no customer (or could not be read)
  const customer = () => {
    const name = value("Nome / Nome Empresarial", CUSTOMER, 2);
    const document = value("CNPJ / CPF / NIF", CUSTOMER);
    if (!name && !document) return null;
    const [city, state] = splitPair(value("Município / Sigla UF", CUSTOMER));
    const [cityIbgeCode, zipCode] = splitPair(value("Código IBGE / CEP", CUSTOMER));
    return {
      name,
      document: document && cleanDocument(document),
      email: value("E-mail", CUSTOMER, 2)?.toLowerCase() ?? null,
      phone: value("Telefone", CUSTOMER),
      municipalRegistration: value("Indicador Municipal (Inscrição)", CUSTOMER),
      address: {
        ...parseStreet(value("Endereço", CUSTOMER, 2)),
        city,
        state,
        zipCode: zipCode?.replace(/\D/g, "") || null,
        cityIbgeCode,
      },
    };
  };

  return {
    invoiceNumber: value("NÚMERO DA NFS-e"),
    accessKey: /^[0-9A-Z]{50}$/.test(accessKey) ? accessKey : null,
    saleDate: toIsoDate(value("COMPETÊNCIA DA NFS-e")),
    description: description(),
    serviceCode: value("Código de Tributação Nacional/Municipal")?.split("/")[0].trim() || null,
    amount: toNumber(value("VALOR DA OPERAÇÃO / SERVIÇO")),
    issAmount: toNumber(value("ISSQN Apurado")),
    issuedAt: toIsoDateTime(value("DATA E HORA DA EMISSÃO DA NFS-e")),
    dpsNumber: value("NÚMERO DA DPS"),
    dpsSeries: value("SÉRIE DA DPS"),
    serviceName: serviceName(),
    nbsCode: value("Código da NBS"),
    serviceLocation: toLocation(value("Local da Prestação / Sigla UF / País")),
    issLocation: toLocation(value("Município / Sigla UF / País de Incidência do ISSQN")),
    issBase: toNumber(value("BC ISSQN")),
    issRate: toNumber(value("Alíquota Aplicada")),
    issWithheld: withheld ? !/^não/i.test(withheld) : null,
    irrfAmount: toNumber(value("IRRF")),
    socialSecurityAmount: toNumber(value("Contribuição Previdenciária - Retida")),
    socialContributionsAmount: toNumber(value("Contribuições Sociais - Retidas")),
    pisAmount: toNumber(value("PIS - Débito Apuração Própria")),
    cofinsAmount: toNumber(value("COFINS - Débito Apuração Própria")),
    unconditionalDiscount: toNumber(value("Desconto Incondicionado")),
    conditionalDiscount: toNumber(value("Desconto Condicionado")),
    totalWithheld: toNumber(value("Total das Retenções (ISSQN / Federais)")),
    ibsCbsAmount: toNumber(value("Total do IBS/CBS")),
    netAmount: toNumber(value("VALOR LÍQUIDO DA NFS-e")),
    customer: customer(),
  };
}

export type InvoiceData = Awaited<ReturnType<typeof readDanfse>>;

async function readItems(content: Buffer): Promise<Item[]> {
  try {
    const pdf = await getDocumentProxy(new Uint8Array(content));
    try {
      const { items } = await (await pdf.getPage(1)).getTextContent();
      return items
        .flatMap((i) => ("str" in i && i.str.trim() ? [{ text: i.str.trim(), x: i.transform[4], y: i.transform[5] }] : []))
        .sort((a, b) => (Math.abs(a.y - b.y) > LINE ? b.y - a.y : a.x - b.x));
    } finally {
      await pdf.loadingTask.destroy();
    }
  } catch {
    return []; // damaged or password-protected: the user fills the sale in by hand
  }
}

/** "Bariri / SP" => ["Bariri", "SP"] */
function splitPair(text: string | null) {
  const [first, second] = (text ?? "").split(" / ").map((part) => (part.trim() === "-" ? "" : part.trim()));
  return [first || null, second || null];
}

/** "TRES IRMAOS, SN, SALA 03, MIL ALQUEIRES": street, number, complement (optional) and district. */
function parseStreet(text: string | null) {
  const parts = (text ?? "").split(",").map((part) => part.trim()).filter(Boolean);
  // The street itself may have commas, so the number is what marks where it ends
  const at = parts.findIndex((part, i) => i > 0 && /^(s\/?n[ºo°]?|\d+\s?[a-z]?)$/i.test(part));
  if (at === -1) return { street: parts.join(", ") || null, number: null, complement: null, district: null };
  const rest = parts.slice(at + 1);
  return {
    street: parts.slice(0, at).join(", "),
    number: parts[at],
    complement: rest.slice(0, -1).join(", ") || null,
    district: rest.at(-1) ?? null,
  };
}

/** "R$ 22.504,00" => 22504 and "5,00 %" => 5 */
function toNumber(text: string | null) {
  const match = text?.match(/^(?:R\$\s*)?([\d.]+,\d{2})(?:\s*%)?$/);
  return match ? Number(match[1].replaceAll(".", "").replace(",", ".")) : null;
}

/** "17/12/2026 13:45:58" => "2026-12-17T13:45:58" */
function toIsoDateTime(text: string | null) {
  const time = text?.match(/\d{2}:\d{2}:\d{2}$/)?.[0];
  const date = toIsoDate(text);
  return date && time ? `${date}T${time}` : null;
}

/** "Rubinéia / SP / -" => "Rubinéia / SP" */
function toLocation(text: string | null) {
  return text?.split(" / ").filter((part) => part.trim() !== "-").join(" / ") || null;
}

/** "17/12/2026" => "2026-12-17" */
function toIsoDate(text: string | null) {
  const match = text?.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}
