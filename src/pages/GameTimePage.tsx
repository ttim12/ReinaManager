import AccessTimeFilledRoundedIcon from "@mui/icons-material/AccessTimeFilledRounded";
import { Box, Button, ButtonGroup, Skeleton, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { GameTimeCard } from "@/components/GameTimeCard";
import { useAllGameListFacade } from "@/hooks/features/games/useGameListFacade";
import {
	formatPlayTime,
	getGameCover,
	getGameDisplayName,
} from "@/utils/appUtils";
import { getAllGameStatistics } from "@/utils/gameStats";

interface RankedGameItem {
	id: number;
	title: string;
	coverUrl: string;
	totalMinutes: number;
	totalPlayTime: string;
	lastPlayed: number;
	firstPlayed: number;
	releaseDate?: string;
	developer?: string;
	tags?: string[];
}

type SortMode = "duration" | "recent";
type ColumnMode = 1 | 2 | 3 | 4;

const CARD_COLORS = [
	["#00a2ff", "#7ce3ff"],
	["#00c2a8", "#75f2de"],
	["#ff8a34", "#ffd166"],
	["#ff5d8f", "#ff9db8"],
	["#7c6cff", "#b7a8ff"],
	["#3dc96b", "#a4f08e"],
] as const;

function getCardAccent(seed: number) {
	const index = Math.abs(seed) % CARD_COLORS.length;
	const [accentFrom, accentTo] = CARD_COLORS[index];
	return { accentFrom, accentTo };
}

const MOCK_GAME_NAMES = [
	"樱之诗 - 在樱花之森上飞舞",
	"相部屋",
	"白日梦的构想图",
	"苍之彼方的四重奏",
	"千恋＊万花",
	"星空铁道与白的旅行",
	"魔女的夜宴",
	"Summer Pockets",
	"近月少女的礼仪",
	"ATRI -My Dear Moments-",
	"9-nine-九次九日九重色",
	"喵斯快跑 特别篇",
	"少女＊领域",
	"命运石之门",
	"白色相簿2",
	"素晴日",
	"海市蜃楼之馆",
	"缘之空",
	"初雪樱",
	"沙耶之歌",
] as const;

function buildMockGames(): RankedGameItem[] {
	return MOCK_GAME_NAMES.map((title, index) => {
		const totalMinutes = 5400 - index * 180;
		const firstPlayed = Math.floor(Date.now() / 1000) - (index + 20) * 86400;
		return {
			id: 100000 + index,
			title,
			coverUrl: "/images/default.png",
			totalMinutes,
			totalPlayTime: formatPlayTime(totalMinutes),
			lastPlayed: Math.floor(Date.now() / 1000) - index * 86400,
			firstPlayed,
			releaseDate: `20${10 + (index % 10)}-0${(index % 9) + 1}-1${index % 9}`,
			developer: ["枕", "ゆずソフト", "sprite", "AQUAPLUS", "Laplacian"][
				index % 5
			],
			tags: [
				["校园", "剧情", "恋爱"],
				["科幻", "悬疑", "长篇"],
				["青春", "音乐", "日常"],
				["废萌", "喜剧", "甜系"],
				["催泪", "群像", "冒险"],
			][index % 5],
		};
	});
}

function getGridColumnsClass(columnMode: ColumnMode) {
	switch (columnMode) {
		case 1:
			return "grid grid-cols-1 gap-3";
		case 2:
			return "grid grid-cols-1 gap-3 xl:grid-cols-2";
		case 3:
			return "grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3";
		case 4:
			return "grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";
		default:
			return "grid grid-cols-1 gap-3 xl:grid-cols-2";
	}
}

function getFirstPlayedTimestamp(dailyStats: unknown): number {
	if (!Array.isArray(dailyStats) || dailyStats.length === 0) {
		return 0;
	}

	const timestamps = dailyStats
		.map((item) => {
			if (!item || typeof item !== "object" || !("date" in item)) {
				return 0;
			}

			const dateValue = item.date;
			if (typeof dateValue !== "string") {
				return 0;
			}

			const timestamp = Math.floor(
				new Date(`${dateValue}T00:00:00`).getTime() / 1000,
			);
			return Number.isFinite(timestamp) ? timestamp : 0;
		})
		.filter((timestamp) => timestamp > 0);

	if (timestamps.length === 0) {
		return 0;
	}

	return Math.min(...timestamps);
}

function formatPlayDate(timestamp: number): string {
	if (!timestamp) {
		return "暂无记录";
	}

	return new Date(timestamp * 1000).toLocaleDateString("zh-CN", {
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	});
}

export const GameTimePage: React.FC = () => {
	const { t, i18n } = useTranslation();
	const games = useAllGameListFacade();
	const [sortMode, setSortMode] = useState<SortMode>("duration");
	const [columnMode, setColumnMode] = useState<ColumnMode>(1);
	const { data: statsMap, isLoading } = useQuery({
		queryKey: ["stats", "allGameStatistics", "gameTimePage"],
		queryFn: getAllGameStatistics,
	});

	const rankedGames = useMemo<RankedGameItem[]>(() => {
		if (!statsMap || statsMap.size === 0) {
			return buildMockGames();
		}

		const gamesById = new Map(
			games
				.filter((game) => typeof game.id === "number")
				.map((game) => [game.id as number, game]),
		);

		const realGames = Array.from(statsMap.entries())
			.map(([gameId, stats]) => {
				const game = gamesById.get(gameId);
				const totalMinutes = stats?.total_time ?? 0;

				if (!gameId) {
					return null;
				}

				return {
					id: gameId,
					title: game
						? getGameDisplayName(game, i18n.language)
						: `游戏 #${gameId}`,
					coverUrl: game ? getGameCover(game) : "/images/default.png",
					totalMinutes,
					totalPlayTime: formatPlayTime(totalMinutes),
					lastPlayed: stats?.last_played ?? 0,
					firstPlayed: getFirstPlayedTimestamp(stats?.daily_stats),
					releaseDate: game?.date,
					developer: game?.developer,
					tags: game?.tags,
				};
			})
			.filter((item): item is NonNullable<typeof item> => Boolean(item))
			.sort((a, b) => b.totalMinutes - a.totalMinutes);

		return realGames.length > 0 ? realGames : buildMockGames();
	}, [games, i18n.language, statsMap]);

	const sortedGames = useMemo(() => {
		const items = [...rankedGames];
		if (sortMode === "recent") {
			return items.sort((a, b) => (b.firstPlayed || 0) - (a.firstPlayed || 0));
		}
		return items.sort((a, b) => b.totalMinutes - a.totalMinutes);
	}, [rankedGames, sortMode]);

	const maxMinutes = sortedGames[0]?.totalMinutes ?? 0;
	const gridColumnsClass = getGridColumnsClass(columnMode);
	const showMetaPanel = columnMode <= 2;

	return (
		<Box className="p-6 pt-4 flex flex-col gap-4">
			<Box className="flex items-center gap-2">
				<AccessTimeFilledRoundedIcon className="text-sky-400" />
				<Typography variant="h4">
					{t("pages.GameTime.title", "游戏时间")}
				</Typography>
			</Box>

			<Typography variant="body2" color="text.secondary">
				{t("pages.GameTime.subtitle", "按总游玩时长查看你的游戏排行。")}
			</Typography>

			<Box className="flex flex-col gap-3 rounded-4 border border-white/8 bg-[#14181e] px-4 py-3 xl:flex-row xl:items-center xl:justify-between">
				<Box className="flex flex-col gap-2">
					<Typography
						variant="caption"
						className="tracking-[0.18em] text-gray-500"
					>
						{t("pages.GameTime.sortLabel", "排序方式")}
					</Typography>
					<ButtonGroup variant="outlined" size="small">
						<Button
							onClick={() => setSortMode("duration")}
							variant={sortMode === "duration" ? "contained" : "outlined"}
						>
							{t("pages.GameTime.sortByDuration", "按总时长")}
						</Button>
						<Button
							onClick={() => setSortMode("recent")}
							variant={sortMode === "recent" ? "contained" : "outlined"}
						>
							{t("pages.GameTime.sortByRecent", "按游玩日期")}
						</Button>
					</ButtonGroup>
				</Box>

				<Box className="flex flex-col gap-2">
					<Typography
						variant="caption"
						className="tracking-[0.18em] text-gray-500"
					>
						{t("pages.GameTime.columnLabel", "显示列数")}
					</Typography>
					<ButtonGroup variant="outlined" size="small">
						{([1, 2, 3, 4] as ColumnMode[]).map((count) => (
							<Button
								key={count}
								onClick={() => setColumnMode(count)}
								variant={columnMode === count ? "contained" : "outlined"}
							>
								{t("pages.GameTime.columns", {
									count,
									defaultValue: `${count}栏`,
								})}
							</Button>
						))}
					</ButtonGroup>
				</Box>
			</Box>

			{isLoading && sortedGames.length === 0 ? (
				<Box className={gridColumnsClass}>
					{Array.from({ length: 6 }).map((_, index) => (
						<Skeleton key={index.toString()} variant="rounded" height={96} />
					))}
				</Box>
			) : sortedGames.length > 0 ? (
				<Box className={gridColumnsClass}>
					{sortedGames.map((game) => {
						const { accentFrom, accentTo } = getCardAccent(game.id);
						const valueLabel =
							sortMode === "recent"
								? t("pages.GameTime.recentLabel", "首次游玩")
								: t("pages.GameTime.durationLabel", "总游玩时长");
						const displayValue =
							sortMode === "recent"
								? game.firstPlayed
									? formatPlayDate(game.firstPlayed)
									: t("pages.GameTime.noPlayRecord", "暂无记录")
								: game.totalPlayTime;
						return (
							<Box
								key={game.id}
								component={Link}
								to={`/libraries/${game.id}`}
								className="block text-inherit no-underline"
							>
								<GameTimeCard
									coverUrl={game.coverUrl}
									title={game.title}
									valueLabel={valueLabel}
									totalPlayTime={displayValue}
									progress={
										maxMinutes > 0 ? (game.totalMinutes / maxMinutes) * 100 : 0
									}
									accentFrom={accentFrom}
									accentTo={accentTo}
									showMetaPanel={showMetaPanel}
									releaseDate={game.releaseDate}
									developer={game.developer}
									tags={game.tags}
								/>
							</Box>
						);
					})}
				</Box>
			) : (
				<Box className="rounded-4 border border-dashed border-white/12 bg-[#161a20] px-5 py-8 text-center text-gray-400">
					<Typography variant="h6" className="mb-2 text-gray-200">
						{t("pages.GameTime.emptyTitle", "还没有可显示的游戏时间")}
					</Typography>
					<Typography variant="body2" color="text.secondary">
						{t(
							"pages.GameTime.emptyDescription",
							"启动并游玩你的本地游戏后，这里会自动显示真实统计数据。",
						)}
					</Typography>
				</Box>
			)}
		</Box>
	);
};

export default GameTimePage;
