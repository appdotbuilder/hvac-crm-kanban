import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Plus, 
  User, 
  Phone, 
  Mail, 
  Wrench,
  DollarSign,
  CheckCircle,
  XCircle,
  Edit,
  Eye
} from 'lucide-react';
import type { Technician } from '../../../server/src/schema';

interface TechnicianManagementProps {
  technicians: Technician[];
  onRefresh: () => void;
}

interface TechnicianCardProps {
  technician: Technician;
  onEdit: (technician: Technician) => void;
  onView: (technician: Technician) => void;
}

function TechnicianCard({ technician, onEdit, onView }: TechnicianCardProps) {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getRandomColor = (name: string) => {
    const colors = [
      'bg-blue-500',
      'bg-green-500', 
      'bg-purple-500',
      'bg-orange-500',
      'bg-pink-500',
      'bg-indigo-500',
      'bg-red-500',
      'bg-cyan-500'
    ];
    const index = name.length % colors.length;
    return colors[index];
  };

  const getSkillColor = (skill: string) => {
    const skillColors = {
      'hvac_installation': 'bg-blue-100 text-blue-800',
      'electrical': 'bg-yellow-100 text-yellow-800',
      'plumbing': 'bg-cyan-100 text-cyan-800',
      'refrigeration': 'bg-purple-100 text-purple-800',
      'heating': 'bg-red-100 text-red-800',
      'ventilation': 'bg-green-100 text-green-800'
    };
    return skillColors[skill as keyof typeof skillColors] || 'bg-gray-100 text-gray-800';
  };

  const formatSkillName = (skill: string) => {
    return skill.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return 'Not set';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  return (
    <Card className="hover:shadow-md transition-all border border-slate-200 bg-white">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-full ${getRandomColor(technician.name)} flex items-center justify-center text-white font-semibold`}>
              {getInitials(technician.name)}
            </div>
            <div>
              <CardTitle className="text-lg font-semibold text-slate-900">
                {technician.name}
              </CardTitle>
              <p className="text-sm text-slate-500">
                Since {formatDate(technician.created_at)}
              </p>
            </div>
          </div>
          <Badge 
            variant={technician.is_active ? "default" : "secondary"}
            className={technician.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}
          >
            {technician.is_active ? (
              <>
                <CheckCircle className="w-3 h-3 mr-1" />
                Active
              </>
            ) : (
              <>
                <XCircle className="w-3 h-3 mr-1" />
                Inactive
              </>
            )}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Contact Information */}
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-sm text-slate-600">
            <Mail className="w-4 h-4 text-slate-400" />
            <span>{technician.email}</span>
          </div>
          
          {technician.phone && (
            <div className="flex items-center space-x-2 text-sm text-slate-600">
              <Phone className="w-4 h-4 text-slate-400" />
              <span>{technician.phone}</span>
            </div>
          )}

          {technician.hourly_rate && (
            <div className="flex items-center space-x-2 text-sm text-slate-600">
              <DollarSign className="w-4 h-4 text-slate-400" />
              <span>{formatCurrency(technician.hourly_rate)}/hour</span>
            </div>
          )}
        </div>

        {/* Skills */}
        <div>
          <div className="flex items-center space-x-1 mb-2">
            <Wrench className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-medium text-slate-700">Skills</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {technician.skills.map((skill, index) => (
              <Badge key={index} className={`text-xs ${getSkillColor(skill)}`}>
                {formatSkillName(skill)}
              </Badge>
            ))}
          </div>
        </div>

        {/* Stats Placeholder */}
        <div className="bg-slate-50 p-3 rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-lg font-semibold text-slate-900">0</div>
              <div className="text-xs text-slate-500">Active Jobs</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-slate-900">0</div>
              <div className="text-xs text-slate-500">This Month</div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            ID: #{technician.id}
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onView(technician)}
              className="h-8 px-3"
            >
              <Eye className="w-3 h-3 mr-1" />
              View
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(technician)}
              className="h-8 px-3"
            >
              <Edit className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function TechnicianManagement({ technicians }: TechnicianManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');

  // Filter technicians based on search term and active status
  const filteredTechnicians = technicians.filter(technician => {
    const matchesSearch = 
      technician.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      technician.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      technician.phone?.includes(searchTerm) ||
      technician.skills.some(skill => 
        skill.toLowerCase().includes(searchTerm.toLowerCase())
      );
    
    const matchesStatus = 
      filterActive === 'all' ||
      (filterActive === 'active' && technician.is_active) ||
      (filterActive === 'inactive' && !technician.is_active);
    
    return matchesSearch && matchesStatus;
  });

  const activeTechnicians = technicians.filter(t => t.is_active);
  const inactiveTechnicians = technicians.filter(t => !t.is_active);

  const handleEdit = useCallback((technician: Technician) => {
    // TODO: Open edit modal
    console.log('Edit technician:', technician);
  }, []);

  const handleView = useCallback((technician: Technician) => {
    // TODO: Open technician details modal
    console.log('View technician:', technician);
  }, []);

  const handleCreateNew = useCallback(() => {
    console.log('Create new technician');
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">🔧 Technician Management</h2>
          <p className="text-slate-600 mt-1">Manage your field service team and their specializations</p>
        </div>
        <Button onClick={handleCreateNew}>
          <Plus className="w-4 h-4 mr-2" />
          Add New Technician
        </Button>
      </div>

      {/* Search and Filter Bar */}
      <Card className="bg-white">
        <CardContent className="p-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search technicians by name, email, phone, or skills..."
                value={searchTerm}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex space-x-2">
              <Button
                variant={filterActive === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterActive('all')}
              >
                All ({technicians.length})
              </Button>
              <Button
                variant={filterActive === 'active' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterActive('active')}
              >
                Active ({activeTechnicians.length})
              </Button>
              <Button
                variant={filterActive === 'inactive' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterActive('inactive')}
              >
                Inactive ({inactiveTechnicians.length})
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Total Technicians</p>
                <p className="text-2xl font-bold">{technicians.length}</p>
              </div>
              <User className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Active</p>
                <p className="text-2xl font-bold">{activeTechnicians.length}</p>
              </div>
              <CheckCircle className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Avg. Hourly Rate</p>
                <p className="text-2xl font-bold">
                  ${technicians
                    .filter(t => t.hourly_rate)
                    .reduce((sum, t) => sum + (t.hourly_rate || 0), 0) / 
                    Math.max(technicians.filter(t => t.hourly_rate).length, 1)
                  }.00
                </p>
              </div>
              <DollarSign className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Specializations</p>
                <p className="text-2xl font-bold">
                  {[...new Set(technicians.flatMap(t => t.skills))].length}
                </p>
              </div>
              <Wrench className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Technician Grid */}
      {filteredTechnicians.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTechnicians.map((technician) => (
            <TechnicianCard
              key={technician.id}
              technician={technician}
              onEdit={handleEdit}
              onView={handleView}
            />
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <CardContent>
            <div className="space-y-4">
              <div className="text-6xl">🔧</div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {searchTerm || filterActive !== 'all' 
                    ? 'No matching technicians found' 
                    : 'No technicians yet'
                  }
                </h3>
                <p className="text-slate-600 mt-2">
                  {searchTerm || filterActive !== 'all'
                    ? 'Try adjusting your search terms or filters to find what you\'re looking for.'
                    : 'Get started by adding your first technician to the team.'
                  }
                </p>
              </div>
              {!searchTerm && filterActive === 'all' && (
                <Button onClick={handleCreateNew} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Technician
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}