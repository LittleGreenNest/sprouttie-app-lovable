import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '../../context/AuthContext';
import { normaliseFamilyPeople, saveFamilyPeople } from '../../../supabase/functions/_shared/familyPeople.js';
import FamilyPeopleEditor from './FamilyPeopleEditor';

export default function FamilyPeopleSettings() {
  const { currentUser, refreshCurrentUser } = useAuth();
  const saved = normaliseFamilyPeople(currentUser?.user_metadata?.family_people);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const save = async event => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      await saveFamilyPeople(supabase.auth, draft);
      await refreshCurrentUser();
      setDraft(null); setMessage('Family names saved. New suggestions will use these preferences; existing cards stay as they are.');
    } catch { setError('Could not save family names. Your changes are still here. Please try again.'); }
    finally { setBusy(false); }
  };
  return <section className="mt-6 rounded-lg border bg-white p-6 shadow-sm">
    <h3 className="text-lg font-medium mb-3">Family &amp; familiar people</h3>
    {draft === null ? <>
      <p className="text-sm text-gray-600 mb-3">{saved.length ? saved.map(person => `${person.relationship}: ${person.home_name}${person.target_word ? ` (${person.target_word})` : ''}`).join(' · ') : 'No family names added yet. This is optional.'}</p>
      <button type="button" onClick={() => { setDraft(saved); setMessage(''); }} className="text-sm text-[#296549] underline">Edit family names</button>
    </> : <form onSubmit={save}>
      <FamilyPeopleEditor value={draft} onChange={setDraft} disabled={busy} />
      <div className="flex gap-4 mt-4"><button disabled={busy} className="btn-primary rounded-lg px-4 py-2">{busy ? 'Saving…' : 'Save family names'}</button><button type="button" disabled={busy} onClick={() => { setDraft(null); setError(''); }}>Cancel</button></div>
    </form>}
    {error && <p role="alert" className="text-sm text-red-700 mt-3">{error}</p>}
    {message && <p role="status" className="text-sm text-[#296549] mt-3">{message}</p>}
  </section>;
}
