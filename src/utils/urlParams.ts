import type { Companion, HairColor, LetterParams, TimeOfDay } from '../types'

const VALID_COMPANIONS: Companion[] = ['male', 'female']
const VALID_TIMES: TimeOfDay[] = ['day', 'night']
const VALID_HAIRS: HairColor[] = ['black', 'brown', 'blonde', 'pink']

export const encodeLetterParams = (params: LetterParams): string => {
  const searchParams = new URLSearchParams()
  searchParams.set('message', params.message)
  searchParams.set('companion', params.companion)
  if (params.hair && params.hair !== 'black') {
    searchParams.set('hair', params.hair)
  }
  searchParams.set('you', params.you)
  if (params.youHair && params.youHair !== 'black') {
    searchParams.set('youHair', params.youHair)
  }
  if (params.nickname) {
    searchParams.set('nickname', params.nickname)
  }
  if (params.companionNickname) {
    searchParams.set('companionNickname', params.companionNickname)
  }
  if (params.time) {
    searchParams.set('time', params.time)
  }
  return '?' + searchParams.toString()
}

export const decodeLetterParams = (searchParams: URLSearchParams): LetterParams | null => {
  const message = searchParams.get('message')
  const companion = searchParams.get('companion')
  const hair = searchParams.get('hair') || 'black'
  const you = searchParams.get('you') || 'male'
  const youHair = searchParams.get('youHair') || 'black'
  const nickname = searchParams.get('nickname') || ''
  const companionNickname = searchParams.get('companionNickname') || ''
  const time = searchParams.get('time')

  if (!message || !companion) return null
  if (!VALID_COMPANIONS.includes(companion as Companion)) return null
  if (!VALID_HAIRS.includes(hair as HairColor)) return null
  if (!VALID_COMPANIONS.includes(you as Companion)) return null
  if (!VALID_HAIRS.includes(youHair as HairColor)) return null
  if (time && !VALID_TIMES.includes(time as TimeOfDay)) return null

  return {
    message,
    companion: companion as Companion,
    hair: hair as HairColor,
    you: you as Companion,
    youHair: youHair as HairColor,
    nickname,
    companionNickname,
    time: (time as TimeOfDay) ?? undefined,
  }
}
