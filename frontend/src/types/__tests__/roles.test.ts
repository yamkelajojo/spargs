import { describe, expect, it } from 'vitest'

import { hasRole, userRoles, type User } from '@/types'



function makeUser(overrides: Partial<User> = {}): User {

  return {

    id: 1,

    name: 'Test User',

    email: 'test@example.com',

    role: 'customer',

    phone: null,

    avatar: null,

    is_active: true,

    ...overrides,

  }

}



describe('userRoles', () => {

  it('returns the account role when there is no store assignment', () => {

    expect(userRoles(makeUser({ role: 'rider' }))).toEqual(['rider'])

  })



  it('adds the store-staff role to the account role', () => {

    expect(

      userRoles(

        makeUser({

          role: 'customer',

          storeStaff: [{ id: 1, store_id: 3, role: 'store_manager' }],

        }),

      ),

    ).toEqual(['store_manager', 'customer'])

  })



  it('lists the most privileged role first', () => {

    expect(

      userRoles(

        makeUser({

          role: 'customer',

          storeStaff: [

            { id: 1, store_id: 3, role: 'logistics_officer' },

            { id: 2, store_id: 3, role: 'store_manager' },

          ],

        }),

      ),

    ).toEqual(['store_manager', 'logistics_officer', 'customer'])

  })



  it('ignores roles it does not know', () => {

    expect(

      userRoles(

        makeUser({

          role: 'customer',

          storeStaff: [{ id: 1, store_id: 3, role: 'wizard' }],

        }),

      ),

    ).toEqual(['customer'])

  })



  it('returns nothing for a signed-out user', () => {

    expect(userRoles(null)).toEqual([])

  })

})



describe('hasRole', () => {

  it('matches a role granted by a store assignment', () => {

    const user = makeUser({

      role: 'customer',

      storeStaff: [{ id: 1, store_id: 3, role: 'store_manager' }],

    })



    expect(hasRole(user, 'store_manager')).toBe(true)

  })



  it('matches any of several roles', () => {

    const user = makeUser({ role: 'store_owner' })



    expect(hasRole(user, ['store_manager', 'store_owner'])).toBe(true)

  })



  it('rejects roles the account does not hold', () => {

    const user = makeUser({ role: 'customer' })



    expect(hasRole(user, 'developer')).toBe(false)

    expect(hasRole(null, 'customer')).toBe(false)

  })

})

