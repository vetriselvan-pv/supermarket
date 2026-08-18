import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Archive,
  LogOut,
  Users,
  Truck,
  Clock,
  RefreshCcw,
  BarChart3,
  Database,
  ChevronDown
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const location = useLocation();
  const { logout, user } = useAuth();
  const [mastersOpen, setMastersOpen] = useState(false);

  const navItems = [
    {
      name: "Dashboard",
      path: "/",
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      name: "Billing (POS)",
      path: "/billing",
      icon: <ShoppingCart className="w-5 h-5" />,
    },
    {
      name: "Inventory",
      path: "/stock",
      icon: <Package className="w-5 h-5" />,
    },
    {
      name: "Warehouse",
      path: "/warehouse",
      icon: <Archive className="w-5 h-5" />,
    },
    {
      name: "Customers (CRM)",
      path: "/crm",
      icon: <Users className="w-5 h-5" />,
    },
    {
      name: "Suppliers",
      path: "/suppliers",
      icon: <Truck className="w-5 h-5" />,
    },
    {
      name: "Staff Shifts",
      path: "/staff",
      icon: <Clock className="w-5 h-5" />,
    },
    {
      name: "Returns",
      path: "/returns",
      icon: <RefreshCcw className="w-5 h-5" />,
    },
    {
      name: "Reports",
      path: "/reports",
      icon: <BarChart3 className="w-5 h-5" />,
    },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="h-16 flex flex-col justify-center px-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-blue-600">SuperMart OS</h1>
          <span className="text-xs text-gray-500 font-medium">
            Role: {user?.role}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          <nav className="space-y-1 px-3">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === item.path
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span className="mr-3">{item.icon}</span>
                {item.name}
              </Link>
            ))}

            <div className="pt-2 mt-2 border-t border-gray-100">
              <button 
                onClick={() => setMastersOpen(!mastersOpen)}
                className="flex items-center justify-between w-full px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <div className="flex items-center">
                  <Database className="w-5 h-5 mr-3" />
                  Masters
                </div>
                <ChevronDown className={`w-4 h-4 transition-transform ${mastersOpen ? "rotate-180" : ""}`} />
              </button>
              
              {mastersOpen && (
                <div className="mt-1 pl-11 space-y-1">
                  <Link
                    to="/categories"
                    className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      location.pathname === "/categories"
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    Category
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="p-4 border-t border-gray-200">
          <button
            onClick={logout}
            className="flex items-center w-full px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-8">
        <Outlet />
      </div>
    </div>
  );
}
