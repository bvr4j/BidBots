import { Bot } from 'lucide-react';

interface LogoProps {
    size?: number;
    showText?: boolean;
    className?: string;
    subtext?: string;
}

export function Logo({ size = 48, showText = true, className = '', subtext }: LogoProps) {
    return (
        <div className={`flex items-center gap-3 select-none ${className}`}>

            {/* Logo Icon Container */}
            <div
                className="relative flex items-center justify-center shrink-0 rounded-xl bg-[#18181b] border border-zinc-800/60 shadow-sm group"
                style={{ width: size, height: size }}
            >
                {/* Outer Spinning Gear */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width={Math.round(size * 0.90)}
                        height={Math.round(size * 0.90)}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-zinc-400 group-hover:text-blue-500 transition-colors animate-[spin_8s_linear_infinite]"
                    >
                        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                    </svg>
                </div>

                {/* Inner Centered Bot Head (Scaled to fit perfectly inside the gear) */}
                <div className="relative z-10 flex items-center justify-center pointer-events-none">
                    <Bot
                        size={Math.round(size * 0.40)}
                        strokeWidth={2}
                        className="text-zinc-100 drop-shadow-md"
                    />
                </div>

                {/* Live Status Indicator Dot (Optional safety feature for operators) */}
                <span className="absolute top-0 right-0 flex h-2 w-2 z-20 m-1">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
            </div>

            {/* Text Section: BidBots & Subtext */}
            {showText && (
                <div className="flex flex-col justify-center items-center">
                    <span className="tracking-tight text-3xl font-black text-zinc-100 flex items-center leading-none">
                        Bid<span className="text-blue-500 ml-0.5">Bots</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-mono mt-1.5 font-semibold">
                        {subtext || 'AMR MESH OS'}
                    </span>
                </div>
            )}
        </div>
    );
}