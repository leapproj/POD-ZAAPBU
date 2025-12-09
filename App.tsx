import React, { useState } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { Dashboard } from './components/Dashboard';
import { CashierPOS } from './components/CashierPOS';
import { signInWithGoogle, signInWithMobile } from './services/authService';
import { AuthState } from './types';

const App: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>({
    isAuthenticated: false,
    isLoading: false,
    user: null,
    error: null
  });

  const [isCashier, setIsCashier] = useState(false);
  const [view, setView] = useState<'DASHBOARD' | 'POS'>('DASHBOARD');

  const handleLogin = async (method: 'GOOGLE' | 'MOBILE', data?: string) => {
    setAuth(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      let userData;
      if (method === 'GOOGLE') {
        userData = await signInWithGoogle();
      } else {
        if (!data) throw new Error("Phone number required");
        userData = await signInWithMobile(data);
      }
      
      setAuth({
        isAuthenticated: true,
        isLoading: false,
        user: userData,
        error: null
      });
      setView('DASHBOARD');
    } catch (error) {
      console.error("Login failed", error);
      setAuth(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: "Failed to sign in. Please try again." 
      }));
    }
  };

  const handleLogout = () => {
    setAuth({
      isAuthenticated: false,
      isLoading: false,
      user: null,
      error: null
    });
    setView('DASHBOARD');
  };

  // Dedicated Cashier Login Flow
  const handleCashierLogin = () => {
    setIsCashier(true);
  };

  const handleCashierExit = () => {
    setIsCashier(false);
  };

  // Render Cashier View (Higher Priority than customer auth)
  if (isCashier) {
    return <CashierPOS onExit={handleCashierExit} />;
  }

  // Render Customer Views
  if (auth.isAuthenticated && auth.user) {
    // This allows a customer to also switch to POS if needed (legacy feature), 
    // but the main POS entry is now via the new LoginScreen button.
    if (view === 'POS') {
      return <CashierPOS onExit={() => setView('DASHBOARD')} />;
    }
    return (
      <Dashboard 
        user={auth.user} 
        onLogout={handleLogout} 
        onOpenPOS={() => setView('POS')}
      />
    );
  }

  return (
    <LoginScreen 
      onLogin={handleLogin} 
      onCashierLogin={handleCashierLogin}
      isLoading={auth.isLoading} 
    />
  );
};

export default App;