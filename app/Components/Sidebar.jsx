"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
    const [active, setActive] = useState("Dashboard");
    const { user } = useAuth();
    return (
        <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 hidden md:flex flex-col shrink-0 sticky top-0 h-screen overflow-y-auto">
            <div className="p-6 flex items-center gap-3">
                <div className="w-8 h-8 bg-primary rounded flex items-center justify-center text-white">
                    <span className="material-symbols-outlined">analytics</span>
                </div>
                <span className="font-bold text-xl tracking-tight">Enterprise BI</span>
            </div>
            <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
                {[
                    { icon: "dashboard", label: "Dashboard", href: "/" },
                    { icon: "bar_chart", label: "Analytics", href: "/Analytics" },
                    { icon: "inventory_2", label: "Products", href: "/Products" },
                    { icon: "public", label: "Regions", href: "/Regions" },
                    { icon: "receipt_long", label: "Orders", href: "/Orders" },
                    { icon: "settings", label: "Settings", href: "/Settings" },
                ].map(({ icon, label, href }) => (
                    <Link key={label} href={href} onClick={() => setActive(label)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${active == label
                            ? "active-nav"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"}`}>
                        <span className="material-symbols-outlined">{icon}</span>
                        <span className="font-medium text-sm">{label}</span>
                    </Link>
                ))}
                {user?.is_staff && (
                    <Link href="/Admin" onClick={() => setActive('Admin')}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors mt-4 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-500 hover:bg-amber-100 dark:hover:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50`}>
                        <span className="material-symbols-outlined">manage_accounts</span>
                        <span className="font-medium text-sm">Admin Panel</span>
                    </Link>
                )}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
                <Link href="/Settings" onClick={() => setActive('Settings')} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                    <div
                        className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden bg-cover bg-center"
                        style={{ backgroundImage: user?.profile_image ? `url(${user.profile_image})` : 'none' }}
                    ></div>
                    <div className="flex flex-col">
                        <span className="text-xs font-semibold">{user?.name || user?.username || "Guest User"}</span>
                        <span className="text-[10px] text-slate-500">{user?.email || "No Email"}</span>
                    </div>
                </Link>
            </div>
        </aside >
    );
}