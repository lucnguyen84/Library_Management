import React from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import AppShell from './components/layout/AppShell'
import ProtectedRoute from './components/layout/ProtectedRoute'

import CatalogPage from './pages/CatalogPage'
import BookDetailPage from './pages/BookDetailPage'
import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import RegisterPage from './pages/RegisterPage'
import ProfilePage from './pages/ProfilePage'
import MyBorrowsPage from './pages/MyBorrowsPage'
import InventoryPage from './pages/InventoryPage'
import BorrowQueuePage from './pages/BorrowQueuePage'
import ReviewModerationPage from './pages/ReviewModerationPage'
import MembersDirectoryPage from './pages/MembersDirectoryPage'
import UserManagementPage from './pages/UserManagementPage'
import StatisticsPage from './pages/StatisticsPage'
import { NotFoundPage } from './pages/StatusPages'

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
