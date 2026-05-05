import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

interface AuthContextType {
  user: User | null;
  role: string | null;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  loading: true,
  error: null
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log("AuthProvider: Initializing Auth Listener...");
    let unsubscribeDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      console.log("Auth State Changed:", firebaseUser ? `User: ${firebaseUser.email} (UID: ${firebaseUser.uid})` : "No User logged in");

      // Clean up previous listener if user changes
      if (unsubscribeDoc) {
        unsubscribeDoc();
        unsubscribeDoc = null;
      }

      if (firebaseUser) {
        setLoading(true);
        const userDocRef = doc(db, 'users', firebaseUser.uid);

        unsubscribeDoc = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            // Robust role check (case-insensitive and handles missing field)
            const rawRole = data.role || data.Role || data.ROLE;
            const userRole = rawRole ? rawRole.toString().toUpperCase() : 'CUSTOMER';

            console.log("Firestore: User document found. Role detected:", userRole);
            setRole(userRole);
            setError(null);
          } else {
            console.warn("Firestore: No user document found in 'users' collection for UID:", firebaseUser.uid);
            setRole('CUSTOMER');
            setError("User profile not found in database. Please ensure your account exists in Firestore.");
          }
          setLoading(false);
        }, (err) => {
          console.error("Firestore Permission/Network Error:", err);
          setError(`Database Error: ${err.message}`);
          setRole(null);
          setLoading(false);
        });
      } else {
        setRole(null);
        setError(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, role, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
