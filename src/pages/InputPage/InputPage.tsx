import { useState, useMemo } from 'react'
import { SandCanvas } from './SandCanvas'
import { CompanionPicker } from './CompanionPicker'
import { TimeToggle } from './TimeToggle'
import { ShareSheet } from './ShareSheet'
import { encodeLetterParams } from '../../utils/urlParams'
import { validateMessage } from '../../utils/textLayout'
import type { Companion, HairColor, TimeOfDay } from '../../types'
import './inputPage.css'

export const InputPage = () => {
  const [message, setMessage] = useState('')
  const [companion, setCompanion] = useState<Companion>('female')
  const [time, setTime] = useState<TimeOfDay | 'auto'>('auto')
  const [showShare, setShowShare] = useState(false)

  const isValid = validateMessage(message)

  const shareUrl = useMemo(() => {
    if (!isValid) return ''
    const params = encodeLetterParams({
      message,
      companion,
      hair: 'black' as HairColor,
      time: time === 'auto' ? undefined : time,
    })
    return `${window.location.origin}/letter${params}`
  }, [message, companion, time, isValid])

  const handleCreate = () => {
    if (!isValid) return
    setShowShare(true)
  }

  if (showShare) {
    return (
      <div className="input-page">
        <ShareSheet url={shareUrl} />
        <button className="back-btn" onClick={() => setShowShare(false)}>
          다시 수정하기
        </button>
      </div>
    )
  }

  return (
    <div className="input-page">
      <h1 className="input-title">바다에서 전하는 글씨</h1>
      <SandCanvas onMessageChange={setMessage} />
      <div className="input-controls">
        <CompanionPicker value={companion} onChange={setCompanion} />
        <TimeToggle value={time} onChange={setTime} />
      </div>
      <button
        className="create-btn"
        disabled={!isValid}
        onClick={handleCreate}
      >
        편지 만들기
      </button>
    </div>
  )
}
