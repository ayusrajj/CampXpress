import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Profile({ user, onLogout }) {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const handleBack = () => {
    navigate(-1);
  };

  useEffect(() => {
    if (!user) return;

    let userId = user.name;
    if (user.role === 'VENDOR') {
      userId = `${user.hostel}_${user.store_type}`;
    }

    fetch(`/api/history?user_id=${encodeURIComponent(userId)}&role=${user.role}`)
      .then(res => res.json())
      .then(data => setHistory(data))
      .catch(err => console.error("Failed to load history", err));
  }, [user]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#fcf9f2] py-12 px-4">
      <div className="max-w-4xl mx-auto">
        
        <button 
          onClick={handleBack}
          className="mb-6 flex items-center text-sm font-bold text-gray-500 hover:text-orange-600 transition"
        >
          ← Back
        </button>

        <div className="bg-white rounded-3xl shadow-xl border border-[#e5dfd3] overflow-hidden mb-8">
          
          <div className="bg-[#502314] p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500 rounded-full blur-3xl opacity-20 -translate-y-1/2 translate-x-1/2"></div>
            <div className="relative z-10 flex items-center space-x-6">
              {user.picture ? (
                <img src={user.picture} alt="Profile" className="w-24 h-24 rounded-full border-4 border-white shadow-lg" />
              ) : (
                <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg bg-orange-100 flex items-center justify-center text-orange-600 font-black text-4xl">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="text-white">
                <h1 className="text-3xl font-black tracking-tight">{user.name}</h1>
                <p className="text-orange-200 font-medium">{user.email}</p>
                <div className="mt-2 inline-block px-3 py-1 bg-orange-500 text-white text-xs font-bold rounded-full uppercase tracking-wider">
                  {user.role.replace('_', ' ')}
                </div>
              </div>
            </div>
          </div>

          <div className="p-8 space-y-8">
            <div>
              <h2 className="text-lg font-black text-slate-800 border-b border-gray-100 pb-2 mb-4">Account Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {user.role === 'STUDENT' && (
                  <>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Hostel</p>
                      <p className="font-medium text-slate-800">{user.hostel}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Room Number</p>
                      <p className="font-medium text-slate-800">{user.roomNo || user.room_no}</p>
                    </div>
                  </>
                )}
                
                {user.role !== 'STUDENT' && (
                  <>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Phone Number</p>
                      <p className="font-medium text-slate-800">{user.phone}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Address</p>
                      <p className="font-medium text-slate-800">{user.defaultAddress || user.full_address || 'N/A'}</p>
                    </div>
                  </>
                )}
                {user.role === 'DELIVERY_AGENT' && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Delivery Mode</p>
                    <p className="font-medium text-slate-800">{user.delivery_mode || 'WALK'}</p>
                  </div>
                )}
                {user.role === 'VENDOR' && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Store Type</p>
                    <p className="font-medium text-slate-800">{user.store_type || 'CANTEEN'}</p>
                  </div>
                )}
                {(user.role === 'VENDOR' || user.role === 'DELIVERY_AGENT') && (
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Status</p>
                    <p className={`font-bold ${user.is_online ? 'text-green-600' : 'text-red-500'}`}>
                      {user.is_online ? 'Online' : 'Offline'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100">
              <button 
                onClick={handleLogout}
                className="w-full md:w-auto px-8 py-3 bg-red-50 text-red-600 font-bold rounded-xl hover:bg-red-100 transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* Order History Section */}
        <div className="bg-white rounded-3xl shadow-xl border border-[#e5dfd3] p-8">
          <h2 className="text-xl font-black text-slate-800 mb-6 flex items-center">
            Order History
          </h2>
          
          {history.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <p className="text-slate-500 font-medium">No past orders found.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
              {history.map((order) => (
                <div key={order.order_id} className="border border-slate-100 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between hover:shadow-md transition bg-slate-50">
                  <div>
                    <p className="font-black text-[#502314]">{order.order_id}</p>
                    <p className="text-sm text-slate-500 mt-1">
                      <span className="font-bold">Location:</span> {order.delivery_location}
                    </p>
                    <p className="text-xs text-slate-400 mt-2">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <div className="mt-4 md:mt-0 flex flex-col items-start md:items-end">
                    <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider
                      ${order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' : 
                        order.status === 'PLACED' ? 'bg-blue-100 text-blue-700' : 
                        order.status === 'CANCELLED' ? 'bg-red-100 text-red-700' :
                        'bg-orange-100 text-orange-700'}`}
                    >
                      {order.status}
                    </span>
                    {user.role !== 'STUDENT' && (
                      <p className="text-xs text-slate-400 mt-2">Student: {order.student_id}</p>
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
