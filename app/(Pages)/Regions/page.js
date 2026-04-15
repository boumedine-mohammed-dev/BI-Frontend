'use client'

import { useEffect, useRef, useState } from 'react'
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement,
    ArcElement, Tooltip, Legend
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)

const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000'
const get = async (path) => {
    const r = await fetch(`${API}/${path}`, { cache: 'no-store' })
    if (!r.ok) throw new Error(path)
    return r.json()
}

const fmtCur = n => n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n}`
const fmtFull = n => '$' + new Intl.NumberFormat().format(Math.round(n))
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const PALETTE = ['#ff9900', '#ffb84d', '#ffcc80', '#ffe0b2', '#fff3e0', '#ffd54f']
const TOOLTIP = { backgroundColor: '#1e293b', padding: 10, cornerRadius: 8, titleFont: { weight: 'bold' } }
const GRID = { color: '#f1f5f9' }
const TICKS = { color: '#94a3b8', font: { size: 10 } }

export default function RegionsPage() {
    const [regions, setRegions] = useState([])
    const [monthly, setMonthly] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [page, setPage] = useState(0)
    const PER_PAGE = 5

    const [quarterly, setQuarterly] = useState([])

    useEffect(() => {
        Promise.all([get('regions/ranked/'), get('dashboard/revenue-over-time/'), get('regions/quarterly/')])
            .then(([r, m, q]) => {
                setRegions([...r].sort((a, b) => a.rank - b.rank))
                setMonthly(m)
                setQuarterly(q)
                setLoading(false)
            })
            .catch(e => { setError(e.message); setLoading(false) })
    }, [])

    const totalRev = regions.reduce((s, r) => s + r.revenue, 0)
    const topRegion = regions[0]
    const worstRegion = regions[regions.length - 1]
    const maxRev = topRegion?.revenue || 1
    const topShare = totalRev > 0 ? (topRegion?.revenue / totalRev * 100).toFixed(1) : '—'

    const trendLabels = monthly.map(d => `${MONTHS[d.month - 1]} ${String(d.year).slice(2)}`)
    const trendRevenue = monthly.map(d => d.revenue)
    const avgRevenue = trendRevenue.reduce((a, b) => a + b, 0) / Math.max(trendRevenue.length, 1)

    const quarters = ['Q1', 'Q2', 'Q3', 'Q4']
    const heatmapData = regions.slice(0, 4).map(reg => {
        const qData = quarterly.find(q => q.region === reg.region) || { q1: 0, q2: 0, q3: 0, q4: 0 }
        // We normalize the revenue to a "score" out of 100 relative to max quarter across these regions
        const maxQ = Math.max(...quarterly.map(q => Math.max(q.q1, q.q2, q.q3, q.q4))) || 1
        return [
            Math.round((qData.q1 / maxQ) * 100),
            Math.round((qData.q2 / maxQ) * 100),
            Math.round((qData.q3 / maxQ) * 100),
            Math.round((qData.q4 / maxQ) * 100)
        ]
    })

    const pagedRegions = regions.slice(page * PER_PAGE, (page + 1) * PER_PAGE)
    const totalPages = Math.ceil(regions.length / PER_PAGE)

    if (loading) return (
        <div className="flex items-center justify-center h-screen bg-[#f8f7f5]">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-4 border-[#ff9900] border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-slate-500">Loading regional data…</p>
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

    return (
        <div className="bg-[#f8f7f5] font-[Inter,sans-serif] text-slate-900 min-h-screen flex flex-col">

            {/* Top Header */}


            <div className="flex flex-1 overflow-hidden">

                {/* Main */}
                <main className="flex-1 overflow-y-auto p-6 lg:p-10">
                    <div className="max-w-7xl mx-auto space-y-8">

                        <div>
                            <h1 className="text-3xl font-black tracking-tight">Regional Sales Analysis</h1>
                            <p className="text-slate-500 mt-1">Deep dive into performance across global market segments.</p>
                        </div>

                        {/* KPI Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <p className="text-slate-500 text-sm font-medium">Highest Revenue Region</p>
                                <h3 className="text-2xl font-bold mt-1 truncate">{topRegion?.region || '—'}</h3>
                                <div className="mt-2 flex items-center gap-1 text-emerald-600 text-sm font-semibold">

                                    <span>{topRegion ? fmtCur(topRegion.revenue) : '—'}</span>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <p className="text-slate-500 text-sm font-medium">2nd Ranked Region</p>
                                <h3 className="text-2xl font-bold mt-1 truncate">{regions[1]?.region || '—'}</h3>
                                <div className="mt-2 flex items-center gap-1 text-emerald-600 text-sm font-semibold">

                                    <span>Rank #{regions[1]?.rank ?? '—'} · {regions[1] ? fmtCur(regions[1].revenue) : '—'}</span>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <p className="text-slate-500 text-sm font-medium">Lowest Revenue Region</p>
                                <h3 className="text-2xl font-bold mt-1 text-slate-700 truncate">{worstRegion?.region || '—'}</h3>
                                <div className="mt-2 flex items-center gap-1 text-rose-600 text-sm font-semibold">

                                    <span>{worstRegion ? fmtCur(worstRegion.revenue) : '—'}</span>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm bg-gradient-to-br from-[#ff9900]/5 to-transparent">
                                <p className="text-slate-500 text-sm font-medium">Regional Revenue Share</p>
                                <h3 className="text-2xl font-bold mt-1">100.0%</h3>
                                <div className="mt-2 flex items-center gap-1 text-slate-500 text-sm">
                                    <span className="material-symbols-outlined text-sm">public</span>
                                    <span>Across {regions.length} segments</span>
                                </div>
                            </div>
                        </div>

                        {/* Charts Row 1 */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                            {/* Horizontal Bar — Revenue by Region */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <h3 className="text-lg font-bold mb-4">Revenue by Region ($USD)</h3>
                                <div style={{ height: 260 }}>
                                    <Bar
                                        data={{
                                            labels: regions.map(r => r.region),
                                            datasets: [{
                                                data: regions.map(r => r.revenue),
                                                backgroundColor: regions.map((_, i) => PALETTE[i] || '#ffe0b2'),
                                                borderRadius: 6, borderSkipped: false,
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

                            {/* Grouped Bar — Revenue Trend */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                                <h3 className="text-lg font-bold mb-4">Revenue Trend (Monthly)</h3>
                                <div style={{ height: 260 }}>
                                    <Bar
                                        data={{
                                            labels: trendLabels,
                                            datasets: [
                                                {
                                                    label: 'Revenue',
                                                    data: trendRevenue,
                                                    backgroundColor: '#ff9900',
                                                    borderRadius: { topLeft: 4, topRight: 4 },
                                                    borderSkipped: false,
                                                },
                                                {
                                                    label: 'Avg',
                                                    data: trendRevenue.map(() => avgRevenue),
                                                    backgroundColor: 'rgba(255,153,0,0.25)',
                                                    borderRadius: { topLeft: 4, topRight: 4 },
                                                    borderSkipped: false,
                                                },
                                            ],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: true, position: 'bottom', labels: { usePointStyle: true, font: { size: 10 }, padding: 12 } },
                                                tooltip: { ...TOOLTIP, callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtCur(ctx.parsed.y)}` } },
                                            },
                                            scales: {
                                                x: { grid: { display: false }, border: { display: false }, ticks: { ...TICKS, maxTicksLimit: 8 } },
                                                y: { grid: GRID, border: { display: false }, ticks: { ...TICKS, callback: v => fmtCur(Number(v)) } },
                                            },
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Charts Row 2 */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                            {/* Heatmap */}
                            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                                <h3 className="text-lg font-bold mb-4">Region × Quarter Heatmap</h3>
                                <table className="w-full border-collapse">
                                    <thead>
                                        <tr>
                                            <th className="p-2 text-left text-xs font-bold text-slate-400">Region</th>
                                            {quarters.map(q => (
                                                <th key={q} className="p-2 text-center text-xs font-bold text-slate-400">{q}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {regions.slice(0, 4).map((reg, i) => (
                                            <tr key={reg.region}>
                                                <td className="p-2 font-medium whitespace-nowrap pr-4">{reg.region}</td>
                                                {(heatmapData[i] || [0, 0, 0, 0]).map((score, qi) => {
                                                    const opacity = Math.max(0.15, score / 100)
                                                    const textColor = score > 55 ? 'text-white' : 'text-slate-600'
                                                    return (
                                                        <td key={qi} className="p-2 text-center">
                                                            <div className={`h-8 w-full rounded-sm flex items-center justify-center font-bold text-sm ${textColor}`}
                                                                style={{ backgroundColor: `rgba(255,153,0,${opacity})` }}>
                                                                {score}
                                                            </div>
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Doughnut */}
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
                                <h3 className="text-lg font-bold mb-4">Regional Contribution</h3>
                                <div className="relative flex-1 flex items-center justify-center" style={{ minHeight: 180 }}>
                                    <Doughnut
                                        data={{
                                            labels: regions.map(r => r.region),
                                            datasets: [{
                                                data: regions.map(r => r.revenue),
                                                backgroundColor: PALETTE.slice(0, regions.length),
                                                borderWidth: 3,
                                                borderColor: '#fff',
                                                hoverOffset: 6,
                                            }],
                                        }}
                                        options={{
                                            responsive: true, maintainAspectRatio: false,
                                            cutout: '68%',
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    ...TOOLTIP,
                                                    callbacks: {
                                                        label: ctx => {
                                                            const pct = totalRev > 0 ? (ctx.parsed / totalRev * 100).toFixed(1) : '0'
                                                            return `${ctx.label}: ${fmtCur(ctx.parsed)} (${pct}%)`
                                                        }
                                                    }
                                                },
                                            },
                                        }}
                                    />
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                        <span className="text-2xl font-black">{topShare}%</span>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase">{topRegion?.region?.split(' ')[0] || ''}</span>
                                    </div>
                                </div>
                                <div className="mt-4 grid grid-cols-1 gap-1.5">
                                    {regions.map((r, i) => {
                                        const share = totalRev > 0 ? (r.revenue / totalRev * 100).toFixed(1) : '0'
                                        return (
                                            <div key={r.region} className="flex items-center gap-2">
                                                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PALETTE[i] || '#e2e8f0' }} />
                                                <span className="text-xs text-slate-500 truncate">{r.region} ({share}%)</span>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Ranked Table */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="p-6 border-b border-slate-200 flex justify-between items-center">
                                <h3 className="text-lg font-bold">Ranked Region Table</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            {['Rank', 'Region Name', 'Revenue', 'Market Share'].map(h => (
                                                <th key={h} className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {pagedRegions.map((reg) => {
                                            const share = totalRev > 0 ? (reg.revenue / totalRev * 100).toFixed(1) : '0'
                                            const isTop = reg.rank <= 3
                                            const isLast = reg.rank === regions.length
                                            return (
                                                <tr key={reg.region} className="hover:bg-slate-50 transition-colors">
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className={`flex items-center justify-center size-6 rounded-full text-xs font-bold
                              ${isTop ? 'bg-[#ff9900]/10 text-[#ff9900]' : 'bg-slate-100 text-slate-500'}`}>
                                                            {reg.rank}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 font-medium whitespace-nowrap">{reg.region}</td>
                                                    <td className="px-6 py-4 font-mono whitespace-nowrap">{fmtFull(reg.revenue)}</td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm">{share}%</span>
                                                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                                                <div className="h-full rounded-full bg-[#ff9900]" style={{ width: `${share}%` }} />
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                                <span className="text-sm text-slate-500">
                                    Showing {page * PER_PAGE + 1}–{Math.min((page + 1) * PER_PAGE, regions.length)} of {regions.length} regions
                                </span>
                                <div className="flex gap-2">
                                    <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                                        className="px-3 py-1 text-xs border border-slate-300 rounded-md hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                                        Previous
                                    </button>
                                    {[...Array(totalPages)].map((_, i) => (
                                        <button key={i} onClick={() => setPage(i)}
                                            className={`px-3 py-1 text-xs rounded-md transition-colors
                        ${page === i ? 'bg-[#ff9900] text-white' : 'border border-slate-300 hover:bg-white'}`}>
                                            {i + 1}
                                        </button>
                                    ))}
                                    <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                                        className="px-3 py-1 text-xs border border-slate-300 rounded-md hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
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