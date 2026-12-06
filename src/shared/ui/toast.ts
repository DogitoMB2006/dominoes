import { create } from 'zustand'

interface Toast { id: number; text: string; tone: 'info' | 'error' }
interface ToastState { toasts: Toast[] }

export const useToastStore = create<ToastState>(() => ({ toasts: [] }))
let nextId = 1

export function toast(text: string, tone: Toast['tone'] = 'info') {
  const id = nextId++
  useToastStore.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }))
  setTimeout(() => useToastStore.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3600)
}
