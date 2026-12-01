import { useSyncExternalStore } from 'react'
import { accountStore } from './store'

export function useAccount() {
  return useSyncExternalStore(accountStore.subscribe, accountStore.getSnapshot, accountStore.getSnapshot)
}
