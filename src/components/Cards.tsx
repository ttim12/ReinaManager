/**
 * @file Cards 卡片列表组件
 * @description 游戏卡片网格列表，支持拖拽排序、右键菜单、点击/双击/长按交互
 * @module src/components/Cards/index
 * @author ReinaManager
 * @copyright AGPL-3.0
 */

import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	DragOverlay,
	type DragStartEvent,
	MouseSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	rectSortingStrategy,
	SortableContext,
	useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import ViewAgendaRoundedIcon from "@mui/icons-material/ViewAgendaRounded";
import ViewModuleRoundedIcon from "@mui/icons-material/ViewModuleRounded";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardMedia from "@mui/material/CardMedia";
import IconButton from "@mui/material/IconButton";
import { useColorScheme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import {
	forwardRef,
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useShallow } from "zustand/react/shallow";
import RightMenu from "@/components/RightMenu";
import { useGameListFacade } from "@/hooks/features/games/useGameListFacade";
import { useUpdateCategoryGames } from "@/hooks/queries/useCollections";
import { snackbar } from "@/providers/snackBar";
import { useStore } from "@/store/appStore";
import { useGamePlayStore } from "@/store/gamePlayStore";
import type { GameData } from "@/types";
import {
	getGameCover,
	getGameDisplayName,
	getGameNsfwStatus,
	saveScrollPosition,
} from "@/utils/appUtils";
import { getUserErrorMessage } from "@/utils/errors";

// ============================================================================
// 类型定义
// ============================================================================

/** CardItem 组件的 Props */
interface CardItemProps extends React.HTMLAttributes<HTMLDivElement> {
	/** 游戏数据 */
	card: GameData;
	/** 是否为当前选中的卡片 */
	isActive: boolean;
	/** 是否为拖拽时的浮层预览 */
	isOverlay?: boolean;
	/** 右键菜单事件 */
	onContextMenu: (e: React.MouseEvent) => void;
	/** 点击事件 */
	onClick: () => void;
	/** 双击事件 */
	onDoubleClick: () => void;
	/** 长按事件 */
	onLongPress: () => void;
	/** 显示名称 */
	displayName: string;
	/** 是否启用延迟点击（用于区分单击和双击） */
	useDelayedClick: boolean;
	viewMode?: "poster" | "list";
}

/** SortableCardItem 组件的 Props（不包含 style 和 ref） */
type SortableCardItemProps = Omit<CardItemProps, "style" | "ref">;

/** Cards 组件的 Props */
interface CardsProps {
	/** 外部传入的游戏数据（可选，用于分类页面） */
	gamesData?: GameData[];
	/** 分类 ID（可选，用于启用拖拽排序） */
	categoryId?: number;
}

/** 右键菜单位置状态 */
interface MenuPosition {
	mouseX: number;
	mouseY: number;
	cardId: number | null;
}

// ============================================================================
// 自定义 Hooks
// ============================================================================

/**
 * 卡片交互 Hook - 处理点击、双击、长按逻辑
 * 使用 useRef 管理计时器，避免不必要的重渲染
 */
function useCardInteraction(options: {
	onClick: () => void;
	onDoubleClick: () => void;
	onLongPress: () => void;
	useDelayedClick: boolean;
}) {
	const { onClick, onDoubleClick, onLongPress, useDelayedClick } = options;

	// 使用 ref 管理计时器，避免 state 更新导致重渲染
	const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);
	const longPressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
	const hasLongPressedRef = useRef(false);
	const [isLongPressing, setIsLongPressing] = useState(false);

	// 清理计时器
	const clearClickTimeout = useCallback(() => {
		if (clickTimeoutRef.current) {
			clearTimeout(clickTimeoutRef.current);
			clickTimeoutRef.current = null;
		}
	}, []);

	const clearLongPressTimeout = useCallback(() => {
		if (longPressTimeoutRef.current) {
			clearTimeout(longPressTimeoutRef.current);
			longPressTimeoutRef.current = null;
		}
	}, []);

	// 点击处理
	const handleClick = useCallback(() => {
		if (hasLongPressedRef.current) {
			hasLongPressedRef.current = false;
			return;
		}

		if (useDelayedClick) {
			clearClickTimeout();
			clickTimeoutRef.current = setTimeout(() => {
				onClick();
				clickTimeoutRef.current = null;
			}, 200);
		} else {
			onClick();
		}
	}, [onClick, useDelayedClick, clearClickTimeout]);

	// 双击处理
	const handleDoubleClick = useCallback(() => {
		if (useDelayedClick) {
			clearClickTimeout();
		}
		onDoubleClick();
	}, [onDoubleClick, useDelayedClick, clearClickTimeout]);

	// 鼠标按下 - 开始长按计时
	const handleMouseDown = useCallback(() => {
		hasLongPressedRef.current = false;
		clearLongPressTimeout();

		longPressTimeoutRef.current = setTimeout(() => {
			setIsLongPressing(true);
			hasLongPressedRef.current = true;
			onLongPress();
		}, 800);
	}, [onLongPress, clearLongPressTimeout]);

	// 鼠标抬起 - 结束长按
	const handleMouseUp = useCallback(() => {
		clearLongPressTimeout();
		setIsLongPressing(false);

		// 延迟重置，避免触发点击事件
		setTimeout(() => {
			hasLongPressedRef.current = false;
		}, 50);
	}, [clearLongPressTimeout]);

	// 鼠标离开 - 取消长按
	const handleMouseLeave = useCallback(() => {
		clearLongPressTimeout();
		setIsLongPressing(false);
	}, [clearLongPressTimeout]);

	// 组件卸载时清理计时器
	useEffect(() => {
		return () => {
			clearClickTimeout();
			clearLongPressTimeout();
		};
	}, [clearClickTimeout, clearLongPressTimeout]);

	return {
		isLongPressing,
		handlers: {
			onClick: handleClick,
			onDoubleClick: handleDoubleClick,
			onMouseDown: handleMouseDown,
			onMouseUp: handleMouseUp,
			onMouseLeave: handleMouseLeave,
		},
	};
}

/**
 * 拖拽排序 Hook - 管理拖拽相关状态和逻辑
 */
function useDragSort(options: {
	sourceGames: GameData[];
	categoryId?: number;
	enabled: boolean;
}) {
	const { sourceGames, categoryId, enabled } = options;
	const updateCategoryGamesMutation = useUpdateCategoryGames();

	const [games, setGames] = useState(sourceGames);
	const [activeId, setActiveId] = useState<number | null>(null);
	const isDraggingRef = useRef(false);

	// 同步外部数据到本地状态（仅在非拖拽状态下）
	useEffect(() => {
		if (!isDraggingRef.current) {
			setGames(sourceGames);
		}
	}, [sourceGames]);

	// 传感器配置
	const sensors = useSensors(
		useSensor(MouseSensor, {
			activationConstraint: { distance: 10 },
		}),
		useSensor(TouchSensor, {
			activationConstraint: { delay: 250, tolerance: 5 },
		}),
	);

	const handleDragStart = useCallback(
		(event: DragStartEvent) => {
			if (!enabled) return;
			isDraggingRef.current = true;
			setActiveId(event.active.id as number);
		},
		[enabled],
	);

	const handleDragEnd = useCallback(
		async (event: DragEndEvent) => {
			const { active, over } = event;
			setActiveId(null);

			if (!over || active.id === over.id || !categoryId) {
				isDraggingRef.current = false;
				return;
			}

			const oldIndex = games.findIndex((g) => g.id === active.id);
			const newIndex = games.findIndex((g) => g.id === over.id);

			if (oldIndex !== -1 && newIndex !== -1) {
				const newGames = arrayMove(games, oldIndex, newIndex);
				setGames(newGames);

				try {
					const gameIds = newGames.map((g) => g.id as number);
					await updateCategoryGamesMutation.mutateAsync({
						categoryId,
						gameIds,
					});
				} catch (error) {
					console.error("排序更新失败:", error);
					setGames(games); // 回滚
				}
			}

			// 延迟重置拖拽状态
			setTimeout(() => {
				isDraggingRef.current = false;
			}, 100);
		},
		[games, categoryId, updateCategoryGamesMutation],
	);

	const activeGame = useMemo(
		() => games.find((g) => g.id === activeId),
		[activeId, games],
	);

	return {
		games,
		activeId,
		activeGame,
		sensors,
		handleDragStart,
		handleDragEnd,
	};
}

// ============================================================================
// 子组件
// ============================================================================

/**
 * CardItem - 游戏卡片组件
 */
export const CardItem = memo(
	forwardRef<HTMLDivElement, CardItemProps>(
		(
			{
				card,
				isActive,
				isOverlay,
				onContextMenu,
				onClick,
				onDoubleClick,
				onLongPress,
				displayName,
				useDelayedClick,
				viewMode = "poster",
				...props
			},
			ref,
		) => {
			const nsfwCoverReplace = useStore((s) => s.nsfwCoverReplace);
			const isNsfw = getGameNsfwStatus(card);
			const { mode, systemMode } = useColorScheme();
			const resolvedMode = mode === "system" ? systemMode : mode;
			const isDarkMode = resolvedMode !== "light";

			const { isLongPressing, handlers } = useCardInteraction({
				onClick,
				onDoubleClick,
				onLongPress,
				useDelayedClick,
			});

			const coverImage =
				nsfwCoverReplace && isNsfw ? "/images/NR18.png" : getGameCover(card);
			const releaseDate = card.date || "未知日期";
			const developer = card.developer || "未知发行商";
			const tags = (card.tags || []).slice(0, 3);

			if (viewMode === "list") {
				return (
					<Card
						ref={ref}
						className={`w-full overflow-hidden border transition-transform ${
							isDarkMode
								? "border-white/8 bg-[#12171d]"
								: "border-black/10 bg-white shadow-[0_10px_24px_rgba(15,23,42,0.08)]"
						} ${isActive ? "scale-[1.01] ring-1 ring-sky-500/50" : "scale-100"}`}
						onContextMenu={onContextMenu}
						{...props}
					>
						<CardActionArea
							{...handlers}
							className={`duration-100 hover:shadow-lg active:shadow-sm ${isLongPressing ? "ring-2 ring-blue-500 shadow-lg" : ""} ${isOverlay ? "shadow-lg scale-105" : ""}`}
						>
							<div
								className={`relative flex items-center gap-3 p-3 ${
									isDarkMode ? "bg-[#151a20]" : "bg-[#f8fafc]"
								}`}
							>
								<div
									className="pointer-events-none absolute inset-0 opacity-80"
									style={{
										background: `radial-gradient(circle at top right, ${isActive ? "rgba(59,130,246,0.18)" : "rgba(255,255,255,0.03)"}, transparent 36%)`,
									}}
								/>
								<img
									src={coverImage}
									alt={displayName}
									className={`relative h-22 w-16 shrink-0 rounded-3 object-cover shadow-[0_10px_24px_rgba(0,0,0,0.18)] ${
										isDarkMode ? "ring-1 ring-white/10" : "ring-1 ring-black/8"
									}`}
									draggable="false"
								/>
								<div className="relative min-w-0 flex-1 text-left">
									<div
										className={`truncate text-sm font-700 ${
											isActive
												? "text-sky-500"
												: isDarkMode
													? "text-white"
													: "text-slate-900"
										}`}
									>
										{displayName}
									</div>
									<div
										className={`mt-1 text-xs ${isDarkMode ? "text-gray-400" : "text-slate-500"}`}
									>
										发布时间 {releaseDate}
									</div>
									<div
										className={`mt-1 text-xs ${isDarkMode ? "text-gray-400" : "text-slate-500"}`}
									>
										发行商 {developer}
									</div>
									{tags.length > 0 && (
										<div className="mt-2 flex flex-wrap gap-1">
											{tags.map((tag) => (
												<span
													key={tag}
													className={`rounded-full px-2 py-0.5 text-[11px] ${
														isDarkMode
															? "bg-white/[0.06] text-gray-300"
															: "bg-slate-100 text-slate-600"
													}`}
												>
													{tag}
												</span>
											))}
										</div>
									)}
								</div>
							</div>
						</CardActionArea>
					</Card>
				);
			}

			return (
				<Card
					ref={ref}
					className={`min-w-24 max-w-full transition-transform ${isActive ? "scale-y-105" : "scale-y-100"}`}
					onContextMenu={onContextMenu}
					{...props}
				>
					<CardActionArea
						{...handlers}
						className={`
							duration-100 
							hover:shadow-lg hover:scale-105 
							active:shadow-sm active:scale-95 
							${isLongPressing ? "ring-2 ring-blue-500 shadow-lg" : ""}
							${isOverlay ? "shadow-lg scale-105" : ""}
						`}
					>
						<CardMedia
							component="img"
							className="h-auto aspect-[3/4]"
							image={coverImage}
							alt="Card Image"
							draggable="false"
							loading="lazy"
						/>
						<div
							className={`flex items-center justify-center h-8 px-1 w-full ${isActive ? "!font-bold text-blue-500" : ""}`}
						>
							<span className="text-base truncate max-w-full">
								{displayName}
							</span>
						</div>
					</CardActionArea>
				</Card>
			);
		},
	),
);

CardItem.displayName = "CardItem";

/**
 * SortableCardItem - 可排序的卡片包装组件
 */
const SortableCardItem = memo((props: SortableCardItemProps) => {
	const { card, ...restProps } = props;
	const cardId = card.id ?? 0;

	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: cardId });

	const style = useMemo(
		() => ({
			transform: CSS.Transform.toString(transform),
			transition,
			opacity: isDragging ? 0 : 1,
			zIndex: isDragging ? 1000 : ("auto" as const),
		}),
		[transform, transition, isDragging],
	);

	return (
		<CardItem
			ref={setNodeRef}
			style={style}
			card={card}
			{...restProps}
			{...attributes}
			{...listeners}
		/>
	);
});

SortableCardItem.displayName = "SortableCardItem";

// ============================================================================
// 主组件
// ============================================================================

/**
 * Cards - 游戏卡片网格列表
 */
const Cards: React.FC<CardsProps> = ({ gamesData, categoryId }) => {
	const { i18n } = useTranslation();
	const navigate = useNavigate();
	const path = useLocation().pathname;
	const isLibraries = path === "/libraries";

	// Store 状态
	const {
		selectedGameId,
		setSelectedGameId,
		cardClickMode,
		doubleClickLaunch,
		longPressLaunch,
		gameLibraryViewMode,
		setGameLibraryViewMode,
		gameLibraryColumnMode,
		setGameLibraryColumnMode,
		gameLibraryPosterColumns,
		setGameLibraryPosterColumns,
	} = useStore(
		useShallow((s) => ({
			selectedGameId: s.selectedGameId,
			setSelectedGameId: s.setSelectedGameId,
			cardClickMode: s.cardClickMode,
			doubleClickLaunch: s.doubleClickLaunch,
			longPressLaunch: s.longPressLaunch,
			gameLibraryViewMode: s.gameLibraryViewMode,
			setGameLibraryViewMode: s.setGameLibraryViewMode,
			gameLibraryColumnMode: s.gameLibraryColumnMode,
			setGameLibraryColumnMode: s.setGameLibraryColumnMode,
			gameLibraryPosterColumns: s.gameLibraryPosterColumns,
			setGameLibraryPosterColumns: s.setGameLibraryPosterColumns,
		})),
	);
	const { games: gamesFromFacade } = useGameListFacade();
	const launchGame = useGamePlayStore((s) => s.launchGame);

	// 右键菜单状态
	const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);

	// 数据源
	const sourceGames = gamesData ?? gamesFromFacade;

	// 判断是否启用拖拽排序
	const isSortable =
		!!categoryId && categoryId > 0 && !longPressLaunch && !!gamesData;

	// 拖拽排序 Hook
	const { games, activeGame, sensors, handleDragStart, handleDragEnd } =
		useDragSort({
			sourceGames,
			categoryId,
			enabled: isSortable,
		});

	// 卡片事件处理器
	const handleCardClick = useCallback(
		(cardId: number, _card: GameData) => {
			if (cardClickMode === "navigate") {
				setSelectedGameId(cardId);
				saveScrollPosition(window.location.pathname);
				navigate(`/libraries/${cardId}`);
			} else {
				setSelectedGameId(cardId);
			}
		},
		[cardClickMode, navigate, setSelectedGameId],
	);

	const handleCardDoubleClick = useCallback(
		async (cardId: number, card: GameData) => {
			if (doubleClickLaunch && card.localpath) {
				setSelectedGameId(cardId);
				try {
					const result = await launchGame(card.localpath, cardId, {
						le_launch: card.le_launch === 1,
						magpie: card.magpie === 1,
					});
					if (!result.success) {
						snackbar.error(result.message);
					}
				} catch (error) {
					snackbar.error(getUserErrorMessage(error, i18n.t.bind(i18n)));
				}
			}
		},
		[doubleClickLaunch, launchGame, setSelectedGameId, i18n],
	);

	const handleCardLongPress = useCallback(
		async (cardId: number, card: GameData) => {
			if (longPressLaunch && card.localpath) {
				setSelectedGameId(cardId);
				try {
					const result = await launchGame(card.localpath, cardId, {
						le_launch: card.le_launch === 1,
						magpie: card.magpie === 1,
					});
					if (!result.success) {
						snackbar.error(result.message);
					}
				} catch (error) {
					snackbar.error(getUserErrorMessage(error, i18n.t.bind(i18n)));
				}
			}
		},
		[longPressLaunch, launchGame, setSelectedGameId, i18n],
	);

	const handleContextMenu = useCallback(
		(event: React.MouseEvent, cardId: number) => {
			setMenuPosition({
				mouseX: event.clientX,
				mouseY: event.clientY,
				cardId,
			});
			setSelectedGameId(cardId);
		},
		[setSelectedGameId],
	);

	const closeMenu = useCallback(() => setMenuPosition(null), []);

	// 渲染单个卡片的 props 生成器
	const getCardProps = useCallback(
		(card: GameData): SortableCardItemProps => ({
			card,
			isActive: selectedGameId === card.id,
			displayName: getGameDisplayName(card, i18n.language),
			useDelayedClick: cardClickMode === "navigate" && doubleClickLaunch,
			viewMode: isLibraries ? gameLibraryViewMode : "poster",
			onContextMenu: (e: React.MouseEvent) =>
				card.id != null && handleContextMenu(e, card.id),
			onClick: () => card.id != null && handleCardClick(card.id, card),
			onDoubleClick: () =>
				card.id != null && handleCardDoubleClick(card.id, card),
			onLongPress: () => card.id != null && handleCardLongPress(card.id, card),
		}),
		[
			selectedGameId,
			i18n.language,
			cardClickMode,
			doubleClickLaunch,
			gameLibraryViewMode,
			isLibraries,
			handleContextMenu,
			handleCardClick,
			handleCardDoubleClick,
			handleCardLongPress,
		],
	);

	const libraryGridClass = useMemo(() => {
		if (!isLibraries || gameLibraryViewMode === "poster") {
			const posterColumnClass =
				gameLibraryPosterColumns === 5
					? "grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
					: gameLibraryPosterColumns === 6
						? "grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
						: gameLibraryPosterColumns === 8
							? "grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 gap-4"
							: "grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4";

			return `flex-1 text-center ${posterColumnClass} p-4 ${isLibraries ? "pt-0" : ""}`;
		}

		if (gameLibraryColumnMode === 1) {
			return "flex-1 grid grid-cols-1 gap-3 p-4 pt-0";
		}

		if (gameLibraryColumnMode === 3) {
			return "flex-1 grid grid-cols-1 gap-3 p-4 pt-0 2xl:grid-cols-3";
		}

		return "flex-1 grid grid-cols-1 gap-3 p-4 pt-0 xl:grid-cols-2";
	}, [
		isLibraries,
		gameLibraryColumnMode,
		gameLibraryPosterColumns,
		gameLibraryViewMode,
	]);

	const libraryViewControls = isLibraries ? (
		<div className="flex items-center justify-end gap-1 px-4 pb-2 pt-1">
			<Tooltip title="海报模式">
				<IconButton
					size="small"
					color={gameLibraryViewMode === "poster" ? "primary" : "default"}
					onClick={() => setGameLibraryViewMode("poster")}
				>
					<ViewModuleRoundedIcon fontSize="small" />
				</IconButton>
			</Tooltip>
			<Tooltip title="列表模式">
				<IconButton
					size="small"
					color={gameLibraryViewMode === "list" ? "primary" : "default"}
					onClick={() => setGameLibraryViewMode("list")}
				>
					<ViewAgendaRoundedIcon fontSize="small" />
				</IconButton>
			</Tooltip>
			{gameLibraryViewMode === "list" ? (
				<div className="ml-2 flex items-center gap-1 rounded-full border border-white/8 bg-white/[0.04] p-1">
					{([1, 2, 3] as const).map((column) => (
						<button
							key={column}
							type="button"
							onClick={() => setGameLibraryColumnMode(column)}
							className={`rounded-full px-2 py-1 text-xs transition-colors ${gameLibraryColumnMode === column ? "bg-sky-500 text-white" : "text-gray-300 hover:bg-white/[0.06]"}`}
						>
							{column}栏
						</button>
					))}
				</div>
			) : (
				<div className="ml-2 flex items-center gap-1 rounded-full border border-white/8 bg-white/[0.04] p-1">
					{([5, 6, 7, 8] as const).map((column) => (
						<button
							key={column}
							type="button"
							onClick={() => setGameLibraryPosterColumns(column)}
							className={`rounded-full px-2 py-1 text-xs transition-colors ${gameLibraryPosterColumns === column ? "bg-sky-500 text-white" : "text-gray-300 hover:bg-white/[0.06]"}`}
						>
							{column}列
						</button>
					))}
				</div>
			)}
		</div>
	) : null;

	// 卡片列表
	const cardList = (
		<div className="flex flex-1 flex-col">
			{libraryViewControls}
			<div className={libraryGridClass}>
				<RightMenu
					id={menuPosition?.cardId}
					isopen={Boolean(menuPosition)}
					anchorPosition={
						menuPosition
							? { top: menuPosition.mouseY, left: menuPosition.mouseX }
							: undefined
					}
					setAnchorEl={(value) => {
						if (!value) closeMenu();
					}}
				/>

				{games.map((card) => {
					const props = getCardProps(card);
					return isSortable ? (
						<SortableCardItem key={card.id} {...props} />
					) : (
						<CardItem key={card.id} {...props} />
					);
				})}
			</div>
		</div>
	);

	// 拖拽模式渲染
	if (isSortable) {
		return (
			<DndContext
				sensors={sensors}
				collisionDetection={closestCenter}
				onDragStart={handleDragStart}
				onDragEnd={handleDragEnd}
			>
				<SortableContext
					items={games.map((g) => g.id as number)}
					strategy={rectSortingStrategy}
				>
					{cardList}
				</SortableContext>
				<DragOverlay>
					{activeGame && (
						<CardItem
							card={activeGame}
							isActive
							isOverlay
							displayName={getGameDisplayName(activeGame, i18n.language)}
							useDelayedClick={false}
							onContextMenu={() => {}}
							onClick={() => {}}
							onDoubleClick={() => {}}
							onLongPress={() => {}}
						/>
					)}
				</DragOverlay>
			</DndContext>
		);
	}

	return cardList;
};

export default Cards;
