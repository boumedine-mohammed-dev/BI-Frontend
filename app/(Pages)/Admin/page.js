'use client';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function AdminUsers() {
    const { user } = useAuth();
    const router = useRouter();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user && !user.is_staff) {
            router.push('/');
        } else if (user && user.is_staff) {
            fetchUsers();
        }
    }, [user, router]);

    const fetchUsers = async () => {
        try {
            const res = await axios.get("http://127.0.0.1:8000/api/admin/users/", { withCredentials: true });
            setUsers(res.data.users || []);
        } catch (error) {
            console.error("Failed to fetch users", error);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (userId) => {
        try {
            await axios.post(`http://127.0.0.1:8000/api/admin/users/${userId}/approve/`, {}, { withCredentials: true });
            setUsers(users.map(u => u.id === userId ? { ...u, status: 'active' } : u));
        } catch (error) {
            console.error("Failed to approve user", error);
        }
    };

    if (loading) return <div className="p-8">Loading users...</div>;

    return (
        <div className="p-8 bg-background-light dark:bg-background-dark min-h-screen">
            <h1 className="text-3xl font-black mb-6">User Management</h1>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
                            <th className="p-4 font-semibold text-sm text-slate-500">User</th>
                            <th className="p-4 font-semibold text-sm text-slate-500">Email</th>
                            <th className="p-4 font-semibold text-sm text-slate-500">Status</th>
                            <th className="p-4 font-semibold text-sm text-slate-500 tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                        {users.map((u) => (
                            <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                <td className="p-4 flex items-center gap-3">
                                    <div 
                                        className="w-10 h-10 rounded-full bg-slate-200 bg-cover bg-center"
                                        style={{ backgroundImage: u.profile_image ? `url(${u.profile_image})` : 'none' }}
                                    ></div>
                                    <span className="font-semibold">{u.username}</span>
                                </td>
                                <td className="p-4 text-slate-600 dark:text-slate-300">{u.email}</td>
                                <td className="p-4">
                                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${u.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                        {u.status.toUpperCase()}
                                    </span>
                                </td>
                                <td className="p-4">
                                    {u.status === 'pending' && (
                                        <button 
                                            onClick={() => handleApprove(u.id)}
                                            className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary/90 transition-colors"
                                        >
                                            Approve
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {users.length === 0 && (
                            <tr><td colSpan="4" className="p-8 text-center text-slate-500">No users found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
