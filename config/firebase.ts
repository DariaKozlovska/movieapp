import { initializeApp, getApp, getApps } from 'firebase/app';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
// @ts-expect-error Firebase 12.x – React Native export is missing in TypeScript declarations
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCMtB_vilu7xCTTcvQ80n7xVT1Fva-AfRA",
  authDomain: "matched-f6e2f.firebaseapp.com",
  projectId: "matched-f6e2f",
  storageBucket: "matched-f6e2f.firebasestorage.app",
  messagingSenderId: "620367907730",
  appId: "1:620367907730:web:0529cb0140043df7fdcf4b",
  databaseURL: "https://matched-f6e2f-default-rtdb.europe-west1.firebasedatabase.app",
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

export const db = getFirestore(app);


export const rtdb = getDatabase(
  app,
  firebaseConfig.databaseURL
);