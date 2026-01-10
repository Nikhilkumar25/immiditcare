import { useState } from 'react';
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
    // Simplified test - just render a simple div to test if React DOM is working
    return (
      <div style={{ 
        minHeight: '100vh', 
        backgroundColor: '#10b981', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        flexDirection: 'column',
        padding: '20px'
      }}>
        <div style={{ 
          backgroundColor: 'white', 
          padding: '40px', 
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          textAlign: 'center',
          maxWidth: '400px'
        }}>
          <h1 style={{ fontSize: '24px', marginBottom: '16px', color: '#111' }}>
            Complete Your Profile
          </h1>
          <p style={{ color: '#666', marginBottom: '24px' }}>
            Phone: {user?.phone || 'Unknown'}
          </p>
          <button
            onClick={() => {
              import('@/lib/supabase').then(({ supabase }) => {
                supabase.auth.signOut().then(() => {
                  window.location.href = '/';
                });
              });
            }}
            style={{
              backgroundColor: '#ef4444',
              color: 'white',
              padding: '12px 24px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  console.log('Rendering main app with BookingProvider');

  return (
    <BookingProvider>
      <Router />
    </BookingProvider>
  );
}

function App() {
  // TEMPORARY: Bypass all providers to test if React renders at all
  const [testMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('test') === '1';
  });

  if (testMode) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        backgroundColor: '#3b82f6', 
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '32px',
        fontFamily: 'system-ui'
      }}>
        React is working! 🎉
      </div>
    );
  }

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