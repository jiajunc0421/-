import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import LessonView from './components/LessonView';
import QuizView from './components/QuizView';
import { generateDailyLesson, generateQuiz } from './services/geminiService';
import { UserProgress, DailyLesson, QuizQuestion, QuizResult, AppView } from './types';
import { INITIAL_PROGRESS, MOCK_LESSON_LOADING_MESSAGES } from './constants';
import { Loader2, AlertTriangle, RotateCcw } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [progress, setProgress] = useState<UserProgress>(INITIAL_PROGRESS);
  const [dailyLesson, setDailyLesson] = useState<DailyLesson | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState("");

  // Load progress from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('toeic-hero-progress');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setProgress(parsed);
      } catch (e) {
        console.error("Failed to parse progress", e);
      }
    }
  }, []);

  // Save progress whenever it changes
  useEffect(() => {
    localStorage.setItem('toeic-hero-progress', JSON.stringify(progress));
  }, [progress]);

  // Loading message rotator
  useEffect(() => {
    if (loading) {
      const interval = setInterval(() => {
        setLoadingMsg(MOCK_LESSON_LOADING_MESSAGES[Math.floor(Math.random() * MOCK_LESSON_LOADING_MESSAGES.length)]);
      }, 2000);
      setLoadingMsg(MOCK_LESSON_LOADING_MESSAGES[0]);
      return () => clearInterval(interval);
    }
  }, [loading]);

  const handleStartToday = async () => {
    setLoading(true);
    setError(null);
    setView(AppView.LOADING);

    try {
      // 1. Generate Lesson
      const lesson = await generateDailyLesson(progress.currentDay);
      setDailyLesson(lesson);

      // 2. Generate Quiz immediately to have it ready (or generate it after lesson view, but better here for flow)
      const questions = await generateQuiz(progress.currentDay, lesson);
      setQuizQuestions(questions);

      setLoading(false);
      setView(AppView.LESSON);
    } catch (err: any) {
      console.error(err);
      setError("AI 服務暫時無法使用，請檢查您的 API Key 設定或稍後再試。");
      setLoading(false);
      setView(AppView.ERROR);
    }
  };

  const handleLessonComplete = () => {
    setView(AppView.QUIZ);
  };

  const handleQuizFinish = (result: QuizResult) => {
    // Update Progress
    const newHistory = [
      ...progress.history,
      {
        day: progress.currentDay,
        score: result.score,
        total: result.totalQuestions,
        type: progress.currentDay % 14 === 0 ? 'BIWEEKLY' : 'DAILY' as const
      }
    ];

    const today = new Date().toISOString().split('T')[0];
    const isConsecutive = progress.lastLoginDate === new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const newStreak = isConsecutive ? progress.streak + 1 : 1;

    // Advance day
    const newProgress = {
      ...progress,
      currentDay: progress.currentDay + 1,
      streak: newStreak,
      lastLoginDate: today,
      history: newHistory
    };

    setProgress(newProgress);
    setView(AppView.RESULT);
  };

  const handleBackToDashboard = () => {
    setView(AppView.DASHBOARD);
    setDailyLesson(null);
    setQuizQuestions([]);
  };

  const handleResetProgress = () => {
    if(window.confirm("確定要重置所有進度嗎？這將回到 Day 1。")) {
      setProgress(INITIAL_PROGRESS);
      setView(AppView.DASHBOARD);
    }
  }

  // Render Views
  const renderContent = () => {
    switch (view) {
      case AppView.LOADING:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-4">
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
            <h3 className="text-xl font-bold text-gray-800 animate-pulse">{loadingMsg}</h3>
            <p className="text-gray-500 mt-2 text-sm">由 Gemini AI 即時生成專屬課程</p>
          </div>
        );

      case AppView.ERROR:
        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
            <div className="bg-red-100 p-4 rounded-full mb-4">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">發生錯誤</h3>
            <p className="text-gray-600 mb-6 max-w-md">{error}</p>
            <button 
              onClick={() => setView(AppView.DASHBOARD)}
              className="px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
            >
              返回主頁
            </button>
          </div>
        );

      case AppView.LESSON:
        return dailyLesson ? (
          <LessonView lesson={dailyLesson} onComplete={handleLessonComplete} />
        ) : null;

      case AppView.QUIZ:
        return quizQuestions.length > 0 ? (
          <QuizView 
            questions={quizQuestions} 
            onFinish={handleQuizFinish} 
            day={dailyLesson?.day || progress.currentDay}
          />
        ) : null;

      case AppView.RESULT:
        // Result Screen inline for simplicity
        const lastResult = progress.history[progress.history.length - 1];
        if (!lastResult) return null;
        
        const percentage = Math.round((lastResult.score / lastResult.total) * 100);
        let message = "";
        let color = "";
        if (percentage >= 80) { message = "太棒了！繼續保持！"; color = "text-green-600"; }
        else if (percentage >= 60) { message = "做得不錯，明天繼續加油！"; color = "text-blue-600"; }
        else { message = "別灰心，複習一下今天的單字吧！"; color = "text-orange-600"; }

        return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6 animate-fade-in-up">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">今日測驗完成！</h2>
            <div className="text-6xl font-black text-blue-600 my-6">
              {lastResult.score} <span className="text-2xl text-gray-400 font-normal">/ {lastResult.total}</span>
            </div>
            <p className={`text-xl font-bold mb-8 ${color}`}>{message}</p>
            <button 
              onClick={handleBackToDashboard}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-transform hover:scale-105"
            >
              回到儀表板 (Next Day Unlocked)
            </button>
          </div>
        );

      case AppView.DASHBOARD:
      default:
        return <Dashboard progress={progress} onStartLesson={handleStartToday} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg font-bold text-lg">Z2H</div>
            <h1 className="font-bold text-gray-800 text-lg md:text-xl">TOEIC Zero to Hero</h1>
          </div>
          <div className="flex items-center space-x-4">
             {view === AppView.DASHBOARD && (
                <button onClick={handleResetProgress} className="text-xs text-gray-400 hover:text-red-500 flex items-center">
                  <RotateCcw className="w-3 h-3 mr-1" /> 重置
                </button>
             )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-5xl mx-auto py-6">
        {renderContent()}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 mt-auto">
        <div className="max-w-5xl mx-auto px-4 text-center text-gray-400 text-sm">
          <p>© {new Date().getFullYear()} TOEIC Zero to Hero. Powered by Google Gemini.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
