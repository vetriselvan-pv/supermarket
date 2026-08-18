import { useState, useEffect } from "react";
import { RefreshCcw, Search, CheckCircle2, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Returns() {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [returnItems, setReturnItems] = useState<any[]>([]);
  const [reason, setReason] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const isAuthorized =
    user?.role === "Admin" || user?.role === "WarehouseManager";

  useEffect(() => {
    fetchOrders();
  }, [token]);

  const fetchOrders = async () => {
    try {
      const response = await fetch("/api/orders", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (err) {
      console.error("Failed to fetch orders", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOrder = (order: any) => {
    setSelectedOrder(order);
    // Pre-populate return items with 0 quantity
    const items = order.items.map((i: any) => ({
      productId: i.product,
      name: i.name || "Product",
      price: i.price,
      maxQuantity: i.quantity,
      returnQuantity: 0,
    }));
    setReturnItems(items);
    setReason("");
    setErrorMsg("");
  };

  const handleQuantityChange = (productId: string, val: string) => {
    const qty = parseInt(val) || 0;
    setReturnItems((prev) =>
      prev.map((i) => {
        if (i.productId === productId) {
          return {
            ...i,
            returnQuantity: Math.min(Math.max(0, qty), i.maxQuantity),
          };
        }
        return i;
      }),
    );
  };

  const handleProcessReturn = async () => {
    const itemsToReturn = returnItems.filter((i) => i.returnQuantity > 0);
    if (itemsToReturn.length === 0) {
      setErrorMsg("Please specify at least one item to return.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    try {
      const response = await fetch("/api/returns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: selectedOrder._id,
          reason,
          items: itemsToReturn.map((i) => ({
            productId: i.productId,
            quantity: i.returnQuantity,
          })),
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || "Failed to process return");
      }

      setSuccessMsg("Return processed and inventory restocked!");
      setSelectedOrder(null);
      fetchOrders(); // Refresh order status
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = orders.filter(
    (o) => o._id.includes(searchQuery) && o.status !== "Refunded",
  );

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl shadow-sm border border-gray-100">
        <RefreshCcw className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-700">Access Denied</h2>
        <p className="text-gray-500 mt-2">
          Only Admins and Warehouse Managers can process returns.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Returns & Refunds
          </h1>
          <p className="text-gray-500 mt-1">
            Process customer refunds and restock inventory.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="bg-green-100 border border-green-300 text-green-800 px-4 py-3 rounded-lg flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Pane: Order Lookup */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-[600px]">
          <div className="p-4 border-b border-gray-100 bg-gray-50/50">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">
              Lookup Order
            </h2>
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by Order ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/30">
            {loading ? (
              <div className="text-center py-8 text-gray-500">
                Loading orders...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No eligible orders found.
              </div>
            ) : (
              filteredOrders.map((order) => (
                <div
                  key={order._id}
                  onClick={() => handleSelectOrder(order)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${selectedOrder?._id === order._id ? "border-blue-500 bg-blue-50/30 ring-1 ring-blue-500" : "border-gray-200 bg-white hover:border-blue-300"}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-mono text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded">
                      ID: {order._id.slice(-6).toUpperCase()}
                    </span>
                    <span className="text-xs font-medium text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-end mt-4">
                    <div className="text-sm text-gray-600">
                      {order.items.length} items
                    </div>
                    <div className="font-bold text-gray-900">
                      ${order.grandTotal.toFixed(2)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Pane: Process Return */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-[600px]">
          <div className="p-4 border-b border-gray-100 bg-gray-800 text-white">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <RefreshCcw className="w-5 h-5" /> Process Return
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50">
            {!selectedOrder ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
                <RefreshCcw className="w-16 h-16 opacity-20" />
                <p>Select an order to initiate return</p>
              </div>
            ) : (
              <div className="space-y-6 animate-in slide-in-from-right-4">
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <h3 className="font-medium text-gray-800 mb-3">
                    Order Items
                  </h3>
                  <div className="space-y-3">
                    {returnItems.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-gray-800 text-sm">
                            Product ID: {item.productId.slice(-4)}
                          </p>
                          <p className="text-xs text-gray-500">
                            ${item.price.toFixed(2)} x {item.maxQuantity}{" "}
                            purchased
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-medium text-gray-500">
                            Qty to Return:
                          </span>
                          <input
                            type="number"
                            min="0"
                            max={item.maxQuantity}
                            value={item.returnQuantity}
                            onChange={(e) =>
                              handleQuantityChange(
                                item.productId,
                                e.target.value,
                              )
                            }
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-center focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    Reason for Return
                  </label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Defective, changed mind, etc."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
                  />
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                    <AlertCircle className="w-4 h-4 mt-0.5" />
                    <p>{errorMsg}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedOrder && (
            <div className="p-4 border-t border-gray-100 bg-white">
              <div className="flex justify-between items-center mb-4 text-lg">
                <span className="text-gray-600 font-medium">
                  Estimated Refund:
                </span>
                <span className="font-bold text-blue-600">
                  ₹
                  {returnItems
                    .reduce(
                      (sum, item) => sum + item.price * item.returnQuantity,
                      0,
                    )
                    .toFixed(2)}
                </span>
              </div>
              <button
                onClick={handleProcessReturn}
                disabled={submitting}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:bg-blue-300"
              >
                {submitting ? "Processing..." : "Confirm Return & Restock"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
