export function formatMoney(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Valor para campo de texto: 22504 => "22.504,00" */
export function moneyToInput(value: number | null) {
  return value === null ? '' : value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Aceita "22.504,00", "22504,5", "22504" e "22504.50". Devolve null se não for um valor. */
export function parseMoney(text: string) {
  const clean = text.replace(/[R$\s]/g, '')
  if (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(clean)) return Number(clean.replaceAll('.', '').replace(',', '.'))
  if (/^\d+\.\d{1,2}$/.test(clean)) return Number(clean)
  return null
}

/** "2026-12-17" => "17/12/2026", sem passar por Date para não mudar de dia com o fuso */
export function formatIsoDate(date: string) {
  return date.split('-').reverse().join('/')
}
