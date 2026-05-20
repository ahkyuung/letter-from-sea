import type { LetterParams } from '../types'

const SHEET_URL = import.meta.env.VITE_SHEET_URL as string | undefined

export const logLetterView = (params: LetterParams) => {
  if (!SHEET_URL) return

  try {
    fetch(SHEET_URL, {
      method: 'POST',
      body: JSON.stringify({
        message_length: [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(params.msg)].length,
        u_gender: params.uGender,
        u_hair: params.uHair,
        u_top: params.uTop,
        u_bottom: params.uBottom,
        u_name: params.uName,
        c_gender: params.cGender,
        c_hair: params.cHair,
        c_top: params.cTop,
        c_bottom: params.cBottom,
        c_name: params.cName,
        time: params.time ?? 'auto',
      }),
    }).catch(() => {})
  } catch {
    // silent
  }
}
