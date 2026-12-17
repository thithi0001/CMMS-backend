import type { JwtPayload } from '@app/shared';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
    buildEvent, BUS_CLIENT, SERVICES, USER_EVT, UserEventPayload,
    UserLoggedInPayload, UserLoginFailedPayload, UserPasswordChangedPayload, UserRoleChangedPayload,
    UserUpdatedPayload, UserView, Role,
} from '@app/shared';
import type { AuditChange } from '@app/shared';

@Injectable()
export class UserEventsPublisher implements OnApplicationBootstrap {
    private readonly logger = new Logger(UserEventsPublisher.name);

    constructor(
        @Inject(BUS_CLIENT) 
        private readonly bus: ClientProxy
    ) {}

    async onApplicationBootstrap() {
        await this.bus.connect();
    }
    
    private publish<T>(type: string, data: T, actor?: JwtPayload) {
        const event = buildEvent({ 
            type, source: SERVICES.USER, data, actor 
        });
        
        this.bus.emit(type, event).subscribe({
            error: (err) => this.logger.error(`Fail to publish ${type}: ${err?.message ?? err}`),
        });
    }

    created(u: UserView, actor: JwtPayload) {
        this.publish<UserEventPayload>(USER_EVT.CREATED, {
            userId: u.id,
            username: u.username,
            roleId: u.role.id
        }, actor);
    }

    loggedIn(u: UserView, actor: JwtPayload) {
        this.publish<UserLoggedInPayload>(USER_EVT.LOGGED_IN, {
            userId: u.id,
            username: u.username
        }, actor);
    }

    loginFailed(payload: UserLoginFailedPayload) {
        this.publish(USER_EVT.LOGIN_FAILED, payload);
    }

    updated(u: UserView, changes: AuditChange[], actor: JwtPayload) {
        this.publish<UserUpdatedPayload>(USER_EVT.UPDATED, {
            userId: u.id, 
            username: u.username,
            changes,
        }, actor);
    }

    roleChanged(u: UserView, oldRole: string, newRole: string, actor: JwtPayload) {
        this.publish<UserRoleChangedPayload>(USER_EVT.ROLE_CHANGED, {
            userId: u.id,
            username: u.username, 
            oldRole, newRole
        }, actor);
    }

    passwordChanged(actor: JwtPayload) {
        this.publish<UserPasswordChangedPayload>(USER_EVT.PASSWORD_CHANGED, {
            userId: actor.sub,
            username: actor.username
        }, actor);
    }

    deactivated(u: UserView, actor: JwtPayload) {
        this.publish<UserEventPayload>(USER_EVT.DEACTIVATED, {
            userId: u.id,
            username: u.username,
            roleId: u.role.id,
        }, actor);
    }

    activated(u: UserView, actor: JwtPayload) {
        this.publish<UserEventPayload>(USER_EVT.ACTIVATED, {
            userId: u.id,
            username: u.username,
            roleId: u.role.id,
        }, actor);
    }
}