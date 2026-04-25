"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { io } from "socket.io-client";

export default function AgentDashboard() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const socketRef = useRef(null);

  const fetchLeads = async () => {
    try {
      const token = localStorage.getItem("token");
      const userId = localStorage.getItem("userId");
      const role = localStorage.getItem("role");
      const res = await fetch("/api/leads", {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-user-id": userId,
          "x-user-role": role,
        },
      });
      const data = await res.json();
      setLeads(Array.isArray(data) ? data : []);
      setLoading(false);
    } catch (err) {
      console.error("Fetch leads error:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }
    fetchLeads();

    const initSocket = async () => {
      await fetch("/api/socket");
      if (!socketRef.current) {
        socketRef.current = io();
        socketRef.current.on("connect", () =>
          console.log("Agent: Connected to Socket")
        );
        socketRef.current.on("update-ui", () => fetchLeads());
      }
    };

    initSocket();
    const interval = setInterval(fetchLeads, 30000);

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      clearInterval(interval);
    };
  }, []);

  const handleUpdate = async (id, updatedData) => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`/api/leads/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedData),
      });

      if (res.ok) {
        if (socketRef.current) {
          socketRef.current.emit("lead-activity", {
            message: "Lead Updated by Agent",
            leadId: id,
          });
        }
        fetchLeads();
      }
    } catch (err) {
      console.error("Update lead error:", err);
    }
  };

  const fetchTimeline = async (lead) => {
    setSelectedLead(lead);
    setShowModal(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/leads/${lead._id}/timeline`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setTimeline(data);
    } catch (err) {
      console.error("Timeline fetch error:", err);
    }
  };

  const handleWhatsApp = (phone) => {
    if (!phone) return alert("No phone number found for this lead.");
    const cleanNumber = phone.replace(/\D/g, "");
    window.open(`https://wa.me/${cleanNumber}`, "_blank");
  };

  const logout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-black text-cyan-400 italic tracking-tighter">
              Your Pipeline
            </h1>
            <p className="text-slate-400 text-xs font-bold uppercase">
              Track, manage & engage leads
            </p>
          </div>
          <div className="flex gap-4">
            <Link
              href="/agent/add-lead"
              className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-cyan-500/50 hover:scale-105 transition-all"
            >
              + Add Lead
            </Link>
            <button
              onClick={logout}
              className="bg-slate-800 border border-slate-700 text-slate-100 px-6 py-3 rounded-xl font-bold hover:bg-red-600 hover:border-red-500 transition-all"
            >
              Logout
            </button>
          </div>
        </div>

        {/* SMART SUMMARY BAR */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-800 border-l-4 border-red-500 p-5 rounded-xl shadow-lg hover:shadow-red-500/20 transition-all">
            <p className="text-xs font-black text-slate-400 uppercase">Overdue Tasks</p>
            <p className="text-2xl font-black text-red-400">
              {
                leads.filter(
                  (l) =>
                    l.followUpDate &&
                    new Date(l.followUpDate) < new Date() &&
                    l.status !== "Closed"
                ).length
              }
            </p>
          </div>
          <div className="bg-slate-800 border-l-4 border-yellow-500 p-5 rounded-xl shadow-lg hover:shadow-yellow-500/20 transition-all">
            <p className="text-xs font-black text-slate-400 uppercase">Inactive (7+ Days)</p>
            <p className="text-2xl font-black text-yellow-400">
              {
                leads.filter(
                  (l) =>
                    (new Date() - new Date(l.updatedAt)) / (1000 * 60 * 60 * 24) > 7
                ).length
              }
            </p>
          </div>
          <div className="bg-slate-800 border-l-4 border-green-500 p-5 rounded-xl shadow-lg hover:shadow-green-500/20 transition-all">
            <p className="text-xs font-black text-slate-400 uppercase">Total Leads</p>
            <p className="text-2xl font-black text-green-400">{leads.length}</p>
          </div>
        </div>

        {/* MAIN TABLE */}
        <div className="bg-slate-800 rounded-2xl shadow-xl overflow-hidden border border-slate-700">
          <table className="w-full text-left">
            <thead className="bg-slate-900 border-b border-slate-700 text-slate-300 text-xs uppercase font-black">
              <tr>
                <th className="p-4">Lead Info</th>
                <th className="p-4">Status</th>
                <th className="p-4">Follow-up</th>
                <th className="p-4">Actions</th>
                <th className="p-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {!loading && leads.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500 italic">
                    No leads assigned yet. Create your first lead!
                  </td>
                </tr>
              )}
              {!loading &&
                leads.map((lead) => {
                  const isOverdue =
                    lead.followUpDate &&
                    new Date(lead.followUpDate) < new Date() &&
                    lead.status !== "Closed";
                  const isStale =
                    (new Date() - new Date(lead.updatedAt)) / (1000 * 60 * 60 * 24) > 7;

                  return (
                    <tr
                      key={lead._id}
                      className={`${isOverdue ? "bg-red-950/30" : isStale ? "bg-yellow-950/30" : "hover:bg-slate-700/50"} transition`}
                    >
                      <td className="p-4">
                        <div className="font-bold text-slate-100">{lead.name}</div>
                        <div className="text-xs text-slate-400">
                          PKR {lead.budget?.toLocaleString()}
                        </div>
                      </td>
                      <td className="p-4">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            handleUpdate(lead._id, { status: e.target.value })
                          }
                          className="bg-slate-900 border border-slate-600 rounded text-xs p-2 mb-2 block text-slate-100"
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Negotiating">Negotiating</option>
                          <option value="Closed">Closed</option>
                        </select>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-black uppercase ${
                            lead.score === "High"
                              ? "bg-red-900/40 text-red-300"
                              : lead.score === "Medium"
                              ? "bg-yellow-900/40 text-yellow-300"
                              : "bg-green-900/40 text-green-300"
                          }`}
                        >
                          {lead.score}
                        </span>
                      </td>
                      <td className="p-4">
                        <input
                          type="date"
                          defaultValue={
                            lead.followUpDate ? lead.followUpDate.split("T")[0] : ""
                          }
                          onChange={(e) =>
                            handleUpdate(lead._id, { followUpDate: e.target.value })
                          }
                          className={`text-xs p-2 border rounded outline-none bg-slate-900 text-slate-100 ${
                            isOverdue
                              ? "border-red-500 bg-red-950/30"
                              : "border-slate-600"
                          }`}
                        />
                        {isOverdue && (
                          <p className="text-xs font-black text-red-400 mt-1">⚠️ OVERDUE</p>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => fetchTimeline(lead)}
                            className="text-xs font-black bg-slate-700 text-slate-100 px-3 py-2 rounded hover:bg-blue-600 transition"
                          >
                            HISTORY
                          </button>
                          <button
                            onClick={() => handleWhatsApp(lead.phone)}
                            className="text-xs font-black bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 transition"
                          >
                            WHATSAPP
                          </button>
                        </div>
                      </td>
                      <td className="p-4">
                        <textarea
                          defaultValue={lead.notes}
                          onBlur={(e) =>
                            handleUpdate(lead._id, { notes: e.target.value })
                          }
                          className="w-full h-12 text-xs p-2 border border-slate-600 rounded-md bg-slate-900 text-slate-100 focus:ring-1 focus:ring-blue-500"
                          placeholder="Add notes..."
                        />
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {loading && (
            <div className="p-10 text-center text-slate-500 font-bold uppercase tracking-widest animate-pulse">
              Syncing Pipeline...
            </div>
          )}
        </div>
      </div>

      {/* ACTIVITY TIMELINE MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
            <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
              <div>
                <h2 className="font-black text-gray-900 uppercase italic">Lead History</h2>
                <p className="text-xs text-gray-500 font-bold">{selectedLead?.name}</p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-black text-2xl"
              >
                &times;
              </button>
            </div>
            <div className="p-6 max-h-96 overflow-y-auto space-y-4">
              {timeline.length === 0 ? (
                <p className="text-center text-gray-400 italic py-4">No events recorded.</p>
              ) : (
                timeline.map((log) => (
                  <div key={log._id} className="relative pl-6 border-l-2 border-blue-200 py-1">
                    <div className="absolute -left-1.5 top-2 w-3 h-3 bg-blue-600 rounded-full border-2 border-white"></div>
                    <p className="text-xs font-black text-blue-700 uppercase">{log.action}</p>
                    <p className="text-xs text-gray-700 mt-0.5">{log.details}</p>
                    <p className="text-xs text-gray-400 mt-1 italic">
                      {new Date(log.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
