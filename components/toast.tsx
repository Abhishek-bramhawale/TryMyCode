"use client"

import { toast as sonnerToast } from "sonner"

type ToastType = "success" | "error" | "info" | "warning"

/** Compatibility shim — existing addToast(message, type) calls keep working via sonner. */
export function useToast() {
  const addToast = (message: string, type: ToastType = "info") => {
    if (type === "success") sonnerToast.success(message)
    else if (type === "error") sonnerToast.error(message)
    else if (type === "warning") sonnerToast.message(message)
    else sonnerToast(message)
  }

  return { addToast }
}

/** No-op provider kept for any leftover imports during migration. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
