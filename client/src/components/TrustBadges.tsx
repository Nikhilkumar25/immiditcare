import { ShieldCheck, Award, Clock, HeartHandshake } from 'lucide-react';

export function TrustBadges() {
  const badges = [
    {
      icon: ShieldCheck,
      title: 'Verified Nurses',
      description: 'Background checked & certified',
    },
    {
      icon: Award,
      title: 'Licensed Care',
      description: 'Registered nursing professionals',
    },
    {
      icon: Clock,
      title: 'On-Time Guarantee',
      description: 'Punctual service or refund',
    },
    {
      icon: HeartHandshake,
      title: 'Safe & Hygienic',
      description: 'Sterile equipment always',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {badges.map((badge, index) => (
        <div 
          key={index}
          className="flex items-start gap-3 p-4 rounded-xl bg-gradient-to-br from-primary/5 to-transparent"
          data-testid={`trust-badge-${index}`}
        >
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <badge.icon className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h4 className="font-semibold text-sm text-gray-900">{badge.title}</h4>
            <p className="text-xs text-gray-500 mt-0.5">{badge.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}