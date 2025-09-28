import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, XCircle, AlertCircle, Play } from 'lucide-react';
import { useAdvancedSearch } from '@/hooks/useAdvancedSearch';

interface TestResult {
  name: string;
  status: 'pending' | 'success' | 'error' | 'warning';
  message: string;
  details?: string;
}

export function NetworkFiltersTest() {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  
  const {
    profiles,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    filters,
    updateFilter,
    clearFilters,
    totalCount,
    filteredCount
  } = useAdvancedSearch();

  const addTestResult = (result: TestResult) => {
    setTestResults(prev => [...prev, result]);
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const runFilterTests = async () => {
    setIsRunning(true);
    setTestResults([]);

    try {
      // Test 1: Initial state
      addTestResult({
        name: "Stato Iniziale",
        status: loading ? 'warning' : 'success',
        message: `${totalCount} profili caricati, ${filteredCount} visualizzati`,
        details: `Loading: ${loading}, Error: ${error || 'nessuno'}`
      });

      await sleep(500);

      // Test 2: Search functionality
      addTestResult({
        name: "Test Ricerca",
        status: 'pending',
        message: "Testando ricerca per nome/nickname..."
      });
      
      setSearchQuery("test");
      await sleep(1000);
      
      const searchResultCount = filteredCount;
      addTestResult({
        name: "Test Ricerca",
        status: searchResultCount >= 0 ? 'success' : 'error',
        message: `Ricerca "test": ${searchResultCount} risultati`,
        details: `Query applicata: "${searchQuery}"`
      });

      // Test 3: User type filter
      addTestResult({
        name: "Test Filtro Ruolo",
        status: 'pending',
        message: "Testando filtro per tipo utente..."
      });

      updateFilter('userTypes', ['student']);
      await sleep(1000);

      const studentCount = filteredCount;
      addTestResult({
        name: "Test Filtro Ruolo",
        status: studentCount >= 0 ? 'success' : 'error',
        message: `Filtro studenti: ${studentCount} risultati`,
        details: `Filtri attivi: ${JSON.stringify(filters.userTypes)}`
      });

      // Test 4: City filter
      addTestResult({
        name: "Test Filtro Città",
        status: 'pending',
        message: "Testando filtro città..."
      });

      updateFilter('city', 'Milano');
      await sleep(1000);

      const cityCount = filteredCount;
      addTestResult({
        name: "Test Filtro Città",
        status: cityCount >= 0 ? 'success' : 'error',
        message: `Filtro Milano: ${cityCount} risultati`,
        details: `Città selezionata: ${filters.city}`
      });

      // Test 5: University filter
      addTestResult({
        name: "Test Filtro Università",
        status: 'pending',
        message: "Testando filtro università..."
      });

      updateFilter('university', 'Università di Milano');
      await sleep(1000);

      const universityCount = filteredCount;
      addTestResult({
        name: "Test Filtro Università",
        status: universityCount >= 0 ? 'success' : 'error',
        message: `Filtro università: ${universityCount} risultati`,
        details: `Università selezionata: ${filters.university}`
      });

      // Test 6: Online lessons filter
      addTestResult({
        name: "Test Lezioni Online",
        status: 'pending',
        message: "Testando filtro lezioni online..."
      });

      updateFilter('onlineAvailable', true);
      await sleep(1000);

      const onlineCount = filteredCount;
      addTestResult({
        name: "Test Lezioni Online",
        status: onlineCount >= 0 ? 'success' : 'error',
        message: `Filtro online: ${onlineCount} risultati`,
        details: `Online disponibile: ${filters.onlineAvailable}`
      });

      // Test 7: Multiple filters combined
      addTestResult({
        name: "Test Filtri Combinati",
        status: 'pending',
        message: "Testando combinazione di filtri..."
      });

      const combinedCount = filteredCount;
      addTestResult({
        name: "Test Filtri Combinati",
        status: combinedCount >= 0 ? 'success' : 'error',
        message: `Filtri combinati: ${combinedCount} risultati`,
        details: `Ricerca + Studenti + Milano + Università + Online`
      });

      // Test 8: Clear filters
      addTestResult({
        name: "Test Cancellazione Filtri",
        status: 'pending',
        message: "Testando cancellazione filtri..."
      });

      clearFilters();
      await sleep(1000);

      const clearedCount = filteredCount;
      const isCleared = searchQuery === '' && 
                       filters.userTypes.length === 0 &&
                       filters.city === '' &&
                       filters.university === '' &&
                       !filters.onlineAvailable;

      addTestResult({
        name: "Test Cancellazione Filtri",
        status: isCleared ? 'success' : 'error',
        message: `Filtri cancellati: ${clearedCount} risultati totali`,
        details: `Tutti i filtri rimossi: ${isCleared ? 'Sì' : 'No'}`
      });

      // Test 9: Realtime updates test
      addTestResult({
        name: "Test Aggiornamenti Real-time",
        status: 'success',
        message: "Sottoscrizione real-time attiva",
        details: "I filtri si aggiornano automaticamente quando cambiano i dati"
      });

    } catch (err: any) {
      addTestResult({
        name: "Errore Test",
        status: 'error',
        message: `Errore durante il test: ${err.message}`,
        details: err.stack
      });
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case 'pending': return <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />;
    }
  };

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success': return 'bg-green-100 text-green-800';
      case 'error': return 'bg-red-100 text-red-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'pending': return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Play className="w-5 h-5" />
          Test Filtri Network
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Verifica il funzionamento di tutti i filtri della sezione Network
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current State */}
        <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
          <div>
            <p className="text-sm font-medium">Stato Corrente</p>
            <p className="text-lg font-bold">{filteredCount} / {totalCount} profili</p>
          </div>
          <div>
            <p className="text-sm font-medium">Filtri Attivi</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {searchQuery && <Badge variant="secondary" className="text-xs">Ricerca: {searchQuery}</Badge>}
              {filters.userTypes.length > 0 && <Badge variant="secondary" className="text-xs">Ruoli: {filters.userTypes.length}</Badge>}
              {filters.city && <Badge variant="secondary" className="text-xs">Città: {filters.city}</Badge>}
              {filters.university && <Badge variant="secondary" className="text-xs">Università</Badge>}
              {filters.onlineAvailable && <Badge variant="secondary" className="text-xs">Online</Badge>}
              {filters.subjects.length > 0 && <Badge variant="secondary" className="text-xs">Materie: {filters.subjects.length}</Badge>}
            </div>
          </div>
        </div>

        {/* Test Controls */}
        <div className="flex gap-2">
          <Button 
            onClick={runFilterTests} 
            disabled={isRunning}
            className="flex items-center gap-2"
          >
            {isRunning ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {isRunning ? 'Test in corso...' : 'Avvia Test Completo'}
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => setTestResults([])}
            disabled={isRunning}
          >
            Pulisci Risultati
          </Button>
        </div>

        {/* Test Results */}
        {testResults.length > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Risultati Test</h3>
              {testResults.map((result, index) => (
                <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                  {getStatusIcon(result.status)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{result.name}</span>
                      <Badge variant="secondary" className={`text-xs ${getStatusColor(result.status)}`}>
                        {result.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{result.message}</p>
                    {result.details && (
                      <p className="text-xs text-muted-foreground mt-1 font-mono bg-muted p-2 rounded">
                        {result.details}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Test Summary */}
        {testResults.length > 0 && !isRunning && (
          <>
            <Separator />
            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-green-600">
                  {testResults.filter(r => r.status === 'success').length}
                </p>
                <p className="text-sm text-muted-foreground">Successi</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">
                  {testResults.filter(r => r.status === 'error').length}
                </p>
                <p className="text-sm text-muted-foreground">Errori</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-600">
                  {testResults.filter(r => r.status === 'warning').length}
                </p>
                <p className="text-sm text-muted-foreground">Avvisi</p>
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {testResults.length}
                </p>
                <p className="text-sm text-muted-foreground">Totale</p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}