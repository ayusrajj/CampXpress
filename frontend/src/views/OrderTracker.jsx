import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

export default function OrderTracker() {
  const { orderId } = useParams();
  const [status, setStatus] = useState('FETCHING...');
  const [error, setError] = useState(null);

  useEffect(() => {
    // Poll the backend every 3 seconds for the live order status
    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/order/${orderId}`);
        if (!res.ok) {
          if (res.status === 404) throw new Error("Order not found.");
          throw new Error("Failed to fetch order status.");
        }
        const data = await res.json();
        setStatus(data.status);
      } catch (err) {
        setError(err.message);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, [orderId]);

  const getStepProgress = () => {
    switch (status) {
      case 'PLACED': return 1;
      case 'ACCEPTED': return 2;
      case 'PREPARING': return 3;
      case 'PACKED': return 4;
      case 'DISPATCHED': return 5;
      case 'DELIVERED': return 6;
      default: return 0;
    }
  };

  const progress = getStepProgress();
  const steps = ['Placed', 'Accepted', 'Preparing', 'Packed', 'Dispatched', 'Delivered'];

  return (
    <div className="w-full bg-[#fcf9f2] min-h-screen pt-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-[#e5dfd3]">
        {/* Header */}
        <div className="bg-[#502314] text-white p-8 text-center relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-sm font-bold tracking-widest text-orange-400 mb-2 uppercase">Live Tracking</h2>
            <h1 className="text-4xl font-black italic tracking-tight">Order {orderId}</h1>
            {error && <p className="text-red-400 mt-2 font-medium">{error}</p>}
          </div>
          {/* Flame graphics abstract */}
          <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-orange-600 rounded-full blur-3xl opacity-50"></div>
          <div className="absolute -top-10 -left-10 w-32 h-32 bg-red-600 rounded-full blur-3xl opacity-50"></div>
        </div>

        {/* Tracking Body */}
        <div className="p-8 md:p-12">
          <div className="flex justify-between items-center mb-12 relative">
            {/* Progress Line */}
            <div className="absolute top-1/2 left-0 w-full h-2 bg-[#f0ebe1] -z-10 rounded-full transform -translate-y-1/2"></div>
            <div 
              className="absolute top-1/2 left-0 h-2 bg-orange-500 -z-10 rounded-full transform -translate-y-1/2 transition-all duration-1000 ease-in-out"
              style={{ width: `${(progress - 1) * 20}%` }}
            ></div>

            {/* Steps */}
            {steps.map((step, index) => {
              const isCompleted = progress >= index + 1;
              const isCurrent = progress === index + 1;
              
              return (
                <div key={step} className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg transition-colors duration-500
                    ${isCompleted ? 'bg-orange-500 text-white shadow-lg' : 'bg-white border-2 border-[#e5dfd3] text-[#a99c92]'}
                    ${isCurrent ? 'ring-4 ring-orange-200 scale-110' : ''}
                  `}>
                    {isCompleted ? '✓' : index + 1}
                  </div>
                  <span className={`mt-3 text-sm font-bold ${isCurrent ? 'text-orange-600' : isCompleted ? 'text-[#502314]' : 'text-[#a99c92]'}`}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Status Message */}
          <div className="text-center bg-[#fcf9f2] rounded-2xl p-6 border border-[#e5dfd3]">
            <h3 className="text-2xl font-black text-[#502314] mb-2">
              {status === 'FETCHING...' ? 'Finding your order...' : 
               status === 'PLACED' ? "We've received your order!" :
               status === 'ACCEPTED' ? "Order accepted by store and driver!" :
               status === 'PREPARING' ? "Flame-grilling your meal!" :
               status === 'PACKED' ? "Bagged and ready to go!" :
               status === 'DISPATCHED' ? "Your food is on the way!" :
               status === 'DELIVERED' ? "Enjoy your meal!" : "Status Unknown"}
            </h3>
            <p className="text-[#887766] font-medium">
              {progress < 6 ? "We'll automatically update this page as your order progresses." : "Thank you for choosing CampXpress."}
            </p>
          </div>

          <div className="mt-8 text-center">
             <Link to="/student" className="text-orange-600 font-bold hover:underline">← Back to Menu</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
