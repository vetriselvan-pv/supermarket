import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Users, Package, ShoppingCart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

interface Product {
  _id: string;
  stock: number;
  reorderLevel?: number;
}

interface Order {
  _id: string;
  totalAmount: number;
  grandTotal: number;
  items: any[];
  createdAt: string;
}

interface Activity {
  id: string;
  action: string;
  detail: string;
  time: Date;
}

export default function Dashboard() {
  const { token } = useAuth();
  const { socket } = useSocket();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, orderRes] = await Promise.all([
          fetch('/api/products', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/orders', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        
        if (prodRes.ok && orderRes.ok) {
          const prods = await prodRes.json();
          const ords = await orderRes.json();
          setProducts(prods);
          setOrders(ords);

          // Populate initial activities from recent orders
          const initialActivities = ords.slice(0, 10).map((o: Order) => ({
            id: o._id,
            action: 'Checkout Completed',
            detail: `${o.items.length} items sold for ₹${o.grandTotal.toFixed(2)}`,
            time: new Date(o.createdAt)
          }));
          setActivities(initialActivities);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  // Listen for real-time events
  useEffect(() => {
    if (socket) {
      socket.on('stock_updated', (data: { productId: string, newStock: number, reason: string }) => {
        setProducts(prev => prev.map(p => p._id === data.productId ? { ...p, stock: data.newStock } : p));
        
        if (data.reason === 'Warehouse Restock') {
          addActivity('Stock Received', `Inventory increased for product ID ${data.productId.slice(-4)}`);
        }
      });

      socket.on('product_created', (newProduct: any) => {
        setProducts(prev => [...prev, newProduct]);
        addActivity('New Product', `${newProduct.name} added to catalog`);
      });

      socket.on('order_created', (newOrder: Order) => {
        setOrders(prev => [newOrder, ...prev]);
        addActivity('Checkout Completed', `${newOrder.items.length} items sold for ₹${newOrder.grandTotal.toFixed(2)}`);
      });
    }

    return () => {
      if (socket) {
        socket.off('stock_updated');
        socket.off('product_created');
        socket.off('order_created');
      }
    };
  }, [socket]);

  const addActivity = (action: string, detail: string) => {
    setActivities(prev => [
      { id: Math.random().toString(), action, detail, time: new Date() },
      ...prev
    ].slice(0, 10)); // Keep only last 10
  };

  // Calculate metrics
  const totalRevenue = orders.reduce((sum, order) => sum + order.grandTotal, 0);
  const totalProducts = products.length;
  const activeUsers = 42; // Hardcoded for now unless we add user tracking
  const lowStockCount = products.filter(p => p.stock < (p.reorderLevel || 10)).length;

  const timeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
      
      {loading ? (
        <div className="flex justify-center py-12 text-gray-500">Loading metrics...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <DashboardCard 
              title="Total Sales" 
              value={`₹${totalRevenue.toFixed(2)}`} 
              icon={<ShoppingCart className="w-8 h-8 text-blue-500" />} 
            />
            <DashboardCard 
              title="Total Products" 
              value={totalProducts.toString()} 
              icon={<Package className="w-8 h-8 text-green-500" />} 
            />
            <DashboardCard 
              title="Active Users" 
              value={activeUsers.toString()} 
              icon={<Users className="w-8 h-8 text-purple-500" />} 
            />
            <DashboardCard 
              title="Low Stock Items" 
              value={lowStockCount.toString()} 
              icon={<LayoutDashboard className={`w-8 h-8 ${lowStockCount > 0 ? 'text-red-500' : 'text-gray-400'}`} />} 
              isWarning={lowStockCount > 0}
            />
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mt-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Live Activity Stream</h2>
              <div className="flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                <span className="text-xs text-gray-500 font-medium tracking-wide uppercase">Live Sync</span>
              </div>
            </div>
            
            <div className="space-y-4">
              {activities.length === 0 ? (
                <div className="text-gray-500 text-center py-8">No recent activity</div>
              ) : (
                activities.map(act => (
                  <ActivityRow key={act.id} action={act.action} detail={act.detail} time={timeAgo(act.time)} />
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function DashboardCard({ title, value, icon, isWarning = false }: { title: string, value: string, icon: React.ReactNode, isWarning?: boolean }) {
  return (
    <div className={`bg-white p-6 rounded-xl shadow-sm border ${isWarning ? 'border-red-200 bg-red-50/20' : 'border-gray-100'} flex items-center justify-between transition-colors`}>
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      </div>
      <div className={`${isWarning ? 'bg-red-50' : 'bg-gray-50'} p-3 rounded-lg`}>
        {icon}
      </div>
    </div>
  );
}

function ActivityRow({ action, detail, time }: { action: string, detail: string, time: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors -mx-4 px-4 rounded-lg">
      <div>
        <p className="text-sm font-semibold text-gray-800">{action}</p>
        <p className="text-xs text-gray-500 mt-0.5">{detail}</p>
      </div>
      <span className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-1 rounded-md">{time}</span>
    </div>
  );
}
