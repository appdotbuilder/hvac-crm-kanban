import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Calendar, Users, Wrench, BarChart3 } from 'lucide-react';
import { trpc } from '@/utils/trpc';

// Import components
import { KanbanBoard } from '@/components/KanbanBoard';
import { Dashboard } from '@/components/Dashboard';
import { ClientManagement } from '@/components/ClientManagement';
import { TechnicianManagement } from '@/components/TechnicianManagement';
import { JobDetailsModal } from '@/components/JobDetailsModal';
import { CreateJobModal } from '@/components/CreateJobModal';
import { CreateClientModal } from '@/components/CreateClientModal';

// Import types
import type { Job, Client, Technician } from '../../server/src/schema';
import type { KanbanData } from '../../server/src/handlers/get_kanban_data';
import type { DashboardStats } from '../../server/src/handlers/get_dashboard_stats';

function App() {
  // State management
  const [activeTab, setActiveTab] = useState('dashboard');
  const [kanbanData, setKanbanData] = useState<KanbanData | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  
  // Modal states
  const [selectedJob, setSelectedJob] = useState<Job & { client: Client; assignedTechnicians: Technician[] } | null>(null);
  const [showCreateJob, setShowCreateJob] = useState(false);
  const [showCreateClient, setShowCreateClient] = useState(false);
  
  // Loading states
  const [isLoading, setIsLoading] = useState(true);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [kanban, stats, clientsData, techniciansData] = await Promise.all([
        trpc.getKanbanData.query(),
        trpc.getDashboardStats.query(),
        trpc.getClients.query(),
        trpc.getTechnicians.query()
      ]);
      
      setKanbanData(kanban);
      setDashboardStats(stats);
      setClients(clientsData);
      setTechnicians(techniciansData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh data after mutations
  const refreshData = useCallback(() => {
    loadData();
  }, [loadData]);

  const handleJobClick = useCallback((job: Job & { client: Client; assignedTechnicians: Technician[] }) => {
    setSelectedJob(job);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Loading HVAC CRM...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Wrench className="w-8 h-8 text-blue-600" />
                <h1 className="text-2xl font-bold text-slate-900">HVAC CRM</h1>
              </div>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                Professional Edition
              </Badge>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCreateClient(true)}
                className="hidden sm:flex"
              >
                <Users className="w-4 h-4 mr-2" />
                New Client
              </Button>
              <Button
                size="sm"
                onClick={() => setShowCreateJob(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                New Job
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:grid-cols-none lg:inline-flex bg-white border border-slate-200">
            <TabsTrigger value="dashboard" className="flex items-center space-x-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="kanban" className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">Jobs Board</span>
            </TabsTrigger>
            <TabsTrigger value="clients" className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Clients</span>
            </TabsTrigger>
            <TabsTrigger value="technicians" className="flex items-center space-x-2">
              <Wrench className="w-4 h-4" />
              <span className="hidden sm:inline">Technicians</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            {dashboardStats && <Dashboard data={dashboardStats} onRefresh={refreshData} />}
          </TabsContent>

          <TabsContent value="kanban" className="space-y-6">
            {kanbanData && (
              <KanbanBoard 
                data={kanbanData} 
                onJobClick={handleJobClick}
                onRefresh={refreshData}
              />
            )}
          </TabsContent>

          <TabsContent value="clients" className="space-y-6">
            <ClientManagement 
              clients={clients}
              onRefresh={refreshData}
            />
          </TabsContent>

          <TabsContent value="technicians" className="space-y-6">
            <TechnicianManagement 
              technicians={technicians}
              onRefresh={refreshData}
            />
          </TabsContent>
        </Tabs>
      </main>

      {/* Modals */}
      {selectedJob && (
        <JobDetailsModal
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onRefresh={refreshData}
        />
      )}

      {showCreateJob && (
        <CreateJobModal
          clients={clients}
          onClose={() => setShowCreateJob(false)}
          onRefresh={refreshData}
        />
      )}

      {showCreateClient && (
        <CreateClientModal
          onClose={() => setShowCreateClient(false)}
          onRefresh={refreshData}
        />
      )}

      {/* Quick Stats Footer */}
      <footer className="fixed bottom-4 right-4 z-10">
        <Card className="bg-white/90 backdrop-blur-sm shadow-lg border-slate-200">
          <CardContent className="p-3">
            <div className="flex items-center space-x-4 text-sm text-slate-600">
              <div className="flex items-center space-x-1">
                <Users className="w-4 h-4" />
                <span>{dashboardStats?.totalClients || 0} clients</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>{dashboardStats?.activeJobs || 0} active jobs</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </footer>
    </div>
  );
}

export default App;