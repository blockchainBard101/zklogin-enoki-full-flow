"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

const REDIRECT_URI = process.env.NEXT_PUBLIC_REDIRECT_URI!;

export default function AuthPage() {
    const router = useRouter();
    const [status, setStatus] = useState('Authenticating...');
    const [error, setError] = useState<string | null>(null);

    const handleGoogleRedirect = useCallback(async () => {
        const urlParams = new URLSearchParams(window.location.hash.substring(1));
        const jwt = urlParams.get('id_token');

        if (!jwt) {
            setError('No ID token found in URL.');
            setStatus('Error');
            return;
        }

        setStatus('JWT captured. Verifying...');

        // Retrieve stored ephemeral data
        const storedStateString = sessionStorage.getItem('enokiLoginState');
        if (!storedStateString) {
            setError('Missing ephemeral data. Please restart login.');
            setStatus('Error');
            return;
        }
        const storedState = JSON.parse(storedStateString);

        try {
            // Clear hash to clean up URL
            window.history.replaceState(null, '', REDIRECT_URI);

            // Call Backend Login Endpoint
            const response = await fetch(`/api/enoki`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    jwt: jwt,
                    ephemeralPublicKey: storedState.ephemeralPublicKey,
                    maxEpoch: storedState.maxEpoch,
                    randomness: storedState.randomness
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || errorData.error || 'Backend authentication failed.');
            }

            // Process Server Response
            const data = await response.json();

            // Update session state with permanent credentials
            const newState = {
                ...storedState,
                status: 'Authenticated',
                internalToken: data.token,
                suiAddress: data.suiAddress,
                zkProof: data.zkProof,
                jwt: 'REDACTED_FOR_SECURITY'
            };

            sessionStorage.setItem('enokiLoginState', JSON.stringify(newState));
            setStatus('Login Complete!');
            router.push('/dashboard');

        } catch (e: any) {
            console.error("Backend login error:", e);
            setError(`Backend login error: ${e.message}.`);
            setStatus('Error');
        }
    }, [router]);

    useEffect(() => {
        handleGoogleRedirect();
    }, [handleGoogleRedirect]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
            <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-8 shadow-xl ring-1 ring-gray-900/5 dark:bg-zinc-900 dark:ring-white/10 sm:p-10 text-center">
                <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                    {status}
                </h2>
                {error && (
                    <div className="mt-4 rounded-md bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
                        {error}
                    </div>
                )}
            </div>
        </div>
    );
}
