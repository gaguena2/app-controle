import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type Toast = { id: number; type: 'success' | 'danger'; message: string }
type Ctx = { notify: (type: Toast['type'], message: string) => void }

const ToastContext = createContext<Ctx>({ notify: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const notify = useCallback((type: Toast['type'], message: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, type, message }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000)
  }, [])

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1100 }}>
        {toasts.map((t) => (
          <div key={t.id} className={`toast show align-items-center border-0 app-toast app-toast-${t.type}`} role="status">
            <div className="d-flex">
              <div className="toast-body d-flex align-items-center gap-2">
                <i className={`bi ${t.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'}`} />
                {t.message}
              </div>
              <button
                type="button"
                className="btn-close me-2 m-auto"
                aria-label="Fechar"
                onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
              />
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
