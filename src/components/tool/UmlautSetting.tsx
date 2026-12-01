import type { UmlautMode } from '../../ciphers/alphabet'
import { useT } from '../../i18n/useT'
import { Segmented } from '../Segmented'

export function UmlautSetting({ value, onChange }: { value: UmlautMode; onChange: (v: UmlautMode) => void }) {
  const t = useT()
  return (
    <Segmented
      label={t('opt.umlaut')}
      value={value}
      onChange={onChange}
      options={[
        { value: 'without', label: t('opt.umlaut.without') },
        { value: 'with', label: t('opt.umlaut.with') },
      ]}
    />
  )
}
