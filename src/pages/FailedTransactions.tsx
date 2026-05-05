import React, { useEffect, useState } from 'react';
import {
  collection,
  query,
  onSnapshot,
  orderBy,
  where
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { format } from 'date-fns';
import {
  Search,
  Filter,
  CreditCard,
  XCircle,
  AlertCircle,
  ArrowUpRight,
  User,
  Phone
} from 'lucide-react';

interface FailedTransaction {
  id: string;
  orderId: string;
  clientName: string;
  clientPhone: string;
  amount: number;
  status: string;
  errorMessage: string;
  createdAt: any;
}

const FailedTransactions: React.FC = () => {
  const [failedTxs, setFailedTxs] = useState<FailedTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // In our system, "failed transactions" are orders where payment was attempted but failed
    // or specifically logged payment attempts if we had a separate collection.
    // Based on OrderRepository, we don't have a 'paymentAttempts' collection yet.
    // However, we can look for orders with specific tags or notes about failed payments,
    // or if we implement a payment_logs collection.

    // For now, let's assume we have a 'payment_logs' collection for failed attempts
    const q = query(
      collection(db, 'payment_logs'),
      where('status', 'in', ['FAILED', 'CANCELLED', 'ERROR']),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as FailedTransaction[];
      setFailedTxs(logs);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching failed transactions:", error);
      // Fallback if collection doesn't exist yet
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredTxs = failedTxs.filter(tx =>
    tx.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.clientPhone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.orderId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="flex justify-center py-12">Loading failed attempts...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Failed Transactions</h2>
        <p className="text-gray-500 text-sm">Review unsuccessful payment attempts and customer drop-offs</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by customer, phone or order ID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-gray-600 bg-gray-50 rounded-lg hover:bg-gray-100">
            <Filter size={18} /> Filters
          </button>
        </div>

        {filteredTxs.length === 0 ? (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-50 text-gray-400 mb-4">
              <CreditCard size={32} />
            </div>
            <h3 className="text-lg font-medium text-gray-900">No failed transactions</h3>
            <p className="text-gray-500">All payment attempts have been successful or none recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-sm font-semibold text-gray-600">
                  <th className="px-6 py-4">Attempt Details</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Reason / Error</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTxs.map((tx) => (
                  <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-red-50 rounded-lg text-red-500">
                          <AlertCircle size={18} />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800">Order #{tx.orderId?.slice(-6).toUpperCase()}</p>
                          <p className="text-xs text-gray-400">
                            {tx.createdAt?.toDate ? format(tx.createdAt.toDate(), 'MMM dd, HH:mm') : 'N/A'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
                          <User size={12} className="text-gray-400" /> {tx.clientName}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Phone size={12} className="text-gray-400" /> {tx.clientPhone}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-gray-800">KES {tx.amount?.toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100">
                        {tx.errorMessage || 'Transaction cancelled by user'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-red-600 text-xs font-bold uppercase">
                        <XCircle size={14} />
                        {tx.status}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-gray-400 hover:text-primary transition-colors">
                        <ArrowUpRight size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default FailedTransactions;
