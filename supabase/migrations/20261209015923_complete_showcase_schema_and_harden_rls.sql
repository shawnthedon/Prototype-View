
-- Prototype-View foundation completion. Additive schema changes; existing rows are preserved.
BEGIN;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS client_or_domain text,
  ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sort_index integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_at date,
  ADD COLUMN IF NOT EXISTS live_url text,
  ADD COLUMN IF NOT EXISTS repo_url text,
  ADD COLUMN IF NOT EXISTS categories text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS stack_tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS cover_media jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS metrics jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS theme_override jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.project_invites
  ADD COLUMN IF NOT EXISTS invite_token text;

CREATE UNIQUE INDEX IF NOT EXISTS projects_slug_key
  ON public.projects (slug) WHERE slug IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS project_invites_invite_token_key
  ON public.project_invites (invite_token) WHERE invite_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS projects_owner_id_idx ON public.projects (owner_id);
CREATE INDEX IF NOT EXISTS project_invites_inviter_id_idx ON public.project_invites (inviter_id);
CREATE INDEX IF NOT EXISTS project_invites_invitee_status_idx
  ON public.project_invites (invitee_email, status);
CREATE INDEX IF NOT EXISTS projects_public_sort_idx
  ON public.projects (sort_index, created_at DESC)
  WHERE is_published = true;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'projects_status_check' AND conrelid = 'public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_status_check
      CHECK (status IN ('active','prototype','live','shipped','archived'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'projects_visibility_check' AND conrelid = 'public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_visibility_check
      CHECK (visibility IN ('draft','unlisted','published','archived'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'projects_cover_media_object_check' AND conrelid = 'public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_cover_media_object_check
      CHECK (jsonb_typeof(cover_media) = 'object');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'projects_metrics_array_check' AND conrelid = 'public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_metrics_array_check
      CHECK (jsonb_typeof(metrics) = 'array');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'projects_blocks_array_check' AND conrelid = 'public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_blocks_array_check
      CHECK (jsonb_typeof(blocks) = 'array');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'projects_theme_override_object_check' AND conrelid = 'public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_theme_override_object_check
      CHECK (jsonb_typeof(theme_override) = 'object');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'projects_metadata_object_check' AND conrelid = 'public.projects'::regclass) THEN
    ALTER TABLE public.projects ADD CONSTRAINT projects_metadata_object_check
      CHECK (jsonb_typeof(metadata) = 'object');
  END IF;
END $$;

ALTER TABLE public.project_invites
  ALTER COLUMN status SET NOT NULL,
  ALTER COLUMN role SET NOT NULL;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'project_invites_status_check' AND conrelid = 'public.project_invites'::regclass) THEN
    ALTER TABLE public.project_invites ADD CONSTRAINT project_invites_status_check
      CHECK (status IN ('pending','accepted','declined'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'project_invites_role_check' AND conrelid = 'public.project_invites'::regclass) THEN
    ALTER TABLE public.project_invites ADD CONSTRAINT project_invites_role_check
      CHECK (role IN ('viewer','editor','collaborator'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.site_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  default_density text NOT NULL DEFAULT 'editorial'
    CHECK (default_density IN ('compact','editorial')),
  accent_color text NOT NULL DEFAULT '#38bdf8',
  availability_status text NOT NULL DEFAULT 'available',
  hero_copy jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(hero_copy) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.taxonomies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('category','stack_tag')),
  label text NOT NULL,
  slug text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0
);

INSERT INTO public.site_config (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taxonomies ENABLE ROW LEVEL SECURITY;

-- Updated-at helper is deliberately invoker-security and has no API execute grant.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_set_updated_at ON public.profiles;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS projects_set_updated_at ON public.projects;
CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS site_config_set_updated_at ON public.site_config;
CREATE TRIGGER site_config_set_updated_at BEFORE UPDATE ON public.site_config
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Protect system-controlled profile identity and role from self-escalation.
CREATE OR REPLACE FUNCTION public.protect_profile_system_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.role()) = 'authenticated'
     AND (NEW.email IS DISTINCT FROM OLD.email OR NEW.role IS DISTINCT FROM OLD.role) THEN
    RAISE EXCEPTION 'Email and system role are managed by the authentication system.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_profile_system_fields ON public.profiles;
CREATE TRIGGER protect_profile_system_fields BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_system_fields();

-- Canonical, non-recursive collaborator helper. The function owner bypasses RLS.
CREATE OR REPLACE FUNCTION public.is_accepted_collaborator(target_project_id uuid)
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
      AND pi.invitee_email = (SELECT auth.jwt() ->> 'email')
      AND pi.status = 'accepted'
      AND pi.expires_at > now()
  );
$$;

-- Invitees may change only status on a live pending invitation.
CREATE OR REPLACE FUNCTION public.enforce_invite_status_only_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  requester_id uuid := (SELECT auth.uid());
  requester_role text := (SELECT auth.role());
BEGIN
  IF requester_role = 'authenticated'
     AND EXISTS (
       SELECT 1 FROM public.projects p
       WHERE p.id = OLD.project_id AND p.owner_id = requester_id
     ) THEN
    RETURN NEW;
  END IF;

  IF requester_role = 'authenticated'
     AND OLD.invitee_email = (SELECT auth.jwt() ->> 'email') THEN
    IF OLD.status IS DISTINCT FROM 'pending'
       OR OLD.expires_at <= now()
       OR NEW.status IS DISTINCT FROM 'accepted' AND NEW.status IS DISTINCT FROM 'declined'
       OR NEW.id IS DISTINCT FROM OLD.id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.inviter_id IS DISTINCT FROM OLD.inviter_id
       OR NEW.invitee_email IS DISTINCT FROM OLD.invitee_email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.expires_at IS DISTINCT FROM OLD.expires_at
       OR NEW.invite_token IS DISTINCT FROM OLD.invite_token THEN
      RAISE EXCEPTION 'Invitees may only accept or decline an unexpired pending invitation by changing status.'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_invitee_invite_response_only ON public.project_invites;
DROP TRIGGER IF EXISTS guard_project_invite_updates ON public.project_invites;
CREATE TRIGGER guard_project_invite_updates BEFORE UPDATE ON public.project_invites
FOR EACH ROW EXECUTE FUNCTION public.enforce_invite_status_only_update();

-- Tighten SECURITY DEFINER function execution; trigger functions are not RPC endpoints.
ALTER FUNCTION public.handle_new_user() SET search_path = '';
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_accepted_project_collaborator(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_invitee_invite_response_only() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_profile_system_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_invite_status_only_update() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_accepted_collaborator(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_accepted_collaborator(uuid) TO authenticated;

-- Rebuild policies with explicit roles and checks.
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone"
  ON public.profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Owners can manage their own projects" ON public.projects;
DROP POLICY IF EXISTS "Collaborators can view accepted projects" ON public.projects;
DROP POLICY IF EXISTS "Public can view published projects" ON public.projects;
CREATE POLICY "Owners can manage their own projects"
  ON public.projects FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Collaborators can view accepted projects"
  ON public.projects FOR SELECT TO authenticated
  USING (public.is_accepted_collaborator(id));
CREATE POLICY "Public can view published projects"
  ON public.projects FOR SELECT TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Project owners can manage invites" ON public.project_invites;
DROP POLICY IF EXISTS "Invitees can view their own invites" ON public.project_invites;
DROP POLICY IF EXISTS "Invitees can update their own invite status" ON public.project_invites;
CREATE POLICY "Project owners can manage invites"
  ON public.project_invites FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_invites.project_id AND p.owner_id = (SELECT auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_invites.project_id AND p.owner_id = (SELECT auth.uid())
  ));
CREATE POLICY "Invitees can view their own invites"
  ON public.project_invites FOR SELECT TO authenticated
  USING (invitee_email = (SELECT auth.jwt() ->> 'email'));
CREATE POLICY "Invitees can update their own invite status"
  ON public.project_invites FOR UPDATE TO authenticated
  USING (
    invitee_email = (SELECT auth.jwt() ->> 'email')
    AND status = 'pending'
    AND expires_at > now()
  )
  WITH CHECK (
    invitee_email = (SELECT auth.jwt() ->> 'email')
    AND status IN ('accepted','declined')
  );

DROP POLICY IF EXISTS "Public can read site config" ON public.site_config;
DROP POLICY IF EXISTS "Admins can manage site config" ON public.site_config;
CREATE POLICY "Public can read site config"
  ON public.site_config FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage site config"
  ON public.site_config FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));

DROP POLICY IF EXISTS "Public can read taxonomies" ON public.taxonomies;
DROP POLICY IF EXISTS "Admins can manage taxonomies" ON public.taxonomies;
CREATE POLICY "Public can read taxonomies"
  ON public.taxonomies FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage taxonomies"
  ON public.taxonomies FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.profiles pr
    WHERE pr.id = (SELECT auth.uid()) AND pr.role IN ('admin','owner')
  ));

-- Least-privilege profile exposure: public cards do not expose email addresses.
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, full_name, avatar_url, role, created_at, updated_at)
  ON public.profiles TO anon, authenticated;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;

GRANT SELECT ON public.projects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_invites TO authenticated;
GRANT SELECT ON public.site_config, public.taxonomies TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_config, public.taxonomies TO authenticated;

COMMIT;

