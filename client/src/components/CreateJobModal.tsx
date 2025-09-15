import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, DollarSign, User, X } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { Client, CreateJobInput } from '../../../server/src/schema';

interface CreateJobModalProps {
  clients: Client[];
  onClose: () => void;
  onRefresh: () => void;
}

export function CreateJobModal({ clients, onClose, onRefresh }: CreateJobModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<CreateJobInput>({
    client_id: 0,
    title: '',
    description: null,
    job_type: 'installation',
    stage: 'new_inquiry',
    estimated_cost: null,
    scheduled_date: null,
    priority: 3
  });

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');

  const jobTypes = [
    { value: 'installation', label: '🔧 Installation', description: 'New system installation' },
    { value: 'maintenance', label: '⚙️ Maintenance', description: 'Routine maintenance service' },
    { value: 'repair', label: '🔨 Repair', description: 'Fix existing issues' },
    { value: 'inspection', label: '🔍 Inspection', description: 'System inspection and assessment' },
    { value: 'consultation', label: '💬 Consultation', description: 'Advisory consultation' }
  ];

  const priorityOptions = [
    { value: 1, label: 'Very Low', color: 'bg-gray-100 text-gray-800' },
    { value: 2, label: 'Low', color: 'bg-blue-100 text-blue-800' },
    { value: 3, label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
    { value: 4, label: 'High', color: 'bg-orange-100 text-orange-800' },
    { value: 5, label: 'Critical', color: 'bg-red-100 text-red-800' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !formData.title.trim()) return;

    setIsSubmitting(true);
    try {
      // Combine date and time if both are provided
      let scheduledDateTime: Date | null = null;
      if (scheduledDate && scheduledTime) {
        scheduledDateTime = new Date(`${scheduledDate}T${scheduledTime}`);
      } else if (scheduledDate) {
        scheduledDateTime = new Date(scheduledDate);
      }

      const submitData: CreateJobInput = {
        ...formData,
        client_id: selectedClient.id,
        scheduled_date: scheduledDateTime,
        description: formData.description?.trim() || null,
        estimated_cost: formData.estimated_cost || null
      };

      await trpc.createJob.mutate(submitData);
      onRefresh();
      onClose();
    } catch (error) {
      console.error('Failed to create job:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClientSelect = (clientId: string) => {
    const client = clients.find(c => c.id === parseInt(clientId));
    setSelectedClient(client || null);
    setFormData(prev => ({ ...prev, client_id: parseInt(clientId) }));
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0">
          <DialogTitle className="text-xl font-bold text-slate-900">
            Create New Job
          </DialogTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Client Selection */}
          <div className="space-y-2">
            <Label htmlFor="client" className="text-sm font-medium">
              Client *
            </Label>
            <Select onValueChange={handleClientSelect} required>
              <SelectTrigger>
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id.toString()}>
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4" />
                      <span>{client.name}</span>
                      {client.city && client.state && (
                        <span className="text-sm text-slate-500">
                          • {client.city}, {client.state}
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {selectedClient && (
              <Card className="mt-2">
                <CardContent className="p-3">
                  <div className="text-sm">
                    <div className="font-medium">{selectedClient.name}</div>
                    <div className="text-slate-600 flex items-center space-x-4">
                      {selectedClient.email && <span>📧 {selectedClient.email}</span>}
                      {selectedClient.phone && <span>📞 {selectedClient.phone}</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Job Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-medium">
              Job Title *
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData(prev => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g., HVAC System Installation, Annual Maintenance Check..."
              required
            />
          </div>

          {/* Job Type */}
          <div className="space-y-2">
            <Label htmlFor="jobType" className="text-sm font-medium">
              Job Type *
            </Label>
            <Select
              onValueChange={(value) =>
                setFormData(prev => ({ 
                  ...prev, 
                  job_type: value as 'installation' | 'maintenance' | 'repair' | 'inspection' | 'consultation'
                }))
              }
              defaultValue={formData.job_type}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {jobTypes.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    <div className="space-y-1">
                      <div className="font-medium">{type.label}</div>
                      <div className="text-xs text-slate-500">{type.description}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium">
              Description
            </Label>
            <Textarea
              id="description"
              value={formData.description || ''}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setFormData(prev => ({ ...prev, description: e.target.value || null }))
              }
              placeholder="Detailed description of the work to be performed..."
              rows={3}
            />
          </div>

          {/* Priority and Cost */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority" className="text-sm font-medium">
                Priority
              </Label>
              <Select
                onValueChange={(value) =>
                  setFormData(prev => ({ ...prev, priority: parseInt(value) }))
                }
                defaultValue={formData.priority.toString()}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorityOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      <div className="flex items-center space-x-2">
                        <Badge className={option.color}>
                          {option.label}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cost" className="text-sm font-medium">
                Estimated Cost
              </Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  id="cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.estimated_cost || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData(prev => ({
                      ...prev,
                      estimated_cost: e.target.value ? parseFloat(e.target.value) : null
                    }))
                  }
                  placeholder="0.00"
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          {/* Scheduling */}
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>Scheduled Date & Time</span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={scheduledDate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setScheduledDate(e.target.value)
                }
                min={new Date().toISOString().split('T')[0]}
              />
              <Input
                type="time"
                value={scheduledTime}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setScheduledTime(e.target.value)
                }
              />
            </div>
            <p className="text-xs text-slate-500">
              Leave blank to schedule later
            </p>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !selectedClient || !formData.title.trim()}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                'Create Job'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}