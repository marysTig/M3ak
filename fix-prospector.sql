DROP FUNCTION IF EXISTS public.admin_create_prospector(text, text, text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.admin_create_prospector(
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
  SELECT role INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Action reservee aux administrateurs.';
  END IF;

  p_username := lower(trim(p_username));
  IF length(p_username) < 3 THEN
    RAISE EXCEPTION 'Le nom utilisateur doit comporter au moins 3 caracteres.';
  END IF;

  v_email := p_username || '@m3ak.app';
  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_email) LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    UPDATE auth.users
    SET encrypted_password = crypt(p_password, gen_salt('bf', 10)),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        raw_user_meta_data = jsonb_build_object(
          'full_name', p_full_name, 'username', p_username,
          'role', 'prospector', 'phone', p_phone,
          'wilaya', p_wilaya, 'commune', p_commune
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
      jsonb_build_object('full_name', p_full_name, 'username', p_username, 'role', 'prospector', 'phone', p_phone, 'wilaya', p_wilaya, 'commune', p_commune),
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

  INSERT INTO public.profiles (id, full_name, username, role, phone, wilaya, commune, notes, status, created_at, updated_at)
  VALUES (v_user_id, p_full_name, p_username, 'prospector', p_phone, p_wilaya, p_commune, p_notes, 'active', NOW(), NOW())
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name, username = EXCLUDED.username, role = 'prospector',
    phone = EXCLUDED.phone, wilaya = EXCLUDED.wilaya, commune = EXCLUDED.commune,
    notes = EXCLUDED.notes, status = 'active', updated_at = NOW();

  RETURN jsonb_build_object('success', true, 'user_id', v_user_id, 'username', p_username);
END;
$fn_body$;

GRANT EXECUTE ON FUNCTION public.admin_create_prospector TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_prospector TO service_role;

