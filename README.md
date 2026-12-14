# WordUp

אפליקציית ווב (RTL, עברית) לשינון 1,692 מילים באנגלית לפסיכומטרי ולאמירנט.

## מה יש בפנים

- **אסוציאציה לכל מילה**: משפט בעברית שנשמע כמו המילה ומחובר לפירוש (ובאנגלית כשיש משהו טוב). המשתמש יכול לכתוב אסוציאציה משלו לכל מילה (אפקט ה"יצירה": מה שממציאים בעצמנו נזכר טוב יותר).
- **מבחן מיקום אדפטיבי**: 30 שאלות רב-ברירה שמתאימות את הרמה תוך כדי, ומעריכות כמה מילים המשתמש כבר יודע בכל אחת מ-5 רמות הקושי.
- **חזרה מרווחת (SRS)**: אלגוריתם בסגנון SM-2 עם שלבי למידה. כל מילה חוזרת רגע לפני שהיא נשכחת.
- **תוכנית אישית עד המבחן**: לפי תאריך המבחן והזמן היומי מחושב יעד יומי (מילים חדשות + חזרות), עם ימי חזרה בלבד לפני המבחן, רצף ימים (streak) ונקודות.
- **אימון יומי מעורב**: היכרות עם מילה, זיהוי (רב-ברירה), שליפה (עברית ← אנגלית), הקלדה ואיות, כרטיסיות עם דירוג עצמי, ובדיקות מהירות למילים "שכנראה ידועות". טעות מחזירה את המילה מאוחר יותר באותו סבב.
- **כרטיסיות**: לפי חפיסות (לחזרה היום, המילים שלי, קשות, מסומנות, רמה, אות).
- **בוחן מהיר** של 10 שאלות, ו**3 משחקים**: התאמות נגד השעון, ספרינט 60 שניות (נכון/לא נכון), בונים מילה מאותיות.
- **משפחות מילים** (accumulate / accumulation / accumulative) מוצגות יחד ונלמדות יחד.
- **הגייה** בכל מילה (Web Speech API).
- **רשימת מילים** עם חיפוש, סינון, סימון בכוכב, ו"אני כבר יודע".
- **דף התקדמות**: נקודות ב-14 ימים, תחזית חזרות לשבוע, התקדמות לפי רמה.

## הרצה מקומית

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # בונה אתר סטטי לתיקייה out/
```

בלי משתני סביבה האפליקציה עובדת **במצב מקומי**: המשתמשים מוגדרים בקובץ `src/config/accounts.json` וההתקדמות נשמרת ב-localStorage של הדפדפן (כלומר לא עוברת בין דפדפנים/מכשירים).

## ניהול משתמשים

אין באתר הרשמה עצמית. רק מי שפתחת לו משתמש יכול להיכנס.

**במצב מקומי (לפני Supabase):**

```bash
npm run add-user -- dana 'Secret123' "דנה כהן"   # הוספה או החלפת סיסמה
npm run remove-user -- dana                      # הסרה
npm run list-users                               # רשימה
git commit -am "users" && git push                # Vercel מעלה גרסה חדשה תוך דקה
```

בקובץ נשמר רק hash של הסיסמה, לא הסיסמה עצמה.

**עם Supabase:**

1. ב-Supabase: Authentication → Sign In / Providers → לכבות **Allow new users to sign up** (כך שאף אחד לא יוכל להירשם בעצמו).
2. כדי לפתוח משתמש: Authentication → Users → **Add user → Create new user**.
   - Email: `<שם-משתמש>@wordup.local` (למשל `dana@wordup.local`). המשתמש נכנס לאתר עם `dana` בלבד.
   - סיסמה לבחירתך, ולסמן **Auto Confirm User**.
3. כדי לחסום משתמש: באותו מסך → Delete user (או Ban).

אפשר לשנות את הסיומת `wordup.local` עם המשתנה `NEXT_PUBLIC_LOGIN_EMAIL_DOMAIN`.

## חיבור Supabase

1. פותחים פרויקט ב-[Supabase](https://supabase.com).
2. מריצים את המיגרציה `supabase/migrations/0001_init.sql` (ב-SQL Editor, או `supabase db push`). היא יוצרת את הטבלאות `profiles`, `word_progress`, `daily_activity`, טריגר שיוצר פרופיל בהרשמה, ו-RLS כך שכל משתמש רואה רק את הנתונים שלו.
3. מעתיקים את `.env.example` ל-`.env.local` וממלאים את `NEXT_PUBLIC_SUPABASE_URL` ו-`NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API).
4. פותחים משתמשים כמו שמוסבר ב"ניהול משתמשים" למעלה.

זהו. `src/lib/repo/index.ts` בוחר אוטומטית ב-Supabase כשהמשתנים קיימים.

## מבנה הקוד

```
data/words-base.json         המילים שחולצו מה-PDF (+ רמת קושי לפי שכיחות באנגלית)
data/associations/*.tsv      האסוציאציות, שורה לכל מילה: word<TAB>text  (**מודגש** נתמך)
scripts/build-words.mjs      מאחד את השניים ומחשב משפחות מילים → src/data/words.json
src/lib/srs.ts               מנוע החזרה המרווחת
src/lib/placement.ts         מבחן המיקום האדפטיבי
src/lib/plan.ts              תוכנית הלימוד לפי תאריך המבחן, רצף ימים
src/lib/session.ts           הרכבת האימון היומי
src/lib/repo/                שכבת נתונים: local.ts (דפדפן) / supabase.ts
src/lib/store.tsx            מצב האפליקציה (React context)
src/components/exercises.tsx תרגילים: היכרות, רב-ברירה, הקלדה, כרטיסייה, אסוציאציה
src/components/games/        המשחקים
src/app/                     המסכים
supabase/migrations/         סכמת מסד הנתונים
```

לעריכת אסוציאציה: משנים את השורה בקובץ ה-tsv ומריצים `npm run build:words` (רץ אוטומטית גם לפני `dev` ו-`build`).

## הפיכה לאפליקציה

הבנייה היא static export (`out/`), בלי שרת, ולכן אפשר לעטוף אותה ב-[Capacitor](https://capacitorjs.com):

```bash
npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init WordUp com.wordup.app --web-dir out
npm run build && npx cap add ios && npx cap add android
npx cap sync
```

כל הלוגיקה (SRS, תוכנית, מבחן מיקום) נמצאת ב-`src/lib` כ-TypeScript טהור בלי תלות ב-Next, כך שאפשר להשתמש בה גם ב-React Native אם יוחלט לעבור.
