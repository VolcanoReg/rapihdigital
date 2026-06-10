'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@rapihdigital.id'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'rapihadmin2026' // Default for development

export async function login(prevState: unknown, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    const cookieStore = await cookies()

    // Set a secure session cookie
    cookieStore.set('admin-session', 'authenticated-admin-v1', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    })

    revalidatePath('/admin')
    redirect('/admin')
  }

  return { error: 'Email atau password salah.' }
}

export async function logout() {
  const cookieStore = await cookies()
  cookieStore.delete('admin-session')
  revalidatePath('/')
  redirect('/login')
}
