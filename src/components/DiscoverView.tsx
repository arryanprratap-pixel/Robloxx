import React, { useState } from 'react';
import { Compass, Eye, EyeOff, Plus, Search, X } from 'lucide-react';
import {
  DiscoverCategory,
  Experience,
  ExperienceGenre,
} from '../types/roblox';
import { BlankExperienceCard, PopulatedExperienceCard } from './ExperienceCard';

interface DiscoverViewProps {
  username: string;
  experiences: Experience[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectExperience: (exp: Experience) => void;
  onOpenCreateModal: () => void;
}

const CATEGORIES: DiscoverCategory[] = [
  'All',
  'Top Trending',
  'Up-and-Coming',
  'Most Engaging',
];

const GENRES: ExperienceGenre[] = [
  'All',
  'Obby',
  'Tycoon',
  'Simulator',
  'Roleplay',
  'Action',
];

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  username,
  experiences,
  searchQuery,
  onSearchChange,
  onSelectExperience,
  onOpenCreateModal,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<DiscoverCategory>('All');
  const [selectedGenre, setSelectedGenre] = useState<ExperienceGenre>('All');
  const [showEmptyMessage, setShowEmptyMessage] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredExperiences = experiences.filter((exp) => {
    if (!exp.isPublic) return false;
    if (selectedCategory !== 'All' && exp.category !== selectedCategory) {
      return false;
    }
    if (selectedGenre !== 'All' && exp.genre !== selectedGenre) {
      return false;
    }
    if (normalizedQuery) {
      return (
        exp.title.toLowerCase().includes(normalizedQuery) ||
        exp.creator.toLowerCase().includes(normalizedQuery) ||
        exp.genre.toLowerCase().includes(normalizedQuery) ||
        exp.description.toLowerCase().includes(normalizedQuery)
      );
    }
    return true;
  });

  const placeholderGridCount = Math.max(0, 12 - filteredExperiences.length);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white">
          Discover
        </h1>

        <div className="flex flex-wrap items-center gap-2">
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

      {/* Live Search & Genre Filter Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Genre Filter Chips */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Filter by genre"
        >
          {GENRES.map((genre) => {
            const isActive = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedGenre(genre)}
                className={`h-8 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                  isActive
                    ? 'bg-white text-[#111214]'
                    : 'bg-[#191b1d] text-[#bdbebf] border border-white/[0.08] hover:text-white hover:bg-[#232527]'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        {/* Inline Discover Search */}
        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#8a8d93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter experiences..."
            aria-label="Filter discover experiences"
            className="w-full h-9 pl-9 pr-8 rounded-lg bg-[#191b1d] border border-white/[0.1] text-[13px] text-white placeholder:text-[#8a8d93] focus:outline-none focus:border-white/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a8d93] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Sort Tabs */}
      <div
        className="flex items-center gap-1 border-b border-white/[0.08] overflow-x-auto"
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
              className={`relative px-4 py-2.5 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'text-[#8a8d93] hover:text-[#bdbebf]'
              }`}
            >
              {category}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#00b06f] rounded-t-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Grid or Empty State */}
      {showEmptyMessage && filteredExperiences.length === 0 ? (
        <div className="bg-[#191b1d] border border-white/[0.08] rounded-xl py-20 px-6 text-center">
          <div className="w-12 h-12 rounded-full bg-[#232527] flex items-center justify-center mx-auto mb-3 text-[#8a8d93]">
            <Compass className="w-6 h-6" strokeWidth={1.6} />
          </div>
          <h2 className="text-[18px] font-bold text-white">Nothing here yet</h2>
          <p className="text-[13px] text-[#8a8d93] mt-1 max-w-md mx-auto">
            No published experiences match this filter yet. Publish a new experience or clear your filters.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="h-9 px-4 rounded-lg bg-white text-[#111214] hover:bg-white/90 text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Create Experience
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedGenre('All');
                onSearchChange('');
                setShowEmptyMessage(false);
              }}
              className="h-9 px-4 rounded-lg bg-[#232527] text-white hover:bg-[#2c2e31] border border-white/[0.1] text-[13px] font-medium transition-colors cursor-pointer"
            >
              Reset Filters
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
