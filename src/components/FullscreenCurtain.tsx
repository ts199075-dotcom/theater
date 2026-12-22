import { Theater } from 'lucide-react';

interface FullscreenCurtainProps {
  closed: boolean;
  onOpen: () => void;
}

export function FullscreenCurtain({ closed, onOpen }: FullscreenCurtainProps) {
  return (
    <div
      className={`fixed inset-0 z-[100] overflow-hidden transition-opacity duration-300 ${
        closed ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!closed}
    >
      {/* Left Crimson Velvet Curtain Panel */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 transition-transform duration-700 ease-in-out ${
          closed ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          background:
            'repeating-linear-gradient(90deg, #4b0b13 0px, #7b1622 24px, #9d202e 42px, #68121c 62px, #470a12 80px)',
          boxShadow: 'inset -24px 0 60px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div className="absolute inset-y-0 right-0 w-2 bg-gradient-to-b from-[#fce7a8] via-[#d9a441] to-[#8f6215]" />
        <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-r from-[#8f6215] via-[#d9a441] to-[#fce7a8] border-t border-[#fce7a8]/60" />
      </div>

      {/* Right Crimson Velvet Curtain Panel */}
      <div
        className={`absolute inset-y-0 right-0 w-1/2 transition-transform duration-700 ease-in-out ${
          closed ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{
          background:
            'repeating-linear-gradient(90deg, #470a12 0px, #68121c 18px, #9d202e 38px, #7b1622 56px, #4b0b13 80px)',
          boxShadow: 'inset 24px 0 60px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div className="absolute inset-y-0 left-0 w-2 bg-gradient-to-b from-[#fce7a8] via-[#d9a441] to-[#8f6215]" />
        <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-r from-[#fce7a8] via-[#d9a441] to-[#8f6215] border-t border-[#fce7a8]/60" />
      </div>

      {/* Top Velvet Valance Trim */}
      <div
        className={`absolute inset-x-0 top-0 h-14 transition-transform duration-500 ${
          closed ? 'translate-y-0' : '-translate-y-full'
        }`}
        style={{
          background:
            'linear-gradient(180deg, #3c080e 0%, #6e131e 72%, #d9a441 72%, #fce7a8 84%, #8f6215 100%)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
        }}
      />

      {/* Only ONE clean button to reopen the curtain */}
      {closed && (
        <div className="absolute inset-0 flex items-center justify-center px-4">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center justify-center gap-2.5 sm:gap-3 rounded-xl border-2 border-[#fce7a8]/80 bg-[#d9a441] px-7 sm:px-9 py-3.5 sm:py-4 font-display font-black text-lg sm:text-xl text-[#0e1017] shadow-[0_18px_50px_rgba(0,0,0,0.72)] hover:bg-[#e8b856] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap min-h-[48px]"
          >
            <Theater className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
            <span>افتح الستارة</span>
          </button>
        </div>
      )}
    </div>
  );
}
