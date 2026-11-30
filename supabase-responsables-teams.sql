-- ============================================================================
-- M3AK - Migration SQL : Système de Responsables et Équipes Commerciales
-- ============================================================================

-- ─── 1. Colonnes et Contraintes ───────────────────────────────────────────────

-- Ajouter manager_id sur public.profiles (recruteur / responsable d'équipe)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS manager_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Mettre à jour la contrainte de rôle pour inclure 'responsable'
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin', 'merchant', 'customer', 'prospector', 'responsable'));

-- Ajouter manager_id sur public.prospects (responsable auquel la liste / le prospect est confié)
ALTER TABLE public.prospects
  ADD COLUMN IF NOT EXISTS manager_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Index pour optimiser les performances de jointure et filtrage
CREATE INDEX IF NOT EXISTS idx_profiles_manager_id ON public.profiles(manager_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_prospects_manager_id ON public.prospects(manager_id);
CREATE INDEX IF NOT EXISTS idx_prospects_assigned_to ON public.prospects(assigned_to);

-- ─── 2. RPC admin_create_responsable ──────────────────────────────────────────
-- Permet à l'Admin de créer directement un compte Responsable avec username et mot de passe

DROP FUNCTION IF EXISTS public.admin_create_responsable(text, text, text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.admin_create_responsable(
  p_username text,
  p_password text,
  p_full_name text,
  p_phone text,
  p_wilaya text,
  p_commune text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_user_id     uuid;
  v_email       text;
  v_caller_role text;
BEGIN
  -- 1. Vérifier que l'appelant est admin
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Action reservee aux administrateurs.';
  END IF;

  -- 2. Nettoyer et valider le username
  p_username := lower(trim(p_username));
  IF length(p_username) < 3 THEN
    RAISE EXCEPTION 'Le nom d utilisateur doit comporter au moins 3 caracteres.';
  END IF;

  v_email := p_username || '@m3ak.app';

  -- 3. Vérifier si l'utilisateur existe déjà
  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_email) LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    -- Mettre à jour l'utilisateur existant en responsable
    UPDATE auth.users
    SET encrypted_password = crypt(p_password, gen_salt('bf', 10)),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        raw_user_meta_data = jsonb_build_object(
          'full_name', p_full_name,
          'username', p_username,
          'role', 'responsable',
          'phone', p_phone,
          'wilaya', p_wilaya,
          'commune', p_commune
        ),
        updated_at = NOW()
    WHERE id = v_user_id;

    DELETE FROM auth.identities WHERE user_id = v_user_id AND provider = 'email';
    INSERT INTO auth.identities (
      id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
    )
    VALUES (
      v_user_id,
      v_user_id,
      v_user_id::text,
      'email',
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'provider', 'email'),
      NOW(), NOW(), NOW()
    );
  ELSE
    v_user_id := gen_random_uuid();

    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      phone_change, phone_change_token, email_change_confirm_status,
      reauthentication_token, raw_app_meta_data, raw_user_meta_data,
      is_super_admin, created_at, updated_at, is_sso_user, deleted_at,
      is_anonymous, role, aud
    )
    VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000'::uuid,
      v_email,
      crypt(p_password, gen_salt('bf', 10)),
      NOW(),
      '', '', '', '', '', '', 0, '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', p_full_name,
        'username', p_username,
        'role', 'responsable',
        'phone', p_phone,
        'wilaya', p_wilaya,
        'commune', p_commune
      ),
      FALSE, NOW(), NOW(), FALSE, NULL, FALSE, 'authenticated', 'authenticated'
    );

    INSERT INTO auth.identities (
      id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
    )
    VALUES (
      v_user_id,
      v_user_id,
      v_user_id::text,
      'email',
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'provider', 'email'),
      NOW(), NOW(), NOW()
    );
  END IF;

  -- 4. Profil Responsable
  INSERT INTO public.profiles (
    id, full_name, username, role, phone, wilaya, commune, notes, status, created_at, updated_at
  )
  VALUES (
    v_user_id, p_full_name, p_username, 'responsable', p_phone, p_wilaya, p_commune, p_notes, 'active', NOW(), NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    username  = EXCLUDED.username,
    role      = 'responsable',
    phone     = EXCLUDED.phone,
    wilaya    = EXCLUDED.wilaya,
    commune   = EXCLUDED.commune,
    notes     = EXCLUDED.notes,
    status    = 'active',
    updated_at = NOW();

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'username', p_username
  );
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.admin_create_responsable TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_responsable TO service_role;

-- ─── 3. RPC promote_prospector_to_responsable ─────────────────────────────────
-- Promeut un prospecteur existant au rang de Responsable SANS créer de doublon

DROP FUNCTION IF EXISTS public.promote_prospector_to_responsable(uuid);

CREATE OR REPLACE FUNCTION public.promote_prospector_to_responsable(
  p_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_caller_role text;
  v_target_role text;
BEGIN
  -- 1. Seul l'Admin peut promouvoir
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Action reservee aux administrateurs.';
  END IF;

  -- 2. Vérifier que la cible existe
  SELECT role INTO v_target_role FROM public.profiles WHERE id = p_user_id;
  IF v_target_role IS NULL THEN
    RAISE EXCEPTION 'Utilisateur introuvable.';
  END IF;

  IF v_target_role = 'responsable' THEN
    RETURN jsonb_build_object('success', true, 'message', 'L utilisateur est deja responsable.');
  END IF;

  -- 3. Mettre à jour le rôle dans profiles
  UPDATE public.profiles
  SET role = 'responsable',
      manager_id = NULL, -- Un responsable n'a plus de manager au-dessus de lui hormis l'admin
      updated_at = NOW()
  WHERE id = p_user_id;

  -- 4. Mettre à jour les métadonnées auth
  UPDATE auth.users
  SET raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"role":"responsable"}'::jsonb,
      updated_at = NOW()
  WHERE id = p_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', p_user_id,
    'role', 'responsable'
  );
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.promote_prospector_to_responsable TO authenticated;
GRANT EXECUTE ON FUNCTION public.promote_prospector_to_responsable TO service_role;

-- ─── 4. RPC admin_create_prospector (Améliorée avec manager_id) ───────────────
-- Permet à l'Admin OU au Responsable de créer un prospecteur.
-- Si appelé par un Responsable : associe automatiquement le prospecteur à son manager_id.

DROP FUNCTION IF EXISTS public.admin_create_prospector(text, text, text, text, text, text, text);
DROP FUNCTION IF EXISTS public.admin_create_prospector(text, text, text, text, text, text, text, uuid);

CREATE OR REPLACE FUNCTION public.admin_create_prospector(
  p_username text,
  p_password text,
  p_full_name text,
  p_phone text,
  p_wilaya text,
  p_commune text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_manager_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_user_id      uuid;
  v_email        text;
  v_caller_role  text;
  v_caller_id    uuid;
  v_assigned_mgr uuid;
BEGIN
  v_caller_id := auth.uid();
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = v_caller_id;

  -- Vérification des autorisations : Admin OU Responsable
  IF v_caller_role IS DISTINCT FROM 'admin' AND v_caller_role IS DISTINCT FROM 'responsable' THEN
    RAISE EXCEPTION 'Action reservee aux administrateurs et responsables.';
  END IF;

  -- Traçabilité du recruteur :
  -- Si c'est un responsable qui crée le compte, IL EST OBLIGATOIREMENT le manager_id
  IF v_caller_role = 'responsable' THEN
    v_assigned_mgr := v_caller_id;
  ELSE
    -- Si c'est l'admin, il peut assigner un responsable spécifique ou laisser NULL
    v_assigned_mgr := p_manager_id;
  END IF;

  p_username := lower(trim(p_username));
  IF length(p_username) < 3 THEN
    RAISE EXCEPTION 'Le nom d utilisateur doit comporter au moins 3 caracteres.';
  END IF;

  v_email := p_username || '@m3ak.app';
  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_email) LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    UPDATE auth.users
    SET encrypted_password = crypt(p_password, gen_salt('bf', 10)),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        raw_user_meta_data = jsonb_build_object(
          'full_name', p_full_name,
          'username', p_username,
          'role', 'prospector',
          'phone', p_phone,
          'wilaya', p_wilaya,
          'commune', p_commune,
          'manager_id', v_assigned_mgr
        ),
        updated_at = NOW()
    WHERE id = v_user_id;

    DELETE FROM auth.identities WHERE user_id = v_user_id AND provider = 'email';
    INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    VALUES (
      v_user_id,
      v_user_id,
      v_user_id::text,
      'email',
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'provider', 'email'),
      NOW(), NOW(), NOW()
    );
  ELSE
    v_user_id := gen_random_uuid();

    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      phone_change, phone_change_token, email_change_confirm_status,
      reauthentication_token, raw_app_meta_data, raw_user_meta_data,
      is_super_admin, created_at, updated_at, is_sso_user, deleted_at,
      is_anonymous, role, aud
    )
    VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000'::uuid,
      v_email,
      crypt(p_password, gen_salt('bf', 10)),
      NOW(),
      '', '', '', '', '', '', 0, '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', p_full_name,
        'username', p_username,
        'role', 'prospector',
        'phone', p_phone,
        'wilaya', p_wilaya,
        'commune', p_commune,
        'manager_id', v_assigned_mgr
      ),
      FALSE, NOW(), NOW(), FALSE, NULL, FALSE, 'authenticated', 'authenticated'
    );

    INSERT INTO auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    VALUES (
      v_user_id,
      v_user_id,
      v_user_id::text,
      'email',
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'provider', 'email'),
      NOW(), NOW(), NOW()
    );
  END IF;

  INSERT INTO public.profiles (
    id, full_name, username, role, phone, wilaya, commune, notes, status, manager_id, created_at, updated_at
  )
  VALUES (
    v_user_id, p_full_name, p_username, 'prospector', p_phone, p_wilaya, p_commune, p_notes, 'active', v_assigned_mgr, NOW(), NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name  = EXCLUDED.full_name,
    username   = EXCLUDED.username,
    role       = 'prospector',
    phone      = EXCLUDED.phone,
    wilaya     = EXCLUDED.wilaya,
    commune    = EXCLUDED.commune,
    notes      = EXCLUDED.notes,
    status     = 'active',
    manager_id = COALESCE(v_assigned_mgr, public.profiles.manager_id),
    updated_at = NOW();

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_user_id,
    'username', p_username,
    'manager_id', v_assigned_mgr
  );
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.admin_create_prospector TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_prospector TO service_role;

-- ─── 5. RPC pour réinitialiser le mot de passe d'un prospecteur ───────────────
-- Autorisé pour l'Admin OU le Responsable du prospecteur

DROP FUNCTION IF EXISTS public.admin_reset_prospector_password(text, text);

CREATE OR REPLACE FUNCTION public.admin_reset_prospector_password(
  p_username text,
  p_new_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_caller_role  text;
  v_caller_id    uuid;
  v_user_id      uuid;
  v_email        text;
  v_target_mgr   uuid;
BEGIN
  v_caller_id := auth.uid();
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = v_caller_id;

  IF v_caller_role IS DISTINCT FROM 'admin' AND v_caller_role IS DISTINCT FROM 'responsable' THEN
    RAISE EXCEPTION 'Action non autorisee.';
  END IF;

  p_username := lower(trim(p_username));
  v_email    := p_username || '@m3ak.app';

  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_email) LIMIT 1;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Utilisateur introuvable.';
  END IF;

  -- Si l'appelant est un responsable, vérifier que ce prospecteur fait bien partie de son équipe
  IF v_caller_role = 'responsable' THEN
    SELECT manager_id INTO v_target_mgr FROM public.profiles WHERE id = v_user_id;
    IF v_target_mgr IS DISTINCT FROM v_caller_id THEN
      RAISE EXCEPTION 'Ce prospecteur ne fait pas partie de votre equipe.';
    END IF;
  END IF;

  UPDATE auth.users
  SET encrypted_password = crypt(p_new_password, gen_salt('bf', 10)),
      updated_at = NOW()
  WHERE id = v_user_id;

  DELETE FROM auth.identities WHERE user_id = v_user_id AND provider = 'email';
  INSERT INTO auth.identities (
    id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
  )
  VALUES (
    v_user_id,
    v_user_id,
    v_user_id::text,
    'email',
    jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true, 'provider', 'email'),
    NOW(), NOW(), NOW()
  );

  RETURN jsonb_build_object('success', true);
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.admin_reset_prospector_password TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reset_prospector_password TO service_role;

-- ─── 6. RPC pour mettre à jour les infos d'un prospecteur ─────────────────────
-- Autorisé pour l'Admin OU le Responsable du prospecteur

DROP FUNCTION IF EXISTS public.responsable_update_prospector(uuid, text, text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.responsable_update_prospector(
  p_user_id uuid,
  p_full_name text,
  p_phone text,
  p_wilaya text,
  p_commune text DEFAULT NULL,
  p_status text DEFAULT 'active',
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_caller_role text;
  v_caller_id   uuid;
  v_target_mgr  uuid;
BEGIN
  v_caller_id := auth.uid();
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = v_caller_id;

  IF v_caller_role IS DISTINCT FROM 'admin' AND v_caller_role IS DISTINCT FROM 'responsable' THEN
    RAISE EXCEPTION 'Action non autorisee.';
  END IF;

  -- Si responsable, vérifier qu'il est bien le manager de ce prospecteur
  IF v_caller_role = 'responsable' THEN
    SELECT manager_id INTO v_target_mgr FROM public.profiles WHERE id = p_user_id;
    IF v_target_mgr IS DISTINCT FROM v_caller_id THEN
      RAISE EXCEPTION 'Ce prospecteur ne fait pas partie de votre equipe.';
    END IF;
  END IF;

  UPDATE public.profiles
  SET full_name  = trim(p_full_name),
      phone      = trim(p_phone),
      wilaya     = p_wilaya,
      commune    = p_commune,
      status     = p_status,
      notes      = p_notes,
      updated_at = NOW()
  WHERE id = p_user_id;

  RETURN jsonb_build_object('success', true);
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.responsable_update_prospector TO authenticated;
GRANT EXECUTE ON FUNCTION public.responsable_update_prospector TO service_role;

-- ─── 7. RPC Statistiques des Responsables ─────────────────────────────────────
-- Fournit le détail consolidé par Responsable pour le suivi Admin

DROP FUNCTION IF EXISTS public.get_responsables_stats();

CREATE OR REPLACE FUNCTION public.get_responsables_stats()
RETURNS TABLE (
  responsable_id       uuid,
  responsable_name     text,
  responsable_username text,
  responsable_phone    text,
  responsable_wilaya   text,
  responsable_status   text,
  created_at           timestamptz,
  team_count           bigint,
  assigned_prospects   bigint,
  active_trials        bigint,
  conversions_count    bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
  SELECT
    r.id AS responsable_id,
    r.full_name AS responsable_name,
    r.username AS responsable_username,
    r.phone AS responsable_phone,
    r.wilaya AS responsable_wilaya,
    r.status AS responsable_status,
    r.created_at AS created_at,
    COUNT(DISTINCT team.id) AS team_count,
    COUNT(DISTINCT p.id) AS assigned_prospects,
    COUNT(DISTINCT CASE WHEN p.status = 'trial' THEN p.id END) AS active_trials,
    COUNT(DISTINCT CASE WHEN p.status = 'converted' OR p.finale = 'paid' THEN p.id END) AS conversions_count
  FROM public.profiles r
  LEFT JOIN public.profiles team ON team.manager_id = r.id AND team.role = 'prospector'
  LEFT JOIN public.prospects p ON (p.manager_id = r.id OR p.assigned_to = team.id)
  WHERE r.role = 'responsable'
  GROUP BY r.id, r.full_name, r.username, r.phone, r.wilaya, r.status, r.created_at
  ORDER BY r.created_at DESC;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.get_responsables_stats TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_responsables_stats TO service_role;

-- ─── 8. RPC admin_delete_responsable ──────────────────────────────────────────
-- Supprime un Responsable proprement : libère son équipe et ses listes

DROP FUNCTION IF EXISTS public.admin_delete_responsable(uuid);

CREATE OR REPLACE FUNCTION public.admin_delete_responsable(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_caller_role text;
BEGIN
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Action reservee aux administrateurs.';
  END IF;

  -- 1. Détacher les prospecteurs de son équipe (ils restent actifs sous l'admin direct)
  UPDATE public.profiles
  SET manager_id = NULL, updated_at = NOW()
  WHERE manager_id = p_user_id;

  -- 2. Détacher les prospects confiés à ce manager
  UPDATE public.prospects
  SET manager_id = NULL, updated_at = NOW()
  WHERE manager_id = p_user_id;

  UPDATE public.prospects
  SET assigned_to = NULL, assigned_at = NULL, updated_at = NOW()
  WHERE assigned_to = p_user_id;

  -- 3. Nettoyer les assignations et activités si les tables existent
  BEGIN
    DELETE FROM public.prospect_assignments WHERE prospector_id = p_user_id;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  BEGIN
    DELETE FROM public.prospect_activities WHERE user_id = p_user_id;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  -- 4. Supprimer le profil et l'authentification
  DELETE FROM public.profiles WHERE id = p_user_id;
  DELETE FROM auth.identities WHERE user_id = p_user_id;
  DELETE FROM auth.users WHERE id = p_user_id;

  RETURN jsonb_build_object('success', true, 'deleted_id', p_user_id);
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.admin_delete_responsable TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_responsable TO service_role;

-- ─── 9. RPC responsable_assign_prospects ──────────────────────────────────────
-- Permet à un Responsable d'affecter des prospects de sa liste à un membre de son équipe
-- ou de les désaffecter (remettre en non réparti).
-- L'administrateur peut également utiliser cette fonction pour attribuer n'importe quel prospect.

DROP FUNCTION IF EXISTS public.responsable_assign_prospects(uuid[], uuid);

CREATE OR REPLACE FUNCTION public.responsable_assign_prospects(
  p_prospect_ids  uuid[],
  p_prospector_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_caller_role  text;
  v_caller_id    uuid;
  v_updated_rows int := 0;
BEGIN
  v_caller_id := auth.uid();

  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentification requise.';
  END IF;

  SELECT role INTO v_caller_role FROM public.profiles WHERE id = v_caller_id;

  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION 'Profil utilisateur introuvable.';
  END IF;

  -- 1. Cas : RESPONSABLE
  IF v_caller_role = 'responsable' THEN
    -- Si on assigne à un prospecteur (non null)
    IF p_prospector_id IS NOT NULL THEN
      -- Vérifier que le prospecteur appartient bien à l'équipe de ce responsable
      IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = p_prospector_id
          AND manager_id = v_caller_id
      ) THEN
        RAISE EXCEPTION 'Ce prospecteur ne fait pas partie de votre équipe commerciale.';
      END IF;
    END IF;

    -- Mettre à jour les prospects qui sont confiés à ce responsable (manager_id = v_caller_id)
    UPDATE public.prospects
    SET assigned_to = p_prospector_id,
        assigned_at = CASE WHEN p_prospector_id IS NOT NULL THEN NOW() ELSE NULL END,
        updated_at = NOW()
    WHERE id = ANY(p_prospect_ids)
      AND manager_id = v_caller_id;

    GET DIAGNOSTICS v_updated_rows = ROW_COUNT;

  -- 2. Cas : ADMIN
  ELSIF v_caller_role = 'admin' THEN
    UPDATE public.prospects
    SET assigned_to = p_prospector_id,
        assigned_at = CASE WHEN p_prospector_id IS NOT NULL THEN NOW() ELSE NULL END,
        updated_at = NOW()
    WHERE id = ANY(p_prospect_ids);

    GET DIAGNOSTICS v_updated_rows = ROW_COUNT;

  ELSE
    RAISE EXCEPTION 'Action réservée aux responsables et administrateurs.';
  END IF;

  -- 3. Historique dans prospect_assignments (si la table existe)
  IF p_prospector_id IS NOT NULL AND v_updated_rows > 0 THEN
    BEGIN
      INSERT INTO public.prospect_assignments (prospect_id, prospector_id, assigned_by, assigned_at, notes)
      SELECT pid, p_prospector_id, v_caller_id, NOW(), 'Attribution par le responsable'
      FROM unnest(p_prospect_ids) AS pid;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'updated_count', v_updated_rows,
    'assigned_to', p_prospector_id
  );
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.responsable_assign_prospects TO authenticated;
GRANT EXECUTE ON FUNCTION public.responsable_assign_prospects TO service_role;

-- ─── 10. Mise à jour du Trigger de Permissions sur les Prospects ──────────────
-- Permet au Responsable de modifier et répartir les prospects qui lui sont confiés

CREATE OR REPLACE FUNCTION public.check_prospect_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $fn_body$
DECLARE
  v_caller_role text;
  v_caller_id   uuid;
BEGIN
  -- 1. Si admin : accès total
  IF public.is_admin() THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  v_caller_id := auth.uid();
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = v_caller_id;

  -- 2. Si Responsable
  IF v_caller_role = 'responsable' THEN
    -- Ne peut modifier que les prospects qui sont confiés à son équipe
    IF OLD.manager_id IS DISTINCT FROM v_caller_id THEN
      RAISE EXCEPTION 'Sécurité : vous ne pouvez modifier que les commerces confiés à votre équipe.';
    END IF;

    -- Interdiction de modifier la colonne finale (réservée exclusivement à l admin)
    IF NEW.finale IS DISTINCT FROM OLD.finale THEN
      RAISE EXCEPTION 'Sécurité : la colonne Finale est réservée exclusivement aux administrateurs.';
    END IF;

    -- Interdiction de changer le manager_id
    IF NEW.manager_id IS DISTINCT FROM OLD.manager_id THEN
      RAISE EXCEPTION 'Sécurité : impossible de changer le responsable d un commerce.';
    END IF;

    -- S il assigne à un prospecteur, vérifier qu il fait bien partie de son équipe
    IF NEW.assigned_to IS NOT NULL AND NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = NEW.assigned_to AND manager_id = v_caller_id
      ) THEN
        RAISE EXCEPTION 'Sécurité : vous ne pouvez attribuer des commerces qu aux prospecteurs de votre équipe.';
      END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  -- 3. Si Prospecteur (règle standard)
  IF OLD.assigned_to IS DISTINCT FROM v_caller_id THEN
    RAISE EXCEPTION 'Sécurité : vous ne pouvez modifier que les commerces qui vous sont attribués.';
  END IF;

  IF NEW.finale IS DISTINCT FROM OLD.finale THEN
    RAISE EXCEPTION 'Sécurité : la colonne Finale est réservée exclusivement aux administrateurs.';
  END IF;

  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    RAISE EXCEPTION 'Sécurité : la réattribution est réservée exclusivement aux administrateurs et responsables.';
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$fn_body$;

DROP TRIGGER IF EXISTS trg_prospect_permissions ON public.prospects;
CREATE TRIGGER trg_prospect_permissions
  BEFORE UPDATE ON public.prospects
  FOR EACH ROW EXECUTE FUNCTION public.check_prospect_permissions();

-- ─── 11. Sécurité RLS sur la table prospects ──────────────────────────────────

ALTER TABLE public.prospects ENABLE ROW LEVEL SECURITY;

-- Politique Admin : accès total (utilise public.is_admin() security definer sans recursion)
DROP POLICY IF EXISTS "prospects_admin_full_access" ON public.prospects;
DROP POLICY IF EXISTS "prospects_admin_all" ON public.prospects;
CREATE POLICY "prospects_admin_full_access" ON public.prospects
  FOR ALL
  TO authenticated
  USING (
    public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
  );

-- Politique Responsable : accès aux prospects qui lui sont confiés ou à son équipe
DROP POLICY IF EXISTS "prospects_responsable_access" ON public.prospects;
CREATE POLICY "prospects_responsable_access" ON public.prospects
  FOR ALL
  TO authenticated
  USING (
    manager_id = auth.uid()
    OR assigned_to IN (SELECT id FROM public.profiles WHERE manager_id = auth.uid())
    OR public.is_admin()
  )
  WITH CHECK (
    manager_id = auth.uid()
    OR assigned_to IN (SELECT id FROM public.profiles WHERE manager_id = auth.uid())
    OR public.is_admin()
  );

-- Politique Prospecteur : lecture et modification de ses propres prospects uniquement
DROP POLICY IF EXISTS "prospects_prospector_own" ON public.prospects;
CREATE POLICY "prospects_prospector_own" ON public.prospects
  FOR SELECT
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR manager_id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "prospects_prospector_update_own" ON public.prospects;
CREATE POLICY "prospects_prospector_update_own" ON public.prospects
  FOR UPDATE
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR manager_id = auth.uid()
    OR public.is_admin()
  )
  WITH CHECK (
    assigned_to = auth.uid()
    OR manager_id = auth.uid()
    OR public.is_admin()
  );


