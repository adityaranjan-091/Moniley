import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { NextResponse } from "next/server";

const FIREBASE_JWKS_URL = new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
);

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name?: string;
}

export interface DecodedFirebaseToken extends JWTPayload {
  uid: string;
  email?: string;
  name?: string;
  auth_time?: number;
}

const globalForJwks = globalThis as typeof globalThis & {
  _firebaseJwks?: ReturnType<typeof createRemoteJWKSet>;
};

function getFirebaseJwks() {
  if (!globalForJwks._firebaseJwks) {
    globalForJwks._firebaseJwks = createRemoteJWKSet(FIREBASE_JWKS_URL);
  }
  return globalForJwks._firebaseJwks;
}

function getFirebaseProjectId(): string {
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (!projectId) {
    throw new Error("Firebase project ID is not configured");
  }

  return projectId;
}

export async function verifyFirebaseIdToken(
  token: string,
): Promise<DecodedFirebaseToken> {
  const projectId = getFirebaseProjectId();
  const { payload } = await jwtVerify<DecodedFirebaseToken>(
    token,
    getFirebaseJwks(),
    {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      clockTolerance: 5,
    },
  );

  if (
    typeof payload.sub !== "string" ||
    payload.sub.length === 0 ||
    payload.sub.length > 128
  ) {
    throw new Error("Firebase ID token has an invalid subject claim");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    typeof payload.auth_time === "number" &&
    payload.auth_time > nowSec + 60
  ) {
    throw new Error("Firebase ID token has a future auth_time claim");
  }

  return {
    ...payload,
    uid: payload.sub,
  };
}

export async function requireAuth(req: Request): Promise<
  | {
      user: AuthenticatedUser;
      authClaims: DecodedFirebaseToken;
      response?: never;
    }
  | {
      user?: never;
      authClaims?: never;
      response: NextResponse;
    }
> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return {
      response: NextResponse.json(
        { success: false, message: "Unauthorized: missing bearer token" },
        { status: 401 },
      ),
    };
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return {
      response: NextResponse.json(
        { success: false, message: "Unauthorized: empty token" },
        { status: 401 },
      ),
    };
  }

  try {
    const decoded = await verifyFirebaseIdToken(token);

    return {
      user: {
        uid: decoded.uid,
        email: typeof decoded.email === "string" ? decoded.email : "",
        name: typeof decoded.name === "string" ? decoded.name : undefined,
      },
      authClaims: decoded,
    };
  } catch (error) {
    console.error("Firebase ID token verification failed:", error);
    return {
      response: NextResponse.json(
        { success: false, message: "Unauthorized: invalid or expired token" },
        { status: 401 },
      ),
    };
  }
}
