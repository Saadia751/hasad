[English](README.en.md)

# حصاد · Hasad

ملخص سنتك في ستوري واحد، جاهز للنشر.
مشروع مفتوح المصدر من مجتمع [ACROSS](https://joinacross.org): «From one to every one».

اكتب إنجازاتك (حتى 10)، أرفق صورها لو تبي، وشغّل الملخص. بعدها صدّره فيديو للستوري أو صورة.

## ليش حصاد مختلف

- كل شي يشتغل في المتصفح: بدون سيرفر، بدون قاعدة بيانات، بدون حسابات.
- بياناتك وصورك تنحفظ في جهازك فقط (IndexedDB).
- الشاشات تنرسم على Canvas بمقاس الستوري 1080×1920، فاللي تشوفه هو نفسه اللي يتصدّر.
- واجهة عربية RTL بهوية ACROSS وخط Readex Pro (مستضاف داخل المستودع).

## متطلبات التشغيل

متصفح حديث بس: ما فيه بناء ولا مكتبات. تصدير الفيديو يحتاج متصفح يدعم MediaRecorder، والأفضل Safari أو Chrome عشان يطلع MP4.

## التشغيل محليًا

افتح `index.html` مباشرة في المتصفح، أو شغّل سيرفر بسيط:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## النشر على GitHub Pages

من إعدادات المستودع: Settings ← Pages ← Deploy from a branch ← `main` / root. بعدها أي push على `main` ينشر الموقع.

## هيكل المشروع

```
index.html        page shell (RTL)
css/style.css     ACROSS identity: colors, type, layout
js/strings.js     every text on the page and in the story
js/db.js          IndexedDB storage (local only)
js/screens.js     story screens + color themes, drawn on canvas  <- start here to add/change screens
js/player.js      story player + PNG / video export (MediaRecorder)
js/app.js         editor, state, wiring
assets/           ACROSS logo marks, favicons
fonts/            Readex Pro (SIL OFL 1.1)
```

كل شاشة دالة وحدة `(ctx, p, d)`: قيمة `p` تمشي من 0 إلى 1 خلال وقت الشاشة، و`d` فيها البيانات. الستوري يتبني من البيانات في دالة `plan()` آخر `js/screens.js`: البداية، العدد، قائمة الإنجازات (تنقسم على أكثر من شاشة لو طالت)، شاشة لكل إنجاز فيه صورة، هدفك للسنة الجاية، والختام. الشاشة اللي ما لها محتوى ما تطلع. تبي تضيف شاشة؟ اكتب دالتك وأضفها في `plan()`.

الألوان والشعار يتبعون دليل هوية ACROSS: ألوان اللوحة بس، ولون الشعار حسب الخلفية، ومساحة آمنة حوله، وما يوضع فوق الصور.

## خارطة الطريق

- [x] v0.1: إدخال حتى 10 إنجازات مع صور، تصدير صورة وفيديو
- [x] تحسين الشاشات والحركة
- [x] قوالب ألوان ضمن الهوية: كحلي، أزرق، أسود، فاتح
- [x] ستوري مرن: شاشة لكل صورة، والقائمة الطويلة تنقسم، وشاشة لهدف السنة الجاية
- [x] مشاركة مباشرة للستوري من الجوال

## المساهمة

اقرأ [CONTRIBUTING.md](CONTRIBUTING.md)، وبعدها افتح Issue أو Pull Request. النقاش في تيليجرام «نقاش أكروس».

الهاشتاق: #من_مبرمج_واحد_إلى_مجتمع_واسع

## الرخصة

الكود: MIT. الخط: SIL Open Font License 1.1. شعار ACROSS وهويته ملك لمجتمع ACROSS.
