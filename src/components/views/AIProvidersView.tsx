
import React from 'react';
import {
  Globe,
  CreditCard,
  Monitor,
  Image,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

const providers = [
  {
    name: 'Google Flow / Veo',
    type: 'Free or paid access varies',
    access: 'Manual web tool',
    status: 'Manual setup',
    note: 'Generate externally, then import your video into the Media Library.',
    icon: Globe,
  },
  {
    name: 'Vheer',
    type: 'Free or paid access varies',
    access: 'Manual web tool',
    status: 'Manual setup',
    note: 'Use its website separately. Import finished media into your project.',
    icon: Image,
  },
  {
    name: 'Qwen',
    type: 'Free or paid access varies',
    access: 'Manual web tool',
    status: 'Manual setup',
    note: 'Check the current tools and limits on the provider website.',
    icon: Globe,
  },
  {
    name: 'Google Vids',
    type: 'Plan-dependent',
    access: 'Manual web tool',
    status: 'Manual setup',
    note: 'Create content externally and import supported media files.',
    icon: Image,
  },
  {
    name: 'Meta AI',
    type: 'Availability varies',
    access: 'Manual web tool',
    status: 'Manual setup',
    note: 'Use available features through Meta AI. No direct integration is enabled.',
    icon: Globe,
  },
];

const groups = [
  {
    title: 'Free and online tools',
    description: 'External services you can use separately and bring your finished media into the studio.',
    icon: Globe,
    items: providers,
  },
];

export const AIProvidersView: React.FC = () => {
  return (
    <main className="flex-1 min-h-0 overflow-y-auto bg-[#090b10] p-5 md:p-8">
      <div className="max-w-6xl mx-auto space-y-7">
        <div>
          <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <Globe className="w-4 h-4" />
            Provider management
          </div>
          <h1 className="text-2xl font-bold text-white">AI Providers</h1>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl">
            Manage the AI tools you can use with FELIXO123 AI Video Studio.
            Generate media with external services and import your finished files
            into your Media Library.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 flex gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-emerald-300">
              Your spending protection
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              No paid generation, API charges, or credit usage will be initiated
              by this dashboard. Paid services remain inactive unless you
              explicitly approve their use.
            </p>
          </div>
        </div>

        {groups.map((group) => (
          <section key={group.title} className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-white">{group.title}</h2>
              <p className="text-xs text-slate-500 mt-1">{group.description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {group.items.map((provider) => {
                const Icon = provider.icon;
                return (
                  <article
                    key={provider.name}
                    className="rounded-xl border border-[#252d40] bg-[#111622] p-4 flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                          <Icon className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            {provider.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {provider.type}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] rounded-full px-2 py-1 bg-amber-500/10 text-amber-300 border border-amber-500/20 whitespace-nowrap">
                        {provider.status}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Access</span>
                        <span className="text-slate-300">{provider.access}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Studio API</span>
                        <span className="text-amber-300">Not verified</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed border-t border-[#252d40] pt-3">
                      {provider.note}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#252d40] bg-[#111622] p-4">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="w-5 h-5 text-violet-400" />
              <h2 className="text-sm font-semibold text-white">Paid API providers</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Paid API connections are not configured. No API key is stored and
              no paid service can be activated from this initial dashboard.
            </p>
            <span className="inline-block mt-3 text-[11px] text-amber-300">
              <AlertCircle className="w-3 h-3 inline mr-1" />
              Disabled pending your approval
            </span>
          </div>

          <div className="rounded-xl border border-[#252d40] bg-[#111622] p-4">
            <div className="flex items-center gap-2 mb-3">
              <Monitor className="w-5 h-5 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Local AI generation</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Local video-generation models require substantially more memory
              and graphics power than this PC currently provides. Local editing
              and FFmpeg export remain available.
            </p>
            <span className="inline-block mt-3 text-[11px] text-slate-400">
              Hardware-limited
            </span>
          </div>
        </section>

        <div className="rounded-xl border border-[#252d40] bg-[#111622] p-4">
          <div className="flex items-center gap-2 mb-2">
            <ExternalLink className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-white">How media import works</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Open an external AI tool in your browser, create and download your
            media there, then return to FELIXO123 AI Video Studio. Use the Media
            Library upload feature to import the finished file into your project.
          </p>
        </div>
      </div>
    </main>
  );
};
