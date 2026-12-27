import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://alla83239-coder.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const origin = req.headers.get("origin") || "";
  if (origin && origin !== "https://alla83239-coder.github.io") {
    return json({ error: "Origin not allowed" }, 403);
  }

  const url = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const authorization = req.headers.get("authorization") || "";
  if (!url || !anonKey || !serviceKey || !authorization.startsWith("Bearer ")) {
    return json({ error: "Server configuration or authorization is missing" }, 500);
  }

  const callerClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } }
  });
  const token = authorization.replace(/^Bearer\s+/i, "");
  const { data: userData, error: userError } = await callerClient.auth.getUser(token);
  if (userError || !userData.user) return json({ error: "Authentication required" }, 401);

  const { data: callerProfile, error: profileError } = await callerClient
    .schema("okpt").from("profiles")
    .select("id,role,is_active")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError || !callerProfile || callerProfile.role !== "admin" || !callerProfile.is_active) {
    return json({ error: "Administrator access required" }, 403);
  }

  let payload: { staff_id?: string; email?: string };
  try { payload = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const staffId = String(payload.staff_id || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  if (!staffId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Select an employee and enter a valid work email" }, 400);
  }

  const adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: staff, error: staffError } = await adminClient
    .schema("okpt").from("staff_directory")
    .select("id,full_name,role,department_id,auth_user_id,profile_id,is_active")
    .eq("id", staffId).maybeSingle();

  if (staffError || !staff || !staff.is_active) return json({ error: "Active employee card not found" }, 404);
  if (staff.auth_user_id || staff.profile_id) return json({ error: "This employee already has a linked account" }, 409);

  const permittedRoles = new Set([
    "admin","department_head","department_curator","deputy_director_education",
    "pedagogical_psychologist","pedagogical_organizer","class_leader","social_pedagogue"
  ]);
  if (!permittedRoles.has(staff.role)) return json({ error: "Employee role is not permitted for portal access" }, 422);
  if (["class_leader","department_head","department_curator"].includes(staff.role) && !staff.department_id) {
    return json({ error: "Employee card has no department assigned" }, 422);
  }

  // Use the project's configured Site URL so the invitation cannot fail
  // merely because a custom callback URL is not on the Auth redirect allowlist.
  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { full_name: staff.full_name }
  });
  if (inviteError || !inviteData.user) return json({ error: inviteError?.message || "Invitation failed" }, 400);

  const invitedUserId = inviteData.user.id;
  const { error: newProfileError } = await adminClient.schema("okpt").from("profiles").insert({
    id: invitedUserId,
    full_name: staff.full_name,
    role: staff.role,
    department_id: staff.department_id,
    is_active: true
  });

  if (newProfileError) {
    await adminClient.auth.admin.deleteUser(invitedUserId);
    return json({ error: "Account was not provisioned: " + newProfileError.message }, 500);
  }

  const { error: linkError } = await adminClient.schema("okpt").from("staff_directory").update({
    auth_user_id: invitedUserId,
    profile_id: invitedUserId,
    updated_at: new Date().toISOString()
  }).eq("id", staff.id);

  if (linkError) {
    await adminClient.schema("okpt").from("profiles").delete().eq("id", invitedUserId);
    await adminClient.auth.admin.deleteUser(invitedUserId);
    return json({ error: "Account could not be linked to employee card: " + linkError.message }, 500);
  }

  return json({ success: true, message: "Invitation sent", staff_name: staff.full_name, email, role: staff.role });
});