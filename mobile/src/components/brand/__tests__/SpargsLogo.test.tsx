import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { SpargsLogo } from '../SpargsLogo';
import { SpargsBrandProvider } from '../SpargsBrandProvider';

async function renderLogo(props: React.ComponentProps<typeof SpargsLogo> = {}) {
  return render(
    <SpargsBrandProvider>
      <SpargsLogo {...props} />
    </SpargsBrandProvider>,
  );
}

describe('SpargsLogo', () => {
  it('is an accessible Spargs image by default', async () => {
    await renderLogo();
    const logo = screen.getByRole('image');
    expect(logo.props.accessibilityLabel).toBe('Spargs');
  });

  it('uses a custom accessibility label when provided', async () => {
    await renderLogo({ accessibilityLabel: 'Spargs home' });
    expect(screen.getByLabelText('Spargs home')).toBeTruthy();
  });

  it('hides the mark from assistive technology when decorative', async () => {
    await renderLogo({ decorative: true, state: 'idle' });
    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.getByTestId('spargs-logo-idle').props.accessible).toBe(false);
  });

  it('exposes the active brand state in the test ID', async () => {
    await renderLogo({ state: 'nxiba' });
    expect(screen.getByTestId('spargs-logo-nxiba')).toBeTruthy();
  });

  it('renders every motion line for the idle state', async () => {
    await renderLogo({ state: 'idle' });
    expect(screen.getAllByTestId('spargs-bar')).toHaveLength(8);
  });

  it('renders no motion lines for the express state', async () => {
    await renderLogo({ state: 'express' });
    expect(screen.queryAllByTestId('spargs-bar')).toHaveLength(0);
  });
});
