import { createContext, useContext, useEffect, useState, useCallback } from 'react';

// Base da API: mesma origem por padrão (proxy do Vite em dev / mesmo host em prod).
// Defina VITE_API_URL (ou VITE_SOCKET_URL) se o backend estiver em outro host.
const API_BASE = import.meta.env.VITE_API_URL || import.meta.env.VITE_SOCKET_URL || '';
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const TOKEN_KEY = 'nexti_auth_token';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  // Restaura a sessão a partir do token salvo (equivalente ao onAuthStateChanged).
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ user }) => setUser(user))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // Recebe a credencial do Google (ID token) e troca por uma sessão nossa.
  const handleGoogleCredential = useCallback(async (response) => {
    setError('');
    try {
      const resp = await fetch(`${API_BASE}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(data.error || 'Não foi possível entrar.');
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
    } catch {
      setError('Não foi possível conectar ao servidor. Tente novamente.');
    }
  }, []);

  /**
   * Inicializa o Google Identity Services e renderiza o botão oficial
   * dentro do elemento informado. Aguarda o script do Google carregar.
   * Retorna uma função de cleanup.
   */
  const renderGoogleButton = useCallback((element) => {
    if (!element) return undefined;
    if (!GOOGLE_CLIENT_ID) {
      setError('VITE_GOOGLE_CLIENT_ID não configurado.');
      return undefined;
    }

    let cancelled = false;
    function tryInit() {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      if (!gsi) {
        setTimeout(tryInit, 120);
        return;
      }
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
      });
      gsi.renderButton(element, {
        theme: 'outline',
        size: 'large',
        width: 320,
        text: 'signin_with',
        shape: 'pill',
      });
    }
    tryInit();

    return () => { cancelled = true; };
  }, [handleGoogleCredential]);

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    window.google?.accounts?.id?.disableAutoSelect?.();
  }, []);

  const displayName = user?.displayName || 'Usuário';

  return (
    <AuthContext.Provider
      value={{ user, loading, error, setError, renderGoogleButton, signOut, displayName }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
