import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Search, Plus, PackageOpen, CheckCircle2 } from 'lucide-react';

interface Product {
  _id: string;
  name: string;
  stock: number;
  category: string;
  sku: string;
}

export default function Warehouse() {
  const { user, token } = useAuth();
  const { socket } = useSocket();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Track inputs for each product ID
  const [restockInputs, setRestockInputs] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isAuthorized = user?.role === 'Admin' || user?.role === 'WarehouseManager';

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('/api/products', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setProducts(data);
        }
      } catch (err) {
        console.error('Failed to fetch products', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [token]);

  // Handle live stock updates from socket
  useEffect(() => {
    if (socket) {
      socket.on('stock_updated', (data: { productId: string, newStock: number }) => {
        setProducts(prev => prev.map(p => 
          p._id === data.productId ? { ...p, stock: data.newStock } : p
        ));
      });
      socket.on('product_created', (newProduct: Product) => {
        setProducts(prev => [...prev, newProduct]);
      });
    }
    return () => {
      if (socket) {
        socket.off('stock_updated');
        socket.off('product_created');
      }
    };
  }, [socket]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [products, searchQuery]);

  const handleInputChange = (productId: string, value: string) => {
    setRestockInputs(prev => ({ ...prev, [productId]: value }));
  };

  const handleRestock = async (productId: string) => {
    const quantityStr = restockInputs[productId];
    if (!quantityStr) return;
    
    const quantityToAdd = parseInt(quantityStr, 10);
    if (isNaN(quantityToAdd) || quantityToAdd <= 0) {
      setErrorMsg('Please enter a valid positive number');
      setTimeout(() => setErrorMsg(''), 3000);
      return;
    }

    setSubmittingId(productId);
    setErrorMsg('');
    
    try {
      const response = await fetch(`/api/products/${productId}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ quantityToAdd })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to update stock');
      }

      setSuccessMsg('Stock updated successfully!');
      setRestockInputs(prev => ({ ...prev, [productId]: '' })); // Clear input
      setTimeout(() => setSuccessMsg(''), 3000);
      
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred updating stock');
      setTimeout(() => setErrorMsg(''), 3000);
    } finally {
      setSubmittingId(null);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl shadow-sm border border-gray-100">
        <PackageOpen className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-700">Access Denied</h2>
        <p className="text-gray-500 mt-2">Only Admins and Warehouse Managers can access this module.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Warehouse Receiving</h1>
          <p className="text-gray-500 mt-1">Bulk update inventory for incoming shipments.</p>
        </div>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        {/* Status Messages */}
        <div className="relative">
          {successMsg && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-green-100 border border-green-300 text-green-800 px-4 py-2 rounded-lg shadow-md z-10 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-medium">{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-100 border border-red-300 text-red-800 px-4 py-2 rounded-lg shadow-md z-10 animate-in fade-in slide-in-from-top-2">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="p-6 border-b border-gray-100 bg-gray-50/50">
          <div className="relative max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by name or SKU..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-gray-200 text-gray-600 text-sm">
                <th className="py-4 px-6 font-semibold">SKU</th>
                <th className="py-4 px-6 font-semibold">Product Name</th>
                <th className="py-4 px-6 font-semibold text-center">Current Stock</th>
                <th className="py-4 px-6 font-semibold text-right">Receive Shipment (Qty)</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-gray-500">Loading catalog...</td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-gray-500">No products found.</td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product._id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs text-gray-500">{product.sku}</td>
                    <td className="py-4 px-6 font-medium text-gray-800">{product.name}</td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex items-center justify-center min-w-[3rem] px-2.5 py-1 rounded-full text-sm font-bold ${
                        product.stock > 10 ? 'bg-green-100 text-green-700' : 
                        product.stock > 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <input 
                          type="number" 
                          min="1"
                          placeholder="0"
                          value={restockInputs[product._id] || ''}
                          onChange={(e) => handleInputChange(product._id, e.target.value)}
                          className="w-24 px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                        />
                        <button 
                          onClick={() => handleRestock(product._id)}
                          disabled={!restockInputs[product._id] || submittingId === product._id}
                          className="flex items-center gap-1 bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-blue-300 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-4 h-4" />
                          {submittingId === product._id ? 'Saving...' : 'Add'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
