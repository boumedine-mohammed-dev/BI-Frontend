'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '../context/AuthContext';

export default function AuthGuard({ children }) {
    const { user, loading, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const [isClientAuthChecked, setIsClientAuthChecked] = useState(false);

    useEffect(() => {
        if (!loading) {
            if (!user) {
                router.push('/auth/login');
            } else if (user.status === 'pending') {
                setIsClientAuthChecked(true); // Let it render the pending state
            } else {
                setIsClientAuthChecked(true);
            }
        }
    }, [user, loading, router, pathname]);
    const handleSignOut = async () => {
        await logout();
    };

    if (loading || !isClientAuthChecked || !user) {
        return (
            <div className="min-h-screen flex w-full items-center justify-center bg-slate-50 dark:bg-slate-900">
                <div className="flex flex-col items-center gap-4">
                    <span className="inline-block w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></span>
                    <p className="text-sm text-slate-500 font-medium">Verifying Session…</p>
                </div>
            </div>
        );
    }

    if (user.status === 'pending') {
        return (
            <div className="min-h-screen flex w-full flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-6 text-center">
                <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 max-w-md w-full flex flex-col items-center">
                    <span className="material-symbols-outlined text-amber-500 text-5xl mb-4">hourglass_empty</span>
                    <h2 className="text-2xl font-bold mb-2">Account Pending</h2>
                    <p className="text-slate-500 dark:text-slate-400 mb-6">Your account is currently waiting for admin approval. You will gain access to the dashboard once an administrator approves your request.</p>
                    <button
                        onClick={handleSignOut}
                        className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-500/20 transition-all transform active:scale-[0.98] disabled:opacity-60"
                    >
                        <span className="material-symbols-outlined">logout</span>
                        <span className="text-lg">SIGN OUT OF ACCOUNT</span>
                    </button>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
