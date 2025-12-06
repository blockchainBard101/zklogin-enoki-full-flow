"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

interface UserData {
    name: string;
    email: string;
    role: string;
    lastLogin: string;
    stats: {
        projects: number;
        tasks: number;
        completed: number;
    };
}

const fetchUser = async (): Promise<UserData> => {
    const res = await fetch("/api/user");
    if (!res.ok) {
        throw new Error("Failed to fetch user data");
    }
    return res.json();
};

export default function DashboardPage() {
    const { data: user, isLoading: loading, error } = useQuery({
        queryKey: ['user'],
        queryFn: fetchUser,
    });

    const [suiAddress, setSuiAddress] = useState<string | null>(null);

    useEffect(() => {
        // Retrieve Sui Address from session storage
        const storedStateStr = sessionStorage.getItem('enokiLoginState');
        if (storedStateStr) {
            try {
                const storedState = JSON.parse(storedStateStr);
                if (storedState.suiAddress) {
                    setSuiAddress(storedState.suiAddress);
                }
            } catch (e) {
                console.error("Failed to parse login state", e);
            }
        }
    }, []);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
                <div className="text-zinc-500">Loading dashboard...</div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 p-4 dark:bg-black">
            <div className="w-full max-w-4xl space-y-8 rounded-2xl bg-white p-8 shadow-xl ring-1 ring-gray-900/5 dark:bg-zinc-900 dark:ring-white/10 sm:p-10">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-6 dark:border-zinc-800">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                        Dashboard
                    </h1>
                    <div className="flex items-center gap-4">
                        <div className="text-right hidden sm:block">
                            <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {user?.name}
                            </div>
                            <div className="text-xs text-zinc-500 dark:text-zinc-400">
                                {user?.email}
                            </div>
                        </div>
                        <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 font-bold">
                            {user?.name?.split(" ").map((n) => n[0]).join("")}
                        </div>
                    </div>
                </div>

                {/* Sui Wallet Address Section */}
                {suiAddress && (
                    <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100">Sui Wallet Connected</h3>
                                <p className="mt-1 text-xs font-mono text-blue-700 dark:text-blue-300 break-all">
                                    {suiAddress}
                                </p>
                            </div>
                            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
                        <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Total Projects</div>
                        <div className="mt-2 text-3xl font-bold text-zinc-900 dark:text-zinc-50">{user?.stats.projects}</div>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
                        <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Active Tasks</div>
                        <div className="mt-2 text-3xl font-bold text-zinc-900 dark:text-zinc-50">{user?.stats.tasks}</div>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
                        <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Completed</div>
                        <div className="mt-2 text-3xl font-bold text-zinc-900 dark:text-zinc-50">{user?.stats.completed}</div>
                    </div>
                </div>

                <div className="mt-8 flex justify-end">
                    <Link
                        href="/"
                        className="text-sm font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
                    >
                        Sign out
                    </Link>
                </div>
            </div>
        </div>
    );
}
