'use client';

import { useParams } from 'next/navigation';
import HandEyeGame from '@/components/hand-eye-game';

export default function HandEyeGamePage() {
  const params = useParams();
  const childId = params.id as string;

  return (
    <div>
      <HandEyeGame childId={childId} />
    </div>
  );
}
