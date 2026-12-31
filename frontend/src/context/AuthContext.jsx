import { useEffect, useMemo, useState } from 'react';
import { isDemoMode, services } from '../services';
import { AuthContext } from './authContextValue';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    services.auth.me().then((result) => { if (active) setUser(result.user); }).catch(() => { if (active) setUser(null); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const value = useMemo(() => ({
    user, loading, isDemoMode,
    login: async (payload) => {
      const { accountType, ...credentials } = payload;
      const result = isDemoMode ? await services.auth.login(payload) : await (accountType === 'student' ? services.auth.loginStudent(credentials) : services.auth.loginStaff(credentials));
      setUser(result.user);
      return result;
    },
    register: async (payload) => { const result = await services.auth.register(payload); setUser(result.user); return result; },
    logout: async () => { await services.auth.logout(); setUser(null); },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

