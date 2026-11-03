import { NextRequest, NextResponse } from 'next/server';
import { getVideoBuffer } from '@/lib/providers/video-cache';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  if (!id) {
    return new NextResponse('Job ID required', { status: 400 });
  }

  const cached = getVideoBuffer(id);
  if (!cached) {
    return new NextResponse('Video stream not found or expired', { status: 404 });
  }

  return new NextResponse(new Uint8Array(cached.buffer), {
    status: 200,
    headers: {
      'Content-Type': cached.contentType || 'video/mp4',
      'Content-Length': cached.buffer.length.toString(),
      'Cache-Control': 'public, max-age=3600',
      'Accept-Ranges': 'bytes',
    },
  });
}
