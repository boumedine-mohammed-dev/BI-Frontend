"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import {
    Chart,
    LineController, LineElement, PointElement, LinearScale, CategoryScale,
    BarController, BarElement, DoughnutController, ArcElement,
    Tooltip, Legend, Filler,
} from "chart.js";

Chart.register(
    LineController, LineElement, PointElement, LinearScale, CategoryScale,
    BarController, BarElement, DoughnutController, ArcElement, Tooltip, Legend, Filler
);

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

// ─── helpers ─────────────────────────────────────────────────────────────────

const MONTH_NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmt(n) {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
}

function fmtCurrency(n) {
    return new Intl.NumberFormat("en-US", {
        style: "currency", currency: "USD", maximumFractionDigits: 0,
    }).format(n);
}

const PALETTE = ["#ff9900", "#fbbf24", "#f59e0b", "#d97706", "#b45309", "#78350f", "#92400e", "#451a03"];

// ─── Export CSV ───────────────────────────────────────────────────────────────

function exportToCSV(orders) {
    if (!orders.length) return;

    const headers = [
        "Order ID", "Date", "Product", "Region", "Payment",
        "Quantity Sold", "Price", "Discount %", "Discount Price",
        "Total Revenue", "Review Count",
    ];

    const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    const rows = orders.map((o) => [
        String(o.order_id).padStart(4, "0"),
        o.date,
        escape(o.product),
        o.region,
        o.payment,
        o.quantity_sold,
        o.price,
        o.discount_percent,
        o.discount_price,
        o.total_revenue,
        o.review_count,
    ].join(","));

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function getPageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [1];
    if (current > 3) pages.push("...");
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
    if (current < total - 2) pages.push("...");
    pages.push(total);
    return pages;
}

// ─── Chart wrappers ───────────────────────────────────────────────────────────

function LineChart({ labels, datasets, height = 180 }) {
    const ref = useRef(null);
    const chartRef = useRef(null);
    useEffect(() => {
        if (!ref.current || !labels?.length) return;
        chartRef.current?.destroy();
        chartRef.current = new Chart(ref.current, {
            type: "line",
            data: {
                labels,
                datasets: datasets.map((d, i) => ({
                    ...d,
                    borderColor: PALETTE[i % PALETTE.length],
                    backgroundColor: PALETTE[i % PALETTE.length] + "22",
                    fill: true, tension: 0.4, pointRadius: 3, pointHoverRadius: 6, borderWidth: 2,
                })),
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: datasets.length > 1 } },
                scales: {
                    x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                    y: { grid: { color: "#e2e8f022" }, ticks: { font: { size: 10 }, callback: (v) => fmtCurrency(v) } },
                },
            },
        });
        return () => chartRef.current?.destroy();
    }, [labels, datasets]);
    return <div className="relative w-full" style={{ height }}><canvas ref={ref} /></div>;
}

function BarChart({ labels, data, height = 160 }) {
    const ref = useRef(null);
    const chartRef = useRef(null);
    useEffect(() => {
        if (!ref.current || !labels?.length) return;
        chartRef.current?.destroy();
        chartRef.current = new Chart(ref.current, {
            type: "bar",
            data: {
                labels,
                datasets: [{
                    data,
                    backgroundColor: labels.map((_, i) => PALETTE[i % PALETTE.length] + "cc"),
                    borderRadius: 6, borderSkipped: false,
                }],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { display: false }, ticks: { font: { size: 10 } } },
                    y: { grid: { color: "#e2e8f022" }, ticks: { font: { size: 10 }, callback: (v) => fmtCurrency(v) } },
                },
            },
        });
        return () => chartRef.current?.destroy();
    }, [labels, data]);
    return <div className="relative w-full" style={{ height }}><canvas ref={ref} /></div>;
}

function DoughnutChart({ labels, data, height = 160 }) {
    const ref = useRef(null);
    const chartRef = useRef(null);
    useEffect(() => {
        if (!ref.current || !labels?.length) return;
        chartRef.current?.destroy();
        chartRef.current = new Chart(ref.current, {
            type: "doughnut",
            data: {
                labels,
                datasets: [{
                    data,
                    backgroundColor: PALETTE.slice(0, labels.length),
                    borderWidth: 2, borderColor: "#fff", hoverOffset: 6,
                }],
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: "65%",
                plugins: { legend: { position: "bottom", labels: { font: { size: 10 }, padding: 10 } } },
            },
        });
        return () => chartRef.current?.destroy();
    }, [labels, data]);
    return <div className="relative w-full" style={{ height }}><canvas ref={ref} /></div>;
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({ label, value }) {
    return (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <p className="text-[13px] text-slate-500 font-medium m-0">{label}</p>
            <h3 className="text-[22px] font-bold mt-2 mb-0">{value}</h3>
        </div>
    );
}

// ─── Chart Card ───────────────────────────────────────────────────────────────

function ChartCard({ title, subtitle, children }) {
    return (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-3">
            <div>
                <h4 className="m-0 font-bold text-sm">{title}</h4>
                <p className="m-0 text-[11px] text-slate-400">{subtitle}</p>
            </div>
            {children}
        </div>
    );
}

// ─── Loading / Error ──────────────────────────────────────────────────────────

function LoadingScreen() {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
                <div className="w-10 h-10 border-4 border-slate-200 border-t-[#ff9900] rounded-full animate-spin mx-auto mb-4" />
                <p className="text-slate-500 text-sm">Loading dashboard data…</p>
            </div>
        </div>
    );
}

function ErrorScreen({ message }) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="bg-red-50 border border-red-200 rounded-xl p-8 max-w-sm text-center">
                <p className="text-4xl mb-3">⚠️</p>
                <h3 className="text-red-800 font-bold mb-2">Failed to load data</h3>
                <p className="text-red-700 text-[13px]">{message}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-4 bg-[#ff9900] hover:bg-[#e68a00] text-white rounded-lg px-5 py-2 cursor-pointer font-semibold text-sm border-none transition-colors"
                >
                    Retry
                </button>
            </div>
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const PAGE_SIZE_OPTIONS = [10, 20, 50];

export default function OrdersPage() {
    const [kpis, setKpis] = useState(null);
    const [revenueTime, setRevenueTime] = useState([]);
    const [salesCategory, setSalesCategory] = useState([]);
    const [paymentDist, setPaymentDist] = useState([]);
    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    useEffect(() => {
        async function fetchAll() {
            try {
                setLoading(true);
                const [kpiRes, revRes, catRes, payRes, ordRes] = await Promise.all([
                    fetch(`${API_BASE}/dashboard/kpis/`),
                    fetch(`${API_BASE}/dashboard/revenue-time/`),
                    fetch(`${API_BASE}/dashboard/sales-category/`),
                    fetch(`${API_BASE}/dashboard/payment-distribution/`),
                    fetch(`${API_BASE}/orders/`),
                ]);
                if (!kpiRes.ok || !revRes.ok || !catRes.ok || !payRes.ok || !ordRes.ok)
                    throw new Error("One or more API requests failed");
                const [kpiData, revData, catData, payData, ordData] = await Promise.all([
                    kpiRes.json(), revRes.json(), catRes.json(), payRes.json(), ordRes.json(),
                ]);
                setKpis(kpiData);
                setRevenueTime(revData);
                setSalesCategory(catData);
                setPaymentDist(payData);
                setOrders(ordData);
            } catch (e) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        }
        fetchAll();
    }, []);

    // Reset to page 1 when search or page size changes
    useEffect(() => { setCurrentPage(1); }, [search, pageSize]);

    // Derived chart data
    const revenueLabels = revenueTime.map((r) => `${MONTH_NAMES[r.month]} ${r.year}`);
    const revenueValues = revenueTime.map((r) => r.revenue);
    const catLabels = salesCategory.map((c) => c.category);
    const catValues = salesCategory.map((c) => c.revenue);
    const payLabels = paymentDist.map((p) => p.method);
    const payValues = paymentDist.map((p) => p.count);

    // Filtered + paginated orders
    const filteredOrders = orders.filter((o) =>
        String(o.order_id).toLowerCase().includes(search.toLowerCase())
    );
    const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);
    const pageStart = (safePage - 1) * pageSize;
    const pageSlice = filteredOrders.slice(pageStart, pageStart + pageSize);
    const pageNums = getPageNumbers(safePage, totalPages);

    const goTo = useCallback((p) => {
        if (p < 1 || p > totalPages) return;
        setCurrentPage(p);
    }, [totalPages]);

    if (loading) return <LoadingScreen />;
    if (error) return <ErrorScreen message={error} />;
    console.log(orders);
    return (
        <div className="flex min-h-screen bg-[#f8f7f5]">
            <main className="flex-1 flex flex-col">
                <div className="p-8 flex flex-col gap-6">

                    {/* KPI Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                        <KpiCard label="Total Revenue" value={fmtCurrency(kpis?.total_revenue ?? 0)} />
                        <KpiCard label="Total Orders" value={fmt(kpis?.total_orders ?? 0)} />
                        <KpiCard label="Total Quantity" value={fmt(kpis?.total_quantity ?? 0)} />
                        <KpiCard label="Avg Discount" value={`${(kpis?.avg_discount ?? 0).toFixed(1)}%`} />
                        <KpiCard label="Avg Rating" value={(kpis?.avg_rating ?? 0).toFixed(2)} />
                    </div>

                    {/* Charts Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] gap-5">
                        <ChartCard title="Revenue Over Time" subtitle="Monthly breakdown">
                            <LineChart labels={revenueLabels} datasets={[{ label: "Revenue", data: revenueValues }]} height={180} />
                        </ChartCard>
                        <ChartCard title="Top Categories" subtitle="Sales by department">
                            <BarChart labels={catLabels} data={catValues} height={180} />
                        </ChartCard>
                        <ChartCard title="Payment Methods" subtitle="All-time preferred">
                            <DoughnutChart labels={payLabels} data={payValues} height={180} />
                        </ChartCard>
                    </div>

                    {/* Orders Table Card */}
                    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">

                        {/* Toolbar */}
                        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <h4 className="font-bold text-[15px] m-0">Order Records</h4>
                                <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                                    {filteredOrders.length} of {orders.length} orders
                                </span>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                {/* Search */}
                                <input
                                    type="text"
                                    placeholder="Search by order ID…"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="border border-slate-200 rounded-lg px-3 py-1.5 text-[13px] text-slate-700 placeholder-slate-400 outline-none focus:border-[#ff9900] focus:ring-1 focus:ring-[#ff9900]/30 w-48"
                                />

                                {/* Export CSV button */}
                                <button
                                    onClick={() => exportToCSV(filteredOrders)}
                                    className="flex items-center gap-1.5 bg-[#ff9900] hover:bg-[#e68a00] active:scale-[0.97] text-white px-4 py-1.5 rounded-lg font-semibold text-[13px] transition-all cursor-pointer border-none"
                                >
                                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                                        <path d="M8 1v9m0 0L5 7m3 3 3-3M2 12v2a1 1 0 001 1h10a1 1 0 001-1v-2"
                                            stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    Export CSV
                                </button>
                            </div>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-[13px]">
                                <thead>
                                    <tr className="bg-slate-50">
                                        {[
                                            { label: "#", right: false },
                                            { label: "Order ID", right: false },
                                            { label: "Date", right: false },
                                            { label: "Product", right: false },
                                            { label: "Region", right: false },
                                            { label: "Payment", right: false },
                                            { label: "Qty Sold", right: true },
                                            { label: "Price", right: true },
                                            { label: "Discount %", right: true },
                                            { label: "Discount Price", right: true },
                                            { label: "Total Revenue", right: true },
                                            { label: "Reviews", right: true },
                                        ].map(({ label, right }) => (
                                            <th
                                                key={label}
                                                className={`px-6 py-3 text-[11px] font-bold text-slate-500 uppercase tracking-wide whitespace-nowrap ${right ? "text-right" : "text-left"}`}
                                            >
                                                {label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageSlice.length === 0 ? (
                                        <tr>
                                            <td colSpan={12} className="px-6 py-10 text-center text-slate-400">
                                                No orders found.
                                            </td>
                                        </tr>
                                    ) : (
                                        pageSlice.map((order, i) => (
                                            <tr
                                                key={i}
                                                className={`border-t border-slate-100 transition-colors hover:bg-orange-50 ${i % 2 === 0 ? "bg-white" : "bg-slate-50/40"}`}
                                            >
                                                <td className="px-6 py-3.5 text-slate-400 text-xs font-mono">
                                                    {pageStart + i + 1}
                                                </td>
                                                <td className="px-6 py-3.5 font-semibold text-slate-700">
                                                    #{String(order.order_id).padStart(4, "0")}
                                                </td>
                                                <td className="px-6 py-3.5 text-slate-600 whitespace-nowrap">{order.date}</td>
                                                <td className="px-6 py-3.5 text-slate-600 max-w-[160px] truncate">{order.product}</td>
                                                <td className="px-6 py-3.5 text-slate-600">{order.region}</td>
                                                <td className="px-6 py-3.5 text-slate-600">{order.payment}</td>
                                                <td className="px-6 py-3.5 text-right text-slate-600">{fmt(order.quantity_sold)}</td>
                                                <td className="px-6 py-3.5 text-right text-slate-600">{fmtCurrency(order.price)}</td>
                                                <td className="px-6 py-3.5 text-right text-slate-600">{order.discount_percent}%</td>
                                                <td className="px-6 py-3.5 text-right text-slate-600">{fmtCurrency(order.discount_price)}</td>
                                                <td className="px-6 py-3.5 text-right font-bold text-slate-800">{fmtCurrency(order.total_revenue)}</td>
                                                <td className="px-6 py-3.5 text-right text-slate-500">{fmt(order.review_count)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        <div className="px-6 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">

                            {/* Rows per page selector */}
                            <div className="flex items-center gap-2">
                                <span className="text-[12px] text-slate-400">Rows per page:</span>
                                <select
                                    value={pageSize}
                                    onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                                    className="text-[12px] border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-700 cursor-pointer outline-none focus:border-[#ff9900]"
                                >
                                    {PAGE_SIZE_OPTIONS.map((s) => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Page controls */}
                            <div className="flex items-center gap-3">
                                <span className="text-[12px] text-slate-400">
                                    {pageStart + 1}–{Math.min(pageStart + pageSize, filteredOrders.length)} of {filteredOrders.length}
                                </span>

                                <div className="flex items-center gap-1">
                                    {/* First */}
                                    <button
                                        onClick={() => goTo(1)}
                                        disabled={safePage === 1}
                                        className="px-2.5 py-1.5 text-[12px] font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        «
                                    </button>

                                    {/* Prev */}
                                    <button
                                        onClick={() => goTo(safePage - 1)}
                                        disabled={safePage === 1}
                                        className="px-3 py-1.5 text-[12px] font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        ‹ Prev
                                    </button>

                                    {/* Page numbers */}
                                    {pageNums.map((p, idx) =>
                                        p === "..." ? (
                                            <span key={`e-${idx}`} className="px-1 text-[12px] text-slate-400">…</span>
                                        ) : (
                                            <button
                                                key={p}
                                                onClick={() => goTo(p)}
                                                className={`px-2.5 py-1.5 text-[12px] font-medium rounded-lg border transition-colors cursor-pointer ${p === safePage
                                                    ? "bg-[#ff9900] text-white border-[#ff9900]"
                                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                                                    }`}
                                            >
                                                {p}
                                            </button>
                                        )
                                    )}

                                    {/* Next */}
                                    <button
                                        onClick={() => goTo(safePage + 1)}
                                        disabled={safePage === totalPages}
                                        className="px-3 py-1.5 text-[12px] font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        Next ›
                                    </button>

                                    {/* Last */}
                                    <button
                                        onClick={() => goTo(totalPages)}
                                        disabled={safePage === totalPages}
                                        className="px-2.5 py-1.5 text-[12px] font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        »
                                    </button>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </main>
        </div>
    );
}