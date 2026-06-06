import React, { useState, useEffect } from 'react';

export default function DeliveryDashboard({ user, setUser }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(user?.is_online || false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  // Fetch all orders from backend
  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) throw new Error('Could not fetch orders');
      const data = await res.json();
      setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (orderId, action, payload = {}) => {
    try {
      const options = { method: 'POST' };
      if (Object.keys(payload).length > 0) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(payload);
      }
      const res = await fetch(`/api/order/${orderId}/${action}`, options);
      if (!res.ok) throw new Error(`Could not complete action`);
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
        body: JSON.stringify({ delivery_agent_id: user.email, is_online: newStatus })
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

  // Filter orders
  const availableOrders = orders.filter(
    o => o.status === 'PLACED' && !o.agent_accepted
  );

  const myActiveOrders = orders.filter(
    o => o.delivery_agent_id === user.name && o.status !== 'DELIVERED'
  );

  const myCompletedOrders = orders.filter(
    o => o.delivery_agent_id === user.name && o.status === 'DELIVERED'
  );

  // Dynamic store name from store_id (format: "Hostel_TYPE")
  const getStoreName = (storeId) => {
    if (!storeId) return 'Campus Store';
    const parts = storeId.split('_');
    if (parts.length >= 2) {
      const hostel = parts[0];
      const type = parts.slice(1).join('_');
      const typeNames = {
        'CANTEEN': 'Canteen',
        'JUICE_CENTRE': 'Juice Centre',
        'STATIONERY': 'Stationery'
      };
      return `${hostel} ${typeNames[type] || type}`;
    }
    // Fallback for old store IDs
    switch (storeId) {
      case 's1': return 'Kapili Juice Centre';
      case 's2': return 'Siang Stationery';
      case 's3': return 'Kameng Canteen';
      default: return storeId;
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 bg-[#fcf9f2] min-h-screen">
      {/* Top Welcome Panel */}
      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-700 to-emerald-950 rounded-3xl p-8 text-white shadow-xl">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-emerald-500 rounded-full opacity-20 blur-3xl"></div>
        <div className="flex items-center justify-between relative z-10">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Delivery Agent Console</h1>
            <p className="mt-2 text-emerald-200">
              Agent: <span className="font-semibold text-white">{user?.name}</span> • Mode: <span className="font-semibold text-white">{user?.delivery_mode || 'WALK'}</span>
            </p>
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
            You are currently <strong>OFFLINE</strong>. Go Online to start accepting delivery jobs.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: My Active Dispatches */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            My Active Dispatches
          </h2>
          <hr className="border-slate-100" />

          {loading ? (
            <div className="text-slate-400 text-center py-8">Loading dispatches...</div>
          ) : myActiveOrders.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400">
              <p className="font-semibold">No claimed deliveries</p>
              <p className="text-sm">Claim an order from the available jobs list to start delivering.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myActiveOrders.map(order => (
                <div key={order.order_id} className="p-5 bg-emerald-50/50 border border-emerald-100/60 rounded-2xl space-y-4 transition duration-200">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-sm font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-lg">
                      {order.order_id}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                      {order.status === 'PACKED' ? 'Ready for Pickup' : order.status}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm text-slate-600">
                    <p><span className="font-semibold text-slate-800">Pick up from:</span> {getStoreName(order.store_id)}</p>
                    <p><span className="font-semibold text-slate-800">Deliver to:</span> {order.delivery_location}</p>
                    <p><span className="font-semibold text-slate-800">Items:</span> {order.items_desc}</p>
                  </div>

                  <div className="flex flex-col gap-3">
                    {order.status === 'PLACED' && (
                      <p className="text-sm text-slate-500 italic">Waiting for store manager to accept...</p>
                    )}
                    {(order.status === 'ACCEPTED' || order.status === 'PREPARING') && (
                      <p className="text-sm text-slate-500 italic">Waiting for store to pack the order...</p>
                    )}
                    {order.status === 'PACKED' && !order.agent_picked_up && (
                      <button
                        onClick={() => handleAction(order.order_id, 'agent_pickup')}
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition"
                      >
                        Confirm Pick Up
                      </button>
                    )}
                    {order.status === 'PACKED' && order.agent_picked_up && (
                      <p className="text-sm text-slate-500 italic">Waiting for store to confirm dispatch...</p>
                    )}
                    {order.status === 'DISPATCHED' && (
                      <button
                        onClick={() => handleAction(order.order_id, 'deliver')}
                        className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition"
                      >
                        Mark as Delivered
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Available Jobs Board */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              Available Campus Deliveries
            </h2>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-amber-100 text-amber-800 rounded-full">
              {availableOrders.length} Available
            </span>
          </div>
          <hr className="border-slate-100" />

          {!isOnline ? (
            <div className="text-center py-12 bg-red-50 rounded-2xl border border-dashed border-red-200 text-red-400">
              <p className="font-semibold">You are Offline</p>
              <p className="text-sm">Go Online to see and accept delivery jobs.</p>
            </div>
          ) : loading ? (
            <div className="text-slate-400 text-center py-8">Loading jobs...</div>
          ) : availableOrders.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400">
              <p className="font-semibold">All quiet right now</p>
              <p className="text-sm">New student orders will appear here for you to claim immediately.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[450px] overflow-y-auto pr-2">
              {availableOrders.map(order => (
                <div key={order.order_id} className="p-5 bg-slate-50 hover:bg-slate-100/70 border border-slate-100 rounded-2xl space-y-3 transition duration-150">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-sm font-bold text-slate-700 bg-white border px-3 py-1 rounded-lg">
                      {order.order_id}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Status: {order.status}
                    </span>
                  </div>

                  <div className="space-y-1 text-sm text-slate-600">
                    <p><span className="font-medium text-slate-800">Store:</span> {getStoreName(order.store_id)}</p>
                    <p><span className="font-medium text-slate-800">Destination:</span> {order.delivery_location}</p>
                    <p><span className="font-medium text-slate-800">Items:</span> {order.items_desc}</p>
                  </div>

                  <button
                    onClick={() => handleAction(order.order_id, 'agent_accept', { delivery_agent_id: user.name })}
                    className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition"
                  >
                    Accept Job
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
