import { spawn } from 'child_process';
import WebSocket from 'ws';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9223;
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
    '--user-data-dir=C:\\Users\\Admin\\AppData\\Local\\Temp\\chrome_grade3_cdp'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const listRes = await fetch(`http://127.0.0.1:${PORT}/json/list`);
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

    async function waitForSelector(sel, timeoutMs = 8000) {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const found = await evalJs(`Boolean(document.querySelector('${sel}'))`);
        if (found) return true;
        await new Promise(r => setTimeout(r, 250));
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

    // 1. CHARACTER INSPECTION GALLERY (?dev=characters)
    console.log('\n--- 1. Verifying Character Inspection Gallery ---');
    await send('Page.navigate', { url: 'http://localhost:3000/?dev=characters' });
    let page1Loaded = false;
    for (let i = 0; i < 40; i++) {
      const text = await evalJs(`document.body.innerText || ''`);
      if (text.includes('Character') || text.includes('Kasuku') || text.includes('Gallery') || text.includes('Jifuno')) {
        page1Loaded = true;
        break;
      }
      await new Promise(r => setTimeout(r, 250));
    }
    const page1Text = await evalJs(`document.body.innerText.substring(0, 200)`);
    console.log('Page 1 sample text:', page1Text);
    await new Promise(r => setTimeout(r, 1500));
    await captureScreenshot('grade3_character_gallery_360x800.png');

    // 2. GRADE 3 ONBOARDING WELCOME
    console.log('\n--- 2. Verifying Grade 3 Onboarding Welcome Screen ---');
    await send('Page.navigate', { url: 'http://localhost:3000/?onboarding=1' });
    await new Promise(r => setTimeout(r, 1500));
    await evalJs(`
      localStorage.clear();
      sessionStorage.clear();
      localStorage.setItem('jifuno_onboarding_step', JSON.stringify({ step: 'WELCOME', gradeId: 'grade-3' }));
      location.reload();
    `);
    await waitForSelector('button, h1', 6000);
    const page2Text = await evalJs(`document.body.innerText.substring(0, 200)`);
    console.log('Page 2 sample text:', page2Text);
    await new Promise(r => setTimeout(r, 2000));
    await captureScreenshot('grade3_onboarding_welcome_360x800.png');

    // 3. GRADE 3 HOME PLAYGROUND
    console.log('\n--- 3. Verifying Grade 3 Home Playground Dashboard ---');
    await evalJs(`
      localStorage.setItem('jifuno_profile', JSON.stringify({
        user: { id: 'u1', name: 'Amina', role: 'STUDENT', avatar: 'cheetah' },
        profile: {
          id: 's1',
          fullName: 'Amina',
          gradeId: 'grade-3',
          level: 1,
          xp: 240,
          coins: 15,
          hearts: 5,
          streakDays: 4,
          badges: ['badge-seedling-starter']
        }
      }));
      localStorage.setItem('jifuno_grade', '3');
      localStorage.setItem('jifuno_onboarding_step', JSON.stringify({ step: 'HOME', gradeId: 'grade-3' }));
      location.href = 'http://localhost:3000/';
    `);
    await new Promise(r => setTimeout(r, 4000));
    await captureScreenshot('grade3_home_playground_360x800.png');

    // Verify computed styles on root and theme variables
    const computedStyles = await evalJs(`
      (() => {
        const root = document.documentElement;
        const cs = getComputedStyle(root);
        return {
          dataGrade: root.getAttribute('data-grade'),
          primary: cs.getPropertyValue('--primary').trim(),
          primaryDark: cs.getPropertyValue('--primary-dark').trim(),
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
    console.log('\n🎨 Live Computed Styles on Root Element:');
    console.log(JSON.stringify(computedStyles, null, 2));

    // 4. GRADE 3 SUBJECT HUB
    console.log('\n--- 4. Verifying Grade 3 Subject Hub ---');
    await evalJs(`
      // Find and click Subjects tab / button if available
      const subjectNavBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Masomo') || b.innerText.includes('Subjects'));
      if (subjectNavBtn) subjectNavBtn.click();
    `);
    await new Promise(r => setTimeout(r, 2500));
    await captureScreenshot('grade3_subject_hub_360x800.png');

    // 5. GRADE 3 ME / PROFILE VIEW
    console.log('\n--- 5. Verifying Grade 3 Me / Profile View ---');
    await evalJs(`
      const profileNavBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Mimi') || b.innerText.includes('Profile') || b.innerText.includes('Me'));
      if (profileNavBtn) profileNavBtn.click();
    `);
    await new Promise(r => setTimeout(r, 2500));
    await captureScreenshot('grade3_me_profile_360x800.png');

    // 6. GRADE 3 LESSON & QUIZ MODAL
    console.log('\n--- 6. Verifying Grade 3 Lesson & Quiz Modal ---');
    await evalJs(`
      // Navigate back to Learn / Quests
      const learnNavBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Jifunze') || b.innerText.includes('Learn') || b.innerText.includes('Home'));
      if (learnNavBtn) learnNavBtn.click();
    `);
    await new Promise(r => setTimeout(r, 1500));
    await evalJs(`
      const continueBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('ENDELEA') || b.innerText.includes('START') || b.innerText.includes('ANZA') || b.innerText.includes('Kusoma'));
      if (continueBtn) continueBtn.click();
    `);
    await new Promise(r => setTimeout(r, 2500));
    await captureScreenshot('grade3_lesson_quiz_360x800.png');

    console.log('\n✅ Visual verification & screenshot capture complete!');
    ws.close();
  } catch (err) {
    console.error('Error during visual verification:', err);
  } finally {
    chrome.kill();
  }
}

runVisualVerification();
