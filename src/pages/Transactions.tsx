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
  Download,
  Search,
  Filter,
  CreditCard,
  CheckCircle2,
  Clock,
  ArrowUpRight
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface Transaction {
  id: string;
  orderId: string;
  clientName: string;
  amount: number;
  paymentRef: string;
  status: string;
  createdAt: any;
  method: string;
}

const Transactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Transactions are basically orders that are paid or have payment info
    // In this schema, we look at orders with 'paid: true'
    const q = query(
      collection(db, 'orders'),
      where('paid', '==', true),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const txData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          orderId: doc.id,
          clientName: data.clientName,
          amount: data.finalPrice || data.estimatedPrice,
          paymentRef: data.paymentRef || 'N/A',
          status: 'PAID',
          createdAt: data.updatedAt || data.createdAt,
          method: 'M-PESA'
        };
      }) as Transaction[];
      setTransactions(txData);
      setLoading(false);
    }, (error) => {
      console.error("Firestore error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('FreshWash Transactions Report', 14, 15);

    const tableData = transactions.map(tx => [
      format(tx.createdAt?.toDate(), 'yyyy-MM-dd HH:mm'),
      tx.clientName,
      tx.paymentRef,
      `KES ${tx.amount.toLocaleString()}`,
      tx.status
    ]);

    autoTable(doc, {
      head: [['Date', 'Customer', 'Reference', 'Amount', 'Status']],
      body: tableData,
      startY: 25,
    });

    doc.save(`freshwash-transactions-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const exportExcel = () => {
    const data = transactions.map(tx => ({
      Date: format(tx.createdAt?.toDate(), 'yyyy-MM-dd HH:mm'),
      Customer: tx.clientName,
      Reference: tx.paymentRef,
      Amount: tx.amount,
      Status: tx.status,
      Method: tx.method
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, `freshwash-transactions-${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const filteredTransactions = transactions.filter(tx =>
    tx.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.paymentRef.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="flex justify-center py-12">Loading transactions...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Financial Transactions</h2>
          <p className="text-gray-500 text-sm">Monitor all incoming payments and order settlements</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportExcel}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download size={18} /> Export Excel
          </button>
          <button
            onClick={exportPDF}
            className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Download size={18} /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-green-50 p-4 rounded-xl border border-green-100">
          <p className="text-green-600 text-sm font-medium">Total Volume</p>
          <p className="text-2xl font-bold text-green-700">
            KES {transactions.reduce((sum, tx) => sum + tx.amount, 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
          <p className="text-blue-600 text-sm font-medium">Tx Count</p>
          <p className="text-2xl font-bold text-blue-700">{transactions.length}</p>
        </div>
        <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
          <p className="text-purple-600 text-sm font-medium">Avg. Ticket</p>
          <p className="text-2xl font-bold text-purple-700">
            KES {transactions.length > 0 ? (transactions.reduce((sum, tx) => sum + tx.amount, 0) / transactions.length).toLocaleString(undefined, {maximumFractionDigits: 0}) : 0}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by customer, reference or ID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-gray-600 bg-gray-50 rounded-lg hover:bg-gray-100">
            <Filter size={18} /> Filters
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-sm font-semibold text-gray-600">
                <th className="px-6 py-4">Transaction Details</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Reference</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gray-100 rounded-lg text-gray-500">
                        <CreditCard size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800">#{tx.id.slice(-8).toUpperCase()}</p>
                        <p className="text-xs text-gray-400">{tx.createdAt?.toDate ? format(tx.createdAt.toDate(), 'MMM dd, yyyy HH:mm') : 'N/A'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-700">{tx.clientName}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">{tx.paymentRef}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-bold text-gray-800">KES {tx.amount.toLocaleString()}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-green-600 text-xs font-bold">
                      <CheckCircle2 size={14} />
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
      </div>
    </div>
  );
};

export default Transactions;
