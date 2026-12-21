import {
    Injectable,
    Logger,
    OnApplicationBootstrap,
    OnModuleDestroy,
} from '@nestjs/common';
import { monthsDiffExact } from '@app/shared';
import { PrismaService } from '../../prisma/prisma.service';

const CALCULATE_REMAIN_VALUE_INTERVAL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class CalculateDeviceRemainValueJob 
    implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(CalculateDeviceRemainValueJob.name);
    private interval?: ReturnType<typeof setInterval>;
    private isRunning = false;

    constructor(private readonly prisma: PrismaService) {}

    async onApplicationBootstrap(): Promise<void> {
        this.interval = setInterval(() => void this.run(), CALCULATE_REMAIN_VALUE_INTERVAL_MS);
        await this.run();
    }

    onModuleDestroy(): void {
        if (this.interval) clearInterval(this.interval);
    }

    private async run(): Promise<void> {
        if (this.isRunning) {
            this.logger.warn(
                'Skipping calculate-device-remain-value run because a previous run is still in progress',
            );
            return;
        }

        this.isRunning = true;
        const now = new Date();

        try {
            const result = await this.prisma.$transaction(async tx => {
                const totalCount = await tx.devices.count();
                const devices = await tx.devices.findMany({
                    where: {
                        purchase_date: { not: null, lte: now },
                        purchase_price: { not: null },
                        allocation_period_months: { gt: 0 },
                    },
                    select: {
                        id: true,
                        purchase_date: true,
                        purchase_price: true,
                        allocation_period_months: true,
                    },
                });
                let calculatedCount = 0;

                for (const device of devices) {
                    if (
                        device.purchase_date === null
                        || device.purchase_price === null
                        || device.allocation_period_months === null
                        || device.allocation_period_months <= 0
                    ) {
                        continue;
                    }

                    const purchaseDate = device.purchase_date;
                    const purchasePrice = device.purchase_price;
                    const allocationPeriodMonths = device.allocation_period_months;
                    const monthInService = monthsDiffExact(
                        purchaseDate, 'purchase date',
                        now, 'today',
                    );
                    const monthlyAllocationCharge =
                        purchasePrice.dividedBy(allocationPeriodMonths);
                    const accumulatedAllocation =
                        monthInService >= allocationPeriodMonths
                            ? purchasePrice
                            : monthlyAllocationCharge.mul(monthInService);

                    await tx.devices.update({
                        where: { id: device.id },
                        data: {
                            monthly_allocation_charge: monthlyAllocationCharge,
                            book_value: purchasePrice.minus(accumulatedAllocation),
                            last_calculated_at: now,
                        },
                    });
                    calculatedCount++;
                }

                return {
                    calculatedCount,
                    skippedCount: totalCount - calculatedCount,
                };
            });

            this.logger.log(
                `Completed calculate-device-remain-value: ${result.calculatedCount} device(s) calculated, ${result.skippedCount} skipped`,
            );
        } catch (error) {
            this.logger.error(
                'Failed to run calculate-device-remain-value',
                error instanceof Error ? error.stack : String(error),
            );
        } finally {
            this.isRunning = false;
        }
    }

}

