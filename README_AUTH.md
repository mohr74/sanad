# إعداد تسجيل الدخول وحفظ السجل

التطبيق يعمل محليًا بدون هذه الخطوات، لكن المزامنة السحابية تحتاج إلى تفعيلها مرة واحدة:

1. افتح [Supabase SQL Editor](https://supabase.com/dashboard/project/daazenjexzydutrfxckm/sql/new) وشغّل محتوى الملف `supabase/migrations/20261228_create_conversations.sql` (آمن للتشغيل أكثر من مرة).
   - بعد التشغيل يجب أن يظهر الجدول `public.conversations` مع سياسات RLS الأربع.
   - إذا لم يُنشأ الجدول، يستمر التطبيق في العمل محليًا ويعرض ملاحظة بأن المزامنة غير مفعّلة.
2. من Authentication → Providers فعّل مزوّد البريد الإلكتروني (Email).
3. من Authentication → URL Configuration:
   - Site URL: `https://mohr74.github.io/sanad/`
   - Redirect URLs: أضف `https://mohr74.github.io/sanad/dist/app.html` ويمكنك إضافة `https://mohr74.github.io/sanad/**` ليشمل كل المسارات.

واجهة الحسابات تعمل عبر البريد الإلكتروني وكلمة المرور. تُحفظ المحادثات في جدول `conversations`، وتضمن سياسات RLS أن كل حساب يقرأ ويعدّل محادثاته فقط. عند تسجيل الدخول تُدمج المحادثات المحلية مع السحابية.

المفتاح المستخدم في التطبيق هو publishable key فقط؛ لا تضع `service_role` في تطبيق المتصفح.
