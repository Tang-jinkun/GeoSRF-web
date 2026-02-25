'use server';

import { auth } from '@/auth';
import type { Memory } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { userService } from '@/app/api/userService';
import { memoryService } from '@/app/api/memoryService';

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
  confirmPassword: z.string().min(6),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export async function changePassword(prevState: any, formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) return { message: 'Unauthorized', success: false };

  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  
  if (!parsed.success) {
    return { 
      message: parsed.error.errors[0].message,
      success: false 
    };
  }

  try {
    await userService.changePassword(parsed.data, (session as any).backendToken);
  } catch {
    return { message: 'Failed to update password', success: false };
  }
  revalidatePath('/user');
  return { message: 'Password updated successfully', success: true };
}

const memorySchema = z.object({
  content: z.string().min(1),
  type: z.enum(['knowledge', 'rule', 'experience']),
});

export async function addCoreMemory(prevState: any, formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) return { message: 'Unauthorized', success: false };

  const parsed = memorySchema.safeParse({
    content: formData.get('content'),
    type: formData.get('type'),
  });

  if (!parsed.success) {
    return { message: 'Invalid data', success: false };
  }

  try {
    await memoryService.addMemory(
      {
        content: parsed.data.content,
        type: parsed.data.type as Memory['type'],
      },
      (session as any).backendToken
    );
  } catch {
    return { message: 'Failed to add memory', success: false };
  }
  revalidatePath('/user');
  return { message: 'Memory added', success: true };
}

export async function removeCoreMemory(id: string) {
  const session = await auth();
  if (!session?.user?.id) return { message: 'Unauthorized', success: false };

  try {
    await memoryService.deleteMemory(id, (session as any).backendToken);
  } catch {
    return { message: 'Failed to delete memory', success: false };
  }
  revalidatePath('/user');
  return { message: 'Memory deleted', success: true };
}
