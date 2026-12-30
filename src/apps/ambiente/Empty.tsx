import { EmptyState } from '../../core/ui/EmptyState'
import { Ondas } from '../../core/ui/illustrations'

export function AmbienteEmpty() {
  return (
    <EmptyState title="Ambiente" description="Aquí vas a mezclar lluvia, viento y olas para estudiar o dormir." color="--app-ambiente">
      <Ondas style={{ maxInlineSize: 'none', inlineSize: '125%' }} />
    </EmptyState>
  )
}
