import React, { useState, useEffect } from 'react';
import { Shield, Brain, Heart, Zap, Settings, MessageSquare, FileText, AlertTriangle } from 'lucide-react';
import { useProvider } from './hooks/useProvider';
import { useChat } from './hooks/useChat';
import { useStorage } from './hooks/useStorage';
import ProviderManager from './components/ProviderManager';
import ChatInterface from './components/ChatInterface';
import AdBanner from './components/AdBanner';
import './styles/globals.css';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'chat' | 'providers' | 'settings'>('chat');
  const [showWelcome, setShowWelcome] = useState(true);
  
  const { providers, activeProvider, isLoading: providerLoading, error: providerError } = useProvider();
  const { 
    createSession, 
    isLoading: chatLoading, 
    error: chatError, 
    framework, 
    setFramework,
    currentSession 
  } = useChat();
  const { isInitialized: storageInitialized } = useStorage();

  useEffect(() => {
    // Check if this is first visit
    const hasVisited = localStorage.getItem('mindstate_visited');
    if (hasVisited) {
      setShowWelcome(false);
    }
  }, []);

  const handleWelcomeComplete = async () => {
    setShowWelcome(false);
    localStorage.setItem('mindstate_visited', 'true');
    
    // Create initial session
    if (activeProvider && !currentSession) {
      await createSession('New Therapeutic Session', framework);
    }
  };

  const hasProviders = providers.length > 0;
  const canUseApp = hasProviders && storageInitialized && !providerLoading;

  const tabs = [
    { id: 'chat' as const, label: 'Therapeutic Chat', icon: MessageSquare, disabled: !canUseApp },
    { id: 'providers' as const, label: 'AI Providers', icon: Brain, disabled: false },
    { id: 'settings' as const, label: 'Settings', icon: Settings, disabled: false },
  ];

  if (showWelcome) {
    return <WelcomeScreen onComplete={handleWelcomeComplete} />;
  }

  return (
    <div className="min-h-screen bg-deep-obsidian-950 text-deep-obsidian-100">
      {/* Skip Link for Accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Header */}
      <header className="header sticky top-0 z-40 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Brain className="w-8 h-8 text-therapeutic-400" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse-fast" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-shadow">MindState AGI</h1>
              <p className="text-xs text-deep-obsidian-400">Therapeutic Portal</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Connection Status */}
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${activeProvider ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-sm text-deep-obsidian-400">
                {activeProvider ? 'Connected' : 'No Provider'}
              </span>
            </div>
            
            {/* Framework Indicator */}
            {currentSession && (
              <div className="flex items-center gap-1">
                {framework === 'jungian' && <Zap className="w-4 h-4 text-purple-400" />}
                {framework === 'cbt' && <Shield className="w-4 h-4 text-blue-400" />}
                {framework === 'crisis' && <AlertTriangle className="w-4 h-4 text-red-400" />}
                {framework === 'integrative' && <Heart className="w-4 h-4 text-green-400" />}
                <span className="text-xs text-deep-obsidian-400 capitalize">
                  {framework}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="px-6 py-2 bg-deep-obsidian-900/50 border-b border-deep-obsidian-700/50">
        <div className="flex gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const isDisabled = tab.disabled;
            
            return (
              <button
                key={tab.id}
                onClick={() => !isDisabled && setActiveTab(tab.id)}
                disabled={isDisabled}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${isActive 
                    ? 'bg-therapeutic-600 text-white' 
                    : isDisabled
                      ? 'text-deep-obsidian-500 cursor-not-allowed'
                      : 'text-deep-obsidian-300 hover:bg-deep-obsidian-800 hover:text-deep-obsidian-100'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main id="main-content" className="flex-1 px-6 py-6">
        {/* Error Display */}
        {(providerError || chatError) && (
          <div className="mb-6 p-4 bg-red-950/50 border border-red-700/50 rounded-lg">
            <div className="flex items-center gap-2 text-red-300">
              <AlertTriangle className="w-5 h-5" />
              <span className="font-medium">Error</span>
            </div>
            <p className="mt-2 text-red-200">{providerError || chatError}</p>
          </div>
        )}

        {/* Loading State */}
        {providerLoading || chatLoading || !storageInitialized ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex items-center gap-3">
              <div className="pulse-indicator" />
              <span className="text-deep-obsidian-300">
                {providerLoading ? 'Loading providers...' : 
                 chatLoading ? 'Preparing chat...' : 
                 'Initializing storage...'}
              </span>
            </div>
          </div>
        ) : (
          <>
            {/* No Providers Warning */}
            {!hasProviders && activeTab === 'chat' && (
              <div className="mb-6 p-6 bg-yellow-950/50 border border-yellow-700/50 rounded-lg">
                <div className="flex items-center gap-2 text-yellow-300 mb-3">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-medium">Setup Required</span>
                </div>
                <p className="text-yellow-200 mb-4">
                  You need to configure at least one AI provider before starting a therapeutic session.
                </p>
                <button
                  onClick={() => setActiveTab('providers')}
                  className="btn-primary"
                >
                  Configure Providers
                </button>
              </div>
            )}

            {/* Tab Content */}
            {activeTab === 'chat' && canUseApp && (
              <div className="space-y-6">
                {/* Ad Banner */}
                <AdBanner />
                
                {/* Chat Interface */}
                <ChatInterface />
              </div>
            )}

            {activeTab === 'providers' && (
              <ProviderManager />
            )}

            {activeTab === 'settings' && (
              <SettingsPanel />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="footer px-6 py-4">
        <div className="flex items-center justify-between text-sm text-deep-obsidian-400">
          <div className="flex items-center gap-4">
            <span>© 2024 MindState AGI</span>
            <span>•</span>
            <span>Zero-Backend Architecture</span>
            <span>•</span>
            <span>Clinical Framework v1.0</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-green-400" />
            <span>Secure • Private • Encrypted</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// Welcome Screen Component
interface WelcomeScreenProps {
  onComplete: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: 'Welcome to MindState AGI',
      content: (
        <div className="text-center space-y-4">
          <Brain className="w-16 h-16 text-therapeutic-400 mx-auto" />
          <p className="text-lg text-deep-obsidian-200">
            A zero-backend AI therapeutic portal with clinical framework
          </p>
          <p className="text-sm text-deep-obsidian-400">
            Secure, private, and designed for therapeutic conversations
          </p>
        </div>
      )
    },
    {
      title: 'Privacy & Security',
      content: (
        <div className="space-y-4">
          <Shield className="w-12 h-12 text-green-400 mx-auto" />
          <div className="space-y-3 text-deep-obsidian-200">
            <p>• <strong>Zero-Backend:</strong> All processing happens in your browser</p>
            <p>• <strong>BYOK Model:</strong> Bring your own API keys</p>
            <p>• <strong>Encrypted Storage:</strong> Optional AES-256 encryption</p>
            <p>• <strong>Zero-Trace Mode:</strong> No data persistence by default</p>
          </div>
        </div>
      )
    },
    {
      title: 'Clinical Framework',
      content: (
        <div className="space-y-4">
          <Heart className="w-12 h-12 text-therapeutic-400 mx-auto" />
          <div className="space-y-3 text-deep-obsidian-200">
            <p>• <strong>Jungian Analysis:</strong> Explore unconscious patterns</p>
            <p>• <strong>CBT:</strong> Cognitive behavioral techniques</p>
            <p>• <strong>Crisis Intervention:</strong> Safety-first approach</p>
            <p>• <strong>Integrative:</strong> Holistic therapeutic approach</p>
          </div>
        </div>
      )
    },
    {
      title: 'Important Disclaimer',
      content: (
        <div className="space-y-4">
          <AlertTriangle className="w-12 h-12 text-yellow-400 mx-auto" />
          <div className="space-y-3 text-deep-obsidian-200">
            <p className="text-sm">
              MindState AGI is a supportive tool for self-reflection and therapeutic exploration. 
              It is not a replacement for professional mental health care.
            </p>
            <p className="text-sm">
              If you're experiencing a mental health crisis, please contact:
            </p>
            <div className="text-sm space-y-1">
              <p>• National Suicide Prevention Lifeline: <strong>988</strong></p>
              <p>• Crisis Text Line: <strong>Text HOME to 741741</strong></p>
              <p>• Emergency Services: <strong>911</strong></p>
            </div>
          </div>
        </div>
      )
    }
  ];

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const currentStepData = steps[currentStep];

  return (
    <div className="min-h-screen bg-deep-obsidian-950 flex items-center justify-center px-6">
      <div className="max-w-2xl w-full">
        <div className="card card-hover p-8 space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-deep-obsidian-100 mb-2">
              {currentStepData.title}
            </h2>
            <div className="flex justify-center gap-2 mb-6">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentStep ? 'bg-therapeutic-500' : 
                    index < currentStep ? 'bg-therapeutic-600' : 'bg-deep-obsidian-600'
                  }`}
                />
              ))}
            </div>
          </div>
          
          <div className="min-h-[300px] flex items-center justify-center">
            {currentStepData.content}
          </div>
          
          <div className="flex justify-between items-center pt-6 border-t border-deep-obsidian-700">
            <div className="text-sm text-deep-obsidian-400">
              Step {currentStep + 1} of {steps.length}
            </div>
            <div className="flex gap-3">
              {currentStep > 0 && (
                <button
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="btn-ghost"
                >
                  Back
                </button>
              )}
              <button
                onClick={nextStep}
                className="btn-primary"
              >
                {currentStep === steps.length - 1 ? 'Get Started' : 'Continue'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Settings Panel Component
const SettingsPanel: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-deep-obsidian-100 mb-4">Application Settings</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-deep-obsidian-200">Storage Mode</label>
              <p className="text-sm text-deep-obsidian-400">Choose how your data is stored</p>
            </div>
            <select className="input-field">
              <option value="zero-trace">Zero-Trace (Recommended)</option>
              <option value="encrypted">Encrypted Local Storage</option>
              <option value="disabled">No Storage</option>
            </select>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <label className="text-deep-obsidian-200">Auto-clear on Tab Close</label>
              <p className="text-sm text-deep-obsidian-400">Clear sensitive data when closing browser tab</p>
            </div>
            <input type="checkbox" defaultChecked className="rounded" />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <label className="text-deep-obsidian-200">Crisis Detection</label>
              <p className="text-sm text-deep-obsidian-400">Detect and flag crisis indicators</p>
            </div>
            <input type="checkbox" defaultChecked className="rounded" />
          </div>
        </div>
      </div>
      
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-deep-obsidian-100 mb-4">Security Information</h3>
        <div className="space-y-3 text-sm text-deep-obsidian-300">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-green-400" />
            <span>All communications are encrypted in transit</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-green-400" />
            <span>API keys are never stored on our servers</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-green-400" />
            <span>Content Security Policy enabled</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-green-400" />
            <span>XSS protection active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
