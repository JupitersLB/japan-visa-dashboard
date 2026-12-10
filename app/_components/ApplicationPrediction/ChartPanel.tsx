import type { ReactNode } from 'react'

export function ChartPanel({
  headingId,
  title,
  description,
  children,
}: {
  headingId: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section
      className="workspace-panel chart-panel"
      aria-labelledby={headingId}
    >
      <header>
        <h2 id={headingId}>{title}</h2>
        <p className="chart-description">{description}</p>
      </header>
      {children}
    </section>
  )
}
