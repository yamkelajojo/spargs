import { AuthGuard } from '@/components/AuthGuard'
import AccountBackBar from '@/components/AccountBackBar'

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-surface text-foreground">
        <AccountBackBar />
        {children}
      </div>
    </AuthGuard>
  )
}
