import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BookingProvider } from "@/lib/booking-context";
import Home from "@/pages/Home";
import BookService from "@/pages/BookService";
import BookingConfirmed from "@/pages/BookingConfirmed";
import MyBookings from "@/pages/MyBookings";
import NurseDashboard from "@/pages/NurseDashboard";
import AdminDashboard from "@/pages/AdminDashboard";
import InstantHelp from "@/pages/InstantHelp";
import NotFound from "@/pages/not-found";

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

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BookingProvider>
          <Toaster />
          <Router />
        </BookingProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;