// src/pages/Dashboard.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";
import { Download } from "lucide-react";

export default function Dashboard() {
    const backend = "http://localhost:8000";

    const [sections, setSections] = useState([]);
    const [section, setSection] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [stats, setStats] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [kpis, setKpis] = useState({ present: 0, total: 0 });
    const [loading, setLoading] = useState(false);
    const [selectedSession, setSelectedSession] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        axios
            .get(`${backend}/get_sections/`)
            .then((r) => setSections(r.data.sections || []))
            .catch(() => setSections([]));
    }, [backend]);

    useEffect(() => {
        if (!section) return;
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [section, dateFrom, dateTo]);

    const fetchData = async () => {
        if (!section) return;
        setLoading(true);
        setError("");
        try {
            const [sResp, sessResp] = await Promise.all([
                axios.get(`${backend}/attendance/stats`, {
                    params: {
                        section,
                        date_from: dateFrom || undefined,
                        date_to: dateTo || undefined,
                    },
                }),
                axios.get(`${backend}/attendance/sessions`, {
                    params: {
                        section,
                        date_from: dateFrom || undefined,
                        date_to: dateTo || undefined,
                        limit: 50,
                    },
                }),
            ]);

            const timeseries = sResp.data.timeseries || [];
            setStats(timeseries);

            const filteredSessions = sessResp.data.sessions || [];
            setSessions(filteredSessions);

            // ✅ compute KPIs based on filtered sessions
            let present = 0,
                total = 0;
            for (const s of filteredSessions) {
                for (const r of s.records || []) {
                    total += 1;
                    if (r.present) present += 1;
                }
            }
            setKpis({ present, total });
            console.log({ present, total });
        } catch (err) {
            setError("Failed to load data");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };


    const downloadCSV = (session) => {
        const rows = [["id", "name", "present", "email_sent"]];
        (session.records || []).forEach((r) =>
            rows.push([
                r.id,
                r.name || "",
                r.present ? "1" : "0",
                r.email_sent ? "1" : "0",
            ])
        );
        const csv = rows
            .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `attendance_${session.section}_${session.date}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    const chartData = stats.map((s) => ({
        date: s.date,
        present: s.presentCount,
        total: s.total,
    }));

    const presentCount = kpis.present;
    const absentCount = kpis.total - kpis.present;
    const presentRate = kpis.total
        ? Math.round((presentCount / kpis.total) * 100)
        : 0;

    return (
        <div className="w-full min-h-[89vh] bg-gradient-to-br from-blue-100 via-white to-blue-200 p-6">
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-6 text-blue-700">
                    Attendance Dashboard
                </h1>

                {/* Filters */}
                <div className="flex flex-wrap gap-3 items-center mb-6 bg-white rounded-xl shadow-md p-4">
                    <select
                        className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-400"
                        value={section}
                        onChange={(e) => setSection(e.target.value)}
                    >
                        <option value="">Select section</option>
                        {sections.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </select>

                    <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-400"
                    />
                    <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-400"
                    />

                    <button
                        onClick={() => fetchData()}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium shadow hover:bg-blue-700 transition"
                    >
                        Refresh
                    </button>

                    <div className="ml-auto flex items-center gap-2">
                        <div className="text-sm text-gray-600">Export</div>
                        <button
                            className="p-2 rounded-lg border hover:bg-gray-50"
                            onClick={() => {
                                const rows = [
                                    ["section", "date", "id", "name", "present", "email_sent"],
                                ];
                                sessions.forEach((s) => {
                                    (s.records || []).forEach((r) =>
                                        rows.push([
                                            s.section,
                                            s.date,
                                            r.id,
                                            r.name || "",
                                            r.present ? "1" : "0",
                                            r.email_sent ? "1" : "0",
                                        ])
                                    );
                                });
                                const csv = rows
                                    .map((r) =>
                                        r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
                                    )
                                    .join("\n");
                                const blob = new Blob([csv], { type: "text/csv" });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `attendance_export_${section || "all"}.csv`;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                URL.revokeObjectURL(url);
                            }}
                        >
                            <Download size={16} className="text-blue-600" />
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="text-red-600 bg-red-100 p-2 rounded mb-4">
                        {error}
                    </div>
                )}

                {/* KPI cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="p-4 bg-white rounded-xl shadow border-l-4 border-blue-600">
                        <div className="text-sm text-gray-500">Present</div>
                        <div className="text-2xl font-bold text-blue-700">
                            {presentCount}
                        </div>
                    </div>
                    <div className="p-4 bg-white rounded-xl shadow border-l-4 border-red-500">
                        <div className="text-sm text-gray-500">Absent</div>
                        <div className="text-2xl font-bold text-red-600">{absentCount}</div>
                    </div>
                    <div className="p-4 bg-white rounded-xl shadow border-l-4 border-green-500">
                        <div className="text-sm text-gray-500">% Present</div>
                        <div className="text-2xl font-bold text-green-600">
                            {presentRate}%
                        </div>
                    </div>
                    <div className="p-4 bg-white rounded-xl shadow border-l-4 border-indigo-500">
                        <div className="text-sm text-gray-500">Sessions</div>
                        <div className="text-2xl font-bold text-indigo-600">
                            {sessions.length}
                        </div>
                    </div>
                </div>

                {/* Chart + Sessions */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white p-4 rounded-xl shadow">
                        <h3 className="font-semibold mb-2 text-blue-700">
                            Attendance over time
                        </h3>
                        <div style={{ height: 260 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="date" />
                                    <YAxis />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="present" stroke="#2563eb" />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="mt-4">
                            <h4 className="font-medium text-blue-700">Recent sessions</h4>
                            <div className="mt-2 overflow-auto max-h-60">
                                <table className="w-full border-collapse text-sm">
                                    <thead className="text-gray-600 bg-gray-100">
                                        <tr className="text-left">
                                            <th className="py-2 px-2">Date</th>
                                            <th>Present</th>
                                            <th>Total</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sessions.map((s) => {
                                            const present = (s.records || []).filter(
                                                (r) => r.present
                                            ).length;
                                            const total = (s.records || []).length;
                                            return (
                                                <tr key={s._id} className="border-t hover:bg-gray-50">
                                                    <td className="py-2 px-2">{s.date}</td>
                                                    <td>{present}</td>
                                                    <td>{total}</td>
                                                    <td>
                                                        <button
                                                            className="text-sm text-blue-600 underline mr-2"
                                                            onClick={() => setSelectedSession(s)}
                                                        >
                                                            View
                                                        </button>
                                                        <button
                                                            className="text-sm text-gray-600"
                                                            onClick={() => downloadCSV(s)}
                                                        >
                                                            CSV
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 rounded-xl shadow">
                        <h3 className="font-semibold mb-2 text-green-700">
                            Top attendees
                        </h3>
                        <div>
                            {(() => {
                                const counts = {};
                                sessions.forEach((s) => {
                                    (s.records || []).forEach((r) => {
                                        const key = r.id;
                                        if (!counts[key])
                                            counts[key] = {
                                                id: key,
                                                name: r.name || key,
                                                present: 0,
                                                total: 0,
                                            };
                                        counts[key].total += 1;
                                        if (r.present) counts[key].present += 1;
                                    });
                                });
                                const arr = Object.values(counts).map((v) => ({
                                    ...v,
                                    absentCount: v.total - v.present,
                                    rate: v.total ? v.present / v.total : 0,
                                }));
                                // ✅ Sort in descending order (best attendance first)
                                arr.sort((a, b) => b.rate - a.rate);

                                return arr.slice(0, 6).map((a) => (
                                    <div
                                        key={a.id}
                                        className="py-2 flex items-center justify-between border-b"
                                    >
                                        <div>
                                            <div className="text-sm font-medium text-gray-800">{a.name}</div>
                                            <div className="text-xs text-gray-500">
                                                {a.present}/{a.total} present
                                            </div>
                                        </div>
                                        <div className="flex flex-col items-end">
                                            <div className="text-xs text-gray-500">Attendance %</div>
                                            <div className="text-sm font-semibold text-green-600">
                                                {Math.round(a.rate * 100)}%
                                            </div>
                                        </div>
                                    </div>
                                ));
                            })()}
                        </div>
                    </div>
                </div>

                {/* Modal */}
                {selectedSession && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                        <div className="bg-white max-w-2xl w-full p-6 rounded-xl shadow-lg">
                            <div className="flex items-start justify-between">
                                <h3 className="text-lg font-semibold text-blue-700">
                                    Session {selectedSession.date} — {selectedSession.section}
                                </h3>
                                <button
                                    onClick={() => setSelectedSession(null)}
                                    className="text-gray-600 hover:text-gray-800"
                                >
                                    Close
                                </button>
                            </div>

                            <div className="mt-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <h4 className="font-medium text-blue-700">Records</h4>
                                        <table className="w-full text-sm mt-2">
                                            <thead className="text-left text-xs text-gray-500 bg-gray-100">
                                                <tr>
                                                    <th className="px-2 py-1">Name</th>
                                                    <th>Present</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {(selectedSession.records || []).map((r) => (
                                                    <tr key={r.id} className="border-t">
                                                        <td className="py-2 px-2">{r.name || r.id}</td>
                                                        <td>{r.present ? "✅" : "—"}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div>
                                        <h4 className="font-medium text-blue-700">Metadata</h4>
                                        <div className="mt-2 text-sm text-gray-700">
                                            <div>
                                                <strong>Created:</strong>{" "}
                                                {selectedSession.created_at}
                                            </div>
                                            <div className="mt-2">
                                                <strong>Records:</strong>{" "}
                                                {(selectedSession.records || []).length}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 flex gap-2">
                                    <button
                                        className="px-3 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700"
                                        onClick={() => {
                                            downloadCSV(selectedSession);
                                        }}
                                    >
                                        Download CSV
                                    </button>
                                    <button
                                        className="px-3 py-2 rounded-lg border hover:bg-gray-50"
                                        onClick={() => setSelectedSession(null)}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
