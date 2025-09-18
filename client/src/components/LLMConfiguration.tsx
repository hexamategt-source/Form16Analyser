import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  Settings2, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Brain, 
  Sparkles, 
  Zap, 
  ArrowRight,
  SkipForward,
  Shield
} from 'lucide-react';
import { SiOpenai, SiGoogle } from 'react-icons/si';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { LLMProvider, LLMConfiguration } from '@shared/schema';

const llmConfigSchema = z.object({
  provider: z.enum(['openai', 'gemini', 'xai', 'groq']).optional()
});

type LLMConfigForm = z.infer<typeof llmConfigSchema>;

interface LLMConfigurationProps {
  onConfigurationComplete: (config: LLMConfiguration) => void;
  onSkip: () => void;
}

const providers = [
  {
    id: 'openai' as const,
    name: 'OpenAI GPT-4',
    description: 'Advanced language model with excellent reasoning capabilities',
    iconType: 'openai',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950',
    borderColor: 'border-emerald-200 dark:border-emerald-800',
  },
  {
    id: 'gemini' as const,
    name: 'Google Gemini',
    description: 'Google\'s powerful multimodal AI with fast processing',
    iconType: 'google',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50 dark:bg-blue-950',
    borderColor: 'border-blue-200 dark:border-blue-800',
  },
  {
    id: 'xai' as const,
    name: 'xAI Grok',
    description: 'Real-time AI with access to current information',
    iconType: 'zap',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50 dark:bg-purple-950',
    borderColor: 'border-purple-200 dark:border-purple-800',
  },
  {
    id: 'groq' as const,
    name: 'Groq Llama',
    description: 'Ultra-fast inference with Llama 3.3 70B on Groq hardware',
    iconType: 'sparkles',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 dark:bg-orange-950',
    borderColor: 'border-orange-200 dark:border-orange-800',
  },
];

// Safe icon renderer that won't cause Select component errors
const renderProviderIcon = (iconType: string, className: string) => {
  switch (iconType) {
    case 'openai':
      return <SiOpenai className={className} />;
    case 'google':
      return <SiGoogle className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    default:
      return <Brain className={className} />;
  }
};

export function LLMConfiguration({ onConfigurationComplete, onSkip }: LLMConfigurationProps) {
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider | undefined>();
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [connectionMessage, setConnectionMessage] = useState('');
  const { toast } = useToast();

  const form = useForm<LLMConfigForm>({
    resolver: zodResolver(llmConfigSchema),
    defaultValues: {
      provider: undefined
    },
  });

  const watchedProvider = form.watch('provider');

  const testConnection = async (provider: LLMProvider): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await fetch('/api/test-llm-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ provider })
      });
      
      const data = await response.json();
      
      return {
        success: data.success && data.connectionValid,
        message: data.message || 'Connection test completed'
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to test connection'
      };
    }
  };

  const handleTestConnection = async () => {
    const provider = form.getValues('provider');

    if (!provider) {
      toast({
        title: 'Missing Information',
        description: 'Please select a provider first.',
        variant: 'destructive',
      });
      return;
    }

    setIsTestingConnection(true);
    setConnectionStatus('idle');
    setConnectionMessage('');

    try {
      const result = await testConnection(provider);
      
      if (result.success) {
        setConnectionStatus('success');
        setConnectionMessage(result.message);
        toast({
          title: 'Connection Successful',
          description: `Successfully connected to ${providers.find(p => p.id === provider)?.name}`,
        });
      } else {
        setConnectionStatus('error');
        setConnectionMessage(result.message || 'Connection test failed.');
        toast({
          title: 'Connection Failed',
          description: result.message || 'Please check your server configuration.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      setConnectionStatus('error');
      setConnectionMessage('Failed to test connection. Please try again.');
      toast({
        title: 'Connection Error',
        description: 'Failed to test connection. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleSubmit = (data: LLMConfigForm) => {
    if (data.provider) {
      const config: LLMConfiguration = {
        provider: data.provider,
        isConfigured: true,
        skipLLM: false,
      };
      onConfigurationComplete(config);
    }
  };

  const handleSkip = () => {
    const config: LLMConfiguration = {
      isConfigured: false,
      skipLLM: true,
    };
    onSkip();
  };

  const selectedProviderInfo = providers.find(p => p.id === watchedProvider);

  return (
    <div className="w-full animate-slide-up">
      <div className="max-w-4xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6">
        <div className="text-center mb-6 sm:mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-primary/10 text-primary rounded-2xl p-3 shadow-lg">
              <Brain className="w-8 h-8" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            LLM Configuration
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Select an AI provider to enhance data extraction from your Form 16 PDF. 
            API keys are managed securely on the server side.
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Provider Selection */}
            <Card className="card-professional">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings2 className="w-5 h-5" />
                  Select AI Provider
                </CardTitle>
                <CardDescription>
                  Choose your preferred AI provider. API keys are configured server-side for security.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="provider"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>AI Provider</FormLabel>
                      <Select 
                        onValueChange={field.onChange} 
                        defaultValue={field.value}
                        data-testid="select-llm-provider"
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select an AI provider" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {providers.map((provider) => (
                            <SelectItem 
                              key={provider.id} 
                              value={provider.id}
                              data-testid={`option-${provider.id}`}
                            >
                              <div className="flex items-center gap-3">
                                {renderProviderIcon(provider.iconType, `w-4 h-4 ${provider.color}`)}
                                <div>
                                  <div className="font-medium">{provider.name}</div>
                                </div>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Provider Info Card */}
                {selectedProviderInfo && (
                  <Card className={`${selectedProviderInfo.bgColor} ${selectedProviderInfo.borderColor} border`}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        {renderProviderIcon(selectedProviderInfo.iconType, `w-6 h-6 ${selectedProviderInfo.color}`)}
                        <div>
                          <h3 className="font-semibold text-sm">{selectedProviderInfo.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            {selectedProviderInfo.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>

            {/* Server Configuration Info */}
            {watchedProvider && (
              <Card className="card-professional">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Server Configuration
                  </CardTitle>
                  <CardDescription>
                    Test connection to {selectedProviderInfo?.name} using server-side API keys
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <div className="flex items-start gap-3">
                      <Shield className="w-5 h-5 text-primary mt-0.5" />
                      <div className="text-sm">
                        <h4 className="font-medium mb-1">Secure API Key Management</h4>
                        <p className="text-muted-foreground text-xs">
                          API keys are stored securely on the server using environment variables. 
                          No sensitive information is transmitted from your browser.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Connection Test */}
                  <div className="flex flex-col space-y-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleTestConnection}
                      disabled={isTestingConnection}
                      data-testid="button-test-connection"
                      className="w-full sm:w-auto"
                    >
                      {isTestingConnection ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Testing Connection...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Test Server Connection
                        </>
                      )}
                    </Button>

                    {/* Connection Status */}
                    {connectionStatus !== 'idle' && (
                      <Alert className={`${
                        connectionStatus === 'success' 
                          ? 'border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800' 
                          : 'border-red-200 bg-red-50 dark:bg-red-950 dark:border-red-800'
                      }`}>
                        {connectionStatus === 'success' ? (
                          <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                        )}
                        <AlertDescription 
                          className={`${
                            connectionStatus === 'success' 
                              ? 'text-green-800 dark:text-green-200' 
                              : 'text-red-800 dark:text-red-200'
                          }`}
                          data-testid="text-connection-status"
                        >
                          {connectionMessage}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={handleSkip}
                className="w-full sm:w-auto"
                data-testid="button-skip-llm"
              >
                <SkipForward className="w-4 h-4 mr-2" />
                Skip LLM Setup
              </Button>
              
              {watchedProvider && (
                <Button
                  type="submit"
                  disabled={connectionStatus === 'error'}
                  className="w-full sm:w-auto"
                  data-testid="button-continue-llm"
                >
                  <ArrowRight className="w-4 h-4 mr-2" />
                  Continue with {selectedProviderInfo?.name}
                </Button>
              )}
            </div>

            {/* Help Text */}
            <Card className="bg-muted/50">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-primary mt-0.5" />
                  <div className="text-sm">
                    <h4 className="font-medium mb-1">Why use AI for data extraction?</h4>
                    <p className="text-muted-foreground text-xs">
                      AI providers can more accurately extract complex financial data from PDFs, 
                      handle various Form 16 formats, and understand context better than basic text processing.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </form>
        </Form>
      </div>
    </div>
  );
}