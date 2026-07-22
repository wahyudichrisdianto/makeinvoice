import type { ReactNode } from 'react'

type StyleConfig = {
  borderRadius?: number
  borderWidth?: number
  borderColor?: string
  padding?: number
  background?: string
}

type StylePanelProps = {
  style?: StyleConfig
  onChange: (style: StyleConfig) => void
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="composer-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function StylePanel({ style = {}, onChange }: StylePanelProps) {
  const update = (key: keyof StyleConfig, value: number | string | undefined) => {
    onChange({ ...style, [key]: value || undefined })
  }

  return (
    <div className="composer-fields style-panel">
      <Field label="Border radius">
        <input
          type="range"
          min={0}
          max={24}
          value={style.borderRadius ?? 0}
          onChange={(e) => update('borderRadius', Number(e.target.value))}
        />
        <span className="style-panel__value">{style.borderRadius ?? 0}px</span>
      </Field>
      <Field label="Border width">
        <input
          type="range"
          min={0}
          max={10}
          value={style.borderWidth ?? 0}
          onChange={(e) => update('borderWidth', Number(e.target.value))}
        />
        <span className="style-panel__value">{style.borderWidth ?? 0}px</span>
      </Field>
      {(style.borderWidth ?? 0) > 0 && (
        <Field label="Border color">
          <input
            type="color"
            value={style.borderColor || '#94a19d'}
            onChange={(e) => update('borderColor', e.target.value)}
          />
        </Field>
      )}
      <Field label="Padding">
        <input
          type="range"
          min={0}
          max={48}
          value={style.padding ?? 0}
          onChange={(e) => update('padding', Number(e.target.value))}
        />
        <span className="style-panel__value">{style.padding ?? 0}px</span>
      </Field>
      <Field label="Background">
        <div className="style-panel__color-row">
          <input
            type="color"
            value={style.background || '#ffffff'}
            onChange={(e) => update('background', e.target.value === '#ffffff' ? undefined : e.target.value)}
          />
          {style.background && (
            <button
              type="button"
              className="composer-button--quiet"
              onClick={() => update('background', undefined)}
            >
              Reset
            </button>
          )}
        </div>
      </Field>
    </div>
  )
}
