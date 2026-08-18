import { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import {
  ShoppingCart,
  Plus,
  Minus,
  Search,
  Trash2,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Clock
} from "lucide-react";

interface Product {
  _id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  sku: string;
  barcode?: string;
  taxPercentage?: number;
}

interface CartItem extends Product {
  cartQuantity: number;
}

export default function Billing() {
  const { token } = useAuth();
  const { socket } = useSocket();
  
  // Data States
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  
  // Shift States
  const [activeShift, setActiveShift] = useState<any>(null);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [openingFloat, setOpeningFloat] = useState<number>(0);

  // Cart & Order States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [heldBills, setHeldBills] = useState<CartItem[][]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [discountTotal, setDiscountTotal] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [categories, setCategories] = useState<string[]>([]);
  
  // UI States
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const discountInputRef = useRef<HTMLInputElement>(null);

  // Fetch catalog, customers, and active shift
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, custRes, shiftRes, catRes] = await Promise.all([
          fetch("/api/products", { headers: { Authorization: `Bearer ${token}` } }),
          fetch("/api/customers", { headers: { Authorization: `Bearer ${token}` } }),
          fetch("/api/shifts", { headers: { Authorization: `Bearer ${token}` } }),
          fetch("/api/categories", { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        
        if (prodRes.ok) setProducts(await prodRes.json());
        if (custRes.ok) setCustomers(await custRes.json());
        if (catRes.ok) {
          const cats = await catRes.json();
          setCategories(cats.filter((c: any) => c.isActive).map((c: any) => c.name));
        }
        
        if (shiftRes.ok) {
          const shifts = await shiftRes.json();
          // Find if there's an active shift for the current user
          const active = shifts.find((s: any) => s.status === 'Active');
          if (active) {
            setActiveShift(active);
          } else {
            setShowShiftModal(true);
          }
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  // Handle live stock updates from socket
  useEffect(() => {
    if (socket) {
      socket.on("stock_updated", (data: { productId: string; newStock: number }) => {
        setProducts((prev) => prev.map((p) => p._id === data.productId ? { ...p, stock: data.newStock } : p));
      });
    }
    return () => { if (socket) socket.off("stock_updated"); };
  }, [socket]);

  // Keyboard Shortcuts & Barcode Wedge Listener
  useEffect(() => {
    let barcode = "";
    let timeout: any = null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (showShiftModal) return; // Disable shortcuts if modal is open

      if (e.key === "F2") { e.preventDefault(); searchInputRef.current?.focus(); }
      if (e.key === "F4") { e.preventDefault(); discountInputRef.current?.focus(); }
      if (e.key === "F8") { e.preventDefault(); setPaymentMode("Cash"); }
      if (e.key === "F10") { e.preventDefault(); handleCheckout(); }

      // Barcode Wedge Logic (rapid keystrokes followed by Enter)
      if (e.key === "Enter" && barcode.length > 2) {
        const product = products.find(p => p.barcode === barcode || p.sku === barcode);
        if (product) addToCart(product);
        barcode = "";
        return;
      }

      // Ignore modifiers and non-character keys for barcode
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        barcode += e.key;
        clearTimeout(timeout);
        timeout = setTimeout(() => { barcode = ""; }, 50); // Reset if typing is too slow (human typing vs scanner)
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [products, showShiftModal, cart, paymentMode, discountTotal, selectedCustomerId, activeShift]); // Added dependencies needed for handleCheckout closure

  // Derived state for catalog
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === "" || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, categoryFilter]);

  // Cart operations
  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      setErrorMsg(`Out of stock: ${product.name}`);
      setTimeout(() => setErrorMsg(""), 3000);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item._id === product._id);
      if (existing) {
        if (existing.cartQuantity >= product.stock) return prev;
        return prev.map((item) => item._id === product._id ? { ...item, cartQuantity: item.cartQuantity + 1 } : item);
      }
      return [...prev, { ...product, cartQuantity: 1 }];
    });
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) => prev.map((item) => {
      if (item._id === productId) {
        const newQ = item.cartQuantity + delta;
        if (newQ > item.stock || newQ <= 0) return item;
        return { ...item, cartQuantity: newQ };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => setCart((prev) => prev.filter((item) => item._id !== productId));
  const clearCart = () => { setCart([]); setDiscountTotal(0); };

  const handleHoldBill = () => {
    if (cart.length > 0) {
      setHeldBills((prev) => [...prev, cart]);
      clearCart();
    }
  };

  const handleResumeBill = (index: number) => {
    if (cart.length > 0) handleHoldBill(); // Hold current if exists
    setCart(heldBills[index]);
    setHeldBills((prev) => prev.filter((_, i) => i !== index));
  };

  // Totals Calculation (Multi-tier tax)
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.cartQuantity, 0), [cart]);
  const tax = useMemo(() => cart.reduce((sum, item) => {
    const itemTaxRate = (item.taxPercentage || 5) / 100;
    return sum + (item.price * item.cartQuantity * itemTaxRate);
  }, 0), [cart]);
  
  const grandTotal = Math.max(0, subtotal + tax - discountTotal);

  // Shift Actions
  const handleStartShift = async () => {
    try {
      const res = await fetch("/api/shifts/clock-in", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ openingFloat }),
      });
      if (res.ok) {
        setActiveShift(await res.json());
        setShowShiftModal(false);
      } else {
        const err = await res.json();
        setErrorMsg(err.message || "Failed to start shift");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Checkout Action
  const handleCheckout = async () => {
    if (cart.length === 0 || !activeShift) return;
    setCheckingOut(true);
    setErrorMsg(""); setSuccessMsg("");

    try {
      const orderData = {
        items: cart.map((item) => ({ productId: item._id, quantity: item.cartQuantity })),
        tax,
        discountTotal,
        paymentMode,
        customerId: selectedCustomerId || undefined,
        shiftId: activeShift._id
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) throw new Error((await response.json()).message || "Checkout failed");

      setSuccessMsg(`Order completed successfully! Mode: ${paymentMode}`);
      clearCart();
      setSelectedCustomerId("");
      setPaymentMode("Cash");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred during checkout");
      setTimeout(() => setErrorMsg(""), 4000);
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-6 relative">
      
      {/* Shift Modal Overlay */}
      {showShiftModal && (
        <div className="absolute inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full">
            <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center gap-2">
              <Clock className="w-6 h-6 text-blue-600" /> Start Shift
            </h2>
            <p className="text-gray-500 mb-6">Please enter the opening float cash amount to begin your shift.</p>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Opening Float Amount (₹)</label>
              <input
                type="number"
                value={openingFloat}
                onChange={(e) => setOpeningFloat(Number(e.target.value))}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
                autoFocus
              />
            </div>
            <button
              onClick={handleStartShift}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              Start Shift & Open Register
            </button>
          </div>
        </div>
      )}

      {/* Left Pane: Catalog */}
      <div className="lg:w-2/3 flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Catalog Header & Filters */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div className="relative w-full sm:w-96">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search by name, SKU or Barcode (F2)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <div className="w-full sm:w-auto flex gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-48 px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50/30">
          {loading ? (
            <div className="flex justify-center items-center h-full text-gray-500">Loading catalog...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex justify-center items-center h-full text-gray-500">No products found.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => {
                const inCart = cart.find((c) => c._id === product._id)?.cartQuantity || 0;
                const available = product.stock - inCart;
                const outOfStock = available <= 0;

                return (
                  <div
                    key={product._id}
                    onClick={() => !outOfStock && addToCart(product)}
                    className={`bg-white p-4 rounded-xl border ${outOfStock ? "border-red-200 opacity-60" : "border-gray-200 hover:border-blue-400 hover:shadow-md cursor-pointer"} transition-all flex flex-col justify-between group h-full`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">{product.sku}</span>
                        <span className="text-xs font-medium text-gray-500">{product.category}</span>
                      </div>
                      <h3 className="font-semibold text-gray-800 line-clamp-2 leading-tight">{product.name}</h3>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                      <div className="text-lg font-bold text-blue-600">${product.price.toFixed(2)}</div>
                      <div className={`text-xs font-medium px-2 py-1 rounded-full ${outOfStock ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                        {available} in stock
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Pane: Cart */}
      <div className="lg:w-1/3 flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative">
        <div className="p-4 border-b border-gray-100 bg-gray-800 text-white flex justify-between items-center">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" /> Current Order
          </h2>
          <div className="flex gap-2">
            {heldBills.length > 0 && (
               <button onClick={() => handleResumeBill(0)} className="text-sm text-yellow-400 hover:text-yellow-300 flex items-center gap-1">
                 <PlayCircle className="w-4 h-4"/> Resume ({heldBills.length})
               </button>
            )}
            <button onClick={handleHoldBill} disabled={cart.length === 0} className="text-sm text-blue-300 hover:text-blue-200 disabled:opacity-50 flex items-center gap-1">
              <PauseCircle className="w-4 h-4"/> Hold
            </button>
            <button onClick={clearCart} disabled={cart.length === 0} className="text-sm text-gray-300 hover:text-white disabled:opacity-50 ml-2">
              Clear
            </button>
          </div>
        </div>

        {/* Status Messages */}
        {successMsg && (
          <div className="absolute top-16 left-4 right-4 bg-green-100 border border-green-300 text-green-800 px-4 py-3 rounded-lg shadow-sm z-10 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-medium">{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="absolute top-16 left-4 right-4 bg-red-100 border border-red-300 text-red-800 px-4 py-3 rounded-lg shadow-sm z-10">
            {errorMsg}
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50 flex flex-col">
          <div className="mb-4">
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
            >
              <option value="">Guest Checkout (No Loyalty)</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.name} - {c.phone}</option>)}
            </select>
          </div>

          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
              <ShoppingCart className="w-16 h-16 opacity-20" />
              <p>Cart is empty. Scan barcodes to add items.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div key={item._id} className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm flex items-center justify-between">
                  <div className="flex-1 mr-4">
                    <h4 className="font-medium text-gray-800 line-clamp-1">{item.name}</h4>
                    <div className="text-sm text-gray-500 font-medium">
                      ${item.price.toFixed(2)} {item.taxPercentage ? `(+${item.taxPercentage}% tax)` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-gray-100 rounded-lg p-1">
                      <button onClick={() => updateCartQuantity(item._id, -1)} className="p-1 hover:bg-white rounded shadow-sm text-gray-600 transition-colors">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium text-sm text-gray-800">{item.cartQuantity}</span>
                      <button onClick={() => updateCartQuantity(item._id, 1)} className="p-1 hover:bg-white rounded shadow-sm text-gray-600 transition-colors">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="w-16 text-right font-semibold text-gray-800">
                      ${(item.price * item.cartQuantity).toFixed(2)}
                    </div>
                    <button onClick={() => removeFromCart(item._id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totals & Checkout */}
        <div className="p-4 bg-white border-t border-gray-100 space-y-3 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)]">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span className="font-medium">${subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-gray-600 items-center">
            <span>Discount (F4)</span>
            <div className="flex items-center gap-1">
              <span className="text-gray-400">-₹</span>
              <input
                ref={discountInputRef}
                type="number"
                min="0"
                value={discountTotal || ''}
                onChange={(e) => setDiscountTotal(Number(e.target.value) || 0)}
                className="w-16 text-right border border-gray-200 rounded px-1 text-sm focus:outline-none focus:border-blue-500"
                placeholder="0.00"
              />
            </div>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Tax Amount</span>
            <span className="font-medium">${tax.toFixed(2)}</span>
          </div>
          <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between items-end">
            <span className="text-lg font-medium text-gray-800">Net Payable</span>
            <span className="text-3xl font-bold text-blue-600">${grandTotal.toFixed(2)}</span>
          </div>
          
          <div className="grid grid-cols-2 gap-2 mt-2">
            <select 
              value={paymentMode} 
              onChange={(e) => setPaymentMode(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Cash">Cash (F8)</option>
              <option value="Card">Card / POS</option>
              <option value="Digital Wallet">Digital Wallet</option>
              <option value="Split">Split Payment</option>
            </select>
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || checkingOut}
              className="bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:bg-blue-300 shadow-md flex items-center justify-center"
            >
              {checkingOut ? "Processing..." : "Checkout (F10)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
