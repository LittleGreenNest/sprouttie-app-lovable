export const FAMILY_ROLES = ['Mother', 'Father', 'Sibling', 'Grandmother', 'Grandfather', 'Caregiver', 'Other'];
export function normaliseFamilyPeople(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 12).map(person => ({
    relationship: FAMILY_ROLES.includes(person?.relationship) ? person.relationship : 'Other',
    home_name: String(person?.home_name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40),
    target_word: String(person?.target_word || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40),
  })).filter(person => person.home_name);
}

export async function saveFamilyPeople(auth, people) {
  const family_people = normaliseFamilyPeople(people);
  const { data, error } = await auth.updateUser({ data: { family_people } });
  if (error) throw error;
  if (!data?.user || JSON.stringify(normaliseFamilyPeople(data.user.user_metadata?.family_people)) !== JSON.stringify(family_people)) {
    throw new Error('Family names were not confirmed as saved. Please try again.');
  }
  return data.user;
}
