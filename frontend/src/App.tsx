/**
 * App Principal - Rotas e providers
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { ViagemList } from './pages/ViagemList';
import { ViagemDetail } from './pages/ViagemDetail';
import { Confirmacao } from './pages/Confirmacao';
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminViagem } from './pages/admin/AdminViagem';
import { isAdminLoggedIn } from './lib/api';

/** Wrapper para rotas protegidas do admin */
function AdminRoute({ children }: { children: React.ReactNode }) {
  return isAdminLoggedIn() ? (
    <>{children}</>
  ) : (
    <Navigate to="/admin/login" replace />
  );
}

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Routes>
            {/* Rotas públicas (passageiro) */}
            <Route path="/" element={<ViagemList />} />
            <Route path="/viagem/:id" element={<ViagemDetail />} />
            <Route path="/confirmacao/:id" element={<Confirmacao />} />

            {/* Rotas admin */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin/*"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route path="/admin/viagem/:id" element={
              <AdminRoute>
                <AdminViagem />
              </AdminRoute>
            } />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;