import { EmptyState } from '../../core/ui/EmptyState'
import { Orbitas } from '../../core/ui/illustrations'

export function RadarEmpty() {
  return (
    <EmptyState title="Radar" description="Aquí vas a saber a quién le debes un mensaje." color="--app-radar">
      <Orbitas />
    </EmptyState>
  )
}
