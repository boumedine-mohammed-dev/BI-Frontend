'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, PointElement, LineElement,
    BarElement, Filler, Tooltip, Legend, ScatterController
} from 'chart.js'
import { Line, Bar, Scatter } from 'react-chartjs-2'

ChartJS.register(
    CategoryScale, LinearScale, PointElement, LineElement,
    BarElement, Filler, Tooltip, Legend, ScatterController
)

// ── Config ────────────────────────────────────────────────────────────────────
const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000'

async function get(path) {
    const r = await fetch(`${API}/${path}`, { cache: 'no-store' })
    if (!r.ok) throw new Error(path)
    return r.json()
}

// ── Formatters ────────────────────────────────────────────────────────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtMonth = (y, m) => `${MONTHS[m - 1]} ${y}`
const fmtCur = n => n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n.toFixed(0)}`
const fmtNum = n => new Intl.NumberFormat().format(n)

// ── Shared chart defaults ─────────────────────────────────────────────────────
const GRID = { color: '#f1f5f9' }
const TICKS = { color: '#94a3b8', font: { size: 10 } }
const TOOLTIP = { backgroundColor: '#1e293b', titleFont: { weight: 'bold' }, padding: 10, cornerRadius: 8 }

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export default function Analytics() {
    // ── State ──────────────────────────────────────────────────────────────────
    const [kpis, setKpis] = useState(null)
    const [growth, setGrowth] = useState([])
    const [products, setProducts] = useState([])
    const [categories, setCategories] = useState([])
    const [scatter, setScatter] = useState([])   // from sales_by_category as proxy
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const growthChartRef = useRef(null)

    // ── Fetch all data in parallel ─────────────────────────────────────────────
    useEffect(() => {
        Promise.all([
            get('dashboard/kpis/'),
            get('analytics/monthly-growth/'),
            get('products/top/'),
            get('analytics/ranked-categories/'),
            get('analytics/category-performance/'),   // changed to real discount vs revenue
        ])
            .then(([k, g, p, c, s]) => {
                setKpis(k)
                setGrowth(g)
                setProducts(p.slice(0, 5))
                setCategories([...c].sort((a, b) => a.rank - b.rank))
                // Build scatter points: x = real avg discount, y = revenue in K
                setScatter(s.map((item) => ({
                    x: Number(item.avg_discount.toFixed(1)),
                    y: Math.round(item.revenue / 1000),
                    label: item.category,
                })))
                setLoading(false)
            })
            .catch(e => { setError(e.message); setLoading(false) })
    }, [])

    // ── Apply gradient fill to growth line chart ───────────────────────────────
    useEffect(() => {
        if (!growthChartRef.current) return
        const chart = growthChartRef.current
        const ctx = chart.ctx
        const gradient = ctx.createLinearGradient(0, 0, 0, 220)
        gradient.addColorStop(0, 'rgba(255,153,0,0.2)')
        gradient.addColorStop(1, 'rgba(255,153,0,0)')
        chart.data.datasets[0].backgroundColor = gradient
        chart.update('none')
    }, [growth])

    // ── Derived KPI values ─────────────────────────────────────────────────────
    const totalRevenue = kpis ? fmtCur(kpis.total_revenue) : '—'
    const totalOrders = kpis ? fmtNum(kpis.total_orders) : '—'
    const avgDiscount = kpis ? `${kpis.avg_discount.toFixed(1)}%` : '—'
    const avgRating = kpis ? `${kpis.avg_rating.toFixed(2)} ★` : '—'

    // Growth chart: revenue line + simple projection (smoothed revenue)
    const growthLabels = growth.map(d => fmtMonth(d.year, d.month))
    const growthRevenue = growth.map(d => d.revenue)
    // Simple projection = 7-period moving average of revenue
    const growthProj = growthRevenue.map((_, i, arr) => {
        const window = arr.slice(Math.max(0, i - 3), i + 4)
        return Math.round(window.reduce((a, b) => a + b, 0) / window.length)
    })

    // Top products
    const maxRev = products[0]?.revenue || 1
    const productNames = products.map(p => p.product_id)
    const productRevs = products.map(p => p.revenue)

    // Moving average: use monthly revenue + 3-month rolling average
    const maDaily = growth.map(d => d.revenue)
    const maSmooth = maDaily.map((_, i, arr) => {
        const w = arr.slice(Math.max(0, i - 2), i + 1)
        return Math.round(w.reduce((a, b) => a + b, 0) / w.length)
    })

    // Ranked categories total for market share
    const totalCatRev = categories.reduce((s, c) => s + c.revenue, 0)

    // ── Skeleton ───────────────────────────────────────────────────────────────
    if (loading) return (
        <div className="flex items-center justify-center h-screen bg-[#f8f7f5]">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-[#ff9900] border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-slate-500 font-medium">Loading analytics…</p>
            </div>
        </div>
    )

    if (error) return (
        <div className="flex items-center justify-center h-screen bg-[#f8f7f5]">
            <div className="text-center p-8 bg-white rounded-xl border border-red-100 shadow-sm max-w-sm">
                <span className="material-symbols-outlined text-red-400 text-5xl">error_outline</span>
                <p className="mt-3 font-semibold text-slate-700">Could not load data</p>
                <p className="text-xs text-slate-500 mt-1">{error}</p>
                <p className="text-xs text-slate-400 mt-2">Check your Django server and CORS settings.</p>
            </div>
        </div>
    )

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    return (
        <div className="bg-[#f8f7f5] font-[Inter,sans-serif] text-slate-900 min-h-screen">
            <div className="flex h-screen overflow-hidden">

                {/* ── Main ─────────────────────────────────────────────────────────── */}
                <main className="flex-1 flex flex-col overflow-y-auto">


                    {/* Page Body */}
                    <div className="p-8 space-y-8">

                        {/* Title */}
                        <div className="flex flex-col gap-1">
                            <h2 className="text-3xl font-black tracking-tight">Advanced Sales Analytics</h2>
                            <p className="text-slate-500">Real-time performance tracking for global e-commerce operations</p>
                        </div>

                        {/* ── KPI Grid ─────────────────────────────────────────────────── */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {[
                                { iconBg: 'bg-green-50', iconColor: 'text-green-600', label: 'Total Revenue', value: totalRevenue, badge: `${kpis.avg_discount.toFixed(1)}% avg disc`, badgeColor: 'text-green-600 bg-green-50' },
                                { iconBg: 'bg-[#ff9900]/10', iconColor: 'text-[#ff9900]', label: 'Best Category', value: categories[0]?.category || '—', badge: 'Peak', badgeColor: 'text-slate-400 bg-slate-50' },
                                { iconBg: 'bg-blue-50', iconColor: 'text-blue-600', label: 'Total Orders', value: totalOrders, badge: 'Main', badgeColor: 'text-slate-400 bg-slate-50' },
                                { iconBg: 'bg-purple-50', iconColor: 'text-purple-600', label: 'Avg Rating', value: avgRating, badge: `+${avgDiscount}`, badgeColor: 'text-green-600 bg-green-50' },
                            ].map(({ iconBg, iconColor, label, value, badge, badgeColor }) => (
                                <div key={label} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                    <p className="text-sm font-medium text-slate-500">{label}</p>
                                    <h3 className="text-2xl font-black mt-1">{value}</h3>
                                </div>
                            ))}
                        </div>

                        {/* ── Charts Row 1 ─────────────────────────────────────────────── */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                            {/* Growth Comparison Line Chart */}
                            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <div className="flex justify-between items-center mb-6">
                                    <div>
                                        <h4 className="font-bold text-lg">Growth Comparison</h4>
                                        <p className="text-xs text-slate-500">Revenue vs Projection</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                            <span className="w-3 h-0.5 rounded bg-[#ff9900] inline-block" />Revenue
                                        </span>
                                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                            <span className="w-3 h-0.5 rounded bg-slate-300 inline-block" />Projection
                                        </span>
                                    </div>
                                </div>
                                <div style={{ height: 240 }}>
                                    <Line
                                        ref={growthChartRef}
                                        data={{
                                            labels: growthLabels,
                                            datasets: [
                                                {
                                                    label: 'Revenue',
                                                    data: growthRevenue,
                                                    borderColor: '#ff9900',
                                                    backgroundColor: 'transparent',
                                                    borderWidth: 3,
                                                    pointRadius: 0,
                                                    pointHoverRadius: 4,
                                                    tension: 0.4,
                                                    fill: true,
                                                },
                                                {
                                                    label: 'Projection',
                                                    data: growthProj,
                                                    borderColor: '#e2e8f0',
                                                    borderDash: [8, 4],
                                                    borderWidth: 2,
                                                    pointRadius: 0,
                                                    fill: false,
                                                    tension: 0.4,
                                                },
                                            ],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            plugins: { legend: { display: false }, tooltip: TOOLTIP },
                                            scales: {
                                                x: { grid: { display: false }, border: { display: false }, ticks: { ...TICKS, maxTicksLimit: 6 } },
                                                y: {
                                                    grid: GRID, border: { display: false },
                                                    ticks: { ...TICKS, callback: v => fmtCur(Number(v)) }
                                                },
                                            },
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Top Products Bar Chart */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <h4 className="font-bold text-lg mb-4">Top Products</h4>
                                <div style={{ height: 240 }}>
                                    <Bar
                                        data={{
                                            labels: productNames,
                                            datasets: [{
                                                data: productRevs,
                                                backgroundColor: productRevs.map((_, i) => `rgba(255,153,0,${1 - i * 0.15})`),
                                                borderRadius: 5,
                                                borderSkipped: false,
                                            }],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            indexAxis: 'y',
                                            plugins: { legend: { display: false }, tooltip: { ...TOOLTIP, callbacks: { label: ctx => fmtCur(ctx.parsed.x) } } },
                                            scales: {
                                                x: { grid: GRID, border: { display: false }, ticks: { ...TICKS, callback: v => fmtCur(Number(v)) } },
                                                y: { grid: { display: false }, border: { display: false }, ticks: { ...TICKS, font: { size: 9, weight: 'bold' } } },
                                            },
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* ── Charts Row 2 ─────────────────────────────────────────────── */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                            {/* Scatter: Category Discount % vs Revenue */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <h4 className="font-bold text-lg mb-1">Discount % vs Revenue</h4>
                                <p className="text-xs text-slate-500 mb-4">Analyzing the impact of promotions on volume</p>
                                <div style={{ height: 240 }}>
                                    <Scatter
                                        data={{
                                            datasets: [{
                                                label: 'Category',
                                                data: scatter.map(p => ({ x: p.x, y: p.y })),
                                                backgroundColor: 'rgba(255,153,0,0.6)',
                                                pointRadius: 8,
                                                pointHoverRadius: 10,
                                            }],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    ...TOOLTIP,
                                                    callbacks: {
                                                        label: ctx => {
                                                            const pt = scatter[ctx.dataIndex]
                                                            return `${pt?.label}: ${ctx.parsed.x}% disc · $${ctx.parsed.y}K`
                                                        }
                                                    }
                                                }
                                            },
                                            scales: {
                                                x: {
                                                    grid: GRID, border: { display: false },
                                                    title: { display: true, text: 'Discount %', color: '#94a3b8', font: { size: 11 } },
                                                    ticks: { ...TICKS, callback: v => `${v}%` },
                                                },
                                                y: {
                                                    grid: GRID, border: { display: false },
                                                    title: { display: true, text: 'Revenue ($K)', color: '#94a3b8', font: { size: 11 } },
                                                    ticks: { ...TICKS, callback: v => `$${v}K` },
                                                },
                                            },
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Moving Average Trend */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <div className="flex justify-between items-center mb-4">
                                    <h4 className="font-bold text-lg">Moving Average Trend</h4>
                                    <div className="flex items-center gap-2">
                                        <span className="size-2 rounded-full bg-[#ff9900] inline-block" />
                                        <span className="text-[10px] font-bold text-slate-400 uppercase">3-Month MA</span>
                                    </div>
                                </div>
                                <div style={{ height: 240 }}>
                                    <Line
                                        data={{
                                            labels: growthLabels,
                                            datasets: [
                                                {
                                                    label: 'Monthly Revenue',
                                                    data: maDaily,
                                                    borderColor: '#e2e8f0',
                                                    borderWidth: 1.5,
                                                    pointRadius: 0,
                                                    fill: false,
                                                    tension: 0.3,
                                                },
                                                {
                                                    label: '3-Month MA',
                                                    data: maSmooth,
                                                    borderColor: '#ff9900',
                                                    borderWidth: 3,
                                                    pointRadius: 3,
                                                    pointBackgroundColor: '#ff9900',
                                                    fill: false,
                                                    tension: 0.4,
                                                },
                                            ],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: true, position: 'bottom', labels: { usePointStyle: true, font: { size: 10 } } },
                                                tooltip: { ...TOOLTIP, callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtCur(ctx.parsed.y)}` } },
                                            },
                                            scales: {
                                                x: { grid: { display: false }, border: { display: false }, ticks: { ...TICKS, maxTicksLimit: 6 } },
                                                y: { grid: GRID, border: { display: false }, ticks: { ...TICKS, callback: v => fmtCur(Number(v)) } },
                                            },
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* ── Ranked Categories Table ───────────────────────────────────── */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                                <h4 className="font-bold text-lg">Ranked Categories</h4>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50">
                                            {['Rank', 'Category', 'Total Sales', 'Market Share', ''].map(h => (
                                                <th key={h} className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider last:text-right">
                                                    {h}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {categories.map((cat) => {
                                            const share = totalCatRev > 0 ? (cat.revenue / totalCatRev * 100) : 0
                                            return (
                                                <tr key={cat.category} className="hover:bg-slate-50 transition-colors">
                                                    <td className={`px-6 py-4 font-bold ${cat.rank === 1 ? 'text-slate-900' : 'text-slate-400'}`}>
                                                        {cat.rank}
                                                    </td>
                                                    <td className="px-6 py-4 font-medium">{cat.category}</td>
                                                    <td className="px-6 py-4">{fmtCur(cat.revenue)}</td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-medium">{share.toFixed(1)}%</span>
                                                            <div className="flex-1 h-1 bg-slate-100 rounded-full max-w-[60px] overflow-hidden">
                                                                <div
                                                                    className="h-full rounded-full bg-[#ff9900]"
                                                                    style={{ width: `${share}%`, opacity: 1 - (cat.rank - 1) * 0.12 }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>

                        </div>

                    </div>{/* end page body */}
                </main>
            </div>
        </div>
    )
}