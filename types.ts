// Data structure as required by the prompt
export interface Transaction {
  id: string;
  type: 'PAYMENT' | 'TOPUP';
  amount: number;
  date: string;
  description: string;
}

export interface UserData {
  google_uid: string;
  full_name: string;
  email: string;
  qr_token: string;
  initial_balance: number;
  transactions?: Transaction[];
}

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserData | null;
  error: string | null;
}

export type ItemCategory = 'Rice Cup' | 'Rice Bowl' | 'Platter' | 'Add-Ons';

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: ItemCategory;
  image?: string;
  discountPercentage: number;
  isAvailable: boolean;
}

export interface CartItem extends MenuItem {
  quantity: number;
}

export interface TransactionSummary {
  subtotal: number;
  discountAmount: number;
  finalTotal: number;
}