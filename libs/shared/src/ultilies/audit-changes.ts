import type { AuditChange, AuditChangeValue } from '../contracts/audit/audit.events';

type AuditChangeInput = AuditChangeValue | Date;

function normalizeAuditValue(value: unknown, field: string): AuditChangeValue {
    if (value instanceof Date) return value.toISOString();
    if (
        value === null
        || typeof value === 'string'
        || typeof value === 'boolean'
        || (typeof value === 'number' && Number.isFinite(value))
    ) {
        return value;
    }

    throw new TypeError(`Unsupported audit value for field "${field}"`);
}

export function buildAuditChanges<T extends object>(
    oldValues: T,
    newValues: Partial<Record<keyof T, AuditChangeInput | undefined>>,
): AuditChange[] {
    const changes: AuditChange[] = [];

    for (const field of Object.keys(newValues)) {
        const key = field as keyof T;
        const newValue = newValues[key];
        if (newValue === undefined) continue;

        const oldValue = normalizeAuditValue(oldValues[key], field);
        const normalizedNewValue = normalizeAuditValue(newValue, field);
        if (Object.is(oldValue, normalizedNewValue)) continue;

        changes.push({
            field,
            old: oldValue,
            new: normalizedNewValue,
        });
    }

    return changes;
}

export function stripTimeFromAuditChanges(
    changes: readonly AuditChange[],
    fields: readonly string[],
): AuditChange[] {
    const fieldsToNormalize = new Set(fields);
    const stripTime = (value: AuditChangeValue): AuditChangeValue =>
        typeof value === 'string' ? value.replace(/T.*$/, '') : value;

    return changes.map(change => {
        if (!fieldsToNormalize.has(change.field)) return change;

        return {
            ...change,
            old: stripTime(change.old),
            new: stripTime(change.new),
        };
    });
}
