import { useCallback } from 'react'
import PdfViewer from '../PdfViewer.tsx'
import { invoiceService } from '../../services/invoiceService.ts'
import type { Invoice } from '../../types/invoice.ts'

type Props = { clientId: string; invoice: Invoice; onClose: () => void }

export default function InvoiceViewer({ clientId, invoice, onClose }: Props) {
  const load = useCallback(() => invoiceService.file(clientId, invoice.id), [clientId, invoice.id])
  return <PdfViewer fileName={invoice.fileName} load={load} onClose={onClose} />
}
