import { render, screen } from '@testing-library/react'

import { describe, expect, it, vi } from 'vitest'



vi.mock('motion/react', async () => (await import('@/test/motion-mock')).default)



import { DownloadTheApp } from '../DownloadTheApp'



describe('DownloadTheApp', () => {

  it('shows the Spargs phone preview and both supplied store marks', () => {

    render(<DownloadTheApp />)



    expect(screen.getByRole('heading', { name: /your spargs shop, in your pocket/i })).toBeTruthy()

    expect(screen.getByRole('img', { name: 'Spargs app preview with Kokstad shopping' })).toBeTruthy()



    const appStoreImage = screen.getByRole('link', { name: 'App Store' }).querySelector('img')

    const googlePlayImage = screen.getByRole('link', { name: 'Google Play' }).querySelector('img')

    expect(appStoreImage?.getAttribute('src')).toContain('apple-app-store-logo.png')

    expect(googlePlayImage?.getAttribute('src')).toContain('google-play-store-logo.png')

  })

})

