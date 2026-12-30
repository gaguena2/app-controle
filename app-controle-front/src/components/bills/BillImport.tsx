import { useRef, useState, type DragEvent } from 'react'
import BillFormModal from './BillFormModal.tsx'
import { useToast } from '../Toasts.tsx'
import { billService } from '../../services/billService.ts'
import { checkSize, uploadErrorMessage } from '../../services/invoiceService.ts'
import type { Bill, BillInput, BoletoData } from '../../types/bill.ts'
import { formatIsoDate, formatMoney } from '../../utils/format.ts'

type Row = { key: number; file: File } & (
  | { status: 'done'; title: string; text: string }
  | { status: 'incomplete'; data: BoletoData[] } // boletos still to be filled in by hand
  | { status: 'error'; text: string }
)

let nextKey = 0

const plural = (count: number, one: string, many: string) => (count === 1 ? `1 ${one}` : `${count} ${many}`)

function describe(bills: Bill[], skipped: number) {
  const total = bills.reduce((sum, b) => sum + b.amount, 0)
  const dates = bills.map((b) => b.dueDate).sort()
  return [
    bills.length === 1
      ? `${formatMoney(total)}, vence em ${formatIsoDate(dates[0])}`
      : `${bills.length} boletos, ${formatMoney(total)}, de ${formatIsoDate(dates[0])} a ${formatIsoDate(dates.at(-1)!)}`,
    skipped > 0 && plural(skipped, 'já estava cadastrado', 'já estavam cadastrados'),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Registers the bills straight from the PDFs. When the reading is incomplete, opens the form with what was found. */
export default function BillImport({ onChange }: { onChange: () => void }) {
  const { notify } = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [progress, setProgress] = useState('') // e.g. "2 de 5"
  const [dragging, setDragging] = useState(false)
  const [completing, setCompleting] = useState<Extract<Row, { status: 'incomplete' }> | null>(null)

  async function send(files: File[]) {
    if (!files.length || progress) return
    const added: Row[] = []
    setRows([])
    for (const [i, file] of files.entries()) {
      setProgress(`${i + 1} de ${files.length}`)
      const base = { key: nextKey++, file }
      try {
        checkSize(file)
        const result = await billService.import(file)
        if (result.status === 'incomplete') added.push({ ...base, status: 'incomplete', data: result.data })
        else added.push({ ...base, status: 'done', title: result.bills[0].supplierName, text: describe(result.bills, result.skipped) })
      } catch (err) {
        added.push({ ...base, status: 'error', text: uploadErrorMessage(err) })
      }
      setRows([...added])
    }
    setProgress('')
    onChange()
    // A single PDF that could not be fully read: goes straight to the form
    if (added.length === 1 && added[0].status === 'incomplete') setCompleting(added[0])
  }

  async function saveCompleted(data: BillInput, file: File | null) {
    if (!completing) return
    const bill = await billService.create(data)
    let text = describe([bill], 0)
    // From here on the bill exists, so an error with the PDF must not make the user save it again
    if (file) {
      await billService.uploadFile(bill.id, file).catch((err) => {
        text += ' · sem o PDF'
        notify('danger', `Conta cadastrada, mas o PDF não foi guardado: ${uploadErrorMessage(err)}.`)
      })
    }
    const { key } = completing
    // The other boletos of a booklet are from the same supplier
    const rest = completing.data.slice(1).map((d) => ({
      ...d,
      supplierName: d.supplierName ?? data.supplierName,
      supplierDocument: d.supplierDocument ?? data.supplierDocument,
    }))
    const row: Row = rest.length
      ? { ...completing, data: rest }
      : { key, file: completing.file, status: 'done', title: bill.supplierName, text }
    setRows((all) => all.map((r) => (r.key === key ? row : r)))
    setCompleting(row.status === 'incomplete' ? row : null)
    notify('success', 'Conta cadastrada.')
    onChange()
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    send([...e.dataTransfer.files])
  }

  return (
    <div className="glass-panel p-3 mb-4">
      <div
        className={`drop-zone ${dragging ? 'active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <button className="btn btn-gradient rounded-pill px-4 mb-2" disabled={!!progress} onClick={() => input.current?.click()}>
          {progress ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-upload me-1" />}
          {progress ? `Lendo ${progress}...` : 'Enviar boleto'}
        </button>
        <div>ou arraste os PDFs para cá. A conta é cadastrada a partir do boleto.</div>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => {
            send([...(e.target.files ?? [])])
            e.target.value = '' // allows choosing the same file again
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
                <div className="text-truncate" title={r.file.name}>{r.status === 'done' ? r.title : r.file.name}</div>
                <div className="small text-secondary">
                  {r.status === 'incomplete'
                    ? `Faltaram dados na leitura${r.data.length > 1 ? ` de ${r.data.length} boletos` : ''}. Ainda não cadastrado`
                    : r.status === 'error'
                      ? `Não cadastrado: ${r.text}`
                      : r.text}
                </div>
              </div>
              {r.status === 'incomplete' && (
                <button className="btn btn-outline-light btn-sm rounded-pill px-3" disabled={!!progress} onClick={() => setCompleting(r)}>
                  Completar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {completing && (
        <BillFormModal
          key={`${completing.key}-${completing.data.length}`}
          bill={null}
          prefill={completing.data[0]}
          file={completing.file}
          notice={
            completing.data.length > 1
              ? `Não foi possível ler tudo. Confira e complete; depois deste, faltam ${completing.data.length - 1}.`
              : 'Não foi possível ler tudo do PDF. Confira e complete os dados.'
          }
          onClose={() => setCompleting(null)}
          onSubmit={saveCompleted}
        />
      )}
    </div>
  )
}
