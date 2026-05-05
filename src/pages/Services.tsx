import React, { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  addDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  Tag,
  Plus,
  Trash2,
  Save,
  Edit2,
  X,
  WashingMachine
} from 'lucide-react';

interface Service {
  id: string;
  name: string;
  pricePerKg: number;
  pricePerUnit: number;
}

const Services: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Service>>({});
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    console.log("Starting services listener...");
    const unsubscribe = onSnapshot(collection(db, 'services'), (snapshot) => {
      console.log("Services snapshot received, size:", snapshot.size);

      const servicesData = snapshot.docs.map(doc => {
        const data = doc.data();
        console.log("Service doc:", doc.id, data);
        return {
          id: doc.id,
          ...data
        };
      }) as Service[];

      setServices(servicesData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching services:", error);
      setLoading(false);
    });

    // Fallback: If no data after 5 seconds, stop loading
    const timer = setTimeout(() => {
      setLoading(prev => {
        if (prev) {
          console.warn("Services loading timed out after 5s");
          return false;
        }
        return prev;
      });
    }, 5000);

    return () => {
      console.log("Cleaning up services listener");
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const handleEdit = (service: Service) => {
    setEditingId(service.id);
    setEditForm(service);
  };

  const handleSave = async (id: string) => {
    try {
      await updateDoc(doc(db, 'services', id), {
        name: editForm.name,
        pricePerKg: Number(editForm.pricePerKg),
        pricePerUnit: Number(editForm.pricePerUnit)
      });
      setEditingId(null);
    } catch (error: any) {
      console.error("Update service error:", error);
      alert("Error updating service: " + (error.message || "Unknown error"));
    }
  };

  const handleAdd = async () => {
    try {
      console.log("Adding service with data:", editForm);
      await addDoc(collection(db, 'services'), {
        name: editForm.name || 'New Service',
        pricePerKg: Number(editForm.pricePerKg) || 0,
        pricePerUnit: Number(editForm.pricePerUnit) || 0,
        createdAt: new Date()
      });
      setIsAdding(false);
      setEditForm({});
      alert("Service added successfully!");
    } catch (error: any) {
      console.error("Add service error:", error);
      alert("Error adding service: " + (error.message || "Insufficient permissions or database error"));
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this service?")) {
      await deleteDoc(doc(db, 'services', id));
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="relative">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-primary/20 border-t-primary"></div>
          <WashingMachine className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary animate-pulse" size={24} />
        </div>
        <p className="mt-4 text-gray-500 font-medium animate-pulse">Loading service catalog...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Services & Pricing</h2>
          <p className="text-gray-500 mt-1 text-lg">Manage your laundry offerings and standard service rates.</p>
        </div>
        <button
          onClick={() => { setIsAdding(true); setEditForm({}); }}
          className="bg-primary text-white px-8 py-3 rounded-2xl flex items-center gap-3 hover:bg-blue-600 transition-all shadow-xl shadow-primary/25 font-bold transform hover:-translate-y-0.5 active:scale-95"
        >
          <Plus size={22} strokeWidth={3} />
          <span>Add New Service</span>
        </button>
      </div>

      {/* Main Content Area */}
      {services.length === 0 && !isAdding ? (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-20 text-center">
          <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <Tag className="text-primary/40" size={40} />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-2">No services found</h3>
          <p className="text-gray-500 max-w-md mx-auto mb-8 text-lg">Your service catalog is currently empty. Define services like Wash & Fold, Dry Cleaning, etc. to start taking orders.</p>
          <button
            onClick={() => { setIsAdding(true); setEditForm({}); }}
            className="inline-flex items-center gap-2 text-primary font-extrabold text-lg hover:gap-3 transition-all"
          >
            Create your first service <Plus size={20} />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {isAdding && (
            <div className="bg-white border-2 border-primary rounded-3xl p-8 space-y-6 shadow-2xl shadow-primary/10 animate-in zoom-in-95 duration-300">
              <div className="flex items-center gap-3 pb-2 border-b border-gray-50">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  <Plus size={20} />
                </div>
                <h3 className="font-bold text-gray-800 text-xl">New Service</h3>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Service Name</label>
                  <input
                    className="w-full px-5 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-gray-800 font-medium"
                    placeholder="e.g. Executive Suit Cleaning"
                    autoFocus
                    value={editForm.name || ''}
                    onChange={e => setEditForm({...editForm, name: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Price/Kg</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">KES</span>
                      <input
                        type="number"
                        className="w-full pl-14 pr-5 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-gray-800 font-bold"
                        value={editForm.pricePerKg || ''}
                        onChange={e => setEditForm({...editForm, pricePerKg: Number(e.target.value)})}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Price/Unit</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">KES</span>
                      <input
                        type="number"
                        className="w-full pl-14 pr-5 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-gray-800 font-bold"
                        value={editForm.pricePerUnit || ''}
                        onChange={e => setEditForm({...editForm, pricePerUnit: Number(e.target.value)})}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={handleAdd}
                  className="flex-[2] bg-primary text-white py-4 rounded-2xl font-bold hover:bg-blue-600 transition-all shadow-lg shadow-primary/20 active:scale-95"
                >
                  Save Service
                </button>
                <button
                  onClick={() => setIsAdding(false)}
                  className="flex-1 bg-gray-50 text-gray-500 py-4 rounded-2xl font-bold hover:bg-gray-100 transition-all active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {services.map(service => (
            <div key={service.id} className="group bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:border-primary/20 transition-all duration-300 flex flex-col">
              <div className="p-8 flex-1">
                {editingId === service.id ? (
                  <div className="space-y-5 animate-in fade-in duration-200">
                    <div>
                      <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Service Name</label>
                      <input
                        className="w-full px-5 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-gray-800 font-medium"
                        value={editForm.name}
                        onChange={e => setEditForm({...editForm, name: e.target.value})}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Price/Kg</label>
                        <input
                          type="number"
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-gray-800 font-bold"
                          value={editForm.pricePerKg}
                          onChange={e => setEditForm({...editForm, pricePerKg: Number(e.target.value)})}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 block">Price/Unit</label>
                        <input
                          type="number"
                          className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-gray-800 font-bold"
                          value={editForm.pricePerUnit}
                          onChange={e => setEditForm({...editForm, pricePerUnit: Number(e.target.value)})}
                        />
                      </div>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <button onClick={() => handleSave(service.id)} className="flex-[2] bg-green-500 text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-green-600 transition-all shadow-lg shadow-green-500/10">
                        <Save size={18}/> Save Changes
                      </button>
                      <button onClick={() => setEditingId(null)} className="flex-1 bg-gray-50 text-gray-500 py-3.5 rounded-2xl font-bold hover:bg-gray-100 transition-all">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-start mb-8">
                      <div className="w-14 h-14 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-500 shadow-inner">
                        <WashingMachine size={28} />
                      </div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transform translate-y-1 group-hover:translate-y-0 transition-all duration-300">
                        <button
                          onClick={() => handleEdit(service)}
                          className="p-3 bg-white border border-gray-100 text-gray-400 hover:text-primary hover:border-primary/30 rounded-2xl transition-all shadow-sm"
                          title="Edit Service"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(service.id)}
                          className="p-3 bg-white border border-gray-100 text-gray-400 hover:text-red-500 hover:border-red-100 rounded-2xl transition-all shadow-sm"
                          title="Delete Service"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-2xl font-extrabold text-gray-900 mb-6 group-hover:text-primary transition-colors">{service.name}</h3>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl border border-gray-50">
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Weight Rate</span>
                          <span className="text-gray-600 font-medium text-xs">Per Kilogram</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-black text-gray-900">
                            <span className="text-xs font-bold text-gray-400 mr-1.5">KES</span>
                            {service.pricePerKg?.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50/50 rounded-2xl border border-gray-50">
                        <div className="flex flex-col">
                          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-widest">Piece Rate</span>
                          <span className="text-gray-600 font-medium text-xs">Per Item/Unit</span>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-black text-gray-900">
                            <span className="text-xs font-bold text-gray-400 mr-1.5">KES</span>
                            {service.pricePerUnit?.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Services;
