import { useEffect, useSyncExternalStore } from 'react'
import { communityRequest } from './community'

const empty = []
const stores = new Map()
function storeFor(username) {
  if (!stores.has(username)) stores.set(username, { items: empty, listeners: new Set(), loading: null, error: '' })
  return stores.get(username)
}
function emit(store) { store.listeners.forEach(listener => listener()) }
async function migrateLocal(username, rows) {
  const key = 'campus-reading-list:' + encodeURIComponent(username)
  let legacy
  try { legacy = JSON.parse(localStorage.getItem(key) || '[]') } catch { return rows }
  if (!Array.isArray(legacy) || !legacy.length) return rows
  const remaining = []
  for (const entry of legacy) {
    const [kind, id] = String(entry.key || '').split(':')
    if (!['question', 'post', 'opportunity'].includes(kind) || !Number(id)) continue
    if (rows.some(row => row.kind === kind && row.object_id === Number(id))) continue
    try {
      await communityRequest('saved/', 'POST', { kind, object_id: Number(id), stage: entry.stage || 'Saved' })
    } catch { remaining.push(entry) }
  }
  try {
    if (remaining.length) localStorage.setItem(key, JSON.stringify(remaining))
    else localStorage.removeItem(key)
  } catch { /* Browser storage may be unavailable. */ }
  return communityRequest('saved/')
}
function load(username) {
  const store = storeFor(username)
  if (!store.loading) {
    store.loading = communityRequest('saved/').then(rows => migrateLocal(username, rows)).then(rows => {
      store.items = rows.map(row => ({ ...row, key: row.kind + ':' + row.object_id,
        kind: row.kind[0].toUpperCase() + row.kind.slice(1) }))
      store.error = ''
    }).catch(() => { store.error = 'Unable to load saved items.' }).finally(() => { store.loading = null; emit(store) })
  }
  return store.loading
}
export function useReadingList(username) {
  const store = storeFor(username)
  useEffect(() => { if (username && store.items === empty && !store.error) load(username) }, [username, store])
  return useSyncExternalStore(listener => { store.listeners.add(listener); return () => store.listeners.delete(listener) },
    () => store.items, () => empty)
}
export async function setSavedItem(username, item, remove = false, stage = 'Saved') {
  if (!username) return
  const [kind, id] = item.key.split(':')
  await communityRequest('saved/', remove ? 'DELETE' : 'POST', { kind, object_id: Number(id), stage })
  const store = storeFor(username)
  if (store.loading) await store.loading
  await load(username)
}
