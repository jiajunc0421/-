export enum AppView {
  DASHBOARD = 'DASHBOARD',
  LESSON = 'LESSON',
  QUIZ = 'QUIZ',
  RESULT = 'RESULT',
  LOADING = 'LOADING',
  ERROR = 'ERROR'
}

export interface Vocabulary {
  word: string;
  pronunciation: string;
  chineseMeaning: string;
  exampleSentence: string;
  exampleTranslation: string;
}

export interface GrammarPoint {
  title: string;
  explanation: string;
  example: string;
}

export interface DailyLesson {
  day: number;
  topic: string;
  intro: string;
  vocabulary: Vocabulary[];
  grammar: GrammarPoint;
  readingPractice: string;
  readingTranslation: string;
  tip: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswerIndex: number; // 0-3
  explanation: string;
}

export interface QuizResult {
  score: number;
  totalQuestions: number;
  details: {
    questionId: number;
    isCorrect: boolean;
  }[];
}

export interface UserProgress {
  currentDay: number;
  streak: number;
  lastLoginDate: string;
  history: {
    day: number;
    score: number;
    total: number;
    type: 'DAILY' | 'BIWEEKLY';
  }[];
}