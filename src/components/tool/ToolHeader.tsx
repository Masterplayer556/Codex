export function ToolHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <header className="tool-head">
      <p className="eyebrow eng">
        <span className="led" aria-hidden="true" />
        {eyebrow}
      </p>
      <h1 className="page-title">{title}</h1>
    </header>
  )
}
