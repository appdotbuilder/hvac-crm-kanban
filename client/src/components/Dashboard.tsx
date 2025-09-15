import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  Calendar, 
  CheckCircle, 
  DollarSign, 
  Clock, 
  AlertTriangle,
  TrendingUp,
  Phone,
  Mail,
  MessageSquare,
  RefreshCw
} from 'lucide-react';
import type { DashboardStats } from '../../../server/src/handlers/get_dashboard_stats';

interface DashboardProps {
  data: DashboardStats;
  onRefresh: () => void;
}

export function Dashboard({ data, onRefresh }: DashboardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getCommunicationIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="w-4 h-4" />;
      case 'phone': return <Phone className="w-4 h-4" />;
      case 'meeting': return <Calendar className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'new_inquiry': return 'bg-blue-100 text-blue-800';
      case 'offer_sent': return 'bg-yellow-100 text-yellow-800';
      case 'scheduled': return 'bg-purple-100 text-purple-800';
      case 'in_progress': return 'bg-orange-100 text-orange-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'paid': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatStageName = (stage: string) => {
    return stage.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">📊 Dashboard Overview</h2>
          <p className="text-slate-600 mt-1">Real-time insights into your HVAC business</p>
        </div>
        <Button variant="outline" onClick={onRefresh} size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Total Clients</CardTitle>
            <Users className="h-5 w-5 opacity-90" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{data.totalClients}</div>
            <p className="text-xs opacity-80 mt-1">Active customer base</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Active Jobs</CardTitle>
            <Calendar className="h-5 w-5 opacity-90" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{data.activeJobs}</div>
            <p className="text-xs opacity-80 mt-1">Currently in progress</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Monthly Revenue</CardTitle>
            <DollarSign className="h-5 w-5 opacity-90" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{formatCurrency(data.revenueThisMonth)}</div>
            <p className="text-xs opacity-80 mt-1">This month's earnings</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Completed Jobs</CardTitle>
            <CheckCircle className="h-5 w-5 opacity-90" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{data.completedJobsThisMonth}</div>
            <p className="text-xs opacity-80 mt-1">This month</p>
          </CardContent>
        </Card>
      </div>

      {/* Alert Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-orange-800">
              <Clock className="w-5 h-5" />
              <span>Upcoming Scheduled</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-900 mb-2">
              {data.upcomingScheduledJobs}
            </div>
            <p className="text-sm text-orange-700">
              Jobs scheduled for the next 7 days
            </p>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-red-800">
              <AlertTriangle className="w-5 h-5" />
              <span>Overdue Jobs</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-900 mb-2">
              {data.overdueJobs}
            </div>
            <p className="text-sm text-red-700">
              Jobs past their scheduled completion date
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Jobs by Stage & Technician Utilization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Jobs by Stage */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5" />
              <span>Jobs by Stage</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.jobsByStage.length > 0 ? (
                data.jobsByStage.map((stage, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge className={getStageColor(stage.stage)}>
                        {formatStageName(stage.stage)}
                      </Badge>
                    </div>
                    <span className="font-semibold">{stage.count}</span>
                  </div>
                ))
              ) : (
                <p className="text-slate-500 text-center py-4">No job data available</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Technician Utilization */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="w-5 h-5" />
              <span>Technician Utilization</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.technicianUtilization.length > 0 ? (
                data.technicianUtilization.map((tech, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium">{tech.name}</p>
                      <p className="text-sm text-slate-600">
                        {tech.completedJobsThisMonth} completed this month
                      </p>
                    </div>
                    <Badge variant={tech.activeJobs > 0 ? "default" : "secondary"}>
                      {tech.activeJobs} active
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-slate-500 text-center py-4">No technician data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Communications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5" />
            <span>Recent Communications</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.recentCommunications.length > 0 ? (
              data.recentCommunications.map((comm, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 border border-slate-200 rounded-lg">
                  <div className="mt-1">
                    {getCommunicationIcon(comm.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      <p className="font-medium text-slate-900">{comm.clientName}</p>
                      <Badge variant="outline" className="text-xs">
                        {comm.type}
                      </Badge>
                    </div>
                    {comm.subject && (
                      <p className="text-sm text-slate-600 mb-1">{comm.subject}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      {comm.createdAt.toLocaleDateString()} at {comm.createdAt.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No recent communications</p>
                <p className="text-sm text-slate-400">Communications will appear here as they're logged</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}