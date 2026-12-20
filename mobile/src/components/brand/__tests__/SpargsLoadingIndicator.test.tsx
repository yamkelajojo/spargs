import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { SpargsLoadingIndicator } from '../SpargsLoadingIndicator';
import { SpargsBrandProvider } from '../SpargsBrandProvider';
import { useMotionPreferences } from '../../../stores/motionPreferences';

function renderIndicator(props: React.ComponentProps<typeof SpargsLoadingIndicator> = {}) {
  return render(
    <SpargsBrandProvider>
      <SpargsLoadingIndicator {...props} />
    </SpargsBrandProvider>,
  );
}

describe('SpargsLoadingIndicator', () => {
  afterEach(() => {
    useMotionPreferences.setState({ reduceMotion: false });
  });

  it('announces its label as a polite live region', async () => {
    await renderIndicator({ label: 'Opening Spargs' });
    expect(screen.getByLabelText('Opening Spargs')).toBeTruthy();
    expect(screen.getByTestId('spargs-loading').props.accessibilityLiveRegion).toBe('polite');
  });

  it('renders every motion line', async () => {
    await renderIndicator();
    expect(screen.getAllByTestId('spargs-loading-bar')).toHaveLength(8);
  });

  it('does not claim the progressbar role for an indeterminate loader', async () => {
    await renderIndicator();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('renders no accessible label when decorative', async () => {
    await renderIndicator({ label: 'Loading', decorative: true });
    expect(screen.queryByLabelText('Loading')).toBeNull();
  });

  it('renders the static bars under reduced motion', async () => {
    useMotionPreferences.setState({ reduceMotion: true });
    await renderIndicator();
    expect(screen.getAllByTestId('spargs-loading-bar')).toHaveLength(8);
  });
});
