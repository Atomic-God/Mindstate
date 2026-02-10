import React, { useState, useRef, useEffect } from 'react';
import { Send, RotateCcw, Download, Upload, Settings, Brain, Heart, Shield, Zap, AlertTriangle, Copy, Check } from 'lucide-react';
import { useChat } from '@/hooks/useChat';
import { useProvider } from '@/hooks/useProvider';
import { ClinicalFramework } from '@/types';
import PulseAnimation from './PulseAnimation';

const ChatInterface: React.FC = () => {
  const {
    currentSession,
    messages,
    isLoading,
    isTyping,
    error,
    sendMessage,
    clearMessages,
    retryLastMessage,
    setFramework,
    framework,
    optimizeContext,
    getContextInfo,
    getMessageCount,
    getEstimatedCost,
    canSendMessage,
    exportSession,
  } = useChat();

  const { activeProvider } = useProvider();
  const [inputMessage, setInputMessage] = useState('');
  const [showFrameworkSelector, setShowFrameworkSelector] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const contextInfo = getContextInfo();
  const messageCount = getMessageCount();
  const estimatedCost = getEstimatedCost();

  const frameworks: { value: ClinicalFramework; label: string; icon: React.ComponentType<any>; description: string }[] = [
    { value: 'jungian', label: 'Jungian Analysis', icon: Zap, description: 'Explore unconscious patterns and archetypes' },
    { value: 'cbt', label: 'Cognitive Behavioral', icon: Brain, description: 'Challenge negative thoughts and behaviors' },
    { value: 'crisis', label: 'Crisis Intervention', icon: AlertTriangle, description: 'Immediate safety and stabilization' },
    { value: 'integrative', label: 'Integrative', icon: Heart, description: 'Holistic approach combining multiple modalities' },
  ];

  const activeFramework = frameworks.find(f => f.value === framework);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !canSendMessage()) return;

    const messageContent = inputMessage.trim();
    setInputMessage('');
    
    const success = await sendMessage(messageContent);
    if (!success) {
      setInputMessage(messageContent); // Restore message if failed
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  const copyMessage = async (messageId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (err) {
      console.error('Failed to copy message:', err);
    }
  };

  const handleExportSession = async () => {
    const exported = await exportSession();
    if (exported) {
      const blob = new Blob([exported], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindstate-session-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const getMessageIcon = (role: string) => {
    switch (role) {
      case 'user':
        return <div className="w-8 h-8 bg-therapeutic-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">U</div>;
      case 'assistant':
        return <Brain className="w-5 h-5 text-therapeutic-400" />;
      case 'system':
        return <Settings className="w-5 h-5 text-deep-obsidian-400" />;
      default:
        return null;
    }
  };

  const getMessageBorderColor = (role: string, metadata?: any) => {
    if (role === 'user') return 'border-therapeutic-500/30';
    if (role === 'assistant') return 'border-deep-obsidian-600/50';
    if (metadata?.urgency === 'critical') return 'border-red-500/50';
    if (metadata?.urgency === 'high') return 'border-yellow-500/50';
    return 'border-deep-obsidian-600/50';
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-deep-obsidian-700/50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {activeFramework?.icon && <activeFramework.icon className="w-5 h-5 text-therapeutic-400" />}
            <div>
              <h3 className="font-semibold text-deep-obsidian-100">
                {currentSession?.title || 'Therapeutic Session'}
              </h3>
              <div className="flex items-center gap-2 text-xs text-deep-obsidian-400">
                <span>{activeFramework?.label}</span>
                <span>•</span>
                <span>{messageCount} messages</span>
                <span>•</span>
                <span>{contextInfo.used}/{contextInfo.available} tokens</span>
                {estimatedCost.estimated > 0 && (
                  <>
                    <span>•</span>
                    <span>${estimatedCost.estimated.toFixed(3)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Framework Selector */}
          <div className="relative">
            <button
              onClick={() => setShowFrameworkSelector(!showFrameworkSelector)}
              className="btn-ghost flex items-center gap-2"
            >
              {activeFramework?.icon && <activeFramework.icon className="w-4 h-4" />}
              {activeFramework?.label}
            </button>
            
            {showFrameworkSelector && (
              <div className="absolute right-0 top-full mt-2 w-64 card p-2 z-10">
                {frameworks.map((fw) => {
                  const Icon = fw.icon;
                  return (
                    <button
                      key={fw.value}
                      onClick={() => {
                        setFramework(fw.value);
                        setShowFrameworkSelector(false);
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                        framework === fw.value
                          ? 'bg-therapeutic-600/20 border border-therapeutic-500/30'
                          : 'hover:bg-deep-obsidian-800/50'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-therapeutic-400" />
                      <div>
                        <div className="font-medium text-deep-obsidian-200">{fw.label}</div>
                        <div className="text-xs text-deep-obsidian-400">{fw.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Actions */}
          <button
            onClick={retryLastMessage}
            disabled={isLoading || messages.length === 0}
            className="btn-ghost p-2"
            title="Retry last message"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          
          <button
            onClick={clearMessages}
            disabled={isLoading || messages.length === 0}
            className="btn-ghost p-2"
            title="Clear messages"
          >
            <Settings className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleExportSession}
            disabled={!currentSession || messages.length === 0}
            className="btn-ghost p-2"
            title="Export session"
          >
            <Download className="w-4 h-4" />
          </button>
          
          {contextInfo.optimizationNeeded && (
            <button
              onClick={optimizeContext}
              className="badge badge-warning"
              title="Optimize context window"
            >
              Optimize Context
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center max-w-md">
              <div className="w-16 h-16 bg-therapeutic-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-therapeutic-400" />
              </div>
              <h3 className="text-lg font-semibold text-deep-obsidian-200 mb-2">
                Start Your Therapeutic Journey
              </h3>
              <p className="text-deep-obsidian-400 mb-4">
                I'm here to provide a safe, supportive space for exploration and growth. 
                Share what's on your mind, and we'll work together using the {activeFramework?.label.toLowerCase()} approach.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {frameworks.map((fw) => {
                  const Icon = fw.icon;
                  return (
                    <div
                      key={fw.value}
                      className="flex items-center gap-1 px-2 py-1 rounded-full bg-deep-obsidian-800/50 text-xs text-deep-obsidian-300"
                    >
                      <Icon className="w-3 h-3" />
                      {fw.label}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role !== 'user' && (
                <div className="flex-shrink-0 mt-1">
                  {getMessageIcon(message.role)}
                </div>
              )}
              
              <div
                className={`max-w-[80%] ${
                  message.role === 'user' 
                    ? 'message-user' 
                    : message.role === 'system'
                      ? 'message-system'
                      : 'message-assistant'
                } border ${getMessageBorderColor(message.role, message.metadata)}`}
              >
                <div className="prose prose-invert max-w-none">
                  <div className="whitespace-pre-wrap text-sm leading-relaxed">
                    {message.content}
                  </div>
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-2 border-t border-deep-obsidian-600/30">
                  <div className="flex items-center gap-2 text-xs text-deep-obsidian-400">
                    <span>{new Date(message.timestamp).toLocaleTimeString()}</span>
                    {message.tokens && (
                      <>
                        <span>•</span>
                        <span>{message.tokens} tokens</span>
                      </>
                    )}
                    {message.metadata?.urgency && (
                      <span className={`px-1.5 py-0.5 rounded text-xs ${
                        message.metadata.urgency === 'critical' ? 'bg-red-600/20 text-red-300' :
                        message.metadata.urgency === 'high' ? 'bg-yellow-600/20 text-yellow-300' :
                        'bg-blue-600/20 text-blue-300'
                      }`}>
                        {message.metadata.urgency}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => copyMessage(message.id, message.content)}
                      className="p-1 hover:bg-deep-obsidian-700/50 rounded text-deep-obsidian-400 hover:text-deep-obsidian-300"
                      title="Copy message"
                    >
                      {copiedMessageId === message.id ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
              
              {message.role === 'user' && (
                <div className="flex-shrink-0 mt-1">
                  {getMessageIcon(message.role)}
                </div>
              )}
            </div>
          ))
        )}
        
        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex gap-3 justify-start">
            <div className="flex-shrink-0 mt-1">
              {getMessageIcon('assistant')}
            </div>
            <div className="message-assistant border border-deep-obsidian-600/50">
              <div className="flex items-center gap-2">
                <PulseAnimation />
                <span className="text-deep-obsidian-300">Therapist is thinking...</span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-deep-obsidian-700/50 p-4">
        {error && (
          <div className="mb-4 p-3 bg-red-950/50 border border-red-700/50 rounded-lg">
            <div className="flex items-center gap-2 text-red-300">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-medium">Error</span>
            </div>
            <p className="text-red-200 text-sm mt-1">{error}</p>
          </div>
        )}
        
        <form onSubmit={handleSendMessage} className="flex gap-3">
          <div className="flex-1">
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={
                activeProvider
                  ? `Share what's on your mind... (${activeProvider.name})`
                  : 'Configure a provider to start chatting...'
              }
              disabled={!canSendMessage()}
              className="textarea-field w-full resize-none"
              rows={1}
              style={{
                minHeight: '44px',
                maxHeight: '120px',
                height: Math.min(Math.max(inputMessage.split('\n').length * 20, 44), 120),
              }}
            />
          </div>
          
          <button
            type="submit"
            disabled={!inputMessage.trim() || !canSendMessage()}
            className="btn-primary px-6 py-3 flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
        
        <div className="flex items-center justify-between mt-2 text-xs text-deep-obsidian-400">
          <div className="flex items-center gap-4">
            {activeProvider && (
              <>
                <span>Provider: {activeProvider.name}</span>
                <span>Model: {activeProvider.model}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {contextInfo.optimizationNeeded && (
              <span className="text-yellow-400">Context optimization recommended</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
