import { HashRouter, Route, Routes } from "react-router-dom";
import { ErrorBoundary } from "@/components/error-boundary";
import { ConfirmDialogProvider } from "@/components/confirm-dialog";
import { AppShell } from "@/components/app-shell";
import { NotFoundPage } from "@/pages/not-found";
import { routes } from "@/routes";
import { HubProvider } from "@/features/hub-context";

// Hash routes work on any static host with no rewrite rules (ADR-0026).
export function App() {
  return (
    <ErrorBoundary>
      <ConfirmDialogProvider>
        <HashRouter>
          <HubProvider>
            <Routes>
              <Route path="/" element={<AppShell />}>
                {routes.map((r) =>
                  r.path === "/" ? (
                    <Route key={r.path} index element={r.element} />
                  ) : (
                    <Route key={r.path} path={r.path} element={r.element} />
                  ),
                )}
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </HubProvider>
        </HashRouter>
      </ConfirmDialogProvider>
    </ErrorBoundary>
  );
}
