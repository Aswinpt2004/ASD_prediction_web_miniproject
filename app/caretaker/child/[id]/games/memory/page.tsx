'use client';

import { useParams } from 'next/navigation';
import MemoryGame from '@/components/memory-game';

export default function MemoryGamePage() {
  const params = useParams();
  const childId = params.id as string;

  return (
    <div>
      <MemoryGame childId={childId} />
    </div>
  );
}
