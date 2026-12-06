'use client'

import { useEffect } from 'react'
import { useSyncExternalStore } from 'react'
import { getOfficeSource } from './client-source'

export function useOfficeStore() {
  const source = getOfficeSource()

  useEffect(() => {
    source.start()
  }, [source])

  const state = useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    source.getServerSnapshot,
  )

  return { state, source }
}
