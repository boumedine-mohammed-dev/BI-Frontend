'use client';
import { useState, useEffect } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import Link from "next/link";

export default function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [agree, setAgree] = useState(false);

    const router = useRouter();
    const { user, loading: authLoading, register } = useAuth();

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
            await register(username, email, password);
        } catch (err) {
            setError(err.response?.data?.detail || err.response?.data?.error || "Invalid registration information.");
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
                            <header className="mb-8">
                                <h2 className="text-xl font-bold text-on-surface mb-1">Create your account</h2>
                                <p className="text-on-surface-variant text-sm">Join the next generation of data-driven enterprises.</p>
                            </header>

                            {error && (
                                <div className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
                                    {error}
                                </div>
                            )}

                            <form className="space-y-6" onSubmit={handleSubmit}>

                                <div className="space-y-1.5">
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="username">User Name</label>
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
                                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant" htmlFor="email">Email</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="material-symbols-outlined text-secondary text-sm">email</span>
                                        </div>
                                        <input
                                            className="block w-full pl-10 pr-3 py-2.5 bg-surface-container-lowest border border-outline rounded-lg focus:ring-1 focus:ring-primary focus:border-primary text-on-surface text-sm transition-all outline-none"
                                            id="email"
                                            name="email"
                                            placeholder="[EMAIL_ADDRESS]"
                                            required
                                            type="email"
                                            value={email}
                                            onChange={e => setEmail(e.target.value)}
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



                                <div className="flex items-start gap-3 py-2">
                                    <div className="flex items-center h-5">
                                        <input className="h-4 w-4 rounded border-outline text-primary focus:ring-primary" id="terms" name="terms" required="" type="checkbox" onChange={e => setAgree(e.target.checked)} />
                                    </div>
                                    <label className="text-xs text-on-surface-variant leading-tight" htmlFor="terms">
                                        I agree to the <a className="text-primary font-semibold hover:underline" href="#">Terms of Service</a> and <a className="text-primary font-semibold hover:underline" href="#">Privacy Policy</a>.
                                    </label>
                                </div>

                                <button className={`w-full bg-primary hover:bg-on-primary-container text-on-primary font-bold py-3.5 px-4 rounded-lg shadow-sm transition-all duration-200 flex items-center justify-center gap-2 group ${loading || !agree ? "opacity-50 cursor-not-allowed" : ""}`} type="submit" disabled={loading || !agree}>
                                    <span>Create Account</span>
                                    <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform" data-icon="arrow_forward">arrow_forward</span>
                                </button>
                            </form>

                            <div className="mt-8 pt-6 border-t border-outline/50 text-center">
                                <p className="text-sm text-on-surface-variant">
                                    Already have an account?
                                    <Link className="text-primary font-bold hover:text-on-primary-container transition-colors ml-1" href="/auth/login">Sign In</Link>
                                </p>
                            </div>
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