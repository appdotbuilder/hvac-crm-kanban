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
  MapPin, 
  Calendar,
  Edit,
  Eye
} from 'lucide-react';
import type { Client } from '../../../server/src/schema';

interface ClientManagementProps {
  clients: Client[];
  onRefresh: () => void;
}

interface ClientCardProps {
  client: Client;
  onEdit: (client: Client) => void;
  onView: (client: Client) => void;
}

function ClientCard({ client, onEdit, onView }: ClientCardProps) {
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

  return (
    <Card className="hover:shadow-md transition-all border border-slate-200 bg-white">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-full ${getRandomColor(client.name)} flex items-center justify-center text-white font-semibold`}>
              {getInitials(client.name)}
            </div>
            <div>
              <CardTitle className="text-lg font-semibold text-slate-900">
                {client.name}
              </CardTitle>
              <p className="text-sm text-slate-500">
                Client since {formatDate(client.created_at)}
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            Active
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Contact Information */}
        <div className="space-y-2">
          {client.email && (
            <div className="flex items-center space-x-2 text-sm text-slate-600">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>{client.email}</span>
            </div>
          )}
          
          {client.phone && (
            <div className="flex items-center space-x-2 text-sm text-slate-600">
              <Phone className="w-4 h-4 text-slate-400" />
              <span>{client.phone}</span>
            </div>
          )}
          
          {(client.address || client.city || client.state) && (
            <div className="flex items-start space-x-2 text-sm text-slate-600">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
              <div>
                {client.address && <div>{client.address}</div>}
                {(client.city || client.state) && (
                  <div>
                    {client.city}{client.city && client.state ? ', ' : ''}{client.state} {client.zip_code}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Notes Preview */}
        {client.notes && (
          <div className="bg-slate-50 p-3 rounded-lg">
            <p className="text-sm text-slate-600 line-clamp-2">
              <strong>Notes:</strong> {client.notes}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            ID: #{client.id}
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onView(client)}
              className="h-8 px-3"
            >
              <Eye className="w-3 h-3 mr-1" />
              View
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(client)}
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

export function ClientManagement({ clients }: ClientManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter clients based on search term
  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.phone?.includes(searchTerm) ||
    client.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.state?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = useCallback((client: Client) => {
    // TODO: Open edit modal
    console.log('Edit client:', client);
  }, []);

  const handleView = useCallback((client: Client) => {
    // TODO: Open client details modal
    console.log('View client:', client);
  }, []);

  const handleCreateNew = useCallback(() => {
    console.log('Create new client');
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">👥 Client Management</h2>
          <p className="text-slate-600 mt-1">Manage your customer database and relationships</p>
        </div>
        <Button onClick={handleCreateNew}>
          <Plus className="w-4 h-4 mr-2" />
          Add New Client
        </Button>
      </div>

      {/* Search and Filter Bar */}
      <Card className="bg-white">
        <CardContent className="p-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search clients by name, email, phone, or location..."
                value={searchTerm}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center space-x-2 text-sm text-slate-600">
              <span>Total: {clients.length}</span>
              <span>•</span>
              <span>Showing: {filteredClients.length}</span>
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
                <p className="text-sm opacity-90">Total Clients</p>
                <p className="text-2xl font-bold">{clients.length}</p>
              </div>
              <User className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">This Month</p>
                <p className="text-2xl font-bold">
                  {clients.filter(c => {
                    const thisMonth = new Date();
                    thisMonth.setDate(1);
                    return c.created_at >= thisMonth;
                  }).length}
                </p>
              </div>
              <Calendar className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">With Email</p>
                <p className="text-2xl font-bold">
                  {clients.filter(c => c.email).length}
                </p>
              </div>
              <Mail className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">With Phone</p>
                <p className="text-2xl font-bold">
                  {clients.filter(c => c.phone).length}
                </p>
              </div>
              <Phone className="w-8 h-8 opacity-80" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Client Grid */}
      {filteredClients.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClients.map((client) => (
            <ClientCard
              key={client.id}
              client={client}
              onEdit={handleEdit}
              onView={handleView}
            />
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <CardContent>
            <div className="space-y-4">
              <div className="text-6xl">👥</div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {searchTerm ? 'No matching clients found' : 'No clients yet'}
                </h3>
                <p className="text-slate-600 mt-2">
                  {searchTerm 
                    ? 'Try adjusting your search terms to find what you\'re looking for.'
                    : 'Get started by adding your first client to the system.'
                  }
                </p>
              </div>
              {!searchTerm && (
                <Button onClick={handleCreateNew} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Client
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}