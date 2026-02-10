import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Heart, Shield, Star } from 'lucide-react';

interface AdBannerProps {
  position?: 'top' | 'bottom' | 'inline';
  frequency?: number; // Show every N sessions
  respectPrivacy?: boolean;
}

const AdBanner: React.FC<AdBannerProps> = ({
  position = 'top',
  frequency = 5,
  respectPrivacy = true,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [hasSeenAd, setHasSeenAd] = useState(0);

  // Check if we should show the ad
  useEffect(() => {
    if (respectPrivacy) {
      const consent = localStorage.getItem('mindstate_ad_consent');
      if (consent !== 'true') {
        return;
      }
    }

    const sessionCount = parseInt(localStorage.getItem('mindstate_session_count') || '0') + 1;
    localStorage.setItem('mindstate_session_count', sessionCount.toString());
    
    if (sessionCount % frequency === 0 && sessionCount >= frequency) {
      setIsVisible(true);
      setHasSeenAd(sessionCount);
    }
  }, [frequency, respectPrivacy]);

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem('mindstate_ad_dismissed', Date.now().toString());
  };

  const handleConsent = (consent: boolean) => {
    localStorage.setItem('mindstate_ad_consent', consent.toString());
    if (!consent) {
      setIsVisible(false);
    }
  };

  // Privacy-first approach - ask for consent first
  if (respectPrivacy && !localStorage.getItem('mindstate_ad_consent')) {
    return (
      <div className="card p-4 mb-6 border border-deep-obsidian-600/50">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-therapeutic-400 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-medium text-deep-obsidian-100 mb-2">Support MindState AGI</h3>
            <p className="text-sm text-deep-obsidian-300 mb-4">
              This application is completely free and open-source. To help sustain development 
              and keep it free for everyone, we occasionally show non-intrusive, privacy-respecting ads.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => handleConsent(true)}
                className="btn-primary text-sm"
              >
                Support Development
              </button>
              <button
                onClick={() => handleConsent(false)}
                className="btn-ghost text-sm"
              >
                Continue Ad-Free
              </button>
            </div>
            <p className="text-xs text-deep-obsidian-400 mt-2">
              Your privacy is important - we never track you or share your data.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Don't show if dismissed recently (24 hours)
  if (isDismissed) {
    const dismissedTime = parseInt(localStorage.getItem('mindstate_ad_dismissed') || '0');
    const hoursSinceDismissed = (Date.now() - dismissedTime) / (1000 * 60 * 60);
    if (hoursSinceDismissed < 24) {
      return null;
    } else {
      setIsDismissed(false);
    }
  }

  if (!isVisible) return null;

  // Therapeutic-friendly ads that align with the app's mission
  const ads = [
    {
      id: 1,
      title: "Mindfulness & Mental Health Resources",
      description: "Discover evidence-based mental health apps and resources that complement your therapeutic journey.",
      type: "resource",
      url: "https://mentalhealth.gov",
      icon: Heart,
    },
    {
      id: 2,
      title: "Professional Therapy Directory",
      description: "Find licensed therapists in your area who specialize in your areas of interest.",
      type: "directory",
      url: "https://psychologytoday.com",
      icon: Shield,
    },
    {
      id: 3,
      title: "Mental Health Education",
      description: "Learn more about mental health, therapy techniques, and wellness strategies.",
      type: "education",
      url: "https://nami.org",
      icon: Star,
    },
  ];

  const currentAd = ads[hasSeenAd % ads.length];
  const Icon = currentAd.icon;

  return (
    <div className="ad-banner mb-6 relative">
      <button
        onClick={handleDismiss}
        className="absolute top-2 right-2 p-1 hover:bg-deep-obsidian-700/50 rounded-full text-deep-obsidian-400 hover:text-deep-obsidian-300 transition-colors"
        aria-label="Dismiss advertisement"
      >
        <X className="w-4 h-4" />
      </button>
      
      <div className="flex items-start gap-3 pr-8">
        <div className="p-2 bg-therapeutic-600/20 rounded-lg">
          <Icon className="w-5 h-5 text-therapeutic-400" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-therapeutic-200 text-sm">
              {currentAd.title}
            </h3>
            <span className="text-xs text-therapeutic-400 px-1.5 py-0.5 rounded bg-therapeutic-700/30">
              Sponsored
            </span>
          </div>
          
          <p className="text-therapeutic-300 text-sm mb-3 leading-relaxed">
            {currentAd.description}
          </p>
          
          <div className="flex items-center gap-3">
            <a
              href={currentAd.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-therapeutic-200 hover:text-therapeutic-100 text-sm font-medium transition-colors"
            >
              Learn More
              <ExternalLink className="w-3 h-3" />
            </a>
            
            <button
              onClick={handleDismiss}
              className="text-therapeutic-400 hover:text-therapeutic-300 text-sm transition-colors"
            >
              Not Now
            </button>
          </div>
        </div>
      </div>
      
      <div className="mt-3 pt-3 border-t border-therapeutic-700/30">
        <p className="text-xs text-therapeutic-400 flex items-center gap-1">
          <Shield className="w-3 h-3" />
          Privacy-first: No tracking, no data collection, completely opt-in
        </p>
      </div>
    </div>
  );
};

export default AdBanner;
