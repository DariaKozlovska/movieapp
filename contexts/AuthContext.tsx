import { auth } from '@/config/firebase';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';

type AuthContextType = {
user: User | null;
loading: boolean;
logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
user: null,
loading: true,
logout: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
const [user, setUser] = useState<User | null>(null);
const [loading, setLoading] = useState(true);

useEffect(() => {
console.log('[AuthContext] Firebase listener starting');
console.log('[AuthContext] Auth instance:', !!auth);

const unsubscribe = onAuthStateChanged(
  auth,
  (firebaseUser) => {
    console.log('[AuthContext] Auth state received:', {
      hasUser: !!firebaseUser,
      uid: firebaseUser?.uid ?? null,
    });
    setUser(firebaseUser);
    setLoading(false);
  },
  (error) => {
    console.error('[AuthContext] Auth listener error:', error);
    setLoading(false);
  }
);
return unsubscribe;

}, []);

const logout = async () => {
await signOut(auth);
};

return (
<AuthContext.Provider value={{ user, loading, logout }}>
{children}
</AuthContext.Provider>
);
};

export const useAuth = () => useContext(AuthContext);