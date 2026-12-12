import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  Play,
  RefreshCw,
  Server,
  ShoppingBag,
  Star,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { AvatarConfig, Experience } from '../types/roblox';
import { ExperiencePlayViewport } from './ExperiencePlayViewport';
import { resolveThumbnailSrc } from '../utils/thumbnailGenerator';

interface ExperienceDetailsModalProps {
  experience: Experience | null;
  avatarConfig: AvatarConfig;
  username: string;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onVote: (id: string, vote: 'up' | 'down') => void;
  onEnterPlay: (id: string) => void;
  onLeavePlay: (id: string) => void;
}

type DetailTab = 'About' | 'Store' | 'Servers';

export const ExperienceDetailsModal: React.FC<ExperienceDetailsModalProps> = ({
  experience,
  avatarConfig,
  username,
  onClose,
  onToggleFavorite,
  onVote,
  onEnterPlay,
  onLeavePlay,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('About');
  const [isPlaying3D, setIsPlaying3D] = useState(false);

  useEffect(() => {
    setIsPlaying3D(false);
    setActiveTab('About');
  }, [experience?.id]);

  // Ensure leaving active play session if modal unmounts/closes
  const expId = experience?.id ?? null;
  const handleExitPlay = () => {
    if (isPlaying3D && expId) {
      onLeavePlay(expId);
    }
    setIsPlaying3D(false);
  };

  const handleCloseAll = () => {
    handleExitPlay();
    onClose();
  };

  if (!experience) return null;

  const totalVotes = experience.likes + experience.dislikes;
  const likePercent =
    totalVotes > 0 ? Math.round((experience.likes / totalVotes) * 100) : 0;
  const bannerThumb = resolveThumbnailSrc(
    experience.thumbnailUrl,
    experience.title,
    experience.genre,
    experience.accentColor
  );

  const handleLaunchPlay = () => {
    setIsPlaying3D(true);
    onEnterPlay(experience.id);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-black/75 ${
        isPlaying3D
          ? 'items-stretch sm:items-center p-0 sm:p-6'
          : 'items-end sm:items-center p-0 sm:p-6'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="exp-detail-title"
      onClick={handleCloseAll}
    >
      <div
        className={`w-full bg-[#191b1d] border-white/[0.12] shadow-2xl overflow-hidden flex flex-col ${
          isPlaying3D
            ? 'h-[100dvh] sm:h-auto sm:max-w-[960px] sm:max-h-[92vh] rounded-none sm:rounded-xl sm:border'
            : 'max-w-[960px] max-h-[92dvh] rounded-t-2xl sm:rounded-xl border-t sm:border'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header (hidden on mobile during full-screen 3D play since HUD has Leave) */}
        <div
          className={`px-5 py-3.5 border-b border-white/[0.08] items-center justify-between shrink-0 ${
            isPlaying3D ? 'hidden sm:flex' : 'flex'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-semibold text-[#bdbebf] truncate">
              {isPlaying3D ? `Playing: ${experience.title}` : 'Experience Details'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCloseAll}
            aria-label="Close experience details"
            className="w-9 h-9 rounded-md flex items-center justify-center text-[#bdbebf] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body / Full-Screen 3D Canvas on Mobile */}
        <div
          className={
            isPlaying3D
              ? 'flex-1 h-full sm:h-auto sm:p-6'
              : 'overflow-y-auto p-4 sm:p-6 pb-safe space-y-6'
          }
        >
          {isPlaying3D ? (
            <ExperiencePlayViewport
              experience={experience}
              avatarConfig={avatarConfig}
              username={username}
              onExit={handleExitPlay}
            />
          ) : (
            <>
              {/* Hero Split: 16:9 Thumbnail Banner + Title / Play CTA */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                <div className="md:col-span-7 aspect-video rounded-lg bg-[#111214] border border-white/[0.08] overflow-hidden">
                  {bannerThumb ? (
                    <img
                      src={bannerThumb}
                      alt={experience.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex flex-col justify-between p-5"
                      style={{
                        background: `linear-gradient(135deg, ${experience.accentColor}40 0%, #191b1d 70%, #111214 100%)`,
                      }}
                    >
                      <span className="self-start px-2.5 py-1 rounded bg-black/60 text-[11px] font-semibold text-white">
                        {experience.genre}
                      </span>
                      <p className="text-[20px] font-bold text-white truncate">
                        {experience.title}
                      </p>
                    </div>
                  )}
                </div>

                {/* Right Info & Bright Green Play Button */}
                <div className="md:col-span-5 flex flex-col justify-between gap-4 min-w-0">
                  <div>
                    <h2
                      id="exp-detail-title"
                      className="text-[22px] sm:text-[24px] font-bold text-white leading-tight break-words"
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
                      {experience.genre} · {experience.category} · Max{' '}
                      {experience.maxPlayers || 20} Players
                    </p>
                  </div>

                  <div className="space-y-3">
                    {/* Bright Green Play Button (#00b06f) launching 3D Viewport */}
                    <button
                      type="button"
                      onClick={handleLaunchPlay}
                      className="w-full h-12 rounded-lg bg-[#00b06f] hover:bg-[#029d63] active:scale-[0.99] text-white font-bold text-[16px] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <Play className="w-5 h-5 fill-white" />
                      <span>Play 3D Experience</span>
                    </button>

                    {experience.externalUrl.trim() && (
                      <a
                        href={experience.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-9 rounded-lg bg-[#111214] border border-white/[0.1] hover:border-white/25 text-[12px] font-semibold text-[#bdbebf] hover:text-white flex items-center justify-center gap-1.5"
                      >
                        <span>Open External Experience URL</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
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
                            'No description provided for this experience.'}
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
                          <p className="text-[12px] text-[#8a8d93]">Server Size</p>
                          <p className="text-[15px] font-semibold text-white font-mono-tabular mt-0.5">
                            {experience.maxPlayers || 20}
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
                            {experience.updatedAt || 'Today'}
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
                          Active Server Instance
                        </h3>
                        <button
                          type="button"
                          onClick={handleLaunchPlay}
                          className="h-8 px-3 rounded-md bg-[#00b06f] hover:bg-[#029d63] text-[12px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Join Server</span>
                        </button>
                      </div>

                      <div className="p-4 bg-[#111214] border border-white/[0.08] rounded-lg flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Server className="w-5 h-5 text-[#00b06f]" />
                          <div>
                            <p className="text-[13px] font-semibold text-white">
                              Public 3D Instance #{experience.id.slice(-4).toUpperCase()}
                            </p>
                            <p className="text-[12px] text-[#8a8d93] inline-flex items-center gap-1 font-mono-tabular">
                              <Users className="w-3.5 h-3.5" />
                              <span>
                                {experience.activePlayers} of {experience.maxPlayers || 20} players
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleLaunchPlay}
                          className="h-8 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.1] text-[12px] font-semibold text-white cursor-pointer"
                        >
                          Join
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
