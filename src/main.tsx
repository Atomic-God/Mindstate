import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'

// Initialize security measures
const initializeSecurity = () => {
  // Remove any existing global error handlers that might expose sensitive information
  const originalConsoleError = console.error;
  console.error = (...args) => {
    // Filter out sensitive error information
    const filteredArgs = args.map(arg => {
      if (typeof arg === 'string' && (
        arg.includes('API key') ||
        arg.includes('token') ||
        arg.includes('password') ||
        arg.includes('secret')
      )) {
        return '[Filtered for security]';
      }
      return arg;
    });
    originalConsoleError(...filteredArgs);
  };

  // Clear any sensitive data on page visibility change
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Auto-clear sensitive data when tab becomes hidden
      sessionStorage.removeItem('temp_sensitive_data');
    }
  });

  // Prevent right-click context menu in production for security
  if (import.meta.env.PROD) {
    document.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }
};

// Initialize performance monitoring
const initializePerformance = () => {
  // Report performance metrics (without sensitive data)
  if ('performance' in window) {
    window.addEventListener('load', () => {
      setTimeout(() => {
        const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        if (perfData) {
          console.log('Page load performance:', {
            loadTime: perfData.loadEventEnd - perfData.loadEventStart,
            domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
            timeToFirstByte: perfData.responseStart - perfData.requestStart,
          });
        }
      }, 0);
    });
  }
};

// Initialize accessibility features
const initializeAccessibility = () => {
  // Add skip navigation link
  const skipLink = document.createElement('a');
  skipLink.href = '#main-content';
  skipLink.className = 'sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 bg-therapeutic-600 text-white px-4 py-2 rounded-br-lg z-50';
  skipLink.textContent = 'Skip to main content';
  document.body.insertBefore(skipLink, document.body.firstChild);

  // Add ARIA landmarks
  const main = document.querySelector('main');
  if (main) {
    main.setAttribute('role', 'main');
    main.setAttribute('aria-label', 'Main content area');
  }

  // Announce page changes for screen readers
  let lastTitle = document.title;
  const titleObserver = new MutationObserver(() => {
    if (document.title !== lastTitle) {
      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', 'polite');
      announcement.setAttribute('aria-atomic', 'true');
      announcement.className = 'sr-only';
      announcement.textContent = `Page changed to ${document.title}`;
      document.body.appendChild(announcement);
      
      setTimeout(() => document.body.removeChild(announcement), 1000);
      lastTitle = document.title;
    }
  });

  titleObserver.observe(document.head, { 
    childList: true, 
    subtree: true,
    characterData: true
  });
};

// Initialize error boundary
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Application error caught by boundary:', error, errorInfo);
    
    // In production, you might want to send this to a logging service
    // but ensure no sensitive data is included
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-deep-obsidian-950 text-deep-obsidian-100 flex items-center justify-center p-6">
          <div className="max-w-md text-center">
            <div className="mb-6">
              <div className="w-16 h-16 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h1 className="text-xl font-semibold mb-2">Something went wrong</h1>
              <p className="text-deep-obsidian-400 mb-6">
                We're sorry, but something unexpected happened. Please refresh the page to try again.
              </p>
            </div>
            
            <div className="space-y-3">
              <button
                onClick={() => window.location.reload()}
                className="w-full btn-primary"
              >
                Refresh Page
              </button>
              
              <details className="text-left">
                <summary className="cursor-pointer text-deep-obsidian-400 hover:text-deep-obsidian-300">
                  Technical Details
                </summary>
                <div className="mt-2 p-3 bg-deep-obsidian-900 rounded text-xs font-mono text-deep-obsidian-300 overflow-auto">
                  {this.state.error?.message || 'Unknown error'}
                </div>
              </details>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Initialize application
const initializeApp = () => {
  // Run initializations
  initializeSecurity();
  initializePerformance();
  initializeAccessibility();

  // Check for required browser features
  const requiredFeatures = [
    { name: 'fetch', check: () => typeof fetch !== 'undefined' },
    { name: 'localStorage', check: () => typeof localStorage !== 'undefined' },
    { name: 'sessionStorage', check: () => typeof sessionStorage !== 'undefined' },
    { name: 'crypto', check: () => typeof crypto !== 'undefined' },
  ];

  const missingFeatures = requiredFeatures.filter(feature => !feature.check());
  
  if (missingFeatures.length > 0) {
    console.error('Missing required browser features:', missingFeatures.map(f => f.name));
    
    // Show user-friendly error
    document.getElementById('root')!.innerHTML = `
      <div style="
        min-height: 100vh;
        background-color: #020617;
        color: #f1f5f9;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        font-family: system-ui, -apple-system, sans-serif;
      ">
        <div style="max-width: 500px; text-align: center;">
          <h1 style="margin-bottom: 1rem;">Browser Not Supported</h1>
          <p style="margin-bottom: 1.5rem; color: #94a3b8;">
            Your browser is missing required features for MindState AGI to function properly.
            Please update to a modern browser like Chrome, Firefox, Safari, or Edge.
          </p>
          <p style="font-size: 0.875rem; color: #64748b;">
            Missing features: ${missingFeatures.map(f => f.name).join(', ')}
          </p>
        </div>
      </div>
    `;
    return;
  }

  // Create React root and render app
  const root = ReactDOM.createRoot(document.getElementById('root')!);
  
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
};

// Service Worker Registration (for offline functionality)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered: ', registration);
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
