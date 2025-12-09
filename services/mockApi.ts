import { UserData, CartItem } from '../types';

// Key for storing the mock database in localStorage
const DB_KEY = 'zaapbu_mock_db';

interface MockDB {
  [qr_token: string]: UserData;
}

// Helper to load DB
const loadDB = (): MockDB => {
  const data = localStorage.getItem(DB_KEY);
  return data ? JSON.parse(data) : {};
};

// Helper to save DB
const saveDB = (db: MockDB) => {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
};

/**
 * Initializes/Syncs a user in the mock DB.
 */
export const syncUserToMockDB = (user: UserData) => {
  const db = loadDB();
  const userData = { ...user, transactions: user.transactions || [] };

  // Store user by their UNIQUE QR token
  db[userData.qr_token] = userData;
  
  saveDB(db);
  return userData;
};

/**
 * Helper to find a user by their Google UID (for Auth Service)
 */
export const findUserByGoogleUid = async (uid: string): Promise<UserData | null> => {
    const db = loadDB();
    const users = Object.values(db);
    return users.find(u => u.google_uid === uid) || null;
};

/**
 * Helper to get ANY valid token for Simulation Scanner
 */
export const getRandomValidToken = (): string | null => {
    const db = loadDB();
    const tokens = Object.keys(db);
    if (tokens.length === 0) return null;
    return tokens[Math.floor(Math.random() * tokens.length)];
};

/**
 * Endpoint 1: Lookup User
 * Simulates GET /api/lookup_user
 */
export const lookupUser = async (qrToken: string): Promise<UserData> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const db = loadDB();
      // Strict lookup by token
      const user = db[qrToken]; 
      
      if (user) {
        resolve(user);
      } else {
        reject(new Error("User not found"));
      }
    }, 600);
  });
};

/**
 * Endpoint 2: Top Up
 * Simulates POST /api/topup
 */
export const topUpWallet = async (qrToken: string, amount: number): Promise<{ success: boolean, new_balance: number }> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const db = loadDB();
      const user = db[qrToken];

      if (!user) {
        reject(new Error("Wallet not found"));
        return;
      }

      const newBalance = user.initial_balance + amount;
      
      // Update DB
      user.initial_balance = newBalance;
      
      // Add Transaction Record
      if (!user.transactions) user.transactions = [];
      user.transactions.unshift({
        id: `TXN-${Date.now()}`,
        type: 'TOPUP',
        amount: amount,
        date: new Date().toISOString(),
        description: 'Wallet Top Up via Cashier'
      });

      db[user.qr_token] = user;
      saveDB(db);

      resolve({ success: true, new_balance: newBalance });
    }, 800);
  });
};

/**
 * Endpoint 3: Checkout
 * Simulates POST /api/checkout
 */
export const processCheckout = async (qrToken: string, cart: CartItem[], finalTotal: number): Promise<{ success: boolean, new_balance: number }> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const db = loadDB();
      const user = db[qrToken];

      if (!user) {
        reject(new Error("Wallet not found"));
        return;
      }

      if (user.initial_balance < finalTotal) {
        reject(new Error("Insufficient funds"));
        return;
      }

      const newBalance = user.initial_balance - finalTotal;

      // Update DB
      user.initial_balance = newBalance;
      
      // Add Transaction Record for Dashboard
      if (!user.transactions) user.transactions = [];
      const itemSummary = cart.map(c => `${c.quantity}x ${c.name}`).join(', ');
      user.transactions.unshift({
        id: `ORD-${Date.now().toString().slice(-6)}`,
        type: 'PAYMENT',
        amount: -finalTotal,
        date: new Date().toISOString(),
        description: itemSummary
      });

      db[user.qr_token] = user;
      saveDB(db);

      resolve({ success: true, new_balance: newBalance });
    }, 1000);
  });
};