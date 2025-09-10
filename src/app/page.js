"use client";
import { useState } from "react";

export default function Home() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const file = e.target.file.files[0];
    if (!file) {
      setError("Please pick a PDF file");
      setLoading(false);
      return;
    }

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch("/api/parse", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to parse");

      // ✅ Direct Gemini data frontend me set
      setTransactions(data.transactions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function formatNumber(value) {
    if (value === null || value === undefined || value === "") return "-";
    const num = Number(value);
    return isNaN(num) ? value : num.toFixed(2);
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-white shadow-lg rounded-2xl p-8">
        <h1 className="text-3xl font-bold mb-6 text-gray-800 text-center">
          Bank Statement Parser
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row items-center gap-4 mb-6">
          <input type="file" name="file" accept="application/pdf" required className="block w-full text-sm text-gray-700 
            file:mr-4 file:py-2 file:px-4 
            file:rounded-lg file:border-0 
            file:text-sm file:font-semibold 
            file:bg-blue-50 file:text-blue-600 
            hover:file:bg-blue-100 cursor-pointer" />
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg shadow 
                       hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Processing…" : "Upload"}
          </button>
        </form>

        {error && <p className="text-red-600 bg-red-50 p-3 rounded-lg mb-4 text-center">{error}</p>}

        {transactions.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border border-gray-200 rounded-lg shadow-sm">
              <thead className="bg-blue-600 text-white">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Debit</th>
                  <th className="p-3">Credit</th>
                  <th className="p-3">Balance</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t, i) => (
                  <tr key={i} className="odd:bg-white even:bg-gray-50 hover:bg-blue-50 transition">
                    <td className="p-3">{t.date}</td>
                    <td className="p-3">{t.description}</td>
                    <td className="p-3 text-red-600">{formatNumber(t.debit)}</td>
                    <td className="p-3 text-green-600">{formatNumber(t.credit)}</td>
                    <td className="p-3 font-medium">{formatNumber(t.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {transactions.length === 0 && !loading && !error && (
          <p className="text-gray-500 text-center mt-6">
            Upload a bank statement PDF to see transactions.
          </p>
        )}
      </div>
    </main>
  );
}
