import { tradingState, todayHours } from '../trading-hours'



const HOURS = {

  monday: '06:00-21:00',

  tuesday: '06:00-21:00',

  wednesday: '06:00-21:00',

  thursday: '06:00-21:00',

  friday: '06:00-21:00',

  saturday: '06:00-21:00',

  sunday: '07:00-20:00',

}



// 2026-12-07 is a Monday.

const monday = (h: number, m = 0) => new Date(2026, 11, 7, h, m)



describe('tradingState', () => {

  it('is open inside today\'s window', () => {

    expect(tradingState(HOURS, monday(9))).toBe('open')

  })



  it('is closed before opening and after closing', () => {

    expect(tradingState(HOURS, monday(5, 59))).toBe('closed')

    expect(tradingState(HOURS, monday(21))).toBe('closed')

  })



  it('treats the closing minute as closed and the opening minute as open', () => {

    expect(tradingState(HOURS, monday(6))).toBe('open')

    expect(tradingState(HOURS, monday(20, 59))).toBe('open')

  })



  it('reads a 24-hour store as always open', () => {

    expect(tradingState({ monday: '24 hours' }, monday(3))).toBe('open')

  })



  it('returns unknown for missing or unparseable hours', () => {

    expect(tradingState(null, monday(9))).toBe('unknown')

    expect(tradingState({ monday: 'by appointment' }, monday(9))).toBe('unknown')

  })



  it('handles an overnight window', () => {

    const overnight = { monday: '22:00-02:00' }

    expect(tradingState(overnight, monday(23))).toBe('open')

    expect(tradingState(overnight, monday(1))).toBe('open')

    expect(tradingState(overnight, monday(12))).toBe('closed')

  })

})



describe('todayHours', () => {

  it('returns today\'s entry', () => {

    expect(todayHours(HOURS, monday(9))).toBe('06:00-21:00')

  })



  it('returns null when hours are unknown', () => {

    expect(todayHours(undefined, monday(9))).toBeNull()

  })

})

