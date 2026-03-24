import { Navigate } from "react-router-dom";
import { storage } from "@/lib/storage";

interface Props {
  children: React.ReactNode;
}

export const RequireAuth = ({ children }: Props) => {
  if (!storage.getIsLoggedIn()) {
    return <Navigate to="/signin" replace />;
  }
  return <>{children}</>;
};

export const RequireOnboarding = ({ children }: Props) => {
  if (!storage.getIsLoggedIn()) {
    return <Navigate to="/signin" replace />;
  }
  if (storage.getOnboardingCompleted()) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
};

export const RequireOnboardingComplete = ({ children }: Props) => {
  if (!storage.getIsLoggedIn()) {
    return <Navigate to="/signin" replace />;
  }
  if (!storage.getOnboardingCompleted()) {
    return <Navigate to="/onboarding/step-1" replace />;
  }
  return <>{children}</>;
};

export const RedirectIfLoggedIn = ({ children }: Props) => {
  if (storage.getIsLoggedIn()) {
    return (
      <Navigate
        to={storage.getOnboardingCompleted() ? "/dashboard" : "/onboarding/step-1"}
        replace
      />
    );
  }
  return <>{children}</>;
};
