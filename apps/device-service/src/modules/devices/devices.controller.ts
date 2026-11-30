import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { DEVICE_CMD } from '@app/shared';
import { DevicesService } from './devices.service';

@Controller()
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  @MessagePattern(DEVICE_CMD.FIND_BY_ID)
  findById(@Payload() id: number) {
    return this.devices.findById(id);
  }
}