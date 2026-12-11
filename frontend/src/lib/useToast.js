import { useCallback, useEffect, useState } from 'react'

export function useToast(timeout = 4000) {
  const [toast, setToast] = useState(null)
  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(null), timeout)
    return () => clearTimeout(id)
  }, [toast, timeout])
  const show = useCallback((message, type = 'success') => setToast({ message, type }), [])
  return { toast, show, dismiss: () => setToast(null) }
}
