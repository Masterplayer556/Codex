import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useAccount } from '../../account/useAccount'
import { StepFields } from '../../components/StepFields'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'
import { CALC_LOADING, OPS, ensureCalc, findOp, needsCalc, newStep, parseSteps, runChain, type OpGroup, type Step } from '../../workbench/ops'
import { deleteRecipe, recipeStore, saveRecipe, syncRecipes } from '../../workbench/recipes'

const GROUPS: OpGroup[] = ['decoder', 'convert', 'calc', 'text']

export default function WorkbenchPage() {
  const t = useT()
  const q = useToolQuery()
  const account = useAccount()
  const [input, setInput] = useState(q.get('input') ?? '')
  const [steps, setSteps] = useState<Step[]>(() => parseSteps(q.get('steps')))
  const [recipeName, setRecipeName] = useState('')
  const recipes = useSyncExternalStore(recipeStore.subscribe, recipeStore.getSnapshot, recipeStore.getSnapshot)

  useEffect(() => {
    if (account.status === 'user') void syncRecipes()
  }, [account.status])

  const text = useDeferredValue(input)
  const deferredSteps = useDeferredValue(steps)
  // Rechnen-Schritt: math.js nachladen und danach neu rechnen
  const [calcReady, setCalcReady] = useState(0)
  const wantsCalc = needsCalc(steps)
  useEffect(() => {
    if (wantsCalc) void ensureCalc().then(() => setCalcReady((n) => n + 1))
  }, [wantsCalc])
  // Neu rechnen, sobald math.js geladen ist (calcReady zählt hoch)
  const results = useMemo(() => (calcReady >= 0 ? runChain(text, deferredSteps) : []), [text, deferredSteps, calcReady])
  const last = results.at(-1)
  const final = steps.length === 0 ? text : (last?.output ?? '')

  useHistoryRecorder({
    tool: 'workbench',
    mode: 'chain',
    input: text,
    output: steps.length && last?.output !== undefined ? last.output : '',
    params: { input: text, steps: JSON.stringify(deferredSteps) },
  })

  const update = (i: number, s: Step) => setSteps((xs) => xs.map((x, j) => (j === i ? s : x)))
  const move = (i: number, d: -1 | 1) =>
    setSteps((xs) => {
      const n = [...xs]
      ;[n[i], n[i + d]] = [n[i + d], n[i]]
      return n
    })

  return (
    <div className="page">
      <h1 className="page-title">{t('wb.title')}</h1>
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />

      <section className="stack" aria-labelledby="wb-steps">
        <h2 id="wb-steps" className="label">
          {t('wb.steps')}
        </h2>
        {steps.length === 0 && <p className="empty">{t('wb.empty')}</p>}
        <ol className="wb-steps">
          {steps.map((s, i) => {
            const op = findOp(s.op)!
            const r = results[i]
            return (
              <li key={i} className="card wb-step">
                <div className="wb-step__head">
                  <span className="wb-step__title">
                    {i + 1}. {t(op.name)}
                  </span>
                  <span className="wb-step__actions">
                    <button type="button" className="icon-btn" aria-label={`${t('wb.up')}: ${t(op.name)}`} disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`${t('wb.down')}: ${t(op.name)}`}
                      disabled={i === steps.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`${t('wb.remove')}: ${t(op.name)}`}
                      onClick={() => setSteps((xs) => xs.filter((_, j) => j !== i))}
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </span>
                </div>
                <StepFields fields={op.fields} values={s.p} onChange={(p) => update(i, { ...s, p })} idPrefix={`step${i}`} />
                <div className="wb-step__result" aria-label={t('wb.result')}>
                  {r?.error === CALC_LOADING ? (
                    <span className="hint">{t('crack.working')}</span>
                  ) : r?.error ? (
                    <span className="hint hint--error">{t('wb.error', { x: r.error })}</span>
                  ) : r?.output !== undefined ? (
                    <span className="mono">{r.output || ' '}</span>
                  ) : (
                    <span className="hint">{t('wb.skipped')}</span>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
        <label htmlFor="wb-add" className="sr-only">
          {t('wb.add')}
        </label>
        <select
          id="wb-add"
          className="select select--add"
          value=""
          onChange={(e) => {
            if (e.target.value) setSteps((xs) => [...xs, newStep(e.target.value)])
          }}
        >
          <option value="">{t('wb.add')}</option>
          {GROUPS.map((g) => (
            <optgroup key={g} label={t(`op.group.${g}` as MessageKey)}>
              {OPS.filter((o) => o.group === g).map((o) => (
                <option key={o.id} value={o.id}>
                  {t(o.name)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </section>

      <OutputCard text={final} />

      <section className="stack" aria-labelledby="wb-recipes">
        <h2 id="wb-recipes" className="label">
          {t('wb.recipes')}
        </h2>
        {steps.length > 0 && (
          <form
            className="wb-save"
            onSubmit={(e) => {
              e.preventDefault()
              if (recipeName.trim()) {
                saveRecipe(recipeName, steps)
                setRecipeName('')
              }
            }}
          >
            <label htmlFor="wb-name" className="sr-only">
              {t('wb.recipeName')}
            </label>
            <input
              id="wb-name"
              className="text-input"
              placeholder={t('wb.recipeName')}
              value={recipeName}
              maxLength={100}
              onChange={(e) => setRecipeName(e.target.value)}
            />
            <button type="submit" className="btn btn--secondary" disabled={!recipeName.trim()}>
              {t('wb.saveBtn')}
            </button>
          </form>
        )}
        {recipes.length === 0 ? (
          <p className="empty">{t('wb.noRecipes')}</p>
        ) : (
          <ul className="history-list">
            {recipes.map((r) => (
              <li key={r.id} className="history-row">
                <button type="button" className="history-item" aria-label={t('wb.load', { n: r.name })} onClick={() => setSteps(r.steps)}>
                  <span className="history-item__main">{r.name}</span>
                  <span className="history-item__meta">
                    {r.steps.map((s) => (findOp(s.op) ? t(findOp(s.op)!.name) : s.op)).join(' → ')}
                  </span>
                </button>
                <button type="button" className="icon-btn" aria-label={t('wb.deleteRecipe', { n: r.name })} onClick={() => deleteRecipe(r.id)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">{account.status === 'user' ? t('wb.recipesAccount') : t('wb.recipesLocal')}</p>
      </section>
    </div>
  )
}
