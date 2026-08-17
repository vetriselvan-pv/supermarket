import { useState, useEffect } from "react";
import { Clock, UserCircle2, ArrowRightLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

interface Shift {
  _id: string;
  userId: { _id: string; username: string; role: string };
  startTime: string;
  endTime?: string;
  status: string;
}

export default function Staff() {
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);

  const [clockingIn, setClockingIn] = useState(false);
  const [clockingOut, setClockingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Track if current user is clocked in
  const myActiveShift = shifts.find(
    (s) => s.userId._id === user?.id && s.status === "Active",
  );

  useEffect(() => {
    fetchShifts();
  }, [token]);

  const fetchShifts = async () => {
    try {
      const response = await fetch("/api/shifts", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setShifts(data);
      }
    } catch (err) {
      console.error("Failed to fetch shifts", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (socket) {
      socket.on("shift_updated", (updatedShift: Shift) => {
        setShifts((prev) => {
          const exists = prev.find((s) => s._id === updatedShift._id);
          if (exists) {
            return prev.map((s) =>
              s._id === updatedShift._id ? updatedShift : s,
            );
          }
          return [updatedShift, ...prev];
        });
      });
    }
    return () => {
      if (socket) {
        socket.off("shift_updated");
      }
    };
  }, [socket]);

  const handleClockIn = async () => {
    setClockingIn(true);
    setErrorMsg("");
    try {
      const response = await fetch("/api/shifts/clockin", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || "Failed to clock in");
      }
    } catch (err: any) {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(""), 3000);
    } finally {
      setClockingIn(false);
    }
  };

  const handleClockOut = async () => {
    setClockingOut(true);
    setErrorMsg("");
    try {
      const response = await fetch("/api/shifts/clockout", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || "Failed to clock out");
      }
    } catch (err: any) {
      setErrorMsg(err.message);
      setTimeout(() => setErrorMsg(""), 3000);
    } finally {
      setClockingOut(false);
    }
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Staff Shifts</h1>
          <p className="text-gray-500 mt-1">
            Manage your active shifts and view team activity.
          </p>
        </div>

        {/* Clock In / Out Panel */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="flex items-center gap-3 pr-4 border-r border-gray-100">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
              <UserCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {user?.username}
              </p>
              <p className="text-xs text-gray-500">{user?.role}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {myActiveShift ? (
              <>
                <div className="text-sm">
                  <p className="text-gray-500">Clocked in at</p>
                  <p className="font-bold text-green-600">
                    {formatTime(myActiveShift.startTime)}
                  </p>
                </div>
                <button
                  onClick={handleClockOut}
                  disabled={clockingOut}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {clockingOut ? "Processing..." : "Clock Out"}
                </button>
              </>
            ) : (
              <>
                <div className="text-sm">
                  <p className="text-gray-500">Currently</p>
                  <p className="font-bold text-gray-600">Off Shift</p>
                </div>
                <button
                  onClick={handleClockIn}
                  disabled={clockingIn}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {clockingIn ? "Processing..." : "Clock In"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-100 border border-red-300 text-red-800 px-4 py-3 rounded-lg">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-400" /> Recent Shift Logs
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-200 text-gray-600 text-sm">
                <th className="py-4 px-6 font-semibold">Staff Member</th>
                <th className="py-4 px-6 font-semibold">Date</th>
                <th className="py-4 px-6 font-semibold">Time Log</th>
                <th className="py-4 px-6 font-semibold text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-gray-500">
                    Loading shifts...
                  </td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-gray-500">
                    No recent shifts found.
                  </td>
                </tr>
              ) : (
                shifts.map((shift) => (
                  <tr
                    key={shift._id}
                    className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-xs uppercase">
                          {shift.userId.username.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {shift.userId.username}
                          </p>
                          <p className="text-xs text-gray-500">
                            {shift.userId.role}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-gray-600 font-medium">
                      {formatDate(shift.startTime)}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span className="text-gray-700 bg-gray-100 px-2 py-1 rounded">
                          {formatTime(shift.startTime)}
                        </span>
                        <ArrowRightLeft className="w-4 h-4 text-gray-300" />
                        <span className="text-gray-700 bg-gray-100 px-2 py-1 rounded">
                          {shift.endTime ? formatTime(shift.endTime) : "--:--"}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span
                        className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold ${
                          shift.status === "Active"
                            ? "bg-green-100 text-green-700 border border-green-200"
                            : "bg-gray-100 text-gray-600 border border-gray-200"
                        }`}
                      >
                        {shift.status}
                      </span>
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
