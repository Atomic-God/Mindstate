import React, { useState } from 'react';
import { Plus, Settings, Trash2, TestTube, CheckCircle, XCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useProvider } from '@/hooks/useProvider';
import { AIProviderConfig } from '@/types';

const ProviderManager: React.FC = () => {
  const {
    providers,
    activeProvider,
    addProvider,
    removeProvider,
    setActiveProvider,
    testConnection,
    updateProvider,
    validateApiKey,
    isLoading,
    error,
  } = useProvider();

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProvider, setEditingProvider] = useState<AIProviderConfig | null>(null);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [apiKeyVisible, setApiKeyVisible] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-deep-obsidian-100">AI Providers</h2>
          <p className="text-deep-obsidian-400">
            Configure your AI providers for therapeutic conversations
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn-primary flex items-center gap-2"
          disabled={isLoading}
        >
          <Plus className="w-4 h-4" />
          Add Provider
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-950/50 border border-red-700/50 rounded-lg">
          <div className="flex items-center gap-2 text-red-300">
            <AlertCircle className="w-5 h-5" />
            <span className="font-medium">Error</span>
          </div>
          <p className="mt-2 text-red-200">{error}</p>
        </div>
      )}

      {/* Provider List */}
      <div className="grid gap-4">
        {providers.length === 0 ? (
          <div className="card p-8 text-center">
            <Settings className="w-12 h-12 text-deep-obsidian-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-deep-obsidian-300 mb-2">
              No Providers Configured
            </h3>
            <p className="text-deep-obsidian-400 mb-4">
              Add your first AI provider to start therapeutic conversations
            </p>
            <button
              onClick={() => setShowAddForm(true)}
              className="btn-primary"
            >
              Add Your First Provider
            </button>
          </div>
        ) : (
          providers.map((provider) => (
            <ProviderCard
              key={provider.id}
              provider={provider}
              isActive={activeProvider?.id === provider.id}
              isTesting={testingProvider === provider.id}
              isApiKeyVisible={apiKeyVisible[provider.id] || false}
              onSetActive={() => setActiveProvider(provider.id)}
              onEdit={() => setEditingProvider(provider)}
              onRemove={() => removeProvider(provider.id)}
              onTest={() => {
                setTestingProvider(provider.id);
                testConnection(provider.id).finally(() => setTestingProvider(null));
              }}
              onToggleApiKeyVisibility={() =>
                setApiKeyVisible(prev => ({
                  ...prev,
                  [provider.id]: !prev[provider.id]
                }))
              }
              onUpdate={(updates) => updateProvider(provider.id, updates)}
            />
          ))
        )}
      </div>

      {/* Add Provider Form */}
      {showAddForm && (
        <ProviderForm
          onClose={() => setShowAddForm(false)}
          onSubmit={async (config) => {
            const success = await addProvider(config);
            if (success) {
              setShowAddForm(false);
            }
          }}
        />
      )}

      {/* Edit Provider Form */}
      {editingProvider && (
        <ProviderForm
          provider={editingProvider}
          onClose={() => setEditingProvider(null)}
          onSubmit={async (config) => {
            updateProvider(editingProvider.id, config);
            setEditingProvider(null);
          }}
        />
      )}
    </div>
  );
};

interface ProviderCardProps {
  provider: AIProviderConfig;
  isActive: boolean;
  isTesting: boolean;
  isApiKeyVisible: boolean;
  onSetActive: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onTest: () => void;
  onToggleApiKeyVisibility: () => void;
  onUpdate: (updates: Partial<AIProviderConfig>) => void;
}

const ProviderCard: React.FC<ProviderCardProps> = ({
  provider,
  isActive,
  isTesting,
  isApiKeyVisible,
  onSetActive,
  onEdit,
  onRemove,
  onTest,
  onToggleApiKeyVisibility,
  onUpdate,
}) => {
  const getStatusIcon = () => {
    if (isTesting) {
      return <div className="w-4 h-4 border-2 border-therapeutic-400 border-t-transparent rounded-full animate-spin" />;
    }
    
    if (provider.connectionTest?.status === 'success') {
      return <CheckCircle className="w-4 h-4 text-green-400" />;
    }
    
    if (provider.connectionTest?.status === 'failed') {
      return <XCircle className="w-4 h-4 text-red-400" />;
    }
    
    return <AlertCircle className="w-4 h-4 text-yellow-400" />;
  };

  const getStatusText = () => {
    if (isTesting) return 'Testing...';
    if (provider.connectionTest?.status === 'success') return 'Connected';
    if (provider.connectionTest?.status === 'failed') return 'Connection Failed';
    return 'Not Tested';
  };

  const getStatusColor = () => {
    if (isTesting) return 'text-therapeutic-400';
    if (provider.connectionTest?.status === 'success') return 'text-green-400';
    if (provider.connectionTest?.status === 'failed') return 'text-red-400';
    return 'text-yellow-400';
  };

  return (
    <div className={`card p-6 transition-all duration-200 ${isActive ? 'ring-2 ring-therapeutic-500/50' : ''}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold text-deep-obsidian-100">{provider.name}</h3>
            <div className={`flex items-center gap-1 ${getStatusColor()}`}>
              {getStatusIcon()}
              <span className="text-sm">{getStatusText()}</span>
            </div>
            {isActive && (
              <span className="badge badge-primary">Active</span>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-sm text-deep-obsidian-400 mb-4">
            <div>
              <span className="font-medium">Type:</span> {provider.type.toUpperCase()}
            </div>
            <div>
              <span className="font-medium">Model:</span> {provider.model}
            </div>
            <div>
              <span className="font-medium">Max Tokens:</span> {provider.maxTokens.toLocaleString()}
            </div>
            <div>
              <span className="font-medium">Temperature:</span> {provider.temperature}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="text-sm text-deep-obsidian-400">API Key:</span>
              <code className="text-xs font-mono text-deep-obsidian-300 bg-deep-obsidian-800 px-2 py-1 rounded">
                {isApiKeyVisible ? provider.apiKey : '•'.repeat(provider.apiKey.length)}
              </code>
            </div>
            <button
              onClick={onToggleApiKeyVisibility}
              className="p-1 hover:bg-deep-obsidian-700 rounded"
            >
              {isApiKeyVisible ? (
                <EyeOff className="w-3 h-3 text-deep-obsidian-400" />
              ) : (
                <Eye className="w-3 h-3 text-deep-obsidian-400" />
              )}
            </button>
          </div>

          {provider.connectionTest?.message && (
            <p className={`text-xs mt-2 ${getStatusColor()}`}>
              {provider.connectionTest.message}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onSetActive}
            disabled={isActive}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              isActive
                ? 'bg-therapeutic-600 text-white'
                : 'bg-deep-obsidian-700 text-deep-obsidian-300 hover:bg-deep-obsidian-600'
            }`}
          >
            {isActive ? 'Active' : 'Set Active'}
          </button>
          
          <button
            onClick={onTest}
            disabled={isTesting}
            className="btn-ghost p-2"
            title="Test Connection"
          >
            <TestTube className="w-4 h-4" />
          </button>
          
          <button
            onClick={onEdit}
            className="btn-ghost p-2"
            title="Edit Provider"
          >
            <Settings className="w-4 h-4" />
          </button>
          
          <button
            onClick={onRemove}
            className="text-red-400 hover:text-red-300 p-2"
            title="Remove Provider"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

interface ProviderFormProps {
  provider?: AIProviderConfig;
  onClose: () => void;
  onSubmit: (config: Omit<AIProviderConfig, 'id' | 'lastUsed' | 'connectionTest'>) => Promise<void>;
}

const ProviderForm: React.FC<ProviderFormProps> = ({ provider, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: provider?.name || '',
    type: provider?.type || 'openai' as const,
    apiKey: provider?.apiKey || '',
    baseUrl: provider?.baseUrl || '',
    model: provider?.model || 'gpt-4',
    maxTokens: provider?.maxTokens || 4000,
    temperature: provider?.temperature || 0.7,
    isActive: provider?.isActive || false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const providerTypes = [
    { value: 'openai', label: 'OpenAI', models: ['gpt-4', 'gpt-3.5-turbo'] },
    { value: 'anthropic', label: 'Anthropic', models: ['claude-2', 'claude-instant'] },
    { value: 'google', label: 'Google', models: ['gemini-pro', 'gemini-pro-vision'] },
    { value: 'groq', label: 'Groq', models: ['mixtral-8x7b-32768', 'llama2-70b-4096'] },
    { value: 'custom', label: 'Custom', models: ['custom-model'] },
  ];

  const selectedProvider = providerTypes.find(p => p.value === formData.type);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Provider name is required';
    }

    if (!formData.apiKey.trim()) {
      newErrors.apiKey = 'API key is required';
    } else {
      // Validate API key format based on provider type
      const { isValid, error } = validateApiKey(formData.type, formData.apiKey);
      if (!isValid) {
        newErrors.apiKey = error || 'Invalid API key format';
      }
    }

    if (!formData.model.trim()) {
      newErrors.model = 'Model is required';
    }

    if (formData.type === 'custom' && !formData.baseUrl.trim()) {
      newErrors.baseUrl = 'Base URL is required for custom providers';
    }

    if (formData.maxTokens < 1 || formData.maxTokens > 32000) {
      newErrors.maxTokens = 'Max tokens must be between 1 and 32,000';
    }

    if (formData.temperature < 0 || formData.temperature > 2) {
      newErrors.temperature = 'Temperature must be between 0 and 2';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Failed to save provider:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-deep-obsidian-900 border border-deep-obsidian-700 rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold text-deep-obsidian-100 mb-4">
          {provider ? 'Edit Provider' : 'Add AI Provider'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-deep-obsidian-300 mb-2">
              Provider Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className={`input-field w-full ${errors.name ? 'border-red-500' : ''}`}
              placeholder="My OpenAI Provider"
            />
            {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-deep-obsidian-300 mb-2">
              Provider Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => {
                const newType = e.target.value as any;
                const provider = providerTypes.find(p => p.value === newType);
                handleInputChange('type', newType);
                handleInputChange('model', provider?.models[0] || '');
              }}
              className="input-field w-full"
            >
              {providerTypes.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-deep-obsidian-300 mb-2">
              API Key
            </label>
            <input
              type="password"
              value={formData.apiKey}
              onChange={(e) => handleInputChange('apiKey', e.target.value)}
              className={`input-field w-full ${errors.apiKey ? 'border-red-500' : ''}`}
              placeholder="sk-..."
            />
            {errors.apiKey && <p className="text-red-400 text-sm mt-1">{errors.apiKey}</p>}
            <p className="text-xs text-deep-obsidian-500 mt-1">
              Your API key is stored securely in your browser only
            </p>
          </div>

          {formData.type === 'custom' && (
            <div>
              <label className="block text-sm font-medium text-deep-obsidian-300 mb-2">
                Base URL
              </label>
              <input
                type="url"
                value={formData.baseUrl}
                onChange={(e) => handleInputChange('baseUrl', e.target.value)}
                className={`input-field w-full ${errors.baseUrl ? 'border-red-500' : ''}`}
                placeholder="https://api.example.com/v1"
              />
              {errors.baseUrl && <p className="text-red-400 text-sm mt-1">{errors.baseUrl}</p>}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-deep-obsidian-300 mb-2">
              Model
            </label>
            <select
              value={formData.model}
              onChange={(e) => handleInputChange('model', e.target.value)}
              className={`input-field w-full ${errors.model ? 'border-red-500' : ''}`}
            >
              {selectedProvider?.models.map(model => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
            {errors.model && <p className="text-red-400 text-sm mt-1">{errors.model}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-deep-obsidian-300 mb-2">
                Max Tokens
              </label>
              <input
                type="number"
                value={formData.maxTokens}
                onChange={(e) => handleInputChange('maxTokens', parseInt(e.target.value) || 0)}
                className={`input-field w-full ${errors.maxTokens ? 'border-red-500' : ''}`}
                min="1"
                max="32000"
              />
              {errors.maxTokens && <p className="text-red-400 text-sm mt-1">{errors.maxTokens}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-deep-obsidian-300 mb-2">
                Temperature
              </label>
              <input
                type="number"
                step="0.1"
                value={formData.temperature}
                onChange={(e) => handleInputChange('temperature', parseFloat(e.target.value) || 0)}
                className={`input-field w-full ${errors.temperature ? 'border-red-500' : ''}`}
                min="0"
                max="2"
              />
              {errors.temperature && <p className="text-red-400 text-sm mt-1">{errors.temperature}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => handleInputChange('isActive', e.target.checked)}
              className="rounded"
            />
            <label htmlFor="isActive" className="text-sm text-deep-obsidian-300">
              Set as active provider
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : provider ? 'Update' : 'Add Provider'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProviderManager;
