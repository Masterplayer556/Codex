import { useT } from '../i18n/useT'
import { ToolHeader } from '../components/tool/ToolHeader'
import { href } from '../lib/router'

export default function NotFound() {
  const t = useT()
  return (
    <div className="page">
      <ToolHeader eyebrow={t('app.name')} title={t('notFound.title')} />
      <a className="btn btn--secondary" href={href('/')} style={{ alignSelf: 'flex-start' }}>
        {t('notFound.back')}
      </a>
    </div>
  )
}
