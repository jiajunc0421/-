import { UserProgress } from './types';

export const INITIAL_PROGRESS: UserProgress = {
  currentDay: 1,
  streak: 0,
  lastLoginDate: '',
  history: []
};

export const MOCK_LESSON_LOADING_MESSAGES = [
  "正在為您量身打造今日課程...",
  "正在分析您的學習進度...",
  "AI 正在編寫例句與測驗...",
  "準備多益 700 分的路上，每一步都算數..."
];

export const TOTAL_DAYS = 365;
export const TARGET_SCORE = 700;
