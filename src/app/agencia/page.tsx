import { redirect } from 'next/navigation';
import { EraPortalExperience } from '@/components/agency/EraPortalExperience';
import { ApiServiceError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { getAgencyHonorRoll, listCasesForUser } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const dynamic = 'force-dynamic';

export default async function AgencyDashboardPage() {
  let user;
  try {
    user = await requireAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiServiceError && err.status === 401) {
      redirect('/');
    }
    throw err;
  }

  const repo = createSupabaseSessionRepository();
  const [{ profile, cases }, honorRoll] = await Promise.all([
    listCasesForUser(repo, user),
    getAgencyHonorRoll(repo, user),
  ]);

  return (
    <EraPortalExperience
      initialProfile={profile}
      cases={cases}
      honorRoll={honorRoll}
    />
  );
}
