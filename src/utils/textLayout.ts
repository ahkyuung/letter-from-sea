const MAX_MESSAGE_LENGTH = 8
const CHARS_PER_LINE = 4

const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' })

const graphemeCount = (str: string): number =>
  [...segmenter.segment(str)].length

export const validateMessage = (message: string): boolean => {
  if (!message) return false
  const clean = message.replace(/\n/g, '')
  return graphemeCount(clean) <= MAX_MESSAGE_LENGTH
}

export const splitMessageToGrid = (message: string): string[] => {
  if (message.includes('\n')) {
    return message.split('\n').filter(Boolean)
  }

  const segments = [...segmenter.segment(message)].map((s) => s.segment)

  if (segments.length <= CHARS_PER_LINE) {
    return [segments.join('')]
  }

  const mid = Math.ceil(segments.length / 2)
  const splitAt = Math.min(mid, CHARS_PER_LINE)
  return [
    segments.slice(0, splitAt).join(''),
    segments.slice(splitAt).join(''),
  ]
}
