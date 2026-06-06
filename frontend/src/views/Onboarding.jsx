import React, { useState } from 'react';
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
  { value: 'STATIONERY', label: 'Stationery Shop' },
];

const DELIVERY_MODES = [
  { value: 'WALK', label: 'By Walk' },
  { value: 'CYCLE', label: 'By Cycle' },
  { value: 'BIKE', label: 'By Bike' },
];

export default function Onboarding({ user, setUser }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = role selection, 2 = details form
  const [role, setRole] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Shared fields
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [aadhaar, setAadhaar] = useState('');

  // Student fields
  const [hostel, setHostel] = useState('');
  const [roomNo, setRoomNo] = useState('');

  // Delivery Agent fields
  const [deliveryMode, setDeliveryMode] = useState('');

  // Store Manager fields
  const [storeHostel, setStoreHostel] = useState('');
  const [storeType, setStoreType] = useState('');

  const handleRoleSelect = (selectedRole) => {
    setRole(selectedRole);
    setStep(2);
  };

  const isFormValid = () => {
    if (role === 'STUDENT') return hostel && roomNo;
    if (role === 'DELIVERY_AGENT') return name && phone && fullAddress && aadhaar && deliveryMode;
    if (role === 'VENDOR') return name && phone && storeHostel && storeType && fullAddress && aadhaar;
    return false;
  };

  const handleSubmit = async () => {
    if (!isFormValid()) return;
    setSubmitting(true);
    setError(null);

    const payload = {
      google_sub: user.googleSub,
      email: user.email,
      password: user.password,
      name,
      role,
      // Student
      hostel: role === 'STUDENT' ? hostel : (role === 'VENDOR' ? storeHostel : null),
      room_no: role === 'STUDENT' ? roomNo : null,
      // Shared professional fields
      phone: role !== 'STUDENT' ? phone : null,
      full_address: role !== 'STUDENT' ? fullAddress : null,
      aadhaar: role !== 'STUDENT' ? aadhaar : null,
      // Delivery Agent
      delivery_mode: role === 'DELIVERY_AGENT' ? deliveryMode : null,
      // Store Manager
      store_type: role === 'VENDOR' ? storeType : null,
    };

    try {
      const res = await fetch('/api/user/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Registration failed. Please try again.');

      const fullUser = {
        ...user,
        name,
        role,
        hostel: payload.hostel,
        roomNo: payload.room_no,
        phone: payload.phone,
        full_address: payload.full_address,
        aadhaar: payload.aadhaar,
        delivery_mode: payload.delivery_mode,
        store_type: payload.store_type
      };

      setUser(fullUser);
      sessionStorage.setItem('campxpress_user', JSON.stringify(fullUser));

      if (role === 'STUDENT') navigate('/student');
      else if (role === 'VENDOR') navigate('/vendor');
      else if (role === 'DELIVERY_AGENT') navigate('/delivery');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return <div className="p-8 text-center text-[#887766]">Please login first.</div>;

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#fcf9f2] px-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full border border-[#e5dfd3] overflow-hidden">
        {/* Header */}
        <div className="bg-[#502314] text-white p-8 text-center relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-600 rounded-full blur-3xl opacity-40"></div>
          <div className="relative z-10">
            <p className="text-orange-400 text-sm font-bold tracking-widest uppercase mb-1">
              {step === 1 ? 'Step 1 of 2' : 'Step 2 of 2'}
            </p>
            <h2 className="text-3xl font-black italic tracking-tight">
              {step === 1 ? 'Choose Your Role' : 'Complete Your Profile'}
            </h2>
            <div className="mt-4 flex items-center justify-center space-x-3">
              {user.picture && <img src={user.picture} alt="" className="w-10 h-10 rounded-full border-2 border-orange-400" />}
              <div className="text-left">
                <p className="font-bold text-sm">{user.name}</p>
                <p className="text-orange-300 text-xs">{user.email}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium mb-6">
              {error}
            </div>
          )}

          {/* Step 1: Role Selection */}
          {step === 1 && (
            <div className="space-y-4">
              <button
                onClick={() => handleRoleSelect('STUDENT')}
                className="w-full p-5 bg-[#fcf9f2] border-2 border-[#e5dfd3] rounded-2xl text-left hover:border-orange-400 hover:bg-orange-50 transition group"
              >
                <div className="flex items-center space-x-4">
                  <div>
                    <p className="font-bold text-[#502314] text-lg group-hover:text-orange-600">Student / Customer</p>
                    <p className="text-sm text-[#887766]">Order food, stationery & more from your hostel</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleRoleSelect('DELIVERY_AGENT')}
                className="w-full p-5 bg-[#fcf9f2] border-2 border-[#e5dfd3] rounded-2xl text-left hover:border-orange-400 hover:bg-orange-50 transition group"
              >
                <div className="flex items-center space-x-4">
                  <div>
                    <p className="font-bold text-[#502314] text-lg group-hover:text-orange-600">Delivery Agent</p>
                    <p className="text-sm text-[#887766]">Deliver orders across campus & earn</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleRoleSelect('VENDOR')}
                className="w-full p-5 bg-[#fcf9f2] border-2 border-[#e5dfd3] rounded-2xl text-left hover:border-orange-400 hover:bg-orange-50 transition group"
              >
                <div className="flex items-center space-x-4">
                  <div>
                    <p className="font-bold text-[#502314] text-lg group-hover:text-orange-600">Store Manager</p>
                    <p className="text-sm text-[#887766]">Manage your canteen, juice centre, or stationery shop</p>
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Step 2: Role-specific form */}
          {step === 2 && (
            <div className="space-y-5">
              <button onClick={() => setStep(1)} className="text-orange-600 font-bold text-sm hover:underline mb-2">
                ← Change Role ({role === 'STUDENT' ? 'Student' : role === 'VENDOR' ? 'Store Manager' : 'Delivery Agent'})
              </button>

              {/* STUDENT FORM */}
              {role === 'STUDENT' && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Your Name</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)}
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Hostel / Location</label>
                    <select value={hostel} onChange={e => setHostel(e.target.value)}
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    >
                      <option value="">-- Select Hostel --</option>
                      {HOSTELS.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Room Number</label>
                    <input type="text" value={roomNo} onChange={e => setRoomNo(e.target.value)}
                      placeholder="e.g. B-214"
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                </>
              )}

              {/* DELIVERY AGENT FORM */}
              {role === 'DELIVERY_AGENT' && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Full Name</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)}
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Phone Number</label>
                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Full Address</label>
                    <input type="text" value={fullAddress} onChange={e => setFullAddress(e.target.value)}
                      placeholder="e.g. Kameng Hostel, Room B-214"
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Aadhaar Number</label>
                    <input type="text" value={aadhaar} onChange={e => setAadhaar(e.target.value)}
                      placeholder="e.g. 1234 5678 9012"
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Mode of Delivery</label>
                    <div className="grid grid-cols-3 gap-3">
                      {DELIVERY_MODES.map(mode => (
                        <button key={mode.value} onClick={() => setDeliveryMode(mode.value)}
                          className={`p-3 rounded-xl border-2 font-bold text-sm transition ${
                            deliveryMode === mode.value
                              ? 'border-orange-500 bg-orange-50 text-orange-700'
                              : 'border-[#e5dfd3] bg-[#fcf9f2] text-[#887766] hover:border-orange-300'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* STORE MANAGER FORM */}
              {role === 'VENDOR' && (
                <>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Full Name</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)}
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Phone Number</label>
                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Hostel Location</label>
                    <select value={storeHostel} onChange={e => setStoreHostel(e.target.value)}
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    >
                      <option value="">-- Select Hostel --</option>
                      {HOSTELS.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Store Type</label>
                    <div className="grid grid-cols-3 gap-3">
                      {STORE_TYPES.map(st => (
                        <button key={st.value} onClick={() => setStoreType(st.value)}
                          className={`p-3 rounded-xl border-2 font-bold text-sm transition ${
                            storeType === st.value
                              ? 'border-orange-500 bg-orange-50 text-orange-700'
                              : 'border-[#e5dfd3] bg-[#fcf9f2] text-[#887766] hover:border-orange-300'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Full Address</label>
                    <input type="text" value={fullAddress} onChange={e => setFullAddress(e.target.value)}
                      placeholder="e.g. Near Kameng Gate"
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[#502314] mb-2">Aadhaar Number</label>
                    <input type="text" value={aadhaar} onChange={e => setAadhaar(e.target.value)}
                      placeholder="e.g. 1234 5678 9012"
                      className="w-full p-3 border border-[#e5dfd3] rounded-xl bg-[#fcf9f2] focus:ring-2 focus:ring-orange-400 focus:outline-none font-medium"
                    />
                  </div>
                </>
              )}

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={!isFormValid() || submitting}
                className={`w-full py-4 rounded-xl font-bold text-lg transition ${
                  isFormValid() && !submitting
                    ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg hover:-translate-y-0.5'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {submitting ? (
                  <span className="flex items-center justify-center space-x-2">
                    <span className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></span>
                    <span>Saving...</span>
                  </span>
                ) : (
                  'Complete Registration'
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
