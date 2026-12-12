import React from 'react';
import { ImagePlus, ThumbsUp, Users } from 'lucide-react';
import { Experience } from '../types/roblox';

interface BlankExperienceCardProps {
  onClick?: () => void;
  compact?: boolean;
  creatorName?: string;
}

/** Blank placeholder card matching the user's exact specification:
 *  16:9 thumbnail frame, "No Experiences Yet", "By @Creator", "0% 👍", "0 👤"
 */
export const BlankExperienceCard: React.FC<BlankExperienceCardProps> = ({
  onClick,
  compact = false,
  creatorName = 'Creator',
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group text-left flex flex-col rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-white ${
        onClick ? 'cursor-pointer hover:bg-white/[0.03]' : 'cursor-default'
      } ${compact ? 'w-full' : 'w-[228px] sm:w-[244px] shrink-0'}`}
    >
      {/* 16:9 Dashed/Dark Placeholder Thumbnail Frame */}
      <div className="w-full aspect-video rounded-lg bg-[#191b1d] border border-dashed border-white/[0.14] group-hover:border-white/[0.28] transition-colors flex flex-col items-center justify-center gap-1.5 overflow-hidden">
        <div className="w-9 h-9 rounded-md bg-[#232527] flex items-center justify-center text-[#8a8d93] group-hover:text-white transition-colors">
          <ImagePlus className="w-4 h-4" strokeWidth={1.75} />
        </div>
        <span className="text-[11px] font-medium text-[#8a8d93] group-hover:text-[#bdbebf] transition-colors">
          16:9 Slot
        </span>
      </div>

      {/* Card Copy & Metrics */}
      <div className="pt-2 px-0.5 space-y-0.5">
        <p className="text-[14px] font-semibold text-[#bdbebf] truncate leading-snug">
          No Experiences Yet
        </p>
        <p className="text-[12px] text-[#8a8d93] truncate">
          By @{creatorName}
        </p>
        <div className="flex items-center gap-3 pt-0.5 text-[12px] text-[#8a8d93] font-mono-tabular">
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>0%</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>0</span>
          </span>
        </div>
      </div>
    </button>
  );
};

interface PopulatedExperienceCardProps {
  experience: Experience;
  onSelect: (exp: Experience) => void;
  gridMode?: boolean;
}

export const PopulatedExperienceCard: React.FC<PopulatedExperienceCardProps> = ({
  experience,
  onSelect,
  gridMode = false,
}) => {
  const totalVotes = experience.likes + experience.dislikes;
  const likePercent =
    totalVotes > 0 ? Math.round((experience.likes / totalVotes) * 100) : 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(experience)}
      className={`group text-left flex flex-col rounded-lg transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
        gridMode ? 'w-full' : 'w-[228px] sm:w-[244px] shrink-0'
      }`}
    >
      {/* 16:9 Experience Thumbnail */}
      <div className="relative w-full aspect-video rounded-lg bg-[#191b1d] border border-white/[0.08] group-hover:border-white/25 overflow-hidden transition-colors">
        {experience.thumbnailUrl ? (
          <img
            src={experience.thumbnailUrl}
            alt={experience.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        ) : (
          <div
            className="w-full h-full flex flex-col justify-between p-3 relative"
            style={{
              background: `linear-gradient(135deg, ${experience.accentColor}38 0%, #191b1d 70%, #111214 100%)`,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-white/70">
                {experience.genre}
              </span>
              {!experience.isPublic && (
                <span className="text-[11px] font-medium text-[#bdbebf]">
                  Private
                </span>
              )}
            </div>
            <div className="text-[15px] font-bold text-white truncate">
              {experience.title}
            </div>
          </div>
        )}
      </div>

      {/* Card Metadata */}
      <div className="pt-2 px-0.5 space-y-0.5 w-full">
        <p className="text-[14px] font-semibold text-white group-hover:text-white truncate leading-snug">
          {experience.title}
        </p>
        <p className="text-[12px] text-[#8a8d93] truncate">
          By @{experience.creator}
        </p>
        <div className="flex items-center gap-3 pt-0.5 text-[12px] text-[#bdbebf] font-mono-tabular">
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="w-3.5 h-3.5 text-[#8a8d93]" strokeWidth={1.8} />
            <span>{likePercent}%</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#8a8d93]" strokeWidth={1.8} />
            <span>{experience.activePlayers.toLocaleString()}</span>
          </span>
        </div>
      </div>
    </button>
  );
};
