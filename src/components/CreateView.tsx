import React from 'react';
import { ExternalLink, Globe, Lock, Plus, Trash2 } from 'lucide-react';
import { Experience } from '../types/roblox';

interface CreateViewProps {
  experiences: Experience[];
  onOpenCreateModal: () => void;
  onSelectExperience: (exp: Experience) => void;
  onToggleVisibility: (id: string) => void;
  onDeleteExperience: (id: string) => void;
}

export const CreateView: React.FC<CreateViewProps> = ({
  experiences,
  onOpenCreateModal,
  onSelectExperience,
  onToggleVisibility,
  onDeleteExperience,
}) => {
  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white">
            Creator Dashboard
          </h1>
          <p className="text-[13px] text-[#8a8d93] mt-1">
            Manage custom experiences displayed on your Robloxx and Discover shelves.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="h-9 px-4 rounded-lg bg-[#00b06f] hover:bg-[#029d63] text-[13px] font-bold text-white inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
        >
          <Plus className="w-4 h-4" strokeWidth={2.4} />
          <span>Create Experience</span>
        </button>
      </div>

      {/* My Experiences Table Container */}
      <section className="bg-[#191b1d] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-white">
            My Experiences
            <span className="ml-2 text-[13px] font-normal text-[#8a8d93] font-mono-tabular">
              ({experiences.length})
            </span>
          </h2>
        </div>

        {experiences.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-[15px] font-semibold text-[#bdbebf]">
              No experiences created yet
            </p>
            <p className="text-[13px] text-[#8a8d93] mt-1 max-w-md mx-auto">
              Create your first experience slot to populate the Robloxx carousels and Discover grid.
            </p>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="mt-5 h-9 px-4 rounded-lg bg-white text-[#111214] hover:bg-white/90 text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Experience</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[12px] font-semibold text-[#8a8d93]">
                  <th className="py-3 px-5">Experience</th>
                  <th className="py-3 px-4">Genre</th>
                  <th className="py-3 px-4">Visibility</th>
                  <th className="py-3 px-4 text-right">Active</th>
                  <th className="py-3 px-4 text-right">Visits</th>
                  <th className="py-3 px-4 text-right">Updated</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-[13px]">
                {experiences.map((exp) => (
                  <tr
                    key={exp.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => onSelectExperience(exp)}
                        className="flex items-center gap-3 text-left group cursor-pointer"
                      >
                        <div className="w-16 aspect-video rounded bg-[#111214] border border-white/[0.08] overflow-hidden shrink-0">
                          {exp.thumbnailUrl ? (
                            <img
                              src={exp.thumbnailUrl}
                              alt={exp.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div
                              className="w-full h-full"
                              style={{
                                background: `linear-gradient(135deg, ${exp.accentColor}66 0%, #191b1d 100%)`,
                              }}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-white group-hover:underline truncate max-w-[220px]">
                            {exp.title}
                          </div>
                          <div className="text-[12px] text-[#8a8d93] truncate max-w-[220px]">
                            By @{exp.creator}
                          </div>
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-[#bdbebf] whitespace-nowrap">
                      {exp.genre}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleVisibility(exp.id)}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#bdbebf] hover:text-white cursor-pointer"
                        title="Toggle Public / Private visibility"
                      >
                        {exp.isPublic ? (
                          <>
                            <Globe className="w-3.5 h-3.5 text-[#00b06f]" />
                            <span>Public</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-[#8a8d93]" />
                            <span>Private</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#bdbebf]">
                      {exp.activePlayers.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#bdbebf]">
                      {exp.visits.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-[#8a8d93] whitespace-nowrap">
                      {exp.updatedAt}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectExperience(exp)}
                          aria-label={`Open ${exp.title}`}
                          className="w-8 h-8 rounded-md hover:bg-white/[0.08] text-[#bdbebf] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteExperience(exp.id)}
                          aria-label={`Delete ${exp.title}`}
                          className="w-8 h-8 rounded-md hover:bg-red-500/15 text-[#8a8d93] hover:text-red-400 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
