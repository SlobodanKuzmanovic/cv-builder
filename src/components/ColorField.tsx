import { useId } from 'react'
import { SWATCHES } from '../lib/constants'

interface ColorFieldProps {
  label: string
  value: string
  onChange: (color: string) => void
}

export function ColorField({ label, value, onChange }: ColorFieldProps) {
  const id = useId()
  return (
    <div className="field">
      <div className="field__row">
        <label htmlFor={id} className="field__label">{label}</label>
        <span className="field__value">{value.toUpperCase()}</span>
      </div>
      <div className="swatches">
        {SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            className={`swatch${swatch.toLowerCase() === value.toLowerCase() ? ' is-active' : ''}`}
            style={{ background: swatch }}
            title={swatch}
            aria-label={`${label}: ${swatch}`}
            onClick={() => onChange(swatch)}
          />
        ))}
        <label className="swatch swatch--custom" title="Custom colour">
          <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} />
        </label>
      </div>
    </div>
  )
}
