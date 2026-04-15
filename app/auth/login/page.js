'use client';
import { useState, useEffect } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import Link from "next/link";

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const router = useRouter();
    const { user, loading: authLoading, login } = useAuth();

    useEffect(() => {
        if (!authLoading && user) {
            router.push('/');
        }
    }, [user, authLoading, router]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await login(username, password);
        } catch (err) {
            setError(err.response?.data?.detail || "Invalid username or password.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-surface-dim min-h-screen flex flex-col">

            <main className="flex-grow flex items-center justify-center p-6 relative overflow-hidden">

                <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[32rem] h-[32rem] bg-secondary/5 rounded-full blur-3xl"></div>

                <div className="w-full max-w-md relative z-10">

                    <div className="flex flex-col items-center mb-8">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="material-symbols-outlined text-primary text-4xl">insights</span>
                            <h1 className="text-2xl font-bold tracking-tight text-on-background headline">Enterprise BI</h1>
                        </div>
                        <p className="text-on-surface-variant text-sm font-medium uppercase tracking-widest">The Kinetic Executive</p>
                    </div>

                    <div className="bg-surface border border-outline/50 rounded-lg shadow-sm overflow-hidden glass-gradient">
                        <div className="p-8 md:p-10">
                            <div className="mb-8">
                                <h2 className="text-xl font-bold text-on-background mb-1">Welcome back</h2>
                                <p className="text-on-surface-variant text-sm">Please enter your details to sign in.</p>
                            </div>

                            {error && (
                                <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
                                    {error}
                                </div>
                            )}

                            <form className="space-y-6" onSubmit={handleSubmit}>

                                <div className="space-y-1.5">
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="username">Username</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="material-symbols-outlined text-secondary text-sm">person</span>
                                        </div>
                                        <input
                                            className="block w-full pl-10 pr-3 py-2.5 bg-surface-container-lowest border border-outline rounded-lg focus:ring-1 focus:ring-primary focus:border-primary text-on-surface text-sm transition-all outline-none"
                                            id="username"
                                            name="username"
                                            placeholder="username"
                                            required
                                            type="text"
                                            value={username}
                                            onChange={e => setUsername(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <div className="flex justify-between items-end">
                                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="password">Password</label>
                                    </div>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="material-symbols-outlined text-secondary text-sm">lock</span>
                                        </div>
                                        <input
                                            className="block w-full pl-10 pr-10 py-2.5 bg-surface-container-lowest border border-outline rounded-lg focus:ring-1 focus:ring-primary focus:border-primary text-on-surface text-sm transition-all outline-none"
                                            id="password"
                                            name="password"
                                            placeholder="••••••••"
                                            required
                                            type={showPassword ? "text" : "password"}
                                            value={password}
                                            onChange={e => setPassword(e.target.value)}
                                        />
                                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                            <button className="text-secondary hover:text-on-surface transition-colors" type="button" onClick={() => setShowPassword(!showPassword)}>
                                                <span className="material-symbols-outlined text-sm">{showPassword ? "visibility_off" : "visibility"}</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>



                                <button
                                    className="w-full bg-primary text-on-primary font-bold py-3 px-4 rounded-lg shadow-sm hover:bg-on-primary-container transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
                                    type="submit"
                                    disabled={loading}
                                >
                                    <span>{loading ? "Signing in…" : "Sign In"}</span>
                                    {!loading && <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span>}
                                </button>
                            </form>

                            <div className="relative my-8">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-outline"></div>
                                </div>
                                <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
                                </div>

                            </div>
                            <p className="mt-8 text-center text-sm text-on-surface-variant">
                                Don't have an account?{" "}
                                <Link className="font-bold text-primary hover:text-on-primary-container transition-colors" href="/auth/Register">Create an account</Link>
                            </p>
                        </div>
                    </div>


                </div>
            </main>

            <footer className="w-full py-8 px-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-50 border-t border-slate-200">
                <div className="text-sm font-bold text-slate-700">Enterprise BI</div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">© 2024 Enterprise BI. All rights reserved.</div>
            </footer>
        </div>
    );
}