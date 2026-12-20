import { fireEvent, render, screen } from '@testing-library/react-native';
import { DepartmentPill } from '../DepartmentPill';
import { useDepartment } from '../../../stores/department';
import { TestWrapper } from '../../../test/utils';

function renderPill() {
  return render(<DepartmentPill />, { wrapper: TestWrapper });
}

beforeEach(() => {
  useDepartment.setState({ department: 'grocery' });
});

describe('DepartmentPill', () => {
  it('shows only the active department while collapsed', async () => {
    await renderPill();

    expect(screen.getByLabelText('Department: Spargs. Change department')).toBeTruthy();
    expect(screen.queryByLabelText('Shop Sella')).toBeNull();
    expect(screen.queryByLabelText('Shop Nxiba')).toBeNull();
  });

  it('morphs open into a dropdown of all four departments', async () => {
    await renderPill();

    await fireEvent.press(screen.getByLabelText('Department: Spargs. Change department'));

    expect(screen.getByLabelText('Shop Spargs')).toBeTruthy();
    expect(screen.getByLabelText('Shop Sella')).toBeTruthy();
    expect(screen.getByLabelText('Shop Nxiba')).toBeTruthy();
  });

  it('collapses immediately on select and switches the department', async () => {
    await renderPill();

    await fireEvent.press(screen.getByLabelText('Department: Spargs. Change department'));
    await fireEvent.press(screen.getByLabelText('Shop Sella'));

    expect(screen.queryByLabelText('Shop Sella')).toBeNull();
    expect(useDepartment.getState().department).toBe('sella');
    expect(screen.getByLabelText('Department: Sella. Change department')).toBeTruthy();
  });

  it('marks the active department as selected in the dropdown', async () => {
    useDepartment.setState({ department: 'nxiba' });
    await renderPill();

    await fireEvent.press(screen.getByLabelText('Department: Nxiba. Change department'));

    expect(screen.getByLabelText('Shop Nxiba').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(screen.getByLabelText('Shop Spargs').props.accessibilityState).toMatchObject({
      selected: false,
    });
  });

  it('closes without changing department when the backdrop is pressed', async () => {
    await renderPill();

    await fireEvent.press(screen.getByLabelText('Department: Spargs. Change department'));
    await fireEvent.press(screen.getByLabelText('Close department menu'));

    expect(screen.queryByLabelText('Shop Sella')).toBeNull();
    expect(useDepartment.getState().department).toBe('grocery');
  });
});
