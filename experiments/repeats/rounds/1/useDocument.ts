import { useState, useEffect, useRef } from 'react'
import { initial, valid, type State } from './model'

const key = 'PRODUCT_KEY'
type Draft = { v: number, doc: State }
const offline = 'Προσωρινές αλλαγές. Η αποθήκευση δεν είναι διαθέσιμη.'

function unpack(raw: string): State {
  const item: Draft | State = JSON.parse(raw)
  if (typeof item !== 'object' || !item) throw Error()
  if ('v' in item && item.v===1 && valid(item.doc)) return item.doc
  if (!('v' in item) && valid(item)) return item
  throw Error()
}

export function useDocument() {
  const [state, display] = useState(initial)
  const [ready, setReady] = useState(false)
  const [notice, warn] = useState('')
  const saved = useRef<string | null>(null)
  const writable = useRef(false)

  useEffect(() => {
    let source: string | null = null
    try {
      source = localStorage.getItem(key)
      if (source !== null) display(unpack(source))
      saved.current = source
      writable.current = true
    } catch {
      writable.current = false
      if (source !== null) warn(offline)
    }
    setReady(true)
  }, [])

  function pause() {
    writable.current = false
    warn(offline)
  }

  function update(next: State) {
    if (!ready || !valid(next)) return
    display(next)
    if (!writable.current) return
    const raw = JSON.stringify({v:1, doc:next})
    function save() {
      if (!writable.current) return
      try {
        const current = localStorage.getItem(key)
        if (current === null && saved.current !== null) {
          writable.current = false
          warn('Το αντίγραφο άλλαξε σε άλλη καρτέλα. Οι νέες αλλαγές είναι προσωρινές.')
          return
        }
        try {
          localStorage.setItem(key,raw)
        } catch {
          if (localStorage.getItem(key) !== raw) throw Error()
        }
        saved.current = raw
      } catch {
        pause()
      }
    }
    if (!navigator.locks) return pause()
    void navigator.locks.request(key,save).catch(pause)
  }
  return {state,ready,notice,update}
}
