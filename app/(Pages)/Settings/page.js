'use client';
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

export default function AccountSettings() {
    const { user, logout } = useAuth();
    const [loading, setLoading] = useState(false);

    const handleSignOut = async () => {
        setLoading(true);
        await logout();
    };

    return (
        <div className="relative flex h-auto min-h-screen w-full flex-col bg-background-light dark:bg-background-dark text-slate-900 dark:text-slate-100 transition-colors duration-200">
            <div className="layout-container flex h-full grow flex-col">

                <div className="flex flex-1 overflow-hidden">


                    {/* ── Main Content ── */}
                    <main className="flex-1 overflow-y-auto bg-background-light dark:bg-background-dark p-8">
                        <div className="max-w-[600px] mx-auto">
                            <div className="mb-8">
                                <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Account Profile</h1>
                                <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your account information and session.</p>
                            </div>
                            <div className="grid grid-cols-1 gap-8">

                                {/* User Profile Card */}
                                <div className="bg-surface-light dark:bg-surface-dark p-8 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-8">
                                    <div className="flex justify-between items-start">
                                        <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                            <span className="material-symbols-outlined text-primary">person</span>
                                            Your Information
                                        </h2>
                                    </div>
                                    <div className="flex flex-col items-center sm:flex-row gap-6">
                                        <div className="relative group">
                                            <div
                                                className="bg-center bg-no-repeat aspect-square bg-cover rounded-full size-24 ring-4 ring-primary/20 bg-slate-200"
                                                style={{ backgroundImage: user?.profile_image ? `url(${user.profile_image})` : 'none' }}
                                            ></div>
                                        </div>
                                        <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
                                            <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">{user?.name || user?.username || "Guest User"}</p>
                                            <p className="text-slate-500 dark:text-slate-400 text-base">{user?.email || "No Email Provided"}</p>
                                            <span className="inline-flex items-center px-3 py-1 mt-3 rounded-full text-xs font-bold bg-primary/10 text-primary w-fit border border-primary/20">
                                                Account Administrator
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Sign Out Section */}
                                <div className="pt-8 flex flex-col items-center gap-4">
                                    <button
                                        onClick={handleSignOut}
                                        disabled={loading}
                                        className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-500/20 transition-all transform active:scale-[0.98] disabled:opacity-60"
                                    >
                                        <span className="material-symbols-outlined">logout</span>
                                        <span className="text-lg">{loading ? "SIGNING OUT…" : "SIGN OUT OF ACCOUNT"}</span>
                                    </button>
                                    <p className="text-slate-500 dark:text-slate-400 text-xs">This will end your current session on this device.</p>
                                </div>

                            </div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}