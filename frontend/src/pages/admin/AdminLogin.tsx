/**
 * AdminLogin - Login da atendente
 * Mobile-first: touch targets 48px, inputmode, autocomplete, safe areas
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminLogin } from '../../lib/api';
import { useToast } from '../../components/Toast';

interface FormData {
  usuario: string;
  senha: string;
}

export function AdminLogin() {
  const navigate = useNavigate();
  const { error: showError, success: showSuccess } = useToast();
  const [formData, setFormData] = useState<FormData>({ usuario: '', senha: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Validate
    const newErrors: Partial<FormData> = {};
    if (!formData.usuario.trim()) newErrors.usuario = 'Usuário é obrigatório';
    if (!formData.senha) newErrors.senha = 'Senha é obrigatória';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await adminLogin(formData);
      showSuccess('Login realizado!');
      navigate('/admin');
    } catch (err: any) {
      showError(err.message || 'Usuário ou senha inválidos');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(field: keyof FormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  return (
    <div className="container py-6 flex-1 flex items-center justify-center p-4 safe-top safe-bottom">
      <div className="card p-6 w-full" style={{ maxWidth: 360 }}>
        <div className="text-center mb-6">
          <div className="text-4xl mb-3">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="mx-auto" style={{ color: 'var(--color-primary)' }}>
              <path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v5M3 12l8 8 8-8" />
              <path d="M6 12a6 6 0 0 1 12 0" />
            </svg>
          </div>
          <h1 className="text-xl font-bold">Painel da Atendente</h1>
          <p className="text-secondary mt-1">A.M. Marcos Frete e Turismo</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor="usuario" className="label">Usuário</label>
            <input
              id="usuario"
              type="text"
              value={formData.usuario}
              onChange={(e) => handleChange('usuario', e.target.value)}
              className={`input touch-target-comfortable ${errors.usuario ? 'input-error' : ''}`}
              autoComplete="username"
              autoFocus
              disabled={loading}
              required
              aria-invalid={!!errors.usuario}
              aria-describedby={errors.usuario ? 'usuario-error' : undefined}
              inputMode="text"
            />
            {errors.usuario && (
              <p id="usuario-error" className="field-error" role="alert">{errors.usuario}</p>
            )}
          </div>

          <div className="mb-6">
            <label htmlFor="senha" className="label">Senha</label>
            <input
              id="senha"
              type="password"
              value={formData.senha}
              onChange={(e) => handleChange('senha', e.target.value)}
              className={`input touch-target-comfortable ${errors.senha ? 'input-error' : ''}`}
              autoComplete="current-password"
              disabled={loading}
              required
              aria-invalid={!!errors.senha}
              aria-describedby={errors.senha ? 'senha-error' : undefined}
            />
            {errors.senha && (
              <p id="senha-error" className="field-error" role="alert">{errors.senha}</p>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full btn-lg touch-target-comfortable"
            disabled={loading}
          >
            {loading ? (
              <>
                <div className="spinner" style={{width:20, height:20}} />
                Entrando...
              </>
            ) : (
              'Entrar'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminLogin;