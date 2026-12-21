export const CATEGORY_CMD = {
    CREATE: 'cmd.category.create',
    UPDATE: 'cmd.category.update',
    DELETE: 'cmd.category.delete',
    FIND_ALL: 'cmd.category.find_all',
    FIND_BY_ID: 'cmd.category.find_by_id',
} as const;

export const CATEGORY_EVT = {
    CREATED: 'evt.category.created',
    UPDATED: 'evt.category.updated',
    DELETED: 'evt.category.deleted',
} as const;

export const DEVICE_SOURCE_CMD = {
    CREATE: 'cmd.source.create',
    UPDATE: 'cmd.source.update',
    DELETE: 'cmd.source.delete',
    FIND_ALL: 'cmd.source.find_all',
    FIND_BY_ID: 'cmd.source.find_by_id',
} as const;

export const DEVICE_SOURCE_EVT = {
    CREATED: 'evt.source.created',
    UPDATED: 'evt.source.updated',
    DELETED: 'evt.source.deleted',
} as const;

export const DEVICE_CMD = {
    CREATE: 'cmd.device.create',
    UPDATE: 'cmd.device.update',
    FIND_ALL: 'cmd.device.find_all',
    FIND_BY_ID: 'cmd.device.find_by_id',
    CHANGE_STATE: 'cmd.device.change_state',
    GET_STATE_HISTORY: 'cmd.device.get_usage_history',
    STATS: 'cmd.device.stats',
    REQUEST_IMAGE_UPLOAD: 'cmd.device.request_image_upload',
    CONFIRM_IMAGE_UPLOAD: 'cmd.device.confirm_image_upload',
    REMOVE_IMAGE: 'cmd.device.remove_image',
    CALCULATE: 'cmd.device.calculate',
} as const;

export const ASSIGN_DEVICE_CMD = {
    CREATE: 'cmd.assign_device.create',
    UPDATE: 'cmd.assign_device.update',
    DELETE: 'cmd.assign_device.delete',
    CONFIRM: 'cmd.assign_device.confirm',
    FIND_ALL: 'cmd.assign_device.find_all',
    FIND_BY_ID: 'cmd.assign_device.find_by_id',
} as const;

export const RETRIEVE_DEVICE_CMD = {
    CREATE: 'cmd.retrieve_device.create',
    UPDATE: 'cmd.retrieve_device.update',
    CONFIRM: 'cmd.retrieve_device.confirm',
    DELETE: 'cmd.retrieve_device.delete',
    FIND_ALL: 'cmd.retrieve_device.find_all',
    FIND_BY_ID: 'cmd.retrieve_device.find_by_id',
} as const;

export const HANDOVER_DEVICE_CMD = {
    CREATE: 'cmd.handover_device.create',
    UPDATE: 'cmd.handover_device.update',
    CONFIRM: 'cmd.handover_device.confirm',
    DELETE: 'cmd.handover_device.delete',
    FIND_ALL: 'cmd.handover_device.find_all',
    FIND_BY_ID: 'cmd.handover_device.find_by_id',
} as const;

export const DISPOSE_DEVICE_CMD = {
    DISPOSE: 'cmd.device.dispose',
    FIND_ALL: 'cmd.dispose_device.find_all',
    FIND_BY_ID: 'cmd.dispose_device.find_by_id',
} as const;

export const DEVICE_EMPLOYEE_CMD = {
    CREATE: 'cmd.device_employee.create',
    UPDATE: 'cmd.device_employee.update',
    RETURN: 'cmd.device_employee.return',
    FIND_ALL: 'cmd.device_employee.find_all',
    FIND_BY_ID: 'cmd.device_employee.find_by_id',
} as const;

export const DEVICE_EVT = {
    CREATED: 'evt.device.created',
    UPDATED: 'evt.device.updated',
    STATE_CHANGED: 'evt.device.state_changed',
} as const;

export const ASSIGN_DEVICE_EVT = {
    CREATED: 'evt.assign_device.created',
    UPDATED: 'evt.assign_device.updated',
    DELETED: 'evt.assign_device.deleted',
    CONFIRMED: 'evt.assign_device.confirmed',
} as const;

export const RETRIEVE_DEVICE_EVT = {
    CREATED: 'evt.retrieve_device.created',
    UPDATED: 'evt.retrieve_device.updated',
    CONFIRMED: 'evt.retrieve_device.confirmed',
    DELETED: 'evt.retrieve_device.deleted',
} as const;

export const HANDOVER_DEVICE_EVT = {
    CREATED: 'evt.handover_device.created',
    UPDATED: 'evt.handover_device.updated',
    CONFIRMED: 'evt.handover_device.confirmed',
    DELETED: 'evt.handover_device.deleted',
} as const;

export const DISPOSE_DEVICE_EVT = {
    DISPOSED: 'evt.device.disposed',
} as const;

export const DEVICE_EMPLOYEE_EVT = {
    CREATED: 'evt.device_employee.created',
    UPDATED: 'evt.device_employee.updated',
    RETURNED: 'evt.device_employee.returned',
} as const;



