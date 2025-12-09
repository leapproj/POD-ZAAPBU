import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UserData, Transaction } from '../types';
import { lookupUser } from '../services/mockApi';

interface DashboardProps {
  user: UserData;
  onLogout: () => void;
  onOpenPOS: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user: initialUser, onLogout, onOpenPOS }) => {
  const [user, setUser] = useState<UserData>(initialUser);
  const [loading, setLoading] = useState(false);
  
  // Notification State
  const [notifications, setNotifications] = useState<Transaction[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState<Transaction | null>(null);

  // Track the last known transaction ID to detect new ones
  const lastTxnIdRef = useRef<string | null>(initialUser.transactions?.[0]?.id || null);

  // Refresh user data function
  const refreshData = useCallback(async (isAuto = false) => {
      if (!isAuto) setLoading(true);
      try {
        const freshData = await lookupUser(initialUser.qr_token);
        
        // Check for new transactions
        if (freshData.transactions && freshData.transactions.length > 0) {
            const latestTxn = freshData.transactions[0];
            if (latestTxn.id !== lastTxnIdRef.current) {
                // Found new transaction(s)
                const newTxns = freshData.transactions.filter(t => 
                    !lastTxnIdRef.current || (t.id > lastTxnIdRef.current!) // Simple string comparison for mock IDs usually works if timestamp based
                );
                
                // For this mock, we just check if the top one is different
                if (latestTxn.id !== lastTxnIdRef.current) {
                    setNotifications(prev => [latestTxn, ...prev]);
                    setUnreadCount(prev => prev + 1);
                    lastTxnIdRef.current = latestTxn.id;
                    
                    // Optional: Vibration for mobile
                    if (navigator.vibrate) navigator.vibrate(200);
                }
            }
        }
        
        setUser(freshData);
      } catch (e) {
        console.error("Failed to refresh dashboard data", e);
      } finally {
        if (!isAuto) setLoading(false);
      }
  }, [initialUser.qr_token]);

  // Polling for real-time updates (Simulating Push Notifications)
  useEffect(() => {
    refreshData(); // Initial load
    const interval = setInterval(() => {
        refreshData(true);
    }, 3000); // Poll every 3 seconds
    return () => clearInterval(interval);
  }, [refreshData]);

  // Generate QR code URL
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(user.qr_token)}&color=4338ca`;

  // --- ACTIONS ---
  const handleOpenNotification = (txn: Transaction) => {
    setViewingReceipt(txn);
    setUnreadCount(prev => Math.max(0, prev - 1));
    setShowNotifDropdown(false);
    // Mark as read logic would go here
  };

  const saveReceiptToAlbum = (txn: Transaction) => {
    // Generate image from canvas
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if(!ctx) return;

    // Background
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0,0, 400, 600);
    
    // Header pattern
    ctx.fillStyle = '#4338ca';
    ctx.fillRect(0,0, 400, 120);
    
    // Logo Text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ZaapBu POS', 200, 70);
    ctx.font = '14px sans-serif';
    ctx.fillText('Official E-Receipt', 200, 95);
    
    // Card Body
    ctx.shadowColor = "rgba(0,0,0,0.1)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(40, 100, 320, 460);
    ctx.shadowBlur = 0;

    // Amount
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`₱${Math.abs(txn.amount).toFixed(2)}`, 200, 180);
    
    ctx.fillStyle = txn.type === 'PAYMENT' ? '#ef4444' : '#10b981';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(txn.type === 'PAYMENT' ? 'PAYMENT SUCCESS' : 'TOP UP SUCCESS', 200, 210);

    // Details
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Transaction ID:', 60, 260);
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'right';
    ctx.fillText(txn.id, 340, 260);

    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'left';
    ctx.fillText('Date:', 60, 290);
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'right';
    ctx.fillText(new Date(txn.date).toLocaleDateString(), 340, 290);

    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'left';
    ctx.fillText('Time:', 60, 320);
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'right';
    ctx.fillText(new Date(txn.date).toLocaleTimeString(), 340, 320);

    // Line
    ctx.strokeStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(60, 350);
    ctx.lineTo(340, 350);
    ctx.stroke();

    // Items
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'left';
    ctx.fillText('Description:', 60, 380);
    
    ctx.fillStyle = '#374151';
    ctx.font = '14px sans-serif';
    const items = txn.description.split(', ');
    let y = 410;
    items.slice(0, 5).forEach(item => {
        ctx.fillText(`• ${item}`, 60, y);
        y += 25;
    });

    // Footer
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'italic 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Thank you for using ZaapBu', 200, 530);

    // Download
    const link = document.createElement('a');
    link.download = `ZaapBu_Receipt_${txn.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    
    alert("Receipt saved to Photos/Downloads");
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-8 relative">
      
      {/* --- NOTIFICATION MODAL (Receipt View) --- */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
           <div className="bg-white w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl transform transition-all scale-100">
              <div className="bg-indigo-600 p-6 text-center text-white relative overflow-hidden">
                 <div className="absolute top-0 left-0 w-full h-full bg-indigo-500 opacity-20 transform -skew-y-6 origin-top-left"></div>
                 <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                 </div>
                 <h2 className="text-xl font-bold relative z-10">Payment Successful!</h2>
                 <p className="text-indigo-100 text-sm relative z-10">{new Date(viewingReceipt.date).toLocaleString()}</p>
              </div>
              
              <div className="p-6 space-y-4">
                 <div className="text-center">
                    <p className="text-gray-500 text-xs uppercase tracking-wider">Total Amount</p>
                    <h1 className="text-4xl font-bold text-gray-900">₱{Math.abs(viewingReceipt.amount).toFixed(2)}</h1>
                 </div>
                 
                 <div className="border-t border-b border-gray-100 py-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Transaction ID</span>
                        <span className="font-mono text-gray-800">{viewingReceipt.id}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Type</span>
                        <span className="font-bold text-gray-800">{viewingReceipt.type}</span>
                    </div>
                    <div className="mt-2 pt-2 border-t border-dashed border-gray-200">
                        <p className="text-xs text-gray-400 mb-1">Description</p>
                        <p className="text-sm text-gray-700 leading-relaxed">{viewingReceipt.description}</p>
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-3 pt-2">
                    <button 
                        onClick={() => setViewingReceipt(null)}
                        className="py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-sm"
                    >
                        Close
                    </button>
                    <button 
                        onClick={() => saveReceiptToAlbum(viewingReceipt)}
                        className="py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-200"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Save to Album
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Top Nav */}
      <div className="bg-white shadow-sm px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center space-x-2">
           <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">Z</div>
           <span className="font-semibold text-gray-800">ZaapBu</span>
        </div>
        
        <div className="flex items-center space-x-4">
            {/* Notification Bell */}
            <div className="relative">
                <button 
                    onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                    className="relative p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                    {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 h-3 w-3 bg-red-500 rounded-full border border-white"></span>
                    )}
                </button>
                
                {/* Dropdown */}
                {showNotifDropdown && (
                    <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-20 animate-fade-in-up">
                        <div className="p-3 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide">Notifications</h4>
                            {unreadCount > 0 && <span className="bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded font-bold">{unreadCount} New</span>}
                        </div>
                        <div className="max-h-64 overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="p-4 text-center text-gray-400 text-sm">No new notifications</div>
                            ) : (
                                notifications.map(n => (
                                    <button 
                                        key={n.id}
                                        onClick={() => handleOpenNotification(n)}
                                        className="w-full text-left p-3 border-b border-gray-50 hover:bg-indigo-50 transition-colors flex items-start gap-3"
                                    >
                                        <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${n.type === 'PAYMENT' ? 'bg-indigo-500' : 'bg-green-500'}`}></div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-800">{n.type === 'PAYMENT' ? 'Payment Successful' : 'Wallet Top Up'}</p>
                                            <p className="text-xs text-gray-500 truncate w-48">{n.description}</p>
                                            <p className="text-[10px] text-gray-400 mt-1">{new Date(n.date).toLocaleTimeString()}</p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            <button onClick={onLogout} className="text-gray-500 hover:text-red-500">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-6">
        
        {/* Balance Card */}
        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden transform transition-all hover:scale-[1.02]">
           {/* Decorative background circle */}
           <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
           
           <div className="flex justify-between items-start relative z-10">
             <div>
               <p className="text-indigo-200 text-xs font-semibold uppercase tracking-wider">Current Balance</p>
               <h1 className="text-4xl font-bold mt-1 tracking-tight">
                 ₱{user.initial_balance.toFixed(2)}
               </h1>
             </div>
             <div className="h-10 w-10 bg-white/20 rounded-full flex items-center justify-center font-bold backdrop-blur-md border border-white/10">
               {user.full_name.charAt(0)}
             </div>
           </div>
           
           <div className="mt-6 p-3 bg-white/10 rounded-xl border border-white/10 text-xs text-indigo-100 flex items-start space-x-2">
             <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
             <span>To top up your wallet, please visit the cashier and show your QR code below.</span>
           </div>
        </div>

        {/* QR Code Section */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col items-center text-center">
           <h3 className="text-lg font-bold text-gray-800 mb-1">My Payment QR</h3>
           <p className="text-xs text-gray-400 mb-6">Scan to Pay or Top Up</p>
           
           <div className="p-4 bg-white border-2 border-dashed border-indigo-100 rounded-xl mb-4 relative group hover:border-indigo-300 transition-colors cursor-pointer">
             {/* Decorative corners */}
             <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-indigo-500 rounded-tl-lg -mt-1 -ml-1"></div>
             <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-indigo-500 rounded-tr-lg -mt-1 -mr-1"></div>
             <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-indigo-500 rounded-bl-lg -mb-1 -ml-1"></div>
             <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-indigo-500 rounded-br-lg -mb-1 -mr-1"></div>
             
             <img 
               src={qrCodeUrl} 
               alt="User QR Token" 
               className="w-48 h-48 object-contain"
             />
           </div>
           <p className="font-mono text-[10px] text-gray-300 break-all w-full">{user.qr_token}</p>
        </div>

        {/* Recent Transactions */}
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
             <h3 className="text-lg font-bold text-gray-800">Recent Transactions</h3>
             <button onClick={() => refreshData()} disabled={loading} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium flex items-center gap-1">
               {loading ? (
                   <>
                     <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                     Refreshing...
                   </>
               ) : (
                   <>
                     <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                     Refresh
                   </>
               )}
             </button>
          </div>
          
          {!user.transactions || user.transactions.length === 0 ? (
             <div className="bg-white p-6 rounded-xl shadow-sm text-center text-gray-400 text-sm">
                No transactions yet.
             </div>
          ) : (
            user.transactions.slice(0, 5).map((txn) => (
              <div 
                key={txn.id} 
                onClick={() => handleOpenNotification(txn)}
                className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center cursor-pointer hover:bg-gray-50 active:scale-95 transition-all"
              >
                 <div className="flex items-center space-x-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${txn.type === 'TOPUP' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {txn.type === 'TOPUP' ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                      )}
                    </div>
                    <div className="overflow-hidden">
                       <p className="font-bold text-gray-800 text-sm truncate">{txn.description}</p>
                       <p className="text-xs text-gray-400">{new Date(txn.date).toLocaleDateString()} &bull; {new Date(txn.date).toLocaleTimeString()}</p>
                    </div>
                 </div>
                 <div className="text-right">
                    <span className={`font-mono font-bold text-sm block ${txn.amount > 0 ? 'text-green-600' : 'text-gray-900'}`}>
                    {txn.amount > 0 ? '+' : ''}₱{Math.abs(txn.amount).toFixed(2)}
                    </span>
                    <span className="text-[10px] text-indigo-500">View Receipt</span>
                 </div>
              </div>
            ))
          )}
        </div>

        {/* Staff Access */}
        <div className="pt-4 flex justify-center pb-8">
          <button 
            onClick={onOpenPOS}
            className="text-xs text-gray-400 hover:text-indigo-600 flex items-center space-x-1 transition-colors"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            <span>Switch to Staff POS Mode</span>
          </button>
        </div>

      </div>
    </div>
  );
};