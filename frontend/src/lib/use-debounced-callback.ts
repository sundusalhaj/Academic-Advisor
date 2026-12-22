import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'

export interface DebouncedFunction<A extends unknown[]> {
  (...args: A): void
  cancel: () => void
}

export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delay = 300,
): DebouncedFunction<A> {
  const callbackRef = useRef(callback)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useLayoutEffect(() => {
    callbackRef.current = callback
  })

  useEffect(() => () => clearTimeout(timerRef.current), [])

  return useMemo(() => {
    function cancel() {
      clearTimeout(timerRef.current)
    }
    function run(...args: A) {
      cancel()
      timerRef.current = setTimeout(() => callbackRef.current(...args), delay)
    }
    run.cancel = cancel
    return run
  }, [delay])
}
