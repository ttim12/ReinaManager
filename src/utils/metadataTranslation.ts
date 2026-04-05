import developerTranslationsRaw from "@/locales/_Developer_zh_CN.json";
import metadataGlossaryRaw from "@/locales/_MetadataGlossary_zh_CN.json";

const developerTranslations = developerTranslationsRaw as Record<
	string,
	string
>;
const metadataGlossary = metadataGlossaryRaw as Record<string, string>;

const DEVELOPER_SPLIT_REGEX = /\s*[/,，、|｜&＋+]\s*/;
const CORPORATE_SUFFIX_REGEX =
	/^(?:株式会社|有限会社|合同会社)\s*|\s*(?:股份有限公司|有限公司|株式会社|有限会社|合同会社)$/g;

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeDeveloperName(name: string): string {
	return name.replace(CORPORATE_SUFFIX_REGEX, "").trim();
}

function translateDeveloperName(name: string): string {
	const normalizedName = normalizeDeveloperName(name);
	if (!normalizedName) {
		return name.trim();
	}

	return (
		developerTranslations[name.trim()] ||
		developerTranslations[normalizedName] ||
		normalizedName
	);
}

function applyGlossary(text: string): string {
	return Object.entries(metadataGlossary)
		.sort((a, b) => b[0].length - a[0].length)
		.reduce((result, [source, target]) => {
			if (!source.trim()) {
				return result;
			}

			const pattern = /[A-Za-z]/.test(source)
				? new RegExp(`\\b${escapeRegExp(source)}\\b`, "g")
				: new RegExp(escapeRegExp(source), "g");

			return result.replace(pattern, target);
		}, text);
}

function applySummaryPatterns(text: string): string {
	return text
		.replace(/In this visual novel/gi, "在这部视觉小说中")
		.replace(/This visual novel/gi, "这部视觉小说")
		.replace(/The story follows/gi, "故事讲述")
		.replace(/The story begins/gi, "故事开始于")
		.replace(/The player takes on the role of/gi, "玩家将扮演")
		.replace(/The protagonist is/gi, "主人公是")
		.replace(/The main character is/gi, "主角是")
		.replace(/A young man named/gi, "一位名叫")
		.replace(/A young woman named/gi, "一位名叫")
		.replace(/One day[, ]/gi, "某天，")
		.replace(/However[, ]/gi, "然而，")
		.replace(/Meanwhile[, ]/gi, "与此同时，")
		.replace(/As time goes by/gi, "随着时间推移")
		.replace(/falls in love with/gi, "与其相恋")
		.replace(/high school/gi, "高中")
		.replace(/school life/gi, "校园生活")
		.replace(/campus life/gi, "校园生活")
		.replace(/slice of life/gi, "日常")
		.replace(/romantic comedy/gi, "恋爱喜剧")
		.replace(/love comedy/gi, "恋爱喜剧")
		.replace(/science fiction/gi, "科幻")
		.replace(/mystery/gi, "悬疑")
		.replace(/fantasy/gi, "奇幻")
		.replace(/heroine/gi, "女主角")
		.replace(/protagonist/gi, "主人公")
		.replace(/route/gi, "路线")
		.replace(/ending/gi, "结局")
		.replace(/これは、/g, "这是一个关于")
		.replace(/物語である。/g, "的故事。")
		.replace(/主人公である/g, "主人公")
		.replace(/ある日、/g, "某天，")
		.replace(/しかし、/g, "但是，")
		.replace(/そして、/g, "随后，")
		.replace(/やがて/g, "渐渐")
		.replace(/学園を舞台に/g, "以学园为舞台")
		.replace(/恋と友情の/g, "关于恋爱与友情的")
		.replace(/出会いと別れの/g, "关于相遇与别离的")
		.replace(/成長を描く/g, "描绘成长")
		.replace(/運命に翻弄される/g, "被命运摆布")
		.replace(/不思議な/g, "不可思议的")
		.replace(/平穏な日常/g, "平稳的日常")
		.replace(/非日常/g, "非日常")
		.replace(/謎に包まれた/g, "被谜团笼罩的")
		.replace(/少女たちとの/g, "与少女们的")
		.replace(/少年少女たちの/g, "少年少女们的")
		.replace(/切ない/g, "令人惆怅的")
		.replace(/優しい/g, "温柔的")
		.replace(/温かな/g, "温暖的")
		.replace(/壮大な/g, "宏大的")
		.replace(/if\s+you/gi, "如果你")
		.replace(/you will/gi, "你将")
		.replace(/can choose/gi, "可以选择")
		.replace(/multiple heroines/gi, "多位女主角")
		.replace(/multiple endings/gi, "多个结局");
}

function normalizeSummaryText(text: string): string {
	return text
		.replace(/\r\n/g, "\n")
		.replace(/[ \t]+/g, " ")
		.replace(/\n{3,}/g, "\n\n")
		.replace(/\s+([，。！？；：])/g, "$1")
		.replace(/([，。！？；：])([A-Za-z\u3040-\u30ff\u4e00-\u9fff])/g, "$1 $2")
		.trim();
}

export function translateDeveloperText(text?: string | null): string {
	if (!text) {
		return "";
	}

	return text
		.split(DEVELOPER_SPLIT_REGEX)
		.map((part) => part.trim())
		.filter(Boolean)
		.map((part) => translateDeveloperName(part))
		.join(" / ");
}

export function translateAliasesToZh(aliases?: string[] | null): string[] {
	if (!aliases || aliases.length === 0) {
		return [];
	}

	return aliases.map((alias) => applyGlossary(alias)).filter(Boolean);
}

export function translateSummaryToZhLite(summary?: string | null): string {
	if (!summary) {
		return "";
	}

	return normalizeSummaryText(applySummaryPatterns(applyGlossary(summary)));
}
