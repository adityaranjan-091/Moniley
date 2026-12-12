"use client";

import { ThemeProvider } from "next-themes";
import { ToastProvider } from "@/components/ui/toaster";
import FirebaseAuthProvider from "./FirebaseAuthProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseAuthProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <ToastProvider>{children}</ToastProvider>
      </ThemeProvider>
    </FirebaseAuthProvider>
  );
}
