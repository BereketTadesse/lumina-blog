import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthSessionManager } from "@/components/AuthSessionManager";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RequireOnboarding, RequireOnboardingComplete, RedirectIfLoggedIn } from "@/components/RouteGuards";
import Index from "./pages/Index";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";
import OnboardingStep1 from "./pages/OnboardingStep1";
import OnboardingStep2 from "./pages/OnboardingStep2";
import OnboardingStep3 from "./pages/OnboardingStep3";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Explore from "./pages/Explore";
import Profile from "./pages/Profile";
import UserDetail from "./pages/UserDetail";
import NotFound from "./pages/NotFound";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import PostBySlug from "./pages/PostBySlug";
import Verify from "./pages/Verify";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AuthSessionManager />
          <Routes>
            <Route path="/" element={<RedirectIfLoggedIn><Index /></RedirectIfLoggedIn>} />
            <Route path="/signup" element={<RedirectIfLoggedIn><SignUp /></RedirectIfLoggedIn>} />
            <Route path="/signin" element={<RedirectIfLoggedIn><SignIn /></RedirectIfLoggedIn>} />
            <Route path="/onboarding/step-1" element={<RequireOnboarding><OnboardingStep1 /></RequireOnboarding>} />
            <Route path="/onboarding/step-2" element={<RequireOnboarding><OnboardingStep2 /></RequireOnboarding>} />
            <Route path="/onboarding/step-3" element={<RequireOnboarding><OnboardingStep3 /></RequireOnboarding>} />
            <Route path="/dashboard" element={<RequireOnboardingComplete><Dashboard /></RequireOnboardingComplete>} />
            <Route path="/analytics" element={<RequireOnboardingComplete><Analytics /></RequireOnboardingComplete>} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/profile" element={<RequireOnboardingComplete><Profile /></RequireOnboardingComplete>} />
            <Route path="/user-detail/:userId" element={<RequireOnboardingComplete><UserDetail /></RequireOnboardingComplete>} />
            <Route path="/forgot-password" element={<RedirectIfLoggedIn><ForgotPassword /></RedirectIfLoggedIn>} />
            <Route path="/reset-password/:token" element={<RedirectIfLoggedIn><ResetPassword /></RedirectIfLoggedIn>} />
            <Route path="/posts/:slug" element={<PostBySlug />} />
            <Route path="/verify/:token" element={<Verify />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
