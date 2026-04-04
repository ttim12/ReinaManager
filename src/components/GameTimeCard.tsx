export interface GameTimeCardProps {
	coverUrl: string;
	title: string;
	totalPlayTime: string;
	progress: number;
	metaValue: string;
	metaLabel?: string;
	badge?: string;
	caption?: string;
}

export function GameTimeCard({
	coverUrl,
	title,
	totalPlayTime,
	progress,
	metaValue,
	metaLabel = "Achievements",
	badge,
	caption,
}: GameTimeCardProps) {
	const safeProgress = Math.max(0, Math.min(100, progress));

	return (
		<div className="group relative w-full overflow-hidden rounded-5 border border-white/8 bg-[#161a20] px-4 py-4 text-white shadow-[0_18px_40px_rgba(0,0,0,0.28)] transition-all duration-250 hover:border-[#1d9bf0]/40 hover:bg-[#1a2028] hover:shadow-[0_22px_48px_rgba(0,0,0,0.36)]">
			<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,162,255,0.18),transparent_34%),linear-gradient(135deg,rgba(255,255,255,0.03),transparent_45%)] opacity-90" />
			<div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/18 to-transparent" />
			<div className="relative flex items-center gap-4">
				<img
					src={coverUrl}
					alt={title}
					className="h-24 w-17 shrink-0 rounded-3 object-cover ring-1 ring-white/10 shadow-[0_12px_28px_rgba(0,0,0,0.36)]"
				/>

				<div className="min-w-0 flex-1">
					<div className="mb-2 flex items-center gap-2">
						{badge && (
							<span className="rounded-full border border-[#1d9bf0]/40 bg-[#0c2233] px-2 py-0.5 text-[10px] font-700 tracking-[0.18em] text-[#7fd3ff] uppercase">
								{badge}
							</span>
						)}
						{caption && (
							<span className="truncate text-[11px] tracking-[0.14em] text-gray-400 uppercase">
								{caption}
							</span>
						)}
					</div>
					<div className="truncate text-base font-700 tracking-[0.01em] text-white sm:text-lg">
						{title}
					</div>
					<div className="mt-2 text-sm font-500 text-gray-300 sm:text-base">
						{totalPlayTime}
					</div>
					<div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2a3039]">
						<div
							className="h-full rounded-full bg-[linear-gradient(90deg,#00a2ff_0%,#3ec8ff_55%,#81e1ff_100%)] shadow-[0_0_16px_rgba(0,162,255,0.65)] transition-all duration-300"
							style={{ width: `${safeProgress}%` }}
						/>
					</div>
				</div>

				<div className="ml-2 flex shrink-0 flex-col items-end justify-center rounded-4 border border-white/8 bg-white/[0.04] px-3 py-2 text-right backdrop-blur-sm">
					<div className="text-[10px] uppercase tracking-[0.22em] text-gray-500">
						{metaLabel}
					</div>
					<div className="mt-1 text-lg font-700 text-[#8fd3ff] sm:text-xl">
						{metaValue}
					</div>
				</div>
			</div>
		</div>
	);
}

export function GameTimeCardPreview() {
	return (
		<div className="w-full">
			<GameTimeCard
				coverUrl="/images/default.png"
				title="樱之诗 - 在樱花之森上飞舞"
				totalPlayTime="89.1h"
				progress={72}
				badge="Top Played"
				caption="LittleBlackBox Style"
				metaLabel="Achievements"
				metaValue="5/17"
			/>
		</div>
	);
}

export default GameTimeCardPreview;
