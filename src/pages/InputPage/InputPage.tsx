import { useState, useMemo } from 'react'
import { HAIR_COLORS } from '../../rendering/palette'
import { encodeLetterParams } from '../../utils/urlParams'
import type { Companion, HairColor, HairLength } from '../../types'
import './inputPage.css'

const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' })

const toGraphemes = (str: string): string[] =>
  [...segmenter.segment(str)].map(s => s.segment)

const normalizeMessage = (raw: string): string => {
  raw = (raw || '').replace(/\r/g, '')
  const hasExplicitNewline = raw.includes('\n')

  // Merge all lines beyond the 2nd into line2
  const parts = raw.split('\n')
  let line1 = parts[0] || ''
  let line2 = parts.slice(1).join('')

  // Line1: max 4 graphemes, overflow goes to line2 front
  const g1 = toGraphemes(line1)
  if (g1.length > 4) {
    line1 = g1.slice(0, 4).join('')
    line2 = g1.slice(4).join('') + line2
  }

  // Line2: max 4 graphemes, truncate the rest
  const g2 = toGraphemes(line2)
  if (g2.length > 4) line2 = g2.slice(0, 4).join('')

  // Preserve newline if user typed Enter (even if line2 is still empty)
  if (hasExplicitNewline || line2) {
    return `${line1}\n${line2}`
  }
  return line1
}

export const InputPage = () => {
  const [message, setMessage] = useState('')
  const [companion, setCompanion] = useState<Companion>('female')
  const [hair, setHair] = useState<HairColor>('black')
  const [hairLength, setHairLength] = useState<HairLength>('short')
  const [you, setYou] = useState<Companion>('female')
  const [youHair, setYouHair] = useState<HairColor>('black')
  const [youHairLength, setYouHairLength] = useState<HairLength>('short')
  const [nickname, setNickname] = useState('')
  const [companionNickname, setCompanionNickname] = useState('')
  const [screen, setScreen] = useState<'input' | 'result'>('input')

  const charCount = toGraphemes(message.replace(/\n/g, '')).length
  const isValid = charCount > 0 && charCount <= 8

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(normalizeMessage(e.target.value))
  }

  const shareUrl = useMemo(() => {
    if (!isValid) return ''
    const params = encodeLetterParams({
      message,
      companion,
      hair,
      hairLength,
      you,
      youHair,
      youHairLength,
      nickname,
      companionNickname,
    })
    return `${window.location.origin}/letter${params}`
  }, [message, companion, hair, hairLength, you, youHair, youHairLength, nickname, companionNickname, isValid])

  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  if (screen === 'result') {
    return (
      <div className="stage input-bg">
        <div className="result-scene">
          <button className="back-arrow" onClick={() => setScreen('input')}>←</button>
          <div className="seal">✉</div>
          <h2>이 URL을 보내세요</h2>
          <p>받는 사람이 링크로 들어가면<br />바닷가 영상편지가 재생됩니다.</p>
          <div className="url-box">
            <span className="url">{shareUrl}</span>
          </div>
          <div className="result-actions">
            <button className="btn primary" onClick={handleCopy}>
              {copied ? '✓ 복사됨' : '🔗 URL 복사'}
            </button>
          </div>
          <a className="btn ghost" href={`/letter${shareUrl.split('/letter')[1] ?? ''}`}>
            영상 미리보기 ▸
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="stage input-bg">
      <div className="input-scene">
        <h1>{'전하고 싶은\n한마디'}</h1>
        <div className="lede">
          두 줄, 네 글자씩.<br />
          한글, 영문만 사용해 주세요.
        </div>

        <div className="sand-pad">
          <span className="pad-label">SAND PAD</span>
          <textarea
            className="sand-input"
            value={message}
            onChange={handleChange}
            placeholder={'메시지'}
            rows={2}
            spellCheck={false}
            autoCapitalize="off"
          />
          <span className="pad-hint">{charCount}/8</span>
        </div>

        <div className="pickers">
          <div className="picker-section-label">나</div>
          <div className="picker-row">
            <span className="label">성별</span>
            <div className="options">
              <button
                className={`chip ${you === 'female' ? 'active' : ''}`}
                onClick={() => setYou('female')}
              >♀여</button>
              <button
                className={`chip ${you === 'male' ? 'active' : ''}`}
                onClick={() => setYou('male')}
              >♂남</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">머리색</span>
            <div className="options">
              {HAIR_COLORS.map(h => (
                <button
                  key={`you-${h.id}`}
                  className={`chip ${youHair === h.id ? 'active' : ''}`}
                  onClick={() => setYouHair(h.id)}
                  title={h.name}
                >
                  <span className="swatch" style={{ background: h.hi }} />
                </button>
              ))}
            </div>
          </div>
          <div className="picker-row">
            <span className="label">머리길이</span>
            <div className="options">
              <button
                className={`chip ${youHairLength === 'short' ? 'active' : ''}`}
                onClick={() => setYouHairLength('short')}
              >단발</button>
              <button
                className={`chip ${youHairLength === 'long' ? 'active' : ''}`}
                onClick={() => setYouHairLength('long')}
              >장발</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">닉네임</span>
            <div className="options">
              <input
                className="nickname-input"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value.slice(0, 6))}
                placeholder="6자 이내"
                maxLength={6}
              />
            </div>
          </div>

          <div className="picker-section-label">동행자</div>
          <div className="picker-row">
            <span className="label">성별</span>
            <div className="options">
              <button
                className={`chip ${companion === 'female' ? 'active' : ''}`}
                onClick={() => setCompanion('female')}
              >♀여</button>
              <button
                className={`chip ${companion === 'male' ? 'active' : ''}`}
                onClick={() => setCompanion('male')}
              >♂남</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">머리색</span>
            <div className="options">
              {HAIR_COLORS.map(h => (
                <button
                  key={`comp-${h.id}`}
                  className={`chip ${hair === h.id ? 'active' : ''}`}
                  onClick={() => setHair(h.id)}
                  title={h.name}
                >
                  <span className="swatch" style={{ background: h.hi }} />
                </button>
              ))}
            </div>
          </div>
          <div className="picker-row">
            <span className="label">머리길이</span>
            <div className="options">
              <button
                className={`chip ${hairLength === 'short' ? 'active' : ''}`}
                onClick={() => setHairLength('short')}
              >단발</button>
              <button
                className={`chip ${hairLength === 'long' ? 'active' : ''}`}
                onClick={() => setHairLength('long')}
              >장발</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">닉네임</span>
            <div className="options">
              <input
                className="nickname-input"
                type="text"
                value={companionNickname}
                onChange={(e) => setCompanionNickname(e.target.value.slice(0, 6))}
                placeholder="6자 이내"
                maxLength={6}
              />
            </div>
          </div>
        </div>

        <div className="actions">
          <button
            className="btn primary"
            disabled={!isValid}
            onClick={() => setScreen('result')}
          >
            모래에 새기기 →
          </button>
        </div>
      </div>
    </div>
  )
}
