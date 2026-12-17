import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";

/** The app layout with an optional Back link, used by both profile pages. */
export const ProfilePageShell = ({ children, showBack = true }: { children: ReactNode; showBack?: boolean }) => {
  const navigate = useNavigate();

  return (
    <AppLayout>
      {showBack && (
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/explore"))}
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      )}
      {children}
    </AppLayout>
  );
};
