'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';

interface Target {
  id: number;
  x: number;
  y: number;
  size: number;
  appearTime: number;
}

interface GameStats {
  score: number;
  accuracy: number;
  totalTime: number;
  consistency: number;
  reactionTime: number;
}

export default function HandEyeGame({ childId }: { childId: string }) {
  const router = useRouter();
  const [sessionId, setSessionId] = useState<string>('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [currentTarget, setCurrentTarget] = useState<Target | null>(null);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [targetsLeft, setTargetsLeft] = useState(0);
  const [totalTargets, setTotalTargets] = useState(10);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [stats, setStats] = useState<GameStats | null>(null);
  const [startTime, setStartTime] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [accuracyScores, setAccuracyScores] = useState<number[]>([]);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [targetAppearTime, setTargetAppearTime] = useState(0);

  const targetSizes = {
    easy: 100,
    medium: 70,
    hard: 50,
  };

  const initializeGame = useCallback(async (diff: 'easy' | 'medium' | 'hard') => {
    try {
      const response = await apiClient.post<{ sessionId: string; difficulty: string; totalTargets: number }>(
        '/api/games/hand-eye/start',
        { childId, difficulty: diff }
      );

      if (!response.success || !response.data) throw new Error(response.error || 'Failed to start game');

      setSessionId(response.data.sessionId);
      const total = response.data.totalTargets;
      setTotalTargets(total);
      setTargetsLeft(total);
      setGameStarted(true);
      setScore(0);
      setHits(0);
      setMisses(0);
      setStartTime(Date.now());
      setElapsedTime(0);
      setAccuracyScores([]);
      setReactionTimes([]);
      
      spawnTarget(diff);
    } catch (error) {
      console.error('Failed to start game:', error);
      alert('Could not start game. Please check your connection or try again.');
    }
  }, [childId]);

  const spawnTarget = useCallback((diff: 'easy' | 'medium' | 'hard') => {
    const size = targetSizes[diff];
    const maxX = window.innerWidth - size - 50;
    const maxY = window.innerHeight - size - 200;
    
    const target: Target = {
      id: Date.now(),
      x: Math.random() * Math.max(maxX, 100) + 25,
      y: Math.random() * Math.max(maxY, 100) + 100,
      size,
      appearTime: Date.now(),
    };
    
    setCurrentTarget(target);
    setTargetAppearTime(Date.now());
  }, []);

  useEffect(() => {
    if (gameStarted && !gameCompleted) {
      const timer = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 100);

      return () => clearInterval(timer);
    }
  }, [gameStarted, gameCompleted, startTime]);

  const handleTargetClick = useCallback(
    async (e: React.MouseEvent<HTMLDivElement>, target: Target) => {
      if (!gameStarted || gameCompleted || !currentTarget) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const clickX = e.clientX;
      const clickY = e.clientY;
      
      const distance = Math.sqrt(Math.pow(clickX - centerX, 2) + Math.pow(clickY - centerY, 2));
      const maxDistance = target.size / 2;
      const accuracyPercent = Math.max(0, 100 - (distance / maxDistance) * 100);
      
      const reactionTime = Date.now() - targetAppearTime;
      const hitCenter = distance < maxDistance * 0.3;

      setAccuracyScores(prev => [...prev, accuracyPercent]);
      setReactionTimes(prev => [...prev, reactionTime]);
      setHits(h => h + 1);
      setScore(s => s + Math.round(accuracyPercent));

      try {
        await apiClient.post('/api/games/hand-eye/hit', {
          sessionId,
          reactionTime,
          accuracy: accuracyPercent,
          hitCenter,
        });
      } catch (error) {
        console.error('Failed to record hit:', error);
      }

      const newTargetsLeft = targetsLeft - 1;
      setTargetsLeft(newTargetsLeft);

      if (newTargetsLeft <= 0) {
        completeGame();
      } else {
        setCurrentTarget(null);
        setTimeout(() => spawnTarget(difficulty), 500);
      }
    },
    [gameStarted, gameCompleted, currentTarget, sessionId, targetsLeft, targetAppearTime, difficulty, spawnTarget]
  );

  const handleMissClick = useCallback(() => {
    if (!gameStarted || gameCompleted) return;
    setMisses(m => m + 1);
  }, [gameStarted, gameCompleted]);

  const completeGame = async () => {
    setGameCompleted(true);
    setCurrentTarget(null);

    try {
      const avgAccuracy = accuracyScores.length > 0 
        ? Math.round(accuracyScores.reduce((a, b) => a + b, 0) / accuracyScores.length)
        : 0;

      const response = await apiClient.post<GameStats & { success: boolean }>(
        '/api/games/hand-eye/complete',
        {
          sessionId,
          totalTime: elapsedTime,
          averageAccuracy: avgAccuracy,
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
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-blue-500 to-cyan-500 p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <h1 className="text-4xl font-bold text-center mb-2 text-blue-600">Hand-Eye Game</h1>
          <p className="text-center text-gray-600 mb-8">Click the targets as fast and accurately as you can!</p>

          <div className="space-y-4">
            <button
              onClick={() => handleDifficultySelect('easy')}
              className="w-full py-3 px-4 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition"
            >
              Easy (10 Targets - Large)
            </button>
            <button
              onClick={() => handleDifficultySelect('medium')}
              className="w-full py-3 px-4 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-600 transition"
            >
              Medium (15 Targets - Medium)
            </button>
            <button
              onClick={() => handleDifficultySelect('hard')}
              className="w-full py-3 px-4 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 transition"
            >
              Hard (20 Targets - Small)
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameCompleted && stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-blue-500 to-cyan-500 p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <h1 className="text-4xl font-bold text-center mb-6 text-blue-600">Game Complete! 🎯</h1>

          <div className="space-y-4 mb-8">
            <div className="bg-blue-100 p-4 rounded-lg">
              <p className="text-gray-600 text-sm">Final Score</p>
              <p className="text-4xl font-bold text-blue-600">{stats.score}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-100 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Accuracy</p>
                <p className="text-2xl font-bold text-green-600">{stats.accuracy}%</p>
              </div>
              <div className="bg-purple-100 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Avg Time</p>
                <p className="text-2xl font-bold text-purple-600">{stats.reactionTime}ms</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-yellow-100 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Consistency</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.consistency}%</p>
              </div>
              <div className="bg-orange-100 p-4 rounded-lg">
                <p className="text-gray-600 text-sm">Total Time</p>
                <p className="text-2xl font-bold text-orange-600">{stats.totalTime}s</p>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => {
                setGameStarted(false);
                setGameCompleted(false);
                setSessionId('');
              }}
              className="flex-1 py-3 px-4 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-600 transition"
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
    <div 
      className="relative min-h-screen bg-gradient-to-br from-blue-500 to-cyan-500 overflow-hidden cursor-crosshair"
      onClick={handleMissClick}
    >
      {/* Stats Bar */}
      <div className="absolute top-0 left-0 right-0 bg-white bg-opacity-90 shadow-lg p-4 z-10">
        <div className="max-w-6xl mx-auto grid grid-cols-5 gap-4">
          <div className="text-center">
            <p className="text-gray-600 text-xs">Targets Left</p>
            <p className="text-2xl font-bold text-blue-600">{targetsLeft}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-600 text-xs">Score</p>
            <p className="text-2xl font-bold text-blue-600">{score}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-600 text-xs">Hits</p>
            <p className="text-2xl font-bold text-green-600">{hits}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-600 text-xs">Misses</p>
            <p className="text-2xl font-bold text-red-600">{misses}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-600 text-xs">Time</p>
            <p className="text-2xl font-bold text-purple-600">{elapsedTime}s</p>
          </div>
        </div>
      </div>

      {/* Target */}
      {currentTarget && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleTargetClick(e, currentTarget);
          }}
          className="absolute rounded-full bg-gradient-to-br from-red-400 to-pink-500 shadow-2xl cursor-pointer transform transition-transform hover:scale-110 animate-pulse"
          style={{
            left: `${currentTarget.x}px`,
            top: `${currentTarget.y}px`,
            width: `${currentTarget.size}px`,
            height: `${currentTarget.size}px`,
          }}
        >
          <div className="absolute inset-0 rounded-full border-4 border-white opacity-50"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-4 h-4 bg-white rounded-full"></div>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-white bg-opacity-90 rounded-lg px-6 py-3 shadow-lg">
        <p className="text-gray-700 font-semibold">Click the targets as fast as you can!</p>
      </div>
    </div>
  );
}
