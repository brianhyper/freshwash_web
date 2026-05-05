import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCz1r7P4YG1j4xWoapIqBwiYwE94K45B8Q",
  authDomain: "freshwash-6c3f6.firebaseapp.com",
  projectId: "freshwash-6c3f6",
  storageBucket: "freshwash-6c3f6.firebasestorage.app",
  messagingSenderId: "69331132279",
  appId: "1:69331132279:web:00013c2a9ac971fa484b72",
  measurementId: "G-V7D6QM8KRJ"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
