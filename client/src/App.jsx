import React, { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import AppShell from './components/layout/AppShell'
import ProtectedRoute from './components/layout/ProtectedRoute'

import CatalogPage from './pages/CatalogPage'
import { NotFoundPage } from './pages/StatusPages'

const BookDetailPage = lazy(() => import('./pages/BookDetailPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const MyBorrowsPage = lazy(() => import('./pages/MyBorrowsPage'))
const InventoryPage = lazy(() => import('./pages/InventoryPage'))
const BorrowQueuePage = lazy(() => import('./pages/BorrowQueuePage'))
const ReviewModerationPage = lazy(() => import('./pages/ReviewModerationPage'))
const MembersDirectoryPage = lazy(() => import('./pages/MembersDirectoryPage'))
const UserManagementPage = lazy(() => import('./pages/UserManagementPage'))
const StatisticsPage = lazy(() => import('./pages/StatisticsPage'))

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<AppShell />}>
              {/* Public routes (Guest + all authenticated roles) */}
              <Route path="/" element={<CatalogPage />} />
              <Route path="/books/:id" element={<BookDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Authenticated profile */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['member', 'librarian', 'admin']}>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Member routes */}
              <Route
                path="/my-borrows"
                element={
                  <ProtectedRoute allowedRoles={['member']}>
                    <MyBorrowsPage />
                  </ProtectedRoute>
                }
              />

              {/* Librarian routes */}
              <Route
                path="/librarian/inventory"
                element={
                  <ProtectedRoute allowedRoles={['librarian']}>
                    <InventoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/librarian/borrows"
                element={
                  <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                    <BorrowQueuePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/librarian/reviews"
                element={
                  <ProtectedRoute allowedRoles={['librarian']}>
                    <ReviewModerationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/librarian/members"
                element={
                  <ProtectedRoute allowedRoles={['librarian']}>
                    <MembersDirectoryPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin routes */}
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UserManagementPage />
                  </ProtectedRoute>
                }
              />

              {/* Shared Librarian & Admin statistics */}
              <Route
                path="/statistics"
                element={
                  <ProtectedRoute allowedRoles={['librarian', 'admin']}>
                    <StatisticsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
