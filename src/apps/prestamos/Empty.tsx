import { ContentCard } from '../../core/ui/ContentCard'
import { PrestamosIllustration } from '../../core/ui/Illustrations'

export function PrestamosEmpty() {
  return (
    <ContentCard className="empty-card">
      <div className="empty-content">
        <PrestamosIllustration size={200} />
        <h2>Préstamos</h2>
        <p>Registra tu primer préstamo</p>
      </div>
    </ContentCard>
  )
}