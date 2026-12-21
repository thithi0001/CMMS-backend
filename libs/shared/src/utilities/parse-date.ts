import { BadRequestException } from "@nestjs/common";

export function myParseDate(value: string | null | undefined, field: string): Date | undefined {
    if (value === undefined)
        return undefined;
    if (value === null)
        throw new BadRequestException(`${field} cannot be null`);

    const date = new Date(value);
    if (Number.isNaN(date.getTime()))
        throw new BadRequestException(`${field} must be a valid date`);
    return date;
}

export function monthsDiffExact(
    dateA: string | Date, fieldA: string, 
    dateB: string | Date, fieldB: string,
): number {
    const a = new Date(dateA);
    const b = new Date(dateB);
    
    if (a && b && a.getTime() > b.getTime())
        throw new BadRequestException(`${fieldA} must be equal or later than ${fieldB}`);

    let months =
        (b.getFullYear() - a.getFullYear()) * 12 +
        (b.getMonth() - a.getMonth());

    // Nếu ngày trong tháng của B nhỏ hơn A thì chưa đủ tháng cuối
    if (b.getDate() < a.getDate()) {
        months--;
    }
    return months;
}