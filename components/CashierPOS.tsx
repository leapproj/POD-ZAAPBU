import React, { useState, useMemo } from 'react';
import { MENU_ITEMS, calculateTransaction } from '../services/menuService';
import { lookupUser, processCheckout, topUpWallet } from '../services/mockApi';
import { CartItem, UserData, MenuItem } from '../types';
import { POSScanner } from './POSScanner';

interface CashierPOSProps {
  onExit: () => void;
}

type ViewState = 'POS' | 'CHECKOUT' | 'RECEIPT' | 'REFILL';

export const CashierPOS: React.FC<CashierPOSProps> = ({ onExit }) => {
  const [viewState, setViewState] = useState<ViewState>('POS');
  const [customer, setCustomer] = useState<UserData | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Local Cashier History State (Session based)
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  
  // Refill / Top Up State
  const [pendingAction, setPendingAction] = useState<'NONE' | 'REFILL' | 'CHECKOUT'>('NONE');
  
  // Last transaction data for receipt
  const [lastOrder, setLastOrder] = useState<{
    cart: CartItem[];
    totals: any;
    orderId: string;
    timestamp: Date;
    remainingBalance: number;
  } | null>(null);

  const totals = useMemo(() => calculateTransaction(cart), [cart]);

  // --- CART ACTIONS ---
  const handleAddToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const handleRemoveFromCart = (itemId: string) => {
    setCart(prev => prev.filter(i => i.id !== itemId));
  };

  const handleUpdateQuantity = (itemId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === itemId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }));
  };

  const handleClearOrder = () => {
    if (cart.length === 0) return;
    if (window.confirm("Clear current order?")) {
      setCart([]);
      setCustomer(null);
      setViewState('POS');
    }
  };

  // --- API ACTIONS ---
  const handleScanSuccess = async (token: string) => {
    setIsScanning(false);
    setIsProcessing(true);
    try {
      const user = await lookupUser(token);
      setCustomer(user);
      
      // Auto-open refill screen if that was the intent
      if (pendingAction === 'REFILL') {
        setViewState('REFILL');
      } 
      // If CHECKOUT, we simply stay in the current view (CHECKOUT) with the user populated
      
      setPendingAction('NONE');
    } catch (e) {
      alert("Invalid QR Code or User Not Found");
      setPendingAction('NONE');
    } finally {
      setIsProcessing(false);
    }
  };

  const initiateRefill = () => {
    if (customer) {
        setViewState('REFILL');
    } else {
        setPendingAction('REFILL');
        setIsScanning(true);
    }
  };

  const initiateCheckout = () => {
    if (cart.length === 0) {
      alert("Cart is empty");
      return;
    }
    setViewState('CHECKOUT');
  };

  const confirmPayment = async () => {
    // If no customer is attached yet, trigger scan
    if (!customer) {
      setPendingAction('CHECKOUT');
      setIsScanning(true);
      return;
    }

    if (customer.initial_balance < totals.finalTotal) {
        alert(`Insufficient funds. Short by ₱${(totals.finalTotal - customer.initial_balance).toFixed(2)}`);
        return;
    }

    setIsProcessing(true);
    try {
      const result = await processCheckout(customer.qr_token, cart, totals.finalTotal);
      if (result.success) {
        const orderData = {
            cart: [...cart],
            totals: totals,
            orderId: `ORD-${Date.now().toString().slice(-6)}`,
            timestamp: new Date(),
            remainingBalance: result.new_balance,
            customerName: customer.full_name
        };
        
        // Save to component state
        setLastOrder(orderData);
        
        // Save to Local Cashier History
        setSalesHistory(prev => [orderData, ...prev]);
        
        // Clear active state and move to Receipt
        setCart([]);
        setCustomer(prev => prev ? ({...prev, initial_balance: result.new_balance}) : null);
        setViewState('RECEIPT');
      }
    } catch (error: any) {
      alert(`Payment Failed: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const startNewOrder = () => {
    setCustomer(null);
    setCart([]);
    setLastOrder(null);
    setViewState('POS');
  };

  // --- RENDER HELPERS ---
  const printReceipt = () => {
    window.print();
  };

  const downloadReceipt = () => {
    if (!lastOrder) return;
    
    // Formatted for a standard 32-40 column thermal printer or monospace text file
    const lines = [
        "           ZAAPBU POS           ",
        "        KUYAMIS FESTIVAL        ",
        "================================",
        `Order ID : ${lastOrder.orderId}`,
        `Date     : ${lastOrder.timestamp.toLocaleString()}`,
        `Customer : ${customer?.full_name || 'Guest'}`,
        "--------------------------------",
        "QTY   ITEM               TOTAL",
        "--------------------------------",
        ...lastOrder.cart.map(item => {
            const total = (item.price * item.quantity).toFixed(2);
            // Truncate name to fit 18 chars to ensure alignment
            const name = item.name.length > 18 ? item.name.substring(0, 15) + '...' : item.name;
            return `${String(item.quantity).padEnd(4)}  ${name.padEnd(19)} ${total.padStart(7)}`;
        }),
        "--------------------------------",
        `Subtotal :            ${lastOrder.totals.subtotal.toFixed(2).padStart(8)}`,
        `Discount :           -${lastOrder.totals.discountAmount.toFixed(2).padStart(8)}`,
        "--------------------------------",
        `TOTAL    :            ${lastOrder.totals.finalTotal.toFixed(2).padStart(8)}`,
        "================================",
        "  Thank you for dining with us! ",
        "      Visit us at ZaapBu        ",
    ];
    
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${lastOrder.orderId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const emailReceipt = () => {
    const email = customer?.email || prompt("Enter email address:");
    if(email) alert(`Receipt sent to ${email}`);
  };

  // --- SUB-COMPONENTS (INLINE) ---

  // 1. LEFT PANEL: MENU
  const MenuPanel = () => (
    <div className="flex-1 bg-gray-50 flex flex-col h-full overflow-hidden border-r border-gray-200">
      <div className="p-4 border-b border-gray-200 bg-white flex justify-between items-center shadow-sm z-10">
        <div className="flex items-center space-x-4">
            <div>
                <h2 className="font-bold text-gray-800 text-lg">ZaapBu Menu</h2>
                <span className="text-xs text-gray-400">{MENU_ITEMS.length} Items</span>
            </div>
            {/* History Button */}
            <button 
                onClick={() => setShowHistoryModal(true)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-600 p-2 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                History
            </button>
        </div>
        
        <button 
          onClick={initiateRefill}
          className="bg-green-100 text-green-700 hover:bg-green-200 px-4 py-2 rounded-lg font-bold text-sm flex items-center transition-colors shadow-sm"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
          Quick Refill
        </button>
      </div>
      <div className="p-4 overflow-y-auto grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-24">
        {MENU_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => handleAddToCart(item)}
            className="flex flex-col text-left p-4 bg-white rounded-xl shadow-sm border border-gray-100 hover:border-indigo-400 hover:shadow-md transition-all active:scale-95 group h-full relative"
          >
            {item.discountPercentage > 0 && (
              <span className="absolute top-3 right-3 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm z-10 animate-pulse">
                -{item.discountPercentage}%
              </span>
            )}
            <div className="flex justify-between items-start w-full mb-2">
              <div className={`shrink-0 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                 item.category === 'Rice Cup' ? 'bg-orange-100 text-orange-600' :
                 item.category === 'Rice Bowl' ? 'bg-red-100 text-red-600' :
                 item.category === 'Platter' ? 'bg-purple-100 text-purple-600' :
                 'bg-blue-100 text-blue-600'
              }`}>
                {item.category}
              </div>
               <span className="text-sm font-bold text-gray-900">₱{item.price}</span>
            </div>
            <h3 className="font-semibold text-gray-800 text-sm leading-tight group-hover:text-indigo-600 mb-1 pr-6">{item.name}</h3>
            {item.description && (
                <p className="text-[10px] text-gray-400 line-clamp-2 leading-tight">{item.description}</p>
            )}
          </button>
        ))}
      </div>
    </div>
  );

  // 2. RIGHT PANEL: CART & CHECKOUT BUTTON
  const CartPanel = () => (
    <div className="w-full md:w-[400px] bg-white flex flex-col h-full shadow-xl z-10">
      {/* Header: User Info */}
      <div className="bg-indigo-900 text-white p-5 flex flex-col justify-between shrink-0 relative">
        <div className="flex justify-between items-start mb-4">
            <div>
                <h2 className="text-xl font-bold">{customer ? customer.full_name : 'Guest Customer'}</h2>
                <p className="text-xs text-indigo-300">{customer ? customer.email : 'No user scanned'}</p>
            </div>
            <button onClick={onExit} className="text-indigo-300 hover:text-white flex items-center gap-1 text-xs border border-indigo-700 px-2 py-1 rounded">
                Exit
            </button>
        </div>
        
        <div className="flex space-x-2">
            {!customer ? (
                <button 
                  onClick={() => setIsScanning(true)}
                  className="flex-1 bg-white text-indigo-900 py-2 rounded-lg text-sm font-bold flex items-center justify-center space-x-2 hover:bg-indigo-50"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 17h.01M9 17h.01M9 11h.01M9 17h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span>Scan User</span>
                </button>
            ) : (
                <>
                 <div className="flex-1 bg-indigo-800 rounded-lg p-2 px-3">
                    <span className="text-[10px] uppercase text-indigo-300 block">Balance</span>
                    <span className="text-lg font-mono font-bold">₱{customer.initial_balance.toFixed(2)}</span>
                 </div>
                 <button 
                  onClick={initiateRefill}
                  className="px-4 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-bold transition-colors"
                 >
                    + Refill
                 </button>
                </>
            )}
        </div>
      </div>

      {/* Body: Order Items */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
         {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-300 space-y-2">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                <span className="text-sm">Cart is empty</span>
            </div>
         ) : (
             cart.map((item, idx) => (
                 <div key={`${item.id}-${idx}`} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                     <div className="flex-1 pr-2">
                         <h4 className="text-sm font-semibold text-gray-800 line-clamp-1">{item.name}</h4>
                         <p className="text-xs text-indigo-500 font-medium">₱{item.price.toFixed(2)}</p>
                     </div>
                     <div className="flex items-center space-x-3 bg-white px-2 py-1 rounded border border-gray-200">
                         <button onClick={() => handleUpdateQuantity(item.id, -1)} className="text-gray-400 hover:text-red-500 w-5 h-5 flex items-center justify-center">-</button>
                         <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                         <button onClick={() => handleUpdateQuantity(item.id, 1)} className="text-gray-400 hover:text-green-500 w-5 h-5 flex items-center justify-center">+</button>
                     </div>
                     <button onClick={() => handleRemoveFromCart(item.id)} className="ml-3 text-red-300 hover:text-red-500">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                     </button>
                 </div>
             ))
         )}
      </div>

      {/* Footer: Summary & Action */}
      <div className="border-t border-gray-200 p-5 bg-gray-50 shrink-0">
          <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm text-gray-500">
                  <span>Subtotal</span>
                  <span>₱{totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-green-600">
                  <span>Discount</span>
                  <span>-₱{totals.discountAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-end pt-2 border-t border-gray-200">
                  <span className="text-base font-bold text-gray-800">Total</span>
                  <span className="text-2xl font-bold text-indigo-700">₱{totals.finalTotal.toFixed(2)}</span>
              </div>
          </div>
          
          <div className="grid grid-cols-4 gap-2">
            <button onClick={handleClearOrder} className="col-span-1 bg-white border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-100 font-medium text-sm">
                Clear
            </button>
            <button 
                onClick={initiateCheckout}
                disabled={cart.length === 0}
                className="col-span-3 bg-indigo-600 text-white rounded-lg py-3 font-bold shadow-lg hover:bg-indigo-700 disabled:opacity-50 disabled:shadow-none transition-all active:translate-y-0.5"
            >
                Checkout
            </button>
          </div>
      </div>
    </div>
  );

  // 3. REFILL SCREEN (Full View)
  const RefillScreen = () => {
    const [amount, setAmount] = useState('');
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const val = parseFloat(amount);
        if(!val || val <= 0) return;
        
        setIsProcessing(true);
        try {
            // using existing customer.qr_token because the screen only opens if customer exists
            const result = await topUpWallet(customer!.qr_token, val);
            if(result.success) {
                setCustomer(prev => prev ? ({...prev, initial_balance: result.new_balance}) : null);
                alert(`Successfully added ₱${val.toFixed(2)}`);
                setViewState('POS');
            }
        } catch(err: any) {
            alert(err.message);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-8 animate-fade-in-up">
                <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                    <h3 className="text-2xl font-bold text-gray-800">Wallet Refill</h3>
                    <button onClick={() => setViewState('POS')} className="text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full">
                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="flex items-center space-x-4 mb-8 bg-indigo-50 p-6 rounded-xl border border-indigo-100">
                    <div className="w-16 h-16 bg-indigo-200 rounded-full flex items-center justify-center text-indigo-700 text-2xl font-bold">
                        {customer?.full_name.charAt(0)}
                    </div>
                    <div className="flex-1">
                        <p className="text-xs text-indigo-500 uppercase font-bold tracking-wide mb-1">Customer Account</p>
                        <p className="text-xl font-bold text-gray-900 truncate">{customer?.full_name}</p>
                        <p className="text-sm text-gray-500">{customer?.email}</p>
                    </div>
                    <div className="text-right">
                        <span className="text-xs text-gray-500 block">Current Balance</span>
                        <span className="text-2xl font-mono font-bold text-indigo-700">₱{customer?.initial_balance.toFixed(2)}</span>
                    </div>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="mb-8">
                        <label className="block text-sm font-bold text-gray-500 uppercase mb-3">Amount to Refill</label>
                        <div className="relative">
                            <span className="absolute left-6 top-4 text-gray-400 font-bold text-2xl">₱</span>
                            <input 
                                type="number" 
                                min="1" 
                                step="0.01"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                className="w-full pl-12 pr-6 py-5 rounded-xl border-2 border-gray-200 focus:ring-4 focus:ring-green-100 focus:border-green-500 text-3xl font-bold text-gray-800 transition-all placeholder-gray-300"
                                placeholder="0.00"
                                autoFocus
                            />
                        </div>
                        {amount && parseFloat(amount) > 0 && (
                            <p className="mt-2 text-right text-sm text-green-600 font-medium">
                                New Balance: ₱{(customer ? customer.initial_balance + parseFloat(amount) : 0).toFixed(2)}
                            </p>
                        )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <button 
                            type="button"
                            onClick={() => setViewState('POS')}
                            className="w-full py-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            disabled={!amount || isProcessing}
                            className="w-full py-4 bg-green-600 text-white font-bold rounded-xl shadow-lg hover:bg-green-700 disabled:opacity-50 disabled:shadow-none transition-all active:scale-[0.98] flex items-center justify-center"
                        >
                            {isProcessing ? (
                                <>
                                 <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                 Processing...
                                </>
                            ) : 'Confirm Refill'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
  };

  // 4. CHECKOUT OVERLAY SCREEN
  const CheckoutScreen = () => (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h2 className="text-2xl font-bold text-gray-800">Checkout</h2>
                <button onClick={() => setViewState('POS')} className="text-gray-400 hover:text-gray-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
                {/* Breakdown */}
                <div className="space-y-6">
                    <div>
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Order Breakdown</h3>
                        <table className="w-full text-sm text-left">
                            <thead className="text-gray-400 font-medium border-b border-gray-100">
                                <tr>
                                    <th className="py-2">Item</th>
                                    <th className="py-2 text-center">Qty</th>
                                    <th className="py-2 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {cart.map((item, i) => (
                                    <tr key={i}>
                                        <td className="py-3 text-gray-800 font-medium">{item.name}</td>
                                        <td className="py-3 text-center text-gray-500">x{item.quantity}</td>
                                        <td className="py-3 text-right text-gray-800">₱{(item.price * item.quantity).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals Box */}
                    <div className="bg-indigo-50 rounded-xl p-6 border border-indigo-100">
                         <div className="flex justify-between mb-2 text-gray-600">
                            <span>Subtotal</span>
                            <span>₱{totals.subtotal.toFixed(2)}</span>
                         </div>
                         <div className="flex justify-between mb-4 text-green-600">
                            <span>Total Discount</span>
                            <span>-₱{totals.discountAmount.toFixed(2)}</span>
                         </div>
                         <div className="flex justify-between items-center pt-4 border-t border-indigo-200">
                            <span className="text-lg font-bold text-indigo-900">Amount Due</span>
                            <span className="text-3xl font-bold text-indigo-700">₱{totals.finalTotal.toFixed(2)}</span>
                         </div>
                    </div>

                    {/* Payment Method */}
                    <div>
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Payment Method</h3>
                        {customer ? (
                            <div className={`flex items-center justify-between p-4 rounded-xl border ${customer.initial_balance >= totals.finalTotal ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                                <div className="flex items-center space-x-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${customer.initial_balance >= totals.finalTotal ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                                    </div>
                                    <div>
                                        <p className="font-bold text-gray-800">ZaapBu Wallet</p>
                                        <p className="text-xs text-gray-500">{customer.full_name}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-gray-500">Available Balance</p>
                                    <p className={`font-mono font-bold text-lg ${customer.initial_balance >= totals.finalTotal ? 'text-green-700' : 'text-red-600'}`}>₱{customer.initial_balance.toFixed(2)}</p>
                                </div>
                            </div>
                        ) : (
                             <button 
                                onClick={() => setIsScanning(true)}
                                className="w-full py-4 border-2 border-dashed border-indigo-300 rounded-xl flex flex-col items-center justify-center text-indigo-500 hover:bg-indigo-50 hover:border-indigo-400 transition-all group"
                             >
                                <svg className="w-8 h-8 mb-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 17h.01M9 17h.01M9 11h.01M9 17h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                <span className="font-bold">Scan Customer to Pay</span>
                             </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="p-6 border-t border-gray-100 bg-gray-50 flex space-x-4">
                <button onClick={() => setViewState('POS')} className="flex-1 py-3 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl shadow-sm hover:bg-gray-100">
                    Back to Order
                </button>
                <button 
                    onClick={confirmPayment}
                    disabled={isProcessing || (customer ? customer.initial_balance < totals.finalTotal : false)}
                    className="flex-[2] py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 disabled:opacity-50 disabled:shadow-none transition-all active:scale-[0.98]"
                >
                    {isProcessing ? 'Processing...' : 'Confirm Payment'}
                </button>
            </div>
        </div>
    </div>
  );

  // 5. RECEIPT SCREEN
  const ReceiptScreen = () => {
    if (!lastOrder) return null;
    return (
        <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Visual Paper Receipt */}
                <div className="p-8 bg-white text-center flex-1 overflow-y-auto receipt-font">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
                         <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-1">Payment Success</h2>
                    <p className="text-gray-400 text-sm mb-6">Thank you for dining with us!</p>
                    
                    <div className="border-t-2 border-dashed border-gray-200 py-4">
                        <h1 className="text-xl font-bold text-gray-800 uppercase tracking-widest mb-1">ZaapBu</h1>
                        <p className="text-xs text-gray-400">{lastOrder.timestamp.toLocaleString()}</p>
                        <p className="text-xs text-gray-400">Order #{lastOrder.orderId}</p>
                    </div>

                    <div className="py-4 border-b-2 border-dashed border-gray-200">
                        {lastOrder.cart.map((item, i) => (
                            <div key={i} className="flex justify-between text-sm mb-1 text-gray-600">
                                <span>{item.quantity}x {item.name}</span>
                                <span>₱{(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                        ))}
                    </div>

                    <div className="py-4 space-y-1">
                        <div className="flex justify-between text-sm text-gray-500">
                            <span>Subtotal</span>
                            <span>₱{lastOrder.totals.subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm text-gray-500">
                            <span>Discount</span>
                            <span>-₱{lastOrder.totals.discountAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold text-gray-900 mt-2">
                            <span>Total</span>
                            <span>₱{lastOrder.totals.finalTotal.toFixed(2)}</span>
                        </div>
                    </div>

                    <div className="bg-gray-50 p-3 rounded-lg mt-2 text-xs text-gray-500 space-y-1">
                        <div className="flex justify-between mb-1">
                            <span>Wallet Paid</span>
                            <span>₱{lastOrder.totals.finalTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-gray-700">
                            <span>Remaining Balance</span>
                            <span>₱{lastOrder.remainingBalance.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-center pt-2 text-indigo-500 font-medium">
                            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                            Sent to Customer Dashboard
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="bg-gray-50 p-4 border-t border-gray-200">
                    <div className="grid grid-cols-3 gap-2 mb-4">
                        <button onClick={printReceipt} className="flex flex-col items-center justify-center py-2 px-1 bg-white border border-gray-200 rounded hover:bg-gray-50 text-xs font-medium text-gray-600">
                            <svg className="w-5 h-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                            Print
                        </button>
                        <button onClick={emailReceipt} className="flex flex-col items-center justify-center py-2 px-1 bg-white border border-gray-200 rounded hover:bg-gray-50 text-xs font-medium text-gray-600">
                            <svg className="w-5 h-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                            Email
                        </button>
                        <button onClick={downloadReceipt} className="flex flex-col items-center justify-center py-2 px-1 bg-white border border-gray-200 rounded hover:bg-gray-50 text-xs font-medium text-gray-600">
                             <svg className="w-5 h-5 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            Save
                        </button>
                    </div>
                    <button 
                        onClick={startNewOrder}
                        className="w-full py-3 bg-indigo-600 text-white font-bold rounded-lg shadow hover:bg-indigo-700"
                    >
                        New Order
                    </button>
                </div>
            </div>
        </div>
    );
  };

  // 6. HISTORY MODAL (Sales History)
  const SalesHistoryModal = () => (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="text-lg font-bold text-gray-800">Session Sales History</h3>
                <button onClick={() => setShowHistoryModal(false)} className="text-gray-400 hover:text-gray-600">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
            
            <div className="overflow-y-auto flex-1 p-4 space-y-3">
                {salesHistory.length === 0 ? (
                    <div className="text-center text-gray-400 py-10">
                        No sales recorded in this session.
                    </div>
                ) : (
                    salesHistory.map((sale, idx) => (
                        <div key={idx} className="bg-white border border-gray-100 rounded-lg p-3 shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <span className="text-xs font-mono text-gray-500 bg-gray-100 px-1 rounded">{sale.orderId}</span>
                                    <p className="text-sm font-bold text-gray-800">{sale.customerName}</p>
                                </div>
                                <span className="text-green-600 font-bold">₱{sale.totals.finalTotal.toFixed(2)}</span>
                            </div>
                            <div className="text-xs text-gray-500">
                                {sale.cart.map((c: any) => `${c.quantity}x ${c.name}`).join(', ')}
                            </div>
                            <p className="text-[10px] text-gray-400 mt-2 text-right">
                                {sale.timestamp.toLocaleTimeString()}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </div>
    </div>
  );

  // --- MAIN RENDER ---
  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden font-sans relative">
      {/* 1. Left Panel: Menu Items (Flex Grow) */}
      <div className="flex-1 h-full">
        <MenuPanel />
      </div>

      {/* 2. Right Panel: Cart Sidebar (Fixed Width on Desktop) */}
      <div className="flex-none h-full border-l border-gray-200 relative">
        <CartPanel />
      </div>

      {/* 3. Overlays */}
      {viewState === 'CHECKOUT' && <CheckoutScreen />}
      {viewState === 'RECEIPT' && <ReceiptScreen />}
      {viewState === 'REFILL' && <RefillScreen />}
      {showHistoryModal && <SalesHistoryModal />}
      
      {/* 4. Scanner Overlay */}
      {isScanning && (
        <POSScanner 
          onScanSuccess={handleScanSuccess} 
          onCancel={() => {
              setIsScanning(false);
              setPendingAction('NONE');
          }} 
        />
      )}
    </div>
  );
};