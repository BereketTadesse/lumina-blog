import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthSessionManager } from "@/components/AuthSessionManager";
import { ServerWakeNotice } from "@/components/ServerWakeNotice";
import { NotificationsManager } from "@/lib/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RequireOnboarding, RequireOnboardingComplete, RedirectIfLoggedIn } from "@/components/RouteGuards";
import { lazy, Suspense } from "react";

// Each page is its own chunk: visitors download only the code for the page they open.
const Index = lazy(() => import("./pages/Index"));
const SignUp = lazy(() => import("./pages/SignUp"));
const SignIn = lazy(() => import("./pages/SignIn"));
const OnboardingStep1 = lazy(() => import("./pages/OnboardingStep1"));
const OnboardingStep2 = lazy(() => import("./pages/OnboardingStep2"));
const OnboardingStep3 = lazy(() => import("./pages/OnboardingStep3"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Analytics = lazy(() => import("./pages/Analytics"));
const Explore = lazy(() => import("./pages/Explore"));
const Profile = lazy(() => import("./pages/Profile"));
const UserDetail = lazy(() => import("./pages/UserDetail"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const PostBySlug = lazy(() => import("./pages/PostBySlug"));
const Verify = lazy(() => import("./pages/Verify"));
const Saved = lazy(() => import("./pages/Saved"));
const Settings = lazy(() => import("./pages/Settings"));
const ConfirmEmail = lazy(() => import("./pages/ConfirmEmail"));
const TagPage = lazy(() => import("./pages/TagPage"));
const ProfileByHandle = lazy(() => import("./pages/ProfileByHandle"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Treat fetched data as fresh for 30s so moving between pages doesn't refetch it.
      // Mutations call invalidateQueries, so new/edited/deleted posts still show at once.
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <ServerWakeNotice />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AuthSessionManager />
          <NotificationsManager />
          <Suspense fallback={<div className="min-h-screen bg-background" />}>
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
            {/* /post/<backend slug> is the shared address; /posts/<title>-<id> is the older form. */}
            <Route path="/post/:slug" element={<PostBySlug />} />
            <Route path="/posts/:slug" element={<PostBySlug />} />
            <Route path="/tag/:tag" element={<TagPage />} />
            <Route path="/verify/:token" element={<Verify />} />
            <Route path="/saved" element={<RequireOnboardingComplete><Saved /></RequireOnboardingComplete>} />
            <Route path="/settings" element={<RequireOnboardingComplete><Settings /></RequireOnboardingComplete>} />
            {/* From the link emailed to a new address; works logged in or out. */}
            <Route path="/confirm-email/:token" element={<ConfirmEmail />} />
            {/* /@username profiles; any other single segment shows Not Found. */}
            <Route path="/:handle" element={<ProfileByHandle />} />
            <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
