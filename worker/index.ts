/**
 * Eqawings Cloudflare Worker — Automated Payment Gateway, LMS Classroom API,
 * Anti-Piracy Verified Access & Zoom Auto-Recording Webhook
 *
 * Cloudflare Worker Secrets / Variables:
 * - VITE_SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY (Encrypted)
 * - RAZORPAY_KEY_ID           (e.g. rzp_live_... or rzp_test_...)
 * - RAZORPAY_KEY_SECRET       (Encrypted)
 * - ZOOM_WEBHOOK_SECRET_TOKEN (Optional Encrypted — enables automatic Zoom recording sync)
 */

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  VITE_SUPABASE_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  ZOOM_WEBHOOK_SECRET_TOKEN?: string;
}

const SERVER_COURSES: Record<string, { name: string; amountInr: number }> = {
  'free-class': { name: 'FREE CLASS', amountInr: 0 },
  eqafinity: { name: 'EQAFINITY', amountInr: 12999 },
  'eqafinity-pro': { name: 'EQAFINITY PRO', amountInr: 18999 },
  'scalping-masterpro': { name: 'SCALPING MASTERPRO', amountInr: 5999 },
  investero: { name: 'INVESTERO', amountInr: 5999 },
};

const json = (data: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

async function hmacSha256Hex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getSupabaseConfig(env: Env) {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  return { url, serviceKey, headers };
}

async function handleCreateOrder(request: Request, env: Env): Promise<Response> {
  const { url: sbUrl, serviceKey, headers: sbHeaders } = getSupabaseConfig(env);
  if (!sbUrl || !serviceKey) {
    return json({ error: 'Server Supabase configuration is missing.' }, 500);
  }

  let body: { courseId?: string; name?: string; email?: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request payload.' }, 400);
  }

  const courseId = (body.courseId || '').trim();
  const course = SERVER_COURSES[courseId];
  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const phone = (body.phone || '').trim();

  if (!course || name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Please provide valid course, name, email, and mobile number.' }, 400);
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return json({ error: 'Please enter a valid 10 to 15 digit mobile number.' }, 400);
  }

  const orderCode = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
  const accessToken = crypto.randomUUID();

  if (course.amountInr === 0) {
    await Promise.all([
      fetch(`${sbUrl}/rest/v1/course_orders`, {
        method: 'POST',
        headers: sbHeaders,
        body: JSON.stringify({
          order_code: orderCode,
          course_id: courseId,
          course_name: course.name,
          amount_inr: 0,
          customer_name: name,
          customer_email: email,
          customer_phone: phone,
          payment_provider: 'free',
          payment_status: 'paid',
          access_token: accessToken,
        }),
      }),
      fetch(`${sbUrl}/rest/v1/leads`, {
        method: 'POST',
        headers: sbHeaders,
        body: JSON.stringify({
          reference_code: orderCode,
          name,
          email,
          phone,
          service_interest: `Trading — ${course.name} (FREE)`,
          source: 'Trading Free Class',
          status: 'won',
          notes: `Auto-enrolled free class (${orderCode})`,
        }),
      }),
    ]);

    return json({ free: true, orderCode, accessToken });
  }

  const rzpKeyId = (env.RAZORPAY_KEY_ID || '').trim();
  const rzpKeySecret = (env.RAZORPAY_KEY_SECRET || '').trim();
  if (!rzpKeyId || !rzpKeySecret) {
    return json(
      {
        error:
          'Razorpay keys (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) are not configured in Cloudflare Settings -> Variables and Secrets yet.',
      },
      503
    );
  }

  const amountPaise = course.amountInr * 100;
  const rzpAuth = btoa(`${rzpKeyId}:${rzpKeySecret}`);
  const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${rzpAuth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: orderCode,
      notes: { course_id: courseId, course_name: course.name, customer_email: email },
    }),
  });

  const rzpOrder = (await rzpResp.json()) as { id?: string; error?: { description?: string } };
  if (!rzpResp.ok || !rzpOrder.id) {
    return json({ error: rzpOrder.error?.description || 'Failed to create Razorpay order.' }, 502);
  }

  await Promise.all([
    fetch(`${sbUrl}/rest/v1/course_orders`, {
      method: 'POST',
      headers: sbHeaders,
      body: JSON.stringify({
        order_code: orderCode,
        course_id: courseId,
        course_name: course.name,
        amount_inr: course.amountInr,
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
        payment_provider: 'razorpay',
        payment_status: 'pending',
        razorpay_order_id: rzpOrder.id,
        access_token: accessToken,
      }),
    }),
    fetch(`${sbUrl}/rest/v1/leads`, {
      method: 'POST',
      headers: sbHeaders,
      body: JSON.stringify({
        reference_code: orderCode,
        name,
        email,
        phone,
        service_interest: `Trading — ${course.name} (₹${course.amountInr.toLocaleString('en-IN')})`,
        source: 'Trading Checkout',
        status: 'new',
        notes: `Razorpay Order ${rzpOrder.id}`,
      }),
    }),
  ]);

  return json({
    free: false,
    keyId: rzpKeyId,
    razorpayOrderId: rzpOrder.id,
    amountPaise,
    amountInr: course.amountInr,
    courseName: course.name,
    orderCode,
  });
}

async function handleVerifyPayment(request: Request, env: Env): Promise<Response> {
  const { url: sbUrl, serviceKey, headers: sbHeaders } = getSupabaseConfig(env);
  const rzpKeySecret = (env.RAZORPAY_KEY_SECRET || '').trim();

  if (!sbUrl || !serviceKey || !rzpKeySecret) {
    return json({ error: 'Server payment verification keys are not configured.' }, 500);
  }

  let body: {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid verification payload.' }, 400);
  }

  const rzpOrderId = (body.razorpay_order_id || '').trim();
  const rzpPaymentId = (body.razorpay_payment_id || '').trim();
  const rzpSignature = (body.razorpay_signature || '').trim();

  if (!rzpOrderId || !rzpPaymentId || !rzpSignature) {
    return json({ error: 'Missing Razorpay verification parameters.' }, 400);
  }

  const expectedSig = await hmacSha256Hex(`${rzpOrderId}|${rzpPaymentId}`, rzpKeySecret);
  if (expectedSig !== rzpSignature) {
    return json({ error: 'Payment signature verification failed.' }, 400);
  }

  const orderRes = await fetch(
    `${sbUrl}/rest/v1/course_orders?razorpay_order_id=eq.${encodeURIComponent(rzpOrderId)}&select=*`,
    { headers: sbHeaders }
  );
  const rows = (await orderRes.json()) as {
    id: string;
    order_code: string;
    course_id: string;
    course_name: string;
    amount_inr: number;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    payment_status: string;
    access_token: string;
  }[];

  const order = rows[0];
  if (!order) return json({ error: 'Order record not found.' }, 404);

  if (order.payment_status !== 'paid') {
    await Promise.all([
      fetch(`${sbUrl}/rest/v1/course_orders?id=eq.${order.id}`, {
        method: 'PATCH',
        headers: sbHeaders,
        body: JSON.stringify({
          payment_status: 'paid',
          razorpay_payment_id: rzpPaymentId,
          payment_reference: rzpPaymentId,
        }),
      }),
      fetch(`${sbUrl}/rest/v1/leads?reference_code=eq.${encodeURIComponent(order.order_code)}`, {
        method: 'PATCH',
        headers: sbHeaders,
        body: JSON.stringify({
          status: 'won',
          notes: `Verified Razorpay Payment ${rzpPaymentId}`,
        }),
      }),
      fetch(`${sbUrl}/rest/v1/customers`, {
        method: 'POST',
        headers: sbHeaders,
        body: JSON.stringify({
          full_name: order.customer_name,
          email: order.customer_email,
          phone: order.customer_phone,
          vertical: 'Trading & Financial Knowledge',
          status: 'active',
          notes: `Enrolled in ${order.course_name} (${order.order_code}, Payment ${rzpPaymentId})`,
        }),
      }),
      fetch(`${sbUrl}/rest/v1/transactions`, {
        method: 'POST',
        headers: sbHeaders,
        body: JSON.stringify({
          type: 'income',
          category: 'Trading & Financial Knowledge',
          amount: Number(order.amount_inr),
          description: `${order.course_name} — ${order.customer_name} (${order.order_code})`,
          transaction_date: new Date().toISOString().slice(0, 10),
          payment_method: 'Razorpay',
          reference_number: rzpPaymentId,
        }),
      }),
    ]);
  }

  return json({
    verified: true,
    accessToken: order.access_token,
    orderCode: order.order_code,
    courseName: order.course_name,
  });
}

async function handleVerifyAccess(request: Request, env: Env): Promise<Response> {
  const { url: sbUrl, serviceKey, headers: sbHeaders } = getSupabaseConfig(env);
  if (!sbUrl || !serviceKey) return json({ error: 'Server not configured.' }, 500);

  const reqUrl = new URL(request.url);
  const token = (reqUrl.searchParams.get('token') || '').trim();
  if (!token) return json({ error: 'Access token is required.' }, 400);

  const orderRes = await fetch(
    `${sbUrl}/rest/v1/course_orders?access_token=eq.${encodeURIComponent(token)}&payment_status=eq.paid&select=*`,
    { headers: sbHeaders }
  );
  const orders = (await orderRes.json()) as {
    order_code: string;
    course_id: string;
    course_name: string;
    amount_inr: number;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    payment_reference: string | null;
    created_at: string;
  }[];

  const order = orders[0];
  if (!order) return json({ error: 'Invalid or unpaid access link.' }, 403);

  // Fetch private delivery links, sections, lessons, and student's doubts in parallel
  const [cmsRes, secRes, lesRes, doubtRes] = await Promise.all([
    fetch(`${sbUrl}/rest/v1/website_content?section_key=eq.course_access_links&select=content`, {
      headers: sbHeaders,
    }),
    fetch(
      `${sbUrl}/rest/v1/course_sections?course_id=eq.${encodeURIComponent(order.course_id)}&order=display_order.asc`,
      { headers: sbHeaders }
    ),
    fetch(
      `${sbUrl}/rest/v1/course_lessons?course_id=eq.${encodeURIComponent(order.course_id)}&order=display_order.asc,created_at.desc`,
      { headers: sbHeaders }
    ),
    fetch(
      `${sbUrl}/rest/v1/course_doubts?course_id=eq.${encodeURIComponent(order.course_id)}&order_code=eq.${encodeURIComponent(order.order_code)}&order=created_at.desc`,
      { headers: sbHeaders }
    ),
  ]);

  const cmsRows = (await cmsRes.json()) as { content?: Record<string, Record<string, string>> }[];
  const sections = await secRes.json();
  const lessons = await lesRes.json();
  const doubts = await doubtRes.json();

  const courseAccess = cmsRows[0]?.content?.[order.course_id] || {
    communityUrl: '',
    liveClassUrl: '',
    materialsUrl: '',
    welcomeNote: `Welcome to ${order.course_name}! Your enrollment is confirmed.`,
  };

  return json({
    valid: true,
    order: {
      orderCode: order.order_code,
      courseId: order.course_id,
      courseName: order.course_name,
      amountInr: Number(order.amount_inr),
      customerName: order.customer_name,
      customerEmail: order.customer_email,
      customerPhone: order.customer_phone,
      paymentId: order.payment_reference || 'FREE-ENROLLMENT',
      date: order.created_at,
    },
    access: courseAccess,
    sections: Array.isArray(sections) ? sections : [],
    lessons: Array.isArray(lessons) ? lessons : [],
    doubts: Array.isArray(doubts) ? doubts : [],
  });
}

async function handleSubmitDoubt(request: Request, env: Env): Promise<Response> {
  const { url: sbUrl, serviceKey, headers: sbHeaders } = getSupabaseConfig(env);
  if (!sbUrl || !serviceKey) return json({ error: 'Server not configured.' }, 500);

  let body: { accessToken?: string; lessonTitle?: string; question?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }

  const token = (body.accessToken || '').trim();
  const question = (body.question || '').trim();
  if (!token || question.length < 3) {
    return json({ error: 'Please enter a valid doubt question.' }, 400);
  }

  const orderRes = await fetch(
    `${sbUrl}/rest/v1/course_orders?access_token=eq.${encodeURIComponent(token)}&payment_status=eq.paid&select=*`,
    { headers: sbHeaders }
  );
  const orders = (await orderRes.json()) as {
    order_code: string;
    course_id: string;
    customer_name: string;
    customer_email: string;
  }[];
  const order = orders[0];
  if (!order) return json({ error: 'Unauthorized access token.' }, 403);

  const insertRes = await fetch(`${sbUrl}/rest/v1/course_doubts`, {
    method: 'POST',
    headers: { ...sbHeaders, Prefer: 'return=representation' },
    body: JSON.stringify({
      course_id: order.course_id,
      order_code: order.order_code,
      student_name: order.customer_name,
      student_email: order.customer_email,
      lesson_title: (body.lessonTitle || 'General Doubt').trim(),
      question,
      status: 'open',
    }),
  });
  const created = await insertRes.json();
  return json({ success: true, doubt: Array.isArray(created) ? created[0] : created });
}

/**
 * Automatic Zoom Cloud Recording Webhook (POST /api/zoom-webhook)
 * When a Zoom Live Class finishes, Zoom sends `recording.completed`.
 * We match the Zoom meeting topic (e.g. "[EQAFINITY PRO] Live Session") to the course
 * and automatically add the recorded lecture under "Recorded Live Classes (Zoom)"!
 */
async function handleZoomWebhook(request: Request, env: Env): Promise<Response> {
  const rawBody = await request.text();
  let payload: {
    event?: string;
    payload?: {
      plainToken?: string;
      object?: {
        id?: string | number;
        topic?: string;
        duration?: number;
        share_url?: string;
        recording_files?: { file_type?: string; play_url?: string; status?: string }[];
      };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Invalid Zoom payload.' }, 400);
  }

  const zoomSecret = (env.ZOOM_WEBHOOK_SECRET_TOKEN || '').trim();

  // 1. Zoom Endpoint URL Validation challenge
  if (payload.event === 'endpoint.url_validation' && payload.payload?.plainToken) {
    if (!zoomSecret) return json({ error: 'ZOOM_WEBHOOK_SECRET_TOKEN not set.' }, 500);
    const encryptedToken = await hmacSha256Hex(payload.payload.plainToken, zoomSecret);
    return json({
      plainToken: payload.payload.plainToken,
      encryptedToken,
    });
  }

  // 2. Verify Zoom webhook signature if secret is configured
  if (zoomSecret) {
    const timestamp = request.headers.get('x-zm-request-timestamp') || '';
    const signature = request.headers.get('x-zm-signature') || '';
    const expected = `v0=${await hmacSha256Hex(`v0:${timestamp}:${rawBody}`, zoomSecret)}`;
    if (signature !== expected) {
      return json({ error: 'Invalid Zoom webhook signature.' }, 401);
    }
  }

  // 3. Auto-publish completed Zoom recording into the course's Recorded section
  if (payload.event === 'recording.completed' && payload.payload?.object) {
    const { url: sbUrl, serviceKey, headers: sbHeaders } = getSupabaseConfig(env);
    if (!sbUrl || !serviceKey) return json({ error: 'Supabase not configured.' }, 500);

    const obj = payload.payload.object;
    const topic = (obj.topic || 'Zoom Live Class Recording').trim();
    const lowerTopic = topic.toLowerCase();

    // Detect target course from Zoom meeting title
    let courseId = 'eqafinity';
    if (lowerTopic.includes('pro')) courseId = 'eqafinity-pro';
    else if (lowerTopic.includes('scalp')) courseId = 'scalping-masterpro';
    else if (lowerTopic.includes('invest')) courseId = 'investero';
    else if (lowerTopic.includes('free')) courseId = 'free-class';

    const mp4File = (obj.recording_files || []).find(
      (f) => f.file_type === 'MP4' && f.play_url
    );
    const recordingUrl = mp4File?.play_url || obj.share_url || '';

    if (recordingUrl) {
      // Find the "Recorded" section for this course (or fallback to last section)
      const secRes = await fetch(
        `${sbUrl}/rest/v1/course_sections?course_id=eq.${encodeURIComponent(courseId)}&order=display_order.desc`,
        { headers: sbHeaders }
      );
      const secs = (await secRes.json()) as { id: string; title: string }[];
      const targetSection =
        secs.find((s) => s.title.toLowerCase().includes('recorded')) || secs[0];

      if (targetSection) {
        await fetch(`${sbUrl}/rest/v1/course_lessons`, {
          method: 'POST',
          headers: sbHeaders,
          body: JSON.stringify({
            course_id: courseId,
            section_id: targetSection.id,
            title: topic,
            description: `Automatically synced from Zoom live class on ${new Date().toLocaleDateString('en-IN')}.`,
            lesson_type: 'zoom_recording',
            video_url: recordingUrl,
            duration_label: obj.duration ? `${obj.duration} min` : 'Recorded Session',
            zoom_meeting_id: String(obj.id || ''),
            display_order: 99,
          }),
        });
      }
    }
  }

  return json({ received: true });
}

async function handleInviteUser(request: Request, env: Env): Promise<Response> {
  const { url: sbUrl, serviceKey, headers: sbHeaders } = getSupabaseConfig(env);
  if (!sbUrl || !serviceKey) return json({ error: 'Supabase server secrets not configured.' }, 500);

  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return json({ error: 'Missing Authorization token.' }, 401);

  const callerResp = await fetch(`${sbUrl}/auth/v1/user`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${token}` },
  });
  if (!callerResp.ok) return json({ error: 'Invalid session token.' }, 401);
  const caller = (await callerResp.json()) as { id?: string };
  if (!caller.id) return json({ error: 'Unauthorized.' }, 401);

  const roleResp = await fetch(
    `${sbUrl}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(caller.id)}&select=role`,
    { headers: sbHeaders }
  );
  const roleRows = (await roleResp.json()) as { role?: string }[];
  if (roleRows[0]?.role !== 'super_admin') {
    return json({ error: 'Only a Super Admin can invite team members.' }, 403);
  }

  const payload = (await request.json()) as {
    email?: string;
    full_name?: string;
    department?: string;
    designation?: string;
    role?: string;
  };
  const email = (payload.email || '').trim().toLowerCase();
  const fullName = (payload.full_name || '').trim();
  const role = payload.role || 'employee';

  const inviteResp = await fetch(`${sbUrl}/auth/v1/invite`, {
    method: 'POST',
    headers: sbHeaders,
    body: JSON.stringify({ email, data: { full_name: fullName } }),
  });
  const invited = (await inviteResp.json()) as { id?: string; msg?: string };
  if (!inviteResp.ok || !invited.id) {
    return json({ error: invited.msg || 'Invite failed.' }, 400);
  }

  const empCode = `EQW-${Math.floor(1000 + Math.random() * 9000)}`;
  await Promise.all([
    fetch(`${sbUrl}/rest/v1/user_roles?on_conflict=user_id`, {
      method: 'POST',
      headers: { ...sbHeaders, Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ user_id: invited.id, role, assigned_by: caller.id }),
    }),
    fetch(`${sbUrl}/rest/v1/employees`, {
      method: 'POST',
      headers: sbHeaders,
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
  ]);

  return json({ success: true, user_id: invited.id, employee_code: empCode });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/create-order' && request.method === 'POST') {
      return handleCreateOrder(request, env);
    }
    if (url.pathname === '/api/verify-payment' && request.method === 'POST') {
      return handleVerifyPayment(request, env);
    }
    if (url.pathname === '/api/verify-access' && request.method === 'GET') {
      return handleVerifyAccess(request, env);
    }
    if (url.pathname === '/api/submit-doubt' && request.method === 'POST') {
      return handleSubmitDoubt(request, env);
    }
    if (url.pathname === '/api/zoom-webhook' && request.method === 'POST') {
      return handleZoomWebhook(request, env);
    }
    if (url.pathname === '/api/invite-user' && request.method === 'POST') {
      return handleInviteUser(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
