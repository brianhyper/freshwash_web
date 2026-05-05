import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  LogOut,
  WashingMachine,
  Tag,
  CreditCard,
  Bell
} from 'lucide-react';
import { auth } from '../firebase/config';
import { signOut } from 'firebase/auth';

const Layout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const menuItems = [
    { path: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { path: '/orders', icon: <ShoppingBag size={20} />, label: 'Orders' },
    { path: '/users', icon: <Users size={20} />, label: 'Users' },
    { path: '/clients', icon: <Users size={20} />, label: 'Clients' },
    { path: '/services', icon: <Tag size={20} />, label: 'Services & Pricing' },
    { path: '/transactions', icon: <CreditCard size={20} />, label: 'Transactions' },
  ];

  return (
    <div className="flex min-h-screen bg-gray-100 w-full">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md">
        <div className="p-6 flex items-center gap-2 text-primary">
          <WashingMachine size={32} />
          <span className="text-xl font-bold">FreshWash</span>
        </div>
        <nav className="mt-6 px-4">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
                location.pathname === item.path
                  ? 'bg-primary text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-lg mt-12 text-red-500 hover:bg-red-50 w-full transition-colors"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="bg-white shadow-sm h-16 flex items-center px-8">
          <h1 className="text-xl font-semibold text-gray-800">
            {menuItems.find(m => m.path === location.pathname)?.label || 'Admin'}
          </h1>
        </header>
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
