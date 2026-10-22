import React, { useState, useEffect } from 'react';
import { PRIVACY_POLICY } from '../../content/legal/privacyPolicy.js';
import { TERMS_OF_SERVICE } from '../../content/legal/termsOfService.js';
import { getLegalContactEmail, legalContactLine } from '../../content/legal/constants.js';
import { sound } from '../../utils/soundEffects.js';

interface LegalPageProps {
  documentType: 'privacy' | 'terms' | 'delete-account';
  onNavigate: (target: 'privacy' | 'terms' | 'delete-account' | 'app') => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({
  documentType,
  onNavigate
}) => {
  const [lang, setLang] = useState<'en' | 'sw'>('en');
  const isDeleteDoc = documentType === 'delete-account';
  const doc = documentType === 'privacy' ? PRIVACY_POLICY : TERMS_OF_SERVICE;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (isDeleteDoc) {
      document.title = 'Delete Account & Child Data — Jifuno Kenya';
    } else {
      document.title = `${doc.title} — Jifuno Kenya`;
    }
  }, [documentType, isDeleteDoc, doc?.title]);

  const scrollToSection = (id: string) => {
    sound.playClick();
    const elem = document.getElementById(id);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-black">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-emerald-900/60 bg-slate-950/95 backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('app');
            }}
            className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-xl shadow-lg shadow-emerald-950/60 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            title="Return to Jifuno"
          >
            🇰🇪
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-white tracking-tight">Jifuno</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                CBC
              </span>
            </div>
            <p className="text-[10px] text-emerald-400 font-medium">Child Safety & Compliance</p>
          </div>
        </div>

        {/* Back / Navigation / Language buttons */}
        <div className="flex items-center gap-2">
          {/* Bilingual Toggle */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setLang(l => (l === 'en' ? 'sw' : 'en'));
            }}
            className="text-xs font-bold px-3 py-1.5 rounded-xl border border-amber-500/50 bg-amber-950/40 text-amber-300 hover:text-white transition-all cursor-pointer min-h-[38px]"
          >
            {lang === 'en' ? '🇰🇪 Kiswahili' : '🇬🇧 English'}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('app');
            }}
            className="text-xs font-bold px-3.5 py-1.5 rounded-xl border border-gray-700 hover:border-gray-500 text-gray-300 hover:text-white transition-all cursor-pointer min-h-[38px]"
          >
            ← Back to App
          </button>
        </div>
      </header>

      {/* Nav Tabs */}
      <div className="bg-slate-900/90 border-b border-emerald-950 px-4 sm:px-8 py-2.5 flex items-center justify-center gap-2 sm:gap-4 overflow-x-auto text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onNavigate('privacy');
          }}
          className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            documentType === 'privacy'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          🛡️ {lang === 'sw' ? 'Sera ya Faragha' : 'Privacy Policy'}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onNavigate('terms');
          }}
          className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            documentType === 'terms'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          📜 {lang === 'sw' ? 'Masharti ya Huduma' : 'Terms of Service'}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onNavigate('delete-account');
          }}
          className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            documentType === 'delete-account'
              ? 'bg-rose-500 text-white shadow-md'
              : 'text-rose-400 hover:text-rose-300'
          }`}
        >
          🗑️ {lang === 'sw' ? 'Futa Data ya Mtoto' : 'Delete Account / Data'}
        </button>
      </div>

      {/* Main Body */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {isDeleteDoc ? (
          /* ========================================================= */
          /* DEDICATED DELETE ACCOUNT PUBLIC PAGE (GOOGLE PLAY & DPA)  */
          /* ========================================================= */
          <div className="space-y-6">
            <div className="space-y-3 border-b border-rose-900/40 pb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs font-semibold">
                <span>🛡️</span>
                <span>Kenya Data Protection Act 2019 (Section 40) & Google Play Compliance</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
                {lang === 'sw'
                  ? 'Kufuta Akaunti na Data ya Mwanafunzi'
                  : 'Account & Child Data Deletion Policy'}
              </h1>
              <p className="text-sm sm:text-base text-gray-300 font-medium leading-relaxed">
                {lang === 'sw'
                  ? 'Wazazi na walezi wana haki kamili ya kufuta data yote ya mwanafunzi wakati wowote bila vizuizi.'
                  : 'Parents and guardians have the absolute right to delete all student records, quiz history, and contact details.'}
              </p>
            </div>

            {/* In-App Deletion Instructions */}
            <div className="p-6 rounded-3xl bg-slate-900 border-2 border-emerald-500/40 space-y-3 shadow-xl">
              <h2 className="text-base font-black text-emerald-400 flex items-center gap-2">
                <span>📱</span>
                <span>{lang === 'sw' ? 'Njia ya 1: Kufuta Ndani ya Programu (Mara Moja)' : 'Method 1: Instant In-App Deletion'}</span>
              </h2>
              <ol className="space-y-2 text-xs sm:text-sm text-gray-200 list-decimal list-inside leading-relaxed">
                <li>
                  {lang === 'sw'
                    ? 'Fungua Jifuno na ubofye tab ya "Mimi" (Me Profile) kwenye upau wa chini.'
                    : 'Open Jifuno and tap the "Me" Profile tab on the bottom navigation bar.'}
                </li>
                <li>
                  {lang === 'sw'
                    ? 'Tembeza chini hadi sehemu ya "Haki ya Kusahaulika / Child Privacy".'
                    : 'Scroll down to the "Child Privacy & Kenya Data Protection Act" card.'}
                </li>
                <li>
                  {lang === 'sw'
                    ? 'Bofya kitufe cha "Omba Kufuta Data Yangu (Haki ya Kusahaulika)".'
                    : 'Click "Delete My Learning Data (Right to be Forgotten)".'}
                </li>
                <li>
                  {lang === 'sw'
                    ? 'Tatua changamoto ya Mzazi (Parent Gate) au weka PIN yako ya tarakimu 4.'
                    : 'Solve the adult Parent Gate challenge or enter your 4-digit Parent PIN.'}
                </li>
                <li>
                  {lang === 'sw'
                    ? 'Thibitisha kufuta. Data ya masomo, alama, na sarafu itafutwa mara moja kutoka kwenye kifaa na seva.'
                    : 'Confirm deletion. All learning records, streak days, and quiz attempts are permanently wiped.'}
                </li>
              </ol>
            </div>

            {/* Email Request Option */}
            <div className="p-6 rounded-3xl bg-slate-900 border-2 border-rose-500/40 space-y-3 shadow-xl">
              <h2 className="text-base font-black text-rose-400 flex items-center gap-2">
                <span>✉️</span>
                <span>{lang === 'sw' ? 'Njia ya 2: Ombi Kupitia Barua Pepe (Email Request)' : 'Method 2: Email Deletion Request'}</span>
              </h2>
              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                {lang === 'sw'
                  ? 'Ikiwa huwezi kufungua programu au ungependa data ya familia ifutwe moja kwa moja na afisa wetu wa faragha:'
                  : 'If you have uninstalled the app or prefer assistance from our Data Protection Officer:'}
              </p>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs font-mono">
                <p className="text-emerald-300">
                  To: <strong>{getLegalContactEmail()}</strong>
                </p>
                <p className="text-gray-300">
                  Subject: <strong>Jifuno Data Deletion Request (Section 40 DPA)</strong>
                </p>
                <p className="text-gray-400 text-[11px]">
                  {lang === 'sw'
                    ? 'Taja nambari ya simu au barua pepe uliyotumia wakati wa usajili. Tutathibitisha na kufuta ndani ya saa 48.'
                    : 'Include the registered parent phone number or email address. We process requests within 48 hours.'}
                </p>
              </div>
            </div>

            {/* Scope of Deleted Data */}
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2 text-xs text-gray-400">
              <span className="font-bold text-white block">
                {lang === 'sw' ? 'Ni data gani itakayofutwa kabisa?' : 'What data is permanently deleted?'}
              </span>
              <ul className="list-disc list-inside space-y-1 text-gray-300">
                <li>{lang === 'sw' ? 'Majina ya watoto, darasa, na picha za wanyama (avatars).' : 'Child learner nicknames, grade levels, and chosen avatars.'}</li>
                <li>{lang === 'sw' ? 'Historia ya maswali yote, alama, XP, na sarafu.' : 'All quiz attempts, answers, XP, and coin balances.'}</li>
                <li>{lang === 'sw' ? 'Nambari ya simu ya mzazi na barua pepe ya usajili.' : 'Parent contact phone numbers and registered email addresses.'}</li>
                <li>{lang === 'sw' ? 'Ratiba ya marudio (spaced repetition) na ripoti za kila wiki.' : 'Spaced repetition memory queues and weekly learning mastery summaries.'}</li>
              </ul>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* REGULAR LEGAL POLICY (PRIVACY POLICY OR TERMS OF SERVICE)  */
          /* ========================================================= */
          <>
            {/* Title & Metadata Banner */}
            <div className="space-y-3 border-b border-emerald-900/40 pb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                <span>🛡️</span>
                <span>Kenyan CBC Learning Safeguards</span>
                <span className="text-gray-500">•</span>
                <span className="text-[11px] text-gray-400 font-mono">v{doc.version}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
                {doc.title}
              </h1>
              <p className="text-sm sm:text-base text-gray-300 font-medium leading-relaxed">
                {doc.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 pt-1">
                <span>Last updated: <strong className="text-gray-200">{doc.lastUpdated}</strong></span>
                <span>•</span>
                <span>Governing jurisdiction: <strong className="text-emerald-400">Republic of Kenya</strong></span>
              </div>
            </div>

            {/* "In Plain Words" Summary Box */}
            <section className="bg-gradient-to-br from-emerald-950/70 via-slate-900/90 to-slate-950 border-2 border-emerald-500/40 rounded-3xl p-5 sm:p-6 shadow-xl space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-sm uppercase tracking-wide">
                <span className="text-lg">✨</span>
                <span>
                  {lang === 'sw'
                    ? 'Kwa Maneno Rahisi (Ufupisho kwa Wazazi & Walezi)'
                    : 'In Plain Words (Summary for Parents & Guardians)'}
                </span>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-gray-200 leading-relaxed list-disc list-inside">
                {(lang === 'sw' && doc.childSummarySw ? doc.childSummarySw : doc.summary).map((point, idx) => (
                  <li key={idx} className="marker:text-emerald-400">
                    {point}
                  </li>
                ))}
              </ul>
            </section>

            {/* Table of Contents */}
            <nav aria-label="Table of Contents" className="bg-slate-900/70 border border-emerald-900/50 rounded-2xl p-4 sm:p-5 space-y-2.5">
              <h2 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                Table of Contents
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {doc.sections.map((sec, idx) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className="text-left text-xs text-emerald-400 hover:text-emerald-200 hover:underline py-1 px-2 rounded-lg hover:bg-emerald-950/40 transition-colors cursor-pointer truncate"
                  >
                    {idx + 1}. {sec.title.replace(/^\d+\.\s*/, '')}
                  </button>
                ))}
              </div>
            </nav>

            {/* Policy / Terms Sections */}
            <div className="space-y-8 pt-2">
              {doc.sections.map((section) => (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 space-y-3 border-b border-slate-900 pb-6 last:border-b-0"
                >
                  <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                    <span className="text-emerald-400">#</span>
                    <span>{section.title}</span>
                  </h2>

                  <div className="space-y-2.5 text-xs sm:text-sm text-gray-300 leading-relaxed font-normal">
                    {section.paragraphs.map((para, pIdx) => (
                      <p key={pIdx}>{para}</p>
                    ))}

                    {section.bullets && (
                      <ul className="space-y-2 pt-1 pl-4 list-disc marker:text-emerald-400 text-gray-200">
                        {section.bullets.map((bullet, bIdx) => (
                          <li key={bIdx} className="leading-relaxed">
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {/* Contact Us Footer Section */}
        <section className="bg-slate-900/90 border border-emerald-800/50 rounded-2xl p-5 sm:p-6 text-center space-y-2">
          <h3 className="text-sm font-bold text-white">Legal Identity & Contact Attribution</h3>
          <p className="text-xs text-gray-300 leading-relaxed max-w-lg mx-auto">
            {legalContactLine()}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onNavigate('app');
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all cursor-pointer shadow-md"
            >
              Return to Jifuno Learning App ➔
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-emerald-950 bg-slate-950/90 px-4 py-4 text-center text-xs text-gray-500 space-y-1">
        <p>
          🇰🇪 <strong className="text-gray-400">Jifuno</strong> • Kenyan Competency-Based Education (CBE) Learning App
        </p>
        <p className="text-[11px] text-gray-600">
          Compliant with Kenya Data Protection Act 2019 and KICD curriculum guidelines.
        </p>
      </footer>
    </div>
  );
};
