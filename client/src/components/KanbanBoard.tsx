import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Calendar, 
  User, 
  AlertTriangle,
  ArrowRight,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Job, Client, Technician } from '../../../server/src/schema';
import type { KanbanData } from '../../../server/src/handlers/get_kanban_data';

interface KanbanBoardProps {
  data: KanbanData;
  onJobClick: (job: Job & { client: Client; assignedTechnicians: Technician[] }) => void;
  onRefresh: () => void;
}

interface JobCardProps {
  job: Job & { client: Client; assignedTechnicians: Technician[] };
  onClick: () => void;
  onStageChange: (jobId: number, newStage: string) => void;
}

function JobCard({ job, onClick, onStageChange }: JobCardProps) {
  const [isUpdating, setIsUpdating] = useState(false);

  const getPriorityColor = (priority: number) => {
    switch (priority) {
      case 5: return 'bg-red-100 text-red-800 border-red-200';
      case 4: return 'bg-orange-100 text-orange-800 border-orange-200';
      case 3: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 2: return 'bg-blue-100 text-blue-800 border-blue-200';
      case 1: return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityLabel = (priority: number) => {
    switch (priority) {
      case 5: return 'Critical';
      case 4: return 'High';
      case 3: return 'Medium';
      case 2: return 'Low';
      case 1: return 'Very Low';
      default: return 'Medium';
    }
  };

  const getJobTypeIcon = (jobType: string) => {
    switch (jobType) {
      case 'installation': return '🔧';
      case 'maintenance': return '⚙️';
      case 'repair': return '🔨';
      case 'inspection': return '🔍';
      case 'consultation': return '💬';
      default: return '📋';
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const isOverdue = job.scheduled_date && job.scheduled_date < new Date() && job.stage !== 'completed' && job.stage !== 'paid';

  const handleStageChange = async (newStage: string) => {
    setIsUpdating(true);
    try {
      await onStageChange(job.id, newStage);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-md border-l-4 ${
        isOverdue ? 'border-l-red-500 bg-red-50' : 'border-l-blue-500 bg-white'
      } ${isUpdating ? 'opacity-50' : ''}`}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm font-semibold text-slate-900 mb-1 line-clamp-2">
              {getJobTypeIcon(job.job_type)} {job.title}
            </CardTitle>
            <div className="flex items-center space-x-2 mb-2">
              <Badge className={getPriorityColor(job.priority)}>
                {getPriorityLabel(job.priority)}
              </Badge>
              {isOverdue && (
                <Badge variant="destructive" className="text-xs">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Overdue
                </Badge>
              )}
            </div>
          </div>
        </div>
        
        {/* Client Info */}
        <div className="space-y-1 text-xs text-slate-600">
          <div className="flex items-center space-x-1">
            <User className="w-3 h-3" />
            <span className="font-medium">{job.client.name}</span>
          </div>
          {job.client.phone && (
            <div className="flex items-center space-x-1">
              <Phone className="w-3 h-3" />
              <span>{job.client.phone}</span>
            </div>
          )}
          {job.client.email && (
            <div className="flex items-center space-x-1">
              <Mail className="w-3 h-3" />
              <span className="truncate">{job.client.email}</span>
            </div>
          )}
          {job.client.city && job.client.state && (
            <div className="flex items-center space-x-1">
              <MapPin className="w-3 h-3" />
              <span>{job.client.city}, {job.client.state}</span>
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Job Details */}
        <div className="space-y-2 text-xs">
          {/* Cost Information */}
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Estimated:</span>
            <span className="font-medium text-slate-700">
              {formatCurrency(job.estimated_cost)}
            </span>
          </div>
          
          {job.actual_cost && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Actual:</span>
              <span className="font-medium text-green-700">
                {formatCurrency(job.actual_cost)}
              </span>
            </div>
          )}

          {/* Scheduled Date */}
          {job.scheduled_date && (
            <div className="flex items-center space-x-1 text-slate-600">
              <Calendar className="w-3 h-3" />
              <span>
                {job.scheduled_date.toLocaleDateString()} at{' '}
                {job.scheduled_date.toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </span>
            </div>
          )}

          {/* Assigned Technicians */}
          {job.assignedTechnicians.length > 0 && (
            <div className="pt-1">
              <div className="text-slate-500 mb-1">Assigned:</div>
              <div className="flex flex-wrap gap-1">
                {job.assignedTechnicians.map((tech, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tech.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Description Preview */}
          {job.description && (
            <div className="pt-1">
              <p className="text-slate-600 text-xs line-clamp-2">
                {job.description}
              </p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-100">
          <span className="text-xs text-slate-500">
            ID: #{job.id}
          </span>
          {job.stage !== 'completed' && job.stage !== 'paid' && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                const nextStage = getNextStage(job.stage);
                if (nextStage) {
                  handleStageChange(nextStage);
                }
              }}
              disabled={isUpdating}
            >
              <ArrowRight className="w-3 h-3" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function getNextStage(currentStage: string): string | null {
  const stageFlow = {
    'new_inquiry': 'offer_sent',
    'offer_sent': 'scheduled',
    'scheduled': 'in_progress',
    'in_progress': 'completed',
    'completed': 'paid'
  };
  return stageFlow[currentStage as keyof typeof stageFlow] || null;
}

export function KanbanBoard({ data, onJobClick, onRefresh }: KanbanBoardProps) {

  const handleStageChange = useCallback(async (jobId: number, newStage: string) => {
    try {
      await trpc.updateJobStage.mutate({
        id: jobId,
        stage: newStage as 'new_inquiry' | 'offer_sent' | 'scheduled' | 'in_progress' | 'completed' | 'paid',
        completed_date: newStage === 'completed' ? new Date() : undefined
      });
      onRefresh();
    } catch (error) {
      console.error('Failed to update job stage:', error);
    }
  }, [onRefresh]);

  const getStageInfo = (stageId: string) => {
    const stageConfig = {
      'new_inquiry': { 
        color: 'bg-blue-100 border-blue-200', 
        textColor: 'text-blue-800',
        icon: '📋' 
      },
      'offer_sent': { 
        color: 'bg-yellow-100 border-yellow-200', 
        textColor: 'text-yellow-800',
        icon: '💰' 
      },
      'scheduled': { 
        color: 'bg-purple-100 border-purple-200', 
        textColor: 'text-purple-800',
        icon: '📅' 
      },
      'in_progress': { 
        color: 'bg-orange-100 border-orange-200', 
        textColor: 'text-orange-800',
        icon: '⚡' 
      },
      'completed': { 
        color: 'bg-green-100 border-green-200', 
        textColor: 'text-green-800',
        icon: '✅' 
      },
      'paid': { 
        color: 'bg-emerald-100 border-emerald-200', 
        textColor: 'text-emerald-800',
        icon: '💵' 
      }
    };
    return stageConfig[stageId as keyof typeof stageConfig] || stageConfig.new_inquiry;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">🗂️ Jobs Kanban Board</h2>
          <p className="text-slate-600 mt-1">Visual workflow management for all HVAC jobs</p>
        </div>
        <div className="text-sm text-slate-500">
          Total Jobs: {Object.values(data.stages).reduce((sum, stage) => sum + stage.jobs.length, 0)}
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex space-x-6 overflow-x-auto pb-6">
        {Object.entries(data.stages).map(([stageId, stage]) => {
          const stageInfo = getStageInfo(stageId);
          return (
            <div key={stageId} className="flex-shrink-0 w-80">
              <Card className={`${stageInfo.color} border-2`}>
                <CardHeader className="pb-3">
                  <CardTitle className={`text-sm font-semibold ${stageInfo.textColor} flex items-center justify-between`}>
                    <span className="flex items-center space-x-2">
                      <span>{stageInfo.icon}</span>
                      <span>{stage.name}</span>
                    </span>
                    <Badge variant="secondary" className="bg-white text-slate-700">
                      {stage.jobs.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <ScrollArea className="h-[600px] pr-4">
                    <div className="space-y-3">
                      {stage.jobs.length > 0 ? (
                        stage.jobs.map((job) => (
                          <JobCard
                            key={job.id}
                            job={job}
                            onClick={() => onJobClick(job)}
                            onStageChange={handleStageChange}
                          />
                        ))
                      ) : (
                        <div className="text-center py-8">
                          <div className="text-4xl mb-2">
                            {stageInfo.icon}
                          </div>
                          <p className="text-slate-500 text-sm">No jobs in this stage</p>
                          <p className="text-slate-400 text-xs mt-1">
                            Jobs will appear here as they move through the workflow
                          </p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}