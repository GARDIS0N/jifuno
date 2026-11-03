import { NextResponse } from 'next/server';
import { getAllCapabilities } from '@/lib/providers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const capabilities = getAllCapabilities();
  const activeProvider = process.env.VIDEO_PROVIDER || 'zeroscope';

  return NextResponse.json({
    activeProvider,
    providers: capabilities,
    serverTime: new Date().toISOString(),
  });
}
