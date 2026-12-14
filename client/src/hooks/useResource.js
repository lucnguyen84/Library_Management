import { useCallback, useEffect, useRef, useState } from 'react'

// Keep reload stable so a mutation finishing after a filter change refreshes the current view.
export default function useResource(fetchData, fallback, delay = 0) {
  const [state, setState] = useState({ loading: true, error: '', data: null })
  const current = useRef(null)
  const reload = useCallback(() => current.current?.(), [])

  useEffect(() => {
    let controller
    let timer
    async function run() {
      clearTimeout(timer)
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      setState(prev => ({ ...prev, loading: true, error: '' }))
      try {
        const data = await fetchData(signal)
        if (!signal.aborted) setState({ source: fetchData, data, loading: false, error: '' })
      } catch (err) {
        if (!signal.aborted) setState({ source: fetchData, data: null, loading: false, error: err.message || fallback })
      }
    }
    current.current = run
    timer = setTimeout(run, delay)
    return () => {
      current.current = null
      clearTimeout(timer)
      controller?.abort()
    }
  }, [fetchData, fallback, delay])

  if (state.source !== fetchData) return { data: null, loading: true, error: '', reload }
  return { data: state.data, loading: state.loading, error: state.error, reload }
}
