'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'motion/react'
import { Mail, Lock, User, Phone, Calendar, Loader2 } from '@/components/icons'
import GoogleAuthButton from '@/components/auth/GoogleAuthButton'
import PasswordField from '@/components/PasswordField'
import { useAuthStore } from '@/stores/auth-store'
import { isAtLeastYears } from '@/lib/age'
import { BRAND } from '@/lib/brand'

export default function RegisterClient() {
  const router = useRouter()
  const { isAuthenticated, register, checkAuth } = useAuthStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  useEffect(() => {
    if (isAuthenticated) router.push('/')
  }, [isAuthenticated, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setErrors({})
    if (password !== passwordConfirmation) {
      setError('Passwords do not match.')
      return
    }
    if (!dateOfBirth) {
      setErrors({ date_of_birth: ['Your date of birth is required to verify membership.'] })
      return
    }
    if (!isAtLeastYears(dateOfBirth, BRAND.minimumAge)) {
      setErrors({
        date_of_birth: [
          `You must be at least ${BRAND.minimumAge} years old to join ${BRAND.name}.`,
        ],
      })
      return
    }
    setLoading(true)
    try {
      await register({ name, email, password, password_confirmation: passwordConfirmation, phone: phone || undefined, date_of_birth: dateOfBirth })
    } catch (err: any) {
      if (err.message && typeof err.message === 'object') {
        setErrors(err.message)
      } else {
        setError(err.message || 'Registration failed.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <main className="max-w-md mx-auto px-4 py-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-3xl font-bold mb-2 text-center">Become a member</h1>
          <p className="text-gray-500 text-center mb-8">
            Join {BRAND.name}. Membership is free, and we verify age when you join.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="bg-accent/10 border border-accent/30 text-foreground text-sm rounded-lg px-4 py-3">
                {error}
              </motion.div>
            )}

            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input id="reg-name" type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none" placeholder="John Doe" />
              </div>
              {errors.name?.map((msg, i) => <p key={i} className="text-xs text-foreground mt-1">{msg}</p>)}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input id="reg-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none" placeholder="you@example.com" />
              </div>
              {errors.email?.map((msg, i) => <p key={i} className="text-xs text-foreground mt-1">{msg}</p>)}
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-gray-700 mb-1.5">Phone <span className="text-gray-400">(optional)</span></label>
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input id="reg-phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none" placeholder="+27 12 345 6789" />
              </div>
            </div>

            <div>
              <label htmlFor="reg-dob" className="block text-sm font-medium text-gray-700 mb-1.5">
                Date of Birth <span className="text-gray-400">(18+)</span>
              </label>
              <div className="relative">
                <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="reg-dob"
                  type="date"
                  required
                  autoComplete="bday"
                  max={new Date().toISOString().slice(0, 10)}
                  value={dateOfBirth}
                  onChange={e => setDateOfBirth(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"
                />
              </div>
              {errors.date_of_birth?.map((msg, i) => <p key={i} className="text-xs text-foreground mt-1">{msg}</p>)}
              <p className="text-xs text-gray-400 mt-1">
                We only admit members aged {BRAND.minimumAge} and over. Your date of birth is stored securely and never shown publicly.
              </p>
            </div>

            <div>
              <PasswordField
                id="reg-password"
                label="Password"
                value={password}
                onChange={setPassword}
                placeholder="Min. 8 characters"
                autoComplete="new-password"
                showIcon
              />
              {errors.password?.map((msg, i) => <p key={i} className="text-xs text-foreground mt-1">{msg}</p>)}
            </div>

            <div>
              <label htmlFor="reg-password-confirm" className="block text-sm font-medium text-gray-700 mb-1.5">Confirm Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input id="reg-password-confirm" type="password" required value={passwordConfirmation} onChange={e => setPasswordConfirmation(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none" placeholder="Repeat password" />
              </div>
            </div>

            <motion.button
              type="submit" disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : null}
              {loading ? 'Creating account...' : 'Create Account'}
            </motion.button>
          </form>

          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-gray-200" />
            <span className="text-xs text-gray-400">or</span>
            <span className="h-px flex-1 bg-gray-200" />
          </div>
          <GoogleAuthButton label="Sign up with Google" />

          <div className="mt-6 text-center text-sm text-gray-500">
            <p>
              Already have an account?{' '}
              <Link href="/auth/login" className="text-primary font-medium hover:underline">Sign in</Link>
            </p>
          </div>
        </motion.div>
      </main>
    </>
  )
}
