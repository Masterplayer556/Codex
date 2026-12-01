import { useT } from '../i18n/useT'
import { href } from '../lib/router'

export default function NotFound() {
  const t = useT()
  return (
    <div className="page">
      <h1 className="page-title">{t('notFound.title')}</h1>
      <a className="btn btn--secondary" href={href('/')} style={{ alignSelf: 'flex-start' }}>
        {t('notFound.back')}
      </a>
    </div>
  )
}
