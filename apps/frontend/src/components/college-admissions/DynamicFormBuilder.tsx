'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, Plus, Sliders, Trash2 } from 'lucide-react';
import {
  CollegeStream,
  FormFieldType,
  IFormFieldDef,
  useCollegeAdmissionsStore,
} from '@/store/college-admissions-store';

const ALL_FIELD_TYPES: FormFieldType[] = [
  'TEXT',
  'TEXTAREA',
  'NUMBER',
  'EMAIL',
  'PHONE',
  'DATE',
  'DROPDOWN',
  'MULTISELECT',
  'RADIO',
  'CHECKBOX',
  'FILE_UPLOAD',
  'IMAGE_UPLOAD',
  'ADDRESS',
  'SECTION_HEADING',
  'INFO_TEXT',
  'SIGNATURE',
  'CONDITIONAL',
];

export default function DynamicFormBuilder() {
  const {
    formVersions,
    sessions,
    addFormField,
    updateFormField,
    moveFormField,
    duplicateFormField,
    deleteFormField,
    publishNewFormVersion,
    togglePublishVersion,
  } = useCollegeAdmissionsStore();

  const [activeVersionId, setActiveVersionId] = useState(formVersions[0]?.id ?? 'fv-1');
  const [previewOpen, setPreviewOpen] = useState(false);

  const [label, setLabel] = useState('');
  const [key, setKey] = useState('');
  const [section, setSection] = useState('Additional College Information');
  const [step, setStep] = useState(1);
  const [type, setType] = useState<FormFieldType>('TEXT');
  const [placeholder, setPlaceholder] = useState('');
  const [required, setRequired] = useState(false);
  const [optionsCsv, setOptionsCsv] = useState('');
  const [minVal, setMinVal] = useState('');
  const [maxVal, setMaxVal] = useState('');
  const [streamScope, setStreamScope] = useState<'ALL' | CollegeStream>('ALL');
  const [applicantOnly, setApplicantOnly] = useState<'ALL' | 'HOSTELLER' | 'DAY_SCHOLAR'>('ALL');
  const [condKey, setCondKey] = useState('');
  const [condEq, setCondEq] = useState('');

  const [newVerTitle, setNewVerTitle] = useState('Revised +2 Form v2');

  const currentVersion = useMemo(
    () => formVersions.find((v) => v.id === activeVersionId) ?? formVersions[0],
    [formVersions, activeVersionId],
  );

  const handleAddField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentVersion || !label.trim()) return;
    const computedKey = (key.trim() || label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')).slice(0, 32);
    const field: Omit<IFormFieldDef, 'id'> = {
      section: section.trim() || 'General',
      step,
      key: computedKey,
      label: label.trim(),
      placeholder: placeholder.trim(),
      type,
      required,
      min: minVal ? Number(minVal) : undefined,
      max: maxVal ? Number(maxVal) : undefined,
      options: optionsCsv ? optionsCsv.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
      applicableStreams: streamScope === 'ALL' ? undefined : [streamScope],
      applicantTypeOnly: applicantOnly === 'ALL' ? undefined : applicantOnly,
      conditionFieldKey: condKey.trim() || undefined,
      conditionEquals: condEq.trim() || undefined,
    };
    addFormField(currentVersion.id, field);
    setLabel('');
    setKey('');
    setPlaceholder('');
    setOptionsCsv('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-surface-card border border-line rounded-3xl p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink-primary">Dynamic Admission Form Builder & Versioning</h2>
            <p className="text-xs text-ink-secondary">
              17 Field Types • Conditional Rules • Reordering • Historical Submitted Applications Stay Immutable
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={currentVersion?.id}
            onChange={(e) => setActiveVersionId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-line bg-surface-subtle font-bold"
          >
            {formVersions.map((v) => (
              <option key={v.id} value={v.id}>
                v{v.versionNumber} — {v.title} ({v.published ? 'Published' : 'Unpublished'})
              </option>
            ))}
          </select>
          <button
            onClick={() => currentVersion && togglePublishVersion(currentVersion.id)}
            className={`px-3.5 py-2 rounded-xl font-bold border ${
              currentVersion?.published ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {currentVersion?.published ? 'Published ✓ (Click to Unpublish)' : 'Unpublished (Click to Publish)'}
          </button>
          <button
            onClick={() => setPreviewOpen(!previewOpen)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold inline-flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{previewOpen ? 'Hide Preview' : 'Preview Fields'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ADD CUSTOM FIELD PANEL */}
        <form onSubmit={handleAddField} className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 text-xs">
          <h3 className="text-sm font-bold text-ink-primary flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-teal-700" />
            <span>Add Custom Form Field</span>
          </h3>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Field Label *" required className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          <div className="grid grid-cols-2 gap-2">
            <select value={type} onChange={(e) => setType(e.target.value as FormFieldType)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
              {ALL_FIELD_TYPES.map((ft) => <option key={ft} value={ft}>{ft}</option>)}
            </select>
            <select value={step} onChange={(e) => setStep(Number(e.target.value))} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Form Step {n}</option>)}
            </select>
          </div>
          <input value={section} onChange={(e) => setSection(e.target.value)} placeholder="Section Heading" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          <input value={placeholder} onChange={(e) => setPlaceholder(e.target.value)} placeholder="Placeholder / Help text" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          <input value={optionsCsv} onChange={(e) => setOptionsCsv(e.target.value)} placeholder="Dropdown/Radio options (comma separated)" className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" value={minVal} onChange={(e) => setMinVal(e.target.value)} placeholder="Min value / len" className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input type="number" value={maxVal} onChange={(e) => setMaxVal(e.target.value)} placeholder="Max value / len" className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={streamScope} onChange={(e) => setStreamScope(e.target.value as typeof streamScope)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="ALL">All Streams</option>
              <option value="SCIENCE">Science Only</option>
              <option value="COMMERCE">Commerce Only</option>
              <option value="ARTS">Arts Only</option>
            </select>
            <select value={applicantOnly} onChange={(e) => setApplicantOnly(e.target.value as typeof applicantOnly)} className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle">
              <option value="ALL">All Applicants</option>
              <option value="HOSTELLER">Hostellers Only</option>
              <option value="DAY_SCHOLAR">Day Scholars Only</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input value={condKey} onChange={(e) => setCondKey(e.target.value)} placeholder="Show if fieldKey..." className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle" />
            <input value={condEq} onChange={(e) => setCondEq(e.target.value)} placeholder="Equals value..." className="px-2.5 py-2 rounded-xl border border-line bg-surface-subtle" />
          </div>
          <label className="flex items-center gap-2 font-semibold text-ink-secondary">
            <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} />
            <span>Required Field</span>
          </label>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-700 text-white font-bold">
            + Add Field to v{currentVersion?.versionNumber}
          </button>

          <div className="pt-3 border-t border-line space-y-2">
            <div className="font-bold text-ink-primary">Save & Publish New Form Version</div>
            <input value={newVerTitle} onChange={(e) => setNewVerTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-line bg-surface-subtle" />
            <button
              type="button"
              onClick={() => {
                if (!currentVersion) return;
                const newId = publishNewFormVersion(currentVersion.id, newVerTitle, sessions[0]?.id ?? 'ses-2026', streamScope);
                setActiveVersionId(newId);
              }}
              className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold"
            >
              Publish As New Version (Preserves Old Apps)
            </button>
          </div>
        </form>

        {/* FIELD LIST & REORDER */}
        <div className="lg:col-span-2 bg-surface-card border border-line rounded-3xl p-6 shadow-card space-y-3">
          <h3 className="text-sm font-bold text-ink-primary">
            Configured Custom Fields ({currentVersion?.fields.length ?? 0})
          </h3>
          {(currentVersion?.fields ?? []).map((f) => (
            <div key={f.id} className="p-4 rounded-2xl bg-surface-subtle border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-ink-primary">{f.label}</span>
                  <span className="px-2 py-0.5 rounded bg-white border border-line font-mono text-[10px]">{f.type}</span>
                  <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-bold text-[10px]">Step {f.step}</span>
                  {f.required && <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold text-[10px]">Required</span>}
                </div>
                <div className="text-[11px] text-ink-muted">
                  Key: <span className="font-mono">{f.key}</span> • Section: {f.section}
                  {f.conditionFieldKey ? ` • Conditional: ${f.conditionFieldKey} === "${f.conditionEquals}"` : ''}
                  {f.applicantTypeOnly ? ` • ${f.applicantTypeOnly} only` : ''}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => updateFormField(currentVersion.id, f.id, { required: !f.required })}
                  className="px-2.5 py-1.5 rounded-lg border border-line bg-white font-semibold"
                >
                  {f.required ? 'Make Opt' : 'Make Req'}
                </button>
                <button onClick={() => moveFormField(currentVersion.id, f.id, 'UP')} className="p-1.5 rounded-lg border border-line bg-white"><ArrowUp className="w-3.5 h-3.5" /></button>
                <button onClick={() => moveFormField(currentVersion.id, f.id, 'DOWN')} className="p-1.5 rounded-lg border border-line bg-white"><ArrowDown className="w-3.5 h-3.5" /></button>
                <button onClick={() => duplicateFormField(currentVersion.id, f.id)} className="p-1.5 rounded-lg border border-line bg-white"><Copy className="w-3.5 h-3.5" /></button>
                <button onClick={() => deleteFormField(currentVersion.id, f.id)} className="p-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
