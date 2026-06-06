import React, { useState, useEffect } from 'react';
import { useOrder } from '../hooks/useOrder';
import { useNavigate } from 'react-router-dom';

const HOSTELS = [
  'Kameng', 'Barak', 'Siang', 'Kapili', 'Manas', 'Dihing', 'Umiam',
  'Lohit', 'Brahmaputra', 'Disang', 'Dhansiri', 'Subansiri',
  'Married Scholar', 'Core 1', 'Core 2', 'Core 3', 'Core 4', 'Core 5',
  'Lecture Hall Complex', 'Library', 'Admin Block'
];

const STORE_TYPES = [
  { value: 'CANTEEN', label: 'Canteen' },
  { value: 'JUICE_CENTRE', label: 'Juice Centre' },
  { value: 'STATIONERY', label: 'Stationery' },
];

import { PRODUCTS_BY_TYPE } from '../utils/catalog';

export default function StudentMenu({ user }) {
  const [selectedHostel, setSelectedHostel] = useState(user?.hostel || 'Kameng');
  const [deliveryLocation, setDeliveryLocation] = useState(`${user?.hostel || ''} ${user?.roomNo ? 'Room ' + user.roomNo : ''}`.trim());
  const [selectedStoreType, setSelectedStoreType] = useState('CANTEEN');
  const [cart, setCart] = useState({});
  const [storeStatuses, setStoreStatuses] = useState([]);
  const [stockMap, setStockMap] = useState({});
  
  const currentStoreId = `${selectedHostel}_${selectedStoreType}`;
  const { placeOrder, loading: orderLoading, error } = useOrder();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/store_status');
        if (res.ok) {
          const data = await res.json();
          setStoreStatuses(data);
        }
      } catch (err) {
        console.error('Failed to fetch store status', err);
      }
    };
    
    const fetchStock = async () => {
      try {
        const res = await fetch(`/api/inventory/store/${currentStoreId}`);
        if (res.ok) {
          const data = await res.json();
          setStockMap(data || {});
        }
      } catch (err) {
        console.error('Failed to fetch store stock', err);
      }
    };

    fetchStatus();
    fetchStock();
    const intervalId = setInterval(() => {
      fetchStatus();
      fetchStock();
    }, 5000);
    return () => clearInterval(intervalId);
  }, [currentStoreId]);

  // Get status for a specific hostel + store_type
  const getStoreStatus = (hostel, storeType) => {
    const match = storeStatuses.find(
      s => s.hostel === hostel && s.store_type === storeType
    );
    if (!match) return 'CLOSED';
    return match.is_online ? 'ONLINE' : 'OFFLINE';
  };

  const currentStatus = getStoreStatus(selectedHostel, selectedStoreType);
  const isStoreOnline = currentStatus === 'ONLINE';

  const addToCart = (productId) => {
    if (!isStoreOnline) return;
    setCart(prev => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }));
  };

  const removeFromCart = (productId) => {
    if (!isStoreOnline) return;
    setCart(prev => {
      const newCount = Math.max(0, (prev[productId] || 0) - 1);
      if (newCount === 0) {
        const newState = { ...prev };
        delete newState[productId];
        return newState;
      }
      return { ...prev, [productId]: newCount };
    });
  };

  const handleOrderSubmit = async () => {
    if (!isStoreOnline) return;
    const activeItems = Object.entries(cart).map(([id, quantity]) => {
      const product = (PRODUCTS_BY_TYPE[selectedStoreType] || []).find(p => p.id === id);
      return { ...product, quantity };
    });
    if (activeItems.length === 0) return;

    try {
      const result = await placeOrder(user.name, currentStoreId, activeItems, deliveryLocation || 'Campus Common Area');
      if (result && result.order_id) {
        navigate(`/track/${result.order_id}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const totalItems = Object.values(cart).reduce((a, b) => a + b, 0);
  const totalPrice = Object.entries(cart).reduce((acc, [id, qty]) => {
    const product = (PRODUCTS_BY_TYPE[selectedStoreType] || []).find(p => p.id === id);
    return acc + (product ? product.price * qty : 0);
  }, 0);

  const storeTypeName = {
    'CANTEEN': 'Canteen',
    'JUICE_CENTRE': 'Juice Centre',
    'STATIONERY': 'Stationery Shop'
  };

  return (
    <div className="w-full bg-[#fcf9f2] min-h-screen pb-32">
      <div className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Delivering to</p>
              <input 
                type="text" 
                value={deliveryLocation}
                onChange={(e) => setDeliveryLocation(e.target.value)}
                placeholder="Enter delivery location"
                className="font-bold text-sm text-slate-800 bg-transparent border-b border-gray-300 focus:border-orange-500 focus:outline-none w-48"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Select Hostel Store</p>
              <select 
                value={selectedHostel}
                onChange={(e) => setSelectedHostel(e.target.value)}
                className="font-extrabold text-lg text-slate-800 bg-transparent border-none focus:outline-none cursor-pointer pr-4"
              >
                {HOSTELS.map(h => (
                  <option key={h} value={h}>{h} Hostel</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {STORE_TYPES.map(st => {
              const status = getStoreStatus(selectedHostel, st.value);
              const isActive = selectedStoreType === st.value;
              const isDisabled = status !== 'ONLINE';
              
              return (
                <button 
                  key={st.value}
                  onClick={() => setSelectedStoreType(st.value)}
                  className={`relative px-5 py-2.5 rounded-full font-bold text-sm whitespace-nowrap transition flex items-center gap-2
                    ${isActive 
                      ? (status === 'ONLINE' ? 'bg-orange-600 text-white shadow-md' : 'bg-slate-500 text-white shadow-md')
                      : (isDisabled ? 'bg-slate-100 text-slate-400 cursor-default' : 'bg-slate-100 hover:bg-slate-200 text-slate-700')
                    }`}
                >
                  {st.label}
                  <span className={`inline-block w-2 h-2 rounded-full ${
                    status === 'ONLINE' ? 'bg-green-400 animate-pulse' :
                    status === 'OFFLINE' ? 'bg-yellow-400' :
                    'bg-red-400'
                  }`}></span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="w-full h-[240px] bg-gradient-to-r from-yellow-400 to-amber-500 relative overflow-hidden flex items-center justify-between px-10 md:px-20 mb-8">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white rounded-full opacity-10 blur-2xl"></div>
        <div>
          <h2 className="text-[#502314] font-black text-4xl md:text-5xl italic uppercase tracking-tighter">
            IITG Flash Deliveries
          </h2>
          <p className="text-white text-lg font-bold mt-2 bg-[#502314] w-max px-3 py-0.5 rounded">10 MINS DELIVERY</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6">
        <div className={`mb-6 p-4 rounded-2xl flex items-center justify-between ${
          currentStatus === 'ONLINE' 
            ? 'bg-green-50 border border-green-200' 
            : currentStatus === 'OFFLINE' 
            ? 'bg-yellow-50 border border-yellow-200' 
            : 'bg-red-50 border border-red-200'
        }`}>
          <div>
            <h3 className="font-extrabold text-lg" style={{ color: currentStatus === 'ONLINE' ? '#166534' : currentStatus === 'OFFLINE' ? '#854d0e' : '#991b1b' }}>
              {selectedHostel} {storeTypeName[selectedStoreType]}
            </h3>
            <p className={`text-xs font-medium ${
              currentStatus === 'ONLINE' ? 'text-green-700' : currentStatus === 'OFFLINE' ? 'text-yellow-700' : 'text-red-700'
            }`}>
              {currentStatus === 'ONLINE' && 'Store is open — place your order!'}
              {currentStatus === 'OFFLINE' && 'Store is currently offline — the vendor is not taking orders right now.'}
              {currentStatus === 'CLOSED' && 'Closed Store — no vendor has registered for this store yet.'}
            </p>
          </div>
        </div>

        {isStoreOnline ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {(PRODUCTS_BY_TYPE[selectedStoreType] || []).map(product => {
              const count = cart[product.id] || 0;
              const isOutOfStock = (stockMap || {})[product.id] === 0 || (stockMap || {})[product.id] === undefined;
              
              return (
                <div key={product.id} className={`group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100 flex flex-col ${isOutOfStock ? 'opacity-50 grayscale' : ''}`}>
                  <div className="h-48 overflow-hidden relative">
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      className={`w-full h-full object-cover transition-transform duration-500 ${!isOutOfStock && 'group-hover:scale-110'}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                    <p className="absolute bottom-4 left-4 text-white font-bold text-xl drop-shadow-md">₹{product.price}</p>
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-sm">
                        <span className="bg-red-500 text-white px-4 py-2 rounded-xl font-bold uppercase tracking-widest text-sm shadow-xl transform -rotate-12 border-2 border-red-400">Out of Stock</span>
                      </div>
                    )}
                  </div>
                  <div className="p-6 flex flex-col flex-grow">
                    <h3 className="font-bold text-xl text-slate-800 mb-2">{product.name}</h3>
                    <p className="text-sm text-slate-500 mb-6 flex-grow">{product.description}</p>
                    
                    {!isOutOfStock ? (
                      count === 0 ? (
                        <button 
                          disabled={!isStoreOnline}
                          onClick={() => addToCart(product.id)}
                          className="w-full py-3 rounded-xl font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed
                            bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-200"
                        >
                          Add to Cart
                        </button>
                      ) : (
                        <div className="flex items-center justify-between bg-amber-50 rounded-xl p-1 border border-amber-200 shadow-sm">
                          <button 
                            disabled={!isStoreOnline}
                            onClick={() => removeFromCart(product.id)}
                            className="w-10 h-10 flex items-center justify-center rounded-lg bg-white text-amber-700 font-bold hover:bg-amber-100 transition disabled:opacity-50"
                          >-</button>
                          <span className="font-bold text-amber-900 w-8 text-center">{count}</span>
                          <button 
                            disabled={!isStoreOnline}
                            onClick={() => addToCart(product.id)}
                            className="w-10 h-10 flex items-center justify-center rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 transition shadow-sm disabled:opacity-50"
                          >+</button>
                        </div>
                      )
                    ) : (
                      <button 
                        disabled
                        className="w-full py-3 rounded-xl font-bold bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                      >
                        Unavailable
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200 shadow-sm">
            <h3 className="text-2xl font-black text-slate-600 mb-2">
              {currentStatus === 'OFFLINE' ? 'Store is Offline' : 'Store Not Available'}
            </h3>
            <p className="text-slate-400 font-medium max-w-md mx-auto">
              {currentStatus === 'OFFLINE' 
                ? `The ${storeTypeName[selectedStoreType]} at ${selectedHostel} Hostel is temporarily offline. The vendor will be back soon!`
                : `No vendor has registered the ${storeTypeName[selectedStoreType]} at ${selectedHostel} Hostel yet. Check other hostels or try a different store type.`
              }
            </p>
          </div>
        )}
      </div>

      {/* Sticky Bottom Cart bar */}
      {totalItems > 0 && currentStatus === 'ONLINE' && (
        <div className="fixed bottom-0 w-full bg-white border-t border-slate-200 p-4 shadow-[0_-10px_40px_rgba(0,0,0,0.08)] z-50 animate-slide-up">
          <div className="max-w-7xl mx-auto flex justify-between items-center px-6">
            {error && <div className="absolute -top-10 left-0 w-full text-center text-white text-sm font-bold bg-red-500 py-1">{error}</div>}
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{totalItems} Item{totalItems > 1 ? 's' : ''}</p>
              <p className="text-2xl font-black text-[#502314]">₹{totalPrice}</p>
            </div>
            <button 
              onClick={handleOrderSubmit}
              disabled={orderLoading}
              className={`px-10 py-4 rounded-full font-bold text-white shadow-lg transition flex items-center space-x-2 text-lg uppercase tracking-tight
                ${orderLoading ? 'bg-slate-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700 hover:-translate-y-0.5'}`}
            >
              <span>{orderLoading ? 'Processing...' : 'Place Order'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
