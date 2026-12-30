import { ContentCard } from '../../core/ui/ContentCard'
import { ArmarioIllustration } from '../../core/ui/Illustrations'

export function ArmarioEmpty() {
  return (
    <ContentCard className="empty-card">
      <div className="empty-content">
        <ArmarioIllustration size={200} />
        <h2>Armario</h2>
        <p>Añade tu primera prenda</p>
      </div>
    </ContentCard>
  )
}