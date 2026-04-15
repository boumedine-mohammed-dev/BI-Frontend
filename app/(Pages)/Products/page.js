'use client'

import { useEffect, useRef, useState } from 'react'
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement,
    PointElement, LineElement, RadialLinearScale,
    Filler, Tooltip, Legend
} from 'chart.js'
import { Bar, Line, Radar } from 'react-chartjs-2'

ChartJS.register(
    CategoryScale, LinearScale, BarElement,
    PointElement, LineElement, RadialLinearScale,
    Filler, Tooltip, Legend
)

// ── Config ────────────────────────────────────────────────────────────────────
const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000'
const get = async (path) => {
    const r = await fetch(`${API}/${path}`, { cache: 'no-store' })
    if (!r.ok) throw new Error(path)
    return r.json()
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtM = (y, m) => `${MONTHS[m - 1]} ${String(y).slice(2)}`
const fmtCur = n => n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(0)}K` : `$${n}`
const fmtNum = n => new Intl.NumberFormat().format(n)

const TOOLTIP = { backgroundColor: '#1e293b', padding: 10, cornerRadius: 8, titleFont: { weight: 'bold' } }
const GRID = { color: '#f1f5f9' }
const TICKS = { color: '#94a3b8', font: { size: 10 } }

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export default function ProductsPage() {
    const [kpis, setKpis] = useState(null)
    const [categories, setCategories] = useState([])   // sales by category
    const [products, setProducts] = useState([])   // top products
    const [monthly, setMonthly] = useState([])   // revenue over time
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [page, setPage] = useState(0)

    const lineRef = useRef(null)
    const PER_PAGE = 5

    // ── Fetch ──────────────────────────────────────────────────────────────────
    useEffect(() => {
        Promise.all([
            get('dashboard/kpis/'),
            get('analytics/category-performance/'),
            get('products/top/'),
            get('products/daily-units/'),
        ])
            .then(([k, c, p, m]) => {
                setKpis(k)
                setCategories([...c].sort((a, b) => b.revenue - a.revenue))
                setProducts(p)
                setMonthly(m)
                setLoading(false)
            })
            .catch(e => { setError(e.message); setLoading(false) })
    }, [])

    // ── Gradient fill on line chart ────────────────────────────────────────────
    useEffect(() => {
        if (!lineRef.current) return
        const chart = lineRef.current
        const g = chart.ctx.createLinearGradient(0, 0, 0, 180)
        g.addColorStop(0, 'rgba(255,153,0,0.25)')
        g.addColorStop(1, 'rgba(255,153,0,0)')
        chart.data.datasets[0].backgroundColor = g
        chart.update('none')
    }, [monthly])

    // ── Derived ────────────────────────────────────────────────────────────────
    const topProduct = products[0]
    const bottomProduct = products[products.length - 1]
    const maxCatRev = categories[0]?.revenue || 1

    // Revenue trend labels + data
    const trendLabels = monthly.map(d => d.date.split('-').slice(1).join('/'))
    const trendData = monthly.map(d => d.revenue)
    console.log(trendLabels)
    console.log(trendData)
    // Units by day — derive from recent 7 days
    const dayLabels = monthly.map(d => d.date.split('-').slice(1).join('/'))
    const dayRevs = monthly.map(d => d.units)

    // Radar: use top 5 categories across 4 metrics (normalised 0-100)
    const radarLabels = ['Revenue', 'Units', 'Rating', 'Retention']
    const topCats = categories
    const maxRev2 = Math.max(...topCats.map(c => c.revenue)) || 1
    const maxUnits = Math.max(...topCats.map(c => c.units)) || 1
    const radarData = topCats.map(c => [
        Math.round(c.revenue / maxRev2 * 100),
        Math.round(c.units / maxUnits * 100),
        Math.round((c.avg_rating || 0) / 5 * 100),
        Math.round(100 - (c.avg_discount || 0)),   // Price retention inverse of discount
    ])
    console.log(radarData)

    // Paginated product table
    const pagedProducts = products.slice(page * PER_PAGE, (page + 1) * PER_PAGE)
    const totalPages = Math.ceil(products.length / PER_PAGE)

    // ── Loading / Error ────────────────────────────────────────────────────────
    if (loading) return (
        <div className="flex items-center justify-center h-screen bg-[#f8f7f5]">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-[#ff9900] border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-slate-500">Loading product data…</p>
            </div>
        </div>
    )

    if (error) return (
        <div className="flex items-center justify-center h-screen bg-[#f8f7f5]">
            <div className="text-center p-8 bg-white rounded-xl border border-red-100 shadow-sm max-w-sm">
                <span className="material-symbols-outlined text-red-400 text-5xl">error_outline</span>
                <p className="mt-3 font-semibold">Could not load data</p>
                <p className="text-xs text-slate-400 mt-1">{error}</p>
            </div>
        </div>
    )
    console.log(pagedProducts)
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    return (
        <div className="bg-[#f8f7f5] font-[Inter,sans-serif] text-slate-900 min-h-screen">
            <div className="flex h-screen overflow-hidden">

                {/* ── Main ─────────────────────────────────────────────────────────── */}
                <main className="flex-1 flex flex-col overflow-hidden">


                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto p-8 space-y-8">

                        {/* ── KPI Cards ────────────────────────────────────────────────── */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                            {/* Total Units Sold */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm">
                                <p className="text-slate-500 text-sm font-medium mb-1">Total Units Sold</p>
                                <h3 className="text-3xl font-bold">{fmtNum(kpis.total_quantity)}</h3>
                                <div className="flex items-center gap-1 mt-2 text-green-600 text-sm font-semibold">

                                    <span>{fmtNum(kpis.total_orders)} orders</span>

                                </div>
                            </div>

                            {/* Top Selling Product */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm ring-1 ring-[#ff9900]/30">
                                <p className="text-slate-500 text-sm font-medium mb-1">Top Selling Product</p>
                                <h3 className="text-2xl font-bold truncate">{topProduct?.product_id || '—'}</h3>
                                <div className="flex items-center gap-1 mt-2 text-[#ff9900] text-sm font-semibold">
                                    <span>{topProduct ? fmtCur(topProduct.revenue) : '—'} revenue</span>
                                </div>
                            </div>

                            {/* Lowest Performing */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm">
                                <p className="text-slate-500 text-sm font-medium mb-1">Lowest Performing</p>
                                <h3 className="text-2xl font-bold truncate">{bottomProduct?.product_id || '—'}</h3>
                                <div className="flex items-center gap-1 mt-2 text-red-500 text-sm font-semibold">
                                    <span>{bottomProduct ? fmtCur(bottomProduct.revenue) : '—'} revenue</span>
                                </div>
                            </div>

                            {/* Avg Rating */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm">
                                <p className="text-slate-500 text-sm font-medium mb-1">Avg Product Rating</p>
                                <div className="flex items-baseline gap-2">
                                    <h3 className="text-3xl font-bold">{kpis.avg_rating.toFixed(1)}</h3>
                                    <span className="text-slate-400 font-medium">/ 5.0</span>
                                </div>
                                <div className="flex items-center gap-1 mt-2 text-green-600 text-sm font-semibold">
                                    <span className="material-symbols-outlined text-sm">grade</span>
                                    <span>{kpis.avg_discount.toFixed(1)}% avg discount</span>
                                </div>
                            </div>
                        </div>

                        {/* ── Charts Grid ───────────────────────────────────────────────── */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                            {/* Revenue by Category — Horizontal Bar (Chart.js) */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm">
                                <h4 className="text-lg font-bold mb-4">Revenue by Category</h4>
                                <div style={{ height: 220 }}>
                                    <Bar
                                        data={{
                                            labels: categories.map(c => c.category),
                                            datasets: [{
                                                data: categories.map(c => c.revenue),
                                                backgroundColor: categories.map((_, i) =>
                                                    `rgba(255,153,0,${1 - i * (0.6 / Math.max(categories.length, 1))})`
                                                ),
                                                borderRadius: 6,
                                                borderSkipped: false,
                                            }],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            indexAxis: 'y',
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: { ...TOOLTIP, callbacks: { label: ctx => fmtCur(ctx.parsed.x) } },
                                            },
                                            scales: {
                                                x: { grid: GRID, border: { display: false }, ticks: { ...TICKS, callback: v => fmtCur(Number(v)) } },
                                                y: { grid: { display: false }, border: { display: false }, ticks: { ...TICKS, font: { size: 11, weight: 'bold' } } },
                                            },
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Units Sold by Day — Vertical Bar (Chart.js) */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm">
                                <h4 className="text-lg font-bold mb-4">Units Sold by Day</h4>
                                <div style={{ height: 220 }}>
                                    <Bar
                                        data={{
                                            labels: dayLabels,
                                            datasets: [{
                                                label: 'Units Sold',
                                                data: dayRevs,
                                                backgroundColor: dayRevs.map((v, i) =>
                                                    i === dayRevs.indexOf(Math.max(...dayRevs))
                                                        ? '#ff9900'
                                                        : 'rgba(255,153,0,0.4)'
                                                ),
                                                borderRadius: { topLeft: 6, topRight: 6 },
                                                borderSkipped: false,
                                            }],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    ...TOOLTIP,
                                                    callbacks: { label: ctx => fmtNum(ctx.parsed.y) }
                                                },
                                            },
                                            scales: {
                                                x: { grid: { display: false }, border: { display: false }, ticks: { ...TICKS, font: { size: 11, weight: 'bold' } } },
                                                y: {
                                                    grid: GRID,
                                                    border: { display: false },
                                                    ticks: { ...TICKS, callback: v => fmtNum(Number(v)) }
                                                },
                                            },
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Product Revenue Trend — Line (Chart.js) */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm">
                                <h4 className="text-lg font-bold mb-4">Product Revenue Trend</h4>
                                <div style={{ height: 220 }}>
                                    <Line
                                        ref={lineRef}
                                        data={{
                                            labels: trendLabels,
                                            datasets: [{
                                                label: 'Revenue',
                                                data: trendData,
                                                borderColor: '#ff9900',
                                                backgroundColor: 'transparent',
                                                borderWidth: 3,
                                                pointRadius: 0,
                                                pointHoverRadius: 5,
                                                pointBackgroundColor: '#fff',
                                                pointBorderColor: '#ff9900',
                                                pointBorderWidth: 2,
                                                tension: 0.4,
                                                fill: true,
                                            }],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: { ...TOOLTIP, callbacks: { label: ctx => fmtCur(ctx.parsed.y) } },
                                            },
                                            scales: {
                                                x: { grid: { display: false }, border: { display: false }, ticks: { ...TICKS, maxTicksLimit: 6 } },
                                                y: { grid: GRID, border: { display: false }, ticks: { ...TICKS, callback: v => fmtCur(Number(v)) } },
                                            },
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Category Comparison — Radar (Chart.js) */}
                            <div className="bg-white p-6 rounded-xl border border-[#ff9900]/10 shadow-sm">
                                <h4 className="text-lg font-bold mb-4">Category Comparison</h4>
                                <div style={{ height: 220 }}>
                                    <Radar
                                        data={{
                                            labels: radarLabels,
                                            datasets: topCats.map((cat, i) => ({
                                                label: cat.category,
                                                data: radarData[i],
                                                borderColor: `rgba(255,153,0,${1 - i * 0.02})`,
                                                backgroundColor: `rgba(255,153,0,${0.20 - i * 0.03})`,
                                                borderWidth: 2,
                                                pointRadius: 3,
                                            })),
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: true, position: 'bottom', labels: { font: { size: 10 }, usePointStyle: true, padding: 12 } },
                                                tooltip: TOOLTIP,
                                            },
                                            scales: {
                                                r: {
                                                    min: 0, max: 100,
                                                    grid: { color: '#f1f5f9' },
                                                    angleLines: { color: '#f1f5f9' },
                                                    ticks: { display: false },
                                                    pointLabels: { font: { size: 10, weight: 'bold' }, color: '#64748b' },
                                                },
                                            },
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* ── Product Table ─────────────────────────────────────────────── */}
                        <div className="bg-white rounded-xl border border-[#ff9900]/10 shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-[#ff9900]/10 flex items-center justify-between">
                                <h4 className="text-lg font-bold">Product Performance Table</h4>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-[#f8f7f5]/50 text-slate-500 uppercase text-[11px] font-bold">
                                        <tr>
                                            {['Product ID', 'Category', 'Revenue', 'Units', 'Rev/Unit'].map(h => (
                                                <th key={h} className="px-6 py-4 whitespace-nowrap">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ff9900]/10">
                                        {pagedProducts.map((p, i) => {
                                            const revenuePerUnit = p.units > 0 ? p.revenue / p.units : 0
                                            return (
                                                <tr key={i} className="hover:bg-[#ff9900]/5 transition-colors">
                                                    <td className="px-6 py-4 font-mono text-sm font-semibold">{p.product_id}</td>
                                                    <td className="px-6 py-4">
                                                        <span className="px-2 py-1 rounded bg-slate-100 text-xs font-medium">{p.category}</span>
                                                    </td>
                                                    <td className="px-6 py-4 font-semibold">{fmtCur(p.revenue)}</td>
                                                    <td className="px-6 py-4 text-slate-600">{fmtNum(p.units)}</td>
                                                    <td className="px-6 py-4 text-slate-600">{fmtCur(revenuePerUnit)}</td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="px-6 py-4 bg-[#f8f7f5]/50 flex justify-between items-center text-sm text-slate-500">
                                <span>
                                    Showing {page * PER_PAGE + 1}–{Math.min((page + 1) * PER_PAGE, products.length)} of {products.length} products
                                </span>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setPage(p => Math.max(0, p - 1))}
                                        disabled={page === 0}
                                        className="cursor-pointer  px-3 py-1 border border-[#ff9900]/10 rounded-lg hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        Prev
                                    </button>
                                    <button
                                        onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                                        disabled={page >= totalPages - 1}
                                        className="cursor-pointer  px-3 py-1 bg-[#ff9900] text-white rounded-lg hover:bg-[#e68a00] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>

                    </div>
                </main>
            </div>
        </div>
    )
}