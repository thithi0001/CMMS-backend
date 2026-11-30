import {
  BadRequestException,
  GatewayTimeoutException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEVICE_CMD, Role, TICKET_CMD } from '@app/shared';
import type { DeviceView, JwtPayload, TicketView } from '@app/shared';
import { BusService } from '../../bus/bus.service';

export interface GatheredContext {
  device?: DeviceView;
  ticket?: TicketView;
  history: TicketView[];
  warnings: string[];
}

const reason = (error: unknown) => {
  if (error instanceof GatewayTimeoutException) return 'service không phản hồi';
  if (error instanceof HttpException && error.getStatus() === 504) return 'service không phản hồi';
  if (error instanceof Error) return error.message;
  return 'lỗi không xác định';
};

@Injectable()
export class ContextService {
  private readonly logger = new Logger(ContextService.name);
  private readonly historyLimit: number;

  constructor(
    private readonly bus: BusService,
    config: ConfigService,
  ) {
    const historyLimit = Number(config.get('CONTEXT_HISTORY_LIMIT', 5));
    this.historyLimit =
      Number.isSafeInteger(historyLimit) && historyLimit > 0 ? Math.min(historyLimit, 20) : 5;
  }

  async gather(params: {
    deviceId?: number;
    ticketId?: number;
    actor: JwtPayload;
  }): Promise<GatheredContext> {
    const warnings: string[] = [];
    let ticket: TicketView | undefined;
    let deviceId = params.deviceId;

    if (params.ticketId) {
      try {
        ticket = await this.bus.send<TicketView>(TICKET_CMD.FIND_BY_ID, params.ticketId);
        if (
          params.actor.roleCode === Role.TECHNICIAN &&
          !ticket.isConfirmed &&
          ticket.creatorId !== params.actor.employeeId &&
          ticket.confirmerId !== params.actor.employeeId
        ) {
          throw new NotFoundException('Không tìm thấy phiếu bảo trì');
        }
      } catch (error: unknown) {
        if (error instanceof NotFoundException) throw error;
        if (error instanceof HttpException && error.getStatus() === 404) {
          throw new NotFoundException('Không tìm thấy phiếu bảo trì');
        }
        warnings.push(`Không lấy được phiếu bảo trì: ${reason(error)}`);
      }
    }

    if (ticket) {
      if (deviceId && deviceId !== ticket.deviceId) {
        throw new BadRequestException('deviceId không khớp với phiếu bảo trì');
      }
      deviceId ??= ticket.deviceId;
    }

    let device: DeviceView | undefined;
    let history: TicketView[] = [];
    if (deviceId) {
      const [deviceResult, historyResult] = await Promise.allSettled([
        this.bus.send<DeviceView>(DEVICE_CMD.FIND_BY_ID, deviceId),
        this.bus.send<TicketView[]>(TICKET_CMD.FIND_HISTORY_BY_DEVICE, {
          deviceId,
          limit: this.historyLimit + 1,
        }),
      ]);
      if (deviceResult.status === 'fulfilled') {
        device = deviceResult.value;
      } else {
        warnings.push(`Không lấy được thông tin thiết bị: ${reason(deviceResult.reason)}`);
      }
      if (historyResult.status === 'fulfilled') {
        history = historyResult.value;
      } else {
        warnings.push(`Không lấy được lịch sử sửa chữa: ${reason(historyResult.reason)}`);
      }
    }

    history = history.filter((item) => item.id !== ticket?.id).slice(0, this.historyLimit);
    if (warnings.length) this.logger.warn(warnings.join(' | '));
    return { device, ticket, history, warnings };
  }
}
