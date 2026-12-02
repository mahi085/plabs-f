import { Navigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { useApp, canAccess } from '../context/AppContext.jsx'
import { Button, EmptyState } from '../components/common/UI.jsx'

export default function ProtectedRoute({ role, children }) {
  const { user } = useApp()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={`/${user.role}/dashboard`} replace />
  return children
}
export function StaffGuard({ module, children }) {
  const { staffRole, setStaffRole, user } = useApp()
  if (user.role === 'super-admin' || canAccess(staffRole, module)) return children
  return (
    <div className="card access-state">
      <ShieldCheck size={40} />
      <EmptyState
        title="This page needs a different demo role"
        message={`The ${staffRole} role does not have access to this module.`}
        action={<Button onClick={() => setStaffRole('Lab Admin')}>Return to Lab Admin role</Button>}
      />
    </div>
  )
}
