import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { TableSkeleton } from '../ui/StateViews'
import { ForbiddenPage } from '../../pages/StatusPages'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (loading) {
    return <TableSkeleton rows={4} />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <ForbiddenPage requiredRoles={allowedRoles} />
  }

  return children
}
