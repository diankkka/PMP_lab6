// ============================================
// ФАЙЛ 1: config/firebase.js (НОВИЙ)
// ============================================
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyBCYKccz11HffK5Mw0sOHf-xUj_BvXwvKw",
  authDomain: "lab6-efc56.firebaseapp.com",
  projectId: "lab6-efc56",
  storageBucket: "lab6-efc56.firebasestorage.app",
  messagingSenderId: "190079303710",
  appId: "1:190079303710:web:bf3abad85f2ea1e072ee0f",
  measurementId: "G-H4CPMT6D4P",
  databaseURL: 'https://lab6-efc56-default-rtdb.firebaseio.com/'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);
