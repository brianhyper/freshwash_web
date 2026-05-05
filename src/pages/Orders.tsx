import React, { useEffect, useState } from 'react';
import {
  collection,
  query,
  onSnapshot,
  doc,
  updateDoc,
  orderBy,
  addDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { format } from 'date-fns';
import {
  CheckCircle,
  Clock,
  Package,
  RefreshCcw,
  User as UserIcon,
  Phone,
  CreditCard,
  Send
} from 'lucide-react';

interface Order {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  status: string;
  paid: boolean;
  finalPrice: number;
  createdAt: any;
  items: any[];
  deliveryMethod: string;
  notes?: string;
  paymentStatus?: string;
  paymentRequested?: boolean;
  paymentError?: string;
}

const statusColors: Record<string, string> = {
  'PENDING': 'bg-yellow-100 text-yellow-800',
  'ASSIGNED': 'bg-orange-100 text-orange-800',
  'PICKED_UP': 'bg-blue-100 text-blue-800',
  'IN_LAUNDRY': 'bg-indigo-100 text-indigo-800',
  'WASHING': 'bg-teal-100 text-teal-800',
  'IRONING': 'bg-cyan-100 text-cyan-800',
  'READY': 'bg-purple-100 text-purple-800',
  'OUT_FOR_DELIVERY': 'bg-pink-100 text-pink-800',
  'DELIVERED': 'bg-emerald-100 text-emerald-800',
  'COMPLETED': 'bg-green-100 text-green-800',
  'CANCELLED': 'bg-red-100 text-red-800',
};

const Orders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Order[];
      setOrders(ordersData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: newStatus,
        updatedAt: new Date()
      });
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status");
    }
  };

  const markAsPaid = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        paid: true,
        paymentStatus: 'PAID',
        paymentRef: 'MANUAL-' + Math.random().toString(36).substring(7).toUpperCase(),
        updatedAt: new Date()
      });
    } catch (error) {
      alert("Failed to mark as paid");
    }
  };

  const requestPayment = async (order: Order) => {
    if (processingId) return;
    setProcessingId(order.id);
    try {
      // 1. Trigger the payment processing by setting the flag for the Android app
      await updateDoc(doc(db, 'orders', order.id), {
        paymentRequested: true,
        paymentRequestedAt: new Date(),
        paymentStatus: 'AWAITING_CUSTOMER', // Changed from PROCESSING to be more descriptive
        paymentError: null,
        updatedAt: new Date()
      });

      // 2. Send the notification to the customer
      await addDoc(collection(db, 'users', order.clientId, 'notifications'), {
        title: "Payment Request 💳",
        message: `Please complete payment of KES ${order.finalPrice} for your order #${order.id.slice(-6).toUpperCase()}. Open the app to pay.`,
        timestamp: new Date(),
        isRead: false,
        type: 'PAYMENT_REQUEST'
      });

      console.log("Payment request triggered for Android app observer");
    } catch (error: any) {
      console.error("Payment Request Error:", error);
      alert("Failed to initiate payment: " + (error.message || "Unknown error"));
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) return <div className="flex justify-center py-12">Loading orders...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Order ID</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Customer</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Amount</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Payment</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Status</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <span className="font-mono text-xs text-gray-500">#{order.id.slice(-6).toUpperCase()}</span>
                  <p className="text-xs text-gray-400">
                    {order.createdAt?.toDate ? format(order.createdAt.toDate(), 'MMM dd, HH:mm') : 'Recently'}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="font-medium text-gray-800">{order.clientName}</span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Phone size={12} /> {order.clientPhone}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 font-semibold text-gray-700">
                  KES {order.finalPrice?.toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium w-fit ${
                      order.paid ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {order.paid ? 'PAID' : 'UNPAID'}
                    </span>
                    {order.paymentStatus && order.paymentStatus !== 'PAID' && (
                      <span className={`text-[10px] font-bold uppercase ${
                        ['AWAITING_CUSTOMER', 'INITIATING_PROMPT', 'PROCESSING'].includes(order.paymentStatus)
                          ? 'text-blue-500 animate-pulse' :
                        order.paymentStatus.includes('FAILED') ? 'text-red-500' : 'text-gray-400'
                      }`}>
                        {order.paymentStatus.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status] || 'bg-gray-100'}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <select
                      className="text-sm border border-gray-200 rounded p-1 outline-none focus:ring-2 focus:ring-primary/20"
                      value={order.status}
                      onChange={(e) => updateStatus(order.id, e.target.value)}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="ASSIGNED">Assigned</option>
                      <option value="PICKED_UP">Picked Up</option>
                      <option value="IN_LAUNDRY">In Laundry</option>
                      <option value="WASHING">Washing</option>
                      <option value="IRONING">Ironing</option>
                      <option value="READY">Ready</option>
                      <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                    {!order.paid && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => markAsPaid(order.id)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded shadow-sm border border-green-100"
                          title="Mark as Paid"
                        >
                          <CreditCard size={14} />
                        </button>
                        <button
                          onClick={() => requestPayment(order)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded shadow-sm border border-blue-100"
                          title="Request Payment"
                        >
                          <Send size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Orders;
