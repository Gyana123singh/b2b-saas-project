'use client';

import React, { useState } from 'react';
import { CustomFieldType } from '@businessos/shared';
import { Sliders, Plus, CheckCircle, Trash2 } from 'lucide-react';

const INITIAL_FIELDS = [
  { id: 'cf-1', name: 'Property Plot Area', fieldKey: 'plot_area', module: 'crm', entityName: 'Lead', fieldType: CustomFieldType.TEXT, isVisible: true },
  { id: 'cf-2', name: 'Escrow Account Number', fieldKey: 'escrow_acc', module: 'billing', entityName: 'Invoice', fieldType: CustomFieldType.TEXT, isVisible: true },
  { id: 'cf-3', name: 'Wholesale Tier Discount Level', fieldKey: 'discount_tier', module: 'inventory', entityName: 'Product', fieldType: CustomFieldType.DROPDOWN, isVisible: true },
  { id: 'cf-4', name: 'Patient Blood Group & Rh', fieldKey: 'blood_group', module: 'crm', entityName: 'Customer', fieldType: CustomFieldType.DROPDOWN, isVisible: true },
  { id: 'cf-5', name: 'Batch Semester Code', fieldKey: 'semester_code', module: 'projects', entityName: 'Project', fieldType: CustomFieldType.TEXT, isVisible: true },
];

export default function CustomizationPage() {
  const [fields, setFields] = useState<any[]>(INITIAL_FIELDS);
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    module: 'crm',
    entityName: 'Lead',
    name: '',
    fieldKey: '',
    fieldType: CustomFieldType.TEXT,
  });

  const handleCreateField = (e: React.FormEvent) => {
    e.preventDefault();
    const newField = {
      id: `cf-${Date.now()}`,
      ...formData,
      isVisible: true,
    };
    setFields([...fields, newField]);
    setMessage(`Custom field '${formData.name}' registered into schema!`);
    setShowModal(false);
    setFormData({
      module: 'crm',
      entityName: 'Lead',
      name: '',
      fieldKey: '',
      fieldType: CustomFieldType.TEXT,
    });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleDelete = (id: string) => {
    setFields(fields.filter((f) => f.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center space-x-2">
            <Sliders className="w-6 h-6 text-blue-600" />
            <span>Customization Engine: Custom Fields</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Extend your business data models dynamically without writing code or modifying database schemas.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Field</span>
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center space-x-2">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      {/* Custom Fields Registry Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">Tenant Schema Extensions</h3>
          <span className="text-xs text-slate-400 font-mono">14 Supported Field Types</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-semibold text-slate-500">
                <th className="py-3 px-6">Field Name</th>
                <th className="py-3 px-6">Field Key</th>
                <th className="py-3 px-6">Target Module / Entity</th>
                <th className="py-3 px-6">Data Type</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fields.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/50 transition">
                  <td className="py-3.5 px-6 font-bold text-slate-900 text-xs">{f.name}</td>
                  <td className="py-3.5 px-6 font-mono text-xs text-blue-600">{f.fieldKey}</td>
                  <td className="py-3.5 px-6 text-xs text-slate-600">
                    {f.module} &gt; {f.entityName}
                  </td>
                  <td className="py-3.5 px-6">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-mono text-[11px] rounded">
                      {f.fieldType}
                    </span>
                  </td>
                  <td className="py-3.5 px-6 text-right">
                    <button
                      onClick={() => handleDelete(f.id)}
                      className="text-slate-400 hover:text-red-500 p-1 transition"
                      title="Delete Field"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Custom Field Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Define New Custom Field</h3>
            <p className="text-xs text-slate-500 mb-4">
              Scoped strictly to your business tenant and validated at runtime.
            </p>

            <form onSubmit={handleCreateField} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                    Target Module
                  </label>
                  <select
                    value={formData.module}
                    onChange={(e) => setFormData({ ...formData, module: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  >
                    <option value="crm">CRM Module</option>
                    <option value="inventory">Inventory Module</option>
                    <option value="billing">Billing Module</option>
                    <option value="projects">Projects Module</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                    Entity Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.entityName}
                    onChange={(e) => setFormData({ ...formData, entityName: e.target.value })}
                    placeholder="e.g. Lead or Customer"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                  Field Display Label
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const key = name.toLowerCase().replace(/[^a-z0-9_]/g, '_');
                    setFormData({ ...formData, name, fieldKey: key });
                  }}
                  placeholder="e.g. Plot Area or Distributor Code"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                    Field Key (Slug)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fieldKey}
                    onChange={(e) => setFormData({ ...formData, fieldKey: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                    Field Type
                  </label>
                  <select
                    value={formData.fieldType}
                    onChange={(e) =>
                      setFormData({ ...formData, fieldType: e.target.value as CustomFieldType })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  >
                    <option value={CustomFieldType.TEXT}>Text</option>
                    <option value={CustomFieldType.NUMBER}>Number</option>
                    <option value={CustomFieldType.CURRENCY}>Currency</option>
                    <option value={CustomFieldType.DATE}>Date</option>
                    <option value={CustomFieldType.DROPDOWN}>Dropdown</option>
                    <option value={CustomFieldType.CHECKBOX}>Checkbox</option>
                    <option value={CustomFieldType.FILE_UPLOAD}>File Upload</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-sm"
                >
                  Save Custom Field
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
