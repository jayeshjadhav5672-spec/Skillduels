export type ToastTone = 'info' | 'success' | 'warning' | 'danger'

export interface ToastOptions {
  title: string
  description?: string
  tone?: ToastTone
  /** Auto-dismiss delay in milliseconds. Use 0 to keep the toast until dismissed. */
  duration?: number
}

export interface ToastRecord extends ToastOptions {
  id: string
}

export interface ToastContextValue {
  toast: (options: ToastOptions) => string
  dismissToast: (id: string) => void
}
