import React, { useState, useCallback } from 'react';
import { User, Lock, ArrowRight } from 'lucide-react';
import { useStore } from '../store';
import { Logo } from '../components/Logo';
import { supabase } from '../lib/supabaseClient';
import Particles from 'react-tsparticles';
import { loadSlim } from 'tsparticles-slim';

export function LoginView() {
    const { setRole, setView } = useStore();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

<<<<<<< HEAD
    // Defined first to fix the previous ordering error
    const loginAs = (targetRole: 'manager' | 'regional' | 'worker') => {
        setRole(targetRole);

        if (targetRole === 'worker') {
            setView('Worker');
        } else if (targetRole === 'regional') {
            setView('Regional');
        } else {
            setView('Manager');
=======
    const particlesInit = useCallback(async (engine: any) => {
        await loadSlim(engine);
    }, []);

    const particlesOptions: any = {
        background: {
            color: {
                value: "transparent",
            },
        },
        fpsLimit: 60,
        interactivity: {
            events: {
                onHover: {
                    enable: true,
                    mode: "grab",
                },
            },
            modes: {
                grab: {
                    distance: 140,
                    links: {
                        opacity: 0.5,
                    },
                },
            },
        },
        particles: {
            color: {
                value: "#3b82f6", // tailwind blue-500
            },
            links: {
                color: "#3f3f46", // tailwind zinc-700
                distance: 150,
                enable: true,
                opacity: 0.4,
                width: 1,
            },
            move: {
                direction: "none",
                enable: true,
                outModes: {
                    default: "bounce",
                },
                random: false,
                speed: 0.8,
                straight: false,
            },
            number: {
                density: {
                    enable: true,
                    area: 800,
                },
                value: 60,
            },
            opacity: {
                value: 0.5,
            },
            shape: {
                type: "circle",
            },
            size: {
                value: { min: 1, max: 3 },
            },
        },
        detectRetina: true,
    };

    const handleLoginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        try {
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (authError) throw authError;

            if (authData.user) {
                const { data: profileData, error: profileError } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', authData.user.id)
                    .single();

                if (profileError) throw profileError;

                const dbRole = profileData.role;
                if (dbRole === 'floor_worker') {
                    setRole('worker');
                    setView('Worker');
                } else if (dbRole === 'regional_manager') {
                    setRole('regional');
                    setView('Regional');
                } else if (dbRole === 'warehouse_manager') {
                    setRole('manager');
                    setView('Manager');
                } else {
                    console.error('Unknown role:', dbRole);
                }
            }
        } catch (error) {
            console.error('Login failed:', error);
            alert('Login failed. Please check your credentials.');
>>>>>>> f58a366 (Fix: Fixed frontend and supabase connection issue)
        }
    };

    return (
        <div className="relative min-h-screen bg-zinc-950 flex items-center justify-center p-4 font-sans overflow-hidden">
            <Particles
                id="tsparticles"
                init={particlesInit}
                options={particlesOptions}
                className="absolute inset-0 z-0"
            />
            
            <div className="relative z-10 w-full max-w-[420px] bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl">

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

                    {/* Email Input */}
                    <div>
                        <label className="block text-xs font-mono uppercase text-zinc-400 mb-1.5">
                            Email
                        </label>
                        <div className="relative">
                            <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email"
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