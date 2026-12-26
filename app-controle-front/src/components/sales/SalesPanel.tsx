import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react'
import SaleFormModal from './SaleFormModal.tsx'
import InvoiceViewer from '../invoices/InvoiceViewer.tsx'
import Modal from '../Modal.tsx'
import { useToast } from '../Toasts.tsx'
import { ApiError } from '../../services/api.ts'
import { checkSize, invoiceService, uploadErrorMessage } from '../../services/invoiceService.ts'
import { saleService } from '../../services/saleService.ts'
import type { Client } from '../../types/client.ts'
import type { Invoice } from '../../types/invoice.ts'
import type { Sale, SaleInput } from '../../types/sale.ts'
import { formatIsoDate, formatMoney } from '../../utils/format.ts'

type Deleting = { type: 'sale'; item: Sale } | { type: 'invoice'; item: Invoice }

// Vendas do cliente. Cada nota enviada vira uma venda; até lá, fica em "Notas sem venda"
export default function SalesPanel({ client }: { client: Client }) {
  const { notify } = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [data, setData] = useState<{ sales: Sale[]; freeInvoices: Invoice[] } | null>(null)
  const [loadError, setLoadError] = useState('')
  const [uploading, setUploading] = useState('') // ex.: "2 de 5"
  const [failures, setFailures] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const [form, setForm] = useState<{ sale: Sale | null; invoice: Invoice | null } | null>(null)
  const [viewing, setViewing] = useState<Invoice | null>(null)
  const [deleting, setDeleting] = useState<Deleting | null>(null)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    setLoadError('')
    try {
      const [sales, invoices] = await Promise.all([saleService.list(client.id), invoiceService.list(client.id)])
      const used = new Set(sales.map((s) => s.invoice?.id))
      setData({ sales, freeInvoices: invoices.filter((n) => !used.has(n.id)) })
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Erro ao carregar as vendas.')
    }
  }, [client.id])

  useEffect(() => {
    load()
  }, [load])

  const closeForm = useCallback(() => setForm(null), [])
  const closeViewer = useCallback(() => setViewing(null), [])
  const closeDelete = useCallback(() => !removing && setDeleting(null), [removing])

  async function upload(files: File[]) {
    if (!files.length || uploading) return
    const sent: Invoice[] = []
    const failed: string[] = []
    setFailures([])
    // Um por vez: se um falhar, os outros continuam
    for (const [i, file] of files.entries()) {
      setUploading(`${i + 1} de ${files.length}`)
      try {
        checkSize(file)
        sent.push(await invoiceService.upload(client.id, file))
      } catch (err) {
        failed.push(`${file.name}: ${uploadErrorMessage(err)}`)
      }
    }
    setUploading('')
    setFailures(failed)
    if (!sent.length) return
    await load()
    // Uma nota só: já abre a venda preenchida
    if (sent.length === 1) setForm({ sale: null, invoice: sent[0] })
    else notify('success', `${sent.length} notas enviadas. Cadastre a venda de cada uma.`)
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    upload([...e.dataTransfer.files])
  }

  async function handleSave(sale: SaleInput) {
    if (form?.sale) await saleService.update(client.id, form.sale.id, sale)
    else await saleService.create(client.id, sale)
    notify('success', form?.sale ? 'Venda atualizada.' : 'Venda cadastrada.')
    setForm(null)
    load()
  }

  async function handleDelete() {
    if (!deleting) return
    setRemoving(true)
    try {
      await (deleting.type === 'sale' ? saleService : invoiceService).remove(client.id, deleting.item.id)
      notify('success', deleting.type === 'sale' ? 'Venda excluída.' : 'Nota excluída.')
      setDeleting(null)
      load()
    } catch (err) {
      notify('danger', err instanceof ApiError ? err.message : 'Erro ao excluir.')
    } finally {
      setRemoving(false)
    }
  }

  const sales = data?.sales ?? []
  const freeInvoices = data?.freeInvoices ?? []

  return (
    <div className="glass-panel">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3">
        <div>
          <h2 className="h5 fw-semibold mb-0">
            Vendas {data && <span className="text-secondary fw-normal">({sales.length})</span>}
          </h2>
          {sales.length > 0 && (
            <div className="small text-secondary">Total: {formatMoney(sales.reduce((sum, s) => sum + s.amount, 0))}</div>
          )}
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-light btn-sm rounded-pill px-3" onClick={() => setForm({ sale: null, invoice: null })}>
            Venda sem nota
          </button>
          <button className="btn btn-gradient btn-sm rounded-pill px-3" disabled={!!uploading} onClick={() => input.current?.click()}>
            <i className="bi bi-upload me-1" /> Enviar nota
          </button>
        </div>
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => {
            upload([...(e.target.files ?? [])])
            e.target.value = '' // permite escolher o mesmo arquivo de novo
          }}
        />
      </div>

      <div
        className={`drop-zone mx-3 mb-3 ${dragging ? 'active' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {uploading ? (
          <><span className="spinner-border spinner-border-sm me-2" />Enviando {uploading}...</>
        ) : (
          <><i className="bi bi-file-earmark-pdf me-2" />Arraste a nota em PDF para cadastrar a venda (até 10 MB)</>
        )}
      </div>

      {failures.length > 0 && (
        <div className="alert alert-danger small py-2 mx-3" role="alert">
          <strong>Não enviados:</strong>
          <ul className="mb-0 ps-3">{failures.map((f, i) => <li key={i} className="text-break">{f}</li>)}</ul>
        </div>
      )}

      {loadError ? (
        <div className="text-center p-4">
          <p className="mb-3">{loadError}</p>
          <button className="btn btn-outline-light btn-sm rounded-pill px-3" onClick={load}>Tentar novamente</button>
        </div>
      ) : !data ? (
        <div className="text-center py-4"><div className="spinner-border text-primary" role="status" /></div>
      ) : (
        <>
          {freeInvoices.length > 0 && (
            <>
              <h3 className="form-section px-3 mb-2">Notas sem venda</h3>
              <ul className="row-list list-unstyled mb-4">
                {freeInvoices.map((n) => (
                  <li key={n.id} className="d-flex align-items-center gap-2 px-3 py-2">
                    <div className="flex-grow-1 text-truncate" title={n.fileName}>{n.fileName}</div>
                    <button className="btn btn-outline-light btn-sm rounded-pill px-3 text-nowrap" onClick={() => setForm({ sale: null, invoice: n })}>
                      Cadastrar venda
                    </button>
                    <button className="btn btn-icon flex-shrink-0" title="Ver nota" onClick={() => setViewing(n)}><i className="bi bi-eye" /></button>
                    <button className="btn btn-icon danger flex-shrink-0" title="Excluir nota" onClick={() => setDeleting({ type: 'invoice', item: n })}>
                      <i className="bi bi-trash3" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {sales.length === 0 ? (
            <p className="text-center text-secondary py-4 mb-0">Nenhuma venda cadastrada para este cliente.</p>
          ) : (
            <ul className="row-list list-unstyled mb-0">
              {sales.map((s) => (
                <li key={s.id} className="d-flex flex-wrap align-items-center gap-2 px-3 py-2">
                  <div className="sale-info">
                    <div className="text-truncate" title={s.description}>{s.description}</div>
                    <div className="small text-secondary">
                      {formatIsoDate(s.saleDate)}
                      {s.invoiceNumber && ` · Nota ${s.invoiceNumber}`}
                      {!s.invoice && ' · sem PDF'}
                    </div>
                  </div>
                  <div className="fw-semibold text-nowrap ms-auto">{formatMoney(s.amount)}</div>
                  <div className="text-nowrap">
                    {s.invoice && (
                      <button className="btn btn-icon" title="Ver nota" onClick={() => setViewing(s.invoice)}><i className="bi bi-file-earmark-pdf" /></button>
                    )}
                    <button className="btn btn-icon" title="Editar venda" onClick={() => setForm({ sale: s, invoice: null })}><i className="bi bi-pencil" /></button>
                    <button className="btn btn-icon danger" title="Excluir venda" onClick={() => setDeleting({ type: 'sale', item: s })}>
                      <i className="bi bi-trash3" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {form && (
        <SaleFormModal client={client} sale={form.sale} invoice={form.invoice} freeInvoices={freeInvoices} onClose={closeForm} onSubmit={handleSave} />
      )}
      {viewing && <InvoiceViewer clientId={client.id} invoice={viewing} onClose={closeViewer} />}

      <Modal
        show={!!deleting}
        size="sm"
        onClose={closeDelete}
        title={<><i className="bi bi-exclamation-triangle text-danger me-2" />Excluir {deleting?.type === 'sale' ? 'venda' : 'nota'}</>}
        footer={
          <>
            <button className="btn btn-outline-secondary rounded-pill px-3" onClick={closeDelete} disabled={removing}>Cancelar</button>
            <button className="btn btn-danger rounded-pill px-3" onClick={handleDelete} disabled={removing}>
              {removing ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-trash3 me-1" />}
              Excluir
            </button>
          </>
        }
      >
        {deleting?.type === 'sale' ? (
          <>
            Excluir a venda de <strong>{formatMoney(deleting.item.amount)}</strong>?
            {deleting.item.invoice && ' O PDF continua no cliente, em "Notas sem venda".'}
          </>
        ) : (
          <>Excluir <strong className="text-break">{deleting?.item.fileName}</strong>? O arquivo será apagado.</>
        )}
      </Modal>
    </div>
  )
}
