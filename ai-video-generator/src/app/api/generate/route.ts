import { NextRequest, NextResponse } from 'next/server';
import { validateGenerationRequest } from '@/lib/validation';
import { checkRateLimit } from '@/lib/rate-limiter';
import { getProvider } from '@/lib/providers';

export async function POST(req: NextRequest) {
  try {
    // 1. Rate limiting check (using client IP or fallback)
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-client';
    const rateCheck = checkRateLimit(clientIp);

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: {
            code: 'RATE_LIMITED',
            message: `Too many requests. Please wait ${rateCheck.retryAfterSeconds} seconds before trying again.`,
            actionableSteps: [
              `Wait ${rateCheck.retryAfterSeconds} seconds.`,
              'Avoid rapid repetitive submissions to preserve free system quota.',
            ],
          },
        },
        { status: 429 }
      );
    }

    // 2. Parse and validate JSON payload
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_INPUT',
            message: 'Invalid JSON payload received in request.',
            actionableSteps: ['Ensure the request contains a valid JSON object.'],
          },
        },
        { status: 400 }
      );
    }

    const validation = validateGenerationRequest(rawBody);
    if (!validation.valid || !validation.sanitizedRequest) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_INPUT',
            message: validation.error || 'Validation failed.',
            actionableSteps: [
              'Provide a descriptive prompt between 3 and 500 characters.',
              'Choose a supported aspect ratio (16:9, 9:16, 1:1).',
              'Choose a supported duration (10s Cinema Default, 15s Extended, or 4s Single Shot).',
            ],
          },
        },
        { status: 400 }
      );
    }

    const { sanitizedRequest } = validation;

    // 3. Delegate to provider adapter
    const provider = getProvider(sanitizedRequest.provider);
    const job = await provider.createJob(sanitizedRequest);

    return NextResponse.json({
      success: true,
      job,
    });
  } catch (error: unknown) {
    console.error('[API /api/generate] Error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';

    return NextResponse.json(
      {
        error: {
          code: 'PROVIDER_ERROR',
          message,
          actionableSteps: [
            'Try switching to Demo Mode to test without remote server issues.',
            'Check console logs for detailed diagnostics.',
          ],
        },
      },
      { status: 500 }
    );
  }
}
