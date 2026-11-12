import { spawn } from 'child_process';
import WebSocket from 'ws';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9246;
const SCREENSHOTS_DIR = path.resolve('screenshots');
const ARTIFACT_DIR = 'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\a5f7e17c-8f4e-4d42-abed-b0c25cd4b0de\\screenshots';

if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

async function runScreenshotPipeline() {
  console.log('🚀 Launching Headless Chrome on port', PORT);
  const chrome = spawn(CHROME_PATH, [
    `--remote-debugging-port=${PORT}`,
    '--headless=new',
    '--window-size=360,800',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=C:\\Users\\Admin\\AppData\\Local\\Temp\\chrome_capture_${Date.now()}`
  ]);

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
    console.log('🔌 Connected to Chrome CDP');

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 360,
      height: 800,
      deviceScaleFactor: 2,
      mobile: true
    });

    async function evalJs(expr) {
      const res = await send('Runtime.evaluate', {
        expression: expr,
        returnByValue: true,
        awaitPromise: true
      });
      if (res.exceptionDetails) {
        throw new Error('Eval Error: ' + JSON.stringify(res.exceptionDetails));
      }
      return res.result?.value;
    }

    async function capture(filename) {
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const p1 = path.join(SCREENSHOTS_DIR, filename);
      const p2 = path.join(ARTIFACT_DIR, filename);
      const buf = Buffer.from(data, 'base64');
      fs.writeFileSync(p1, buf);
      fs.writeFileSync(p2, buf);
      console.log(`  📸 Saved: ${filename} (${(buf.length / 1024).toFixed(1)} KB)`);
      return p1;
    }

    async function setLearnerStorage(gradeNum) {
      await evalJs(`(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('jifuno_grade', '${gradeNum}');
        localStorage.setItem('jifuno_active_grade', '${gradeNum}');
        localStorage.setItem('jifuno_onboarding_completed', 'true');
        localStorage.setItem('jifuno_onboarding_state', JSON.stringify({
          step: 'HOME',
          gradeId: 'grade-${gradeNum}',
          hasCompletedOnboarding: true,
          guestProgress: {
            gradeId: 'grade-${gradeNum}',
            selectedInterests: ['math', 'science'],
            dailyGoalMinutes: 10,
            xp: 450,
            coins: 30,
            hearts: 5,
            streakDays: 4,
            completedMissionIds: ['m1']
          }
        }));
        localStorage.setItem('jifuno_profile', JSON.stringify({
          user: { id: 'u1', name: 'Amani', role: 'STUDENT', avatar: 'amani' },
          profile: {
            id: 's1',
            fullName: 'Amani',
            gradeId: 'grade-${gradeNum}',
            level: ${gradeNum},
            xp: 450,
            coins: 30,
            hearts: 5,
            streakDays: 4,
            badges: ['b1'],
            completedMissionIds: ['m1']
          }
        }));
        sessionStorage.setItem('jifuno_guest_mode', 'true');
        document.documentElement.setAttribute('data-grade', '${gradeNum}');
      })()`);
    }

    async function waitForAppReady() {
      for (let i = 0; i < 40; i++) {
        try {
          const ready = await evalJs(`(() => {
            return document.readyState === 'complete' &&
                   Boolean(document.querySelector('main, #root > div')) &&
                   !document.querySelector('.animate-spin');
          })()`);
          if (ready) break;
        } catch {}
        await new Promise(r => setTimeout(r, 250));
      }
      await new Promise(r => setTimeout(r, 1500));
    }

    // Warm up
    await send('Page.navigate', { url: 'http://localhost:3000/' });
    await new Promise(r => setTimeout(r, 2000));

    const grades = ['3', '4'];

    for (const g of grades) {
      console.log(`\n======================================================`);
      console.log(`📸 CAPTURING GRADE ${g} COMPREHENSIVE VIEWPORT (360x800)`);
      console.log(`======================================================`);

      // 1. HOME SCREEN
      console.log(`\n--- Grade ${g}: Home Screen ---`);
      await setLearnerStorage(g);
      await send('Page.navigate', { url: `http://localhost:3000/?grade=${g}` });
      await waitForAppReady();
      await capture(`grade${g}_home_360x800.png`);

      // 2. SUBJECT HUB SCREEN
      console.log(`\n--- Grade ${g}: Subject Hub Screen ---`);
      await setLearnerStorage(g);
      await send('Page.navigate', { url: `http://localhost:3000/?grade=${g}&view=subjects` });
      await waitForAppReady();
      await capture(`grade${g}_subject_hub_360x800.png`);

      // 3. PROFILE SCREEN
      console.log(`\n--- Grade ${g}: Profile Screen ---`);
      await setLearnerStorage(g);
      await send('Page.navigate', { url: `http://localhost:3000/?grade=${g}&view=profile` });
      await waitForAppReady();
      await capture(`grade${g}_profile_360x800.png`);

      // 4. ONBOARDING SCREEN
      console.log(`\n--- Grade ${g}: Onboarding Screen ---`);
      await evalJs(`(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('jifuno_grade', '${g}');
        localStorage.setItem('jifuno_active_grade', '${g}');
        localStorage.setItem('jifuno_onboarding_completed', 'false');
        localStorage.setItem('jifuno_onboarding_state', JSON.stringify({
          step: 'WELCOME',
          gradeId: 'grade-${g}',
          selectedInterests: ['math'],
          dailyGoalMinutes: 10,
          hasCompletedOnboarding: false,
          guestProgress: {
            gradeId: 'grade-${g}',
            selectedInterests: ['math'],
            dailyGoalMinutes: 10,
            xp: 0,
            coins: 0,
            hearts: 5,
            streakDays: 0,
            completedMissionIds: []
          }
        }));
        document.documentElement.setAttribute('data-grade', '${g}');
      })()`);
      await send('Page.navigate', { url: `http://localhost:3000/?onboarding=1&grade=${g}` });
      await new Promise(r => setTimeout(r, 2500));
      await capture(`grade${g}_onboarding_welcome_360x800.png`);

      // 5. LESSON QUESTION SCREEN
      console.log(`\n--- Grade ${g}: Lesson Question ---`);
      await setLearnerStorage(g);
      await send('Page.navigate', { url: `http://localhost:3000/?grade=${g}` });
      await waitForAppReady();

      // Launch quest modal
      await evalJs(`(() => {
        const continueBtn = Array.from(document.querySelectorAll('button')).find(b =>
          b.innerText.includes('START') || b.innerText.includes('ANZA') ||
          b.innerText.includes('ENDELEA') || b.innerText.includes('RESUME') ||
          b.innerText.includes('Continue')
        );
        if (continueBtn) continueBtn.click();
      })()`);

      // Wait for modal & question options to be visible
      for (let i = 0; i < 30; i++) {
        const modalOpen = await evalJs(`(() => {
          return Boolean(document.querySelector('div.fixed.inset-0.z-50') && document.querySelectorAll('button').length > 4);
        })()`);
        if (modalOpen) break;
        await new Promise(r => setTimeout(r, 250));
      }
      await new Promise(r => setTimeout(r, 1500));
      await capture(`grade${g}_lesson_question_360x800.png`);

      // 6. WRONG ANSWER FEEDBACK SCREEN
      console.log(`\n--- Grade ${g}: Wrong Answer Feedback ---`);
      // Select option
      await evalJs(`(() => {
        const optBtns = Array.from(document.querySelectorAll('div.grid button, div.space-y-4 button')).filter(b => {
          return b.innerText.length > 2 && !b.innerText.includes('✕') && !b.innerText.includes('💡');
        });
        if (optBtns.length > 1) optBtns[1].click();
        else if (optBtns.length > 0) optBtns[0].click();
      })()`);
      await new Promise(r => setTimeout(r, 400));

      // Click Check Answer
      await evalJs(`(() => {
        const checkBtn = Array.from(document.querySelectorAll('button')).find(b =>
          b.innerText.includes('CHECK ANSWER') || b.innerText.includes('KAGUA JIBU')
        );
        if (checkBtn) checkBtn.click();
      })()`);
      await new Promise(r => setTimeout(r, 1200));

      // Check if feedback is wrong or correct
      const isRedFeedback = await evalJs(`(() => {
        return Boolean(document.querySelector('.bg-error, [class*="bg-error"]'));
      })()`);

      if (isRedFeedback) {
        await capture(`grade${g}_wrong_answer_360x800.png`);
        console.log(`  Wrong answer feedback captured. Advancing to correct answer...`);
        // Advance to next question
        await evalJs(`(() => {
          const nextBtn = Array.from(document.querySelectorAll('button')).find(b =>
            b.innerText.includes('CONTINUE') || b.innerText.includes('ENDELEA')
          );
          if (nextBtn) nextBtn.click();
        })()`);
        await new Promise(r => setTimeout(r, 1200));

        // Click option
        await evalJs(`(() => {
          const optBtns = Array.from(document.querySelectorAll('div.grid button, div.space-y-4 button')).filter(b => {
            return b.innerText.length > 2 && !b.innerText.includes('✕') && !b.innerText.includes('💡');
          });
          if (optBtns.length > 0) optBtns[0].click();
        })()`);
        await new Promise(r => setTimeout(r, 400));
        await evalJs(`(() => {
          const checkBtn = Array.from(document.querySelectorAll('button')).find(b =>
            b.innerText.includes('CHECK ANSWER') || b.innerText.includes('KAGUA JIBU')
          );
          if (checkBtn) checkBtn.click();
        })()`);
        await new Promise(r => setTimeout(r, 1200));
        await capture(`grade${g}_correct_answer_360x800.png`);
      } else {
        await capture(`grade${g}_correct_answer_360x800.png`);
        console.log(`  Correct answer feedback captured. Advancing to wrong answer...`);
        await evalJs(`(() => {
          const nextBtn = Array.from(document.querySelectorAll('button')).find(b =>
            b.innerText.includes('CONTINUE') || b.innerText.includes('ENDELEA')
          );
          if (nextBtn) nextBtn.click();
        })()`);
        await new Promise(r => setTimeout(r, 1200));

        await evalJs(`(() => {
          const optBtns = Array.from(document.querySelectorAll('div.grid button, div.space-y-4 button')).filter(b => {
            return b.innerText.length > 2 && !b.innerText.includes('✕') && !b.innerText.includes('💡');
          });
          if (optBtns.length > 2) optBtns[2].click();
          else if (optBtns.length > 1) optBtns[1].click();
        })()`);
        await new Promise(r => setTimeout(r, 400));
        await evalJs(`(() => {
          const checkBtn = Array.from(document.querySelectorAll('button')).find(b =>
            b.innerText.includes('CHECK ANSWER') || b.innerText.includes('KAGUA JIBU')
          );
          if (checkBtn) checkBtn.click();
        })()`);
        await new Promise(r => setTimeout(r, 1200));
        await capture(`grade${g}_wrong_answer_360x800.png`);
      }

      // 7. RESULTS CELEBRATION SCREEN
      console.log(`\n--- Grade ${g}: Results Celebration Screen ---`);
      // Loop remaining questions to finish the mission
      await evalJs(`(async () => {
        for (let round = 0; round < 6; round++) {
          const nextBtn = Array.from(document.querySelectorAll('button')).find(b =>
            b.innerText.includes('CONTINUE') || b.innerText.includes('ENDELEA')
          );
          if (nextBtn) {
            nextBtn.click();
            await new Promise(r => setTimeout(r, 500));
          }
          const optBtns = Array.from(document.querySelectorAll('div.grid button, div.space-y-4 button')).filter(b => {
            return b.innerText.length > 2 && !b.innerText.includes('✕') && !b.innerText.includes('💡');
          });
          if (optBtns.length > 0) {
            optBtns[0].click();
            await new Promise(r => setTimeout(r, 200));
            const checkBtn = Array.from(document.querySelectorAll('button')).find(b =>
              b.innerText.includes('CHECK ANSWER') || b.innerText.includes('KAGUA JIBU')
            );
            if (checkBtn) {
              checkBtn.click();
              await new Promise(r => setTimeout(r, 500));
            }
          }
        }
      })()`);
      await new Promise(r => setTimeout(r, 2000));
      await capture(`grade${g}_results_360x800.png`);
    }

    ws.close();
    chrome.kill();
    console.log('\n🎉 ALL SCREENSHOTS CAPTURED SUCCESSFULLY!');
    process.exit(0);
  } catch (err) {
    console.error('Capture pipeline failed:', err);
    chrome.kill();
    process.exit(1);
  }
}

runScreenshotPipeline();
