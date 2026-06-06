import React, { useState, useEffect } from 'react';
import { PRODUCTS_BY_TYPE } from '../utils/catalog';

export default function VendorDashboard({ user, setUser }) {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [isOnline, setIsOnline] = useState(user?.is_online || false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  
  // Dynamic store_id from hostel + store_type
  const myStoreId = `${user?.hostel}_${user?.store_type}`;

  // Fetch all orders from backend
  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) throw new Error('Failed to fetch orders');
      const data = await res.json();
      // Filter orders placed for this vendor's store
      const myOrders = data.filter(order => order.store_id === myStoreId);
      setOrders(myOrders);
    } catch (err) {
      console.error('Error loading orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 4000);
    return () => clearInterval(interval);
  }, [myStoreId]);

  const handleAction = async (orderId, action) => {
    try {
      const res = await fetch(`/api/order/${orderId}/${action}`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error(`Could not ${action.replace('_', ' ')} order`);
      await fetchOrders();
    } catch (err) {
      alert(err.message);
    }
  };

  // Toggle online/offline
  const toggleOnline = async () => {
    setTogglingStatus(true);
    try {
      const newStatus = !isOnline;
      const res = await fetch('/api/user/toggle_online', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, is_online: newStatus })
      });
      if (res.ok) {
        setIsOnline(newStatus);
        if (setUser) {
          setUser(prev => ({ ...prev, is_online: newStatus }));
        }
        // Update sessionStorage
        const saved = JSON.parse(sessionStorage.getItem('campxpress_user') || '{}');
        saved.is_online = newStatus;
        sessionStorage.setItem('campxpress_user', JSON.stringify(saved));
      }
    } catch (err) {
      console.error('Error toggling status:', err);
    } finally {
      setTogglingStatus(false);
    }
  };

  // Real-time stock dictionary
  const [stockMap, setStockMap] = useState({});
  const [loadingStock, setLoadingStock] = useState(true);

  const fetchStock = async () => {
    try {
      const res = await fetch(`/api/inventory/store/${myStoreId}`);
      if (res.ok) {
        const data = await res.json();
        setStockMap(data || {});
      }
    } catch (err) {
      console.error('Error fetching stock:', err);
    } finally {
      setLoadingStock(false);
    }
  };

  useEffect(() => {
    fetchStock();
  }, [myStoreId]);

  const toggleStock = async (itemId, currentInStock) => {
    try {
      // Optimistic update
      setStockMap(prev => ({
        ...prev,
        [itemId]: !currentInStock ? 1000 : 0
      }));

      const res = await fetch(`/api/inventory/store/${myStoreId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_id: itemId, in_stock: !currentInStock })
      });
      if (!res.ok) {
        throw new Error('Failed to update stock');
      }
    } catch (err) {
      alert('Error updating stock: ' + err.message);
      fetchStock(); // Revert on failure
    }
  };

  const storeProducts = PRODUCTS_BY_TYPE[user?.store_type] || [];

  const storeTypeName = {
    'CANTEEN': 'Canteen',
    'JUICE_CENTRE': 'Juice Centre',
    'STATIONERY': 'Stationery Shop'
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PLACED': return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 animate-pulse">New Order</span>;
      case 'PREPARING': return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Preparing</span>;
      case 'PACKED': return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-teal-100 text-teal-800">Ready for Pickup</span>;
      case 'DISPATCHED': return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">Out with Agent</span>;
      case 'DELIVERED': return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Delivered</span>;
      default: return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 bg-[#fcf9f2] min-h-screen">
      {/* Top Header Card */}
      <div className="relative overflow-hidden bg-gradient-to-r from-amber-700 to-amber-900 rounded-3xl p-8 text-white shadow-xl">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-amber-500 rounded-full opacity-20 blur-3xl"></div>
        <div className="flex items-center justify-between relative z-10">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{user?.hostel} {storeTypeName[user?.store_type] || 'Store'}</h1>
            <p className="mt-2 text-amber-200">Logged in as <span className="font-semibold text-white">{user?.name}</span></p>
          </div>
          
          {/* Online/Offline Toggle */}
          <button
            onClick={toggleOnline}
            disabled={togglingStatus}
            className={`relative inline-flex h-10 w-28 shrink-0 items-center rounded-full transition-colors duration-300 ease-in-out focus:outline-none shadow-inner ${
              isOnline ? 'bg-green-500' : 'bg-red-500'
            } ${togglingStatus ? 'opacity-60 cursor-wait' : ''}`}
          >
            <span
              className={`absolute font-bold text-white text-sm transition-all duration-300 ${
                isOnline ? 'left-3' : 'right-3'
              }`}
            >
              {togglingStatus ? '...' : (isOnline ? 'Online' : 'Offline')}
            </span>
            <span
              className={`inline-block h-8 w-8 transform rounded-full bg-white transition-transform duration-300 ease-in-out shadow-sm ${
                isOnline ? 'translate-x-[4.5rem]' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
        
        {!isOnline && (
          <div className="mt-4 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3 text-red-100 text-sm font-medium">
            Your store is currently <strong>OFFLINE</strong>. Students cannot see or order from your store. Toggle to Online to start receiving orders.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Inventory Controls */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            Stock Quick-Update
          </h2>
          <hr className="border-slate-100" />
          
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
              {loadingStock ? (
                <p className="text-sm text-slate-500">Loading inventory...</p>
              ) : storeProducts.map(product => {
                const isItemInStock = (stockMap || {})[product.id] > 0;
                return (
                  <div key={product.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-4">
                      <img src={product.image} alt={product.name} className="w-12 h-12 rounded-xl object-cover" />
                      <div>
                        <p className="font-semibold text-slate-800">{product.name}</p>
                        <p className="text-sm text-slate-500">₹{product.price}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => toggleStock(product.id, isItemInStock)}
                      className={`relative inline-flex h-8 w-[6.5rem] shrink-0 items-center rounded-full transition-colors duration-300 ease-in-out focus:outline-none shadow-inner ${
                        isItemInStock ? 'bg-green-500' : 'bg-red-500'
                      }`}
                    >
                      <span
                        className={`absolute font-bold text-white transition-all duration-300 ${
                          isItemInStock ? 'left-2.5' : 'right-2'
                        }`}
                        style={{ fontSize: '10px' }}
                      >
                        {isItemInStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                      <span
                        className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform duration-300 ease-in-out shadow-sm ${
                          isItemInStock ? 'translate-x-[4.75rem]' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
        </div>

        {/* Right Columns: Active Orders List */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800">Incoming Order Pipeline</h2>
            <button onClick={fetchOrders} className="p-2 text-slate-400 hover:text-slate-600 transition">
              Refresh
            </button>
          </div>
          <hr className="border-slate-100" />

          {loadingOrders ? (
            <div className="text-center py-12 text-slate-400">Loading incoming orders...</div>
          ) : orders.length === 0 ? (
            <div className="text-center py-16 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <p className="text-lg font-semibold">No active orders</p>
              <p className="text-sm">Student orders for this store will appear here in real-time.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
              {orders.map(order => (
                <div key={order.order_id} className="p-5 bg-slate-50 hover:bg-slate-100/70 border border-slate-100 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition duration-200">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-lg border border-amber-100">{order.order_id}</span>
                      {getStatusBadge(order.status)}
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Customer: <span className="font-semibold text-slate-800">{order.student_id}</span></p>
                      <p className="text-sm text-slate-500">Deliver to: <span className="font-semibold text-slate-800">{order.delivery_location}</span></p>
                      <p className="mt-1 text-sm font-semibold text-slate-700 bg-white border border-slate-200/60 px-3 py-1.5 rounded-xl inline-block">{order.items_desc}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 items-end justify-center">
                    {order.status === 'PLACED' && !order.store_accepted && (
                      <button 
                        onClick={() => handleAction(order.order_id, 'store_accept')}
                        className="w-full md:w-auto px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition"
                      >
                        Accept Order
                      </button>
                    )}
                    {order.status === 'PLACED' && order.store_accepted && (
                      <p className="text-sm text-slate-500 italic">Waiting for delivery agent to accept...</p>
                    )}
                    {order.status === 'ACCEPTED' && (
                      <button 
                        onClick={() => handleAction(order.order_id, 'prepare')}
                        className="w-full md:w-auto px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition"
                      >
                        Start Preparing
                      </button>
                    )}
                    {order.status === 'PREPARING' && (
                      <button 
                        onClick={() => handleAction(order.order_id, 'pack')}
                        className="w-full md:w-auto px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md transition"
                      >
                        Pack Order (Ready)
                      </button>
                    )}
                    {order.status === 'PACKED' && !order.store_dispatched && (
                      <button 
                        onClick={() => handleAction(order.order_id, 'store_dispatch')}
                        className="w-full md:w-auto px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-md transition"
                      >
                        Dispatch Order
                      </button>
                    )}
                    {order.status === 'PACKED' && order.store_dispatched && (
                      <p className="text-sm text-slate-500 italic">Waiting for delivery agent to pickup...</p>
                    )}
                    {order.status === 'DISPATCHED' && (
                      <p className="text-sm text-purple-700 font-semibold">Out for delivery with agent: {order.delivery_agent_id || 'Agent'}</p>
                    )}
                    {order.status === 'DELIVERED' && (
                      <p className="text-sm text-green-700 font-bold">Successfully completed!</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
