import type { LetterParams } from '../types'

const SHEET_URL = import.meta.env.VITE_SHEET_URL as string | undefined

export const logLetterView = (params: LetterParams) => {
  if (!SHEET_URL) return

  try {
    // Fire-and-forget — 로깅 실패가 UX에 영향 없도록
    fetch(SHEET_URL, {
      method: 'POST',
      body: JSON.stringify({
        message_length: [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(params.message)].length,
        you_gender: params.you,
        you_hair: params.youHair,
        you_nickname: params.nickname,
        companion_gender: params.companion,
        companion_hair: params.hair,
        companion_nickname: params.companionNickname,
        time: params.time ?? 'auto',
      }),
    }).catch(() => {
      // 무시 — 네트워크 에러 등
    })
  } catch {
    // 무시 — 동기 에러 (URL 파싱 등)
  }
}
