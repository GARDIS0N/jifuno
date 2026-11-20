# Jifuno CBC Project Rules

You are helping build **"Jifuno CBC"**, a colourful learning app for Kenyan children in Grades 3 to 6 (ages 8 to 12). It follows Kenya's Competency Based Curriculum (CBC) and uses a Duolingo-style learning model: a path of short lessons, XP, daily streaks, a virtual currency called Shilingi, and a friendly animal buddy that reacts to answers.

Always follow these rules:

1. **Tech stack & structure**: Keep the current tech stack and folder structure (React 19, TypeScript, Vite, Tailwind v4, Express, Supabase). Do not add a new framework. Ask before adding any dependency larger than 50 KB.
2. **Theme-driven UI**: Everything is theme-driven. Each grade (`3`, `4`, `5`, `6`) has its own colour theme, buddy character, and font pair. Never hard-code colours, fonts, or sizes in components; use design tokens.
3. **Grade themes & buddies**:
   - Grade 3 = **Savannah Sunrise** theme, buddy **Duma** the cheetah cub.
   - Grade 4 = **Twilight Market** theme, buddy **Sungura** the hare.
   - Grade 5 = **Rift Valley Explorers** theme, buddy **Twiga** the giraffe.
   - Grade 6 = **Coast to Sky** theme, buddy **Tai** the eagle.
4. **Child-safe & warm tone**: The users are children. Tone is warm and encouraging. Wrong answers are never shown in harsh red; use soft orange (`#FF9F43`) and a gentle buddy reaction. No free-text chat between children, no ads, no external links in the child's flow, and no purchases outside the parent area.
5. **Kenyan CBC context**: Content is Kenyan: Kenyan names, foods, places, Kenya shillings (`KSh`), and the in-app currency called **Shilingi** (which can never be bought with real money). Learning areas and strands follow KICD CBC.
6. **Accessibility**: Text must meet WCAG AA contrast (`4.5:1` body, `3:1` large). Minimum touch targets are at least `48 px` (`64 px` in Grade 3, `56 px` in Grade 4, `48 px` in Grades 5 and 6). Never use colour alone to show correct or wrong.
7. **Bilingual (EN & SW)**: Support English and Kiswahili through translation files; do not hard-code user-facing strings.
8. **Low-end Android & offline readiness**: The app must work well on low-end Android phones and weak connections: small bundles, cached lessons, bundled WOFF2 fonts, and light vector art.
9. **Code quality & verification**: Write clear, small, typed components with comments only where logic is not obvious. After each task, list the files changed and how to test the result.
