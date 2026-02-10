# MindState AGI - Therapeutic Portal

A zero-backend, client-side AI therapeutic portal with BYOK (Bring Your Own Key) model, clinical framework, encrypted storage, and high-security architecture.

## 🌟 Features

### Core Architecture
- **Zero-Backend**: All processing happens in the browser - no server infrastructure required
- **BYOK Model**: Users provide their own API keys for AI providers
- **Static Distribution**: Optimized for CDN deployment and massive scale
- **Privacy-First**: No data collection, zero-trace mode by default

### AI Provider Support
- **OpenAI**: GPT-4, GPT-3.5-turbo
- **Anthropic**: Claude-2, Claude-instant
- **Google**: Gemini Pro, Gemini Pro Vision
- **Groq**: Mixtral, Llama models
- **Custom Endpoints**: Support for any OpenAI-compatible API

### Clinical Frameworks
- **Jungian Analysis**: Explore unconscious patterns and archetypes
- **Cognitive Behavioral Therapy (CBT)**: Challenge negative thoughts and behaviors
- **Crisis Intervention**: Safety-first approach with resource connection
- **Integrative Approach**: Holistic combination of multiple modalities

### Security & Privacy
- **AES-256 Encryption**: Optional encrypted local storage
- **Content Security Policy**: Comprehensive CSP headers
- **XSS Protection**: Input sanitization and validation
- **Session Management**: Auto-clear sensitive data
- **API Key Protection**: Never stored server-side

### User Experience
- **Deep Obsidian Theme**: Minimalist dark UI with therapeutic colors
- **Remotion Animations**: Smooth pulse animations and transitions
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Accessibility**: Screen reader support, keyboard navigation
- **Ad Integration**: Privacy-respecting, therapeutic-friendly monetization

## 🚀 Quick Start

### Prerequisites
- Node.js 18.0.0 or higher
- Modern browser (Chrome, Firefox, Safari, Edge)
- API keys from supported AI providers

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/your-org/mindstate-agi.git
cd mindstate-agi
```

2. **Install dependencies**
```bash
npm install
# or
yarn install
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your preferences
```

4. **Start development server**
```bash
npm run dev
# or
yarn dev
```

5. **Build for production**
```bash
npm run build
# or
yarn build
```

## 🔧 Configuration

### AI Provider Setup

1. **OpenAI**
   - Get API key from [OpenAI Platform](https://platform.openai.com/api-keys)
   - Supported models: `gpt-4`, `gpt-3.5-turbo`

2. **Anthropic**
   - Get API key from [Anthropic Console](https://console.anthropic.com/)
   - Supported models: `claude-2`, `claude-instant`

3. **Google**
   - Get API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Supported models: `gemini-pro`, `gemini-pro-vision`

4. **Groq**
   - Get API key from [Groq Console](https://console.groq.com/keys)
   - Supported models: `mixtral-8x7b-32768`, `llama2-70b-4096`

### Security Settings

#### Storage Modes
- **Zero-Trace** (Recommended): No data persistence
- **Encrypted**: AES-256 encrypted local storage
- **Disabled**: No storage at all

#### Privacy Configuration
```typescript
const securityConfig = {
  level: 'high', // standard | high | maximum
  sessionTimeout: 30, // minutes
  autoClear: true,
  encryptedStorage: false,
  secureHeaders: true,
  xssProtection: true,
  cspEnabled: true,
  apiKeyProtection: {
    obfuscation: true,
    rotation: false,
    validation: true,
  },
};
```

## 🏥 Clinical Usage

### Therapeutic Frameworks

#### Jungian Analysis
- **Focus**: Unconscious patterns, archetypes, individuation
- **Techniques**: Dream analysis, active imagination, symbol exploration
- **Best for**: Personal growth, self-understanding, spiritual development

#### Cognitive Behavioral Therapy (CBT)
- **Focus**: Thought-behavior connections, cognitive restructuring
- **Techniques**: Thought records, behavioral activation, exposure therapy
- **Best for**: Anxiety, depression, negative thought patterns

#### Crisis Intervention
- **Focus**: Immediate safety, stabilization, resource connection
- **Techniques**: Risk assessment, safety planning, grounding techniques
- **Best for**: Acute distress, suicidal ideation, panic episodes

#### Integrative Approach
- **Focus**: Holistic wellness, multiple modality integration
- **Techniques**: Mindfulness, acceptance, values-based action
- **Best for**: General wellness, relationship issues, life transitions

### Crisis Resources
The application automatically detects crisis indicators and provides:
- National Suicide Prevention Lifeline: 988
- Crisis Text Line: Text HOME to 741741
- Emergency Services: 911

## 🛡️ Security Architecture

### Data Protection
- **Encryption**: AES-256-CBC with PBKDF2 key derivation
- **Key Management**: User-provided encryption keys
- **Data Lifecycle**: Automatic cleanup and secure deletion
- **Transport Security**: HTTPS-only communication

### Input Validation
- **XSS Prevention**: Content sanitization and CSP headers
- **Injection Protection**: SQL and command injection prevention
- **API Security**: Rate limiting and request validation
- **Session Security**: Secure token generation and management

### Privacy Compliance
- **GDPR Ready**: Data minimization and user control
- **HIPAA Considerations**: Healthcare data protection principles
- **No Tracking**: Zero analytics or user tracking
- **Local Processing**: All AI processing client-side

## 📱 Deployment

### Static Hosting
```bash
npm run build
# Deploy 'dist' folder to any static host
```

### CDN Deployment
Optimized for:
- **CloudFlare**: Edge caching and security
- **Netlify**: Static site hosting with forms
- **Vercel**: Next.js optimized deployment
- **AWS S3 + CloudFront**: Scalable static hosting

### Docker Deployment
```dockerfile
FROM nginx:alpine
COPY dist/ /usr/share/nginx/html/
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Environment Variables
```bash
VITE_SECURITY_LEVEL=high
VITE_ENABLE_ADS=true
VITE_DEFAULT_STORAGE_MODE=zero-trace
VITE_ENABLE_CRISIS_DETECTION=true
```

## 🧪 Testing

### Manual Testing
- **Provider Connections**: Test all AI provider integrations
- **Security Testing**: XSS attempts, CSP validation, session management
- **Storage Testing**: Zero-trace verification, encryption validation
- **Crisis Detection**: Crisis indicator testing
- **Cross-browser**: Chrome, Firefox, Safari, Edge compatibility

### Automated Testing
```bash
npm run test        # Unit tests
npm run test:e2e    # End-to-end tests
npm run test:security  # Security audit
```

### Performance Testing
```bash
npm run lighthouse  # Lighthouse audit
npm run bundle      # Bundle size analysis
npm run performance # Load testing
```

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Follow security guidelines and clinical accuracy standards
4. Write tests for new functionality
5. Submit pull request with detailed description

### Code Standards
- **TypeScript**: Strict type checking enabled
- **ESLint**: Airbnb configuration with therapeutic-specific rules
- **Prettier**: Consistent code formatting
- **Security**: OWASP guidelines for therapeutic applications
- **Accessibility**: WCAG 2.1 AA compliance

### Clinical Advisory
- All therapeutic features should be reviewed by licensed mental health professionals
- Crisis intervention protocols must be validated
- Cultural sensitivity and inclusivity guidelines must be followed
- Evidence-based practice principles maintained

## 📚 Documentation

### API Documentation
- [Provider Integration Guide](./docs/providers.md)
- [Clinical Framework Reference](./docs/frameworks.md)
- [Security Implementation](./docs/security.md)
- [Deployment Guide](./docs/deployment.md)

### User Guides
- [Getting Started Guide](./docs/user-guide.md)
- [Privacy & Security Overview](./docs/privacy.md)
- [Therapeutic Best Practices](./docs/therapeutics.md)
- [Troubleshooting Guide](./docs/troubleshooting.md)

## ⚖️ Legal & Ethical

### Disclaimer
MindState AGI is a supportive tool for self-reflection and therapeutic exploration. It is not a replacement for professional mental health care, medical advice, or diagnosis.

### Data Policy
- **No Data Collection**: We don't collect, store, or analyze user data
- **Local Processing**: All AI processing happens in your browser
- **User Control**: You control your data and API keys
- **Open Source**: Transparent code for security auditing

### Ethical AI Use
- **Clinical Supervision**: Recommended for therapeutic use
- **Crisis Resources**: Always provide professional help information
- **Cultural Sensitivity**: Respect diverse backgrounds and beliefs
- **Bias Mitigation**: Regular testing for therapeutic bias

## 🆘 Support

### Crisis Resources
- **Emergency**: Call 911
- **Suicide Prevention**: 988 (National Lifeline)
- **Crisis Text**: Text HOME to 741741
- **International**: [Find help worldwide](https://www.iasp.info/resources/Crisis_Centres/)

### Technical Support
- **Documentation**: Check the docs folder
- **Issues**: GitHub issue tracker
- **Discussions**: Community forum
- **Security**: security@mindstate-agi.org

### Community
- **Discord**: [Join our community](https://discord.gg/mindstate-agi)
- **Matrix**: [#mindstate-agi:matrix.org](https://matrix.to/#/#mindstate-agi:matrix.org)
- **Reddit**: r/MindStateAGI
- **Twitter**: @MindStateAGI

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

### Open Source Dependencies
- React & React DOM - MIT License
- TypeScript - Apache License 2.0
- Vite - MIT License
- Tailwind CSS - MIT License
- Lucide Icons - ISC License

## 🙏 Acknowledgments

- **Mental Health Professionals** who provided clinical guidance
- **Open Source Community** for the incredible tools and libraries
- **Therapeutic AI Researchers** advancing the field ethically
- **Privacy Advocates** for zero-trust architecture principles
- **Security Researchers** helping build a safer platform

## 🚀 Roadmap

### Version 1.1
- [ ] Mobile app (React Native)
- [ ] Offline-first PWA
- [ ] Voice input/output
- [ ] Advanced analytics (opt-in)

### Version 1.2
- [ ] Multi-language support
- [ ] Advanced therapeutic tools
- [ ] Integration with health apps
- [ ] Enhanced crisis detection

### Version 2.0
- [ ] Federated learning
- [ ] Advanced AI models
- [ ] Professional dashboard
- [ ] Research collaboration tools

---

**Made with ❤️ for mental health and privacy**

*MindState AGI - Where Technology Meets Healing*
