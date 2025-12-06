import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const SUI_NETWORK = 'testnet'; // Set the target network (e.g., 'testnet', 'mainnet')

// Environment variables
const ENOKI_API_KEY = process.env.ENOKI_API_KEY!;
const ENOKI_BASE_URL = process.env.ENOKI_BASE_URL!;
const JWT_SECRET = process.env.JWT_SECRET!;

if (!ENOKI_API_KEY || !ENOKI_BASE_URL || !JWT_SECRET) {
  console.error("Missing environment variables for Enoki API");
}

// --------------------------------------------------------------------------
// --- MOCK DATABASE AND HELPER FUNCTIONS (REPLACE WITH REAL DB LOGIC) ---
// --------------------------------------------------------------------------

interface UserProfile {
  id: number;
  suiAddress: string;
  score: number;
}

// Stores user data keyed by Sui Address
const users = new Map<string, UserProfile>();

/**
 * Simulates finding a user by their Sui address or creating a new entry.
 * @param {string} suiAddress - The unique Sui address derived from zkLogin.
 * @returns {UserProfile} The user's internal profile.
 */
function findOrCreateUser(suiAddress: string): UserProfile {
    if (!users.has(suiAddress)) {
        console.log(`[DB] Creating new user for address: ${suiAddress}`);
        users.set(suiAddress, { 
            id: users.size + 1, 
            suiAddress: suiAddress, 
            score: 0 
        });
    }
    return users.get(suiAddress)!;
}

interface EnokiLoginResult {
    suiAddress: string;
    zkProof: {
        proofPoints: any;
        addressSeed: string;
    };
}

/**
 * REAL IMPLEMENTATION: Makes authorized calls to the Enoki API to get the user's Sui address 
 * and generate the Zero-Knowledge Proof (ZKP).
 * This function uses the actual Enoki HTTP API endpoints.
 */
async function handleEnokiLogin(userJwt: string, ephemeralPublicKey: string, maxEpoch: number, randomness: string): Promise<EnokiLoginResult> {
    const commonHeaders = {
        'Authorization': `Bearer ${ENOKI_API_KEY}`,
        'Content-Type': 'application/json',
    };
    
    // --- Helper function to handle API calls and errors ---
    const callEnokiApi = async (path: string, options: RequestInit) => {
        const response = await fetch(`${ENOKI_BASE_URL}${path}`, options);
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Enoki API Call Failed (${response.status} on ${path}): ${errorText}`);
        }
        return response.json();
    };

    // --- STEP 8: Get Sui Address and Salt (GET /v1/zklogin) ---
    console.log(`[Enoki] Calling /zklogin to retrieve address for JWT...`);
    
    const addressData = await callEnokiApi('/zklogin', {
        method: 'GET',
        headers: {
            ...commonHeaders,
            'zklogin-jwt': userJwt // Requires the user's JWT
        }
    });

    const { address } = addressData.data;
    console.log(`[Enoki] Address retrieved: ${address}`);


    // --- STEP 9: Get ZK Proof (POST /v1/zklogin/zkp) ---
    console.log(`[Enoki] Calling /zklogin/zkp to generate ZK Proof...`);
    
    const zkpPayload = {
        ephemeralPublicKey: ephemeralPublicKey,
        maxEpoch: maxEpoch,
        randomness: randomness,
        network: SUI_NETWORK
    };

    const zkpData = await callEnokiApi('/zklogin/zkp', {
        method: 'POST',
        headers: {
            ...commonHeaders,
            'zklogin-jwt': userJwt // Requires the user's JWT
        },
        body: JSON.stringify(zkpPayload)
    });

    const { proofPoints, addressSeed } = zkpData.data;
    
    console.log(`[Enoki] ZK Proof successfully generated.`);

    return { 
        suiAddress: address, 
        zkProof: { 
            proofPoints, 
            addressSeed 
        } 
    };
}

// --- 1. PUBLIC LOGIN ENDPOINT (Handles zkLogin validation and internal token issuance) ---
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { 
            jwt: userJwt, 
            ephemeralPublicKey, 
            maxEpoch, 
            randomness 
        } = body;

        if (!userJwt || !ephemeralPublicKey || !maxEpoch || !randomness) {
            return NextResponse.json({ error: "Missing required login parameters." }, { status: 400 });
        }

        // A. Call Enoki to validate and get the user's SUI address/Proof (Steps 8 & 9)
        const enokiResult = await handleEnokiLogin(userJwt, ephemeralPublicKey, maxEpoch, randomness);
        const { suiAddress, zkProof } = enokiResult;

        // B. Find or Create User in YOUR internal database
        const user = findOrCreateUser(suiAddress);

        // C. Generate YOUR Internal Session Token (JWT)
        const internalToken = jwt.sign(
            { id: user.id, suiAddress: user.suiAddress },
            JWT_SECRET,
            { expiresIn: '1h' } // Token expires in 1 hour
        );
        
        // D. Send Internal Token and Sui credentials back to the client (Step 10)
        return NextResponse.json({
            message: "Login successful. Internal token issued.",
            token: internalToken, // <-- Your application's session token
            suiAddress: suiAddress,
            zkProof: zkProof
        });

    } catch (error: any) {
        console.error("Login attempt failed:", error.message);
        // Provide a more detailed error response to help debugging authentication issues
        return NextResponse.json({ 
            error: "Authentication failed during Enoki processing.", 
            detail: error.message 
        }, { status: 500 });
    }
}

// NOTE: Protected routes like /api/protected/user-score should be implemented in separate files
// e.g., app/api/protected/user-score/route.ts
// Middleware in Next.js (middleware.ts) is typically used for authentication checks.