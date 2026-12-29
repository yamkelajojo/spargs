import { describe, it, expect } from 'vitest'

import { BRAND_STATE_LIST, MORPH_CALIBRATION } from '@/brand/morphs'

import { brandStateForDepartment } from '@/brand/departments'



describe('brandStateForDepartment', () => {

  it('maps the retail departments onto their marks', () => {

    expect(brandStateForDepartment('nxiba')).toBe('nxiba')

    expect(brandStateForDepartment('fuel')).toBe('fuel')

    expect(brandStateForDepartment('grocery')).toBe('idle')

  })



  it('normalises case and surrounding whitespace', () => {

    expect(brandStateForDepartment('  NXiBA ')).toBe('nxiba')

    expect(brandStateForDepartment('Forecourt')).toBe('fuel')

  })



  it('falls back to the neutral mark for unknown or missing departments', () => {

    expect(brandStateForDepartment('hardware')).toBe('idle')

    expect(brandStateForDepartment('')).toBe('idle')

    expect(brandStateForDepartment(null)).toBe('idle')

    expect(brandStateForDepartment(undefined)).toBe('idle')

  })

})



describe('MORPH_CALIBRATION', () => {

  it('documents every brand state with a tested shape index', () => {

    for (const state of BRAND_STATE_LIST) {

      const record = MORPH_CALIBRATION[state]

      expect(record, state).toBeDefined()

      expect([0, 1, 2]).toContain(record.shapeIndex)

      expect(record.notes.length, state).toBeGreaterThan(0)

    }

  })

})

