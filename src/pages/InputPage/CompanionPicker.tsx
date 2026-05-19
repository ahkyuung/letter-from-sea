import type { Companion } from '../../types'

interface CompanionPickerProps {
  value: Companion
  onChange: (c: Companion) => void
}

export const CompanionPicker = ({ value, onChange }: CompanionPickerProps) => (
  <div className="companion-picker">
    <p className="picker-label">동행자</p>
    <div className="picker-options">
      <button
        className={`picker-btn ${value === 'male' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('male')}
      >
        남
      </button>
      <button
        className={`picker-btn ${value === 'female' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('female')}
      >
        여
      </button>
    </div>
  </div>
)
