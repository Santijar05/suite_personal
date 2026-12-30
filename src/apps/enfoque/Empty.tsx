import { ContentCard } from '../../core/ui/ContentCard'
import { EnfoqueIllustration } from '../../core/ui/Illustrations'

export function EnfoqueEmpty() {
  return (
    <ContentCard className="empty-card">
      <div className="empty-content">
        <EnfoqueIllustration size={200} />
        <h2>Enfoque</h2>
        <p>Inicia tu primera sesión</p>
      </div>
    </ContentCard>
  )
}