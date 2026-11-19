import type { Schema } from 'mongoose';

export function applyToJson(schema: Schema, omit: string[] = []): void {
  schema.set('toJSON', {
    virtuals: true,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      for (const key of omit) delete ret[key];
      return ret;
    }
  });
}

export function serializeLean<T extends { _id?: unknown }>(value: T): Omit<T, '_id'> & { id: string } {
  const { _id, ...rest } = value;
  return { ...rest, id: String(_id) };
}
