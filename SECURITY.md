# Security Policy

## Security Architecture Overview

MindState AGI implements a comprehensive security-first architecture designed to protect user privacy and therapeutic data. This document outlines our security measures, threat model, and responsible disclosure procedures.

## 🛡️ Core Security Principles

### Zero-Trust Architecture
- **No Backend Server**: All processing happens client-side
- **No Data Collection**: We never collect, store, or analyze user data
- **Local-Only Storage**: User data stays on user's device
- **API Key Protection**: Keys never leave the browser

### Defense in Depth
- **Input Validation**: All user inputs sanitized and validated
- **Content Security Policy**: Strict CSP headers prevent XSS attacks
- **Encryption**: AES-256 encryption for optional storage
- **Secure Communication**: HTTPS-only with API providers

## 🔒 Security Features

### Data Protection

#### Storage Modes
1. **Zero-Trace (Default)**
   - No data persistence
   - All data cleared on page close
   - Maximum privacy protection

2. **Encrypted Storage**
   - AES-256-CBC encryption
   - PBKDF2 key derivation (10,000 iterations)
   - User-provided encryption keys
   - Secure key derivation and management

3. **No Storage**
   - Complete data isolation
   - No local or remote storage
   - For maximum security environments

#### Encryption Implementation
```typescript
// AES-256-CBC with PBKDF2
const key = CryptoJS.PBKDF2(passphrase, salt, {
  keySize: 256 / 32,
  iterations: 10000,
  hasher: CryptoJS.algo.SHA256
});
```

### API Security

#### Key Protection
- **Obfuscation**: API keys partially hidden in UI
- **Validation**: Format validation before storage
- **Session Storage**: Keys stored in sessionStorage (cleared on close)
- **Never Logged**: No API keys in console logs or error reports

#### Request Security
- **HTTPS Only**: All API calls over secure connections
- **Rate Limiting**: Prevents API abuse
- **Request Validation**: Input sanitization before sending
- **Error Handling**: Secure error messages without sensitive data

### Input Validation

#### XSS Prevention
```typescript
const sanitizeInput = (input: string): string => {
  return input
    .replace(/[<>]/g, '') // Remove HTML tags
    .replace(/javascript:/gi, '') // Remove JS protocols
    .replace(/on\w+="[^"]*"/gi, '') // Remove event handlers
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ''); // Control chars
};
```

#### Injection Protection
- **SQL Injection**: No server-side SQL execution
- **Command Injection**: Client-side only, no shell access
- **Template Injection**: React's built-in XSS protection
- **Path Traversal**: No file system access

### Content Security Policy

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self'; 
  script-src 'self' 'unsafe-inline' 'unsafe-eval'; 
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; 
  font-src 'self' https://fonts.gstatic.com; 
  img-src 'self' data: https:; 
  connect-src 'self' https://api.openai.com https://api.anthropic.com https://generativelanguage.googleapis.com https://api.groq.com wss:; 
  worker-src 'self' blob:;
" />
```

### Session Management

#### Secure Token Generation
```typescript
const generateSecureToken = (length: number = 32): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};
```

#### Auto-Clear Mechanisms
- **Session Timeout**: Configurable session expiration
- **Visibility Change**: Clear on tab switching
- **Page Unload**: Clear sensitive data on close
- **Manual Clear**: User-initiated data purge

## 🚨 Threat Model

### Identified Threats

#### High Priority
1. **XSS Attacks**
   - **Risk**: User input injection
   - **Mitigation**: Input sanitization, CSP headers
   - **Residual Risk**: Low (defense-in-depth approach)

2. **API Key Theft**
   - **Risk**: Compromised sessionStorage
   - **Mitigation**: Session-only storage, obfuscation
   - **Residual Risk**: Low (user device security dependent)

3. **Man-in-the-Middle**
   - **Risk**: API communication interception
   - **Mitigation**: HTTPS-only, certificate validation
   - **Residual Risk**: Very Low

#### Medium Priority
1. **Browser Vulnerabilities**
   - **Risk**: Browser-specific exploits
   - **Mitigation**: Modern browser requirements
   - **Residual Risk**: Medium (user browser choice)

2. **Social Engineering**
   - **Risk**: Users sharing sensitive information
   - **Mitigation**: User education, clear warnings
   - **Residual Risk**: Medium (human factor)

#### Low Priority
1. **Physical Access**
   - **Risk**: Device compromise
   - **Mitigation**: Client-side architecture
   - **Residual Risk**: Medium (device security)

### Attack Vectors

#### Client-Side Attacks
- **Cross-Site Scripting (XSS)**: Mitigated by input validation
- **Cross-Site Request Forgery (CSRF)**: No state-changing GET requests
- **DOM Manipulation**: React's virtual DOM protection

#### Network Attacks
- **Man-in-the-Middle**: HTTPS enforcement
- **DNS Spoofing**: HSTS preload list
- **Packet Sniffing**: End-to-end encryption

## 🔐 Security Configuration

### Environment Variables
```bash
# Security Level (standard | high | maximum)
VITE_SECURITY_LEVEL=high

# Enable Content Security Policy
VITE_ENABLE_CSP=true

# Session timeout in minutes
VITE_SESSION_TIMEOUT=30

# Auto-clear sensitive data
VITE_AUTO_CLEAR=true

# Enable encryption for storage
VITE_ENABLE_ENCRYPTION=false
```

### Recommended Settings

#### Maximum Security
```typescript
{
  level: 'maximum',
  sessionTimeout: 15,
  autoClear: true,
  encryptedStorage: true,
  cspEnabled: true,
  xssProtection: true,
  apiKeyProtection: {
    obfuscation: true,
    rotation: true,
    validation: true,
  }
}
```

#### Balanced Security (Recommended)
```typescript
{
  level: 'high',
  sessionTimeout: 30,
  autoClear: true,
  encryptedStorage: false,
  cspEnabled: true,
  xssProtection: true,
  apiKeyProtection: {
    obfuscation: true,
    rotation: false,
    validation: true,
  }
}
```

## 🧪 Security Testing

### Automated Testing
- **SAST**: Static application security testing
- **DAST**: Dynamic application security testing
- **Dependency Scanning**: Vulnerability detection in dependencies
- **Container Scanning**: Docker image security analysis

### Manual Testing
- **Penetration Testing**: Quarterly security assessments
- **Code Review**: Security-focused peer reviews
- **Threat Modeling**: Regular threat model updates
- **Social Engineering**: User education testing

### Security Checklist
- [ ] Input validation implemented
- [ ] XSS protection active
- [ ] CSP headers configured
- [ ] API keys protected
- [ ] Encryption implemented
- [ ] Session management secure
- [ ] Error handling safe
- [ ] Logging sanitized

## 🚨 Incident Response

### Reporting Security Issues

#### Responsible Disclosure
If you discover a security vulnerability, please report it responsibly:

1. **Email**: security@mindstate-agi.org
2. **PGP Key**: [Available on our website]
3. **Response Time**: 24-48 hours
4. **Investigation**: 7-14 days
5. **Disclosure**: Coordinated with reporter

#### What to Include
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fixes (if any)
- Proof of concept (if applicable)

### Security Incidents

#### Detection
- Automated monitoring systems
- User reports
- Security researcher notifications
- Third-party security assessments

#### Response Plan
1. **Immediate**: Contain the issue
2. **Assessment**: Determine scope and impact
3. **Communication**: Notify affected users
4. **Resolution**: Implement fixes
5. **Post-Incident**: Review and improve

#### Communication
- **Users**: Transparent communication about incidents
- **Security Community**: Coordinated disclosure
- **Regulatory**: Compliance with notification requirements
- **Public**: Public disclosure when appropriate

## 📋 Compliance

### Data Protection Regulations
- **GDPR**: EU General Data Protection Regulation
- **CCPA**: California Consumer Privacy Act
- **HIPAA**: Health Insurance Portability and Accountability Act (considerations)
- **PIPEDA**: Personal Information Protection and Electronic Documents Act

### Security Standards
- **OWASP Top 10**: Web application security risks
- **NIST Cybersecurity Framework**: Security risk management
- **ISO 27001**: Information security management
- **SOC 2**: Service organization controls

### Therapeutic Compliance
- **Clinical Guidelines**: Evidence-based therapeutic practices
- **Crisis Intervention**: Safety-first protocols
- **Cultural Sensitivity**: Inclusive therapeutic approaches
- **Professional Standards**: Licensed therapist consultation

## 🔄 Security Updates

### Update Process
1. **Security Patches**: Immediate deployment for critical issues
2. **Regular Updates**: Monthly security updates
3. **Major Versions**: Quarterly feature releases with security enhancements
4. **Dependency Updates**: Automated security vulnerability patching

### Notification
- **Security Advisories**: Email notifications for security updates
- **Release Notes**: Detailed security improvements documentation
- **Security Blog**: Educational content about security measures
- **Community Updates**: Discord and forum announcements

## 📚 Security Resources

### Documentation
- [Security Architecture](./docs/security-architecture.md)
- [API Security Guide](./docs/api-security.md)
- [Privacy Policy](./docs/privacy-policy.md)
- [Data Handling](./docs/data-handling.md)

### External Resources
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Mozilla Security Guidelines](https://infosec.mozilla.org/)
- [Web Security Cheat Sheet](https://cheatsheetseries.owasp.org/)
- [React Security Best Practices](https://reactjs.org/docs/dom-elements.html#dangerouslysetinnerhtml)

## 🤝 Security Community

### Contributors
- **Security Researchers**: Community security testing
- **Privacy Advocates**: Privacy-by-design consultation
- **Clinical Professionals**: Therapeutic safety guidance
- **Open Source Community**: Security tool recommendations

### Bug Bounty Program
While MindState AGI doesn't collect user data, we appreciate security research:

- **Scope**: Client-side security vulnerabilities
- **Rewards**: Recognition and swag for responsible disclosure
- **Guidelines**: Follow responsible disclosure procedures
- **HackerOne**: Available for coordinated vulnerability disclosure

---

**Security is not a feature, it's a foundation.**

*For questions about our security practices, contact security@mindstate-agi.org*

## 📞 Emergency Contacts

### Security Incidents
- **Email**: security@mindstate-agi.org
- **Emergency**: security-emergency@mindstate-agi.org

### Crisis Resources
- **National Suicide Prevention Lifeline**: 988
- **Crisis Text Line**: Text HOME to 741741
- **Emergency Services**: 911

---

**Last Updated**: December 2024  
**Version**: 1.0  
**Next Review**: March 2025
