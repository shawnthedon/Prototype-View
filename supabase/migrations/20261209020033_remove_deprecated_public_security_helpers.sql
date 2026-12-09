BEGIN;
DROP FUNCTION IF EXISTS public.is_accepted_project_collaborator(uuid);
DROP FUNCTION IF EXISTS public.enforce_invitee_invite_response_only();
COMMIT;
