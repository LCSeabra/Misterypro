import { redirect } from 'next/navigation';
import { TerminalWorkspace } from '@/components/terminal/TerminalWorkspace';
import { ApiServiceError } from '@/lib/server/api-response';
import { requireAuthenticatedUser } from '@/lib/server/auth-context';
import { getTerminalState, startOrResumeSession } from '@/lib/server/session-service';
import { createSupabaseSessionRepository } from '@/lib/server/supabase-session-repository';

export const dynamic = 'force-dynamic';

interface TerminalPageProps {
  params: Promise<{ caseSlug: string }>;
}

export default async function TerminalPage({ params }: TerminalPageProps) {
  const { caseSlug } = await params;

  let user;
  try {
    user = await requireAuthenticatedUser();
  } catch (err) {
    if (err instanceof ApiServiceError && err.status === 401) {
      redirect(`/?next=${encodeURIComponent(`/terminal/${caseSlug}`)}`);
    }
    throw err;
  }

  const repo = createSupabaseSessionRepository();

  try {
    const started = await startOrResumeSession(repo, user, { case_slug: caseSlug });
    const [initialState, profile] = await Promise.all([
      getTerminalState(repo, user, started.session_id),
      repo.getOrCreateProfile(user),
    ]);
    return <TerminalWorkspace initialState={initialState} profile={profile} />;
  } catch (err) {
    if (err instanceof ApiServiceError && (err.status === 403 || err.status === 404)) {
      redirect('/agencia');
    }
    throw err;
  }
}
