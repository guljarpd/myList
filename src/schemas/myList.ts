import { z } from 'zod';

export const AddToMyListSchema = z.object({
  body: z.object({
    contentId: z.string().min(1),
    contentType: z.enum(['movie', 'tvshow'])
  })
});

