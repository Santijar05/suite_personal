import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'

/** Resultado de una consulta que se actualiza sola cuando cambian los datos que leyó. */
export function useLive<T>(query: () => Promise<T>, initial: T): T {
  const [value, setValue] = useState(initial)
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({ next: setValue, error: (reason) => console.error(reason) })
    return () => subscription.unsubscribe()
  }, [query])
  return value
}
