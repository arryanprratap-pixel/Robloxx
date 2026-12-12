import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Experience, FriendItem } from '../types/roblox';
import { BlankExperienceCard, PopulatedExperienceCard } from './ExperienceCard';
import { AvatarThumb, PremiumBadgeIcon } from './RobloxIcons';

interface HomeViewProps {
  username: string;
  isPremium: boolean;
  experiences: Experience[];
  friends: FriendItem[];
  searchQuery: string;
  onSelectExperience: (exp: Experience) => void;
  onOpenCreateModal: () => void;
  onOpenAddFriendModal: () => void;
  onNavigateFriends: () => void;
}

const MIN_SHELF_SLOTS = 5;

export const HomeView: React.FC<HomeViewProps> = ({
  username,
  isPremium,
  experiences,
  friends,
  searchQuery,
  onSelectExperience,
  onOpenCreateModal,
  onOpenAddFriendModal,
  onNavigateFriends,
}) => {
  const continueScrollRef = useRef<HTMLDivElement>(null);
  const recommendedScrollRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleExperiences = normalizedQuery
    ? experiences.filter(
        (exp) =>
          exp.title.toLowerCase().includes(normalizedQuery) ||
          exp.creator.toLowerCase().includes(normalizedQuery) ||
          exp.genre.toLowerCase().includes(normalizedQuery)
      )
    : experiences;

  const continueBlankCount = Math.max(0, MIN_SHELF_SLOTS - visibleExperiences.length);
  const recommendedExperiences = visibleExperiences.filter((e) => e.isPublic);
  const recommendedBlankCount = Math.max(
    0,
    MIN_SHELF_SLOTS - recommendedExperiences.length
  );

  const scrollShelf = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'left' | 'right'
  ) => {
    if (!ref.current) return;
    const offset = direction === 'left' ? -520 : 520;
    ref.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white leading-tight">
            Robloxx
          </h1>
          <p className="text-[13px] text-[#8a8d93] mt-0.5 inline-flex items-center gap-1.5">
            <span>
              Welcome back, <span className="text-[#bdbebf] font-medium">@{username}</span>
            </span>
            {isPremium && <PremiumBadgeIcon className="w-3.5 h-3.5" />}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCreateModal}
          className="h-9 px-4 rounded-lg bg-[#232527] hover:bg-[#2c2e31] border border-white/[0.12] text-[13px] font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Plus className="w-4 h-4" strokeWidth={2.2} />
          <span>Add Experience Slot</span>
        </button>
      </div>

      {/* Friends (0) Row */}
      <section aria-labelledby="home-friends-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onNavigateFriends}
            className="inline-flex items-center gap-1.5 text-[18px] font-bold text-white hover:text-[#bdbebf] transition-colors cursor-pointer"
          >
            <h2 id="home-friends-heading">
              Friends ({friends.length})
            </h2>
            <ChevronRight className="w-4 h-4 text-[#8a8d93]" />
          </button>
        </div>

        <div className="flex items-start gap-4 overflow-x-auto pb-2">
          {/* Circular "+" Add Friends placeholder card */}
          <button
            type="button"
            onClick={onOpenAddFriendModal}
            className="group flex flex-col items-center gap-2 w-[84px] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded-lg p-1"
          >
            <div className="w-[72px] h-[72px] rounded-full bg-[#191b1d] border border-dashed border-white/[0.18] group-hover:border-white/40 group-hover:bg-[#232527] transition-colors flex items-center justify-center text-[#bdbebf] group-hover:text-white">
              <Plus className="w-6 h-6" strokeWidth={1.8} />
            </div>
            <span className="text-[12px] font-medium text-[#bdbebf] group-hover:text-white text-center leading-tight">
              Add Friends
            </span>
          </button>

          {friends.map((friend) => (
            <button
              key={friend.id}
              type="button"
              onClick={onNavigateFriends}
              className="flex flex-col items-center gap-2 w-[84px] shrink-0 cursor-pointer rounded-lg p-1 hover:bg-white/[0.03] transition-colors"
            >
              <AvatarThumb
                skinColor={friend.avatarColor}
                shirtColor="#232527"
                size={72}
                className="border border-white/[0.1]"
              />
              <span className="text-[12px] font-medium text-white truncate w-full text-center leading-tight">
                {friend.displayName}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Continue Carousel */}
      <section aria-labelledby="home-continue-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="home-continue-heading"
            className="text-[18px] font-bold text-white"
          >
            Continue
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollShelf(continueScrollRef, 'left')}
              aria-label="Scroll Continue left"
              className="w-7 h-7 rounded-md bg-[#191b1d] border border-white/[0.08] hover:bg-[#232527] text-[#bdbebf] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollShelf(continueScrollRef, 'right')}
              aria-label="Scroll Continue right"
              className="w-7 h-7 rounded-md bg-[#191b1d] border border-white/[0.08] hover:bg-[#232527] text-[#bdbebf] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={continueScrollRef}
          className="flex items-start gap-4 overflow-x-auto pb-2 scroll-smooth"
        >
          {visibleExperiences.map((exp) => (
            <PopulatedExperienceCard
              key={`continue-${exp.id}`}
              experience={exp}
              onSelect={onSelectExperience}
            />
          ))}
          {Array.from({ length: continueBlankCount }).map((_, idx) => (
            <BlankExperienceCard
              key={`continue-blank-${idx}`}
              onClick={onOpenCreateModal}
              creatorName={username}
            />
          ))}
        </div>
      </section>

      {/* Recommended For You Carousel */}
      <section aria-labelledby="home-recommended-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="home-recommended-heading"
            className="text-[18px] font-bold text-white"
          >
            Recommended For You
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollShelf(recommendedScrollRef, 'left')}
              aria-label="Scroll Recommended left"
              className="w-7 h-7 rounded-md bg-[#191b1d] border border-white/[0.08] hover:bg-[#232527] text-[#bdbebf] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollShelf(recommendedScrollRef, 'right')}
              aria-label="Scroll Recommended right"
              className="w-7 h-7 rounded-md bg-[#191b1d] border border-white/[0.08] hover:bg-[#232527] text-[#bdbebf] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={recommendedScrollRef}
          className="flex items-start gap-4 overflow-x-auto pb-2 scroll-smooth"
        >
          {recommendedExperiences.map((exp) => (
            <PopulatedExperienceCard
              key={`rec-${exp.id}`}
              experience={exp}
              onSelect={onSelectExperience}
            />
          ))}
          {Array.from({ length: recommendedBlankCount }).map((_, idx) => (
            <BlankExperienceCard
              key={`rec-blank-${idx}`}
              onClick={onOpenCreateModal}
              creatorName={username}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
