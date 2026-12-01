import { Segmented } from '../components/Segmented'
import { useT } from '../i18n/useT'
import { useSettings } from '../settings/useSettings'

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export default function SettingsPage() {
  const t = useT()
  const { settings, update } = useSettings()

  return (
    <div className="page">
      <h1 className="page-title">{t('settings.title')}</h1>

      <Segmented
        label={t('settings.language')}
        value={settings.lang}
        onChange={(lang) => update({ lang })}
        options={[
          { value: 'de', label: 'Deutsch' },
          { value: 'en', label: 'English' },
        ]}
      />

      <Segmented
        label={t('settings.theme')}
        value={settings.theme}
        onChange={(theme) => update({ theme })}
        options={[
          { value: 'auto', label: t('settings.theme.auto') },
          { value: 'light', label: t('settings.theme.light') },
          { value: 'dark', label: t('settings.theme.dark') },
        ]}
      />

      <Segmented
        label={t('settings.angle')}
        value={settings.angle}
        onChange={(angle) => update({ angle })}
        options={[
          { value: 'deg', label: t('settings.angle.deg') },
          { value: 'rad', label: t('settings.angle.rad') },
        ]}
      />

      <Segmented
        label={t('settings.umlaut')}
        value={settings.umlautMode}
        onChange={(umlautMode) => update({ umlautMode })}
        options={[
          { value: 'without', label: t('settings.umlaut.without') },
          { value: 'with', label: t('settings.umlaut.with') },
        ]}
      />

      <div className="field">
        <span className="label">{t('settings.morse')}</span>
        <div className="card form-grid">
          <label htmlFor="morse-wpm">{t('settings.morse.wpm')}</label>
          <input
            id="morse-wpm"
            className="num-input mono"
            type="number"
            inputMode="numeric"
            min={5}
            max={50}
            value={settings.morseWpm}
            onChange={(e) => update({ morseWpm: clamp(Number(e.target.value) || 20, 5, 50) })}
          />
          <label htmlFor="morse-tone">{t('settings.morse.tone')}</label>
          <input
            id="morse-tone"
            className="num-input mono"
            type="number"
            inputMode="numeric"
            min={200}
            max={1500}
            step={10}
            value={settings.morseTone}
            onChange={(e) => update({ morseTone: clamp(Number(e.target.value) || 600, 200, 1500) })}
          />
        </div>
      </div>

      <div className="card">
        <label className="check-row">
          <input
            type="checkbox"
            checked={settings.guestSaveHistory}
            onChange={(e) => update({ guestSaveHistory: e.target.checked })}
          />
          <span>{t('settings.guestHistory')}</span>
        </label>
        <p className="small muted" style={{ margin: '4px 0 0' }}>
          {t('settings.guestHistory.hint')}
        </p>
      </div>
    </div>
  )
}
