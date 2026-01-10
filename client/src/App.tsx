import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BookingProvider } from "@/lib/booking-context";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Home from "@/pages/Home";
import BookService from "@/pages/BookService";
import BookingConfirmed from "@/pages/BookingConfirmed";
import MyBookings from "@/pages/MyBookings";
import NurseDashboard from "@/pages/NurseDashboard";
import AdminDashboard from "@/pages/AdminDashboard";
import InstantHelp from "@/pages/InstantHelp";
import Login from "@/pages/Login";
import CompleteProfile from "@/pages/CompleteProfile";
import SignOut from "@/pages/SignOut";
import NotFound from "@/pages/not-found";
import { Loader2 } from "lucide-react";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/book/:serviceId" component={BookService} />
      <Route path="/booking-confirmed" component={BookingConfirmed} />
      <Route path="/bookings" component={MyBookings} />
      <Route path="/nurse" component={NurseDashboard} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/instant-help" component={InstantHelp} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { user, profile, loading } = useAuth();

  console.log('AppContent render:', { loading, user: !!user, profile: !!profile });

  // Allow signout route regardless of auth state
  if (window.location.pathname === '/signout') {
    return <SignOut />;
  }

  if (loading) {
    console.log('Showing loading spinner');
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    console.log('No user, showing login');
    return <Login />;
  }

  if (!profile?.name) {
    console.log('Rendering CompleteProfile because no profile name');
    return <CompleteProfile />;
  }

  console.log('Rendering main app with BookingProvider');

  return (
    <BookingProvider>
      <Router />
    </BookingProvider>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <Toaster />
            <AppContent />
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;