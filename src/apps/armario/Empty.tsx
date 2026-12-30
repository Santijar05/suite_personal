import { EmptyState } from '../../core/ui/EmptyState'
import { Chaqueta } from '../../core/ui/illustrations'

export function ArmarioEmpty() {
  return (
    <EmptyState title="Armario" description="Aquí van a vivir tus prendas. Cuando esta app esté lista, empiezas con una foto." color="--app-armario">
      <Chaqueta />
    </EmptyState>
  )
}
