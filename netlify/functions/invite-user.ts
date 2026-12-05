import { createClient } from '@supabase/supabase-js';

/**
 * Server-Side Netlify Function: /.netlify/functions/invite-user
 *
 * SECURITY:
 * - Uses SUPABASE_SERVICE_ROLE_KEY strictly on the server (NEVER in VITE_* browser env).
 * - Verifies the caller's JWT and confirms `public.user_roles.role === 'super_admin'`.
 */
export const handler = async (event: {
  httpMethod: string;
  headers: Record<string, string | undefined>;
  body: string | null;
}) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: 'Server environment variables SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not configured in Netlify.',
      }),
    };
  }

  const authHeader = event.headers.authorization || event.headers.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Missing Authorization bearer token.' }) };
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Verify caller JWT
  const { data: callerData, error: callerErr } = await supabaseAdmin.auth.getUser(token);
  if (callerErr || !callerData.user) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Invalid or expired session token.' }) };
  }

  // 2. Verify caller is super_admin in public.user_roles
  const { data: roleRow } = await supabaseAdmin
    .from('user_roles')
    .select('role')
    .eq('user_id', callerData.user.id)
    .maybeSingle();

  if (roleRow?.role !== 'super_admin') {
    return { statusCode: 403, body: JSON.stringify({ error: 'Only a Super Admin can invite team members.' }) };
  }

  // 3. Validate payload
  let payload: {
    email?: string;
    full_name?: string;
    department?: string;
    designation?: string;
    role?: string;
  };
  try {
    payload = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON request body.' }) };
  }

  const email = (payload.email || '').trim().toLowerCase();
  const fullName = (payload.full_name || '').trim();
  const role = payload.role || 'employee';

  if (!email || !fullName || !['super_admin', 'manager', 'employee'].includes(role)) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Valid email, full_name, and role are required.' }) };
  }

  // 4. Send Supabase Auth invitation email
  const { data: invited, error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(
    email,
    { data: { full_name: fullName } }
  );

  if (inviteErr || !invited.user) {
    return { statusCode: 400, body: JSON.stringify({ error: inviteErr?.message || 'Unable to invite user.' }) };
  }

  // 5. Assign RBAC role + employee record + audit log
  const empCode = `EQW-${Math.floor(1000 + Math.random() * 9000)}`;
  await Promise.all([
    supabaseAdmin.from('user_roles').upsert(
      { user_id: invited.user.id, role, assigned_by: callerData.user.id },
      { onConflict: 'user_id' }
    ),
    supabaseAdmin.from('employees').insert({
      profile_id: invited.user.id,
      employee_code: empCode,
      full_name: fullName,
      email,
      department: payload.department || 'Operations',
      designation: payload.designation || 'Associate',
      status: 'active',
    }),
    supabaseAdmin.from('activity_logs').insert({
      actor_id: callerData.user.id,
      action: 'team.user_invited',
      entity_type: 'employee',
      entity_id: invited.user.id,
      metadata: { email, role },
    }),
  ]);

  return {
    statusCode: 200,
    body: JSON.stringify({ success: true, user_id: invited.user.id, employee_code: empCode }),
  };
};
