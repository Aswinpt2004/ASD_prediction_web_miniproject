'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface GameStats {
  averageScore: number;
  averageAccuracy: number;
  totalGames: number;
  bestScore: number;
  improvementTrend: number;
}

export default function GameLauncher({ childId }: { childId: string }) {
  const [stats, setStats] = useState<GameStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, [childId]);

  const fetchStats = async () => {
    try {
      const response = await fetch(`/api/games/memory/stats/${childId}`);
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch game stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Cognitive Games</h2>

      {/* Game Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {/* Memory Game */}
        <Link href={`/caretaker/child/${childId}/games/memory`}>
          <div className="border-2 border-purple-500 rounded-lg p-6 hover:bg-purple-50 cursor-pointer transition">
            <div className="text-5xl mb-3">🧩</div>
            <h3 className="text-xl font-bold text-purple-600 mb-2">Memory Game</h3>
            <p className="text-gray-600 text-sm">Match pairs of cards to test working memory and attention</p>
            <button className="mt-4 w-full py-2 px-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition font-semibold">
              Play Now
            </button>
          </div>
        </Link>

        {/* Hand-Eye Coordination Game */}
        <Link href={`/caretaker/child/${childId}/games/hand-eye`}>
          <div className="border-2 border-blue-500 rounded-lg p-6 hover:bg-blue-50 cursor-pointer transition">
            <div className="text-5xl mb-3">🎯</div>
            <h3 className="text-xl font-bold text-blue-600 mb-2">Hand-Eye Game</h3>
            <p className="text-gray-600 text-sm">Click targets to test motor control and reaction time</p>
            <button className="mt-4 w-full py-2 px-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition font-semibold">
              Play Now
            </button>
          </div>
        </Link>
      </div>

      {/* Game Stats */}
      {!loading && stats && (
        <div className="bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Your Memory Game Stats</h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg p-4 text-center">
              <p className="text-gray-600 text-sm">Total Games</p>
              <p className="text-3xl font-bold text-purple-600">{stats.totalGames}</p>
            </div>
            <div className="bg-white rounded-lg p-4 text-center">
              <p className="text-gray-600 text-sm">Best Score</p>
              <p className="text-3xl font-bold text-purple-600">{stats.bestScore}</p>
            </div>
            <div className="bg-white rounded-lg p-4 text-center">
              <p className="text-gray-600 text-sm">Avg Accuracy</p>
              <p className="text-3xl font-bold text-blue-600">{stats.averageAccuracy}%</p>
            </div>
            <div className="bg-white rounded-lg p-4 text-center">
              <p className="text-gray-600 text-sm">Improvement</p>
              <p className={`text-3xl font-bold ${stats.improvementTrend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {stats.improvementTrend > 0 ? '+' : ''}{stats.improvementTrend}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
