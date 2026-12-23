import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing authorization header" }, 401);

    const callerClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await callerClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "جلسة المدير غير صالحة. سجّل الدخول مرة أخرى." }, 401);

    const adminClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: adminProfile, error: profileError } = await adminClient
      .from("staff_profiles").select("role,active").eq("user_id", authData.user.id).maybeSingle();
    if (profileError) return json({ error: "تعذر التحقق من صلاحيات المدير: " + profileError.message }, 500);
    if (!adminProfile?.active || adminProfile.role !== "admin") return json({ error: "غير مصرح. يلزم حساب مدير نشط." }, 403);

    const body = await req.json();
    const action = body?.action;

    if (action === "create") {
      const full_name = String(body.full_name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (!full_name || !email || password.length < 8) return json({ error: "الاسم والبريد وكلمة مرور من 8 أحرف مطلوبة." }, 400);
      const { data, error } = await adminClient.auth.admin.createUser({ email, password, email_confirm: true });
      if (error || !data.user) return json({ error: error?.message || "تعذر إنشاء مستخدم الدخول." }, 400);
      const { error: insertError } = await adminClient.from("staff_profiles").insert({
        user_id: data.user.id, full_name, role: "reception", active: true
      });
      if (insertError) {
        await adminClient.auth.admin.deleteUser(data.user.id);
        return json({ error: "تم إنشاء مستخدم الدخول لكن تعذر إنشاء ملف الموظفة: " + insertError.message }, 500);
      }
      return json({ success: true, user_id: data.user.id, message: "تم إنشاء حساب موظفة الاستقبال." });
    }

    const userId = String(body.user_id || "");
    if (!userId) return json({ error: "معرّف الموظفة مطلوب." }, 400);
    const { data: target, error: targetError } = await adminClient.from("staff_profiles")
      .select("user_id,role").eq("user_id", userId).maybeSingle();
    if (targetError) return json({ error: targetError.message }, 500);
    if (!target || target.role !== "reception") return json({ error: "حساب موظفة الاستقبال غير موجود." }, 404);

    if (action === "set_active") {
      const active = Boolean(body.active);
      const { error } = await adminClient.from("staff_profiles").update({ active }).eq("user_id", userId);
      if (error) return json({ error: error.message }, 500);
      return json({ success: true, message: active ? "تم تفعيل الحساب." : "تم إيقاف الحساب." });
    }
    if (action === "update_email") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!email) return json({ error: "اكتب البريد الإلكتروني الجديد." }, 400);
      const { error } = await adminClient.auth.admin.updateUserById(userId, { email, email_confirm: true });
      if (error) return json({ error: error.message }, 400);
      return json({ success: true, message: "تم تحديث البريد الإلكتروني." });
    }
    if (action === "reset_password") {
      const password = String(body.password || "");
      if (password.length < 8) return json({ error: "كلمة المرور يجب ألا تقل عن 8 أحرف." }, 400);
      const { error } = await adminClient.auth.admin.updateUserById(userId, { password });
      if (error) return json({ error: error.message }, 400);
      return json({ success: true, message: "تم تغيير كلمة المرور." });
    }
    return json({ error: "عملية غير مدعومة." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected server error" }, 500);
  }
});