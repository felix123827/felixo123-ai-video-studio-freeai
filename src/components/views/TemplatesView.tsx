import React, { useState } from 'react';
import { LayoutTemplate, PlayCircle } from 'lucide-react';
import type { AspectRatio } from '../../../shared/types';

export interface TemplatePreset {
  id: string;
  name: string;
  category: string;
  aspectRatio: AspectRatio;
  description: string;
  starterScenes: Array<{
    title: string;
    visualDescription: string;
    narration: string;
    durationSec: number;
  }>;
}

const TEMPLATES: TemplatePreset[] = [
  {
    id: 'yt-video',
    name: 'YouTube Video Explainer',
    category: 'YouTube Videos',
    aspectRatio: '16:9',
    description: 'Attention hook, structured core breakdown, example, and subscribe CTA.',
    starterScenes: [
      { title: 'Opening Hook', visualDescription: 'Bold headline title card', narration: 'Here is the simplest way to master this today.', durationSec: 5 },
      { title: 'Core Concept', visualDescription: 'Visual demonstration or diagram', narration: 'Start with the core framework before adding complexity.', durationSec: 8 },
      { title: 'Practical Example', visualDescription: 'Real workflow walkthrough', narration: 'Watch how this works step by step.', durationSec: 7 },
      { title: 'Outro & Subscribe', visualDescription: 'Channel branding end card', narration: 'Subscribe and hit the bell for the next episode.', durationSec: 4 },
    ],
  },
  {
    id: 'yt-shorts',
    name: 'YouTube Shorts Fast Tip',
    category: 'YouTube Shorts',
    aspectRatio: '9:16',
    description: 'High-retention vertical 9:16 short structured for 20-second completion.',
    starterScenes: [
      { title: '3-Second Hook', visualDescription: 'Centered vertical bold caption', narration: 'Stop making this common mistake.', durationSec: 3 },
      { title: 'Solution Reveal', visualDescription: 'Fast split comparison shot', narration: 'Use this 2-step checklist instead for instant results.', durationSec: 9 },
      { title: 'Loop & CTA', visualDescription: 'Follow prompt overlay', narration: 'Save this short and subscribe for daily tips.', durationSec: 4 },
    ],
  },
  {
    id: 'tiktok-story',
    name: 'TikTok Creator Story',
    category: 'TikTok Videos',
    aspectRatio: '9:16',
    description: 'Punchy vertical storytelling with hook, behind-the-scenes, and comment prompt.',
    starterScenes: [
      { title: 'Pattern Interrupt', visualDescription: 'Close-up opening frame', narration: 'Nobody talks about this part of building a brand.', durationSec: 4 },
      { title: 'The Turning Point', visualDescription: 'Dynamic vertical b-roll', narration: 'Once we simplified our process, everything clicked.', durationSec: 8 },
      { title: 'Comment CTA', visualDescription: 'On-screen question prompt', narration: 'Drop your thoughts in the comments below.', durationSec: 4 },
    ],
  },
  {
    id: 'ig-reels',
    name: 'Instagram Reels Showcase',
    category: 'Instagram Reels',
    aspectRatio: '9:16',
    description: 'Aesthetic vertical showcase designed for visual transitions and music.',
    starterScenes: [
      { title: 'Visual Teaser', visualDescription: 'Moody atmospheric intro frame', narration: 'Three details that elevate your presentation.', durationSec: 4 },
      { title: 'Feature Highlight', visualDescription: 'Clean vertical showcase', narration: 'Clean pacing, crisp audio, and readable captions.', durationSec: 8 },
      { title: 'Share & Save', visualDescription: 'Brand card', narration: 'Share this reel with your creative team.', durationSec: 4 },
    ],
  },
  {
    id: 'fb-ad',
    name: 'Facebook Direct-Response Advert',
    category: 'Facebook Adverts',
    aspectRatio: '1:1',
    description: 'Square 1:1 feed advert following Problem → Agitate → Solution → Offer.',
    starterScenes: [
      { title: 'Customer Problem', visualDescription: 'Relatable pain point visual', narration: 'Spending hours editing videos manually every week?', durationSec: 4 },
      { title: 'Solution Demo', visualDescription: 'Product workflow in action', narration: 'Turn scripts into finished videos in minutes.', durationSec: 7 },
      { title: 'Limited Offer CTA', visualDescription: 'Brand logo and offer callout', narration: 'Click Learn More to get started today.', durationSec: 4 },
    ],
  },
  {
    id: 'biz-ad',
    name: 'Business Brand Commercial',
    category: 'Business Advertisements',
    aspectRatio: '16:9',
    description: 'Widescreen commercial spot for company websites, TV screens, and LinkedIn.',
    starterScenes: [
      { title: 'Brand Promise', visualDescription: 'Wide establishing brand shot', narration: 'Modern businesses move at the speed of clear storytelling.', durationSec: 5 },
      { title: 'Client Outcomes', visualDescription: 'Service showcase montage', narration: 'We help teams deliver consistent quality on every campaign.', durationSec: 7 },
      { title: 'Contact & Website', visualDescription: 'Clean corporate outro card', narration: 'Visit our website to book your consultation.', durationSec: 4 },
    ],
  },
  {
    id: 'edu-lesson',
    name: 'Educational Micro-Lesson',
    category: 'Educational Videos',
    aspectRatio: '16:9',
    description: 'Structured classroom or online course lesson with learning objective and recap.',
    starterScenes: [
      { title: 'Learning Objective', visualDescription: 'Topic title and key question', narration: 'In this lesson, you will learn three foundational rules.', durationSec: 5 },
      { title: 'Key Principle', visualDescription: 'Clean labeled visual slide', narration: 'First, understand why context drives every decision.', durationSec: 9 },
      { title: 'Quick Recap', visualDescription: 'Summary bullet points', narration: 'Review these takeaways before moving to the next module.', durationSec: 5 },
    ],
  },
  {
    id: 'tutorial-step',
    name: 'Software & How-To Tutorial',
    category: 'Tutorials',
    aspectRatio: '16:9',
    description: 'Clear step-by-step instructional guide with numbered chapters.',
    starterScenes: [
      { title: 'What We Are Building', visualDescription: 'Final result preview', narration: 'Today we are setting up a complete workflow from scratch.', durationSec: 5 },
      { title: 'Step 1 & Step 2', visualDescription: 'Screen capture or diagram', narration: 'Configure your workspace settings, then import your media.', durationSec: 9 },
      { title: 'Final Check', visualDescription: 'Completed checklist card', narration: 'Export and verify your final result.', durationSec: 4 },
    ],
  },
  {
    id: 'product-promo',
    name: 'Product Launch Promotion',
    category: 'Product Promotions',
    aspectRatio: '1:1',
    description: 'High-impact square product reveal highlighting top 3 customer benefits.',
    starterScenes: [
      { title: 'Product Reveal', visualDescription: 'Hero product angle', narration: 'Introducing our newest release, engineered for speed.', durationSec: 4 },
      { title: 'Top Benefits', visualDescription: 'Detail shots with text overlays', narration: 'Faster setup, reliable performance, and effortless portability.', durationSec: 7 },
      { title: 'Order Now', visualDescription: 'Store CTA card', narration: 'Order now with launch week savings.', durationSec: 4 },
    ],
  },
  {
    id: 'documentary',
    name: 'Mini Documentary Narrative',
    category: 'Documentary Videos',
    aspectRatio: '16:9',
    description: 'Cinematic storytelling structure with prologue, turning point, and epilogue.',
    starterScenes: [
      { title: 'Prologue', visualDescription: 'Atmospheric wide landscape', narration: 'Every transformative idea begins quietly, long before anyone notices.', durationSec: 6 },
      { title: 'The Turning Point', visualDescription: 'Archival or high-contrast scene', narration: 'When the old way stopped working, a new approach emerged.', durationSec: 8 },
      { title: 'Epilogue', visualDescription: 'Reflective closing frame', narration: 'And its impact continues to shape what comes next.', durationSec: 5 },
    ],
  },
  {
    id: 'motivational',
    name: 'Daily Motivational Reel',
    category: 'Motivational Videos',
    aspectRatio: '9:16',
    description: 'Inspiring vertical narrative built for impactful voiceover and music swells.',
    starterScenes: [
      { title: 'Opening Truth', visualDescription: 'Dark minimalist typography frame', narration: 'Consistency outperforms intensity every single time.', durationSec: 5 },
      { title: 'The Mindset Shift', visualDescription: 'Slow motion action clip', narration: 'Show up on the days when nobody is watching.', durationSec: 6 },
      { title: 'Closing Charge', visualDescription: 'Bold finale statement', narration: 'Start today. Keep building.', durationSec: 4 },
    ],
  },
  {
    id: 'presentation',
    name: 'Executive Presentation Video',
    category: 'Presentation Videos',
    aspectRatio: '16:9',
    description: 'Quarterly business or pitch deck summary converted into a crisp narrated video.',
    starterScenes: [
      { title: 'Executive Summary', visualDescription: 'Clean deck cover slide', narration: 'Here is our strategic overview and milestone progress.', durationSec: 5 },
      { title: 'Key Metrics & Roadmap', visualDescription: 'Structured chart or slide visual', narration: 'Execution across core deliverables stayed ahead of schedule.', durationSec: 8 },
      { title: 'Next Steps', visualDescription: 'Action items & Q&A card', narration: 'Thank you. Reach out to the team with any follow-up questions.', durationSec: 4 },
    ],
  },
];

interface TemplatesViewProps {
  onUseTemplate: (template: TemplatePreset) => Promise<void>;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({ onUseTemplate }) => {
  const [filter, setFilter] = useState<'all' | AspectRatio>('all');
  const [creatingId, setCreatingId] = useState<string | null>(null);

  const visible = TEMPLATES.filter((t) => filter === 'all' || t.aspectRatio === filter);

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 max-w-6xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Video Templates</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Create an editable project pre-loaded with structured scenes across 16:9, 9:16, and 1:1 formats.
          </p>
        </div>

        <div className="flex gap-1.5 p-1 rounded-lg bg-[#0e121c] border border-[#1e2536] self-start">
          {(['all', '16:9', '9:16', '1:1'] as const).map((ratio) => (
            <button
              key={ratio}
              onClick={() => setFilter(ratio)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filter === ratio
                  ? 'bg-blue-600/25 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {ratio === 'all' ? 'All Formats' : ratio}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((tpl) => (
          <div
            key={tpl.id}
            className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-blue-400 font-medium">
                  <LayoutTemplate className="w-3.5 h-3.5" />
                  {tpl.category}
                </span>
                <span className="font-mono tabular-nums text-slate-300">{tpl.aspectRatio}</span>
              </div>
              <h3 className="text-sm font-semibold text-white">{tpl.name}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{tpl.description}</p>
              <div className="text-xs text-slate-500 tabular-nums">
                {tpl.starterScenes.length} starter scenes
              </div>
            </div>

            <button
              disabled={creatingId === tpl.id}
              onClick={async () => {
                setCreatingId(tpl.id);
                try {
                  await onUseTemplate(tpl);
                } finally {
                  setCreatingId(null);
                }
              }}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-semibold text-white disabled:opacity-50"
            >
              <PlayCircle className="w-4 h-4" />
              {creatingId === tpl.id ? 'Creating Project...' : 'Use Template'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
