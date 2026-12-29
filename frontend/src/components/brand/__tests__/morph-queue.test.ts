import { describe, it, expect } from 'vitest'

import { completeMorph, initialMorphQueue, requestMorph } from '@/brand/morphQueue'



describe('morph queue', () => {

  it('starts a morph immediately when nothing is running', () => {

    const result = requestMorph(initialMorphQueue('idle'), 'nxiba', false)

    expect(result.start).toBe('nxiba')

    expect(result.queue).toEqual({ displayed: 'nxiba', queued: null })

  })



  it('ignores a request for the state already displayed', () => {

    const result = requestMorph(initialMorphQueue('nxiba'), 'nxiba', false)

    expect(result.start).toBeNull()

  })



  it('queues the newest request while a morph is running', () => {

    const first = requestMorph(initialMorphQueue('idle'), 'nxiba', true)

    expect(first.start).toBeNull()



    const second = requestMorph(first.queue, 'fuel', true)

    const third = requestMorph(second.queue, 'fuel', true)



    // Only the newest request survives: no backlog of intermediate states.

    expect(third.queue.queued).toBe('fuel')

    expect(third.start).toBeNull()

  })



  it('starts the queued state when the running morph completes', () => {

    const queued = requestMorph(

      requestMorph(initialMorphQueue('idle'), 'nxiba', true).queue,

      'fuel',

      true,

    ).queue



    const done = completeMorph(queued)

    expect(done.start).toBe('fuel')

    expect(done.queue).toEqual({ displayed: 'fuel', queued: null })

  })



  it('coalesces a queued request equal to the state just reached', () => {

    const done = completeMorph({ displayed: 'fuel', queued: 'fuel' })

    expect(done.start).toBeNull()

    expect(done.queue.queued).toBeNull()

  })

})

