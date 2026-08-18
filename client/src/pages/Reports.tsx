import { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  PackageCheck,
  FileText,
  RefreshCcw,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Reports() {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);

  // Aggregate stats
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalRefunds, setTotalRefunds] = useState(0);
  const [totalProductsSold, setTotalProductsSold] = useState(0);
  const [shifts, setShifts] = useState<any[]>([]);

  const isAuthorized = user?.role === "Admin" || user?.role === "Manager";

  useEffect(() => {
    fetchAnalytics();
  }, [token]);

  const fetchAnalytics = async () => {
    try {
      // In a real app, we would have a dedicated /api/reports endpoint.
      // For this demo, we'll aggregate data from existing endpoints on the client side.
      const [ordersRes, returnsRes, shiftsRes] = await Promise.all([
        fetch("/api/orders", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("/api/returns", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/shifts", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (ordersRes.ok && returnsRes.ok && shiftsRes.ok) {
        const orders = await ordersRes.json();
        const returns = await returnsRes.json();
        const shiftsData = await shiftsRes.json();

        const revenue = orders.reduce(
          (sum: number, o: any) => sum + o.grandTotal,
          0,
        );
        const productsSold = orders.reduce(
          (sum: number, o: any) =>
            sum +
            o.items.reduce(
              (itemSum: number, item: any) => itemSum + item.quantity,
              0,
            ),
          0,
        );

        const refundAmount = returns.reduce(
          (sum: number, r: any) => sum + r.totalRefund,
          0,
        );

        setTotalRevenue(revenue);
        setTotalOrders(orders.length);
        setTotalProductsSold(productsSold);
        setTotalRefunds(refundAmount);
        setShifts(shiftsData);
      }
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-white rounded-xl shadow-sm border border-gray-100">
        <BarChart3 className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-700">Access Denied</h2>
        <p className="text-gray-500 mt-2">
          Only Admins and Managers can view reports.
        </p>
      </div>
    );
  }

  const netRevenue = totalRevenue - totalRefunds;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Analytics & Reports
          </h1>
          <p className="text-gray-500 mt-1">
            Review business performance and export financial data.
          </p>
        </div>
        <button
          className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
          onClick={() =>
            alert("PDF Export functionality would be triggered here.")
          }
        >
          <FileText className="w-5 h-5" />
          Export Report
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12 text-gray-500">
          Generating report data...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Gross Revenue
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    ${totalRevenue.toFixed(2)}
                  </h3>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg text-blue-600">
                  <DollarSign className="w-6 h-6" />
                </div>
              </div>
              <p className="text-xs font-medium text-green-600 flex items-center gap-1">
                <TrendingUp className="w-4 h-4" /> +12.5% from last month
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total Refunds
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    ${totalRefunds.toFixed(2)}
                  </h3>
                </div>
                <div className="bg-red-50 p-3 rounded-lg text-red-600">
                  <RefreshCcw className="w-6 h-6" />
                </div>
              </div>
              <p className="text-xs font-medium text-red-600 flex items-center gap-1">
                <TrendingDown className="w-4 h-4" /> -2.1% from last month
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Net Revenue
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    ${netRevenue.toFixed(2)}
                  </h3>
                </div>
                <div className="bg-green-50 p-3 rounded-lg text-green-600">
                  <BarChart3 className="w-6 h-6" />
                </div>
              </div>
              <p className="text-xs font-medium text-green-600 flex items-center gap-1">
                <TrendingUp className="w-4 h-4" /> +14.2% from last month
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Items Sold
                  </p>
                  <h3 className="text-2xl font-bold text-gray-900 mt-1">
                    {totalProductsSold}
                  </h3>
                </div>
                <div className="bg-purple-50 p-3 rounded-lg text-purple-600">
                  <PackageCheck className="w-6 h-6" />
                </div>
              </div>
              <p className="text-xs font-medium text-gray-500">
                Across {totalOrders} orders
              </p>
            </div>
          </div>

          {/* Visualizations Placeholder */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-80 flex flex-col">
              <h3 className="font-semibold text-gray-800 mb-4">
                Revenue Trend (30 Days)
              </h3>
              <div className="flex-1 border-2 border-dashed border-gray-100 rounded-lg flex items-center justify-center bg-gray-50/50">
                <p className="text-gray-400 font-medium">
                  Chart Visualization Library Required (e.g. Recharts)
                </p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 h-80 flex flex-col">
              <h3 className="font-semibold text-gray-800 mb-4">
                Sales by Category
              </h3>
              <div className="flex-1 border-2 border-dashed border-gray-100 rounded-lg flex items-center justify-center bg-gray-50/50">
                <p className="text-gray-400 font-medium">
                  Chart Visualization Library Required (e.g. Recharts)
                </p>
              </div>
            </div>
          </div>

          {/* Shift Summaries Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800">Shift & Variance Report</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 text-sm border-b border-gray-100">
                    <th className="p-4 font-medium">Cashier</th>
                    <th className="p-4 font-medium">Start Time</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium">Expected Cash</th>
                    <th className="p-4 font-medium">Actual Cash</th>
                    <th className="p-4 font-medium text-right">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {shifts.slice(0, 5).map((shift) => {
                    const expected = shift.expectedCash || 0;
                    const actual = shift.closingCashActual || 0;
                    const variance = actual - expected;
                    const isOver = variance > 0;
                    const isShort = variance < 0;

                    return (
                      <tr key={shift._id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="p-4 font-medium text-gray-800">{shift.userId?.username || 'Unknown'}</td>
                        <td className="p-4 text-gray-500">{new Date(shift.startTime).toLocaleString()}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${shift.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                            {shift.status}
                          </span>
                        </td>
                        <td className="p-4 text-gray-600">${expected.toFixed(2)}</td>
                        <td className="p-4 text-gray-600">{shift.status === 'Completed' ? `₹${actual.toFixed(2)}` : '-'}</td>
                        <td className={`p-4 font-semibold text-right ${isOver ? 'text-green-600' : isShort ? 'text-red-600' : 'text-gray-500'}`}>
                          {shift.status === 'Completed' ? `₹${variance.toFixed(2)}` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                  {shifts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-gray-500">No shift records found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
