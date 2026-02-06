import { useState } from 'react';
import { Search, Sparkles, ChevronRight, Star, Users, Zap, Clock, Shield } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ServiceCard } from '@/components/ServiceCard';
import { TrustBadges } from '@/components/TrustBadges';
import { Header } from '@/components/layout/Header';
import { AddressBar } from '@/components/AddressBar';
import { Link } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { Service as ServiceType } from '@/lib/data';

const categories = [
  { id: 'all', name: 'All Services' },
  { id: 'checkup', name: 'Health Checkup' },
  { id: 'injection', name: 'Injections & IV' },
  { id: 'vaccine', name: 'Vaccinations' },
  { id: 'care', name: 'Nursing Care' },
];

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const { data: servicesData = [], isLoading } = useQuery({
    queryKey: ['services'],
    queryFn: () => supabaseApi.getServices(),
  });

  const services: ServiceType[] = servicesData.map(s => ({
    ...s,
    popular: s.popular || false,
    addOns: (s.addOns as any) || []
  }));

  const filteredServices = services.filter(service => {
    const matchesSearch = service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || service.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const popularServices = services.filter(s => s.popular);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <AddressBar />

      <section className="relative bg-gradient-to-br from-white via-primary/5 to-white overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 right-20 w-72 h-72 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16 relative">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <Badge className="bg-primary/10 text-primary border-0 mb-4">
                <Sparkles className="w-3 h-3 mr-1" />
                Trusted by 50,000+ families
              </Badge>

              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight mb-4">
                Expert Nursing Care,
                <span className="text-gradient block">Delivered Instantly</span>
              </h1>

              <p className="text-lg text-gray-600 mb-8">
                Book certified nurses for health checkups, IV therapy, wound care, vaccinations and more.
                Professional care at your doorstep, when you need it.
              </p>

              <div className="relative max-w-xl">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  type="search"
                  placeholder="Search for a service..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 pr-4 h-14 text-base rounded-2xl border-gray-200 shadow-sm focus:ring-2 focus:ring-primary/20"
                  data-testid="input-search"
                />
              </div>

              <div className="flex items-center gap-6 mt-8 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/70 border-2 border-white flex items-center justify-center text-white text-xs font-medium">
                        {['PS', 'AR', 'MK'][i - 1]}
                      </div>
                    ))}
                  </div>
                  <span>500+ nurses</span>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="font-medium">4.8</span>
                  <span className="text-gray-400">(12k reviews)</span>
                </div>
              </div>
            </div>

            <div className="hidden md:block">
              <Link href="/instant-care">
                <Card className="p-6 bg-gradient-to-br from-red-500 to-red-600 text-white cursor-pointer hover:shadow-xl transition-all transform hover:scale-[1.02]" data-testid="card-instant-help">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
                      <Zap className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold">Instant Care</h3>
                      <p className="text-red-100">Get a nurse in minutes</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="p-3 bg-white/10 rounded-xl text-center">
                      <Clock className="w-5 h-5 mx-auto mb-1" />
                      <p className="text-xs">15-20 min</p>
                    </div>
                    <div className="p-3 bg-white/10 rounded-xl text-center">
                      <Shield className="w-5 h-5 mx-auto mb-1" />
                      <p className="text-xs">Verified</p>
                    </div>
                    <div className="p-3 bg-white/10 rounded-xl text-center">
                      <Star className="w-5 h-5 mx-auto mb-1" />
                      <p className="text-xs">Top Rated</p>
                    </div>
                  </div>
                  <Button className="w-full bg-white text-red-600 hover:bg-red-50" size="lg">
                    Request Now <ChevronRight className="w-5 h-5 ml-2" />
                  </Button>
                </Card>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="md:hidden max-w-7xl mx-auto px-4 sm:px-6 -mt-4 mb-6 relative z-10">
        <Link href="/instant-care">
          <Card className="p-4 bg-gradient-to-r from-red-500 to-red-600 text-white" data-testid="card-instant-help-mobile">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg">Instant Care</h3>
                <p className="text-red-100 text-sm">Get a nurse in 15-20 minutes</p>
              </div>
              <ChevronRight className="w-6 h-6" />
            </div>
          </Card>
        </Link>
      </div>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <TrustBadges />
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Popular Services</h2>
          <Link href="#all-services">
            <Button variant="ghost" className="text-primary" data-testid="button-view-all">
              View all <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-48 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularServices.map(service => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>

      <section id="all-services" className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">All Services</h2>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map(cat => (
            <Button
              key={cat.id}
              variant={activeCategory === cat.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveCategory(cat.id)}
              className="whitespace-nowrap rounded-full"
              data-testid={`category-${cat.id}`}
            >
              {cat.name}
            </Button>
          ))}
        </div>

        <div className="grid gap-3">
          {isLoading ? (
            [1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)
          ) : (
            filteredServices.map(service => (
              <ServiceCard key={service.id} service={service} compact />
            ))
          )}
        </div>

        {!isLoading && filteredServices.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No services found matching your search.
          </div>
        )}
      </section>

      <section className="bg-gradient-to-r from-primary to-primary/90 py-16 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Are you a certified nurse?
          </h2>
          <p className="text-primary-foreground/80 mb-8 max-w-xl mx-auto">
            Join our network of healthcare professionals. Flexible hours, competitive pay,
            and the opportunity to make a real difference in patients' lives.
          </p>
          <Link href="/nurse">
            <Button size="lg" className="bg-white text-primary hover:bg-gray-100" data-testid="button-join-nurses">
              <Users className="w-5 h-5 mr-2" />
              Join as a Nurse Partner
            </Button>
          </Link>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <span className="text-white font-bold">immidit</span>
              </div>
              <p className="text-sm">Instant nursing care at your doorstep, 24/7.</p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Services</h4>
              <ul className="space-y-2 text-sm">
                <li>Nurse Home Visit</li>
                <li>IV Therapy</li>
                <li>Wound Care</li>
                <li>Vaccinations</li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>About Us</li>
                <li>Careers</li>
                <li>Contact</li>
                <li>Blog</li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-sm">
                <li>Help Center</li>
                <li>Safety</li>
                <li>Terms of Service</li>
                <li>Privacy Policy</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-10 pt-8 text-center text-sm">
            © 2026 immidit. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}