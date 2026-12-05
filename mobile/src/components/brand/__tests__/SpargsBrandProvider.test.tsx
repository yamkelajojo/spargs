import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { Text, Pressable } from 'react-native';
import { SpargsBrandProvider, useSpargsBrand } from '../SpargsBrandProvider';

function Probe() {
  const { state, previousState, setState, gate } = useSpargsBrand();
  return (
    <>
      <Text testID="state">{state}</Text>
      <Text testID="previous">{previousState}</Text>
      <Text testID="motion">{String(gate.allowLogoMotion)}</Text>
      <Pressable onPress={() => setState('fuel')} accessibilityRole="button">
        <Text>switch</Text>
      </Pressable>
    </>
  );
}

describe('SpargsBrandProvider', () => {
  it('starts idle and tracks the previous state on change', async () => {
    await render(
      <SpargsBrandProvider>
        <Probe />
      </SpargsBrandProvider>,
    );

    expect(screen.getByTestId('state').props.children).toBe('idle');

    fireEvent.press(screen.getByText('switch'));

    await waitFor(() => expect(screen.getByTestId('state').props.children).toBe('fuel'));
    expect(screen.getByTestId('previous').props.children).toBe('idle');
  });

  it('honours the initial state', async () => {
    await render(
      <SpargsBrandProvider initialState="nxiba">
        <Probe />
      </SpargsBrandProvider>,
    );
    expect(screen.getByTestId('state').props.children).toBe('nxiba');
  });

  it('keeps a safe default outside the provider so standalone renders do not throw', async () => {
    await render(<Probe />);
    expect(screen.getByTestId('state').props.children).toBe('idle');
    expect(screen.getByTestId('motion').props.children).toBe('false');
  });
});
