const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const



export type TradingState = 'open' | 'closed' | 'unknown'



/**

 * Open/closed from `stores.trading_hours`, a `Record<day, string>` like

 * `{ monday: '06:00-21:00', sunday: '07:00-20:00' }` or `{ monday: '24 hours' }`.

 * Anything unrecognised returns 'unknown' rather than guessing.

 */

export function tradingState(

  tradingHours: Record<string, string> | null | undefined,

  now: Date = new Date(),

): TradingState {

  const today = tradingHours?.[DAY_KEYS[now.getDay()]]

  if (!today) return 'unknown'

  if (/24\s*hours/i.test(today)) return 'open'



  const match = today.match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/)

  if (!match) return 'unknown'



  const minutes = now.getHours() * 60 + now.getMinutes()

  const opens = Number(match[1]) * 60 + Number(match[2])

  const closes = Number(match[3]) * 60 + Number(match[4])



  // Overnight window (closes after midnight) wraps around.

  if (closes <= opens) return minutes >= opens || minutes < closes ? 'open' : 'closed'

  return minutes >= opens && minutes < closes ? 'open' : 'closed'

}



/** Today's hours string for display, e.g. '06:00-21:00'. */

export function todayHours(

  tradingHours: Record<string, string> | null | undefined,

  now: Date = new Date(),

): string | null {

  return tradingHours?.[DAY_KEYS[now.getDay()]] ?? null

}

