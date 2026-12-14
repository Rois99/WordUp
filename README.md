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

אין באתר הרשמה עצמית ולא נשמר שום אימייל, רק שם משתמש וסיסמה.

**עם Supabase (הדרך הרגילה):** ב-SQL Editor של Supabase, אחרי שהרצת פעם אחת את `supabase/migrations/0003_admin_users.sql`:

```sql
select wordup_admin.create_user('dana', 'dana1234', 'דנה');  -- פתיחה, או החלפת סיסמה/שם
select wordup_admin.delete_user('dana');                      -- מחיקה (כולל כל הנתונים שלו)
select * from wordup_admin.users;                             -- רשימת משתמשים
select * from wordup_admin.ratings;                           -- דירוגי האסוציאציות, מהגרוע לטוב
```

אין צורך במפתחות במחשב שלך. הפונקציות האלה זמינות רק מה-SQL Editor, לא מהאתר. ב-Supabase מכבים פעם אחת את **Allow new users to sign up** (Authentication → Sign In / Providers).

**לפני חיבור Supabase (מצב מקומי):** משנים את שלוש השורות למעלה ב-`scripts/create-user.mjs` ומריצים `npm run create-user`, ואחר כך `git commit -am "users" && git push`. (הסקריפט עובד גם מול Supabase אם שמים `SUPABASE_SERVICE_ROLE_KEY` ב-`.env.local`.)

הערה טכנית: Supabase דורש מזהה כניסה פנימי, אז הסקריפט יוצר אותו כ-`<שם-משתמש>@wordup.local`. זו לא כתובת אמיתית ולא נשלח אליה כלום.

## דירוג אסוציאציות

מתחת לכל אסוציאציה (בכרטיסיות, בלמידה וברשימת המילים) יש דירוג של 1–5 כוכבים. כדי לראות את התוצאות, מהממוצע הנמוך לגבוה:

```sql
select * from wordup_admin.ratings;   -- ב-SQL Editor של Supabase
```

(או `npm run ratings` עם מפתח service ב-`.env.local`, שמוציא גם קובץ ratings.csv לאקסל.)

הדירוגים נאספים במרכז רק אחרי חיבור Supabase (עד אז הם נשמרים בדפדפן של כל משתמש). כשמשנים אסוציאציה, הדירוגים של הגרסה הישנה לא נספרים עליה.

## חיבור Supabase

1. פותחים פרויקט ב-[Supabase](https://supabase.com).
2. מריצים את המיגרציות `supabase/migrations/0001_init.sql`, `0002_mnemonic_votes.sql` ו-`0003_admin_users.sql` לפי הסדר (ב-SQL Editor, או `supabase db push`). היא יוצרת את הטבלאות `profiles`, `word_progress`, `daily_activity`, טריגר שיוצר פרופיל לכל משתמש חדש, ו-RLS כך שכל משתמש רואה רק את הנתונים שלו.
3. מעתיקים את `.env.example` ל-`.env.local` וממלאים את `NEXT_PUBLIC_SUPABASE_URL` ו-`NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API).
4. מוסיפים גם את `SUPABASE_SERVICE_ROLE_KEY` ל-`.env.local` ופותחים משתמשים עם `npm run create-user` (ראו "ניהול משתמשים" למעלה).

זהו. `src/lib/repo/index.ts` בוחר אוטומטית ב-Supabase כשהמשתנים קיימים.

## מבנה הקוד

```
data/words-base.json         רשימת המילים באנגלית (+ רמת קושי לפי שכיחות באנגלית)
data/translations/*.tsv      התרגומים לעברית (ניסוח שלנו), שורה לכל מילה: word<TAB>תרגום. המשמעות הראשונה (עד פסיק) היא זו שמופיעה בבחנים
data/associations/*.tsv      האסוציאציות, שורה לכל מילה: word<TAB>text  (**מודגש** נתמך)
scripts/build-words.mjs      מאחד את שלושתם ומחשב משפחות מילים → src/data/words.json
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
