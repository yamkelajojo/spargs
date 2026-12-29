import { render } from '@testing-library/react'

import { describe, it, expect } from 'vitest'

import { Loader } from '../Loader'



/**

 * The loader uses the Spargs horizon bars and announces its state exactly once.

 */



describe('Loader', () => {

  it('renders the motion lines', () => {

    const { container } = render(<Loader />)

    expect(container.querySelectorAll('.spargs-bar-pulse')).toHaveLength(8)

  })



  it('announces loading once through the wrapper status region', () => {

    const { container } = render(<Loader label="Opening the collective" />)

    const status = container.querySelector('[role="status"]')

    expect(status).toBeTruthy()

    expect(status!.textContent).toContain('Opening the collective')

    // The spinner itself is decorative so AT does not hear two announcements.

    expect(container.querySelector('[role="progressbar"]')).toBeNull()

  })



  it('uses the Spargs orange accent', () => {

    const { container } = render(<Loader />)

    expect(container.querySelector('.spargs-bar-pulse')?.className).toContain('bg-accent')

  })



  it('switches to light bars on dark surfaces', () => {

    const { container } = render(<Loader tone="light" />)

    const bar = container.querySelector('.spargs-bar-pulse')

    expect(bar?.className).toContain('bg-white')

    expect(bar?.className).not.toContain('bg-accent')

  })

})

