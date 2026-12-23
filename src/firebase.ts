import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

// Firebase is used strictly for Authentication (Google + Email/Password).
// Application data is stored in Supabase exclusively via authenticated server routes.
export const firebaseConfig = {
  apiKey: 'AIzaSyBRBHbvSVObZGNU5YM_j-ntb7n259bff1o',
  authDomain: 'student-management-8d0f9.firebaseapp.com',
  projectId: 'student-management-8d0f9',
  storageBucket: 'student-management-8d0f9.firebasestorage.app',
  messagingSenderId: '570622230741',
  appId: '1:570622230741:web:2a4305ef088b8859d5225c',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
