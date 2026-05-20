import { useState, useMemo } from 'react'
import { HAIR_COLORS } from '../../rendering/palette'
import { encodeLetterParams } from '../../utils/urlParams'
import type { Companion, HairColor, HairLength, TopColor, BottomColor } from '../../types'
import { TOP_COLORS, BOTTOM_COLORS } from '../../types'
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
  const [msg, setMsg] = useState('')
  const [uGender, setUGender] = useState<Companion>('female')
  const [uHair, setUHair] = useState<HairColor>('black')
  const [uHairLen, setUHairLen] = useState<HairLength>('short')
  const [uTop, setUTop] = useState<TopColor>('white')
  const [uBottom, setUBottom] = useState<BottomColor>('blue')
  const [uName, setUName] = useState('')
  const [cGender, setCGender] = useState<Companion>('female')
  const [cHair, setCHair] = useState<HairColor>('black')
  const [cHairLen, setCHairLen] = useState<HairLength>('short')
  const [cTop, setCTop] = useState<TopColor>('white')
  const [cBottom, setCBottom] = useState<BottomColor>('blue')
  const [cName, setCName] = useState('')
  const [screen, setScreen] = useState<'input' | 'result'>('input')

  const charCount = toGraphemes(msg.replace(/\n/g, '')).length
  const isValid = charCount > 0 && charCount <= 8

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMsg(normalizeMessage(e.target.value))
  }

  const shareUrl = useMemo(() => {
    if (!isValid) return ''
    const params = encodeLetterParams({
      msg, uGender, uHair, uHairLen, uTop, uBottom, uName,
      cGender, cHair, cHairLen, cTop, cBottom, cName,
    })
    return `${window.location.origin}/letter${params}`
  }, [msg, uGender, uHair, uHairLen, uTop, uBottom, uName, cGender, cHair, cHairLen, cTop, cBottom, cName, isValid])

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
            value={msg}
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
                className={`chip ${uGender === 'female' ? 'active' : ''}`}
                onClick={() => setUGender('female')}
              >♀여</button>
              <button
                className={`chip ${uGender === 'male' ? 'active' : ''}`}
                onClick={() => setUGender('male')}
              >♂남</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">머리색</span>
            <div className="options">
              {HAIR_COLORS.map(h => (
                <button
                  key={`you-${h.id}`}
                  className={`chip ${uHair === h.id ? 'active' : ''}`}
                  onClick={() => setUHair(h.id)}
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
                className={`chip ${uHairLen === 'short' ? 'active' : ''}`}
                onClick={() => setUHairLen('short')}
              >짧은머리</button>
              <button
                className={`chip ${uHairLen === 'long' ? 'active' : ''}`}
                onClick={() => setUHairLen('long')}
              >긴머리</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">윗옷</span>
            <div className="options">
              {TOP_COLORS.map(t => (
                <button
                  key={`ut-${t.id}`}
                  className={`chip ${uTop === t.id ? 'active' : ''}`}
                  onClick={() => setUTop(t.id)}
                >
                  <span className="swatch" style={{ background: t.main }} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          <div className="picker-row">
            <span className="label">바지</span>
            <div className="options">
              {BOTTOM_COLORS.map(b => (
                <button
                  key={`ub-${b.id}`}
                  className={`chip ${uBottom === b.id ? 'active' : ''}`}
                  onClick={() => setUBottom(b.id)}
                >
                  <span className="swatch" style={{ background: b.main }} />
                  {b.name}
                </button>
              ))}
            </div>
          </div>
          <div className="picker-row">
            <span className="label">닉네임</span>
            <div className="options">
              <input
                className="nickname-input"
                type="text"
                value={uName}
                onChange={(e) => setUName(e.target.value.slice(0, 6))}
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
                className={`chip ${cGender === 'female' ? 'active' : ''}`}
                onClick={() => setCGender('female')}
              >♀여</button>
              <button
                className={`chip ${cGender === 'male' ? 'active' : ''}`}
                onClick={() => setCGender('male')}
              >♂남</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">머리색</span>
            <div className="options">
              {HAIR_COLORS.map(h => (
                <button
                  key={`comp-${h.id}`}
                  className={`chip ${cHair === h.id ? 'active' : ''}`}
                  onClick={() => setCHair(h.id)}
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
                className={`chip ${cHairLen === 'short' ? 'active' : ''}`}
                onClick={() => setCHairLen('short')}
              >짧은머리</button>
              <button
                className={`chip ${cHairLen === 'long' ? 'active' : ''}`}
                onClick={() => setCHairLen('long')}
              >긴머리</button>
            </div>
          </div>
          <div className="picker-row">
            <span className="label">윗옷</span>
            <div className="options">
              {TOP_COLORS.map(t => (
                <button
                  key={`ct-${t.id}`}
                  className={`chip ${cTop === t.id ? 'active' : ''}`}
                  onClick={() => setCTop(t.id)}
                >
                  <span className="swatch" style={{ background: t.main }} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          <div className="picker-row">
            <span className="label">바지</span>
            <div className="options">
              {BOTTOM_COLORS.map(b => (
                <button
                  key={`cb-${b.id}`}
                  className={`chip ${cBottom === b.id ? 'active' : ''}`}
                  onClick={() => setCBottom(b.id)}
                >
                  <span className="swatch" style={{ background: b.main }} />
                  {b.name}
                </button>
              ))}
            </div>
          </div>
          <div className="picker-row">
            <span className="label">닉네임</span>
            <div className="options">
              <input
                className="nickname-input"
                type="text"
                value={cName}
                onChange={(e) => setCName(e.target.value.slice(0, 6))}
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
