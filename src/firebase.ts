import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCG2At8PWSUnBwHEZ6yJxhoCUkbb0ineHY',
  authDomain: 'moodmate-23edb.firebaseapp.com',
  projectId: 'moodmate-23edb',
  storageBucket: 'moodmate-23edb.firebasestorage.app',
  messagingSenderId: '172173189563',
  appId: '1:172173189563:web:c95de3b0d2d182c148a49e',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
