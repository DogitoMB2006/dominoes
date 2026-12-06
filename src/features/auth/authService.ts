import { supabase } from '@/shared/supabase/client'

export const authService = {
  async signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  },
  async signUp(email: string, password: string, username: string) {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username } } })
    if (error) throw error
    return { needsConfirmation: !data.session }
  },
  async signOut() {
    await supabase.auth.signOut()
  },
}
