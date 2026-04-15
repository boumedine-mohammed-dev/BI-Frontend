'use client';
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

// ─── Axios instance ───────────────────────────────────────────────────────────

const api = axios.create({
    baseURL: 'http://localhost:8000',
    withCredentials: true,  // always send cookies (access + refresh)
});

// ─── Silent refresh interceptor ──────────────────────────────────────────────
//
// Flow:
//   1. Any request → 401  (access token expired)
//   2. Call POST /api/refresh/  → Django reads refresh cookie, sets new access cookie
//   3. Retry original request with new access cookie
//   4. If /api/refresh/ itself fails → the refresh token is truly expired/invalid
//      → call the onSessionExpired callback (redirect to login)
//
// onSessionExpired is set once the AuthProvider mounts so we can call router.push.

let isRefreshing = false;
let failedQueue = [];          // requests waiting while refresh is in progress
let onSessionExpired = null;   // set by AuthProvider

function processQueue(error) {
    failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve()));
    failedQueue = [];
}

api.interceptors.response.use(
    (res) => res,
    async (error) => {
        const original = error.config;
        const status = error.response?.status;

        // ── Don't intercept these endpoints ──────────────────────────────────
        const skipRefresh =
            original._retry ||                               // already retried once
            original.url?.includes('/api/refresh/') ||      // the refresh call itself
            original.url?.includes('/api/login/') ||       // login page call
            original.url?.includes('/api/register/');       // register page call

        if (status === 401 && !skipRefresh) {
            // ── Queue parallel 401s while a refresh is in flight ─────────────
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                    .then(() => api(original))
                    .catch((e) => Promise.reject(e));
            }

            original._retry = true;
            isRefreshing = true;

            try {
                // Ask Django to rotate the access cookie using the refresh cookie.
                // Django reads `refresh` cookie → sets new `access` cookie in response.
                await api.post('/api/refresh/');

                processQueue(null);
                return api(original);   // retry original request
            } catch (refreshError) {
                // Refresh token is expired or missing → real session end
                processQueue(refreshError);

                if (typeof onSessionExpired === 'function') {
                    onSessionExpired();
                }

                return Promise.reject(refreshError);
            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(error);
    }
);

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    // Register the session-expired handler so the interceptor can redirect.
    // We use a ref so it always has access to the latest router without
    // re-registering the interceptor.
    useEffect(() => {
        onSessionExpired = () => {
            setUser(null);
            router.push('/auth/login');
        };
        return () => { onSessionExpired = null; };
    }, [router]);

    // ── Check auth on mount ───────────────────────────────────────────────────
    // /api/me/ will 401 if access cookie is expired → interceptor refreshes it.
    // Only redirects to login if refresh also fails.
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const res = await api.get('/api/me/');
                setUser(res.data.user);
            } catch {
                // Refresh failed → interceptor already redirected.
                // Just make sure user state is null.
                setUser(null);
            } finally {
                setLoading(false);
            }
        };
        checkAuth();
    }, []);

    // ── Login ─────────────────────────────────────────────────────────────────
    const login = useCallback(async (username, password) => {
        const res = await api.post('/api/login/', { username, password });
        setUser(res.data.user);
        router.push('/');
        return res.data;
    }, [router]);

    // ── Register ──────────────────────────────────────────────────────────────
    const register = useCallback(async (username, email, password) => {
        const res = await api.post('/api/register/', { username, email, password });
        setUser(res.data.user);
        router.push('/');
        return res.data;
    }, [router]);

    // ── Logout ────────────────────────────────────────────────────────────────
    const logout = useCallback(async () => {
        try {
            await api.post('/api/logout/');
        } catch {
            // Even if the server call fails, clear the client state
        } finally {
            setUser(null);
            router.push('/auth/login');
        }
    }, [router]);

    // ── Update user ───────────────────────────────────────────────────────────
    const updateUser = useCallback((data) => {
        setUser((prev) => ({ ...prev, ...data }));
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, register, updateUser, api }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
};

export { api };