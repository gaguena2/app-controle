import { useEffect, type ReactNode } from 'react'

type Props = {
  show: boolean
  title: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'lg' | 'xl'
}

// Modal do Bootstrap controlado pelo React (sem depender do JS do Bootstrap)
export default function Modal({ show, title, onClose, children, footer, size }: Props) {
  useEffect(() => {
    if (!show) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('modal-open')
    }
  }, [show, onClose])

  if (!show) return null

  return (
    <>
      <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true" onMouseDown={onClose}>
        <div
          className={`modal-dialog modal-dialog-centered ${size ? `modal-${size}` : ''}`}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="modal-content app-modal">
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title fw-semibold">{title}</h5>
              <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer border-0 pt-0">{footer}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  )
}
