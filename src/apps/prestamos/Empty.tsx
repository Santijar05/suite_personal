import { EmptyState } from '../../core/ui/EmptyState'
import { Balanza } from '../../core/ui/illustrations'

export function PrestamosEmpty() {
  return (
    <EmptyState title="Préstamos" description="Aquí quedará qué prestaste, a quién y desde cuándo." color="--app-prestamos">
      <Balanza />
    </EmptyState>
  )
}
