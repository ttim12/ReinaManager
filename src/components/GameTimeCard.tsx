export interface GameTimeCardProps {
	coverUrl: string;
	title: string;
	valueLabel?: string;
	totalPlayTime: string;
	progress: number;
	accentFrom: string;
	accentTo: string;
	showMetaPanel?: boolean;
	releaseDate?: string;
	developer?: string;
	tags?: string[];
	enlarged?: boolean;
}

export function GameTimeCard({
	coverUrl,
	title,
	valueLabel = "总游玩时长",
	totalPlayTime,
	progress,
	accentFrom,
	accentTo,
	showMetaPanel = false,
	releaseDate,
	developer,
	tags = [],
	enlarged = false,
}: GameTimeCardProps) {
	const safeProgress = Math.max(0, Math.min(100, progress));
	const displayTags = tags.filter(Boolean).slice(0, 3);
	const hasMetaContent = Boolean(
		releaseDate || developer || displayTags.length > 0,
	);
	const wrapperClass = enlarged
		? "group relative w-full overflow-hidden rounded-4 border border-white/8 bg-[#161a20] px-4 py-4 text-white shadow-[0_18px_36px_rgba(0,0,0,0.28)] transition-all duration-250 hover:bg-[#1a2028] hover:shadow-[0_22px_42px_rgba(0,0,0,0.36)]"
		: "group relative w-full overflow-hidden rounded-4 border border-white/8 bg-[#161a20] px-3 py-3 text-white shadow-[0_14px_30px_rgba(0,0,0,0.24)] transition-all duration-250 hover:bg-[#1a2028] hover:shadow-[0_18px_36px_rgba(0,0,0,0.32)]";
	const coverClass = enlarged
		? "h-24 w-18 shrink-0 rounded-3 object-cover ring-1 ring-white/10 shadow-[0_12px_28px_rgba(0,0,0,0.34)]"
		: "h-18 w-13 shrink-0 rounded-3 object-cover ring-1 ring-white/10 shadow-[0_10px_24px_rgba(0,0,0,0.3)]";

	return (
		<div className={wrapperClass}>
			<div
				className="pointer-events-none absolute inset-0 opacity-80"
				style={{
					background: `radial-gradient(circle at top right, ${accentFrom}33, transparent 34%), linear-gradient(135deg, rgba(255,255,255,0.03), transparent 45%)`,
				}}
			/>
			<div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/18 to-transparent" />
			<div className="relative flex items-center gap-3">
				<img src={coverUrl} alt={title} className={coverClass} />

				<div className="min-w-0 flex-1">
					<div
						className={
							enlarged
								? "truncate text-base font-700 tracking-[0.01em] text-white sm:text-lg"
								: "truncate text-sm font-700 tracking-[0.01em] text-white sm:text-base"
						}
					>
						{title}
					</div>
					<div
						className={
							enlarged
								? "mt-1.5 text-sm text-gray-400"
								: "mt-1 text-xs text-gray-400"
						}
					>
						{valueLabel}
					</div>
					<div
						className={
							enlarged
								? "mt-1 text-base font-600 text-gray-200 sm:text-lg"
								: "mt-0.5 text-sm font-600 text-gray-200 sm:text-[15px]"
						}
					>
						{totalPlayTime}
					</div>
					<div
						className={
							enlarged
								? "mt-3 h-2 w-full overflow-hidden rounded-full bg-[#2a3039]"
								: "mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2a3039]"
						}
					>
						<div
							className="h-full rounded-full transition-all duration-300"
							style={{
								width: `${safeProgress}%`,
								background: `linear-gradient(90deg, ${accentFrom} 0%, ${accentTo} 100%)`,
								boxShadow: `0 0 16px ${accentFrom}66`,
							}}
						/>
					</div>
				</div>

				{showMetaPanel && hasMetaContent && (
					<div
						className={
							enlarged
								? "hidden min-w-52 shrink-0 rounded-3 border border-white/8 bg-white/[0.04] px-4 py-3 text-sm text-gray-300 md:block"
								: "hidden min-w-40 shrink-0 rounded-3 border border-white/8 bg-white/[0.04] px-3 py-2 text-xs text-gray-300 md:block"
						}
					>
						<div className="flex flex-col gap-1.5">
							{releaseDate && (
								<div className="truncate">
									<span className="mr-2 text-gray-500">发布时间</span>
									<span>{releaseDate}</span>
								</div>
							)}
							{developer && (
								<div className="truncate">
									<span className="mr-2 text-gray-500">发行商</span>
									<span>{developer}</span>
								</div>
							)}
							{displayTags.length > 0 && (
								<div className="flex flex-wrap gap-1 pt-0.5">
									{displayTags.map((tag) => (
										<span
											key={tag}
											className="max-w-26 truncate rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] text-gray-300"
										>
											{tag}
										</span>
									))}
								</div>
							)}
						</div>
					</div>
				)}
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
				valueLabel="总游玩时长"
				totalPlayTime="89.1h"
				progress={72}
				accentFrom="#00a2ff"
				accentTo="#7ce3ff"
				showMetaPanel
				releaseDate="2015-10-23"
				developer="枕"
				tags={["校园", "剧情", "长篇"]}
				enlarged
			/>
		</div>
	);
}

export default GameTimeCardPreview;
