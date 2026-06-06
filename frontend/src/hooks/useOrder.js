import { useState } from 'react';

export function useOrder() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [orderId, setOrderId] = useState(null);

  const placeOrder = async (studentId, storeId, items, deliveryLocation) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: studentId,
          store_id: storeId,
          delivery_location: deliveryLocation,
          items: items
        })
      });

      if (!response.ok) {
        if (response.status === 422) {
          throw new Error('Insufficient stock or item unavailable');
        }
        throw new Error('Failed to place order');
      }

      const data = await response.json();
      setOrderId(data.order_id);
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { placeOrder, loading, error, orderId };
}
