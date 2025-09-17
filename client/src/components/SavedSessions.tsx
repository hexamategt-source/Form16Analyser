import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Save, FolderOpen, Trash2, Download, Upload, Calendar, FileText } from 'lucide-react';
import { 
  getSavedSessions, 
  saveSession, 
  loadSession, 
  deleteSession, 
  exportSessions, 
  importSessions,
  getStorageInfo,
  type SavedSession 
} from '@/lib/localStorage';
import type { ExtractedData, AdditionalInputs, TaxCalculation } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

interface SavedSessionsProps {
  extractedData: ExtractedData;
  additionalInputs: AdditionalInputs;
  taxCalculation?: TaxCalculation;
  onLoadSession: (extractedData: ExtractedData, additionalInputs: AdditionalInputs, taxCalculation?: TaxCalculation) => void;
}

export function SavedSessions({ extractedData, additionalInputs, taxCalculation, onLoadSession }: SavedSessionsProps) {
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [sessionName, setSessionName] = useState('');
  const [storageInfo, setStorageInfo] = useState({ used: 0, available: 0, percentage: 0 });
  const { toast } = useToast();

  // Load sessions when component mounts or dialog opens
  useEffect(() => {
    if (isOpen) {
      loadSessions();
    }
  }, [isOpen]);

  const loadSessions = () => {
    setSessions(getSavedSessions());
    setStorageInfo(getStorageInfo());
  };

  const handleSaveSession = async () => {
    if (!sessionName.trim()) {
      toast({
        title: 'Session Name Required',
        description: 'Please enter a name for your session.',
        variant: 'destructive'
      });
      return;
    }

    try {
      const sessionId = saveSession(sessionName, extractedData, additionalInputs, taxCalculation);
      setSessionName('');
      loadSessions();
      
      toast({
        title: 'Session Saved',
        description: `Your tax calculation session "${sessionName}" has been saved successfully.`
      });
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: 'Failed to save session. Storage may be full.',
        variant: 'destructive'
      });
    }
  };

  const handleLoadSession = (session: SavedSession) => {
    onLoadSession(session.extractedData, session.additionalInputs, session.taxCalculation);
    setIsOpen(false);
    
    toast({
      title: 'Session Loaded',
      description: `Tax calculation session "${session.name}" has been loaded.`
    });
  };

  const handleDeleteSession = (sessionId: string, sessionName: string) => {
    if (deleteSession(sessionId)) {
      loadSessions();
      toast({
        title: 'Session Deleted',
        description: `Session "${sessionName}" has been deleted.`
      });
    } else {
      toast({
        title: 'Delete Failed',
        description: 'Failed to delete session.',
        variant: 'destructive'
      });
    }
  };

  const handleExportSessions = () => {
    try {
      const data = exportSessions();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tax-sessions-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: 'Sessions Exported',
        description: 'Your sessions have been exported successfully.'
      });
    } catch (error) {
      toast({
        title: 'Export Failed',
        description: 'Failed to export sessions.',
        variant: 'destructive'
      });
    }
  };

  const handleImportSessions = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result as string;
        if (importSessions(data)) {
          loadSessions();
          toast({
            title: 'Sessions Imported',
            description: 'Your sessions have been imported successfully.'
          });
        } else {
          throw new Error('Invalid file format');
        }
      } catch (error) {
        toast({
          title: 'Import Failed',
          description: 'Failed to import sessions. Please check the file format.',
          variant: 'destructive'
        });
      }
    };
    reader.readAsText(file);
    
    // Reset the input
    event.target.value = '';
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString()}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="mobile-touch-feedback"
          data-testid="button-saved-sessions"
        >
          <FolderOpen className="w-4 h-4 mr-2" />
          Saved Sessions
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[80vh] mobile-scroll-container">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Save className="w-5 h-5" />
            <span>Manage Tax Calculation Sessions</span>
          </DialogTitle>
          <DialogDescription>
            Save your current calculation or load a previously saved session.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Save Current Session */}
          <Card>
            <CardContent className="p-4">
              <div className="space-y-4">
                <h3 className="font-semibold">Save Current Session</h3>
                <div className="flex space-x-2">
                  <div className="flex-1">
                    <Label htmlFor="sessionName" className="sr-only">Session Name</Label>
                    <Input
                      id="sessionName"
                      placeholder="Enter session name..."
                      value={sessionName}
                      onChange={(e) => setSessionName(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSaveSession()}
                      className="mobile-touch-feedback"
                      data-testid="input-session-name"
                    />
                  </div>
                  <Button 
                    onClick={handleSaveSession}
                    className="mobile-touch-feedback"
                    data-testid="button-save-session"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Storage Info */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Storage: {storageInfo.percentage}% used</span>
            <div className="flex space-x-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleExportSessions}
                className="mobile-touch-feedback"
                data-testid="button-export-sessions"
              >
                <Download className="w-3 h-3 mr-1" />
                Export
              </Button>
              <Button variant="outline" size="sm" asChild className="mobile-touch-feedback">
                <label>
                  <Upload className="w-3 h-3 mr-1" />
                  Import
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportSessions}
                    className="hidden"
                    data-testid="input-import-sessions"
                  />
                </label>
              </Button>
            </div>
          </div>

          {/* Saved Sessions List */}
          <div>
            <h3 className="font-semibold mb-3">Saved Sessions ({sessions.length})</h3>
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No saved sessions found.</p>
                <p className="text-sm">Save your current calculation to get started.</p>
              </div>
            ) : (
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {sessions.map((session) => (
                    <Card 
                      key={session.id} 
                      className="hover:shadow-md transition-shadow mobile-touch-feedback"
                      data-testid={`session-card-${session.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium truncate">{session.name}</h4>
                            <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-1">
                              <span className="flex items-center">
                                <Calendar className="w-3 h-3 mr-1" />
                                {formatDate(session.timestamp)}
                              </span>
                              <span>
                                Gross: {formatCurrency(session.extractedData.grossSalary)}
                              </span>
                              {session.taxCalculation && (
                                <span className="text-green-600 font-medium">
                                  {session.taxCalculation.recommendedRegime === 'old' ? 'Old' : 'New'} Regime
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-2 ml-4">
                            <Button 
                              size="sm" 
                              onClick={() => handleLoadSession(session)}
                              className="mobile-touch-feedback"
                              data-testid={`button-load-${session.id}`}
                            >
                              Load
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleDeleteSession(session.id, session.name)}
                              className="mobile-touch-feedback text-destructive hover:text-destructive"
                              data-testid={`button-delete-${session.id}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}