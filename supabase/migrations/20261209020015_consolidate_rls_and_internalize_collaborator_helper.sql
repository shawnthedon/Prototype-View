
BEGIN;
CREATE SCHEMA IF NOT EXISTS private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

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
      AND pi.expires_at > now()
  );
$$;
REVOKE ALL ON FUNCTION private.is_accepted_collaborator(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_accepted_collaborator(uuid) TO authenticated;

-- Remove the exposed SECURITY DEFINER RPC helper after switching RLS to private schema.
DROP POLICY IF EXISTS "Collaborators can view accepted projects" ON public.projects;
REVOKE ALL ON FUNCTION public.is_accepted_collaborator(uuid) FROM PUBLIC, anon, authenticated;
DROP FUNCTION IF EXISTS public.is_accepted_collaborator(uuid);

-- One SELECT policy per role/table avoids repeated permissive-policy evaluation.
DROP POLICY IF EXISTS "Owners can manage their own projects" ON public.projects;
DROP POLICY IF EXISTS "Public can view published projects" ON public.projects;
DROP POLICY IF EXISTS "Projects readable by authorized viewers" ON public.projects;
DROP POLICY IF EXISTS "Authenticated users can view authorized projects" ON public.projects;
DROP POLICY IF EXISTS "Public can view published projects" ON public.projects;

CREATE POLICY "Public can view published projects"
  ON public.projects FOR SELECT TO anon
  USING (is_published = true);
CREATE POLICY "Authenticated users can view authorized projects"
  ON public.projects FOR SELECT TO authenticated
  USING (
    is_published = true
    OR owner_id = (SELECT auth.uid())
    OR private.is_accepted_collaborator(id)
  );
CREATE POLICY "Project owners can insert their own projects"
  ON public.projects FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Project owners can update their own projects"
  ON public.projects FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Project owners can delete their own projects"
  ON public.projects FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

-- Invitation owner and invitee visibility/updates are combined without widening access.
DROP POLICY IF EXISTS "Project owners can manage invites" ON public.project_invites;
DROP POLICY IF EXISTS "Invitees can view their own invites" ON public.project_invites;
DROP POLICY IF EXISTS "Invitees can update their own invite status" ON public.project_invites;
CREATE POLICY "Authorized users can view project invites"
  ON public.project_invites FOR SELECT TO authenticated
  USING (
    invitee_email = ((SELECT auth.jwt()) ->> 'email')
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_invites.project_id
        AND p.owner_id = (SELECT auth.uid())
    )
  );
CREATE POLICY "Project owners can create invites"
  ON public.project_invites FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_invites.project_id
      AND p.owner_id = (SELECT auth.uid())
  ));
CREATE POLICY "Owners or invitees can update invites"
  ON public.project_invites FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_invites.project_id
        AND p.owner_id = (SELECT auth.uid())
    )
    OR (
      invitee_email = ((SELECT auth.jwt()) ->> 'email')
      AND status = 'pending'
      AND expires_at > now()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_invites.project_id
        AND p.owner_id = (SELECT auth.uid())
    )
    OR (
      invitee_email = ((SELECT auth.jwt()) ->> 'email')
      AND status IN ('accepted','declined')
    )
  );
CREATE POLICY "Project owners can delete invites"
  ON public.project_invites FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_invites.project_id
      AND p.owner_id = (SELECT auth.uid())
  ));

-- Read remains public; write operations are separate admin-only policies.
DROP POLICY IF EXISTS "Admins can manage site config" ON public.site_config;
DROP POLICY IF EXISTS "Admins can insert site config" ON public.site_config;
DROP POLICY IF EXISTS "Admins can update site config" ON public.site_config;
DROP POLICY IF EXISTS "Admins can delete site config" ON public.site_config;
CREATE POLICY "Admins can insert site config"
  ON public.site_config FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));
CREATE POLICY "Admins can update site config"
  ON public.site_config FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));
CREATE POLICY "Admins can delete site config"
  ON public.site_config FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));

DROP POLICY IF EXISTS "Admins can manage taxonomies" ON public.taxonomies;
DROP POLICY IF EXISTS "Admins can insert taxonomies" ON public.taxonomies;
DROP POLICY IF EXISTS "Admins can update taxonomies" ON public.taxonomies;
DROP POLICY IF EXISTS "Admins can delete taxonomies" ON public.taxonomies;
CREATE POLICY "Admins can insert taxonomies"
  ON public.taxonomies FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));
CREATE POLICY "Admins can update taxonomies"
  ON public.taxonomies FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));
CREATE POLICY "Admins can delete taxonomies"
  ON public.taxonomies FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));

COMMIT;

