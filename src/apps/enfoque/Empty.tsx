import { EmptyState } from '../../core/ui/EmptyState'
import { Anillo } from '../../core/ui/illustrations'

export function EnfoqueEmpty() {
  return (
    <EmptyState title="Enfoque" description="Aquí vas a ver a dónde se va tu tiempo, proyecto por proyecto." color="--app-enfoque">
      <Anillo />
    </EmptyState>
  )
}
