import { render, fireEvent, screen } from '@testing-library/react-native';
import { AgeGateScreen } from '../AgeGateScreen';
import { copy } from '../../../lib/strings';

describe('AgeGateScreen', () => {
  it('lets a confirmed adult into the app', async () => {
    const onVerified = jest.fn();

    await render(<AgeGateScreen onVerified={onVerified} />);

    expect(screen.getByText(copy.ageGate.title)).toBeTruthy();
    await fireEvent.press(screen.getByText(copy.ageGate.confirm));

    expect(onVerified).toHaveBeenCalledTimes(1);
  });

  it('sends an under-18 visitor away', async () => {
    const onVerified = jest.fn();
    const onLeave = jest.fn();

    await render(<AgeGateScreen onVerified={onVerified} onLeave={onLeave} />);
    await fireEvent.press(screen.getByText(copy.ageGate.leave));

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onVerified).not.toHaveBeenCalled();
  });
});
