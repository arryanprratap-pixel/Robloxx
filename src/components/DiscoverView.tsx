import React, { useState } from 'react';
import { Compass, Eye, EyeOff, Plus } from 'lucide-react';
import { DiscoverCategory, Experience } from '../types/roblox';
import { BlankExperienceCard, PopulatedExperienceCard } from './ExperienceCard';

interface DiscoverViewProps {
  username: string;
  experiences: Experience[];
  searchQuery: string;
  onSelectExperience: (exp: Experience) => void;
  onOpenCreateModal: () => void;
}

const CATEGORIES: DiscoverCategory[] = [
  'All',
  'Top Trending',
  'Up-and-Coming',
  'Most Engaging',
];

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  username,
  experiences,
  searchQuery,
  onSelectExperience,
  onOpenCreateModal,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<DiscoverCategory>('All');
  const [showEmptyMessage, setShowEmptyMessage] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredExperiences = experiences.filter((exp) => {
    if (!exp.isPublic) return false;
    if (selectedCategory !== 'All' && exp.category !== selectedCategory) {
      return false;
    }
    if (normalizedQuery) {
      return (
        exp.title.toLowerCase().includes(normalizedQuery) ||
        exp.creator.toLowerCase().includes(normalizedQuery) ||
        exp.genre.toLowerCase().includes(normalizedQuery)
      );
    }
    return true;
  });

  const placeholderGridCount = Math.max(0, 12 - filteredExperiences.length);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white">
          Discover
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEmptyMessage((prev) => !prev)}
            className="h-9 px-3.5 rounded-lg bg-[#191b1d] hover:bg-[#232527] border border-white/[0.1] text-[13px] font-medium text-[#bdbebf] hover:text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {showEmptyMessage ? (
              <>
                <Eye className="w-4 h-4" />
                <span>Show Blank Slots</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4" />
                <span>Empty State</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.12] text-[13px] font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2.2} />
            <span>Add Experience Slot</span>
          </button>
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Discover categories"
      >
        {CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedCategory(category)}
              className={`h-8 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                isActive
                  ? 'bg-white text-[#111214]'
                  : 'bg-[#191b1d] text-[#bdbebf] border border-white/[0.08] hover:text-white hover:bg-[#232527]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Grid or "Nothing here yet" Empty State */}
      {showEmptyMessage && filteredExperiences.length === 0 ? (
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-20 px-6 text-center">
          <div className="w-12 h-12 rounded-full bg-[#232527] flex items-center justify-center mx-auto mb-3 text-[#8a8d93]">
            <Compass className="w-6 h-6" strokeWidth={1.6} />
          </div>
          <h2 className="text-[18px] font-bold text-white">Nothing here yet</h2>
          <p className="text-[13px] text-[#8a8d93] mt-1 max-w-md mx-auto">
            This category template is empty. Add a custom experience slot or switch back to view placeholder grid cards.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="h-9 px-4 rounded-lg bg-white text-[#111214] hover:bg-white/90 text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Add Experience Slot
            </button>
            <button
              type="button"
              onClick={() => setShowEmptyMessage(false)}
              className="h-9 px-4 rounded-lg bg-[#232527] text-white hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-medium transition-colors cursor-pointer"
            >
              Show Placeholder Grid
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-6">
          {filteredExperiences.map((exp) => (
            <PopulatedExperienceCard
              key={`disc-${exp.id}`}
              experience={exp}
              onSelect={onSelectExperience}
              gridMode
            />
          ))}
          {!showEmptyMessage &&
            Array.from({ length: placeholderGridCount }).map((_, idx) => (
              <BlankExperienceCard
                key={`disc-blank-${idx}`}
                onClick={onOpenCreateModal}
                compact
                creatorName={username}
              />
            ))}
        </div>
      )}
    </div>
  );
};
