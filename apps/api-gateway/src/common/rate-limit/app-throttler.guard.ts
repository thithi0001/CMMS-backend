import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
    protected async getTracker(req: Record<string, any>): Promise<string> {
        return req.user?.sub ? `u:${req.user.sub}` : `ip:${req.ip}`;
    }

    protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
        return context.getType() !== 'http';
    }
}
