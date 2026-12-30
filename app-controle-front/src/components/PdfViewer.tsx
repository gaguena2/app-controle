import { useEffect, useState } from 'react'
import Modal from './Modal.tsx'
import { ApiError } from '../services/api.ts'

type Props = {
  fileName: string
  load: () => Promise<Blob> // precisa ser estável (useCallback), pois mudar baixa de novo
  onClose: () => void
}

// O PDF exige o token, então é baixado pela API e mostrado a partir da memória
export default function PdfViewer({ fileName, load, onClose }: Props) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let objectUrl = ''
    let closed = false
    load()
      .then((blob) => {
        if (closed) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch((err) => {
        if (closed) return
        const missing = err instanceof ApiError && err.status === 404
        setError(missing ? 'O arquivo não foi encontrado.' : 'Não foi possível abrir o arquivo.')
      })
    return () => {
      closed = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [load])

  return (
    <Modal
      show
      size="xl"
      onClose={onClose}
      title={<span className="text-break"><i className="bi bi-file-earmark-pdf me-2 text-gradient" />{fileName}</span>}
      footer={
        url && (
          <a className="btn btn-gradient rounded-pill px-4" href={url} download={fileName}>
            <i className="bi bi-download me-1" /> Baixar
          </a>
        )
      }
    >
      {error ? (
        <div className="alert alert-danger py-2 small mb-0" role="alert">{error}</div>
      ) : url ? (
        <iframe className="invoice-frame" src={url} title={fileName} />
      ) : (
        <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
      )}
    </Modal>
  )
}
