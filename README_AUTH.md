# إعداد تسجيل الدخول وحفظ السجل

1. افتح Supabase Dashboard → SQL Editor، وشغّل ملف `supabase/migrations/20261228_create_conversations.sql`.
2. فعّل Email provider من Authentication → Providers.
3. أضف `https://mohr74.github.io/sanad/` إلى Site URL وإلى قائمة Redirect URLs في Authentication → URL Configuration.

واجهة الحسابات تعمل عبر البريد الإلكتروني وكلمة المرور. تُحفظ المحادثات في جدول `conversations`، وتضمن سياسات RLS أن كل حساب يقرأ ويعدّل محادثاته فقط.

المفتاح المستخدم في التطبيق هو publishable key فقط؛ لا تضع `service_role` في تطبيق المتصفح.
