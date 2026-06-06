import { useState, useEffect } from 'react';

export function useInventory(itemId) {
  const [stock, setStock] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!itemId) return;

    let isMounted = true;
    setLoading(true);
    
    fetch(`/api/inventory/${itemId}`)
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch stock');
        return res.json();
      })
      .then(data => {
        if (isMounted) {
          setStock(data.stock);
          setError(null);
        }
      })
      .catch(err => {
        if (isMounted) setError(err.message);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [itemId]);

  return { stock, loading, error };
}
