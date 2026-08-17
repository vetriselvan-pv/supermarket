import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import {
  ShoppingCart,
  Plus,
  Minus,
  Search,
  Trash2,
  CheckCircle2,
} from "lucide-react";

interface Product {
  _id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  sku: string;
}

interface CartItem extends Product {
  cartQuantity: number;
}

export default function Billing() {
  const { token } = useAuth();
  const { socket } = useSocket();
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const taxRate = 0.05; // 5% tax rate

  // Fetch catalog and customers
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, custRes] = await Promise.all([
          fetch("/api/products", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/customers", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (prodRes.ok) {
          const data = await prodRes.json();
          setProducts(data);
        }
        if (custRes.ok) {
          const custData = await custRes.json();
          setCustomers(custData);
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
      socket.on(
        "stock_updated",
        (data: { productId: string; newStock: number }) => {
          setProducts((prev) =>
            prev.map((p) =>
              p._id === data.productId ? { ...p, stock: data.newStock } : p,
            ),
          );
        },
      );
      socket.on("product_created", (newProduct: Product) => {
        setProducts((prev) => [...prev, newProduct]);
      });
      socket.on("customer_created", (newCust: any) => {
        setCustomers((prev) => [newCust, ...prev]);
      });
    }
    return () => {
      if (socket) {
        socket.off("stock_updated");
        socket.off("product_created");
        socket.off("customer_created");
      }
    };
  }, [socket]);

  // Derived state for catalog
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        categoryFilter === "" || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, categoryFilter]);

  const categories = useMemo(() => {
    const cats = new Set(products.map((p) => p.category));
    return Array.from(cats).filter(Boolean);
  }, [products]);

  // Cart operations
  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((item) => item._id === product._id);
      if (existing) {
        if (existing.cartQuantity >= product.stock) return prev;
        return prev.map((item) =>
          item._id === product._id
            ? { ...item, cartQuantity: item.cartQuantity + 1 }
            : item,
        );
      }
      return [...prev, { ...product, cartQuantity: 1 }];
    });
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) => {
      return prev.map((item) => {
        if (item._id === productId) {
          const newQ = item.cartQuantity + delta;
          if (newQ > item.stock) return item;
          if (newQ <= 0) return item;
          return { ...item, cartQuantity: newQ };
        }
        return item;
      });
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item._id !== productId));
  };

  const clearCart = () => setCart([]);

  // Totals
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.cartQuantity, 0),
    [cart],
  );
  const tax = subtotal * taxRate;
  const grandTotal = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setCheckingOut(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const orderData = {
        items: cart.map((item) => ({
          productId: item._id,
          quantity: item.cartQuantity,
        })),
        tax,
        customerId: selectedCustomerId || undefined,
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Checkout failed");
      }

      setSuccessMsg("Order completed successfully!");
      clearCart();
      setSelectedCustomerId("");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred during checkout");
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-6">
      {/* Left Pane: Catalog */}
      <div className="lg:w-2/3 flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Catalog Header & Filters */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div className="relative w-full sm:w-96">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <div className="w-full sm:w-auto">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-48 px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50/30">
          {loading ? (
            <div className="flex justify-center items-center h-full text-gray-500">
              Loading catalog...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex justify-center items-center h-full text-gray-500">
              No products found.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => {
                const inCart =
                  cart.find((c) => c._id === product._id)?.cartQuantity || 0;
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
                        <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                          {product.sku}
                        </span>
                        <span className="text-xs font-medium text-gray-500">
                          {product.category}
                        </span>
                      </div>
                      <h3 className="font-semibold text-gray-800 line-clamp-2 leading-tight">
                        {product.name}
                      </h3>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                      <div className="text-lg font-bold text-blue-600">
                        ${product.price.toFixed(2)}
                      </div>
                      <div
                        className={`text-xs font-medium px-2 py-1 rounded-full ${outOfStock ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}
                      >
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
          <button
            onClick={clearCart}
            disabled={cart.length === 0}
            className="text-sm text-gray-300 hover:text-white disabled:opacity-50"
          >
            Clear
          </button>
        </div>

        {/* Status Messages */}
        {successMsg && (
          <div className="absolute top-16 left-4 right-4 bg-green-100 border border-green-300 text-green-800 px-4 py-3 rounded-lg shadow-sm z-10 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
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
          {/* Customer Selection */}
          <div className="mb-4">
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
            >
              <option value="">Guest Checkout (No Loyalty)</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} - {c.phone}
                </option>
              ))}
            </select>
          </div>

          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
              <ShoppingCart className="w-16 h-16 opacity-20" />
              <p>Cart is empty</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item._id}
                  className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm flex items-center justify-between"
                >
                  <div className="flex-1 mr-4">
                    <h4 className="font-medium text-gray-800 line-clamp-1">
                      {item.name}
                    </h4>
                    <div className="text-sm text-gray-500 font-medium">
                      ${item.price.toFixed(2)}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-gray-100 rounded-lg p-1">
                      <button
                        onClick={() => updateCartQuantity(item._id, -1)}
                        className="p-1 hover:bg-white rounded shadow-sm text-gray-600 transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-medium text-sm text-gray-800">
                        {item.cartQuantity}
                      </span>
                      <button
                        onClick={() => updateCartQuantity(item._id, 1)}
                        className="p-1 hover:bg-white rounded shadow-sm text-gray-600 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="w-16 text-right font-semibold text-gray-800">
                      ${(item.price * item.cartQuantity).toFixed(2)}
                    </div>
                    <button
                      onClick={() => removeFromCart(item._id)}
                      className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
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
          <div className="flex justify-between text-gray-600">
            <span>Tax (5%)</span>
            <span className="font-medium">${tax.toFixed(2)}</span>
          </div>
          <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between items-end">
            <span className="text-lg font-medium text-gray-800">
              Grand Total
            </span>
            <span className="text-3xl font-bold text-blue-600">
              ${grandTotal.toFixed(2)}
            </span>
          </div>
          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || checkingOut}
            className="w-full mt-4 bg-blue-600 text-white py-3.5 rounded-xl font-semibold text-lg hover:bg-blue-700 transition-colors disabled:bg-blue-300 shadow-md flex items-center justify-center"
          >
            {checkingOut ? "Processing..." : "Complete Checkout"}
          </button>
        </div>
      </div>
    </div>
  );
}
