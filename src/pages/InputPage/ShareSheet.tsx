import { useState } from 'react'

interface ShareSheetProps {
  url: string
}

export const ShareSheet = ({ url }: ShareSheetProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="share-sheet">
      <h2>편지가 완성되었어요!</h2>
      <p>이 링크를 보내세요</p>
      <div className="share-url-box">
        <code className="share-url">{url}</code>
      </div>
      <button className="share-copy-btn" onClick={handleCopy}>
        {copied ? '복사됨!' : 'URL 복사'}
      </button>
    </div>
  )
}
