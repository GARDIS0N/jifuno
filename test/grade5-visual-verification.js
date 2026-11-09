import { spawn } from 'child_process';
import WebSocket from 'ws';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9226;
const ARTIFACT_DIR = 'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\a5f7e17c-8f4e-4d42-abed-b0c25cd4b0de\\screenshots';

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function runVisualVerification() {
  console.log('🚀 Launching Headless Chrome on port', PORT);
  const chrome = spawn(CHROME_PATH, [
    `--remote-debugging-port=${PORT}`,
    '--headless=new',
    '--window-size=360,800',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--user-data-dir=C:\\Users\\Admin\\AppData\\Local\\Temp\\chrome_grade5_cdp'
  ]);

  // Poll until Chrome remote debugging endpoint is responsive
  let listRes = null;
  for (let i = 0; i < 20; i++) {
    try {
      listRes = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (listRes.ok) break;
    } catch {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  if (!listRes || !listRes.ok) throw new Error(`Chrome failed to start on port ${PORT}`);

  try {
    const pages = await listRes.json();
    const target = pages.find(p => p.type === 'page') || pages[0];
    if (!target) throw new Error('No page target available in Chrome');

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    let msgId = 1;
    const pendingCallbacks = new Map();

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        pendingCallbacks.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    ws.on('message', data => {
      const msg = JSON.parse(data.toString());
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = (msg.params.args || []).map(a => a.value || a.description || '').join(' ');
        if (!text.includes('[vite]') && !text.includes('download')) {
          console.log('  [Browser Console]:', text);
        }
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        console.error('  [Browser Exception]:', msg.params.exceptionDetails?.text, msg.params.exceptionDetails?.exception?.description);
      }
      if (msg.id && pendingCallbacks.has(msg.id)) {
        const { resolve, reject } = pendingCallbacks.get(msg.id);
        pendingCallbacks.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });

    await new Promise(r => ws.on('open', r));
    console.log('🔌 Connected to Chrome DevTools Protocol');

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable').catch(() => {});
    await send('Emulation.setDeviceMetricsOverride', {
      width: 360,
      height: 800,
      deviceScaleFactor: 2,
      mobile: true
    });

    async function evalJs(expr) {
      const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
      return res.result?.value;
    }

    async function waitForSelector(sel, timeoutMs = 15000) {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const found = await evalJs(`Boolean(document.querySelector('${sel}'))`);
        if (found) return true;
        await new Promise(r => setTimeout(r, 400));
      }
      return false;
    }

    async function captureScreenshot(fileName) {
      const res = await send('Page.captureScreenshot', { format: 'png' });
      const buffer = Buffer.from(res.data, 'base64');
      const outPath = path.join(ARTIFACT_DIR, fileName);
      fs.writeFileSync(outPath, buffer);
      console.log(`📸 Saved screenshot: ${fileName} (${buffer.length} bytes)`);
      return outPath;
    }

    // 1. Warm-up and wait for Vite bundle to hydrate
    console.log('\n--- 0. Waiting for Vite client to compile and mount ---');
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    let ready = false;
    for (let i = 0; i < 40; i++) {
      const html = await evalJs(`document.getElementById('root')?.innerHTML || ''`);
      if (html.length > 50) {
        ready = true;
        console.log(`✅ App hydrated after ${i * 500}ms (${html.length} chars rendered)`);
        break;
      }
      await new Promise(r => setTimeout(r, 500));
    }
    if (!ready) {
      const bodyHtml = await evalJs(`document.body.innerHTML`);
      console.log('Body HTML:', bodyHtml.substring(0, 300));
    }

    // 1. CHARACTER INSPECTION GALLERY (?dev=characters)
    console.log('\n--- 1. Verifying Grade 5 Character Inspection Gallery (8 Kenyan Avatars, 160px & 64px) ---');
    await evalJs(`
      sessionStorage.setItem('jifuno_guest_mode', 'true');
      localStorage.setItem('jifuno_grade', '5');
      location.href = 'http://localhost:3000/?dev=characters';
    `);
    for (let i = 0; i < 30; i++) {
      const ready = await evalJs(`Boolean(document.querySelector('h1') && document.body.innerText.includes('Character Inspection Gallery'))`);
      if (ready) break;
      await new Promise(r => setTimeout(r, 500));
    }
    await new Promise(r => setTimeout(r, 2000));
    const galleryVisible = await evalJs(`Boolean(document.body.innerText.includes('Grade 5 Player Identities'))`);
    console.log('Character Gallery Grade 5 section visible:', galleryVisible);
    await captureScreenshot('grade5_character_gallery_360x800.png');

    // 2. GRADE 5 ONBOARDING WELCOME
    console.log('\n--- 2. Verifying Grade 5 Onboarding Welcome Screen (PRESS START arcade title) ---');
    await evalJs(`
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('jifuno_grade', '5');
      localStorage.setItem('jifuno_onboarding_state', JSON.stringify({
        step: 'WELCOME',
        gradeId: 'grade-5',
        selectedInterests: ['math'],
        dailyGoalMinutes: 10,
        hasCompletedOnboarding: false,
        guestProgress: {
          gradeId: 'grade-5',
          selectedInterests: ['math'],
          dailyGoalMinutes: 10,
          xp: 0,
          coins: 0,
          hearts: 5,
          streakDays: 0,
          completedMissionIds: []
        }
      }));
      location.href = 'http://localhost:3000/';
    `);
    for (let i = 0; i < 30; i++) {
      const ready = await evalJs(`Boolean(document.body.innerText.includes('JIFUNO ARCADE') || document.body.innerText.includes('PRESS START'))`);
      if (ready) break;
      await new Promise(r => setTimeout(r, 500));
    }
    await new Promise(r => setTimeout(r, 1500));
    const welcomeText = await evalJs(`document.body.innerText.substring(0, 300)`);
    console.log('Welcome Screen Text:', welcomeText.replace(/\n+/g, ' '));
    await captureScreenshot('grade5_onboarding_welcome_360x800.png');

    // 3. GRADE 5 HOME ARCADE
    console.log('\n--- 3. Verifying Grade 5 Home Arcade Dashboard ---');
    await evalJs(`
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('jifuno_grade', '5');
      localStorage.setItem('jifuno_onboarding_completed', 'true');
      localStorage.setItem('jifuno_onboarding_state', JSON.stringify({
        step: 'HOME',
        gradeId: 'grade-5',
        hasCompletedOnboarding: true,
        guestProgress: {
          gradeId: 'grade-5',
          selectedInterests: ['math', 'science'],
          dailyGoalMinutes: 10,
          xp: 450,
          coins: 35,
          hearts: 5,
          streakDays: 7,
          completedMissionIds: ['mission-01-seedlings']
        }
      }));
      localStorage.setItem('jifuno_profile', JSON.stringify({
        user: { id: 'u1', name: 'Amina', role: 'STUDENT', avatar: 'amina' },
        profile: {
          id: 's1',
          fullName: 'Amina',
          gradeId: 'grade-5',
          level: 5,
          xp: 450,
          coins: 35,
          hearts: 5,
          streakDays: 7,
          badges: ['badge-seedling-starter'],
          completedMissionIds: ['mission-01-seedlings']
        }
      }));
      sessionStorage.setItem('jifuno_guest_mode', 'true');
      location.href = 'http://localhost:3000/?grade=5';
    `);
    await new Promise(r => setTimeout(r, 4000));
    await captureScreenshot('grade5_home_arcade_360x800.png');

    // Verify computed styles on root and theme variables
    const computedStyles = await evalJs(`
      (() => {
        const root = document.documentElement;
        const cs = getComputedStyle(root);
        return {
          dataGrade: root.getAttribute('data-grade'),
          primary: cs.getPropertyValue('--primary').trim(),
          secondary: cs.getPropertyValue('--secondary').trim(),
          background: cs.getPropertyValue('--background').trim(),
          surface: cs.getPropertyValue('--surface').trim(),
          text: cs.getPropertyValue('--text').trim(),
          reward: cs.getPropertyValue('--reward').trim(),
          tile1: cs.getPropertyValue('--tile-1').trim(),
          tile2: cs.getPropertyValue('--tile-2').trim(),
          tile3: cs.getPropertyValue('--tile-3').trim(),
          tile4: cs.getPropertyValue('--tile-4').trim(),
          tile5: cs.getPropertyValue('--tile-5').trim(),
        };
      })()
    `);
    console.log('\n🎨 Live Computed Styles on Root Element for Grade 5:');
    console.log(JSON.stringify(computedStyles, null, 2));

    // 4. GRADE 5 SUBJECT LEVEL MAP
    console.log('\n--- 4. Verifying Grade 5 Subject Hub / Level Map ---');
    await evalJs(`
      const subjectNavBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Masomo') || b.innerText.includes('Subjects'));
      if (subjectNavBtn) subjectNavBtn.click();
    `);
    await new Promise(r => setTimeout(r, 2500));
    await captureScreenshot('grade5_subject_levelmap_360x800.png');

    // 5. GRADE 5 ME / PROFILE VIEW
    console.log('\n--- 5. Verifying Grade 5 Me / Profile View ---');
    await evalJs(`
      const profileNavBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Mimi') || b.innerText.includes('Profile') || b.innerText.includes('Me'));
      if (profileNavBtn) profileNavBtn.click();
    `);
    await new Promise(r => setTimeout(r, 2500));
    await captureScreenshot('grade5_me_profile_360x800.png');

    // 6. GRADE 5 LESSON & QUIZ MODAL
    console.log('\n--- 6. Verifying Grade 5 Lesson & Quiz Modal (Arcade Mission Briefing & Quiz) ---');
    await evalJs(`
      const learnNavBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Jifunze') || b.innerText.includes('Learn') || b.innerText.includes('Home'));
      if (learnNavBtn) learnNavBtn.click();
    `);
    await new Promise(r => setTimeout(r, 1500));
    await evalJs(`
      const continueBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('PLAY') || b.innerText.includes('ENDELEA') || b.innerText.includes('START') || b.innerText.includes('ANZA') || b.innerText.includes('Continue'));
      if (continueBtn) continueBtn.click();
    `);
    await new Promise(r => setTimeout(r, 3000));
    await captureScreenshot('grade5_lesson_quiz_360x800.png');

    console.log('\n✅ Grade 5 Visual verification & screenshot capture complete!');
    ws.close();
  } catch (err) {
    console.error('Error during visual verification:', err);
  } finally {
    chrome.kill();
  }
}

runVisualVerification();
