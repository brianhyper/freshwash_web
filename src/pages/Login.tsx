import React, { useState, useEffect } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { WashingMachine, AlertCircle, Loader2, LogOut, ShieldAlert, ArrowRight } from 'lucide-react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { user, role, loading, error: authError } = useAuth();

  // Redirect if already authorized
  useEffect(() => {
    if (!loading && user && (role === 'ADMIN' || role === 'STAFF')) {
      console.log("Login: Authorized role detected. Redirecting...");
      navigate('/', { replace: true });
    }
  }, [user, role, loading, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setLocalError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // AuthContext will handle state updates.
    } catch (err: any) {
      console.error("Login Error:", err);
      setIsSubmitting(false);
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setLocalError('Invalid email or password');
      } else {
        setLocalError(err.message || 'Failed to sign in');
      }
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setLocalError('');
    setIsSubmitting(false);
  };

  const isAuthorized = role === 'ADMIN' || role === 'STAFF';
  const isDenied = user && !loading && !isAuthorized;
  const displayError = localError || authError;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-50 p-4 rounded-full text-blue-600 mb-4">
            <WashingMachine size={48} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">FreshWash Admin</h2>
          <p className="text-gray-500 text-center text-sm">Sign in to manage business operations</p>
        </div>

        {/* State 1: Authorized but redirecting */}
        {user && isAuthorized && (
          <div className="flex flex-col items-center py-6 space-y-4">
            <Loader2 className="animate-spin text-blue-600" size={32} />
            <div className="text-center">
              <p className="text-green-600 font-bold">Authenticated as {role}</p>
              <p className="text-gray-500 text-sm">Redirecting to dashboard...</p>
            </div>
            <button
              onClick={() => navigate('/')}
              className="mt-4 flex items-center gap-2 text-blue-600 font-semibold hover:underline"
            >
              Click here if not redirected <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* State 2: Access Denied (Logged in but no permission) */}
        {isDenied && (
          <div className="space-y-6">
            <div className="bg-orange-50 border border-orange-200 p-4 rounded-lg flex flex-col items-center text-center">
              <ShieldAlert className="text-orange-600 mb-2" size={32} />
              <h3 className="font-bold text-orange-800">Access Denied</h3>
              <p className="text-sm text-orange-700 mt-1">
                Logged in as <span className="font-bold underline">{user.email}</span>
              </p>
              <p className="text-xs text-orange-600 mt-2 italic">
                Detected Role: <strong>{role || 'NONE'}</strong>
              </p>
              <p className="text-sm text-orange-700 mt-3">
                Only ADMIN or STAFF accounts can access this panel.
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 bg-gray-800 text-white py-2.5 rounded-lg hover:bg-black transition-colors"
            >
              <LogOut size={18} /> Sign Out & Switch Account
            </button>
          </div>
        )}

        {/* State 3: Loading (Waiting for Firestore) */}
        {user && loading && !isAuthorized && (
          <div className="flex flex-col items-center py-10 space-y-4">
            <Loader2 className="animate-spin text-blue-600" size={40} />
            <p className="text-gray-600 font-medium text-sm text-center animate-pulse">
              Verifying your permissions in the database...
            </p>
          </div>
        )}

        {/* State 4: Default Login Form */}
        {!user && (
          <form onSubmit={handleLogin} className="space-y-6">
            {displayError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100 flex items-start gap-2">
                <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
                <span>{displayError}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                disabled={isSubmitting}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:bg-gray-50"
                placeholder="admin@freshwash.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                required
                disabled={isSubmitting}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all disabled:bg-gray-50"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:bg-blue-400 flex justify-center items-center h-11 shadow-sm"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'Sign In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Login;
