'use client';

import { useState } from 'react';
import { MapPin, Plus, Edit, Trash2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { AddressForm } from './AddressForm';

interface Address {
  id: string;
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  country: string;
  pincode: string;
  landmark: string | null;
  isDefault: boolean;
}

interface AddressesListProps {
  initialAddresses: Address[];
}

export function AddressesList({ initialAddresses }: AddressesListProps) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this address?')) {
      return;
    }

    try {
      const response = await fetch(`/api/customer/addresses/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        setAddresses(addresses.filter((a) => a.id !== id));
        toast.success('Address deleted successfully');
      } else {
        toast.error('Failed to delete address');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      const response = await fetch(`/api/customer/addresses/${id}/default`, {
        method: 'PUT',
        credentials: 'include',
      });

      if (response.ok) {
        setAddresses(
          addresses.map((a) => ({
            ...a,
            isDefault: a.id === id,
          }))
        );
        toast.success('Default address updated');
      } else {
        toast.error('Failed to update default address');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const handleSave = (address: Address) => {
    if (editingAddress) {
      setAddresses(addresses.map((a) => (a.id === address.id ? address : a)));
    } else {
      setAddresses([...addresses, address]);
    }
    setIsFormOpen(false);
    setEditingAddress(null);
  };

  return (
    <div className="space-y-6">
      {/* Header with count and Add button - only show when form is closed */}
      {!isFormOpen && (
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {addresses.length} address{addresses.length !== 1 ? 'es' : ''} saved
        </p>
        <button
          onClick={() => {
            setEditingAddress(null);
            setIsFormOpen(true);
          }}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors shadow-sm hover:shadow"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add New Address
        </button>
      </div>
      )}

      {/* Form - replaces empty state or appears above address list */}
      {isFormOpen && (
        <AddressForm
          address={editingAddress}
          onSave={handleSave}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingAddress(null);
          }}
        />
      )}

      {/* Empty State - only show when no addresses AND form is closed */}
      {addresses.length === 0 && !isFormOpen && (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <MapPin className="mx-auto h-16 w-16 text-gray-300" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No addresses saved</h3>
          <p className="mt-2 text-sm text-gray-500 max-w-sm mx-auto">
            Add an address to make checkout faster and save time on future orders
          </p>
          <button
            onClick={() => {
              setEditingAddress(null);
              setIsFormOpen(true);
            }}
            className="mt-6 inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 transition-colors shadow-sm hover:shadow"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Your First Address
          </button>
        </div>
      )}

      {/* Address List - only show when there are addresses */}
      {addresses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {addresses.map((address) => (
            <div
              key={address.id}
              className={`bg-white rounded-lg border p-6 transition-all hover:shadow-md ${
                address.isDefault ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-gray-600" />
                  {address.isDefault && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                      Default
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingAddress(address);
                      setIsFormOpen(true);
                    }}
                    className="p-2 text-gray-400 hover:text-indigo-600 transition-colors rounded"
                    aria-label="Edit address"
                    title="Edit address"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(address.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors rounded"
                    aria-label="Delete address"
                    title="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="text-sm text-gray-700 space-y-1">
                <p className="font-medium text-gray-900">{address.name}</p>
                <p>{address.addressLine1}</p>
                {address.addressLine2 && <p>{address.addressLine2}</p>}
                <p>
                  {address.city}, {address.state} {address.pincode}
                </p>
                <p>{address.country}</p>
                <p className="mt-2 text-gray-600">Phone: {address.phone}</p>
                {address.landmark && <p className="text-gray-600">Landmark: {address.landmark}</p>}
              </div>
              {!address.isDefault && (
                <button
                  onClick={() => handleSetDefault(address.id)}
                  className="mt-4 w-full inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Set as Default
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

