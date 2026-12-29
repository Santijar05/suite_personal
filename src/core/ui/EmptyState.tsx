import styles from './ui.module.css'

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <section className={styles.empty} aria-labelledby="empty-title">
      <div className={styles.emptyMark} aria-hidden="true">+</div>
      <h2 id="empty-title">{title}</h2>
      <p>{description}</p>
    </section>
  )
}
