import { AgeGate } from '@/components/AgeGate';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <AgeGate />
    </>
  )
}
