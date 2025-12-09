import { UserData } from '../types';
import { generateSecureToken } from '../utils/security';
import { mockDbInsert } from './dbConnectionReference';
import { syncUserToMockDB, findUserByGoogleUid } from './mockApi';

/**
 * Common logic to create/sync a user
 */
const createUserSession = async (uid: string, name: string, email: string, startingBalance: number): Promise<UserData> => {
  // 1. Check if user exists in Mock DB first to preserve state (for returnees)
  // For Mobile (New Users), we might want to force reset, but usually ID persistence is good.
  // For the purpose of this demo:
  // - Google users are "Returnees" -> check DB or create with 1000.
  // - Mobile users are "New" -> create with 0 (or reset if specific logic needed).
  
  let user = await findUserByGoogleUid(uid);
  
  if (!user) {
    // Create New
    user = {
        google_uid: uid,
        full_name: name,
        email: email,
        qr_token: generateSecureToken(32), // Unique Token
        initial_balance: startingBalance
    };
  }

  // Sync to local storage
  const syncedUser = syncUserToMockDB(user);

  // Sync to Backend (Reference)
  try {
    await mockDbInsert('users', syncedUser);
    await mockDbInsert('wallets', { 
        user_id: syncedUser.google_uid, 
        balance: syncedUser.initial_balance 
    });
  } catch (e) {
    console.error("DB Error", e);
  }
  return syncedUser;
};

/**
 * Simulates "Sign in with Google" -> RETURNEE (Demo Amount 1000)
 */
export const signInWithGoogle = async (): Promise<UserData> => {
  return new Promise((resolve) => {
    setTimeout(async () => {
      // Fixed ID for the "Returnee" demo to ensure persistence across reloads
      const mockGoogleProfile = {
        uid: `google_returnee_demo`, 
        displayName: 'Returnee Demo User',
        email: 'returnee@example.com'
      };
      
      // Check if this returnee exists, otherwise give them 1000 start
      let user = await findUserByGoogleUid(mockGoogleProfile.uid);
      if (!user) {
         user = await createUserSession(mockGoogleProfile.uid, mockGoogleProfile.displayName, mockGoogleProfile.email, 1000.00);
      }
      
      resolve(user);
    }, 1500);
  });
};

/**
 * Simulates "Sign in with Mobile" -> NEW USER (Zero Balance)
 */
export const signInWithMobile = async (phoneNumber: string): Promise<UserData> => {
  return new Promise((resolve) => {
    setTimeout(async () => {
      const uid = `mobile_${phoneNumber.replace(/\D/g,'')}`;
      // Always treat mobile sign-ins as fresh for this demo flow, or 0 balance start
      // passing 0.00 as starting balance
      const user = await createUserSession(uid, `User ${phoneNumber.slice(-4)}`, `${phoneNumber}@mobile.user`, 0.00);
      resolve(user);
    }, 1500);
  });
};