import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

console.log('🧪 Starting Task 5: Remove Jarvis Assistant Artifacts Test Suite...\n');

// 1. Verify Unreachable Assistant Components Removed
console.log('Test 1: Assistant frontend components removed');
{
  const removedComponents = [
    'src/components/ProjectsDrawer.tsx',
    'src/components/ScheduleDrawer.tsx',
    'src/components/VisionModal.tsx',
    'src/components/LiveTranscript.tsx',
    'src/components/AccountabilityModal.tsx',
    'src/components/ArcReactor.tsx',
    'src/components/MemoryDrawer.tsx',
    'src/components/TasksPanel.tsx',
    'src/components/FocusSessionHUD.tsx',
    'src/components/QuickActions.tsx',
    'src/components/SummarizeModal.tsx',
    'src/components/TodayCard.tsx',
    'src/components/HUDHeader.tsx',
    'src/components/SettingsDrawer.tsx',
    'src/components/TimerHUD.tsx',
    'src/utils/audio.ts',
    'src/utils/speechRecognition.ts'
  ];

  for (const compPath of removedComponents) {
    assert.strictEqual(
      fs.existsSync(compPath),
      false,
      `Unreachable assistant file should not exist: ${compPath}`
    );
  }

  console.log('  ✓ All 17 personal assistant frontend files successfully eliminated');
}

// 2. Verify Assistant JSON Files Removed & Ignored
console.log('Test 2: Assistant JSON data files removed and gitignored');
{
  const removedDataFiles = [
    'data/accountability.json',
    'data/commitments.json',
    'data/goals.json',
    'data/manager_memory.json',
    'data/manager_persona.json',
    'data/memories.json',
    'data/projects.json',
    'data/schedule.json',
    'data/someday_later.json',
    'data/topic_cooldowns.json',
    'data/bizpilot_workspaces.json'
  ];

  for (const dataFile of removedDataFiles) {
    assert.strictEqual(
      fs.existsSync(dataFile),
      false,
      `Assistant JSON file should not exist in data/: ${dataFile}`
    );
  }

  // Jifuno curriculum database must still exist
  assert.strictEqual(
    fs.existsSync('data/cbe_database.json'),
    true,
    'Core Jifuno curriculum database data/cbe_database.json must be preserved'
  );

  // Check .gitignore contains assistant JSON ignore patterns
  const gitignoreContent = fs.readFileSync('.gitignore', 'utf8');
  assert.ok(gitignoreContent.includes('data/projects.json'), '.gitignore must ignore projects.json');
  assert.ok(gitignoreContent.includes('data/schedule.json'), '.gitignore must ignore schedule.json');
  assert.ok(gitignoreContent.includes('data/accountability.json'), '.gitignore must ignore accountability.json');

  console.log('  ✓ Assistant data files removed and safely gitignored');
}

// 3. Verify vercel.json includes only cbe_database.json and disables camera/mic
console.log('Test 3: vercel.json permissions policy and includeFiles');
{
  const vercelConfig = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  assert.strictEqual(
    vercelConfig.functions?.['api/index.ts']?.includeFiles,
    'data/cbe_database.json',
    'vercel.json should only bundle data/cbe_database.json for serverless functions'
  );

  const globalHeaders = vercelConfig.headers?.find((h: any) => h.source === '/(.*)')?.headers || [];
  const permissionsPolicy = globalHeaders.find((h: any) => h.key === 'Permissions-Policy');

  assert.ok(permissionsPolicy, 'Permissions-Policy header must be defined');
  assert.strictEqual(
    permissionsPolicy.value,
    'camera=(), microphone=(), geolocation=()',
    'Permissions-Policy must strictly block camera, microphone, and geolocation'
  );

  console.log('  ✓ vercel.json bundles only cbe_database.json and strictly blocks camera/microphone');
}

// 4. Verify No Camera or Microphone API Usage in Child App (src/)
console.log('Test 4: Absence of getUserMedia and mediaDevices in src/');
{
  function scanDir(dir: string) {
    for (const file of fs.readdirSync(dir)) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        scanDir(fullPath);
      } else if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        assert.ok(
          !content.includes('navigator.mediaDevices.getUserMedia'),
          `Camera/Mic getUserMedia call forbidden in child app: ${fullPath}`
        );
        assert.ok(
          !content.includes('webkitSpeechRecognition'),
          `Speech recognition forbidden in child app: ${fullPath}`
        );
      }
    }
  }

  scanDir('src');
  console.log('  ✓ Verified 0 camera/mic permission requests across all src/ files');
}

console.log('\n🎉 All Task 5 Jarvis assistant cleanup checks passed successfully!\n');
