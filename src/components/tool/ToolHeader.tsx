export function ToolHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <header>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title">{title}</h1>
    </header>
  )
}
