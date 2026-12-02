import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { Segmented } from "../../components/Segmented";
import { OutputCard } from "../../components/tool/OutputCard";
import { Stepper } from "../../components/tool/Stepper";
import { TextInputCard } from "../../components/tool/TextInputCard";
import { ToolHeader, type InfoId } from "../../components/tool/ToolHeader";
import { useToolQuery } from "../../components/tool/useToolQuery";
import { useHistoryRecorder } from "../../history/useHistory";
import type { MessageKey } from "../../i18n/de";
import { useT } from "../../i18n/useT";
import { useSettings } from "../../settings/useSettings";
import type { Params } from "../../workbench/ops";

export interface OptionDef {
  key: string;
  label: MessageKey;
  options: { value: string; label: MessageKey }[];
  /** Standard ist die App-Sprache (falls als Wert vorhanden) */
  followLang?: boolean;
}

export interface TextOptionDef {
  key: string;
  label: MessageKey;
  /** Beispielwert, erscheint als «z. B. …» */
  example?: string;
}

export interface ConverterConfig {
  tool: string;
  title: MessageKey;
  /** Eine Betriebsart (ohne Umschalter) oder mehrere */
  modes: { value: string; label: MessageKey }[];
  options: OptionDef[];
  /** Liefert das Ergebnis oder wirft (Fehlertext = error) */
  run: (input: string, mode: string, o: Params) => string;
  error: MessageKey;
  /** Werkbank-Verfahren je Modus */
  op: (mode: string) => string;
  hint?: ReactNode;
  /** Hinweis als Übersetzungsschlüssel */
  hintKey?: MessageKey;
  /** Bereich über dem Titel (Standard: Umrechner) */
  eyebrow?: MessageKey;
  /** Erklärung unter dem Titel */
  info?: InfoId;
  /** Zusätzliches Textfeld (z. B. Schlüsselwort), Wert unter diesem Schlüssel in den Optionen */
  textOption?: TextOptionDef;
  /** Weitere Textfelder */
  textOptions?: TextOptionDef[];
  /** Zahlen-Regler (Wert als String in den Optionen) */
  numberOptions?: {
    key: string;
    label: MessageKey;
    min: number;
    max: number;
    default: number;
  }[];
  /** Zusatzanzeige unter den Einstellungen (z. B. Schlüsselquadrat) */
  extra?: (
    o: Params,
    mode: string,
    io: { input: string; output: string },
  ) => ReactNode;
  /** Knacken (eigener Modus «Knacken»): Eingabe, Optionen und Übernehmen des Schlüssels (wechselt zu «Entschlüsseln») */
  crack?: (p: {
    input: string;
    opts: Params;
    apply: (patch: Params) => void;
  }) => ReactNode;
  /** Platzhalter der Eingabe je Betriebsart */
  placeholder?: (mode: string, o: Params) => string | undefined;
  /** Beispiel-Eingabe je Betriebsart (erscheint als «z. B. …») */
  example?: (mode: string, o: Params) => string | undefined;
}

/** Gemeinsame Seite für einfache Text-Umrechner (Base64, URL, Zeichencodes) */
export function ConverterPage({ c }: { c: ConverterConfig }) {
  const t = useT();
  const { settings } = useSettings();
  const q = useToolQuery();
  const modes = c.crack
    ? [...c.modes, { value: "crack", label: "mode.crack" as MessageKey }]
    : c.modes;
  const [mode, setMode] = useState(
    modes.some((m) => m.value === q.get("mode"))
      ? q.get("mode")!
      : modes[0].value,
  );
  const cracking = mode === "crack";
  const [input, setInput] = useState(q.get("input") ?? "");
  const texts = [
    ...(c.textOption ? [c.textOption] : []),
    ...(c.textOptions ?? []),
  ];
  const [opts, setOpts] = useState<Params>(() => ({
    ...Object.fromEntries(
      c.options.map((o) => [
        o.key,
        o.options.some((x) => x.value === q.get(o.key))
          ? q.get(o.key)!
          : o.followLang && o.options.some((x) => x.value === settings.lang)
            ? settings.lang
            : o.options[0].value,
      ]),
    ),
    ...Object.fromEntries(texts.map((o) => [o.key, q.get(o.key) ?? ""])),
    ...Object.fromEntries(
      (c.numberOptions ?? []).map((o) => {
        const v = Number(q.get(o.key));
        return [
          o.key,
          String(
            q.get(o.key) !== null && Number.isFinite(v)
              ? Math.min(o.max, Math.max(o.min, v))
              : o.default,
          ),
        ];
      }),
    ),
  }));
  const text = useDeferredValue(input);
  const result = useMemo(() => {
    if (!text || mode === "crack") return { output: "", error: false };
    try {
      return { output: c.run(text, mode, opts), error: false };
    } catch {
      return { output: "", error: true };
    }
  }, [c, text, mode, opts]);

  useHistoryRecorder({
    tool: c.tool,
    mode,
    input: text,
    output: result.output,
    params: { input: text, mode, ...opts },
  });

  return (
    <div className="page">
      <ToolHeader
        eyebrow={t(c.eyebrow ?? "nav.convert")}
        title={t(c.title)}
        info={c.info}
      />
      {modes.length > 1 && (
        <Segmented
          label={t("mode.label")}
          hideLabel
          value={mode}
          onChange={setMode}
          options={modes.map((m) => ({ value: m.value, label: t(m.label) }))}
        />
      )}
      <TextInputCard
        label={t("io.input")}
        value={input}
        onChange={setInput}
        placeholder={
          c.placeholder?.(mode, opts) ??
          (c.example?.(mode, opts)
            ? t("common.eg", { x: c.example(mode, opts)! })
            : t("io.placeholder"))
        }
      />
      {!cracking &&
        texts.map((o) => (
          <TextInputCard
            key={o.key}
            label={t(o.label)}
            value={opts[o.key] ?? ""}
            onChange={(v) => setOpts((x) => ({ ...x, [o.key]: v }))}
            example={o.example}
            single
          />
        ))}
      {(c.numberOptions ?? []).map((o) => (
        <Stepper
          key={o.key}
          label={t(o.label)}
          value={Number(opts[o.key])}
          min={o.min}
          max={o.max}
          onChange={(v) => setOpts((x) => ({ ...x, [o.key]: String(v) }))}
        />
      ))}
      {!cracking &&
        c.options.map((o) => (
          <Segmented
            key={o.key}
            label={t(o.label)}
            value={opts[o.key]}
            onChange={(v) => setOpts((x) => ({ ...x, [o.key]: v }))}
            options={o.options.map((x) => ({
              value: x.value,
              label: t(x.label),
            }))}
          />
        ))}
      {cracking &&
        c.crack?.({
          input,
          opts,
          apply: (patch) => {
            setOpts((x) => ({ ...x, ...patch }));
            setMode(
              c.modes.find((m) => m.value === "decrypt")?.value ??
                c.modes[0].value,
            );
          },
        })}
      {!cracking &&
        c.extra?.(opts, mode, { input: text, output: result.output })}
      {result.error && (
        <p className="hint hint--error" role="alert">
          {t(c.error)}
        </p>
      )}
      {!cracking && (
        <OutputCard
          text={result.output}
          workbench={{ input: text, op: c.op(mode), params: opts }}
        />
      )}
      {c.hint && <p className="hint">{c.hint}</p>}
      {c.hintKey && <p className="hint">{t(c.hintKey)}</p>}
    </div>
  );
}
