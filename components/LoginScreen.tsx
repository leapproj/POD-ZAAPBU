import React, { useState } from 'react';
import { GoogleButton } from './GoogleButton';

interface LoginScreenProps {
  onLogin: (method: 'GOOGLE' | 'MOBILE', data?: string) => void;
  onCashierLogin: () => void;
  isLoading: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, onCashierLogin, isLoading }) => {
  const [mode, setMode] = useState<'SELECT' | 'MOBILE_INPUT' | 'CASHIER_LOGIN'>('SELECT');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');

  const handleMobileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.length < 9) return;
    onLogin('MOBILE', phoneNumber);
  };

  const handleCashierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple mock password check
    if (password === '1234' || password === 'admin') {
      onCashierLogin();
    } else {
      alert("Invalid Access Key");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Hero Section */}
      <div className="flex-1 bg-indigo-600 flex flex-col items-center justify-center p-8 text-center rounded-b-[3rem] shadow-xl z-10 relative">
        <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6 shadow-inner">
           <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
           </svg>
        </div>
        <h1 className="text-4xl font-bold text-white tracking-tight mb-2">ZaapBu</h1>
        <p className="text-indigo-100 text-lg">Next Gen Cashless Payment</p>

        {/* Cashier Shortcut (Top Right) */}
        <button 
          onClick={() => setMode('CASHIER_LOGIN')}
          className="absolute top-6 right-6 text-indigo-200 hover:text-white text-sm font-medium flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          Staff
        </button>
      </div>

      {/* Auth Content */}
      <div className="flex-1 flex flex-col items-center justify-start pt-12 px-6 pb-6">
        
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4"></div>
            <span className="text-gray-500 font-medium">Setting up your wallet...</span>
          </div>
        ) : mode === 'SELECT' ? (
          <div className="w-full max-w-sm space-y-4 animate-fade-in">
            <h2 className="text-xl font-semibold text-gray-800 text-center mb-6">How would you like to start?</h2>
            
            <GoogleButton onClick={() => onLogin('GOOGLE')} />
            
            <button 
              onClick={() => setMode('MOBILE_INPUT')}
              className="w-full flex items-center justify-center px-4 py-3 bg-gray-900 text-white border border-transparent rounded-lg shadow-sm hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 transition-all font-medium"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              Sign up with Mobile Number
            </button>
            
            <p className="text-xs text-center text-gray-400 mt-6">
              By continuing you agree to our Terms & Conditions.
            </p>
          </div>
        ) : mode === 'MOBILE_INPUT' ? (
          <div className="w-full max-w-sm animate-fade-in">
             <button 
              onClick={() => setMode('SELECT')}
              className="text-gray-500 hover:text-gray-800 flex items-center mb-6 text-sm font-medium"
             >
               <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
               Back
             </button>
             
             <h2 className="text-2xl font-bold text-gray-900 mb-2">What's your number?</h2>
             <p className="text-gray-500 text-sm mb-6">We'll text you a code to verify your phone.</p>
             
             <form onSubmit={handleMobileSubmit} className="space-y-6">
                <div>
                  <label htmlFor="phone" className="sr-only">Mobile Number</label>
                  <input
                    type="tel"
                    id="phone"
                    placeholder="+1 (555) 000-0000"
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-lg"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={phoneNumber.length < 5}
                  className="w-full bg-indigo-600 text-white py-3 rounded-lg font-bold shadow-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Send Code
                </button>
             </form>
          </div>
        ) : (
          /* CASHIER LOGIN MODE */
          <div className="w-full max-w-sm animate-fade-in">
             <button 
              onClick={() => setMode('SELECT')}
              className="text-gray-500 hover:text-gray-800 flex items-center mb-6 text-sm font-medium"
             >
               <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
               Back
             </button>
             
             <h2 className="text-2xl font-bold text-gray-900 mb-2">Staff Access</h2>
             <p className="text-gray-500 text-sm mb-6">Enter your access key to open the POS.</p>
             
             <form onSubmit={handleCashierSubmit} className="space-y-6">
                <div>
                  <label htmlFor="pass" className="sr-only">Access Key</label>
                  <input
                    type="password"
                    id="pass"
                    placeholder="Enter key (e.g. 1234)"
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 text-lg"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-900 text-white py-3 rounded-lg font-bold shadow-md hover:bg-indigo-800 transition-colors"
                >
                  Open Dashboard
                </button>
             </form>
          </div>
        )}
      </div>
    </div>
  );
};