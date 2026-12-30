import { ContentCard } from '../../core/ui/ContentCard'
import { RadarIllustration } from '../../core/ui/Illustrations'

export function RadarEmpty() {
  return (
    <ContentCard className="empty-card">
      <div className="empty-content">
        <RadarIllustration size={200} />
        <h2>Radar</h2>
        <p>Añade a tu primer amigo</p>
      </div>
    </ContentCard>
  )
}