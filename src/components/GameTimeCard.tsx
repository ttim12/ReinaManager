import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { IconButton } from "@mui/material";
import { useColorScheme } from "@mui/material/styles";
import { useState } from "react";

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
	backgroundUrl?: string | null;
	backgroundPosition?: string;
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
	backgroundUrl,
	backgroundPosition = "center center",
}: GameTimeCardProps) {
	const { mode, systemMode } = useColorScheme();
	const resolvedMode = mode === "system" ? systemMode : mode;
	const isDarkMode = resolvedMode !== "light";
	const [isBackgroundExpanded, setIsBackgroundExpanded] = useState(false);
	const safeProgress = Math.max(0, Math.min(100, progress));
	const displayTags = tags.filter(Boolean).slice(0, 3);
	const hasMetaContent = Boolean(
		releaseDate || developer || displayTags.length > 0,
	);
	const cardHeightClass = enlarged
		? isBackgroundExpanded
			? "min-h-[22rem]"
			: "min-h-[7.5rem]"
		: isBackgroundExpanded
			? "min-h-[19rem]"
			: "min-h-[6rem]";
	const surfaceClass = isDarkMode
		? "border-white/8 bg-[#161a20] text-white hover:bg-[#1a2028]"
		: "border-black/10 bg-white text-slate-900 hover:bg-[#f7f9fc]";
	const wrapperShadowClass = isDarkMode
		? enlarged
			? "shadow-[0_18px_36px_rgba(0,0,0,0.28)] hover:shadow-[0_22px_42px_rgba(0,0,0,0.36)]"
			: "shadow-[0_14px_30px_rgba(0,0,0,0.24)] hover:shadow-[0_18px_36px_rgba(0,0,0,0.32)]"
		: enlarged
			? "shadow-[0_14px_28px_rgba(15,23,42,0.12)] hover:shadow-[0_18px_34px_rgba(15,23,42,0.16)]"
			: "shadow-[0_12px_24px_rgba(15,23,42,0.1)] hover:shadow-[0_16px_30px_rgba(15,23,42,0.14)]";
	const wrapperClass = enlarged
		? `group relative w-full overflow-hidden rounded-4 border px-4 py-4 transition-all duration-500 ${surfaceClass} ${wrapperShadowClass} ${cardHeightClass}`
		: `group relative w-full overflow-hidden rounded-4 border px-3 py-3 transition-all duration-500 ${surfaceClass} ${wrapperShadowClass} ${cardHeightClass}`;
	const coverClass = enlarged
		? isBackgroundExpanded
			? "h-46 w-34 shrink-0 rounded-3 object-cover ring-1 ring-white/10 shadow-[0_24px_44px_rgba(0,0,0,0.44)] transition-all duration-700 ease-out"
			: "h-24 w-18 shrink-0 rounded-3 object-cover ring-1 ring-white/10 shadow-[0_12px_28px_rgba(0,0,0,0.34)] transition-all duration-700 ease-out"
		: isBackgroundExpanded
			? "h-40 w-30 shrink-0 rounded-3 object-cover ring-1 ring-white/10 shadow-[0_22px_40px_rgba(0,0,0,0.42)] transition-all duration-700 ease-out"
			: "h-18 w-13 shrink-0 rounded-3 object-cover ring-1 ring-white/10 shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition-all duration-700 ease-out";
	const backgroundOverlayStyle = backgroundUrl
		? {
				backgroundImage: `url(${backgroundUrl})`,
				backgroundPosition,
			}
		: undefined;

	return (
		<div className={wrapperClass}>
			{backgroundUrl && (
				<div
					className="pointer-events-none absolute inset-0 opacity-28 transition-all duration-700 ease-out"
					style={{
						...backgroundOverlayStyle,
						backgroundSize: "cover",
						filter: isBackgroundExpanded ? "blur(5px)" : "none",
						transform: isBackgroundExpanded ? "scale(1.08)" : "scale(1)",
					}}
				/>
			)}
			{backgroundUrl && (
				<div
					className={
						isBackgroundExpanded
							? "pointer-events-none absolute inset-0 opacity-100 transition-all duration-900 ease-out"
							: "pointer-events-none absolute inset-0 opacity-0 transition-all duration-500 ease-out"
					}
					style={{
						...backgroundOverlayStyle,
						backgroundSize: "contain",
						backgroundRepeat: "no-repeat",
						backgroundPosition: "center center",
					}}
				/>
			)}
			<div
				className="pointer-events-none absolute inset-0 opacity-80 transition-all duration-700 ease-out"
				style={{
					background: isBackgroundExpanded
						? isDarkMode
							? `radial-gradient(circle at top right, ${accentFrom}2a, transparent 40%), linear-gradient(180deg, rgba(7,10,14,0.18), rgba(7,10,14,0.38) 62%, rgba(7,10,14,0.55) 100%)`
							: `radial-gradient(circle at top right, ${accentFrom}22, transparent 42%), linear-gradient(180deg, rgba(255,255,255,0.12), rgba(248,250,252,0.38) 62%, rgba(226,232,240,0.72) 100%)`
						: isDarkMode
							? `radial-gradient(circle at top right, ${accentFrom}33, transparent 34%), linear-gradient(135deg, rgba(255,255,255,0.03), transparent 45%)`
							: `radial-gradient(circle at top right, ${accentFrom}26, transparent 34%), linear-gradient(135deg, rgba(255,255,255,0.58), transparent 52%)`,
				}}
			/>
			<div
				className={
					isBackgroundExpanded
						? isDarkMode
							? "pointer-events-none absolute inset-x-0 bottom-0 h-34 bg-gradient-to-t from-[#0b0f14]/92 via-[#0b0f14]/48 to-transparent opacity-100 transition-all duration-700 ease-out"
							: "pointer-events-none absolute inset-x-0 bottom-0 h-34 bg-gradient-to-t from-white/90 via-white/50 to-transparent opacity-100 transition-all duration-700 ease-out"
						: isDarkMode
							? "pointer-events-none absolute inset-x-0 bottom-0 h-18 bg-gradient-to-t from-[#0b0f14]/85 via-[#0b0f14]/35 to-transparent opacity-80 transition-all duration-700 ease-out"
							: "pointer-events-none absolute inset-x-0 bottom-0 h-18 bg-gradient-to-t from-white/82 via-white/20 to-transparent opacity-80 transition-all duration-700 ease-out"
				}
			/>
			<div
				className={`pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent ${
					isDarkMode ? "via-white/18" : "via-slate-500/18"
				} to-transparent`}
			/>
			{backgroundUrl && (
				<div className="absolute right-2 top-2 z-10">
					<IconButton
						size="small"
						onClick={(event) => {
							event.preventDefault();
							event.stopPropagation();
							setIsBackgroundExpanded((prev) => !prev);
						}}
						className={
							isDarkMode
								? "bg-black/35 text-white hover:bg-black/55"
								: "bg-white/80 text-slate-700 shadow-sm hover:bg-white"
						}
					>
						<ExpandMoreIcon
							className={
								isBackgroundExpanded
									? "rotate-180 transition-transform duration-200"
									: "transition-transform duration-200"
							}
						/>
					</IconButton>
				</div>
			)}
			<div
				className={
					isBackgroundExpanded
						? "relative flex items-end gap-5 pt-25 transition-all duration-700 ease-out"
						: "relative flex items-center gap-3 transition-all duration-700 ease-out"
				}
			>
				<img src={coverUrl} alt={title} className={coverClass} />

				<div
					className={
						isBackgroundExpanded
							? "min-w-0 flex-1 translate-y-3 transition-all duration-700 ease-out"
							: "min-w-0 flex-1 translate-y-0 transition-all duration-700 ease-out"
					}
				>
					<div
						className={
							enlarged
								? isBackgroundExpanded
									? `text-xl font-700 tracking-[0.01em] sm:text-2xl transition-all duration-700 ease-out ${isDarkMode ? "text-white" : "text-slate-900"}`
									: `truncate text-base font-700 tracking-[0.01em] sm:text-lg transition-all duration-700 ease-out ${isDarkMode ? "text-white" : "text-slate-900"}`
								: isBackgroundExpanded
									? `text-lg font-700 tracking-[0.01em] sm:text-xl transition-all duration-700 ease-out ${isDarkMode ? "text-white" : "text-slate-900"}`
									: `truncate text-sm font-700 tracking-[0.01em] sm:text-base transition-all duration-700 ease-out ${isDarkMode ? "text-white" : "text-slate-900"}`
						}
					>
						{title}
					</div>
					<div
						className={
							enlarged
								? `text-sm transition-all duration-700 ease-out ${isBackgroundExpanded ? "mt-3" : "mt-1.5"} ${isDarkMode ? "text-gray-200" : "text-slate-600"}`
								: `text-sm transition-all duration-700 ease-out ${isBackgroundExpanded ? "mt-2.5" : "mt-1"} ${isDarkMode ? "text-gray-200" : "text-slate-600"}`
						}
					>
						{valueLabel}
					</div>
					<div
						className={
							enlarged
								? isBackgroundExpanded
									? `mt-2 text-xl font-600 sm:text-2xl transition-all duration-700 ease-out ${isDarkMode ? "text-white" : "text-slate-900"}`
									: `mt-1 text-base font-600 sm:text-lg transition-all duration-700 ease-out ${isDarkMode ? "text-gray-200" : "text-slate-700"}`
								: isBackgroundExpanded
									? `mt-1.5 text-lg font-600 sm:text-xl transition-all duration-700 ease-out ${isDarkMode ? "text-white" : "text-slate-900"}`
									: `mt-0.5 text-sm font-600 sm:text-[15px] transition-all duration-700 ease-out ${isDarkMode ? "text-gray-200" : "text-slate-700"}`
						}
					>
						{totalPlayTime}
					</div>
					<div
						className={
							enlarged
								? `w-full overflow-hidden rounded-full transition-all duration-700 ease-out ${isBackgroundExpanded ? "mt-5 h-3" : "mt-3 h-2"} ${isDarkMode ? "bg-[#2a3039]" : "bg-slate-200"}`
								: `w-full overflow-hidden rounded-full transition-all duration-700 ease-out ${isBackgroundExpanded ? "mt-4 h-2.5" : "mt-2 h-1.5"} ${isDarkMode ? "bg-[#2a3039]" : "bg-slate-200"}`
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
								? `hidden min-w-52 shrink-0 rounded-3 border text-sm transition-all duration-700 ease-out md:block ${isBackgroundExpanded ? "translate-y-3 px-5 py-5 opacity-100" : "translate-y-0 px-4 py-3 opacity-88"} ${isDarkMode ? "border-white/8 bg-white/[0.05] text-gray-200" : "border-black/8 bg-white/75 text-slate-700 backdrop-blur-sm"}`
								: `hidden min-w-40 shrink-0 rounded-3 border text-xs transition-all duration-700 ease-out md:block ${isBackgroundExpanded ? "translate-y-2 px-4 py-4 opacity-100" : "translate-y-0 px-3 py-2 opacity-88"} ${isDarkMode ? "border-white/8 bg-white/[0.05] text-gray-200" : "border-black/8 bg-white/75 text-slate-700 backdrop-blur-sm"}`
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
											className={`max-w-26 truncate rounded-full px-2 py-0.5 text-[11px] ${isDarkMode ? "bg-white/[0.06] text-gray-300" : "bg-slate-100 text-slate-600"}`}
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
