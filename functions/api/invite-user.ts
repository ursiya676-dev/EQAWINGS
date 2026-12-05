/**
 * Cloudflare Pages Function: POST /api/invite-user
 *
 * SECURITY:
 * - Runs on Cloudflare Edge using SUPABASE_SERVICE_ROLE_KEY stored ONLY in
 *   Cloudflare Pages Environment Variables (Encrypted/Secret).
 * - Verifies caller JWT and confirms `public.user_roles.role === 'super_admin'`.
 */

interface Env {
  VITE_SUPABASE_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const { request, env } = context;
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      {
        error:
          'Cloudflare Environment Variables (VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) are not configured.',
      },
      500
    );
  }

  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return jsonResponse({ error: 'Missing Authorization bearer token.' }, 401);
  }

  const serviceHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json',
  };

  // 1. Verify caller JWT via Supabase Auth
  const callerResp = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!callerResp.ok) {
    return jsonResponse({ error: 'Invalid or expired session token.' }, 401);
  }
  const caller = (await callerResp.json()) as { id?: string };
  if (!caller.id) {
    return jsonResponse({ error: 'Unable to resolve caller identity.' }, 401);
  }

  // 2. Confirm caller is super_admin in public.user_roles
  const roleResp = await fetch(
    `${supabaseUrl}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(caller.id)}&select=role`,
    { headers: serviceHeaders }
  );
  const roleRows = (await roleResp.json()) as { role?: string }[];
  if (!Array.isArray(roleRows) || roleRows[0]?.role !== 'super_admin') {
    return jsonResponse({ error: 'Only a Super Admin can invite team members.' }, 403);
  }

  // 3. Parse & validate request body
  let payload: {
    email?: string;
    full_name?: string;
    department?: string;
    designation?: string;
    role?: string;
  };
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const email = (payload.email || '').trim().toLowerCase();
  const fullName = (payload.full_name || '').trim();
  const role = payload.role || 'employee';

  if (!email || !fullName || !['super_admin', 'manager', 'employee'].includes(role)) {
    return jsonResponse({ error: 'Valid email, full_name, and role are required.' }, 400);
  }

  // 4. Invite user via Supabase Auth Admin API
  const inviteResp = await fetch(`${supabaseUrl}/auth/v1/invite`, {
    method: 'POST',
    headers: serviceHeaders,
    body: JSON.stringify({
      email,
      data: { full_name: fullName },
    }),
  });
  const invited = (await inviteResp.json()) as { id?: string; msg?: string; error_description?: string };
  if (!inviteResp.ok || !invited.id) {
    return jsonResponse(
      { error: invited.msg || invited.error_description || 'Unable to send invite.' },
      400
    );
  }

  // 5. Assign role, create employee row & log audit event
  const empCode = `EQW-${Math.floor(1000 + Math.random() * 9000)}`;
  await Promise.all([
    fetch(`${supabaseUrl}/rest/v1/user_roles?on_conflict=user_id`, {
      method: 'POST',
      headers: { ...serviceHeaders, Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ user_id: invited.id, role, assigned_by: caller.id }),
    }),
    fetch(`${supabaseUrl}/rest/v1/employees`, {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({
        profile_id: invited.id,
        employee_code: empCode,
        full_name: fullName,
        email,
        department: payload.department || 'Operations',
        designation: payload.designation || 'Associate',
        status: 'active',
      }),
    }),
    fetch(`${supabaseUrl}/rest/v1/activity_logs`, {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({
        actor_id: caller.id,
        action: 'team.user_invited',
        entity_type: 'employee',
        entity_id: invited.id,
        metadata: { email, role },
      }),
    }),
  ]);

  return jsonResponse({ success: true, user_id: invited.id, employee_code: empCode }, 200);
};
