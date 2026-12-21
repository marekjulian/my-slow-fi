import { z } from 'zod';

/** Payload the renderer sends to ask the main process for CSV files. */
export const pickCsvFilesRequestSchema = z.object({
  multiple: z.boolean().default(false),
});
export type PickCsvFilesRequest = z.input<typeof pickCsvFilesRequestSchema>;

/** Largest file the file sources will read into memory. */
export const MAX_PICKED_FILE_BYTES = 20 * 1024 * 1024;

export const pickedFileSchema = z.object({
  name: z.string().min(1),
  sizeBytes: z.number().int().nonnegative().max(MAX_PICKED_FILE_BYTES),
  text: z.string(),
});
export type PickedFile = z.infer<typeof pickedFileSchema>;
