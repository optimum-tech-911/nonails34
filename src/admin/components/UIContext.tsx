import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Appointment, Service } from '../data/types'

type ToastTone = 'success' | 'neutral' | 'warning' | 'error'
type Toast = { id: number; message: string; tone: ToastTone; actionLabel?: string; onAction?: () => void }

type UIContextValue = {
  appointmentOpen: boolean
  appointmentPrefill: Partial<Appointment> | null
  openAppointment: (prefill?: Partial<Appointment>) => void
  closeAppointment: () => void
  appointmentDrawerId: string | null
  openAppointmentDrawer: (id: string) => void
  closeAppointmentDrawer: () => void
  clientModalOpen: boolean
  openClientModal: () => void
  closeClientModal: () => void
  serviceModalOpen: boolean
  editingService: Service | null
  openServiceModal: (service?: Service | null) => void
  closeServiceModal: () => void
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  notificationsOpen: boolean
  setNotificationsOpen: (open: boolean) => void
  notify: (message: string, tone?: ToastTone, action?: { label: string; onClick: () => void }) => void
}

const UIContext = createContext<UIContextValue | null>(null)

export function UIProvider({ children }: { children: ReactNode }) {
  const [appointmentOpen, setAppointmentOpen] = useState(false)
  const [appointmentPrefill, setAppointmentPrefill] = useState<Partial<Appointment> | null>(null)
  const [appointmentDrawerId, setAppointmentDrawerId] = useState<string | null>(null)
  const [clientModalOpen, setClientModalOpen] = useState(false)
  const [serviceModalOpen, setServiceModalOpen] = useState(false)
  const [editingService, setEditingService] = useState<Service | null>(null)
  const [commandOpen, setCommandOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])

  const notify = useCallback((message: string, tone: ToastTone = 'success', action?: { label: string; onClick: () => void }) => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, message, tone, actionLabel: action?.label, onAction: action?.onClick }])
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4200)
  }, [])

  const value = useMemo<UIContextValue>(() => ({
    appointmentOpen,
    appointmentPrefill,
    openAppointment: (prefill) => {
      setAppointmentPrefill(prefill ?? null)
      setAppointmentOpen(true)
    },
    closeAppointment: () => {
      setAppointmentOpen(false)
      setAppointmentPrefill(null)
    },
    appointmentDrawerId,
    openAppointmentDrawer: setAppointmentDrawerId,
    closeAppointmentDrawer: () => setAppointmentDrawerId(null),
    clientModalOpen,
    openClientModal: () => setClientModalOpen(true),
    closeClientModal: () => setClientModalOpen(false),
    serviceModalOpen,
    editingService,
    openServiceModal: (service = null) => {
      setEditingService(service)
      setServiceModalOpen(true)
    },
    closeServiceModal: () => {
      setServiceModalOpen(false)
      setEditingService(null)
    },
    commandOpen,
    setCommandOpen,
    notificationsOpen,
    setNotificationsOpen,
    notify,
  }), [appointmentOpen, appointmentPrefill, appointmentDrawerId, clientModalOpen, serviceModalOpen, editingService, commandOpen, notificationsOpen, notify])

  return (
    <UIContext.Provider value={value}>
      {children}
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast--${toast.tone}`}>
            <span className="toast__dot" />
            <span className="toast__message">{toast.message}</span>
            {toast.actionLabel && toast.onAction ? (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.()
                  setToasts((current) => current.filter((item) => item.id !== toast.id))
                }}
              >
                {toast.actionLabel}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </UIContext.Provider>
  )
}

export function useUI() {
  const value = useContext(UIContext)
  if (!value) throw new Error('useUI must be used inside UIProvider')
  return value
}
