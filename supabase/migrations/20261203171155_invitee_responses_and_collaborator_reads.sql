-- Tighten the existing invitee SELECT policy and use the signed-in email claim.
DROP POLICY IF EXISTS "Invitees can view their own invites" ON public.project_invites;
CREATE POLICY "Invitees can view their own invites"
  ON public.project_invites FOR SELECT TO authenticated
  USING (invitee_email = (SELECT auth.jwt() ->> 'email'));

-- Invitees may transition only their own pending invitation to an accepted/declined state.
CREATE POLICY "Invitees can update their own invite status"
  ON public.project_invites FOR UPDATE
  TO authenticated
  USING (
    invitee_email = (SELECT auth.jwt() ->> 'email')
    AND status = 'pending'
  )
  WITH CHECK (
    invitee_email = (SELECT auth.jwt() ->> 'email')
    AND status IN ('accepted', 'declined')
  );

-- Enforce that an invitee response changes only the status column.
CREATE OR REPLACE FUNCTION public.enforce_invitee_invite_response_only()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF auth.role() = 'authenticated'
     AND OLD.invitee_email = (SELECT auth.jwt() ->> 'email')
     AND NOT EXISTS (
       SELECT 1
       FROM public.projects AS p
       WHERE p.id = OLD.project_id
         AND p.owner_id = auth.uid()
     )
  THEN
    IF OLD.status IS DISTINCT FROM 'pending'
       OR NEW.status NOT IN ('accepted', 'declined')
       OR NEW.id IS DISTINCT FROM OLD.id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.inviter_id IS DISTINCT FROM OLD.inviter_id
       OR NEW.invitee_email IS DISTINCT FROM OLD.invitee_email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.expires_at IS DISTINCT FROM OLD.expires_at
    THEN
      RAISE EXCEPTION 'Invitees may only respond to pending invites by changing status'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_invitee_invite_response_only
  BEFORE UPDATE ON public.project_invites
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_invitee_invite_response_only();

-- SECURITY DEFINER avoids recursive RLS evaluation while checking accepted invites.
CREATE OR REPLACE FUNCTION public.is_accepted_project_collaborator(target_project_id uuid)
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
  );
$$;

REVOKE ALL ON FUNCTION public.is_accepted_project_collaborator(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_accepted_project_collaborator(uuid) TO authenticated;

CREATE POLICY "Collaborators can view accepted projects"
  ON public.projects FOR SELECT
  TO authenticated
  USING (public.is_accepted_project_collaborator(id));
