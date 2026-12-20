import { create } from 'zustand';

/**
 * Active retail department for the shopping surfaces.
 *
 * Spargs is grocery-first: the app always opens in the grocery department,
 * and Nxiba / Sella are explicit modes the shopper switches into. The state is
 * intentionally session-only (never persisted) so clothing or liquor never
 * greets a returning shopper by default.
 */
export type DepartmentId = 'grocery' | 'sella' | 'nxiba';

export const DEPARTMENTS: { id: DepartmentId; label: string }[] = [
  { id: 'grocery', label: 'Spargs' },
  { id: 'sella', label: 'Sella' },
  { id: 'nxiba', label: 'Nxiba' },
];

interface DepartmentState {
  department: DepartmentId;
  setDepartment: (department: DepartmentId) => void;
}

export const useDepartment = create<DepartmentState>((set) => ({
  department: 'grocery',
  setDepartment: (department) => set({ department }),
}));

/** Label for the active department, e.g. "Spargs" / "Sella" / "Nxiba". */
export function departmentLabel(department: DepartmentId): string {
  return DEPARTMENTS.find((d) => d.id === department)?.label ?? 'Spargs';
}
