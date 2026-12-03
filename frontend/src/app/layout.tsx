import type { Metadata } from "next";
import type { ReactNode } from "react";
import { TelemetryProvider } from "@/context/TelemetryContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Hermes Workspace",
  description: "Hermes AI Control & Workspace",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#0b0f17", color: "#e5e7eb" }}>
        <TelemetryProvider>
          <AppShell>{children}</AppShell>
        </TelemetryProvider>
      </body>
    </html>
  );
}
