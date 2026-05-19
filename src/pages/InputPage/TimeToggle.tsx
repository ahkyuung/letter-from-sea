import type { TimeOfDay } from '../../types'

interface TimeToggleProps {
  value: TimeOfDay | 'auto'
  onChange: (t: TimeOfDay | 'auto') => void
}

export const TimeToggle = ({ value, onChange }: TimeToggleProps) => (
  <div className="time-toggle-group">
    <p className="picker-label">시간대</p>
    <div className="picker-options">
      <button
        className={`picker-btn ${value === 'auto' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('auto')}
      >
        자동
      </button>
      <button
        className={`picker-btn ${value === 'day' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('day')}
      >
        낮
      </button>
      <button
        className={`picker-btn ${value === 'night' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('night')}
      >
        밤
      </button>
    </div>
  </div>
)
