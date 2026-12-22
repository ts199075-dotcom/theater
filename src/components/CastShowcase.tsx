import { useState, type MouseEvent } from 'react';
import { Play, PartyPopper, Award } from 'lucide-react';
import { CAST_MEMBERS, DIRECTOR, type CastMember } from '../data/cast';
import { comedyAudio } from '../audio/comedyAudio';

interface CastShowcaseProps {
  onSelectForVideo: (slideIndex: number) => void;
  onCelebrate: () => void;
}

interface TiltCardProps {
  member: CastMember;
  slideIndex: number;
  onSelect: (slideIndex: number) => void;
}

function CastCard({ member, slideIndex, onSelect }: TiltCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 10 });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <button
      type="button"
      onClick={() => {
        comedyAudio.playDuckHonk();
        onSelect(slideIndex);
      }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="group relative flex flex-col text-right rounded-2xl border border-white/10 bg-[#151925] overflow-hidden transition-shadow duration-200 hover:shadow-[0_18px_40px_rgba(217,164,65,0.18)] hover:border-[#d9a441]/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9a441]"
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease, box-shadow 180ms ease',
      }}
    >
      {/* Full collage visible (both childhood & adult halves uncropped) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0c0f16]">
        {imgFailed ? (
          <div className="flex h-full w-full items-center justify-center bg-[#1c2130] text-[#d9a441] font-display font-bold text-2xl">
            {member.name}
          </div>
        ) : (
          <img
            src={member.image}
            alt={member.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}

        {/* Quiet hover affordance */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-start p-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#fce7a8]">
            <Play className="w-3.5 h-3.5 fill-[#fce7a8]" />
            شغّل في الفيديو
          </span>
        </div>
      </div>

      {/* Clean unboxed metadata + character name underneath photo */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          {member.badgeText ? (
            <p className="text-xs text-[#aeb6c9] mb-1">{member.badgeText}</p>
          ) : null}
          <h3 className="font-display font-extrabold text-2xl text-[#faf7f0] group-hover:text-[#fce7a8] transition-colors">
            {member.name}
          </h3>
          {member.roleTitle ? (
            <p className="mt-1 text-sm font-medium text-[#d9a441]">{member.roleTitle}</p>
          ) : null}
          <p className="mt-2 text-base font-medium text-[#e5e9f2] leading-relaxed">
            {member.funnyLine}
          </p>
        </div>
      </div>
    </button>
  );
}

export function CastShowcase({ onSelectForVideo, onCelebrate }: CastShowcaseProps) {
  const [directorImgFailed, setDirectorImgFailed] = useState(false);

  return (
    <>
      {/* Cast Section */}
      <section id="cast" className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6 mb-10">
          <div>
            <p className="text-sm font-medium text-[#d9a441] mb-2">نجوم خشبة المسرح</p>
            <h2 className="font-display font-black text-3xl sm:text-5xl text-[#faf7f0] [text-wrap:balance]">
              أبطال مسرحية الكريسماس
            </h2>
          </div>
          <p className="text-sm text-[#b7bdcc] max-w-sm leading-relaxed">
            اضغط على صورة أي شخصية عشان تسمع صوت مضحك وتروح مباشرة لمشهدها جوه الفيديو.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAST_MEMBERS.map((member, idx) => (
            <CastCard
              key={member.id}
              member={member}
              slideIndex={idx + 1}
              onSelect={onSelectForVideo}
            />
          ))}
        </div>
      </section>

      {/* Director Spotlight Section */}
      <section id="director" className="mx-auto max-w-6xl px-5 sm:px-8 pb-24">
        <div className="rounded-3xl border border-[#d9a441]/35 bg-gradient-to-br from-[#1b161b] via-[#151925] to-[#111521] overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            {/* Director Portrait */}
            <div className="md:col-span-5 relative bg-[#0c0f16] aspect-[4/5] max-h-[420px] md:max-h-none md:aspect-auto md:min-h-[380px] w-full">
              {directorImgFailed ? (
                <div className="flex h-full w-full items-center justify-center p-10 text-center text-[#d9a441] font-display font-bold text-3xl">
                  {DIRECTOR.name}
                </div>
              ) : (
                <img
                  src={DIRECTOR.image}
                  alt={DIRECTOR.name}
                  referrerPolicy="no-referrer"
                  onError={() => setDirectorImgFailed(true)}
                  className="h-full w-full object-cover object-top"
                />
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#151925] to-transparent md:hidden" />
            </div>

            {/* Director Copy */}
            <div className="md:col-span-7 flex flex-col justify-center p-6 sm:p-10 md:p-12 text-right">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[#d9a441] mb-3">
                <Award className="w-4 h-4 shrink-0" />
                <span>تحية خاصة لإخراج المسرحية</span>
              </div>
              <h2 className="font-display font-black text-3xl sm:text-5xl text-3d-gold [text-wrap:balance]">
                {DIRECTOR.name}
              </h2>
              <p className="mt-3 text-base sm:text-lg font-bold text-[#faf7f0]">{DIRECTOR.roleTitle}</p>
              <p className="mt-3 sm:mt-4 text-sm sm:text-base text-[#d2d7e4] leading-relaxed max-w-xl">
                {DIRECTOR.funnyLine}
              </p>

              <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    comedyAudio.playApplause();
                    onCelebrate();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#d9a441] px-6 py-3 font-display font-extrabold text-sm sm:text-base text-[#0e1017] hover:bg-[#e8b856] transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <PartyPopper className="w-5 h-5 shrink-0" />
                  <span>تحية وتصفيق للمخرج</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectForVideo(CAST_MEMBERS.length + 1)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3 font-display font-bold text-sm sm:text-base text-[#faf7f0] hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <Play className="w-4 h-4 fill-[#faf7f0] shrink-0" />
                  <span>اعرضه في ختام الفيديو</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
