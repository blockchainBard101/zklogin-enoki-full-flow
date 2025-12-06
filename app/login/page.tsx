"use client";

import Link from "next/link";
import { Chrome } from "lucide-react";
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { generateNonce, generateRandomness, getExtendedEphemeralPublicKey } from '@mysten/sui/zklogin';

import { getFullnodeUrl, SuiClient } from '@mysten/sui/client';
import { useEffect, useState, useCallback } from "react";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!;
const REDIRECT_URI = process.env.NEXT_PUBLIC_REDIRECT_URI!;

export default function LoginPage() {
    const [epoch, setEpoch] = useState<string | null>(null);

    useEffect(() => {
        const fetchSystemState = async () => {
            const suiClient = new SuiClient({ url: getFullnodeUrl('testnet') });
            const { epoch } = await suiClient.getLatestSuiSystemState();
            setEpoch(epoch);
            console.log('System State:', { epoch });
        };
        fetchSystemState();
    }, []);

    const handleGoogleSignIn = useCallback(() => {
        const keypair = new Ed25519Keypair();
        const randomness = generateRandomness();
        const ephemeralPrivateKey = keypair.getSecretKey();
        const ephemeralPublicKey = getExtendedEphemeralPublicKey(keypair.getPublicKey());

        const maxEpoch = epoch ? Number(epoch) + 2 : 0;

        sessionStorage.setItem('enokiLoginState', JSON.stringify({
            ephemeralPublicKey,
            ephemeralPrivateKey, // Stored for eventual client-side signing
            randomness,
            maxEpoch,
            status: 'Awaiting JWT',
        }));

        const nonce = epoch ? generateNonce(keypair.getPublicKey(), maxEpoch, randomness) : "";

        const params = new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            redirect_uri: REDIRECT_URI,
            response_type: 'id_token',
            scope: 'openid email',
            nonce: nonce,
        });
        const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
        window.location.href = googleAuthUrl;
    }, [epoch]);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 p-4 dark:bg-black">
            <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-8 shadow-xl ring-1 ring-gray-900/5 dark:bg-zinc-900 dark:ring-white/10 sm:p-10">
                <div className="text-center">
                    <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                        Welcome back
                    </h2>
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                        Sign in to your account to continue
                    </p>
                </div>

                <div className="mt-8 space-y-6">
                    <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        className="flex w-full items-center justify-center gap-3 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-inset ring-zinc-300 hover:bg-zinc-50 focus:outline-offset-0 dark:bg-zinc-800 dark:text-zinc-100 dark:ring-zinc-700 dark:hover:bg-zinc-700 transition-all duration-200"
                    >
                        <Chrome className="h-5 w-5 text-blue-500" />
                        Sign in with Google
                    </button>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t border-zinc-200 dark:border-zinc-800" />
                        </div>
                        <div className="relative flex justify-center text-sm font-medium leading-6">
                            <span className="bg-white px-6 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                                Or continue with
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <Link
                            href="/"
                            className="flex w-full justify-center rounded-lg bg-zinc-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 transition-all duration-200"
                        >
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>

            <p className="mt-8 text-center text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                &copy; {new Date().getFullYear()} Enoki Project. All rights reserved.
            </p>
        </div>
    );
}
