import { z } from "zod";

export const usernameSchema = z
  .string()
  .min(3, "At least 3 characters")
  .max(30, "At most 30 characters")
  .regex(/^[a-z0-9_]+$/, "Lowercase letters, numbers, and underscores only");

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80),
  username: usernameSchema,
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters for your password."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const ratingSchema = z.object({
  movieId: z.number().int().positive(),
  rating: z.number().min(0.5).max(5).refine((v) => Number.isInteger(v * 2), "Must be in 0.5 steps"),
});

export const logMovieSchema = z.object({
  movieId: z.number().int().positive(),
  watchedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rating: z.number().min(0.5).max(5).nullable().optional(),
  reviewText: z.string().max(8000).nullable().optional(),
  isRewatch: z.boolean().optional().default(false),
  postAsReview: z.boolean().optional().default(false),
});

export const reviewSchema = z.object({
  movieId: z.number().int().positive(),
  rating: z.number().min(0.5).max(5).nullable().optional(),
  body: z.string().min(1).max(8000),
});

export const commentSchema = z.object({
  reviewId: z.string().uuid(),
  body: z.string().min(1).max(2000),
});

export const listCreateSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional().default(""),
  visibility: z.enum(["public", "private"]).default("public"),
  coverImageUrl: z.string().url().nullable().optional(),
});

export const listItemSchema = z.object({
  listId: z.string().uuid(),
  movieId: z.number().int().positive(),
  note: z.string().max(500).nullable().optional(),
});

export const watchlistItemSchema = z.object({
  movieId: z.number().int().positive(),
});

export const onboardingSchema = z.object({
  // Google and phone sign-ups get a generated username; they can change it here.
  username: usernameSchema.optional(),
  fullName: z.string().trim().max(80).optional(),
  genreIds: z.array(z.number().int()).min(1).max(10),
  favoriteMovieIds: z.array(z.number().int()).max(6).optional().default([]),
});

export const moodRecommendationSchema = z.object({
  mood: z.string().min(1),
  genre: z.string().nullable().optional(),
  maxRuntime: z.number().int().positive().nullable().optional(),
  language: z.string().nullable().optional(),
  yearFrom: z.number().int().nullable().optional(),
  yearTo: z.number().int().nullable().optional(),
  watchProviderIds: z.array(z.number().int()).nullable().optional(),
});

export const aiAssistantSchema = z.object({
  message: z.string().trim().min(1).max(500),
  context: z
    .object({
      movieId: z.number().int().positive().optional(),
      lastReferenceId: z.number().int().positive().optional(),
      shownIds: z.array(z.number().int().positive()).max(200).optional(),
    })
    .optional(),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().max(80).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().nullable().optional(),
});
