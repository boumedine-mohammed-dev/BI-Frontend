"use client";
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Tooltip,
    Legend,
    Filler,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Tooltip,
    Legend,
    Filler
);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const fmtRevenue = (n) => {
    if (!n && n !== 0) return "—";
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
    return `$${n.toFixed(0)}`;
};

const fmtNum = (n) => {
    if (!n && n !== 0) return "—";
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(0)}k`;
    return `${n}`;
};

// ── Pagination helper ─────────────────────────────────────────────────────────
function getPageNumbers(currentPage, totalPages) {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = [1];
    if (currentPage > 3) pages.push("...");
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
        pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
}

// ── Products Modal ────────────────────────────────────────────────────────────
function ProductsModal({ products, onClose }) {
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const totalPages = Math.ceil(products.length / pageSize);
    const start = (currentPage - 1) * pageSize;
    const slice = products.slice(start, start + pageSize);
    const pageNums = getPageNumbers(currentPage, totalPages);

    const goToPage = useCallback((p) => {
        if (p < 1 || p > totalPages) return;
        setCurrentPage(p);
    }, [totalPages]);

    const handlePageSizeChange = (e) => {
        setPageSize(Number(e.target.value));
        setCurrentPage(1);
    };

    // Close on Escape key
    useEffect(() => {
        const handler = (e) => { if (e.key === "Escape") onClose(); };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col w-full max-w-3xl max-h-[88vh]">

                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
                    <div className="flex items-baseline gap-2">
                        <h2 className="font-bold text-base">All Products</h2>
                        <span className="text-xs text-slate-400">({products.length} total)</span>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm"
                    >
                        ✕
                    </button>
                </div>

                {/* Table */}
                <div className="overflow-y-auto flex-1">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10">
                            <tr>
                                <th className="px-6 py-3 text-slate-500 uppercase text-[10px] font-bold">#</th>
                                <th className="px-6 py-3 text-slate-500 uppercase text-[10px] font-bold">Product ID</th>
                                <th className="px-6 py-3 text-slate-500 uppercase text-[10px] font-bold">Category</th>
                                <th className="px-6 py-3 text-slate-500 uppercase text-[10px] font-bold text-right">Revenue</th>
                                <th className="px-6 py-3 text-slate-500 uppercase text-[10px] font-bold text-right">Units Sold</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {slice.map((p, i) => (
                                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                    <td className="px-6 py-3 text-slate-400 text-xs font-mono">{start + i + 1}</td>
                                    <td className="px-6 py-3 font-medium">{p.product_id}</td>
                                    <td className="px-6 py-3 text-slate-500 dark:text-slate-400">{p.category}</td>
                                    <td className="px-6 py-3 text-right font-semibold">{fmtRevenue(p.revenue)}</td>
                                    <td className="px-6 py-3 text-right text-slate-500">{fmtNum(p.units)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Modal Footer — Pagination */}
                <div className="flex items-center justify-between gap-4 px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex-shrink-0 flex-wrap">

                    {/* Rows per page */}
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">Rows per page:</span>
                        <select
                            value={pageSize}
                            onChange={handlePageSizeChange}
                            className="text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                        </select>
                    </div>

                    {/* Page controls */}
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400">
                            {start + 1}–{Math.min(start + pageSize, products.length)} of {products.length}
                        </span>

                        <div className="flex items-center gap-1">
                            {/* First */}
                            <button
                                onClick={() => goToPage(1)}
                                disabled={currentPage === 1}
                                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-default transition-colors"
                            >
                                «
                            </button>

                            {/* Prev */}
                            <button
                                onClick={() => goToPage(currentPage - 1)}
                                disabled={currentPage === 1}
                                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-default transition-colors"
                            >
                                ‹ Prev
                            </button>

                            {/* Page numbers */}
                            {pageNums.map((p, idx) =>
                                p === "..." ? (
                                    <span key={`ellipsis-${idx}`} className="px-1 text-xs text-slate-400">…</span>
                                ) : (
                                    <button
                                        key={p}
                                        onClick={() => goToPage(p)}
                                        className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${p === currentPage
                                            ? "bg-[#ff9900] text-white border-[#ff9900] font-semibold"
                                            : "border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                                            }`}
                                    >
                                        {p}
                                    </button>
                                )
                            )}

                            {/* Next */}
                            <button
                                onClick={() => goToPage(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-default transition-colors"
                            >
                                Next ›
                            </button>

                            {/* Last */}
                            <button
                                onClick={() => goToPage(totalPages)}
                                disabled={currentPage === totalPages}
                                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-default transition-colors"
                            >
                                »
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {

    const [kpis, setKpis] = useState({});
    const [categories, setCategories] = useState([]);
    const [regions, setRegions] = useState([]);
    const [payments, setPayments] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [revenueOverTime, setRevenueOverTime] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAllProducts, setShowAllProducts] = useState(false);

    useEffect(() => {
        const fetches = [
            axios.get("http://127.0.0.1:8000/dashboard/kpis/").then(res => setKpis(res.data)),
            axios.get("http://127.0.0.1:8000/dashboard/sales-category/").then(res => setCategories(res.data)),
            axios.get("http://127.0.0.1:8000/dashboard/revenue-region/").then(res => setRegions(res.data)),
            axios.get("http://127.0.0.1:8000/dashboard/payment-distribution/").then(res => setPayments(res.data)),
            axios.get("http://127.0.0.1:8000/products/top/").then(res => setTopProducts(res.data)),
            setAllProducts(topProducts),
            axios.get("http://127.0.0.1:8000/dashboard/revenue-over-time/").then(res => setRevenueOverTime(res.data)),
        ];
        Promise.allSettled(fetches).finally(() => setLoading(false));
    }, []);

    // ── Chart.js data configs ─────────────────────────────────────────────────

    const lineLabels = revenueOverTime.map(d => `${MONTHS[(d.month ?? 1) - 1]} ${d.year}`);
    const lineData = {
        labels: lineLabels,
        datasets: [{
            label: "Revenue",
            data: revenueOverTime.map(d => d.revenue),
            borderColor: "#ff9900",
            backgroundColor: "rgba(255,153,0,0.12)",
            borderWidth: 2.5,
            pointRadius: 3,
            pointBackgroundColor: "#ff9900",
            fill: true,
            tension: 0.4,
        }],
    };
    const lineOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { mode: "index", intersect: false } },
        scales: {
            x: { grid: { display: false }, ticks: { maxTicksLimit: 6, font: { size: 10 }, color: "#94a3b8" } },
            y: {
                grid: { color: "rgba(148,163,184,0.1)" },
                ticks: { font: { size: 10 }, color: "#94a3b8", callback: v => fmtRevenue(v) },
            },
        },
    };

    const sortedRegions = [...regions].sort((a, b) => b.revenue - a.revenue);
    const barData = {
        labels: sortedRegions.map(r => r.region),
        datasets: [{
            label: "Revenue",
            data: sortedRegions.map(r => r.revenue),
            backgroundColor: [
                "rgba(255,153,0,0.85)", "rgba(255,153,0,0.65)",
                "rgba(255,153,0,0.45)", "rgba(255,153,0,0.30)", "rgba(255,153,0,0.18)",
            ],
            borderRadius: 6,
            borderSkipped: false,
        }],
    };
    const barOptions = {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: "y",
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmtRevenue(ctx.raw) } } },
        scales: {
            x: {
                grid: { color: "rgba(148,163,184,0.1)" },
                ticks: { font: { size: 10 }, color: "#94a3b8", callback: v => fmtRevenue(v) },
            },
            y: { grid: { display: false }, ticks: { font: { size: 11, weight: "600" }, color: "#64748b" } },
        },
    };

    const doughnutData = {
        labels: payments.map(p => p.method),
        datasets: [{
            data: payments.map(p => p.count),
            backgroundColor: [
                "rgba(255,153,0,0.85)", "rgba(255,153,0,0.65)",
                "rgba(255,153,0,0.45)", "rgba(255,153,0,0.30)", "rgba(255,153,0,0.18)",
            ],
            borderWidth: 0,
            hoverOffset: 6,
        }],
    };
    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "72%",
        plugins: {
            legend: {
                position: "right",
                labels: { font: { size: 11 }, color: "#64748b", padding: 14, usePointStyle: true, pointStyleWidth: 8 },
            },
            tooltip: {
                callbacks: {
                    label: ctx => {
                        const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                        const pct = total ? ((ctx.raw / total) * 100).toFixed(0) : 0;
                        return ` ${ctx.label}: ${pct}%`;
                    },
                },
            },
        },
    };

    const sortedCats = [...categories].sort((a, b) => b.revenue - a.revenue);
    const catBarData = {
        labels: sortedCats.map(c => c.category),
        datasets: [{
            label: "Revenue",
            data: sortedCats.map(c => c.revenue),
            backgroundColor: [
                "rgba(255,153,0,0.85)", "rgba(255,153,0,0.65)",
                "rgba(255,153,0,0.45)", "rgba(255,153,0,0.30)", "rgba(255,153,0,0.18)",
            ],
            borderRadius: 6,
            borderSkipped: false,
        }],
    };
    const catBarOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmtRevenue(ctx.raw) } } },
        scales: {
            x: { grid: { display: false }, ticks: { font: { size: 10 }, color: "#94a3b8" } },
            y: {
                grid: { color: "rgba(148,163,184,0.1)" },
                ticks: { font: { size: 10 }, color: "#94a3b8", callback: v => fmtRevenue(v) },
            },
        },
    };

    const totalRevenueDisplay = kpis.total_revenue ? `$${(kpis.total_revenue / 1_000_000).toFixed(1)}M` : "—";
    const totalOrders = kpis.total_orders ? fmtNum(kpis.total_orders) : "—";
    const totalQty = kpis.total_quantity ? fmtNum(kpis.total_quantity) : "—";
    const avgDiscount = kpis.avg_discount != null ? `${kpis.avg_discount.toFixed(1)}%` : "—";
    const avgRating = kpis.avg_rating != null ? kpis.avg_rating.toFixed(1) : "—";

    // Fallback: if no dedicated /products/all/ endpoint, use topProducts for the modal
    const productsForModal = allProducts.length > 0 ? allProducts : topProducts;

    return (
        <div className="bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100">
            <div className="flex h-screen overflow-hidden">

                {/* ── Main ── */}
                <main className="flex-1 flex flex-col overflow-y-auto">
                    <div className="p-8 space-y-8">

                        {/* ── KPI Cards ── */}
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                            {[
                                { label: "Total Revenue", value: totalRevenueDisplay },
                                { label: "Total Orders", value: totalOrders },
                                { label: "Total Quantity", value: totalQty },
                                { label: "Avg Discount", value: avgDiscount },
                                { label: "Avg Rating", value: avgRating, isRating: true, raw: kpis.avg_rating },
                            ].map(({ label, value, isRating, raw }) => (
                                <div key={label} className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
                                    </div>
                                    <div className="mt-1 flex items-baseline gap-2">
                                        <span className="text-2xl font-bold">{value}</span>
                                    </div>
                                    {isRating ? (
                                        <div className="mt-3 flex gap-0.5">
                                            {[1, 2, 3, 4, 5].map(s => (
                                                <span key={s} className={`material-symbols-outlined text-sm ${s <= Math.round(raw ?? 0) ? "text-primary" : "text-slate-200 dark:text-slate-700"}`}>star</span>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="mt-3 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                            <div className="bg-primary h-full rounded-full" style={{ width: "60%" }}></div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* ── Line chart: Revenue Over Time ── */}
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="font-bold">Revenue Over Time</h3>
                                <span className="text-xs text-slate-400">{revenueOverTime.length} data points</span>
                            </div>
                            <div style={{ height: 260 }}>
                                {revenueOverTime.length > 0
                                    ? <Line data={lineData} options={lineOptions} />
                                    : <div className="h-full flex items-center justify-center text-slate-400 text-sm">No data</div>
                                }
                            </div>
                        </div>

                        {/* ── Bar: Categories + Doughnut: Payment ── */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                                <h3 className="font-bold mb-6">Sales by Category</h3>
                                <div style={{ height: 240 }}>
                                    {categories.length > 0
                                        ? <Bar data={catBarData} options={catBarOptions} />
                                        : <div className="h-full flex items-center justify-center text-slate-400 text-sm">No data</div>
                                    }
                                </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                                <h3 className="font-bold mb-6">Payment Distribution</h3>
                                <div style={{ height: 240 }}>
                                    {payments.length > 0
                                        ? <Doughnut data={doughnutData} options={doughnutOptions} />
                                        : <div className="h-full flex items-center justify-center text-slate-400 text-sm">No data</div>
                                    }
                                </div>
                            </div>
                        </div>

                        {/* ── Horizontal Bar: Revenue by Region ── */}
                        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800">
                            <h3 className="font-bold mb-6">Revenue by Region</h3>
                            <div style={{ height: Math.max(180, regions.length * 52) }}>
                                {regions.length > 0
                                    ? <Bar data={barData} options={barOptions} />
                                    : <div className="h-full flex items-center justify-center text-slate-400 text-sm">No data</div>
                                }
                            </div>
                        </div>

                        {/* ── Top Products Table ── */}
                        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                                <h3 className="font-bold">Top 10 Products</h3>
                                <button
                                    onClick={() => setShowAllProducts(true)}
                                    className="text-primary text-xs font-bold hover:underline"
                                >
                                    View All Products
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 uppercase text-[10px] font-bold">
                                        <tr>
                                            <th className="px-6 py-4">#</th>
                                            <th className="px-6 py-4">Product ID</th>
                                            <th className="px-6 py-4">Category</th>
                                            <th className="px-6 py-4 text-right">Revenue</th>
                                            <th className="px-6 py-4 text-right">Units Sold</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {topProducts.length > 0
                                            ? topProducts.slice(0, 10).map((p, i) => (
                                                <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                                    <td className="px-6 py-4 text-slate-400 text-xs font-mono">{i + 1}</td>
                                                    <td className="px-6 py-4 font-medium">{p.product_id}</td>
                                                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{p.category}</td>
                                                    <td className="px-6 py-4 text-right font-semibold">{fmtRevenue(p.revenue)}</td>
                                                    <td className="px-6 py-4 text-right text-slate-500">{fmtNum(p.units)}</td>
                                                </tr>
                                            ))
                                            : (
                                                <tr>
                                                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400 text-sm">No products data</td>
                                                </tr>
                                            )
                                        }
                                    </tbody>
                                </table>
                            </div>
                        </div>

                    </div>
                    <footer className="p-8 text-center text-slate-400 text-xs">
                        © 2024 Enterprise BI Sales Analytics. Confidential Executive Access.
                    </footer>
                </main>
            </div>

            {/* ── All Products Modal ── */}
            {showAllProducts && productsForModal.length > 0 && (
                <ProductsModal
                    products={productsForModal}
                    onClose={() => setShowAllProducts(false)}
                />
            )}
        </div>
    );
}