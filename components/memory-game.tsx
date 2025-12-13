'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';

interface Card {
  id: number;
  value: string;
  isFlipped: boolean;
  isMatched: boolean;
}

interface GameStats {
  score: number;
  accuracy: number;
  totalTime: number;
  consistency: number;
}

export default function MemoryGame({ childId }: { childId: string }) {
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string>('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [cards, setCards] = useState<Card[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [stats, setStats] = useState<GameStats | null>(null);
  const [startTime, setStartTime] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [accuracy, setAccuracy] = useState(0);

  const values = ['🎨', '🎭', '🎪', '🎬', '🎤', '🎧', '🎮', '🎯', '📚', '📖', '📝', '✏️', '🎓', '🏆', '🌟', '💎'];

  const initializeGame = useCallback(async (diff: 'easy' | 'medium' | 'hard') => {
    try {
      const response = await apiClient.post<{ sessionId: string; difficulty: string; totalCards: number }>(
        '/api/games/memory/start',
        { childId, difficulty: diff }
      );

      if (!response.success || !response.data) throw new Error(response.error || 'Failed to start game');

      setSessionId(response.data.sessionId as string);

      const cardCount = response.data.totalCards;
      const selectedValues = values.slice(0, cardCount / 2);
      const gameCards = [...selectedValues, ...selectedValues]
        .sort(() => Math.random() - 0.5)
        .map((value, index) => ({
          id: index,
          value,
          isFlipped: false,
          isMatched: false,
        }));

      setCards(gameCards);
      setGameStarted(true);
      setMoves(0);
      setScore(0);
      setAccuracy(100);
      setStartTime(Date.now());
      setFlipped([]);
      setMatched([]);
      setElapsedTime(0);
    } catch (error) {
      console.error('Failed to start game:', error);
      alert('Could not start game. Please check your connection or try again.');
    }
  }, [childId]);

  useEffect(() => {
    if (gameStarted && !gameCompleted) {
      const timer = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 100);

      return () => clearInterval(timer);
    }
  }, [gameStarted, gameCompleted, startTime]);

  const handleCardClick = useCallback(
    async (index: number) => {
      if (!gameStarted || gameCompleted) return;
      if (matched.includes(index) || cards[index].isMatched || flipped.includes(index) || flipped.length >= 2) return;

      const newFlipped = [...flipped, index];
      setFlipped(newFlipped);

      if (newFlipped.length === 2) {
        const [first, second] = newFlipped;
        const isMatch = cards[first].value === cards[second].value;

        setMoves((m) => m + 1);

        try {
          await apiClient.post('/api/games/memory/flip', {
            sessionId,
            cardIndex: index,
            isCorrect: isMatch,
            reactionTime: 0,
          });
        } catch (error) {
          console.error('Failed to record flip:', error);
        }

        if (isMatch) {
          setMatched((prev) => Array.from(new Set([...prev, first, second])));
          setCards((prev) =>
            prev.map((card) =>
              card.id === first || card.id === second ? { ...card, isMatched: true } : card
            )
          );
          setScore((s) => s + 10);
          setFlipped([]);
        } else {
          setAccuracy((a) => Math.max(0, a - 5));
          setTimeout(() => setFlipped([]), 1000);
        }
      }
    },
    [gameStarted, gameCompleted, cards, flipped, matched, sessionId]
  );

  useEffect(() => {
    if (gameStarted && matched.length === cards.length && cards.length > 0) {
      completeGame();
    }
  }, [matched, cards.length, gameStarted]);

  const completeGame = async () => {
    setGameCompleted(true);

    try {
      const response = await apiClient.post<GameStats & { success: boolean }>(
        '/api/games/memory/complete',
        {
          sessionId,
          totalTime: elapsedTime,
        }
      );

      if (!response.success || !response.data) throw new Error(response.error || 'Failed to complete game');
      setStats(response.data as unknown as GameStats);
    } catch (error) {
      console.error('Failed to complete game:', error);
      alert('Could not complete game. Please try again.');
    }
  };

  const handleDifficultySelect = (diff: 'easy' | 'medium' | 'hard') => {
    setDifficulty(diff);
    initializeGame(diff);
  };

  if (!gameStarted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-purple-500 to-pink-500 p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <h1 className="text-4xl font-bold text-center mb-2 text-purple-600">Memory Game</h1>
          <p className="text-center text-gray-600 mb-8">Test your memory by matching pairs of cards!</p>

          <div className="space-y-4">
            <button
              onClick={() => handleDifficultySelect('easy')}
              className="w-full py-3 px-4 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition"
            >
              Easy (8 Cards)
            </button>
            <button
              onClick={() => handleDifficultySelect('medium')}
              className="w-full py-3 px-4 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-600 transition"
            >
              Medium (12 Cards)
            </button>
            <button
              onClick={() => handleDifficultySelect('hard')}
              className="w-full py-3 px-4 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 transition"
            >
              Hard (16 Cards)
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameCompleted && stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-purple-500 to-pink-500 p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <h1 className="text-4xl font-bold text-center mb-6 text-purple-600">Game Complete! 🎉</h1>

          <div className="space-y-4 mb-8">
            <div className="bg-purple-100 p-4 rounded-lg">
              <p className="text-gray-600 text-sm">Final Score</p>
              <p className="text-4xl font-bold text-purple-600">{stats.score}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-100 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Accuracy</p>
                <p className="text-2xl font-bold text-blue-600">{stats.accuracy}%</p>
              </div>
              <div className="bg-green-100 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Time</p>
                <p className="text-2xl font-bold text-green-600">{stats.totalTime}s</p>
              </div>
            </div>

            <div className="bg-yellow-100 p-4 rounded-lg">
              <p className="text-gray-600 text-sm">Consistency</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.consistency}%</p>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => {
                setGameStarted(false);
                setGameCompleted(false);
                setSessionId('');
              }}
              className="flex-1 py-3 px-4 bg-purple-500 text-white font-bold rounded-lg hover:bg-purple-600 transition"
            >
              Play Again
            </button>
            <button
              onClick={() => router.push(`/caretaker/child/${childId}`)}
              className="flex-1 py-3 px-4 bg-gray-500 text-white font-bold rounded-lg hover:bg-gray-600 transition"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 to-pink-500 p-3 sm:p-5">
      <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-5">
        {/* Sidebar stats */}
        <div className="w-full lg:w-60 flex-shrink-0 flex flex-col gap-3">
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="bg-white rounded-xl p-3 text-center shadow-sm">
              <p className="text-gray-600 text-xs">Moves</p>
              <p className="text-2xl font-bold text-purple-600">{moves}</p>
            </div>
            <div className="bg-white rounded-xl p-3 text-center shadow-sm">
              <p className="text-gray-600 text-xs">Score</p>
              <p className="text-2xl font-bold text-purple-600">{score}</p>
            </div>
            <div className="bg-white rounded-xl p-3 text-center shadow-sm">
              <p className="text-gray-600 text-xs">Accuracy</p>
              <p className="text-2xl font-bold text-blue-600">{accuracy}%</p>
            </div>
            <div className="bg-white rounded-xl p-3 text-center shadow-sm">
              <p className="text-gray-600 text-xs">Time</p>
              <p className="text-2xl font-bold text-green-600">{elapsedTime}s</p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 text-center shadow-sm">
            <p className="text-gray-600 text-sm">Pairs Found</p>
            <div className="w-full bg-gray-200 rounded-full h-3 mt-2">
              <div
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all"
                style={{ width: `${(matched.length / cards.length) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-purple-600 font-semibold text-sm">
              {matched.length / 2} / {cards.length / 2} pairs
            </p>
          </div>
        </div>

        {/* Game Grid */}
        <div className="flex-1">
          <div
            className={`grid gap-2 sm:gap-3 ${
              difficulty === 'easy' ? 'grid-cols-4' : difficulty === 'medium' ? 'grid-cols-4' : 'grid-cols-4'
            }`}
          >
            {cards.map((card) => (
              <div
                key={card.id}
                onClick={() => handleCardClick(card.id)}
                className={`h-24 sm:h-28 rounded-xl cursor-pointer flex items-center justify-center text-2xl sm:text-3xl font-bold transition-all duration-300 transform ${
                  flipped.includes(card.id) || card.isMatched
                    ? 'bg-white scale-95'
                    : 'bg-gradient-to-br from-purple-400 to-pink-400 hover:scale-105'
                } ${card.isMatched ? 'opacity-50' : ''}`}
              >
                {flipped.includes(card.id) || card.isMatched ? card.value : '?'}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
