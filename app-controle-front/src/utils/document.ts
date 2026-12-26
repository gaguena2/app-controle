import type { PersonType } from '../types/client.ts'

// CNPJ pode ter letras, então só a pontuação é removida
export function cleanDocument(value: string) {
  return value.replace(/[^0-9a-z]/gi, '').toUpperCase()
}

export function maskDocument(value: string, type: PersonType) {
  if (type === 'PF') {
    const d = value.replace(/\D/g, '').slice(0, 11)
    return d
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, '$1-$2')
  }
  const d = cleanDocument(value).slice(0, 14)
  return d
    .replace(/^(\w{2})(\w)/, '$1.$2')
    .replace(/^(\w{2}\.\w{3})(\w)/, '$1.$2')
    .replace(/^(\w{2}\.\w{3}\.\w{3})(\w)/, '$1/$2')
    .replace(/^(\w{2}\.\w{3}\.\w{3}\/\w{4})(\w)/, '$1-$2')
}

export function personTypeOf(document: string | null): PersonType {
  return document && cleanDocument(document).length === 11 ? 'PF' : 'PJ'
}

export function maskZipCode(value: string) {
  return value.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2')
}

function checkDigit(base: string, maxWeight: number) {
  let weight = 2
  let sum = 0
  for (let i = base.length - 1; i >= 0; i--) {
    sum += (base.charCodeAt(i) - 48) * weight
    weight = weight === maxWeight ? 2 : weight + 1
  }
  const rest = sum % 11
  return rest < 2 ? 0 : 11 - rest
}

export function isValidDocument(value: string, type: PersonType) {
  const doc = cleanDocument(value)
  const pattern = type === 'PF' ? /^\d{11}$/ : /^[0-9A-Z]{12}\d{2}$/
  if (!pattern.test(doc) || /^(.)\1+$/.test(doc)) return false
  const maxWeight = type === 'PF' ? 11 : 9
  const base = doc.slice(0, -2)
  const first = checkDigit(base, maxWeight)
  return doc.endsWith(`${first}${checkDigit(base + first, maxWeight)}`)
}
