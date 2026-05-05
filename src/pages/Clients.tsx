import React, { useEffect, useState } from 'react';
import {
  collection,
  query,
  onSnapshot,
  where,
  getDocs,
  orderBy
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  User as UserIcon,
  Mail,
  Phone,
  ShoppingBag,
  Calendar,
  Search,
  ExternalLink,
  X,
  CreditCard,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt?: any;
  orderCount?: number;
  totalSpent?: number;
}

interface Order {
  id: string;
  clientId: string;
  status: string;
  paid: boolean;
  finalPrice: number;
  createdAt: any;
  items: any[];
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

const Clients: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal state
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientOrders, setClientOrders] = useState<Order[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    // 1. Get all customers
    const q = query(collection(db, 'users'), where('role', '==', 'CUSTOMER'));

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const clientsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Client[];

      // 2. Fetch all orders to enrich client data
      const ordersSnap = await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc')));
      const ordersData = ordersSnap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Order[];

      setAllOrders(ordersData);

      const enrichedClients = clientsData.map(client => {
        const clientOrders = ordersData.filter(o => o.clientId === client.id);
        const totalSpent = clientOrders
          .filter(o => o.paid)
          .reduce((sum, o) => sum + (o.finalPrice || 0), 0);

        return {
          ...client,
          orderCount: clientOrders.length,
          totalSpent
        };
      });

      setClients(enrichedClients);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleViewHistory = (client: Client) => {
    const orders = allOrders.filter(o => o.clientId === client.id);
    setSelectedClient(client);
    setClientOrders(orders);
    setIsModalOpen(true);
  };

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  if (loading) return <div className="flex justify-center py-12">Loading clients...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Customers</h2>
          <p className="text-gray-500 text-sm">Manage and view your customer base activity</p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search customers..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClients.map(client => (
          <div key={client.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:border-primary/30 transition-colors">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-primary font-bold text-xl">
                  {client.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-800 truncate">{client.name}</h3>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <Calendar size={12} /> Joined {client.createdAt?.toDate ? format(client.createdAt.toDate(), 'MMM yyyy') : 'Recently'}
                  </p>
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail size={14} className="text-gray-400" />
                  <span className="truncate">{client.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={14} className="text-gray-400" />
                  <span>{client.phone}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 mb-1 tracking-wider">Total Orders</p>
                  <div className="flex items-center gap-2">
                    <ShoppingBag size={16} className="text-blue-500" />
                    <span className="font-bold text-gray-800">{client.orderCount}</span>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 mb-1 tracking-wider">Total Spent</p>
                  <p className="font-bold text-gray-800 text-sm">KES {client.totalSpent?.toLocaleString()}</p>
                </div>
              </div>
            </div>
            <button
              onClick={() => handleViewHistory(client)}
              className="w-full bg-gray-50 py-3 text-sm font-medium text-gray-600 hover:bg-primary hover:text-white transition-colors flex items-center justify-center gap-2"
            >
              View History <ExternalLink size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* History Modal */}
      {isModalOpen && selectedClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <div>
                <h3 className="text-xl font-bold text-gray-800">{selectedClient.name}'s History</h3>
                <p className="text-sm text-gray-500">{clientOrders.length} total orders found</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {clientOrders.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingBag size={48} className="mx-auto text-gray-200 mb-4" />
                  <p className="text-gray-500">No orders found for this customer.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {clientOrders.map((order) => (
                    <div key={order.id} className="border border-gray-100 rounded-xl p-4 hover:border-primary/20 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-sm font-bold text-gray-800">#{order.id.slice(-6).toUpperCase()}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColors[order.status] || 'bg-gray-100'}`}>
                              {order.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1"><Clock size={12}/> {order.createdAt?.toDate ? format(order.createdAt.toDate(), 'MMM dd, yyyy HH:mm') : 'Recently'}</span>
                            <span className="flex items-center gap-1"><ShoppingBag size={12}/> {order.items?.length || 0} items</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <p className="text-xs text-gray-400 mb-0.5">Amount</p>
                            <p className="font-bold text-gray-800">KES {order.finalPrice?.toLocaleString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-400 mb-0.5">Payment</p>
                            <div className={`flex items-center gap-1 text-xs font-bold ${order.paid ? 'text-green-600' : 'text-amber-600'}`}>
                              {order.paid ? <CheckCircle size={12}/> : <AlertCircle size={12}/>}
                              {order.paid ? 'PAID' : 'PENDING'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
              <div className="flex gap-4">
                <div className="text-center">
                  <p className="text-[10px] uppercase font-bold text-gray-400 mb-0.5 tracking-wider">Lifetime Total</p>
                  <p className="font-bold text-gray-800">KES {selectedClient.totalSpent?.toLocaleString()}</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-2 bg-white border border-gray-200 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;
