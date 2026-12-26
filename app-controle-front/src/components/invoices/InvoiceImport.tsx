import { useCallback, useRef, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import ClientFormModal from '../clients/ClientFormModal.tsx'
import SaleFormModal from '../sales/SaleFormModal.tsx'
import { useToast } from '../Toasts.tsx'
import { clientService } from '../../services/clientService.ts'
import { checkSize, invoiceService, uploadErrorMessage } from '../../services/invoiceService.ts'
import { saleService } from '../../services/saleService.ts'
import type { Client, ClientInput } from '../../types/client.ts'
import type { Invoice } from '../../types/invoice.ts'
import type { ImportResult, SaleInput } from '../../types/sale.ts'
import { cleanDocument } from '../../utils/document.ts'
import { formatMoney } from '../../utils/format.ts'

type Incomplete = Extract<ImportResult, { status: 'incomplete' }>
type Row = { key: number; file: File } & (
  | { status: 'done'; client: { id: string; name: string }; text: string }
  | { status: 'incomplete'; result: Incomplete }
  | { status: 'error'; text: string }
)
// Preenchimento manual: primeiro o cliente (se for novo), depois a venda
type Step = { row: Row; result: Incomplete; sale?: { client: Client; invoice: Invoice } }

let nextKey = 0

// Envio de notas sem escolher o cliente: ele é achado ou cadastrado a partir da nota
export default function InvoiceImport() {
  const { notify } = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [progress, setProgress] = useState('') // ex.: "2 de 5"
  const [dragging, setDragging] = useState(false)
  const [step, setStep] = useState<Step | null>(null)

  const closeStep = useCallback(() => setStep(null), [])
  const replaceRow = (row: Row) => setRows((all) => all.map((r) => (r.key === row.key ? row : r)))

  async function send(files: File[]) {
    if (!files.length || progress) return
    const added: Row[] = []
    setRows([])
    for (const [i, file] of files.entries()) {
      setProgress(`${i + 1} de ${files.length}`)
      const base = { key: nextKey++, file }
      try {
        checkSize(file)
        const result = await invoiceService.import(file)
        if (result.status === 'incomplete') added.push({ ...base, status: 'incomplete', result })
        else {
          const text = [
            `Venda de ${formatMoney(result.sale.amount)} cadastrada`,
            result.clientCreated ? 'cliente novo cadastrado' : 'cliente já existia',
            result.emailInUse && 'e-mail da nota não usado, pois já é de outro cliente',
          ]
          added.push({ ...base, status: 'done', client: result.client, text: text.filter(Boolean).join(' · ') })
        }
      } catch (err) {
        added.push({ ...base, status: 'error', text: uploadErrorMessage(err) })
      }
      setRows([...added])
    }
    setProgress('')
    // Uma nota só, com leitura incompleta: já abre o formulário
    if (added.length === 1 && added[0].status === 'incomplete') await complete(added[0], added[0].result)
  }

  async function complete(row: Row, result: Incomplete) {
    if (!result.client) {
      setStep({ row, result })
      return
    }
    try {
      await openSale(row, result, await clientService.get(result.client.id))
    } catch (err) {
      notify('danger', `Não foi possível continuar: ${uploadErrorMessage(err)}`)
    }
  }

  // O PDF é guardado no cliente antes da venda: se desistir, fica em "Notas sem venda"
  async function openSale(row: Row, result: Incomplete, client: Client) {
    const invoice = await invoiceService.upload(client.id, row.file)
    replaceRow({ key: row.key, file: row.file, status: 'done', client, text: 'Nota guardada, mas ainda sem venda' })
    setStep({ row, result, sale: { client, invoice } })
  }

  async function saveClient(data: ClientInput) {
    if (!step) return
    // Leitura sem CNPJ: o digitado pode ser de um cliente que já existe
    const found = data.document ? (await clientService.list({ page: 1, limit: 100, search: data.document })).data : []
    const existing = found.find((c) => c.document && cleanDocument(c.document) === data.document)
    const client = existing ?? (await clientService.create(data))
    notify('success', existing ? `${existing.name} já estava cadastrado e será usado.` : 'Cliente cadastrado.')
    // A partir daqui o cliente existe: uma nova tentativa não pode cadastrá-lo de novo
    const result = { ...step.result, client: { id: client.id, name: client.name } }
    replaceRow({ key: step.row.key, file: step.row.file, status: 'incomplete', result })
    setStep(null)
    await complete(step.row, result)
  }

  async function saveSale(data: SaleInput) {
    if (!step?.sale) return
    const { client } = step.sale
    const sale = await saleService.create(client.id, data)
    replaceRow({ key: step.row.key, file: step.row.file, status: 'done', client, text: `Venda de ${formatMoney(sale.amount)} cadastrada` })
    notify('success', 'Venda cadastrada.')
    setStep(null)
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    send([...e.dataTransfer.files])
  }

  return (
    <div className="glass-panel p-3 mx-auto mb-5 invoice-import">
      <div
        className={`drop-zone py-4 ${dragging ? 'active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <button className="btn btn-gradient rounded-pill px-4 mb-2" disabled={!!progress} onClick={() => input.current?.click()}>
          {progress ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-upload me-1" />}
          {progress ? `Lendo ${progress}...` : 'Enviar nota'}
        </button>
        <div>ou arraste os PDFs para cá. O cliente e a venda são cadastrados a partir da nota.</div>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => {
            send([...(e.target.files ?? [])])
            e.target.value = '' // permite escolher o mesmo arquivo de novo
          }}
        />
      </div>

      {rows.length > 0 && (
        <ul className="list-unstyled mb-0 mt-3" aria-live="polite">
          {rows.map((r) => (
            <li key={r.key} className="d-flex align-items-center gap-3 py-2">
              <i
                className={`bi fs-5 ${
                  r.status === 'done' ? 'bi-check-circle text-success' : r.status === 'error' ? 'bi-x-circle text-danger' : 'bi-exclamation-circle text-warning'
                }`}
              />
              <div className="flex-grow-1 overflow-hidden">
                <div className="text-truncate" title={r.file.name}>{r.status === 'done' ? r.client.name : r.file.name}</div>
                <div className="small text-secondary">
                  {r.status === 'incomplete' ? 'Faltaram dados na leitura' : r.status === 'error' ? `Não cadastrada: ${r.text}` : r.text}
                </div>
              </div>
              {r.status === 'done' && (
                <Link to={`/clientes/${r.client.id}`} className="btn btn-outline-light btn-sm rounded-pill px-3 text-nowrap">Ver cliente</Link>
              )}
              {r.status === 'incomplete' && (
                <button className="btn btn-outline-light btn-sm rounded-pill px-3" disabled={!!progress} onClick={() => complete(r, r.result)}>
                  Completar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {step && !step.sale && (
        <ClientFormModal
          client={null}
          prefill={step.result.data.customer}
          notice="Não foi possível ler tudo da nota. Confira e complete o cliente; em seguida vem a venda."
          onClose={closeStep}
          onSubmit={saveClient}
        />
      )}
      {step?.sale && (
        <SaleFormModal
          client={step.sale.client}
          sale={null}
          invoice={step.sale.invoice}
          freeInvoices={[step.sale.invoice]}
          onClose={closeStep}
          onSubmit={saveSale}
        />
      )}
    </div>
  )
}
