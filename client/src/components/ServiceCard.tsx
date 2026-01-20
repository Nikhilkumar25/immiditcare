import { Link } from 'wouter';
import { Service } from '@/lib/data';
import {
  Stethoscope,
  Droplet,
  Bandage,
  Syringe,
  Shield,
  ShieldCheck,
  Activity,
  Heart,
  ArrowRight,
  Clock,
  FileText
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const iconMap: Record<string, typeof Stethoscope> = {
  stethoscope: Stethoscope,
  droplet: Droplet,
  bandage: Bandage,
  syringe: Syringe,
  shield: Shield,
  'shield-check': ShieldCheck,
  activity: Activity,
  heart: Heart,
};

interface ServiceCardProps {
  service: Service;
  compact?: boolean;
}

export function ServiceCard({ service, compact = false }: ServiceCardProps) {
  const Icon = iconMap[service.icon] || Stethoscope;

  const isInactive = service.active === false;

  const Wrapper = ({ children }: { children: React.ReactNode }) => {
    if (isInactive) {
      return (
        <div className="relative cursor-not-allowed">
          {children}
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/40 backdrop-blur-[1px]">
            <Badge variant="secondary" className="shadow-sm border-gray-200 bg-gray-100 text-gray-600 font-medium">
              Currently Unavailable
            </Badge>
          </div>
        </div>
      );
    }
    return <Link href={`/book/${service.id}`}>{children}</Link>;
  };

  if (compact) {
    return (
      <Wrapper>
        <div
          className={cn(
            "group flex items-center gap-4 p-4 bg-white rounded-xl border border-gray-100 transition-all duration-200",
            !isInactive && "hover:border-primary/30 hover:shadow-md cursor-pointer",
            isInactive && "opacity-60"
          )}
          data-testid={`service-card-${service.id}`}
        >
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
            <Icon className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 group-hover:text-primary transition-colors">
              {service.name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-medium text-primary">₹{service.basePrice}</span>
              <span className="text-xs text-gray-400">•</span>
              <span className="text-xs text-gray-500">{service.duration}</span>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-primary group-hover:translate-x-1 transition-all" />
        </div>
      </Wrapper>
    );
  }

  return (
    <Wrapper>
      <div
        className={cn(
          "group relative bg-white rounded-2xl border border-gray-100 p-5 transition-all duration-300 overflow-hidden",
          !isInactive && "hover:border-primary/30 hover:shadow-lg cursor-pointer",
          isInactive && "opacity-60",
          service.popular && "ring-2 ring-primary/20"
        )}
        data-testid={`service-card-${service.id}`}
      >
        {service.popular && (
          <Badge className="absolute top-3 right-3 bg-accent text-white text-xs">
            Popular
          </Badge>
        )}

        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
          <Icon className="w-7 h-7 text-primary" />
        </div>

        <h3 className="font-bold text-lg text-gray-900 mb-1 group-hover:text-primary transition-colors">
          {service.name}
        </h3>

        <p className="text-sm text-gray-500 mb-4 line-clamp-2">
          {service.description}
        </p>

        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5 text-gray-500">
            <Clock className="w-4 h-4" />
            <span>{service.duration}</span>
          </div>
          {service.prescriptionRequired && (
            <div className="flex items-center gap-1.5 text-amber-600">
              <FileText className="w-4 h-4" />
              <span>Rx Required</span>
            </div>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
          <div>
            <span className="text-xs text-gray-400">Starting at</span>
            <p className="text-xl font-bold text-primary">₹{service.basePrice}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
            <ArrowRight className="w-5 h-5 text-primary group-hover:text-white" />
          </div>
        </div>
      </div>
    </Wrapper>
  );
}