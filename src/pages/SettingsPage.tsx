import { Segmented } from '../components/Segmented'
import { useT } from '../i18n/useT'
import { ToolHeader } from '../components/tool/ToolHeader'
import { useSettings } from '../settings/useSettings'
import { NumberField } from '../components/NumberField'
import { MORSE_TONE, MORSE_WPM } from '../settings/settings'


export default function SettingsPage() {
  const t = useT()
  const { settings, update } = useSettings()

  return (
    <div className="page">
      <ToolHeader eyebrow={t('app.name')} title={t('settings.title')} />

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
          <NumberField id="morse-wpm" min={MORSE_WPM.min} max={MORSE_WPM.max} value={settings.morseWpm} onCommit={(v) => update({ morseWpm: v })} />
          <label htmlFor="morse-tone">{t('settings.morse.tone')}</label>
          <NumberField id="morse-tone" min={MORSE_TONE.min} max={MORSE_TONE.max} step={10} value={settings.morseTone} onCommit={(v) => update({ morseTone: v })} />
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
