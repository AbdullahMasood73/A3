"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AddLeadPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    budget: "",
    propertyInterest: "Residential",
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const token = localStorage.getItem("token");
    const userId = localStorage.getItem("userId");
    const role = localStorage.getItem("role");

    const res = await fetch("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "x-user-id": userId,
        "x-user-role": role,
      },
      body: JSON.stringify({ ...formData, budget: Number(formData.budget) }),
    });

    if (res.ok) {
      router.push("/agent/dashboard");
    } else {
      const data = await res.json();
      setError(data.error || "Failed to create lead");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <div className="bg-slate-800 p-10 rounded-3xl shadow-2xl max-w-xl w-full border border-slate-700">
        <Link href="/agent/dashboard" className="text-cyan-400 font-bold text-sm hover:text-cyan-300">
          ← Back to Pipeline
        </Link>
        <h2 className="text-3xl font-black text-cyan-400 mt-4 mb-8">Add New Lead</h2>

        {error && (
          <div className="bg-red-900/30 border border-red-500 text-red-300 text-sm p-3 rounded-xl mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            required
            placeholder="Client Name"
            className="w-full p-4 border border-slate-600 rounded-xl bg-slate-900 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <input
            required
            type="email"
            placeholder="Email"
            className="w-full p-4 border border-slate-600 rounded-xl bg-slate-900 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <input
            type="text"
            placeholder="Phone Number"
            className="w-full p-4 border border-slate-600 rounded-xl bg-slate-900 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
          <input
            required
            type="number"
            placeholder="Budget (PKR)"
            className="w-full p-4 border border-slate-600 rounded-xl bg-slate-900 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
            value={formData.budget}
            onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
          />

          <select
            className="w-full p-4 border border-slate-600 rounded-xl bg-slate-900 text-slate-100 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
            value={formData.propertyInterest}
            onChange={(e) => setFormData({ ...formData, propertyInterest: e.target.value })}
          >
            <option value="Residential">Residential Property</option>
            <option value="Commercial">Commercial Property</option>
            <option value="Plot">Land / Plot</option>
          </select>

          <textarea
            placeholder="Add notes..."
            className="w-full p-4 border border-slate-600 rounded-xl bg-slate-900 text-slate-100 placeholder-slate-500 h-24 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />

          <div className="bg-blue-950/40 border border-blue-600/30 rounded-xl p-3 text-xs text-blue-300 font-bold">
            ✨ Smart Priority: Auto-calculated based on budget
          </div>

          <button
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white py-4 rounded-2xl font-black shadow-lg hover:shadow-cyan-500/50 hover:scale-105 transition-all disabled:opacity-50 disabled:scale-100"
          >
            {loading ? "Saving..." : "Add Lead"}
          </button>
        </form>
      </div>
    </div>
  );
}
