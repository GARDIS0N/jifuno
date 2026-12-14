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
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col justify-between selection:bg-app-primary selection:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-app-line bg-app-card px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('app');
            }}
            className="w-10 h-10 rounded-2xl bg-app-surface border border-app-line flex items-center justify-center text-xl shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
            title="Return to Jifuno"
          >
            🇰🇪
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-app-text tracking-tight">Jifuno</span>
              <span className="text-[10px] bg-app-surface text-app-primary font-bold px-2 py-0.5 rounded-full border border-app-line">
                CBC
              </span>
            </div>
            <p className="text-[10px] text-app-primary font-medium">Child Safety & Compliance</p>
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
            className="text-xs font-bold px-3 py-1.5 rounded-xl border border-app-line bg-app-surface text-app-text hover:bg-app-card transition-all cursor-pointer min-h-[38px]"
          >
            {lang === 'en' ? '🇰🇪 Kiswahili' : '🇬🇧 English'}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onNavigate('app');
            }}
            className="text-xs font-bold px-3.5 py-1.5 rounded-xl border border-app-line bg-app-card hover:bg-app-surface text-app-text transition-all cursor-pointer min-h-[38px]"
          >
            ← Back to App
          </button>
        </div>
      </header>

      {/* Nav Tabs */}
      <div className="bg-app-surface border-b border-app-line px-4 sm:px-8 py-2.5 flex items-center justify-center gap-2 sm:gap-4 overflow-x-auto text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onNavigate('privacy');
          }}
          className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
            documentType === 'privacy'
              ? 'bg-app-primary text-white shadow-md'
              : 'text-app-text-muted hover:text-app-text'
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
              ? 'bg-app-primary text-white shadow-md'
              : 'text-app-text-muted hover:text-app-text'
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
              ? 'bg-error-soft border border-error-soft-border text-error-soft-text shadow-sm'
              : 'text-error-soft-text hover:opacity-80'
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
            <div className="space-y-3 border-b border-app-line pb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-error-soft border border-error-soft-border text-error-soft-text text-xs font-semibold">
                <span>🛡️</span>
                <span>Kenya Data Protection Act 2019 (Section 40) & Google Play Compliance</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-app-text tracking-tight">
                {lang === 'sw'
                  ? 'Kufuta Akaunti na Data ya Mwanafunzi'
                  : 'Account & Child Data Deletion Policy'}
              </h1>
              <p className="text-sm sm:text-base text-app-text-muted font-medium leading-relaxed">
                {lang === 'sw'
                  ? 'Wazazi na walezi wana haki kamili ya kufuta data yote ya mwanafunzi wakati wowote bila vizuizi.'
                  : 'Parents and guardians have the absolute right to delete all student records, quiz history, and contact details.'}
              </p>
            </div>

            {/* In-App Deletion Instructions */}
            <div className="p-6 rounded-3xl bg-app-card border border-app-line space-y-3 shadow-sm">
              <h2 className="text-base font-black text-app-primary flex items-center gap-2">
                <span>📱</span>
                <span>{lang === 'sw' ? 'Njia ya 1: Kufuta Ndani ya Programu (Mara Moja)' : 'Method 1: Instant In-App Deletion'}</span>
              </h2>
              <ol className="space-y-2 text-xs sm:text-sm text-app-text list-decimal list-inside leading-relaxed">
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
            <div className="p-6 rounded-3xl bg-app-card border border-app-line space-y-3 shadow-sm">
              <h2 className="text-base font-black text-app-text flex items-center gap-2">
                <span>✉️</span>
                <span>{lang === 'sw' ? 'Njia ya 2: Ombi Kupitia Barua Pepe (Email Request)' : 'Method 2: Email Deletion Request'}</span>
              </h2>
              <p className="text-xs sm:text-sm text-app-text-muted leading-relaxed">
                {lang === 'sw'
                  ? 'Ikiwa huwezi kufungua programu au ungependa data ya familia ifutwe moja kwa moja na afisa wetu wa faragha:'
                  : 'If you have uninstalled the app or prefer assistance from our Data Protection Officer:'}
              </p>
              <div className="p-4 rounded-2xl bg-app-surface border border-app-line space-y-2 text-xs font-mono">
                <p className="text-app-primary">
                  To: <strong>{getLegalContactEmail()}</strong>
                </p>
                <p className="text-app-text">
                  Subject: <strong>Jifuno Data Deletion Request (Section 40 DPA)</strong>
                </p>
                <p className="text-app-text-muted text-[11px]">
                  {lang === 'sw'
                    ? 'Taja nambari ya simu au barua pepe uliyotumia wakati wa usajili. Tutathibitisha na kufuta ndani ya saa 48.'
                    : 'Include the registered parent phone number or email address. We process requests within 48 hours.'}
                </p>
              </div>
            </div>

            {/* Scope of Deleted Data */}
            <div className="p-5 rounded-2xl bg-app-surface border border-app-line space-y-2 text-xs text-app-text-muted">
              <span className="font-bold text-app-text block">
                {lang === 'sw' ? 'Ni data gani itakayofutwa kabisa?' : 'What data is permanently deleted?'}
              </span>
              <ul className="list-disc list-inside space-y-1 text-app-text-muted">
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
            <div className="space-y-3 border-b border-app-line pb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-app-surface border border-app-line text-app-primary text-xs font-semibold">
                <span>🛡️</span>
                <span>Kenyan CBC Learning Safeguards</span>
                <span className="text-app-text-muted">•</span>
                <span className="text-[11px] text-app-text-muted font-mono">v{doc.version}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-app-text tracking-tight">
                {doc.title}
              </h1>
              <p className="text-sm sm:text-base text-app-text-muted font-medium leading-relaxed">
                {doc.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-app-text-muted pt-1">
                <span>Last updated: <strong className="text-app-text">{doc.lastUpdated}</strong></span>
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
