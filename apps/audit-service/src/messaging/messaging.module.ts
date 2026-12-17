import { Global, Module } from '@nestjs/common';
import { AuditsModule } from '../modules/audits.module';

import { UserEventsConsumer } from './consumers/user/user-events.consumer';
import { EmployeeEventsConsumer } from './consumers/user/employee-events.consumer';

import { TaskEventsConsumer } from './consumers/maintenance/task-events.consumer';
import { ProposalEventsConsumer } from './consumers/maintenance/proposal-events.consumer';
import { AssigneeEventsConsumer } from './consumers/maintenance/assignee-events.consumer';
import { DamageReportEventsConsumer } from './consumers/maintenance/damage-report-events.consumer';
import { AcceptanceEventsConsumer } from './consumers/maintenance/acceptance-events.consumer';

import { UsageItemEventsConsumer } from './consumers/inventory/usage-item-events.consumer';
import { RequireItemEventsConsumer } from './consumers/inventory/require-item-events.consumer';

import { DeviceEventsConsumer } from './consumers/device/device-events.consumer';
import { AssignDeviceEventsConsumer } from './consumers/device/assign-device-events.consumer';
import { RetrieveDeviceEventsConsumer } from './consumers/device/retrieve-device-events.consumer';
import { HandoverDeviceEventsConsumer } from './consumers/device/handover-device-events.consumer';

@Global()
@Module({
    imports: [AuditsModule],
    controllers: [
        UserEventsConsumer, 
        EmployeeEventsConsumer,
        
        TaskEventsConsumer,
        ProposalEventsConsumer,
        AssigneeEventsConsumer,
        DamageReportEventsConsumer,
        AcceptanceEventsConsumer,

        UsageItemEventsConsumer,
        RequireItemEventsConsumer,

        DeviceEventsConsumer,
        AssignDeviceEventsConsumer,
        RetrieveDeviceEventsConsumer,
        HandoverDeviceEventsConsumer,
    ],
}) export class MessagingModule {}