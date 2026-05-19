import { useSearchParams } from 'react-router-dom'
import { decodeLetterParams } from '../../utils/urlParams'
import { detectTimeOfDay } from '../../utils/dayNight'
import './letterPage.css'

export const LetterPage = () => {
  const [searchParams] = useSearchParams()
  const params = decodeLetterParams(searchParams)

  if (!params) {
    return (
      <div className="letter-page letter-page--error">
        <p>잘못된 링크입니다.</p>
        <a href="/">새 편지 쓰기</a>
      </div>
    )
  }

  const timeOfDay = params.time ?? detectTimeOfDay()

  return (
    <div className="letter-page" data-time={timeOfDay}>
      <p>Message: {params.message}</p>
      <p>Companion: {params.companion}</p>
      <p>Time: {timeOfDay}</p>
    </div>
  )
}
