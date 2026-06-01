import { z } from 'zod';

export const createTeamSchema = z.object({
  name: z.string().min(1, 'Nama tim wajib diisi').max(100, 'Nama tim maksimal 100 karakter'),
  captain: z.string().min(1, 'Nama kapten wajib diisi').max(100, 'Nama kapten maksimal 100 karakter'),
});

export const updateTeamSchema = z.object({
  name: z.string().min(1, 'Nama tim wajib diisi').max(100).optional(),
  captain: z.string().min(1, 'Nama kapten wajib diisi').max(100).optional(),
});

export const createMatchSchema = z.object({
  match_number: z.number().int().min(1, 'Nomor match harus minimal 1'),
});

export const updateMatchSchema = z.object({
  match_number: z.number().int().min(1).optional(),
});

export const uploadResultSchema = z.object({
  match_id: z.string().uuid('Match ID harus UUID valid'),
});

export const correctionSchema = z.object({
  placement: z.number().int().min(1).max(50),
  kills: z.number().int().min(0).max(100),
});
