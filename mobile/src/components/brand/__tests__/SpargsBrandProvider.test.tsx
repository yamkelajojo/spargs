import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SpargsBrandProvider, useSpargsBrand } from '../SpargsBrandProvider';

function Probe() {
  const { gate } = useSpargsBrand();
  return <Text testID="motion">{String(gate.allowLogoMotion)}</Text>;
}

describe('SpargsBrandProvider', () => {
  it('exposes a boolean motion gate', async () => {
    await render(
      <SpargsBrandProvider>
        <Probe />
      </SpargsBrandProvider>,
    );
    expect(['true', 'false']).toContain(screen.getByTestId('motion').props.children);
  });

  it('keeps a safe default outside the provider so standalone renders do not throw', async () => {
    await render(<Probe />);
    expect(screen.getByTestId('motion').props.children).toBe('false');
  });
});
