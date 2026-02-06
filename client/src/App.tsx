import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BookingProvider } from "@/lib/booking-context";
import { AuthProvider } from "@/lib/auth-context";
import { AddressProvider } from "@/lib/address-context";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AddressGuard } from "@/components/AddressGuard";
import Home from "@/pages/Home";
import BookService from "@/pages/BookService";
import BookingConfirmed from "@/pages/BookingConfirmed";
import MyBookings from "@/pages/MyBookings";
import NurseDashboard from "@/pages/NurseDashboard";
import NurseApply from "@/pages/NurseApply";
import NurseLogin from "@/pages/NurseLogin";
import AdminDashboard from "@/pages/AdminDashboard";
import InstantCare from "@/pages/InstantCare";
import Login from "@/pages/Login";
import CompleteProfile from "@/pages/CompleteProfile";
import Profile from "@/pages/Profile";
import PatientFeedback from "@/pages/PatientFeedback";
import VisitTracking from "@/pages/VisitTracking";
import DoctorDashboard from "@/pages/DoctorDashboard";
import DoctorLogin from "@/pages/DoctorLogin";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <AddressGuard>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/book/:serviceId" component={BookService} />
        <Route path="/booking-confirmed" component={BookingConfirmed} />
        <Route path="/bookings" component={MyBookings} />
        <Route path="/nurse" component={NurseDashboard} />
        <Route path="/nurse/login" component={NurseLogin} />
        <Route path="/nurse/apply" component={NurseApply} />
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/instant-care" component={InstantCare} />
        <Route path="/login" component={Login} />
        <Route path="/complete-profile" component={CompleteProfile} />
        <Route path="/profile" component={Profile} />
        <Route path="/feedback/:bookingId" component={PatientFeedback} />
        <Route path="/tracking/:bookingId" component={VisitTracking} />
        <Route path="/doctor" component={DoctorDashboard} />
        <Route path="/doctor/login" component={DoctorLogin} />
        <Route component={NotFound} />
      </Switch>
    </AddressGuard>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <AddressProvider>
              <BookingProvider>
                <Toaster />
                <Router />
              </BookingProvider>
            </AddressProvider>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
