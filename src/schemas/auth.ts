import { z } from 'zod';

export const SignupSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(8)
  })
});

export const LoginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8)
  })
});

export const RefreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1)
  })
});

