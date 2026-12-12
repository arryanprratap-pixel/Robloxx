import React, { useState } from 'react';
import {
  ExternalLink,
  Play,
  RefreshCw,
  Server,
  ShoppingBag,
  Star,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { Experience } from '../types/roblox';

interface ExperienceDetailsModalProps {
  experience: Experience | null;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onVote: (id: string, vote: 'up' | 'down') => void;
}

type DetailTab = 'About' | 'Store' | 'Servers';

export const ExperienceDetailsModal: React.FC<ExperienceDetailsModalProps> = ({
  experience,
  onClose,
  onToggleFavorite,
  onVote,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('About');
  const [launchNotice, setLaunchNotice] = useState<string | null>(null);

  if (!experience) return null;

  const totalVotes = experience.likes + experience.dislikes;
  const likePercent =
    totalVotes > 0 ? Math.round((experience.likes / totalVotes) * 100) : 0;

  const handlePlay = () => {
    if (experience.externalUrl.trim()) {
      setLaunchNotice(
        `External experience link ready: ${experience.externalUrl.trim()}`
      );
    } else {
      setLaunchNotice(
        'Blank platform template slot — attach an external experience URL in Create to connect a destination.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exp-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[920px] max-h-[90vh] bg-[#191b1d] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <span className="text-[13px] font-semibold text-[#bdbebf]">
            Experience Details
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close experience details"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Hero Split: 16:9 Banner + Title / Play CTA */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            {/* Large 16:9 Banner Slot */}
            <div className="md:col-span-7 aspect-video rounded-lg bg-[#111214] border border-white/[0.08] overflow-hidden">
              {experience.thumbnailUrl ? (
                <img
                  src={experience.thumbnailUrl}
                  alt={experience.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex flex-col justify-between p-5"
                  style={{
                    background: `linear-gradient(135deg, ${experience.accentColor}48 0%, #191b1d 70%, #111214 100%)`,
                  }}
                >
                  <div className="flex items-center justify-between text-[12px] text-white/75 font-medium">
                    <span>{experience.genre}</span>
                    <span>{experience.isPublic ? 'Public' : 'Private'}</span>
                  </div>
                  <div>
                    <p className="text-[22px] font-bold text-white leading-tight">
                      {experience.title}
                    </p>
                    <p className="text-[13px] text-[#bdbebf] mt-1">
                      16:9 Experience Banner Slot
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right Info & Bright Green Play Button */}
            <div className="md:col-span-5 flex flex-col justify-between gap-4">
              <div>
                <h2
                  id="exp-detail-title"
                  className="text-[24px] font-bold text-white leading-tight"
                >
                  {experience.title}
                </h2>
                <p className="text-[14px] text-[#bdbebf] mt-1.5">
                  By{' '}
                  <span className="text-white font-semibold">
                    @{experience.creator}
                  </span>
                </p>
                <p className="text-[12px] text-[#8a8d93] mt-1">
                  {experience.genre} · {experience.category}
                </p>
              </div>

              <div className="space-y-3">
                {/* Bright Green Play Button (#00b06f) */}
                <button
                  type="button"
                  onClick={handlePlay}
                  className="w-full h-12 rounded-lg bg-[#00b06f] hover:bg-[#029d63] active:scale-[0.99] text-white font-bold text-[16px] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Play className="w-5 h-5 fill-white" />
                  <span>Play</span>
                </button>

                {launchNotice && (
                  <div className="p-3 rounded-lg bg-[#111214] border border-white/[0.1] text-[12px] text-[#bdbebf] flex items-start justify-between gap-2">
                    <span className="break-all">{launchNotice}</span>
                    {experience.externalUrl.trim() && (
                      <a
                        href={experience.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#00b06f] hover:underline shrink-0 inline-flex items-center gap-1 font-semibold"
                      >
                        <span>Visit</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Favorite Star & Like / Dislike Thumbs */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(experience.id)}
                    className={`h-9 px-3 rounded-lg flex items-center gap-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                      experience.isFavorited
                        ? 'bg-[#232527] text-amber-400'
                        : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        experience.isFavorited ? 'fill-amber-400' : ''
                      }`}
                    />
                    <span className="font-mono-tabular">
                      {experience.favorites.toLocaleString()}
                    </span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onVote(experience.id, 'up')}
                      aria-label="Like experience"
                      className={`h-9 px-3 rounded-lg flex items-center gap-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                        experience.userVote === 'up'
                          ? 'bg-[#232527] text-[#00b06f]'
                          : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                      <span className="font-mono-tabular">
                        {experience.likes.toLocaleString()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onVote(experience.id, 'down')}
                      aria-label="Dislike experience"
                      className={`h-9 px-3 rounded-lg flex items-center gap-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                        experience.userVote === 'down'
                          ? 'bg-[#232527] text-red-400'
                          : 'text-[#bdbebf] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                      <span className="font-mono-tabular">
                        {experience.dislikes.toLocaleString()}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs: About, Store, Servers */}
          <div>
            <div
              className="flex items-center border-b border-white/[0.08]"
              role="tablist"
            >
              {(['About', 'Store', 'Servers'] as DetailTab[]).map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab)}
                    className={`relative flex-1 sm:flex-none sm:px-8 py-3 text-[14px] font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'text-[#8a8d93] hover:text-[#bdbebf]'
                    }`}
                  >
                    {tab}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab Panels */}
            <div className="pt-5">
              {activeTab === 'About' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-[14px] font-bold text-white mb-2">
                      Description
                    </h3>
                    <p className="text-[14px] text-[#bdbebf] leading-relaxed whitespace-pre-line">
                      {experience.description ||
                        'No description provided for this custom experience slot.'}
                    </p>
                  </div>

                  {/* Stats Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-white/[0.08]">
                    <div>
                      <p className="text-[12px] text-[#8a8d93]">Active</p>
                      <p className="text-[15px] font-semibold text-white font-mono-tabular mt-0.5">
                        {experience.activePlayers.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#8a8d93]">Favorites</p>
                      <p className="text-[15px] font-semibold text-white font-mono-tabular mt-0.5">
                        {experience.favorites.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#8a8d93]">Visits</p>
                      <p className="text-[15px] font-semibold text-white font-mono-tabular mt-0.5">
                        {experience.visits.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#8a8d93]">Rating</p>
                      <p className="text-[15px] font-semibold text-white font-mono-tabular mt-0.5">
                        {likePercent}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#8a8d93]">Updated</p>
                      <p className="text-[15px] font-semibold text-white font-mono-tabular mt-0.5">
                        {experience.updatedAt}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'Store' && (
                <div className="py-10 text-center bg-[#111214] border border-white/[0.06] rounded-lg">
                  <ShoppingBag
                    className="w-7 h-7 text-[#52555a] mx-auto mb-2"
                    strokeWidth={1.6}
                  />
                  <p className="text-[14px] font-semibold text-[#bdbebf]">
                    No passes or gear available
                  </p>
                  <p className="text-[12px] text-[#8a8d93] mt-1">
                    Experience passes and developer products added to this slot will appear here.
                  </p>
                </div>
              )}

              {activeTab === 'Servers' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-bold text-white">
                      Active Servers
                    </h3>
                    <button
                      type="button"
                      onClick={() => setLaunchNotice(null)}
                      className="h-8 px-3 rounded-md bg-[#232527] hover:bg-[#2c2e31] text-[12px] font-medium text-[#bdbebf] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  <div className="py-10 text-center bg-[#111214] border border-white/[0.06] rounded-lg">
                    <Server
                      className="w-7 h-7 text-[#52555a] mx-auto mb-2"
                      strokeWidth={1.6}
                    />
                    <p className="text-[14px] font-semibold text-[#bdbebf]">
                      No active servers
                    </p>
                    <p className="text-[12px] text-[#8a8d93] mt-1">
                      There are currently no running instances for this experience slot.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
