import { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  DollarSign,
  AlertTriangle,
  FileText,
  Users,
  MessageSquare,
  X
} from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Job, Client, Technician } from '../../../server/src/schema';

interface JobDetailsModalProps {
  job: Job & { client: Client; assignedTechnicians: Technician[] };
  onClose: () => void;
  onRefresh: () => void;
}

export function JobDetailsModal({ job, onClose, onRefresh }: JobDetailsModalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [isUpdating, setIsUpdating] = useState(false);

  const formatCurrency = (amount: number | null) => {
    if (!amount) return 'Not set';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDateTime = (date: Date | null) => {
    if (!date) return 'Not scheduled';
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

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

  const formatJobType = (jobType: string) => {
    return jobType.charAt(0).toUpperCase() + jobType.slice(1);
  };

  const isOverdue = job.scheduled_date && 
    job.scheduled_date < new Date() && 
    job.stage !== 'completed' && 
    job.stage !== 'paid';

  const handleStageUpdate = useCallback(async (newStage: string) => {
    setIsUpdating(true);
    try {
      await trpc.updateJobStage.mutate({
        id: job.id,
        stage: newStage as 'new_inquiry' | 'offer_sent' | 'scheduled' | 'in_progress' | 'completed' | 'paid',
        completed_date: newStage === 'completed' ? new Date() : undefined
      });
      onRefresh();
    } catch (error) {
      console.error('Failed to update job stage:', error);
    } finally {
      setIsUpdating(false);
    }
  }, [job.id, onRefresh]);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle className="text-xl font-bold text-slate-900 flex items-center space-x-2">
                <span>{getJobTypeIcon(job.job_type)}</span>
                <span>{job.title}</span>
              </DialogTitle>
              <div className="flex items-center space-x-2 mt-2">
                <Badge className={getStageColor(job.stage)}>
                  {formatStageName(job.stage)}
                </Badge>
                <Badge className={getPriorityColor(job.priority)}>
                  {getPriorityLabel(job.priority)} Priority
                </Badge>
                <Badge variant="outline">
                  {formatJobType(job.job_type)}
                </Badge>
                {isOverdue && (
                  <Badge variant="destructive">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Overdue
                  </Badge>
                )}
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-4 flex-shrink-0">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="client">Client Info</TabsTrigger>
              <TabsTrigger value="team">Team & Tasks</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="p-6">
                  <TabsContent value="overview" className="mt-0 space-y-6">
                    {/* Job Information */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <FileText className="w-5 h-5" />
                          <span>Job Information</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium text-slate-700">Job ID</label>
                            <p className="text-slate-900">#{job.id}</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Type</label>
                            <p className="text-slate-900">{formatJobType(job.job_type)}</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Created</label>
                            <p className="text-slate-900">{job.created_at.toLocaleDateString()}</p>
                          </div>
                          <div>
                            <label className="text-sm font-medium text-slate-700">Last Updated</label>
                            <p className="text-slate-900">{job.updated_at.toLocaleDateString()}</p>
                          </div>
                        </div>

                        {job.description && (
                          <div>
                            <label className="text-sm font-medium text-slate-700">Description</label>
                            <p className="text-slate-900 mt-1 p-3 bg-slate-50 rounded-lg">
                              {job.description}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Scheduling & Costs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center space-x-2">
                            <Calendar className="w-5 h-5" />
                            <span>Scheduling</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div>
                            <label className="text-sm font-medium text-slate-700">Scheduled Date</label>
                            <p className="text-slate-900">{formatDateTime(job.scheduled_date)}</p>
                          </div>
                          {job.completed_date && (
                            <div>
                              <label className="text-sm font-medium text-slate-700">Completed Date</label>
                              <p className="text-slate-900">{formatDateTime(job.completed_date)}</p>
                            </div>
                          )}
                          {job.outlook_event_id && (
                            <div>
                              <label className="text-sm font-medium text-slate-700">Outlook Event</label>
                              <p className="text-slate-900 text-sm font-mono">{job.outlook_event_id}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center space-x-2">
                            <DollarSign className="w-5 h-5" />
                            <span>Cost Information</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div>
                            <label className="text-sm font-medium text-slate-700">Estimated Cost</label>
                            <p className="text-slate-900 text-lg font-semibold">
                              {formatCurrency(job.estimated_cost)}
                            </p>
                          </div>
                          {job.actual_cost && (
                            <div>
                              <label className="text-sm font-medium text-slate-700">Actual Cost</label>
                              <p className="text-slate-900 text-lg font-semibold text-green-700">
                                {formatCurrency(job.actual_cost)}
                              </p>
                            </div>
                          )}
                          {job.estimated_cost && job.actual_cost && (
                            <div className="pt-2 border-t border-slate-200">
                              <label className="text-sm font-medium text-slate-700">Variance</label>
                              <p className={`text-lg font-semibold ${
                                job.actual_cost > job.estimated_cost ? 'text-red-600' : 'text-green-600'
                              }`}>
                                {formatCurrency(job.actual_cost - job.estimated_cost)}
                              </p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Stage Actions */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Stage Management</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center space-x-3">
                          <span className="text-sm font-medium">Move to:</span>
                          <div className="flex flex-wrap gap-2">
                            {['new_inquiry', 'offer_sent', 'scheduled', 'in_progress', 'completed', 'paid'].map((stage) => (
                              stage !== job.stage && (
                                <Button
                                  key={stage}
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleStageUpdate(stage)}
                                  disabled={isUpdating}
                                >
                                  {formatStageName(stage)}
                                </Button>
                              )
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="client" className="mt-0">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <User className="w-5 h-5" />
                          <span>Client Information</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-3">
                            <div>
                              <label className="text-sm font-medium text-slate-700">Name</label>
                              <p className="text-lg font-semibold text-slate-900">{job.client.name}</p>
                            </div>
                            
                            {job.client.email && (
                              <div className="flex items-center space-x-2">
                                <Mail className="w-4 h-4 text-slate-400" />
                                <div>
                                  <label className="text-sm font-medium text-slate-700">Email</label>
                                  <p className="text-slate-900">{job.client.email}</p>
                                </div>
                              </div>
                            )}
                            
                            {job.client.phone && (
                              <div className="flex items-center space-x-2">
                                <Phone className="w-4 h-4 text-slate-400" />
                                <div>
                                  <label className="text-sm font-medium text-slate-700">Phone</label>
                                  <p className="text-slate-900">{job.client.phone}</p>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="space-y-3">
                            {(job.client.address || job.client.city || job.client.state) && (
                              <div className="flex items-start space-x-2">
                                <MapPin className="w-4 h-4 text-slate-400 mt-1" />
                                <div>
                                  <label className="text-sm font-medium text-slate-700">Address</label>
                                  <div className="text-slate-900">
                                    {job.client.address && <div>{job.client.address}</div>}
                                    {(job.client.city || job.client.state) && (
                                      <div>
                                        {job.client.city}{job.client.city && job.client.state ? ', ' : ''}{job.client.state} {job.client.zip_code}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                            <div>
                              <label className="text-sm font-medium text-slate-700">Client Since</label>
                              <p className="text-slate-900">{job.client.created_at.toLocaleDateString()}</p>
                            </div>
                          </div>
                        </div>

                        {job.client.notes && (
                          <div className="pt-4 border-t border-slate-200">
                            <label className="text-sm font-medium text-slate-700">Notes</label>
                            <p className="text-slate-900 mt-1 p-3 bg-slate-50 rounded-lg">
                              {job.client.notes}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="team" className="mt-0">
                    <div className="space-y-6">
                      {/* Assigned Technicians */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center space-x-2">
                            <Users className="w-5 h-5" />
                            <span>Assigned Technicians</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {job.assignedTechnicians.length > 0 ? (
                            <div className="space-y-3">
                              {job.assignedTechnicians.map((tech, index) => (
                                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                                      {tech.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                                    </div>
                                    <div>
                                      <p className="font-medium">{tech.name}</p>
                                      <p className="text-sm text-slate-600">{tech.email}</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-sm font-medium">
                                      {tech.hourly_rate ? `$${tech.hourly_rate}/hr` : 'Rate not set'}
                                    </p>
                                    <Badge variant={tech.is_active ? "default" : "secondary"}>
                                      {tech.is_active ? 'Active' : 'Inactive'}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-8">
                              <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                              <p className="text-slate-500">No technicians assigned</p>
                              <p className="text-sm text-slate-400">Assign technicians to track who's working on this job</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Service Reports Placeholder */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center space-x-2">
                            <FileText className="w-5 h-5" />
                            <span>Service Reports</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-center py-8">
                            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500">No service reports yet</p>
                            <p className="text-sm text-slate-400">Service reports will appear here as technicians complete work</p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="documents" className="mt-0">
                    <div className="space-y-6">
                      {/* Documents Placeholder */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center space-x-2">
                            <FileText className="w-5 h-5" />
                            <span>Job Documents</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-center py-8">
                            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500">No documents uploaded</p>
                            <p className="text-sm text-slate-400">Upload contracts, invoices, photos, and other job-related documents</p>
                            <Button variant="outline" className="mt-4">
                              <FileText className="w-4 h-4 mr-2" />
                              Upload Document
                            </Button>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Communications Placeholder */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center space-x-2">
                            <MessageSquare className="w-5 h-5" />
                            <span>Communications</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-center py-8">
                            <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500">No communications logged</p>
                            <p className="text-sm text-slate-400">Track emails, calls, and meetings related to this job</p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                </div>
              </ScrollArea>
            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}