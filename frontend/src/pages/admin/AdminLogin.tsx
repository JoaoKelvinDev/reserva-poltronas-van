/**
 * AdminLogin - Entrada da atendente no painel.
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
  const { error: showError } = useToast();
  const [formData, setFormData] = useState<FormData>({ usuario: '', senha: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const novos: Partial<FormData> = {};
    if (!formData.usuario.trim()) novos.usuario = 'Digite seu usuário.';
    if (!formData.senha) novos.senha = 'Digite sua senha.';
    setErrors(novos);
    if (Object.keys(novos).length > 0) return;

    setLoading(true);
    try {
      await adminLogin(formData);
      navigate('/admin');
    } catch (err: any) {
      showError(err.message || 'Usuário ou senha incorretos.');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(field: keyof FormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  return (
    <div className="app">
      <header className="topo" style={{ paddingBottom: 56 }}>
        <div className="wrap" style={{ maxWidth: 420 }}>
          <div className="marca"><i className="marca-ponto" />A.M. Marcos Frete e Turismo</div>
          <h1 className="rota">Painel da atendente</h1>
        </div>
      </header>
      <main className="wrap flex1" style={{ maxWidth: 420, marginTop: -36 }}>
        <form onSubmit={handleSubmit} noValidate className="folha p20 col g16">
          <div className="campo">
            <label htmlFor="usuario" className="rotulo">Usuário</label>
            <input id="usuario" className="entrada" value={formData.usuario}
              onChange={(e) => handleChange('usuario', e.target.value)}
              autoComplete="username" autoCapitalize="none" disabled={loading}
              aria-invalid={!!errors.usuario} aria-describedby={errors.usuario ? 'usuario-erro' : undefined} />
            {errors.usuario && <p id="usuario-erro" className="erro-campo">{errors.usuario}</p>}
          </div>
          <div className="campo">
            <label htmlFor="senha" className="rotulo">Senha</label>
            <input id="senha" type="password" className="entrada" value={formData.senha}
              onChange={(e) => handleChange('senha', e.target.value)}
              autoComplete="current-password" disabled={loading}
              aria-invalid={!!errors.senha} aria-describedby={errors.senha ? 'senha-erro' : undefined} />
            {errors.senha && <p id="senha-erro" className="erro-campo">{errors.senha}</p>}
          </div>
          <button type="submit" className="btn btn-escuro btn-bloco" disabled={loading}>
            {loading ? <><span className="giro p" aria-hidden="true" />Entrando…</> : 'Entrar'}
          </button>
        </form>
      </main>
    </div>
  );
}

export default AdminLogin;
