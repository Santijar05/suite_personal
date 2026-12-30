import { ContentCard } from '../../core/ui/ContentCard'
import { AmbienteIllustration } from '../../core/ui/Illustrations'

export function AmbienteEmpty() {
  return (
    <ContentCard className="empty-card">
      <div className="empty-content">
        <AmbienteIllustration size={200} />
        <h2>Ambiente</h2>
        <p>Crea tu primera mezcla</p>
      </div>
    </ContentCard>
  )
}