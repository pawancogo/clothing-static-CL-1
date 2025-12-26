import type { ReactNode } from "react";
import { Footer } from "@/components/footer";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
