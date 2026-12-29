import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { PageBanner } from './PageBanner';

interface PrivacyPolicyPageProps {
  onBack?: () => void;
  onOpenSettings?: () => void;
}

const LAST_UPDATED = '23 December 2026';
const CONTACT_EMAIL = 'eonixsrt@gmail.com';

const SECTIONS: {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}[] = [
  {
    id: 'who-we-are',
    title: '1. Who We Are & Scope',
    paragraphs: [
      'Dallara Spec Series (DSS) is a community-run Gran Turismo 7 Super Formula SF23 sim-racing championship featuring DSS1, DSS2, live standings, news, Driver of the Day voting, and Fantasy leagues. This Privacy Policy explains how personal information is collected, stored, used, and protected when you visit or use this website and web app.',
      'By using the site, signing in, saving a Fantasy lineup, voting, or submitting a bug report, you acknowledge the practices described on this page.',
    ],
  },
  {
    id: 'data-collected',
    title: '2. Information We Collect',
    paragraphs: [
      'We only collect the minimum data needed to run the championship and keep league features working smoothly:',
    ],
    bullets: [
      'Account details (when you sign in with Google): your display name, email address, email verification status, and unique Firebase user ID.',
      'Fantasy League entries: your chosen squad name, public manager handle, selected drivers and constructor, 2× Captain, locked weekly lineups, and whether you opt in to appear on the public leaderboard.',
      'Driver of the Day votes: your account ID, chosen driver, tier (DSS1 or DSS2), and round ID to help prevent duplicate votes.',
      'Bug reports: any title, category, severity, description, page area, and optional reporter name you submit, alongside the app version.',
      'Editor-uploaded media: images or short videos voluntarily uploaded by authorised league editors for the opening page, news articles, or team badges.',
      'Local browser storage: preferences such as Dark/Light Mode, text size, country/language, app icon style, followed drivers, optional custom display name/avatar, and a cached copy of the opening cover so it loads instantly.',
    ],
  },
  {
    id: 'what-we-dont-collect',
    title: '3. What We Do Not Do',
    paragraphs: [
      'Protecting our community grid matters to us:',
    ],
    bullets: [
      'We do not sell, rent, or trade your personal information to third parties.',
      'We do not display your email address on public leaderboards, news posts, or driver pages.',
      'We do not run third-party advertising networks, ad pixels, or cross-site tracking cookies.',
    ],
  },
  {
    id: 'how-used',
    title: '4. How We Use Your Information',
    paragraphs: [
      'We use the information above solely to operate and improve Dallara Spec Series:',
    ],
    bullets: [
      'To authenticate sign-ins and restrict admin tools (results, news, rosters, and opening cover) to the league owner and authorised editors.',
      'To calculate and display Fantasy League standings, locked weekly scores, and Driver of the Day totals.',
      'To review and fix technical or scoring issues reported through the Bug Report Centre.',
      'To remember your display settings locally on your own device.',
    ],
  },
  {
    id: 'third-parties',
    title: '5. Service Providers & Third-Party Links',
    paragraphs: [
      'This site relies on Google Firebase (Authentication and Cloud Firestore) to securely handle sign-in and cloud data storage, and loads fonts from Google Fonts. When you subscribe to calendar feeds or open external links (such as Google Calendar or partner pages), those services apply their own privacy policies.',
      'Any personal information processed through Google Firebase is handled in accordance with Google’s privacy and security standards.',
    ],
  },
  {
    id: 'your-choices',
    title: '6. Your Controls, Retention & Rights',
    paragraphs: [
      'Depending on where you live (including under UK GDPR, EU GDPR, and similar privacy laws), you may have the right to access, correct, export, or request deletion of your personal data, or to withdraw consent for public display.',
    ],
    bullets: [
      'Fantasy visibility & deletion: untick “Show my squad on the public leaderboard” or delete your saved DSS1/DSS2 squad at any time inside the Fantasy tab.',
      'Local settings: clear or reset all local browser preferences, avatar overrides, and followed drivers at any time inside Settings.',
      'Account or bug report deletion: email us directly and we will remove your requested records within a reasonable timeframe (usually within 30 days).',
    ],
  },
  {
    id: 'children',
    title: '7. Children’s Privacy',
    paragraphs: [
      'This site is not intentionally directed at children under 13 (or the minimum age required for digital consent in your country). If you are a parent or guardian and believe a child has submitted personal information without permission, please contact us so we can remove it promptly.',
    ],
  },
  {
    id: 'security',
    title: '8. Security & Data Storage',
    paragraphs: [
      'Access to cloud records is restricted by Firestore security rules so users can only edit or delete their own Fantasy squads and verified editors are required for league administration. No online service can guarantee 100% security, so please avoid sharing passwords, payment card details, or sensitive personal data inside bug reports, squad names, or public handles.',
    ],
  },
  {
    id: 'disclaimer',
    title: '9. Trademarks, Community Disclaimer & Liability',
    paragraphs: [
      'Dallara Spec Series is an independent, fan-run sim-racing league. It is not affiliated with, endorsed by, sponsored by, or officially connected with Sony Interactive Entertainment, Polyphony Digital, Gran Turismo 7, Dallara Automobili, Japan Race Promotion / Super Formula, Formula 1, or any real-world racing series or manufacturer. All third-party names, logos, and trademarks belong to their respective owners.',
      'Championship standings, Fantasy scoring, statistics, news articles, store previews, and membership information are provided “as is” for community and entertainment purposes without warranties of uninterrupted service or accuracy. To the maximum extent permitted by applicable law, the league organisers are not liable for any indirect or incidental loss arising from use of the site.',
      'Any paid VIP membership (€3.00 per month) may be cancelled at any time by emailing eonixsrt@gmail.com before the next monthly renewal date; access continues until the end of the current paid month and all payments are strictly non-refundable. External product links in the Store open third-party websites governed by their own terms and privacy policies. This notice is published for community transparency and does not constitute formal legal advice; consider having a qualified solicitor review your policies for your specific jurisdiction.',
    ],
  },
  {
    id: 'updates',
    title: '10. Changes to This Policy',
    paragraphs: [
      'We may update this Privacy Policy as league features evolve. When we do, the “Last updated” date at the top of this page will change. Continuing to use the site after an update means you accept the revised policy.',
    ],
  },
];

export function PrivacyPolicyPage({
  onBack,
  onOpenSettings,
}: PrivacyPolicyPageProps) {
  return (
    <div>
      <PageBanner
        kicker={`Legal & Privacy · Last updated ${LAST_UPDATED}`}
        title="Privacy Policy"
        subtitle="How Dallara Spec Series handles your sign-in details, Fantasy lineups, votes, local device storage, and community disclaimers."
        rightSlot={
          onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 bg-[#0A0B0E]/85 hover:bg-[#1A1E27] border border-white/15 text-[#F5F7FA] font-display italic font-bold text-xs tracking-[0.06em] uppercase rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#FF6B00]" />
              Back to Home
            </button>
          )
        }
      />

      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        {/* Quick summary card */}
        <section className="f1-panel-bg border border-white/12 rounded-md p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-3.5 min-w-0">
            <ShieldCheck className="w-6 h-6 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display-italic text-2xl uppercase text-[#F5F7FA] leading-none">
                Plain-English Summary
              </h2>
              <p className="text-sm text-[#B6BDC9] leading-relaxed">
                We only store what is needed to run sign-ins, Fantasy squads, Driver of the Day voting, bug reports, and your device preferences. We never sell your data, never run ad trackers, and never show your email address publicly.
              </p>
            </div>
          </div>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-4 py-2 bg-[#1A1E27] hover:bg-[#232936] border border-white/12 text-[#F5F7FA] text-xs font-semibold rounded-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Manage Local Data
            </button>
          )}
        </section>

        {/* Policy sections */}
        <div className="space-y-4">
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="border border-white/10 bg-[#12141A] rounded-md p-6 space-y-3"
            >
              <h2 className="font-display font-bold text-xl sm:text-2xl text-[#F5F7FA] tracking-tight">
                {section.title}
              </h2>
              {section.paragraphs.map((text, idx) => (
                <p
                  key={idx}
                  className="text-sm text-[#C7CEDB] leading-relaxed"
                >
                  {text}
                </p>
              ))}
              {section.bullets && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#C7CEDB] leading-relaxed">
                  {section.bullets.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Contact box */}
        <section className="border border-[#FF6B00]/35 bg-[#12141A] rounded-md p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-display-italic text-xl uppercase text-[#F5F7FA] leading-none">
                Contact &amp; Data Requests
              </h2>
              <p className="text-sm text-[#B6BDC9]">
                Questions about privacy, trademark notices, or deleting your league data? Email the organisers directly.
              </p>
            </div>
          </div>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="px-4 py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-semibold rounded-sm whitespace-nowrap shrink-0 transition-colors"
          >
            {CONTACT_EMAIL}
          </a>
        </section>
      </div>
    </div>
  );
}
