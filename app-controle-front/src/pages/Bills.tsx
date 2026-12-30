import { useCallback, useEffect, useRef, useState } from 'react'
import BillFormModal from '../components/bills/BillFormModal.tsx'
import BillImport from '../components/bills/BillImport.tsx'
import BillPaymentModal from '../components/bills/BillPaymentModal.tsx'
import Modal from '../components/Modal.tsx'
import PdfViewer from '../components/PdfViewer.tsx'
import { useToast } from '../components/Toasts.tsx'
import { useDebounce } from '../hooks/useDebounce.ts'
import { ApiError } from '../services/api.ts'
import { billService } from '../services/billService.ts'
import { uploadErrorMessage } from '../services/invoiceService.ts'
import type { Bill, BillInput, BillStatus, BillSummary } from '../types/bill.ts'
import type { Paginated } from '../types/client.ts'
import { maskDocument, personTypeOf } from '../utils/document.ts'
import { formatIsoDate, formatMoney } from '../utils/format.ts'
import { today } from '../utils/time.ts'

const LIMIT = 10

const TABS: { status: BillStatus; label: string }[] = [
  { status: 'open', label: 'Em aberto' },
  { status: 'overdue', label: 'Vencidas' },
  { status: 'paid', label: 'Pagas' },
  { status: 'all', label: 'Todas' },
]

const CARDS: { key: keyof BillSummary; label: string; color: string }[] = [
  { key: 'overdue', label: 'Vencidas', color: 'text-danger' },
  { key: 'dueSoon', label: 'Vencem em 7 dias', color: 'text-warning' },
  { key: 'open', label: 'Total em aberto', color: '' },
  { key: 'paidThisMonth', label: 'Pagas neste mês', color: 'text-success' },
]

type Dialog = { type: 'form'; bill: Bill | null } | { type: 'pay' | 'delete' | 'reopen' | 'file'; bill: Bill }

function StatusBadge({ bill }: { bill: Bill }) {
  if (bill.paidDate) return <span className="status-badge on">Paga em {formatIsoDate(bill.paidDate)}</span>
  if (bill.dueDate < today()) return <span className="status-badge late">Vencida</span>
  if (bill.dueDate === today()) return <span className="status-badge due">Vence hoje</span>
  return <span className="status-badge off">Em aberto</span>
}

export default function Bills() {
  const { notify } = useToast()
  const [status, setStatus] = useState<BillStatus>('open')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<Paginated<Bill> | null>(null)
  const [summary, setSummary] = useState<BillSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [working, setWorking] = useState(false)
  const lastLoad = useRef(0) // to ignore the answer of a tab already left

  const load = useCallback(async () => {
    const current = ++lastLoad.current
    setLoading(true)
    setLoadError('')
    try {
      const [data, totals] = await Promise.all([
        billService.list({ page, limit: LIMIT, status, search: debouncedSearch || undefined }),
        billService.summary(),
      ])
      if (current !== lastLoad.current) return
      setSummary(totals)
      // the page may be empty after paying or deleting its last item
      if (data.data.length === 0 && page > 1) {
        setPage(page - 1)
        return
      }
      setResult(data)
    } catch (err) {
      if (current === lastLoad.current) setLoadError(err instanceof ApiError ? err.message : 'Erro ao carregar as contas.')
    } finally {
      if (current === lastLoad.current) setLoading(false)
    }
  }, [page, status, debouncedSearch])

  useEffect(() => {
    load()
  }, [load])

  const closeDialog = useCallback(() => setDialog(null), [])
  const fileBillId = dialog?.type === 'file' ? dialog.bill.id : ''
  const loadFile = useCallback(() => billService.file(fileBillId), [fileBillId])

  async function handleSave(input: BillInput, file: File | null) {
    if (dialog?.type !== 'form') return
    const saved = dialog.bill ? await billService.update(dialog.bill.id, input) : await billService.create(input)
    // From here on the bill is saved, so an error with the PDF must not make the user save it again
    try {
      if (file) await billService.uploadFile(saved.id, file)
      notify('success', dialog.bill ? 'Conta atualizada.' : 'Conta cadastrada.')
    } catch (err) {
      notify('danger', `Conta salva, mas o PDF não foi guardado: ${uploadErrorMessage(err)}.`)
    }
    setDialog(null)
    load()
  }

  async function handlePay(payment: { paidDate: string; paidAmount: number }) {
    if (dialog?.type !== 'pay') return
    await billService.setPayment(dialog.bill.id, payment)
    notify('success', `Pagamento de ${formatMoney(payment.paidAmount)} registrado.`)
    setDialog(null)
    load()
  }

  async function handleConfirm() {
    if (dialog?.type !== 'delete' && dialog?.type !== 'reopen') return
    setWorking(true)
    try {
      if (dialog.type === 'delete') await billService.remove(dialog.bill.id)
      else await billService.setPayment(dialog.bill.id, null)
      notify('success', dialog.type === 'delete' ? 'Conta excluída.' : 'Pagamento desfeito.')
      setDialog(null)
      load()
    } catch (err) {
      notify('danger', err instanceof ApiError ? err.message : 'Não foi possível concluir.')
    } finally {
      setWorking(false)
    }
  }

  async function copyLine(line: string) {
    try {
      await navigator.clipboard.writeText(line)
      notify('success', 'Linha digitável copiada.')
    } catch {
      notify('danger', 'O navegador não permitiu copiar. Abra a conta em "Editar" e copie de lá.')
    }
  }

  const bills = result?.data ?? []
  const meta = result?.meta
  const confirming = dialog?.type === 'delete' || dialog?.type === 'reopen' ? dialog : null

  return (
    <section className="w-100">
      <div className="container py-5">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
          <div className="d-flex align-items-center gap-3">
            <span className="service-icon" style={{ ['--accent' as string]: '#ef4444' }}>
              <i className="bi bi-receipt-cutoff" />
            </span>
            <div>
              <h1 className="h3 fw-bold mb-0">Contas a pagar</h1>
              <div className="text-secondary small">Boletos e despesas, por vencimento</div>
            </div>
          </div>
          <button className="btn btn-outline-light rounded-pill px-4" onClick={() => setDialog({ type: 'form', bill: null })}>
            <i className="bi bi-plus-lg me-1" /> Cadastrar à mão
          </button>
        </div>

        <BillImport onChange={load} />

        {summary && (
          <div className="row g-3 mb-4">
            {CARDS.map((card) => (
              <div key={card.key} className="col-6 col-lg-3">
                <div className="glass-panel p-3 h-100">
                  <div className="small text-secondary">{card.label}</div>
                  <div className={`fs-5 fw-bold ${summary[card.key].count ? card.color : ''}`}>{formatMoney(summary[card.key].amount)}</div>
                  <div className="small text-secondary">
                    {summary[card.key].count === 1 ? '1 conta' : `${summary[card.key].count} contas`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="glass-panel">
          <div className="d-flex flex-column flex-lg-row gap-3 p-3 border-bottom border-secondary-subtle">
            <div className="btn-group flex-shrink-0" role="group" aria-label="Situação">
              {TABS.map((tab) => (
                <button
                  key={tab.status}
                  className={`btn btn-sm px-3 ${status === tab.status ? 'btn-primary' : 'btn-outline-secondary'}`}
                  aria-pressed={status === tab.status}
                  onClick={() => {
                    setStatus(tab.status)
                    setPage(1)
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="input-group search-group">
              <span className="input-group-text bg-transparent border-end-0">
                <i className="bi bi-search text-secondary" />
              </span>
              <input
                className="form-control bg-transparent border-start-0"
                placeholder="Buscar por fornecedor, CNPJ, descrição ou documento..."
                aria-label="Buscar contas"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>

          {loadError ? (
            <div className="text-center py-5 px-3">
              <i className="bi bi-wifi-off display-5 text-danger" />
              <p className="mt-3 mb-3">{loadError}</p>
              <button className="btn btn-outline-light rounded-pill px-4" onClick={load}>
                <i className="bi bi-arrow-clockwise me-1" /> Tentar novamente
              </button>
            </div>
          ) : loading && !result ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status" aria-label="Carregando" />
            </div>
          ) : bills.length === 0 ? (
            <p className="text-center py-5 px-3 mb-0 text-secondary">Nenhuma conta encontrada.</p>
          ) : (
            <div className={`table-responsive ${loading ? 'opacity-50' : ''}`}>
              <table className="table table-hover align-middle mb-0 clients-table">
                <thead>
                  <tr>
                    <th>Vencimento</th>
                    <th>Fornecedor</th>
                    <th className="text-end">Valor</th>
                    <th>Situação</th>
                    <th className="text-end">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => (
                    <tr key={bill.id}>
                      <td className="text-nowrap">{formatIsoDate(bill.dueDate)}</td>
                      <td>
                        <div className="fw-semibold">{bill.supplierName}</div>
                        <div className="small text-secondary">
                          {[
                            bill.supplierDocument && maskDocument(bill.supplierDocument, personTypeOf(bill.supplierDocument)),
                            bill.documentNumber && `Doc. ${bill.documentNumber}`,
                            bill.description,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </td>
                      <td className="text-end text-nowrap">
                        <div className="fw-semibold">{formatMoney(bill.paidAmount ?? bill.amount)}</div>
                        {bill.paidAmount !== null && bill.paidAmount !== bill.amount && (
                          <div className="small text-secondary">de {formatMoney(bill.amount)}</div>
                        )}
                      </td>
                      <td className="text-nowrap"><StatusBadge bill={bill} /></td>
                      <td className="text-end text-nowrap">
                        {bill.paidDate ? (
                          <button className="btn btn-icon" title="Desfazer pagamento" onClick={() => setDialog({ type: 'reopen', bill })}>
                            <i className="bi bi-arrow-counterclockwise" />
                          </button>
                        ) : (
                          <button className="btn btn-outline-light btn-sm rounded-pill px-3 me-1" onClick={() => setDialog({ type: 'pay', bill })}>
                            Pagar
                          </button>
                        )}
                        {bill.digitableLine && !bill.paidDate && (
                          <button className="btn btn-icon" title="Copiar linha digitável" onClick={() => copyLine(bill.digitableLine!)}>
                            <i className="bi bi-upc-scan" />
                          </button>
                        )}
                        {bill.fileName && (
                          <button className="btn btn-icon" title="Ver PDF" onClick={() => setDialog({ type: 'file', bill })}>
                            <i className="bi bi-file-earmark-pdf" />
                          </button>
                        )}
                        <button className="btn btn-icon" title="Editar" onClick={() => setDialog({ type: 'form', bill })}>
                          <i className="bi bi-pencil" />
                        </button>
                        <button className="btn btn-icon danger" title="Excluir" onClick={() => setDialog({ type: 'delete', bill })}>
                          <i className="bi bi-trash3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && !loadError && (
            <div className="d-flex align-items-center justify-content-between gap-2 p-3 border-top border-secondary-subtle">
              <span className="small text-secondary">Página {meta.page} de {meta.totalPages}</span>
              <div className="d-flex gap-2">
                <button className="btn btn-icon" aria-label="Anterior" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <i className="bi bi-chevron-left" />
                </button>
                <button className="btn btn-icon" aria-label="Próxima" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>
                  <i className="bi bi-chevron-right" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {dialog?.type === 'form' && (
        <BillFormModal key={dialog.bill?.id ?? 'new'} bill={dialog.bill} onClose={closeDialog} onSubmit={handleSave} />
      )}
      {dialog?.type === 'pay' && <BillPaymentModal bill={dialog.bill} onClose={closeDialog} onSubmit={handlePay} />}
      {dialog?.type === 'file' && <PdfViewer fileName={dialog.bill.fileName ?? 'boleto.pdf'} load={loadFile} onClose={closeDialog} />}

      <Modal
        show={!!confirming}
        size="sm"
        onClose={working ? () => {} : closeDialog}
        title={
          <>
            <i className="bi bi-exclamation-triangle text-danger me-2" />
            {confirming?.type === 'delete' ? 'Excluir conta' : 'Desfazer pagamento'}
          </>
        }
        footer={
          <>
            <button className="btn btn-outline-secondary rounded-pill px-3" onClick={closeDialog} disabled={working}>
              Cancelar
            </button>
            <button className="btn btn-danger rounded-pill px-3" onClick={handleConfirm} disabled={working}>
              {working && <span className="spinner-border spinner-border-sm me-2" />}
              {confirming?.type === 'delete' ? 'Excluir' : 'Desfazer'}
            </button>
          </>
        }
      >
        {confirming?.type === 'delete' ? (
          <>Excluir a conta de <strong>{confirming.bill.supplierName}</strong>, de {formatMoney(confirming.bill.amount)}? O PDF também será apagado.</>
        ) : (
          <>A conta de <strong>{confirming?.bill.supplierName}</strong> volta a ficar em aberto.</>
        )}
      </Modal>
    </section>
  )
}
