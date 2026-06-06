import React from 'react';
import { Link } from 'react-router-dom';

export default function Navbar({ user }) {
  const scrollToCart = () => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Logo & Delivery Toggle */}
          <div className="flex items-center space-x-6">
            <Link to="/" className="flex-shrink-0 flex items-center">
              <img src="/logo.png" alt="CampXpress Logo" className="h-8 w-auto mr-2 rounded" />
              <span className="font-black text-2xl text-orange-600 tracking-tighter uppercase italic">
                Camp<span className="text-red-600">Xpress</span>
              </span>
            </Link>
            
            {user?.role === 'STUDENT' && (
              <div className="hidden md:flex items-center bg-gray-100 rounded-full p-1 cursor-pointer">
                <span className="px-4 py-1 bg-white shadow rounded-full text-sm font-bold text-red-600">DELIVERY</span>
                <span className="px-4 py-1 text-sm font-bold text-gray-500">PICKUP</span>
              </div>
            )}
          </div>

          {/* Nav Links */}
          <div className="flex items-center space-x-6">
            
            <Link to="/profile" className="flex items-center text-sm font-bold text-gray-500 hover:text-orange-600 transition">
              <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
              {user?.name?.split(' ')[0] || 'My'} Profile
            </Link>

            {user?.role === 'STUDENT' && (
              <button onClick={scrollToCart} className="flex items-center text-sm font-bold text-gray-500 hover:text-orange-600 transition cursor-pointer">
                <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                CART
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
