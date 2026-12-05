import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { NextResponse } from "next/server";

export interface AuthenticatedUser {
  uid: string;
  email: string;
  userId: string;
  name?: string;
}

function getFirebaseAdminApp(): App {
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

export async function requireAuth(
  req: Request,
): Promise<
  | { user: AuthenticatedUser; response?: never }
  | { user?: never; response: NextResponse }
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
    const email = decoded.email;

    if (!email) {
      return {
        response: NextResponse.json(
          {
            success: false,
            message: "Unauthorized: account email claim is required",
          },
          { status: 401 },
        ),
      };
    }

    return {
      user: {
        uid: decoded.uid,
        email,
        userId: email,
        name: typeof decoded.name === "string" ? decoded.name : undefined,
      },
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
