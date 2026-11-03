import { NextRequest, NextResponse } from 'next/server';
import { getJob } from '@/lib/providers/job-store';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  if (!id || typeof id !== 'string') {
    return NextResponse.json(
      { error: { message: 'Job ID is required.' } },
      { status: 400 }
    );
  }

  const job = getJob(id);
  if (!job) {
    return NextResponse.json(
      {
        error: {
          code: 'NOT_FOUND',
          message: `Generation job ${id} was not found or has expired.`,
          actionableSteps: ['Start a new video generation from the studio.'],
        },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    job,
  });
}
