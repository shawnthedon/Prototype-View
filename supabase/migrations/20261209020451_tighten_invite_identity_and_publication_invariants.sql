BEGIN;
-- Accepted collaboration is persistent; expires_at limits only the pending response window.
CREATE OR REPLACE FUNCTION private.is_accepted_collaborator(target_project_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.project_invites AS pi
    WHERE pi.project_id = target_project_id
      AND pi.invitee_email = ((SELECT auth.jwt()) ->> 'email')
      AND pi.status = 'accepted'
  );
$$;

ALTER TABLE public.profiles ALTER COLUMN role SET NOT NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='profiles_role_check' AND conrelid='public.profiles'::regclass) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('member','admin','owner'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='projects_publish_visibility_check' AND conrelid='public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_publish_visibility_check
      CHECK (NOT is_published OR visibility = 'published');
  END IF;
END $$;

ALTER TABLE public.project_invites ALTER COLUMN expires_at SET NOT NULL;
DROP POLICY IF EXISTS "Project owners can create invites" ON public.project_invites;
CREATE POLICY "Project owners can create invites"
  ON public.project_invites FOR INSERT TO authenticated
  WITH CHECK (
    inviter_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_invites.project_id
        AND p.owner_id = (SELECT auth.uid())
    )
  );
COMMIT;