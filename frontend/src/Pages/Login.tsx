import React, { useState } from 'react';
import { User, Lock, ArrowRight } from 'lucide-react';
import { useStore } from '../store';
import { Logo } from '../components/Logo';

export function LoginView() {
    const { setRole, setView } = useStore();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [selectedRole, setSelectedRole] = useState<'regional' | 'manager' | 'worker'>('regional');

    // Defined first to fix the previous ordering error
   const loginAs = (targetRole: 'manager' | 'regional' | 'worker') => {
        setRole(targetRole);
       
        if (targetRole === 'worker') {
            setView('Worker');
        } else if (targetRole === 'regional') {
            setView('Regional');
        } else {
            setView('Manager');
        }
    };

    const handleLoginSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        loginAs(selectedRole);
    };

    return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-[420px] bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl">

                {/* Logo Section */}
                <div className="flex justify-center mb-10 text-center">
                    <Logo
                        size={48}
                        subtext="AMR MESH OS"
                        className="flex-col gap-4"
                    />
                </div>

                {/* Login Form */}
                <form onSubmit={handleLoginSubmit} className="space-y-6">

                    {/* Role Selection */}
                    <div>
                        <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
                            Role
                        </label>
                        <select
                            value={selectedRole}
                            onChange={(e) => setSelectedRole(e.target.value as 'regional' | 'manager' | 'worker')}
                            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                        >
                            <option value="regional">Regional Manager</option>
                            <option value="manager">Warehouse Manager</option>
                            <option value="worker">Worker</option>
                        </select>
                    </div>

                    {/* Username Input */}
                    <div>
                        <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
                            Username
                        </label>
                        <div className="relative">
                            <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                            <input
                                type="text"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Username"
                                className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    {/* Password Input */}
                    <div>
                        <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
                            Password
                        </label>
                        <div className="relative">
                            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 tracking-widest focus:outline-none focus:border-blue-500"
                            />
                        </div>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors mt-2"
                    >
                        SIGN IN  <ArrowRight size={16} />
                    </button>
                </form>
            </div>
        </div>
    );
}