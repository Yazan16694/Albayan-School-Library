# مكتبة البيان الرقمية · Al-Bayan Digital Library

نسخة مستقلة على Vercel (بدون Claude):
- `index.html` — المكتبة كاملة (الجولة 360°، 8 غرف بينها التربية البدنية، المصحف، العداد، القصص).
- `api/` — دوال الخادم: دخول برمز، إضافة القصص، مراجعة المدير، أرشيف المعلمين. التخزين: Vercel Blob.
- `files/` — ملفات PDF تُخدم عبر `/_blob/<id>`.

متغيرات البيئة في Vercel: `ADMIN_PASSWORD` (المدير) · `TEACHER_CODE` · `STUDENT_CODE` · `SESSION_SECRET` · `BLOB_READ_WRITE_TOKEN` (تلقائي).
