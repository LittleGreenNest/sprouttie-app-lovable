import React from 'react';
import { FAMILY_ROLES } from '../../../supabase/functions/_shared/familyPeople.js';

export default function FamilyPeopleEditor({ value, onChange, disabled = false }) {
  const change = (index, key, text) => onChange(value.map((person, i) => i === index ? { ...person, [key]: text } : person));
  return <fieldset disabled={disabled} className="min-w-0 space-y-3">
    <legend className="font-medium mb-2">Who are the important people in your child’s everyday life? (optional)</legend>
    <p className="text-sm text-gray-600">Add the names your child uses, such as Mama, Papa or Ah Ma. No full names needed. You can skip this and change it in Your Profile later.</p>
    {value.map((person, index) => <div key={index} className="rounded-xl border border-[#E4D6BF] p-3 space-y-3">
      <label className="block text-sm">Person<select value={person.relationship} onChange={e => change(index, 'relationship', e.target.value)} className="mt-1 block w-full rounded-lg border bg-white p-2">{FAMILY_ROLES.map(role => <option key={role}>{role}</option>)}</select></label>
      <label className="block text-sm">What does your child call them?<input required maxLength={40} value={person.home_name} onChange={e => change(index, 'home_name', e.target.value)} placeholder="For example: Papa" className="mt-1 block w-full rounded-lg border p-2" /></label>
      <label className="block text-sm">Word in the language you’re learning (optional)<input maxLength={40} value={person.target_word} onChange={e => change(index, 'target_word', e.target.value)} placeholder="For example: 爸爸" className="mt-1 block w-full rounded-lg border p-2" /></label>
      <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} className="text-sm text-gray-600 underline" aria-label={`Remove person ${index + 1}`}>Remove</button>
    </div>)}
    {value.length < 12 && <button type="button" onClick={() => onChange([...value, { relationship: 'Other', home_name: '', target_word: '' }])} className="text-sm font-medium text-[#296549] underline">+ Add a person</button>}
    <p className="text-xs text-gray-500">Home names and learning words are saved separately. Only add people you want included in suggestions.</p>
  </fieldset>;
}
