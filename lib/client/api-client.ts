"use client";

import { auth } from "@/lib/firebase";

export async function getAuthHeaders(
  extraHeaders?: HeadersInit,
): Promise<Headers> {
  const headers = new Headers(extraHeaders);
  const currentUser = auth.currentUser;

  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.set("Authorization", `Bearer ${token}`);
  }

  return headers;
}

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const headers = await getAuthHeaders(init.headers);
  return fetch(input, {
    ...init,
    headers,
  });
}
