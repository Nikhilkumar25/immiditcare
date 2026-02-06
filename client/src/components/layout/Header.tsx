import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu, X, Bell, User, Zap, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAddress } from '@/lib/address-context';

export function Header() {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { selectedAddress } = useAddress();

  const isActive = (path: string) => location === path;

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/" data-testid="link-home">
              <div className="flex items-center gap-2 cursor-pointer">
                <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900 hidden sm:block">
                  immi<span className="text-primary">dit</span>
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            <Link href="/">
              <Button
                variant={isActive('/') ? 'secondary' : 'ghost'}
                size="sm"
                data-testid="nav-home"
              >
                Services
              </Button>
            </Link>
            <Link href="/bookings">
              <Button
                variant={isActive('/bookings') ? 'secondary' : 'ghost'}
                size="sm"
                data-testid="nav-bookings"
              >
                My Bookings
              </Button>
            </Link>
            <Link href="/nurse">
              <Button
                variant={isActive('/nurse') ? 'secondary' : 'ghost'}
                size="sm"
                data-testid="nav-nurse"
              >
                For Nurses
              </Button>
            </Link>
            <Link href="/doctor">
              <Button
                variant={isActive('/doctor') ? 'secondary' : 'ghost'}
                size="sm"
                data-testid="nav-doctor"
              >
                For Doctors
              </Button>
            </Link>
            <Link href="/admin">
              <Button
                variant={isActive('/admin') ? 'secondary' : 'ghost'}
                size="sm"
                data-testid="nav-admin"
              >
                Admin
              </Button>
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/instant-care">
              <Button size="sm" className="bg-red-500 hover:bg-red-600 text-white gap-1.5" data-testid="button-instant-help-header">
                <Zap className="w-4 h-4" />
                <span className="hidden sm:inline">Instant Care</span>
              </Button>
            </Link>
            <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-accent rounded-full" />
            </Button>
            <Link href="/profile">
              <Button variant="ghost" size="icon" data-testid="button-profile">
                <User className="w-5 h-5" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-100">
            {selectedAddress && (
              <div className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{selectedAddress.full}</span>
              </div>
            )}
            <nav className="flex flex-col gap-1">
              <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">Services</Button>
              </Link>
              <Link href="/bookings" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">My Bookings</Button>
              </Link>
              <Link href="/nurse" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">For Nurses</Button>
              </Link>
              <Link href="/doctor" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">For Doctors</Button>
              </Link>
              <Link href="/admin" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="ghost" className="w-full justify-start">Admin</Button>
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}