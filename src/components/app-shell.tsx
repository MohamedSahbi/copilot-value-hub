import { Outlet } from "react-router-dom";
import { Gauge } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import { jumpTo } from "@/lib/utils";

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#work" onClick={jumpTo("work")} className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-background focus:px-3 focus:py-2 focus:outline-2 focus:outline-ring">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"><Gauge className="size-4" aria-hidden="true" /></span>
          <span className="font-semibold">Copilot Value Hub</span>
        </div>
      </header>
      <main id="work" tabIndex={-1} className="flex flex-1 flex-col scroll-mt-14 outline-none">
        <div className="flex-1 animate-in fade-in duration-150 motion-reduce:animate-none">
          <Outlet />
        </div>
      </main>
      <Toaster />
    </div>
  );
}

export default AppShell;
