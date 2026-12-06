import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { NextResponse } from "next/server";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  name?: string;
}

export function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (serviceAccountRaw) {
    return initializeApp({
      credential: cert(JSON.parse(serviceAccountRaw)),
      projectId,
    });
  }

  if (!projectId) {
    throw new Error("Firebase project ID is not configured");
  }

  return initializeApp({ projectId });
}

export async function requireAuth(req: Request): Promise<
  | {
      user: AuthenticatedUser;
      authClaims: DecodedIdToken;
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
    const adminAuth = getAuth(getFirebaseAdminApp());
    const decoded = await adminAuth.verifyIdToken(token);

    return {
      user: {
        uid: decoded.uid,
        email: decoded.email || "",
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
